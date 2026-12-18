/* 효과음 (브라우저에서 직접 만든 소리) · 푼 기록 */
(() => {
  /* ---------- 효과음 ---------- */
  let ctx = null;
  const KEY_MUTE = "hp-muted";
  const Sound = {
    muted: localStorage.getItem(KEY_MUTE) === "1",
    setMuted(m) { this.muted = m; localStorage.setItem(KEY_MUTE, m ? "1" : "0"); },
    unlock() {
      if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
      if (ctx && ctx.state === "suspended") ctx.resume();
    },
    // 짧은 음 하나
    tone(freq, start, dur, { type = "sine", vol = 0.18, slide = 0 } = {}) {
      if (this.muted || !ctx) return;
      const t = ctx.currentTime + start;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    },
    tick(step = 0) { this.tone(620 + step * 55, 0, 0.06, { type: "triangle", vol: 0.12 }); },
    ok() { this.tone(880, 0, 0.16, { vol: 0.2 }); this.tone(1318, 0.09, 0.28, { vol: 0.18 }); },
    miss() { this.tone(300, 0, 0.18, { type: "sine", vol: 0.12, slide: 0.7 }); },
    // 새 퍼즐: 카드 섞는 듯한 짧은 소리 + 뾰로롱
    shuffle() {
      for (let i = 0; i < 6; i++) this.tone(380 + i * 70, i * 0.035, 0.05, { type: "triangle", vol: 0.08 });
      [784, 988, 1318].forEach((f, i) => this.tone(f, 0.24 + i * 0.07, 0.22, { vol: 0.13 }));
    },
    hint() { this.tone(1046, 0, 0.12, { vol: 0.12 }); this.tone(1318, 0.1, 0.2, { vol: 0.1 }); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i * 0.11, 0.3, { type: "triangle", vol: 0.18 }));
      this.tone(1568, 0.5, 0.5, { vol: 0.12 });
    },
  };
  window.HPSound = Sound;

  /* ---------- 푼 기록 (이 기기 안에만 저장) ---------- */
  const KEY_LOG = "hp-history";
  const History = {
    all() { try { return JSON.parse(localStorage.getItem(KEY_LOG)) || []; } catch (e) { return []; } },
    add(rec) { const a = this.all(); a.push(rec); localStorage.setItem(KEY_LOG, JSON.stringify(a.slice(-1000))); },
    clear() { localStorage.removeItem(KEY_LOG); },
    stats() {
      const a = this.all();
      const day = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
      const today = day(Date.now());
      const days = new Set(a.map(r => day(r.t)));
      let streak = 0;
      for (let d = new Date(); ; d.setDate(d.getDate() - 1)) {
        if (days.has(day(d))) streak++;
        else if (streak === 0 && day(d) === today) continue; // 오늘 아직 안 풀었으면 어제부터 셈
        else break;
      }
      return { total: a.length, today: a.filter(r => day(r.t) === today).length, streak };
    },
  };
  window.HPHistory = History;
})();
