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
  let count = 0, ti = 0;

  // 6×6 칸 미리 만들기
  for (let i = 0; i < 36; i++) grid.append(Object.assign(document.createElement("span"), { className: "demo-cell" }));
  const cells = [...grid.children];

  function next() {
    const topic = topics[ti++ % topics.length];
    const p = makePuzzle(topic, "easy", 1000 + Math.floor(Math.random() * 1e6));
    count++;
    document.getElementById("demoCount").textContent = count;
    document.getElementById("demoEmoji").innerHTML = `<img class="ico" src="${window.TOPICS[topic].icon}" alt="" draggable="false">`;
    document.getElementById("demoTitle").textContent = `${window.TOPICS[topic].label} 한글 탐정`;
    svg.innerHTML = "";
    cells.forEach((c, i) => {
      const ch = p.board[Math.floor(i / 6)][i % 6];
      if (reduce) { c.textContent = ch; return; }
      c.classList.remove("flip"); void c.offsetWidth;
      c.style.animationDelay = `${(i % 6 + Math.floor(i / 6)) * 35}ms`;
      c.classList.add("flip");
      setTimeout(() => { c.textContent = ch; }, (i % 6 + Math.floor(i / 6)) * 35 + 140);
    });
    // 찾은 것처럼 낱말 두 개에 색칠
    p.words.slice(0, 2).forEach((w, k) => setTimeout(() => {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", w.x + 0.5); l.setAttribute("y1", w.y + 0.5);
      l.setAttribute("x2", w.x + w.dx * (w.len - 1) + 0.5); l.setAttribute("y2", w.y + w.dy * (w.len - 1) + 0.5);
      l.setAttribute("stroke", HUES[(count + k) % HUES.length]);
      l.setAttribute("class", "demo-mark");
      svg.append(l);
    }, reduce ? 0 : 700 + k * 450));
  }
  next();
  if (!reduce) setInterval(next, 2600);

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
