/* 첫 화면: 저절로 바뀌는 퍼즐 · 0 세기 · 나타나기 */
(() => {
  if (document.body.classList.contains("book-mode") || !window.HangulPuzzle) return;
  const { makePuzzle } = window.HangulPuzzle;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const topics = Object.keys(window.TOPICS);
  const HUES = ["#ff8a65", "#4fc3f7", "#81c784", "#ba68c8", "#ffb74d"];
  const grid = document.getElementById("demoGrid");
  const svg = document.querySelector(".demo-marks");
  const NS = "http://www.w3.org/2000/svg";
  let count = 0, ti = 0, cells = [], size = 0;
  const { LEVELS } = window.HangulPuzzle;
  // 쉬움 → 보통 → 어려움 차례로 보여 준다
  const ORDER = ["easy", "normal", "hard"];
  const FONT = { 6: 1, 8: 0.8, 10: 0.66 };

  // 단계가 바뀌면 칸 수를 새로 맞춘다
  function resize(N) {
    if (N === size) return;
    size = N;
    grid.textContent = "";
    for (let i = 0; i < N * N; i++) grid.append(Object.assign(document.createElement("span"), { className: "demo-cell" }));
    cells = [...grid.children];
    grid.style.gridTemplateColumns = `repeat(${N},1fr)`;
    grid.style.backgroundSize = `calc(100%/${N}) calc(100%/${N})`;
    grid.style.setProperty("--fs", FONT[N] || 6 / N);
    svg.setAttribute("viewBox", `0 0 ${N} ${N}`);
  }

  function next() {
    const topic = topics[ti % topics.length];
    const level = ORDER[ti % ORDER.length];
    ti++;
    const p = makePuzzle(topic, level, 1000 + Math.floor(Math.random() * 1e6));
    const N = p.board.length;
    count++;
    document.getElementById("demoCount").textContent = count;
    document.getElementById("demoEmoji").innerHTML = `<img class="ico" src="${window.TOPICS[topic].icon}" alt="" draggable="false">`;
    document.getElementById("demoTitle").textContent = `${window.TOPICS[topic].label} 한글 탐정`;
    document.getElementById("demoLevel").textContent = LEVELS[level].label;
    svg.innerHTML = "";
    resize(N);
    const step = 210 / N;   // 판이 커도 뒤집히는 시간은 비슷하게
    cells.forEach((c, i) => {
      const ch = p.board[Math.floor(i / N)][i % N];
      if (reduce) { c.textContent = ch; return; }
      const d = (i % N + Math.floor(i / N)) * step;
      c.classList.remove("flip"); void c.offsetWidth;
      c.style.animationDelay = `${d}ms`;
      c.classList.add("flip");
      setTimeout(() => { c.textContent = ch; }, d + 140);
    });
    // 찾은 것처럼 낱말 몇 개에 색칠 (판이 클수록 하나씩 더)
    p.words.slice(0, N / 2 - 1).forEach((w, k) => setTimeout(() => {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", w.x + 0.5); l.setAttribute("y1", w.y + 0.5);
      l.setAttribute("x2", w.x + w.dx * (w.len - 1) + 0.5); l.setAttribute("y2", w.y + w.dy * (w.len - 1) + 0.5);
      l.setAttribute("stroke", HUES[(count + k) % HUES.length]);
      l.setAttribute("class", "demo-mark");
      svg.append(l);
    }, reduce ? 0 : 700 + k * 380));
    if (!reduce) setTimeout(next, 2400 + (N - 6) * 200);   // 큰 판은 조금 더 오래
  }
  next();

  // 1 뒤에 0이 35개: 보일 때 하나씩
  const zeros = document.getElementById("zeros");
  const fill = () => {
    let n = 0;
    const tick = () => {
      if (n >= 35) return;
      n++;
      zeros.innerHTML = group(n);
      setTimeout(tick, reduce ? 0 : 45);
    };
    tick();
  };
  // 1,000,000 처럼 세 자리마다 쉼표
  function group(n) {
    const gs = ("1" + "0".repeat(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",").split(",");
    return gs.map((g, i) => `<span class="g">${i === 0 ? `<i>${g[0]}</i>${g.slice(1)}` : g}${i < gs.length - 1 ? "," : ""}</span>`).join("");
  }

  // 화면에 들어오면 나타나기
  const io = new IntersectionObserver((ents) => ents.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    if (e.target.classList.contains("numbers") && !zeros.innerHTML) fill();
    io.unobserve(e.target);
  }), { threshold: 0.25 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));
})();
