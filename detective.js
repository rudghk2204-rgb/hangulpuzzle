/* 한글 탐정 — 탐정 계급 · 미션 지도 · 뱃지 · 수료증
   푼 기록(HPHistory)만 보고 계산한다. 별 = 찾은 낱말 수 × 단계 (쉬움 1 · 보통 2 · 어려움 3) */
(() => {
  const STAR = { easy: 1, normal: 2, hard: 3 };
  const starOf = r => (r.count || 5) * (STAR[r.level] || 1);
  const RANKS = [
    { name: "새내기 탐정", at: 0, img: "img/rank1.png", say: "탐정 학교에 들어왔어요" },
    { name: "꼬마 탐정", at: 50, img: "img/rank2.png", say: "첫 돋보기를 받았어요" },
    { name: "견습 탐정", at: 150, img: "img/rank3.png", say: "선배 탐정을 따라다녀요" },
    { name: "수습 탐정", at: 350, img: "img/rank4.png", say: "혼자서도 사건을 맡아요" },
    { name: "정식 탐정", at: 700, img: "img/rank5.png", say: "탐정 학교를 마쳤어요", cert: "탐정 학교 수료증" },
    { name: "베테랑 탐정", at: 1200, img: "img/rank6.png", say: "어려운 사건도 척척" },
    { name: "명탐정", at: 2000, img: "img/rank7.png", say: "모두가 아는 명탐정", cert: "명탐정 자격증" },
    { name: "수석 탐정", at: 3000, img: "img/rank8.png", say: "탐정들을 이끌어요" },
    { name: "탐정 대장", at: 4500, img: "img/rank9.png", say: "탐정 학교의 대장이 됐어요" },
    { name: "전설의 탐정", at: 6500, img: "img/rank10.png", say: "이야기 속 전설이 됐어요", cert: "전설의 탐정 인증서" },
  ];
  // 전설의 탐정 다음은 별 2000개마다 한 단계씩 끝없이 (전설 2단계, 3단계 …)
  const LEGEND_STEP = 2000;
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  function longestRun(days) {
    const ts = [...days].map(k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).getTime(); }).sort((a, b) => a - b);
    let best = 0, run = 0, prev = null;
    for (const t of ts) { run = prev != null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; }
    return best;
  }
  const BADGES = [
    { id: "first", name: "첫 사건 해결", how: "퍼즐 한 장을 처음 다 풀면", img: "img/b-first.png", ok: s => s.total >= 1 },
    { id: "fast", name: "번개 탐정", how: "한 장을 1분 안에 다 풀면", img: "img/b-fast.png", ok: s => s.fastest != null && s.fastest <= 60 },
    { id: "streak", name: "사흘 연속 탐정", how: "사흘 동안 날마다 풀면", img: "img/b-streak.png", ok: s => s.run >= 3 },
    { id: "days", name: "7일 출석 탐정", how: "퍼즐 푼 날이 7일이 되면", img: "img/b-days.png", ok: s => s.days >= 7 },
    { id: "five", name: "부지런 탐정", how: "하루에 퍼즐 5장을 풀면", img: "img/b-five.png", ok: s => s.maxDay >= 5 },
    { id: "hard", name: "어려움 정복", how: "어려움 단계를 3장 풀면", img: "img/b-hard.png", ok: s => s.hard >= 3 },
    { id: "topics", name: "다섯 주제 탐험", how: "다섯 주제를 한 번씩 다 풀면", img: "img/b-topics.png", ok: s => s.topics >= 5 },
    { id: "stars", name: "별 1000개", how: "별을 1000개 모으면", img: "img/b-stars.png", ok: s => s.stars >= 1000 },
  ];
  function compute(list) {
    const perDay = {};
    list.forEach(r => { const k = dayKey(r.t); perDay[k] = (perDay[k] || 0) + 1; });
    const s = {
      total: list.length,
      stars: list.reduce((n, r) => n + starOf(r), 0),
      byLevel: ["easy", "normal", "hard"].map(lv => { const l = list.filter(r => r.level === lv); return { lv, n: l.length, words: l.reduce((n, r) => n + (r.count || 5), 0) }; }),
      words: list.reduce((n, r) => n + (r.count || 0), 0),
      hard: list.filter(r => r.level === "hard").length,
      topics: new Set(list.map(r => r.topic)).size,
      fastest: list.length ? Math.min(...list.map(r => r.secs || 9999)) : null,
      days: Object.keys(perDay).length,
      maxDay: Math.max(0, ...Object.values(perDay)),
      run: longestRun(Object.keys(perDay)),
    };
    let ri = 0; RANKS.forEach((r, i) => { if (s.stars >= r.at) ri = i; });
    s.rankIdx = ri; s.rank = RANKS[ri]; s.next = RANKS[ri + 1] || null;
    const last = RANKS[RANKS.length - 1];
    s.legend = ri === RANKS.length - 1 ? Math.floor((s.stars - last.at) / LEGEND_STEP) + 1 : 0;   // 1 = 막 전설이 됨
    if (s.legend) {
      const base = last.at + (s.legend - 1) * LEGEND_STEP;
      s.rank = { ...last, name: s.legend > 1 ? `${last.name} ${s.legend}단계` : last.name, at: base };
      s.next = { name: `${last.name} ${s.legend + 1}단계`, at: base + LEGEND_STEP, img: "img/trophy.png" };
    }
    s.badges = BADGES.filter(b => b.ok(s)).map(b => b.id);
    s.certs = RANKS.filter((r, i) => r.cert && i <= ri);
    return s;
  }

  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function render(list) {
    const s = compute(list);
    const box = $("detective"); if (!box) return s;
    // 지금 계급 카드
    const cur = s.rank, nx = s.next;
    const pct = nx ? Math.round((s.stars - cur.at) / (nx.at - cur.at) * 100) : 100;
    $("dvRankImg").src = cur.img;
    $("dvRankName").textContent = cur.name;
    $("dvRankSay").textContent = cur.say;
    $("dvStars").textContent = s.stars;
    const LB = { easy: "쉬움", normal: "보통", hard: "어려움" };
    const parts = s.byLevel.filter(b => b.n).map(b => `${LB[b.lv]} 낱말 ${b.words}개 × ${STAR[b.lv]} = <b>${b.words * STAR[b.lv]}</b>`);
    $("dvStarHow").innerHTML = parts.length ? `별 계산: ${parts.join(" + ")} → 모두 <b>${s.stars}</b>개` : "낱말 하나를 찾을 때마다 별을 받아요";
    $("dvBar").style.width = pct + "%";
    $("dvNext").innerHTML = nx ? `<b>${esc(nx.name)}</b>까지 별 <b>${nx.at - s.stars}개</b> 남았어요` : `가장 높은 계급이에요. 대단해요!`;
    // 미션 지도
    const map = $("dvMap");
    map.innerHTML = RANKS.map((r, i) => {
      const done = i <= s.rankIdx, here = i === s.rankIdx;
      return `<li class="stop${done ? " done" : ""}${here ? " here" : ""}${r.cert ? " has-cert" : ""}" style="--i:${i}">
        <span class="stop-badge"><img src="${r.img}" alt="" draggable="false">${here ? `<i class="stop-me" aria-label="지금 여기"><img src="img/brand.png" alt="" draggable="false"></i>` : ""}</span>
        <b>${esc(r.name)}</b><small>별 ${r.at}개${i === RANKS.length - 1 ? " · 그다음은 2000개마다 한 단계씩" : ""}</small>
        ${r.cert ? (done ? `<button type="button" class="stop-cert" data-cert="${i}">📜 ${esc(r.cert)} 받기</button>` : `<em class="stop-cert lock">📜 ${esc(r.cert)}</em>`) : ""}
      </li>`;
    }).join("");
    // 지도 길: 지나온 길은 진하게
    const W = RANKS.length * 100, yy = i => (i % 2 ? 104 : 46), xx = i => i * 100 + 50;
    let dAll = `M${xx(0)} ${yy(0)}`, dDone = dAll;
    for (let i = 1; i < RANKS.length; i++) {
      const seg = ` C${xx(i - 1) + 50} ${yy(i - 1)} ${xx(i) - 50} ${yy(i)} ${xx(i)} ${yy(i)}`;
      dAll += seg; if (i <= s.rankIdx) dDone += seg;
    }
    let road = box.querySelector(".dv-road");
    if (!road) { road = document.createElementNS("http://www.w3.org/2000/svg", "svg"); road.setAttribute("class", "dv-road"); map.parentNode.prepend(road); }
    road.setAttribute("viewBox", `0 0 ${W} 150`); road.setAttribute("preserveAspectRatio", "none");
    road.innerHTML = `<path d="${dAll}" class="r-all" vector-effect="non-scaling-stroke"/><path d="${dDone}" class="r-done" vector-effect="non-scaling-stroke"/>`;
    // 좁은 화면: 지금 자리가 보이게 지도를 옆으로 넘김
    const wrap = map.parentNode, here = map.querySelector(".here");
    if (here && wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = Math.max(0, here.offsetLeft - (wrap.clientWidth - here.offsetWidth) / 2);
    // 뱃지
    $("dvBadges").innerHTML = BADGES.map(b => {
      const got = s.badges.includes(b.id);
      return `<li class="${got ? "got" : ""}" title="${esc(b.how)}"><img src="${b.img}" alt="" draggable="false"><b>${esc(b.name)}</b><small>${esc(b.how)}</small>${got ? `<em class="b-got">✓ 받음</em>` : ""}</li>`;
    }).join("");
    $("dvBadgeN").textContent = `${s.badges.length} / ${BADGES.length}`;
    return s;
  }

  /* ---------- 계급이 오르거나 뱃지를 받았을 때 ---------- */
  function celebrate(before, after) {
    const up = after.rankIdx > before.rankIdx || after.legend > before.legend;
    const newB = BADGES.filter(b => after.badges.includes(b.id) && !before.badges.includes(b.id));
    if (!up && !newB.length) return false;
    let pop = $("lvPop");
    if (!pop) {
      pop = document.createElement("div"); pop.id = "lvPop"; pop.className = "lv-pop";
      document.body.append(pop);
      pop.addEventListener("click", e => {
        const c = e.target.closest("[data-cert]");
        if (c) { pop.classList.remove("on"); openCert(+c.dataset.cert); return; }
        if (e.target === pop || e.target.closest(".lv-ok")) pop.classList.remove("on");
      });
    }
    const r = after.rank, ci = after.rankIdx;
    const showCert = r.cert && (after.rankIdx > before.rankIdx);
    pop.innerHTML = `<div class="lv-card" role="dialog" aria-modal="true">
      ${up ? `<p class="lv-kick">계급이 올랐어요!</p>
        <div class="lv-badge"><img src="${r.img}" alt="" draggable="false"></div>
        <h3>${esc(r.name)}</h3><p class="lv-say">${esc(r.say)}</p>
        ${showCert ? `<button type="button" class="lv-cert" data-cert="${ci}">📜 ${esc(r.cert)} 받기</button>` : ""}`
      : `<p class="lv-kick">새 뱃지를 받았어요!</p>`}
      ${newB.length ? `<ul class="lv-new">${newB.map(b => `<li><img src="${b.img}" alt="" draggable="false"><b>${esc(b.name)}</b></li>`).join("")}</ul>` : ""}
      <button type="button" class="lv-ok">좋아요</button>
    </div>`;
    setTimeout(() => {
      pop.classList.remove("on"); void pop.offsetWidth; pop.classList.add("on");
      window.HPSound && window.HPSound.win && window.HPSound.win();
    }, 1300);
    return true;
  }

  /* ---------- 수료증 · 자격증 ---------- */
  function openCert(i) {
    const r = RANKS[i]; if (!r || !r.cert) return;
    const s = compute(window.HPHistory ? window.HPHistory.all() : []);
    let ov = $("certOv");
    if (!ov) {
      ov = document.createElement("div"); ov.id = "certOv"; ov.className = "cert-ov";
      document.body.append(ov);
      ov.addEventListener("click", e => {
        if (e.target.closest(".cert-print")) { document.body.classList.add("printing-cert"); window.print(); }
        else if (e.target === ov || e.target.closest(".cert-x")) ov.classList.remove("on");
      });
      ov.addEventListener("input", e => {
        if (e.target.id === "certName") { localStorage.setItem("hp-name", e.target.value); ov.querySelector(".cert-name-out").textContent = e.target.value || " "; }
      });
      window.addEventListener("afterprint", () => document.body.classList.remove("printing-cert"));
    }
    const name = localStorage.getItem("hp-name") || "";
    const d = new Date(), date = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
    const kind = r.cert.split(" ").pop();
    const ul = ((kind.charCodeAt(kind.length - 1) - 0xac00) % 28) ? "을" : "를";
    ov.innerHTML = `<div class="cert-tools">
        <label>이름 <input id="certName" type="text" maxlength="12" placeholder="이름을 적어 주세요" value="${esc(name)}"></label>
        <button type="button" class="cert-print">🖨️ 인쇄하기</button>
        <button type="button" class="cert-x" aria-label="닫기">✕</button>
      </div>
      <article class="cert ${kind !== "수료증" ? "gold" : ""}">
        <div class="cert-in">
          <p class="cert-no">제 ${String(s.total).padStart(3, "0")}호</p>
          <h2>${esc(r.cert)}</h2>
          <p class="cert-name"><span class="cert-name-out">${esc(name) || " "}</span></p>
          <p class="cert-body">위 탐정은 숨은 낱말 <b>${s.words}개</b>를 찾아내고<br>별 <b>${s.stars}개</b>를 모아 <b>${esc(r.name)}</b>이 되었기에<br>이 ${kind}${ul} 드립니다.</p>
          <p class="cert-date">${date}</p>
          <p class="cert-sign">한글 탐정 학교장</p>
          <img class="cert-seal" src="img/seal.png" alt="" draggable="false">
          <img class="cert-rank" src="${r.img}" alt="" draggable="false">
        </div>
      </article>`;
    ov.classList.add("on");
  }

  window.HPDetective = { RANKS, BADGES, STAR, starOf, compute, render, celebrate, openCert };
  document.addEventListener("click", e => {
    const c = e.target.closest("#dvMap [data-cert]");
    if (c) openCert(+c.dataset.cert);
  });
})();
