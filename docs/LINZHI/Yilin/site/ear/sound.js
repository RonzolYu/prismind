/* 练耳房的声音：按需载入音色采样，用音频时钟排定每个音。 */
window.EarRoom = (() => {
  'use strict';
  const base = document.currentScript.src.replace(/sound\.js.*$/, '');
  const banks = {}, waiting = {};
  let ac, bus, live = null;
  const NAMES = { piano: '钢琴', guitar: '吉他', strings: '弦乐', flute: '长笛', voice: '人声' };

  function context() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      bus = ac.createDynamicsCompressor();
      bus.threshold.value = -14; bus.ratio.value = 4; bus.attack.value = 0.004;
      bus.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function receive(id, info, code) {
    const raw = atob(code), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    context().decodeAudioData(bytes.buffer, (buffer) => {
      // 编码器会在开头补一小段静音，长度随浏览器而变，用 0.1 秒处的脉冲校准。
      const x = buffer.getChannelData(0), n = Math.floor(buffer.sampleRate * 0.35);
      let peak = 0;
      for (let i = 1; i < n; i++) if (Math.abs(x[i]) > Math.abs(x[peak])) peak = i;
      banks[id] = { ...info, buffer, shift: peak / buffer.sampleRate - info.mark };
      waiting[id].ok(banks[id]);
    }, (e) => waiting[id].fail(e || Error('decode')));
  }
  function load(id) {
    if (waiting[id]) return waiting[id].done;
    const w = (waiting[id] = {});
    w.done = new Promise((ok, fail) => { w.ok = ok; w.fail = fail; });
    const s = document.createElement('script');
    s.src = base + id + '.js';
    s.onerror = () => { delete waiting[id]; s.remove(); w.fail(Error('音色没有载入')); };
    document.head.append(s);
    return w.done;
  }
  function note(out, bank, midi, at, dur, vel) {
    const near = bank.notes.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));
    const rate = 2 ** ((midi - near) / 12), src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = bank.buffer; src.playbackRate.value = rate;
    const from = bank.head + bank.shift + bank.notes.indexOf(near) * bank.step;
    const hold = Math.min(dur, bank.length / rate - 0.12);
    g.gain.setValueAtTime(vel, at);
    g.gain.setValueAtTime(vel, at + Math.max(0.02, hold - 0.04));
    g.gain.exponentialRampToValueAtTime(0.0008, at + hold + 0.1);
    src.connect(g).connect(out);
    src.start(at, from, bank.length); src.stop(at + hold + 0.14);
  }
  function click(out, at, strong) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = strong ? 1760 : 1175;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(strong ? 0.34 : 0.2, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.055);
    o.connect(g).connect(out); o.start(at); o.stop(at + 0.07);
  }
  function stop() { live?.stop(); }
  /* events: {at, dur, midi, vel} 或 {at, click, strong}，时间以秒计。 */
  async function play(events, { inst = 'piano', onTick, onEnd, tail = 0.25 } = {}) {
    context(); stop();
    const token = (live = { stop() { token.dead = true; if (live === token) live = null; onEnd?.(false); } });
    const bank = events.some((e) => e.midi != null) ? await load(inst) : null;
    if (token.dead) return null;
    if (ac.state !== 'running') await ac.resume();
    if (token.dead) return null;
    const out = ac.createGain(); out.gain.value = 0.9; out.connect(bus);
    const t0 = ac.currentTime + 0.09;
    for (const e of events) e.midi == null ? e.click && click(out, t0 + e.at, e.strong) : note(out, bank, e.midi, t0 + e.at, e.dur, e.vel ?? 0.8);
    const end = Math.max(...events.map((e) => e.at + (e.dur || 0.06))) + tail;
    token.time = () => ac.currentTime - t0;
    token.stop = (done = false) => {
      if (token.dead) return;
      token.dead = true; clearInterval(timer);
      if (live === token) live = null;
      out.gain.cancelScheduledValues(ac.currentTime);
      out.gain.setTargetAtTime(0, ac.currentTime, done ? 0.08 : 0.018);
      setTimeout(() => out.disconnect(), 500);
      onEnd?.(done);
    };
    const timer = setInterval(() => {
      const t = ac.currentTime - t0;
      onTick?.(t);
      if (t >= end) token.stop(true);
    }, 20);
    return token;
  }

  /* 跟唱：取麦克风的基频，只在本页计算，不录音也不上传。 */
  async function listen(onPitch) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    context();
    const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser();
    an.fftSize = 2048; src.connect(an);
    const x = new Float32Array(an.fftSize);
    const timer = setInterval(() => { an.getFloatTimeDomainData(x); onPitch(pitch(x, ac.sampleRate)); }, 24);
    return () => { clearInterval(timer); src.disconnect(); stream.getTracks().forEach((t) => t.stop()); };
  }
  // 归一化平方差法，返回带小数的 MIDI 音高，听不清时返回 null。
  function pitch(x, rate) {
    const n = x.length, half = n >> 1;
    let power = 0;
    for (let i = 0; i < n; i++) power += x[i] * x[i];
    if (Math.sqrt(power / n) < 0.006) return null;
    const lo = Math.floor(rate / 1100), hi = Math.min(half, Math.floor(rate / 70));
    const s = new Float32Array(hi + 2);
    for (let lag = lo; lag <= hi + 1; lag++) {
      let a = 0, m = 0;
      for (let i = 0; i < half; i++) { a += x[i] * x[i + lag]; m += x[i] * x[i] + x[i + lag] * x[i + lag]; }
      s[lag] = m ? (2 * a) / m : 0;
    }
    let best = 0;
    for (let i = lo + 1; i <= hi; i++) if (s[i] > s[i - 1] && s[i] >= s[i + 1]) best = Math.max(best, s[i]);
    if (best < 0.82) return null;
    for (let i = lo + 1; i <= hi; i++)
      if (s[i] > s[i - 1] && s[i] >= s[i + 1] && s[i] > best * 0.92) {
        const d = (s[i + 1] - s[i - 1]) / (2 * (2 * s[i] - s[i - 1] - s[i + 1]) || 1);
        return 69 + 12 * Math.log2(rate / (i + d) / 440);
      }
    return null;
  }
  return { NAMES, receive, load, play, stop, listen, pitch, now: () => live?.time?.() ?? null, playing: () => !!live, banks };
})();
