// Sounds and music, made up by a tiny synthesizer. No recordings.
const Sound = (() => {
  let ctx = null, master = null, musicOn = true, timer = null, step = 0, sizzle = null;
  const PENT = [0, 2, 4, 7, 9];
  const hz = (n) => 261.63 * Math.pow(2, n / 12);
  function init() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return true;
  }
  function tone(f, t0, dur, type, vol, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const api = {
    unlock() { init(); },
    pop() { if (!init()) return; const t = ctx.currentTime, f = 500 + Math.random() * 400; tone(f, t, 0.12, 'triangle', 0.22); tone(f * 1.5, t + 0.04, 0.1, 'sine', 0.12); },
    swish() { if (!init()) return; const t = ctx.currentTime; tone(300 + Math.random() * 100, t, 0.08, 'sine', 0.1); },
    nope() { if (!init()) return; const t = ctx.currentTime; tone(200, t, 0.15, 'sine', 0.2); tone(160, t + 0.1, 0.18, 'sine', 0.2); },
    ding(n) { if (!init()) return; const t = ctx.currentTime, f = hz(12 + PENT[(n || 0) % 5] + (n || 0) * 2); tone(f, t, 0.5, 'sine', 0.28); tone(f * 2, t, 0.3, 'sine', 0.1); },
    fanfare(stars) { if (!init()) return; const t = ctx.currentTime, seq = stars >= 3 ? [0, 4, 7, 12, 16] : stars === 2 ? [0, 4, 7, 12] : [0, 4, 7]; seq.forEach((n, i) => tone(hz(n + 12), t + i * 0.14, 0.4, 'triangle', 0.25)); },
    startSizzle() {
      if (!init() || sizzle) return;
      const len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4000;
      const g = ctx.createGain(); g.gain.value = 0.05; src.connect(f); f.connect(g); g.connect(master); src.start(); sizzle = { src, g };
    },
    stopSizzle() { if (sizzle) { try { sizzle.src.stop(); } catch (e) {} sizzle = null; } },
    music(on) {
      musicOn = on;
      if (timer) { clearInterval(timer); timer = null; }
      if (!on || !init()) return;
      const bass = [0, 0, 5, 7], tick = () => {
        if (!ctx || ctx.state !== 'running') return;
        const t = ctx.currentTime + 0.05, bar = Math.floor(step / 8) % 4, beat = step % 8;
        if (beat % 2 === 0) tone(hz(bass[bar] - 12), t, 0.4, 'sine', 0.07);
        if (beat % 4 === 0) [0, 4, 7].forEach(n => tone(hz(bass[bar] + n), t, 0.9, 'triangle', 0.018));
        if (Math.random() < 0.55) tone(hz(12 + PENT[Math.floor(Math.random() * 5)] + (bar === 2 ? 5 : 0)), t, 0.3, 'sine', 0.05);
        step++;
      };
      timer = setInterval(tick, 330);
    },
    get on() { return musicOn; }
  };
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });
  return api;
})();
