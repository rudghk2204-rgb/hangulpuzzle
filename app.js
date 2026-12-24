/* 한글 탐정 (한글 낱말 찾기) — 퍼즐 만들기 · 화면에서 풀기 · A4 인쇄 */
(() => {
  const LEVELS = {
    easy:   { label: "쉬움",   stars: 1, size: 6,  count: 5,  min: 3, max: 7,  minLen: 2, maxLen: 3,
              dirs: [[1,0],[0,1]], note: "→ 오른쪽, ↓ 아래로만 숨어 있어요" },
    normal: { label: "보통",   stars: 2, size: 8,  count: 7,  min: 5, max: 10,  minLen: 2, maxLen: 4,
              dirs: [[1,0],[0,1],[1,1]], note: "→ ↓ ↘ 세 방향으로 숨어 있어요" },
    hard:   { label: "어려움", stars: 3, size: 10, count: 10, min: 7, max: 14, minLen: 2, maxLen: 6,
              dirs: [[1,0],[0,1],[1,1],[1,-1],[-1,0],[0,-1],[-1,-1],[-1,1]], note: "여덟 방향, 거꾸로도 숨어 있어요" },
  };
  const COMMON = Array.from("가나다라마바사아자차카타파하고노도로모보소오조호구누두루무부수우주후기니디리미비시이지히거너더러머버서어저허");
  const HUES = ["#ff8a65","#4fc3f7","#81c784","#ba68c8","#ffb74d","#f06292","#4db6ac","#9575cd","#aed581","#e57373"];

  /* ---------- 난수 (번호가 같으면 같은 퍼즐) ---------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  function shuffle(r, arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

  /* ---------- 퍼즐 만들기 ---------- */
  function wordPool(topicKey, levelKey) {
    const t = window.TOPICS[topicKey], L = LEVELS[levelKey];
    const base = levelKey === "easy" ? t.easy : [...t.easy, ...t.more];
    const pool = [...new Set(base)].filter(w => w.length >= L.minLen && w.length <= Math.min(L.maxLen, L.size));
    // 어려움은 긴 말을 더 많이
    return pool;
  }

  function makePuzzle(topicKey, levelKey, seed, count, avoid) {
    const L = LEVELS[levelKey], r = rng(seed), N = L.size;
    const want = count || L.count;
    const pool = wordPool(topicKey, levelKey);
    for (let attempt = 0; attempt < 400; attempt++) {
      let words = shuffle(r, [...pool]);
      if (levelKey === "hard") { const k = new Map(words.map(w => [w, w.length + r() * 4])); words.sort((a, b) => k.get(b) - k.get(a)); }
      // 최근에 나온 낱말은 뒤로 (안 나온 낱말 먼저)
      if (avoid && avoid.size) words = [...words.filter(w => !avoid.has(w)), ...words.filter(w => avoid.has(w))];
      // 같은 글자로 시작·포함되는 말이 겹치지 않게 (예: 버스 / 고속버스)
      const chosen = [];
      for (const w of words) {
        if (chosen.length >= want) break;
        if (chosen.some(c => c.includes(w) || w.includes(c))) continue;
        chosen.push(w);
      }
      chosen.sort((a, b) => b.length - a.length);
      const board = Array.from({ length: N }, () => Array(N).fill(""));
      const placed = [];
      let ok = true;
      for (const w of chosen) {
        const chars = Array.from(w), opts = [];
        for (const [dx, dy] of L.dirs) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          let fits = true, overlap = 0;
          for (let i = 0; i < chars.length; i++) {
            const nx = x + dx * i, ny = y + dy * i;
            if (nx < 0 || ny < 0 || nx >= N || ny >= N) { fits = false; break; }
            const c = board[ny][nx];
            if (c && c !== chars[i]) { fits = false; break; }
            if (c) overlap++;
          }
          if (fits) opts.push({ x, y, dx, dy, overlap });
        }
        if (!opts.length) { ok = false; break; }
        // 쉬움은 겹치지 않게, 어려움은 겹치는 자리도 즐겨 씀
        let cand = opts;
        if (levelKey === "easy") { const no = opts.filter(o => !o.overlap); if (no.length) cand = no; }
        if (levelKey === "hard" && r() < 0.5) { const ov = opts.filter(o => o.overlap); if (ov.length) cand = ov; }
        const o = pick(r, cand);
        chars.forEach((ch, i) => { board[o.y + o.dy * i][o.x + o.dx * i] = ch; });
        placed.push({ word: w, x: o.x, y: o.y, dx: o.dx, dy: o.dy, len: chars.length });
      }
      if (!ok) continue;
      // 빈칸 채우기
      const used = new Set(chosen.join(""));
      let filler;
      if (levelKey === "easy") filler = COMMON.filter(c => !used.has(c));
      else if (levelKey === "normal") filler = COMMON;
      else filler = [...COMMON, ...Array.from(pool.join(""))];
      // 목록에 없는 같은 주제 낱말(예: 나라 퍼즐 속 「태국」)이 우연히 생기지 않게:
      // 빈칸을 채운 뒤, 문제가 되는 줄의 빈칸 글자만 바꿔 가며 고친다
      const fixed = board.map(row => row.map(c => !!c));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!fixed[y][x]) board[y][x] = pick(r, filler);
      // 고른 낱말 속에 든 짧은 낱말(예: 바다표범 속 「표범」)은 그 낱말 안에서만 괜찮고, 다른 자리에 생기면 고친다
      const isSub = w => chosen.some(c => c.includes(w) || [...c].reverse().join("").includes(w));
      const others = new Set(allTopicWords(topicKey).filter(w => !isSub(w)));
      const subs = new Set(allTopicWords(topicKey).filter(w => isSub(w) && !chosen.includes(w)));
      const targets = new Set(chosen);
      // 놓인 낱말 안의 칸 줄(앞·뒤 방향) — 짧은 낱말은 이 안에서만 허용
      const inWord = new Set();
      for (const w of placed) {
        const cells = Array.from({ length: w.len }, (_, k) => (w.x + w.dx * k) + "," + (w.y + w.dy * k));
        for (let a = 0; a < cells.length; a++) for (let b = a + 2; b <= cells.length; b++) {
          const part = cells.slice(a, b); inWord.add(part.join(";")); inWord.add([...part].reverse().join(";"));
        }
      }
      const maxL = Math.max(...[...others, ...chosen].map(w => w.length));
      let clean = false;
      for (let f = 0; f < 300; f++) {
        const bad = findBad(board, others, targets, maxL, fixed, subs, inWord);
        if (!bad) { clean = true; break; }
        if (!bad.length) break;
        const [bx, by] = pick(r, bad);
        board[by][bx] = pick(r, filler);
      }
      if (!clean) continue;
      placed.sort((a, b) => chosen.indexOf(a.word) - chosen.indexOf(b.word));
      const listOrder = shuffle(rng(seed + 7), [...placed]);
      return { topicKey, levelKey, seed, size: N, board, words: listOrder };
    }
    return null;
  }
  const ALL_DIRS = [[1,0],[0,1],[1,1],[1,-1],[-1,0],[0,-1],[-1,-1],[-1,1]];
  const topicWordCache = {};
  function allTopicWords(tk) {
    const t = window.TOPICS[tk];
    return topicWordCache[tk] || (topicWordCache[tk] = [...new Set([...t.easy, ...t.more])].filter(w => w.length >= 2));
  }
  // 판을 모든 방향으로 읽어서, 목록 밖 주제 낱말이나 두 번 나온 낱말이 있으면
  // 그 자리의 바꿀 수 있는 칸들을 돌려줌 (문제없으면 null)
  function findBad(board, others, targets, maxL, fixed, subs, inWord) {
    const N = board.length, seen = {};
    let badCells = null;
    for (const [dx, dy] of ALL_DIRS) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let str = "";
      for (let i = 0; i < maxL; i++) {
        const nx = x + dx * i, ny = y + dy * i;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) break;
        str += board[ny][nx];
        if (i === 0) continue;
        const isOther = others.has(str), isTarget = targets.has(str);
        if (isTarget) seen[str] = (seen[str] || 0) + 1;
        let loose = false;
        if (subs && subs.has(str)) {
          const key = Array.from({ length: i + 1 }, (_, k) => (x + dx * k) + "," + (y + dy * k)).join(";");
          loose = !inWord.has(key);
        }
        if (isOther || loose || (isTarget && seen[str] > 1)) {
          const cells = [];
          for (let k = 0; k <= i; k++) { const cx = x + dx * k, cy = y + dy * k; if (!fixed[cy][cx]) cells.push([cx, cy]); }
          if (cells.length) return cells;
          badCells = badCells || [];
        }
      }
    }
    if (badCells) return badCells;
    // 숨긴 낱말이 빠짐없이 한 번씩 있는지
    for (const w of targets) if (!seen[w]) return [];
    return null;
  }
  function countWord(board, w, dirs) {
    const N = board.length, ch = Array.from(w); let n = 0;
    for (const [dx, dy] of dirs) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let m = true;
      for (let i = 0; i < ch.length && m; i++) { const nx = x + dx * i, ny = y + dy * i;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || board[ny][nx] !== ch[i]) m = false; }
      if (m) n++;
    }
    // 한 글자 낱말은 방향마다 세지 않게
    return ch.length === 1 ? Math.min(n, 1) : n;
  }

  /* ---------- 그리기 ---------- */
  const ico = T => `<img class="ico" src="${T.icon}" alt="" draggable="false">`;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const SVGNS = "http://www.w3.org/2000/svg";

  function renderSheet(p, opts = {}) {
    const T = window.TOPICS[p.topicKey], L = LEVELS[p.levelKey];
    const sheet = el("article", "sheet" + (opts.answer ? " is-answer" : ""));
    sheet.dataset.topic = p.topicKey;
    sheet.style.setProperty("--n", p.size);

    const head = el("header", "sheet-head");
    const titleBox = el("div", "sheet-title");
    { const se = el("span", "sheet-emoji"); se.innerHTML = ico(T); titleBox.append(se); }
    const tt = el("div", "sheet-tt");
    tt.append(el("p", "sheet-kicker", opts.answer ? "정답지" : "숨은 낱말을 찾아라"));
    tt.append(el("h2", "sheet-h", `${T.label} 한글 탐정`));
    titleBox.append(tt);
    head.append(titleBox);
    const meta = el("div", "sheet-meta");
    const lv = el("span", "sheet-level");
    lv.innerHTML = `<b>${L.label}</b><i>${"★".repeat(L.stars)}${"☆".repeat(3 - L.stars)}</i>`;
    meta.append(lv);
    if (!opts.answer) {
      const nm = el("div", "sheet-fields");
      nm.innerHTML = `<label>이름 <span></span></label><label>날짜 <span></span></label>`;
      meta.append(nm);
    }
    head.append(meta);
    sheet.append(head);

    sheet.append(el("p", "sheet-note", L.note));

    const body = el("div", "sheet-body");
    const gridWrap = el("div", "grid-wrap");
    const grid = el("div", "grid");
    grid.style.gridTemplateColumns = `repeat(${p.size}, 1fr)`;
    p.board.forEach((row, y) => row.forEach((ch, x) => {
      const c = el("div", "cell", ch); c.dataset.x = x; c.dataset.y = y; grid.append(c);
    }));
    const svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${p.size} ${p.size}`);
    svg.setAttribute("class", "marks");
    gridWrap.append(svg, grid);
    body.append(gridWrap);

    const list = el("div", "words");
    list.append(el("h3", "words-h", `찾을 낱말 ${p.words.length}개`));
    const ul = el("ul", "words-ul");
    p.words.forEach((w, i) => {
      const li = el("li", "word"); li.dataset.word = w.word;
      li.append(el("span", "box"), el("span", "wtxt", w.word));
      ul.append(li);
    });
    list.append(ul);
    body.append(list);
    sheet.append(body);

    const foot = el("footer", "sheet-foot");
    foot.innerHTML = `<span>${p.label || "퍼즐 번호 " + p.seed}</span><span>한글 탐정</span>`;
    sheet.append(foot);

    if (opts.answer) p.words.forEach((w, i) => drawMark(svg, w, HUES[i % HUES.length]));
    return sheet;
  }

  function drawMark(svg, w, color, cls = "") {
    const line = document.createElementNS(SVGNS, "line");
    line.setAttribute("x1", w.x + 0.5); line.setAttribute("y1", w.y + 0.5);
    line.setAttribute("x2", w.x + w.dx * (w.len - 1) + 0.5); line.setAttribute("y2", w.y + w.dy * (w.len - 1) + 0.5);
    line.setAttribute("stroke", color);
    line.setAttribute("class", "mark " + cls);
    svg.append(line);
    return line;
  }

  function renderCover(topicKey, n, pg) {
    const T = window.TOPICS[topicKey];
    const c = el("article", "sheet cover");
    c.id = `t-${topicKey}`;
    const rows = Object.entries(LEVELS).map(([lk, L]) =>
      `<li><b>${L.label}</b><i>${"★".repeat(L.stars)}${"☆".repeat(3 - L.stars)}</i><span>${L.size}×${L.size} · 낱말 ${L.count}개 · ${n}장${pg ? ` · <a href="#p-${pg[lk]}">${pg[lk]}~${pg[lk] + n - 1}쪽</a>` : ""}</span></li>`).join("")
      + (pg ? `<li class="cover-ans"><b>정답지</b><i></i><span><a href="#p-${pg.ans}">${pg.ans}~${pg.ans + pg.ansN - 1}쪽</a></span></li>` : "");
    c.innerHTML = `<div class="cover-emoji">${ico(T)}</div>
      <p class="cover-kicker">숨은 낱말을 찾아라</p>
      <h1 class="cover-h">${T.label} 한글 탐정</h1>
      <p class="cover-info">퍼즐 ${n * 3}장 · 쉬운 것부터 차례로 · 맨 뒤 정답지</p>
      <ul class="cover-levels">${rows}</ul>
      <div class="cover-how"><b>이렇게 풀어요</b><br>1. 「찾을 낱말」을 소리 내어 읽어요<br>2. 글자판에서 낱말을 찾아 동그라미 쳐요<br>3. 찾은 낱말은 네모 칸에 ✓ 표시해요</div>
      <p class="cover-copy">© 2026 한글 탐정 · @moool.229 · 집과 교실에서 자유롭게 인쇄해 쓰세요. 다시 팔거나 다른 곳에 올리는 건 안 돼요.</p>
      <footer class="sheet-foot" style="width:100%"><span>${T.label} 한글 탐정</span><span>한글 탐정</span></footer>`;
    return c;
  }

  // 정답지: 한 쪽에 4장씩 작게
  function renderAnswerPage(ps, topicKey) {
    const T = window.TOPICS[topicKey];
    const page = el("article", "sheet answer-page is-answer");
    { const ah = el("h2", "answer-page-h"); ah.innerHTML = `${ico(T)} ${T.label} 한글 탐정 · 정답`; page.append(ah); }
    const box = el("div", "answer-grid");
    ps.forEach(p => {
      const card = el("div", "mini");
      card.style.setProperty("--n", p.size);
      card.append(el("p", "mini-h", p.label));
      const wrap = el("div", "grid-wrap");
      const grid = el("div", "grid");
      grid.style.gridTemplateColumns = `repeat(${p.size}, 1fr)`;
      p.board.forEach(row => row.forEach(ch => grid.append(el("div", "cell", ch))));
      const svg = document.createElementNS(SVGNS, "svg");
      svg.setAttribute("viewBox", `0 0 ${p.size} ${p.size}`); svg.setAttribute("class", "marks");
      wrap.append(svg, grid); card.append(wrap);
      p.words.forEach((w, i) => drawMark(svg, w, HUES[i % HUES.length]));
      box.append(card);
    });
    page.append(box);
    const foot = el("footer", "sheet-foot");
    foot.innerHTML = `<span>정답</span><span>한글 탐정</span>`;
    page.append(foot);
    return page;
  }

  /* ---------- 나라 낱말 국기 (찾은 낱말을 누르면 크게) ---------- */
  const flagCache = {};
  function addFlag(li, word) {
    const url = window.flagUrl && window.flagUrl(word, 80);
    if (!url || li.querySelector(".wflag")) return;
    const im = el("img", "wflag"); im.src = url; im.alt = ""; im.draggable = false;
    li.append(im); li.classList.add("has-flag");
    // 큰 국기를 미리 받아 둬서 누르자마자 바로 뜨게
    const big = new Image(); big.decoding = "async"; big.src = window.flagUrl(word, 640); flagCache[word] = big;
    li.setAttribute("role", "button"); li.tabIndex = 0; li.title = "눌러서 국기 보기";
    const open = () => showFlag(word);
    li.addEventListener("click", open);
    li.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  }
  function showFlag(word) {
    let pop = document.getElementById("flagPop");
    if (!pop) {
      pop = el("div", "flag-pop"); pop.id = "flagPop";
      pop.innerHTML = `<div class="flag-card" role="dialog" aria-modal="true"><button type="button" class="flag-x" aria-label="닫기">✕</button><img alt="" /><b></b></div>`;
      document.body.append(pop);
      pop.addEventListener("click", e => { if (e.target === pop || e.target.closest(".flag-x")) pop.classList.remove("on"); });
      document.addEventListener("keydown", e => { if (e.key === "Escape") pop.classList.remove("on"); });
    }
    const im = pop.querySelector("img"), c = flagCache[word];
    im.src = c && c.complete ? c.src : window.flagUrl(word, 640);
    pop.querySelector("img").alt = `${word} 국기`;
    pop.querySelector("b").textContent = word;
    pop.classList.remove("on"); void pop.offsetWidth; pop.classList.add("on");
    window.HPSound && window.HPSound.hint && window.HPSound.hint();
  }

  /* ---------- 화면에서 풀기 (끌어서 고르기) ---------- */
  function makePlayable(sheet, p, onWin) {
    const grid = sheet.querySelector(".grid"), svg = sheet.querySelector(".marks");
    const found = new Set();
    const S = window.HPSound;
    let start = null, temp = null, lastLen = 0, startedAt = 0, peeked = false, hintIdx = -1, tapN = -1;
    const cellAt = (e) => {
      const t = document.elementFromPoint(e.clientX, e.clientY);
      return t && t.classList && t.classList.contains("cell") && grid.contains(t) ? { x: +t.dataset.x, y: +t.dataset.y } : null;
    };
    const lineTo = (a, b) => {
      const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
      const ax = Math.abs(b.x - a.x), ay = Math.abs(b.y - a.y);
      if (!(ax === 0 || ay === 0 || ax === ay)) return null;
      return { x: a.x, y: a.y, dx, dy, len: Math.max(ax, ay) + 1 };
    };
    grid.addEventListener("pointerdown", (e) => {
      const c = cellAt(e); if (!c) return;
      e.preventDefault(); start = c; lastLen = 1;
      if (!startedAt) startedAt = Date.now();
      S && (S.unlock(), S.tick(0));
      grid.setPointerCapture(e.pointerId);
      temp = drawMark(svg, { ...c, dx: 0, dy: 0, len: 1 }, "var(--sel)", "temp");
    });
    grid.addEventListener("pointermove", (e) => {
      if (!start || !temp) return;
      const c = cellAt(e); if (!c) return;
      const l = lineTo(start, c); if (!l) return;
      temp.setAttribute("x2", l.x + l.dx * (l.len - 1) + 0.5); temp.setAttribute("y2", l.y + l.dy * (l.len - 1) + 0.5);
      temp._l = l;
      if (l.len !== lastLen) { lastLen = l.len; S && S.tick(l.len - 1); }
    });
    const end = () => {
      if (!start) return;
      const l = temp && (temp._l || { ...start, dx: 0, dy: 0, len: 1 });
      temp && temp.remove(); temp = null; start = null;
      if (!l) return;
      // 한 칸만 톡 누름: 이미 찾은 나라 낱말의 글자면 국기 보여 주기 (겹친 칸은 누를 때마다 번갈아)
      if (l.len === 1 && window.flagUrl) {
        const on = p.words.filter(w => found.has(w.word) && window.flagUrl(w.word) &&
          Array.from({ length: w.len }, (_, k) => [w.x + w.dx * k, w.y + w.dy * k]).some(([cx, cy]) => cx === l.x && cy === l.y));
        if (on.length) { tapN = (tapN + 1) % on.length; showFlag(on[tapN].word); return; }
      }
      const read = []; for (let i = 0; i < l.len; i++) read.push(p.board[l.y + l.dy * i][l.x + l.dx * i]);
      const s = read.join(""), rs = [...read].reverse().join("");
      const hit = p.words.find(w => !found.has(w.word) && (w.word === s || w.word === rs) &&
        sameCells(w, l));
      if (hit) {
        found.add(hit.word);
        const i = p.words.indexOf(hit);
        drawMark(svg, hit, HUES[i % HUES.length], "pop");
        const doneLi = sheet.querySelector(`.word[data-word="${hit.word}"]`);
        doneLi.classList.add("done");
        addFlag(doneLi, hit.word);
        if (found.size === p.words.length) {
          S && S.win();
          onWin && onWin({ secs: Math.round((Date.now() - (startedAt || Date.now())) / 1000), peeked });
        } else S && S.ok();
      } else if (l.len > 1) {
        S && S.miss();
        grid.classList.remove("shake"); void grid.offsetWidth; grid.classList.add("shake");
      }
    };
    grid.addEventListener("pointerup", end);
    grid.addEventListener("pointercancel", end);
    return {
      // 힌트: 아직 못 찾은 낱말 하나의 첫 글자를 잠깐 반짝임
      hint() {
        const left = p.words.filter(w => !found.has(w.word));
        if (!left.length) return;
        hintIdx = (hintIdx + 1) % left.length;
        const w = left[hintIdx];
        const c = grid.querySelector(`.cell[data-x="${w.x}"][data-y="${w.y}"]`);
        grid.querySelectorAll(".cell.hint").forEach(x => x.classList.remove("hint"));
        void c.offsetWidth; c.classList.add("hint");
        const li = sheet.querySelector(`.word[data-word="${w.word}"]`);
        li && (li.classList.remove("hinted"), void li.offsetWidth, li.classList.add("hinted"));
        S && (S.unlock(), S.hint());
        setTimeout(() => { c.classList.remove("hint"); li && li.classList.remove("hinted"); }, 2600);
      },
      reveal(on) {
        if (on) peeked = true;
        svg.querySelectorAll(".mark.peek").forEach(m => m.remove());
        if (on) p.words.forEach((w, i) => { if (!found.has(w.word)) drawMark(svg, w, HUES[i % HUES.length], "peek"); });
      }
    };
  }
  function sameCells(w, l) {
    const a = new Set(), b = new Set();
    for (let i = 0; i < w.len; i++) a.add((w.x + w.dx * i) + "," + (w.y + w.dy * i));
    for (let i = 0; i < l.len; i++) b.add((l.x + l.dx * i) + "," + (l.y + l.dy * i));
    return a.size === b.size && [...a].every(k => b.has(k));
  }

  /* ---------- 앱 ---------- */
  const qs = new URLSearchParams(location.search);
  const state = {
    topic: qs.get("topic") || "animals",
    level: qs.get("level") || "easy",
    seed: +qs.get("seed") || 0,   // 0 이면 build 에서 새 낱말 위주로 고름
    count: +qs.get("count") || 0,
    withAnswer: false,
  };
  function newSeed() { return 1000 + Math.floor(Math.random() * 899000); }

  /* ---------- 최근에 나온 낱말 피하기 (이 기기에 주제별로 기억) ---------- */
  const KEY_RECENT = "hp-recent";
  const loadRecent = () => { try { return JSON.parse(localStorage.getItem(KEY_RECENT)) || {}; } catch (e) { return {}; } };
  function rememberWords(topic, level, words, want) {
    const all = loadRecent();
    let list = (all[topic] || []).filter(w => !words.includes(w));
    list.push(...words);
    // 이 단계에서 아직 안 나온 낱말이 한 판 만들 만큼 안 남으면, 방금 판만 남기고 처음부터
    const pool = wordPool(topic, level);
    if (pool.filter(w => !list.includes(w)).length < want) list = [...words];
    all[topic] = list.slice(-200);
    try { localStorage.setItem(KEY_RECENT, JSON.stringify(all)); } catch (e) {}
  }
  const recentSet = (topic) => new Set(loadRecent()[topic] || []);
  window.HangulPuzzle = { makePuzzle, renderSheet, LEVELS };

  // 전체 모음 표지
  function renderBookCover(n) {
    const c = el("article", "sheet cover book-cover");
    const ems = Object.values(window.TOPICS).map(t => `<span>${ico(t)}</span>`).join("");
    c.innerHTML = `<div class="bc-emojis">${ems}</div>
      <p class="cover-kicker">숨은 낱말을 찾아라 · 모음집</p>
      <h1 class="cover-h"><img class="ico" src="img/brand.png" alt="" draggable="false"> 한글 탐정</h1>
      <p class="bc-sub">5가지 주제 × 3단계 · 퍼즐 ${n * 15}장 · 정답지 포함</p>
      <div class="bc-grid">
        <div><b>5가지 주제</b><span>동물 · 탈것 · 음식 · 사물 · 나라</span></div>
        <div><b>3단계</b><span>쉬움 6×6 · 보통 8×8 · 어려움 10×10</span></div>
        <div><b>주제마다 ${n * 3}장</b><span>쉬움 ${n}장 → 보통 ${n}장 → 어려움 ${n}장</span></div>
        <div><b>정답지</b><span>주제마다 맨 뒤에 4장씩 모아서</span></div>
      </div>
      <div class="cover-how"><b>이렇게 쓰세요</b><br>1. 다음 쪽 목차에서 아이가 좋아하는 주제를 골라요<br>2. 쉬움부터 시작해서 잘 풀면 다음 단계로 올라가요<br>3. 필요한 쪽만 골라 인쇄해도 돼요</div>
      <p class="cover-copy">© 2026 한글 탐정 · @moool.229 · 집과 교실에서 자유롭게 인쇄해 쓰세요. 다시 팔거나 다른 곳에 올리는 건 안 돼요.</p>
      <footer class="sheet-foot" style="width:100%"><span>한글 탐정</span><span></span></footer>`;
    return c;
  }
  // 목차
  function renderToc(info, n) {
    const c = el("article", "sheet toc");
    const rows = info.map(t => {
      const T = window.TOPICS[t.tk];
      const cell = (pg, len) => `<td><a href="#p-${pg}">${pg}~${pg + len - 1}</a></td>`;
      return `<tr><th><a href="#p-${t.cover}"><span>${ico(T)}</span>${T.label}</a></th><td><a href="#p-${t.cover}">${t.cover}</a></td>${cell(t.pg.easy, n)}${cell(t.pg.normal, n)}${cell(t.pg.hard, n)}${cell(t.pg.ans, t.pg.ansN)}</tr>`;
    }).join("");
    c.innerHTML = `<p class="cover-kicker">목차</p>
      <h1 class="toc-h">어디부터 풀어 볼까요?</h1>
      <p class="toc-sub">숫자는 쪽 번호예요. 쪽 번호는 각 장 맨 아래 가운데에 있어요.</p>
      <table class="toc-t"><thead><tr><th>주제</th><th>표지</th><th>쉬움 ★</th><th>보통 ★★</th><th>어려움 ★★★</th><th>정답지</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="toc-levels">${Object.values(LEVELS).map(L => `<div><b>${L.label}</b><span>${L.size}×${L.size} 글자판 · 낱말 ${L.count}개</span><small>${L.note}</small></div>`).join("")}</div>
      <footer class="sheet-foot" style="width:100%"><span>한글 탐정</span><span></span></footer>`;
    return c;
  }

  // 주제별 묶음 인쇄 모드: ?book=1&topic=animals (topic=all 이면 표지·목차 + 다섯 주제 모두)
  if (qs.get("book")) {
    document.body.classList.add("book-mode");
    const n = +qs.get("n") || 10;
    const root = document.getElementById("book");
    const all = state.topic === "all";
    const topics = all ? Object.keys(window.TOPICS) : [state.topic];
    const ansN = Math.ceil(n * 3 / 4);
    // 쪽 번호 미리 셈
    let page = all ? 3 : 1;
    const info = topics.map(tk => {
      const cover = page;
      const pg = { easy: cover + 1, normal: cover + 1 + n, hard: cover + 1 + 2 * n, ans: cover + 1 + 3 * n, ansN };
      page = pg.ans + ansN;
      return { tk, cover, pg };
    });
    if (all) { root.append(renderBookCover(n)); root.append(renderToc(info, n)); }
    info.forEach(({ tk, pg }) => {
      root.append(renderCover(tk, n, pg));
      const ps = [];
      Object.keys(LEVELS).forEach((lk, li) => {
        for (let i = 1; i <= n; i++) {
          // 주제·단계·번호마다 늘 같은 퍼즐
          const p = makePuzzle(tk, lk, 100003 + Object.keys(window.TOPICS).indexOf(tk) * 10007 + li * 1009 + i * 97);
          p.label = `${window.TOPICS[tk].label} · ${LEVELS[lk].label} ${i}`;
          ps.push(p); root.append(renderSheet(p));
        }
      });
      for (let i = 0; i < ps.length; i += 4) root.append(renderAnswerPage(ps.slice(i, i + 4), tk));
    });
    // 모든 장에 쪽 번호
    [...root.children].forEach((sh, i) => {
      sh.id = `p-${i + 1}`;
      const a = el("span", "pno", String(i + 1));
      const f = sh.querySelector(".sheet-foot");
      f && f.insertBefore(a, f.lastElementChild);
    });
    // 휴대폰에서 「PDF 받기」를 누르면 이 화면이 열린다 → 위에 인쇄 버튼 (인쇄·PDF 만들 때는 안 보임)
    {
      // 휴대폰 인쇄는 종이 크기·여백을 휴대폰이 정해서(레터 용지일 때도 있음) A4에 꽉 맞춘 틀이 다음 장으로 밀린다 → 휴대폰에서는 작게 맞추는 인쇄 규칙을 쓴다
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) || qs.get("phone"))
        document.documentElement.classList.add("touch-print");
      const name = all ? "다섯 주제 모음" : `${window.TOPICS[state.topic].label} 한글 탐정`;
      const bar = el("div", "book-bar no-print");
      bar.innerHTML = `<a class="bb-back" href="./#downloads" aria-label="돌아가기">‹</a><b>${name} <small>${root.children.length}쪽</small></b><button type="button" class="btn btn-main" id="bbPrint">인쇄하기</button>`;
      const help = el("div", "book-help no-print");
      const inApp = /Instagram|FBAN|FBAV|FB_IAB|KAKAOTALK|NAVER\(inapp|Line\/|DaumApps/i.test(navigator.userAgent);
      help.innerHTML = (inApp
        ? `<p class="bb-warn"><b>여기서는 인쇄가 안 될 수 있어요.</b><br>오른쪽 위 ⋯ 를 눌러 <b>「브라우저에서 열기」</b>로 다시 연 다음 인쇄하기를 눌러 주세요.</p><button type="button" class="btn" id="bbCopy">이 화면 주소 복사</button>`
        : "")
        + `<p>프린터에서 <b>용지 A4</b>, <b>배율 100%</b>로 인쇄하면 딱 맞아요. 필요한 쪽만 골라 뽑아도 돼요.</p>`
        + `<p><a href="pdf/${all ? "all" : state.topic}.pdf">PDF 파일로 열기</a></p>`;
      root.parentNode.insertBefore(bar, root); root.parentNode.insertBefore(help, root);
      bar.querySelector("#bbPrint").addEventListener("click", () => {
        try { window.print(); } catch (e) { alert("이 화면에서는 인쇄를 열 수 없어요. 사파리나 크롬에서 다시 열어 주세요."); }
      });
      const cp = help.querySelector("#bbCopy");
      cp && cp.addEventListener("click", () => {
        const done = () => { cp.textContent = "주소를 복사했어요"; };
        navigator.clipboard ? navigator.clipboard.writeText(location.href).then(done, () => prompt("주소를 길게 눌러 복사하세요", location.href)) : prompt("주소를 길게 눌러 복사하세요", location.href);
      });
    }
    document.body.dataset.ready = "1";
    return;
  }

  const stage = document.getElementById("stage");
  let game = null;

  function fmtTime(s) { return s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; }
  function fmtDate(t) { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }
  function renderHistory(fresh) {
    const H = window.HPHistory; if (!H) return;
    const a = H.all(), st = H.stats();
    document.getElementById("hToday").textContent = st.today;
    document.getElementById("hTotal").textContent = st.total;
    document.getElementById("hStreak").textContent = st.streak;
    // 주제별로 몇 장 풀었는지 한 줄로 (스티커를 하나씩 늘어놓지 않음)
    const board = document.getElementById("stickers");
    const lastTopic = a.length ? a[a.length - 1].topic : null;
    board.innerHTML = Object.keys(window.TOPICS).map(k => {
      const T = window.TOPICS[k], rs = a.filter(r => r.topic === k);
      const n = lv => rs.filter(r => r.level === lv).length;
      const st = rs.reduce((m, r) => m + (r.count || 5) * ({ easy: 1, normal: 2, hard: 3 }[r.level] || 1), 0);
      return `<li class="${rs.length ? "has" : ""}${fresh && k === lastTopic ? " new" : ""}"><span class="ts-ic">${ico(T)}</span>
        <b>${T.label} <em>${rs.length}장</em></b>
        <small>쉬움 ${n("easy")} · 보통 ${n("normal")} · 어려움 ${n("hard")}</small><i>★ ${st}</i></li>`;
    }).join("");
    const list = document.getElementById("hList");
    list.innerHTML = a.length ? "" : `<li class="h-empty">아직 기록이 없어요. 퍼즐을 다 풀면 여기에 쌓여요.</li>`;
    a.slice(-5).reverse().forEach(r => {
      const T = window.TOPICS[r.topic], L = LEVELS[r.level];
      const li = el("li");
      li.innerHTML = `<span>${ico(T)}</span><b>${T.label} · ${L.label} <em class="h-star">★ ${(r.count || 5) * ({ easy: 1, normal: 2, hard: 3 }[r.level] || 1)}</em></b><small>낱말 ${r.count}개 · ${fmtTime(r.secs)}</small><time>${fmtDate(r.t)}</time>`;
      list.append(li);
    });
    document.getElementById("hMore").textContent = a.length > 5 ? `최근 5개만 보여요 (모두 ${a.length}장)` : "";
    if (window.HPDetective) window.HPDetective.render(a);
  }
  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = el("div", "confetti");
    const colors = ["#e4572e", "#ffb74d", "#4fc3f7", "#81c784", "#ba68c8", "#f06292"];
    for (let i = 0; i < 70; i++) {
      const c = el("i");
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = Math.random() * 0.4 + "s";
      c.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
      c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      box.append(c);
    }
    document.body.append(box);
    setTimeout(() => box.remove(), 2600);
  }
  document.getElementById("hClear").addEventListener("click", () => {
    if (confirm("이 기기에 쌓인 푼 기록·별·계급·뱃지·스티커를 모두 지울까요? 되돌릴 수 없어요.")) { window.HPHistory.clear(); renderHistory(); }
  });
  renderHistory();

  function build() {
    const L = LEVELS[state.level];
    if (!state.count || state.count < L.min || state.count > L.max) state.count = L.count;
    const fresh = !state.seed;
    if (fresh) state.seed = newSeed();
    const avoid = fresh ? recentSet(state.topic) : null;
    let p = null;
    for (let c = state.count; !p && c >= L.min; c--) p = makePuzzle(state.topic, state.level, state.seed, c, avoid);
    rememberWords(state.topic, state.level, p.words.map(w => w.word), p.words.length);
    stage.innerHTML = "";
    const sheet = renderSheet(p);
    stage.append(sheet);
    const ans = renderSheet(p, { answer: true });
    ans.classList.add("print-answer");
    if (!state.withAnswer) ans.classList.add("no-print");
    stage.append(ans);
    game = makePlayable(sheet, p, ({ secs, peeked }) => {
      const win = document.getElementById("win");
      const T = window.TOPICS[state.topic];
      if (!peeked && window.HPHistory) {
        const D = window.HPDetective, before = D && D.compute(window.HPHistory.all());
        window.HPHistory.add({ t: Date.now(), topic: state.topic, level: state.level, count: p.words.length, secs });
        renderHistory(true);
        const got = p.words.length * { easy: 1, normal: 2, hard: 3 }[state.level];
        win.innerHTML = `<span>${ico(T)}</span><div>다 찾았어요!<small>별 ${got}개 받았어요 · ${fmtTime(secs)}</small></div>`;
        if (D) D.celebrate(before, D.compute(window.HPHistory.all()));
      } else {
        win.innerHTML = `<span>🎉</span><div>다 찾았어요!<small>정답을 본 퍼즐은 스티커가 없어요</small></div>`;
      }
      confetti();
      win.hidden = false; win.classList.remove("show"); void win.offsetWidth; win.classList.add("show");
      setTimeout(() => { win.hidden = true; }, 3200);
    });
    const cv = document.getElementById("countVal");
    cv.textContent = `${p.words.length}개`;
    document.getElementById("countMinus").disabled = state.count <= L.min;
    document.getElementById("countPlus").disabled = state.count >= L.max;
    document.getElementById("countRange").textContent = `${L.min}~${L.max}개`;
    const sw = document.getElementById("countStars");
    if (sw) sw.textContent = `다 풀면 별 ${p.words.length * ({ easy: 1, normal: 2, hard: 3 }[state.level])}개`;
    // 넓은 화면: 찾을 낱말 목록 바로 아래 「새 퍼즐」 버튼 (목록과 함께 따라옴)
    const nb = el("button", "words-new"); nb.type = "button";
    nb.innerHTML = `<span class="fab-ic"><svg class="ic-tiles" viewBox="0 0 48 48" aria-hidden="true"><rect x="4" y="4" width="18" height="18" rx="4" fill="#fff"/><rect x="26" y="4" width="18" height="18" rx="4" fill="#ffd86b" transform="rotate(12 35 13)"/><rect x="4" y="26" width="18" height="18" rx="4" fill="#ffd86b" transform="rotate(-10 13 35)"/><rect x="26" y="26" width="18" height="18" rx="4" fill="#fff"/><text x="13" y="18.5" font-family="Maplestory" font-size="12" text-anchor="middle" fill="#e4572e">가</text><text x="35" y="40.5" font-family="Maplestory" font-size="12" text-anchor="middle" fill="#e4572e">나</text></svg></span>새 퍼즐`;
    nb.addEventListener("click", () => newPuzzleFromSheet());
    sheet.querySelector(".words").append(nb);
    // 새 퍼즐 효과: 글자 칸이 물결처럼 뒤집히며 나타남
    if (state.deal) {
      state.deal = false;
      sheet.querySelectorAll(".grid .cell").forEach(c => c.style.setProperty("--d", ((+c.dataset.x + +c.dataset.y) * 28) + "ms"));
      sheet.classList.add("deal");
      setTimeout(() => sheet.classList.remove("deal"), 1400);  // 끝나면 치워야 힌트 반짝임이 보임
      window.HPSound && (window.HPSound.unlock(), window.HPSound.shuffle());
    }
    document.querySelectorAll("[data-topic-btn]").forEach(b => b.setAttribute("aria-pressed", b.dataset.topicBtn === state.topic));
    document.querySelectorAll("[data-level-btn]").forEach(b => b.setAttribute("aria-pressed", b.dataset.levelBtn === state.level));
    document.body.dataset.topic = state.topic;
    const u = new URL(location.href);
    u.searchParams.set("topic", state.topic); u.searchParams.set("level", state.level); u.searchParams.delete("seed"); u.searchParams.set("count", state.count);
    history.replaceState(null, "", u);
  }

  document.querySelectorAll("[data-topic-btn]").forEach(b => b.addEventListener("click", () => { state.topic = b.dataset.topicBtn; state.seed = 0; state.deal = true; build(); }));
  document.querySelectorAll("[data-level-btn]").forEach(b => b.addEventListener("click", () => { state.level = b.dataset.levelBtn; state.count = 0; state.seed = 0; state.deal = true; build(); }));
  document.getElementById("countMinus").addEventListener("click", () => { state.count--; state.seed = 0; state.deal = true; build(); });
  document.getElementById("countPlus").addEventListener("click", () => { state.count++; state.seed = 0; state.deal = true; build(); });
  // 소리 켜기·끄기
  const muteBtn = document.getElementById("mute");
  const paintMute = () => { const m = window.HPSound && window.HPSound.muted;
    muteBtn.setAttribute("aria-pressed", m ? "true" : "false"); muteBtn.textContent = m ? "🔇 소리 꺼짐" : "🔊 소리 켜짐"; };
  muteBtn.addEventListener("click", () => { const S = window.HPSound; S.unlock(); S.setMuted(!S.muted); paintMute(); if (!S.muted) S.ok(); });
  paintMute();
  document.getElementById("new").addEventListener("click", () => { state.seed = 0; state.deal = true; build(); });
  document.getElementById("print").addEventListener("click", () => window.print());
  // 휴대폰·태블릿은 PDF 파일이 그냥 열려 버리고 인쇄 버튼이 없어서, 인쇄 버튼이 있는 인쇄용 화면으로 보낸다
  const touchDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (touchDevice) {
    document.querySelectorAll(".dl-card, .dl-all").forEach(a => {
      const m = (a.getAttribute("href") || "").match(/pdf\/(\w+)\.pdf/); if (!m) return;
      a.href = `?book=1&topic=${m[1]}&n=10`; a.removeAttribute("download");
      const go = a.querySelector(".dl-go"); if (go) go.textContent = "열어서 인쇄하기";
    });
    const all = document.querySelector(".dl-all");
    if (all) all.innerHTML = '다섯 주제 한 번에 열어서 인쇄하기 <small>(퍼즐 150장)</small>';
    const dp = document.querySelector(".dl-head p");
    if (dp) dp.textContent = "주제마다 퍼즐 30장이 쉬운 것부터 차례로 들어 있어요. 열린 화면 위의 「인쇄하기」를 누르면 돼요.";
  }
  document.getElementById("hint").addEventListener("click", () => game.hint());
  // 따라다니는 「새 퍼즐」 버튼: 퍼즐이 화면에 보일 때만 나타남
  const fab = document.getElementById("fabNew");
  fab.addEventListener("click", () => newPuzzleFromSheet());
  function newPuzzleFromSheet() {
    state.seed = 0; state.deal = true; build();
    const sh = stage.querySelector(".sheet"); const r = sh.getBoundingClientRect();
    if (r.top < 0 || r.top > innerHeight * 0.5) sh.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => es.forEach(e => fab.classList.toggle("on", e.isIntersecting)), { threshold: 0.15 }).observe(stage);
  } else fab.classList.add("on");
  const ansToggle = document.getElementById("withAnswer");
  ansToggle.addEventListener("change", () => { state.withAnswer = ansToggle.checked;
    document.querySelector(".print-answer").classList.toggle("no-print", !state.withAnswer); });

  build();
})();
