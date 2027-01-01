/* 练耳房出题：随机取材，答案与讲解由同一份数据算出。 */
window.EarQuiz = (() => {
  'use strict';
  const S = window.EarScore;
  let rand = Math.random;
  const seed = (n) => {
    rand = n == null ? Math.random : () => { n |= 0; n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const block = (notes, at, dur, vel = 0.62) => notes.map((n) => ({ at, dur, midi: n.midi ?? n, vel }));
  const roll = (notes, at, gap, dur) => notes.map((n, i) => ({ at: at + i * gap, dur: dur ?? gap * 1.6, midi: n.midi ?? n, vel: 0.72 }));

  /* 和声写作：低音在下，上方三声部以最少移动连接，避开平行五八度。 */
  const ROMAN = {
    I: [[1], [3], [5]], ii: [[2], [4], [6]], iii: [[3], [5], [7]], IV: [[4], [6], [1]], V: [[5], [7], [2]], vi: [[6], [1], [3]],
    V7: [[5], [7], [2], [4]], 'V/V': [[2], [4, 1], [6]], iv: [[4], [6, -1], [1]],
    i: [[6], [1], [3]], 'iv-': [[2], [4], [6]], 'V-': [[3], [5, 1], [7]], VI: [[4], [6], [1]]
  };
  const ROMAN_TEXT = { V7: 'V⁷', 'V/V': 'V/V', 'iv-': 'iv', 'V-': 'V' };
  const roman = (r) => ROMAN_TEXT[r] || r;
  const near = (k, [deg, acc = 0], lo, hi) => {
    const out = [];
    for (let o = -4; o <= 3; o++) { const n = S.tone(k, deg, acc, o); if (n.midi >= lo && n.midi <= hi) out.push(n); }
    return out;
  };
  function voicings(k, r, bassTone = 0) {
    const tones = ROMAN[r], out = [];
    const basses = near(k, tones[bassTone], 40, 55);
    const pool = tones.flatMap((t, i) => near(k, t, 57, 76).map((n) => ({ ...n, t: i }))).sort((a, b) => a.midi - b.midi);
    for (let a = 0; a < pool.length; a++) for (let b = a + 1; b < pool.length; b++) for (let c = b + 1; c < pool.length; c++) {
      const u = [pool[a], pool[b], pool[c]];
      if (u[2].midi - u[0].midi > 14 || u[2].midi < 62) continue;
      const have = new Set([bassTone, ...u.map((n) => n.t)]);
      if (have.size < tones.length) continue;
      if (u.filter((n) => n.t === 1).length > 1) continue;
      for (const bass of basses) out.push([{ ...bass, t: bassTone }, ...u]);
    }
    return out;
  }
  function harmonize(k, list, basses = []) {
    let prev = null;
    return list.map((r, i) => {
      const options = voicings(k, r, basses[i] || 0);
      const cost = (v) => {
        if (!prev) return Math.abs(v[0].midi - 47) + Math.abs(v[3].midi - 69) * 1.2 + rand() * 4;
        let c = Math.abs(v[0].midi - prev[0].midi) * 0.45;
        for (let j = 1; j < 4; j++) c += Math.abs(v[j].midi - prev[j].midi) * (j === 3 ? 1.1 : 1);
        for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
          const p = (prev[b].midi - prev[a].midi) % 12, q = (v[b].midi - v[a].midi) % 12;
          if (p === q && (q === 7 || q === 0) && v[a].midi !== prev[a].midi) c += 14;
        }
        return c;
      };
      prev = options.reduce((a, b) => (cost(b) < cost(a) ? b : a));
      return prev;
    });
  }
  const home = (k, minor) => harmonize(k, minor ? ['i', 'iv-', 'V-', 'i'] : ['I', 'IV', 'V', 'I']);
  const strum = (chords, step = 0.72, from = 0, last = 1.2) => chords.flatMap((c, i) => block(c, from + i * step, i === chords.length - 1 ? last : step * 0.96, 0.55));

  /* 旋律与节奏 */
  const BEATS = {
    1: [[4], [4], [2, 2], [8]],
    2: [[4], [2, 2], [6, 2], [2, 4, 2], [8], ['r2', 2], ['r4']],
    3: [[2, 2], [1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [3, 1], [6, 2], ['r2', 2], [4]],
    68: [[6], [4, 2], [2, 2, 2], [2, 4], ['r2', 2, 2]]
  };
  const sum = (c) => c.reduce((s, d) => s + (typeof d === 'string' ? +d.slice(1) : d), 0);
  function rhythm(level, bars, meter) {
    const compound = meter === '6/8', full = compound ? 12 : +meter[0] * 4, out = [];
    for (let b = 0; b < bars; b++) {
      let left = full;
      while (left) {
        let c = pick(BEATS[compound ? 68 : level].filter((x) => sum(x) <= left));
        if (!out.length && typeof c[0] === 'string') continue;
        if (b === bars - 1 && left === (compound ? 6 : 4)) c = compound ? [6] : [4];
        out.push(c); left -= sum(c);
      }
    }
    return out;
  }
  const flat = (cells) => cells.flat().map((d) => (typeof d === 'string' ? { rest: true, d: +d.slice(1) } : { d }));
  function tuneFor(level, { bars = 2, meter, k, notes } = {}) {
    meter ||= level === 1 ? '4/4' : pick(['4/4', '3/4', '2/4']);
    k ||= S.key(pick(level === 1 ? ['C'] : level === 2 ? ['C', 'G-', 'F', 'D'] : ['C', 'D', 'F', 'G-', 'Bb-', 'A-', 'Eb']));
    const lv = level === 1 ? 1 : level === 2 ? 2 : 3;
    let cells;
    for (let tries = 0; tries < 80; tries++) {
      cells = rhythm(lv, bars, meter);
      const c = flat(cells).filter((n) => !n.rest).length;
      if (!notes || (c >= notes[0] && c <= notes[1])) break;
    }
    const list = flat(cells), sung = list.filter((n) => !n.rest).length;
    const lo = level === 1 ? 0 : -1, hi = level === 1 ? 5 : 8;
    let p = pick(level === 1 ? [0, 2, 4] : [0, 2, 4, 4]), run = 0, back = 0, count = 0;
    const steps = [p];
    while (steps.length < sung) {
      count = sung - steps.length;
      const leap = level === 1 ? 0.18 : level === 2 ? 0.3 : 0.4;
      let d;
      if (back) { d = -Math.sign(back); back = 0; }
      else if (rand() < leap) { d = pick(level === 1 ? [2, -2] : [2, -2, 3, -3, 4, -4]); if (Math.abs(d) > 2) back = d; }
      else d = pick([1, -1, 1, -1, 0]);
      if (!d && run) d = pick([1, -1]);
      if (count === 2) d = Math.sign(pick([1, 6].map((v) => v - p).sort((a, b) => Math.abs(a) - Math.abs(b)).slice(0, 1)) || 1) * (Math.abs(1 - p) > 2 ? 2 : 1);
      if (count === 1) { const goal = Math.abs(p - 7) < Math.abs(p) ? 7 : 0; d = goal - p; if (Math.abs(d) > 2) d = (Math.abs(4 - p) <= 2 ? 4 : 2) - p; }
      if (p + d < lo || p + d > hi) d = -d;
      run = d ? 0 : run + 1; p += d; steps.push(p);
    }
    let j = 0;
    const from = (v, extra) => ({ ...S.tone(k, (((v % 7) + 7) % 7) + 1, 0, Math.floor(v / 7)), step: v, ...extra });
    const mel = S.melody(k, meter, list.map((n) => (n.rest ? n : from(steps[j++], { d: n.d }))));
    mel.cells = cells; mel.make = from;
    return mel;
  }
  /* 把旋律排成时间表。 */
  function sing(mel, { bpm = 84, count = false, clicks = false, vel = 0.85 } = {}) {
    const u = 60 / bpm / (mel.compound ? 6 : 4), unit = mel.compound ? 6 : 4, beats = mel.full / unit;
    const events = [], marks = [];
    let t = 0;
    const pre = count ? mel.full - mel.lead : 0;
    if (count) for (let b = 0; b * unit < pre; b++) events.push({ at: b * unit * u, click: true, strong: !b });
    t = pre * u;
    const start = t;
    for (const n of mel.notes) {
      const dur = n.d * u;
      if (!n.rest) events.push({ at: t, dur: dur * 0.97, midi: n.midi ?? 76, vel });
      marks.push({ i: n.i, a: t, b: t + dur, n }); t += dur;
    }
    if (clicks) {
      const total = t - start, lead = mel.lead ? Math.ceil(mel.lead / unit) : 0;
      for (let b = 0; b * unit * u < total - 1e-6; b++) events.push({ at: start + b * unit * u, click: true, strong: (b - lead + beats * 9) % beats === 0 });
    }
    return { events, marks, start, total: t, unit: unit * u };
  }

  /* 各类练习。每题给出 events、选项、正确键、讲解和对照试听。 */
  const INTERVALS = [
    ['m2', '小二度', 1, 1, '7→1′，导音回到主音'], ['M2', '大二度', 1, 2, '1→2，《两只老虎》开头两音'],
    ['m3', '小三度', 2, 3, '3→5，勃拉姆斯《摇篮曲》开头的跳进'], ['M3', '大三度', 2, 4, '1→3，大三和弦的下面两音'],
    ['P4', '纯四度', 3, 5, '5→1′，《友谊地久天长》的弱起'], ['TT', '增四度', 3, 6, '4→7，正好三个全音'],
    ['P5', '纯五度', 4, 7, '1→5，《小星星》第二、三音'], ['m6', '小六度', 5, 8, '3→1′，大三和弦转位后的外侧两音'],
    ['M6', '大六度', 5, 9, '5→3′，比纯五度再宽一个全音'], ['m7', '小七度', 6, 10, '5→4′，属七和弦的外侧两音'],
    ['M7', '大七度', 6, 11, '1→7，差半音就到八度'], ['P8', '纯八度', 7, 12, '1→1′，同名的音']
  ];
  const IV = Object.fromEntries(INTERVALS.map((r) => [r[0], r]));
  const QUAL = {
    maj: ['大三和弦', [[0, 0], [2, 4], [4, 7]], '下面大三度、上面小三度'], min: ['小三和弦', [[0, 0], [2, 3], [4, 7]], '下面小三度、上面大三度'],
    dim: ['减三和弦', [[0, 0], [2, 3], [4, 6]], '两个小三度叠起来，外侧是减五度'], aug: ['增三和弦', [[0, 0], [2, 4], [4, 8]], '两个大三度叠起来，外侧是增五度'],
    maj7: ['大七和弦', [[0, 0], [2, 4], [4, 7], [6, 11]], '大三和弦加大七度，顶音和根音只差半音到八度'], dom7: ['属七和弦', [[0, 0], [2, 4], [4, 7], [6, 10]], '大三和弦加小七度，三音与七音之间是三全音'],
    min7: ['小七和弦', [[0, 0], [2, 3], [4, 7], [6, 10]], '小三和弦加小七度，紧张感较弱'], hdim: ['半减七和弦', [[0, 0], [2, 3], [4, 6], [6, 10]], '减三和弦加小七度'],
    dim7: ['减七和弦', [[0, 0], [2, 3], [4, 6], [6, 9]], '相邻音全是小三度']
  };
  const MODES = {
    major: ['大调', [0, 2, 4, 5, 7, 9, 11, 12], [0, 1, 2, 3, 4, 5, 6, 7], '第三级离主音四个半音，第七级紧贴主音'],
    natural: ['自然小调', [0, 2, 3, 5, 7, 8, 10, 12], [0, 1, 2, 3, 4, 5, 6, 7], '第三、六、七级都比大调低半音'],
    harmonic: ['和声小调', [0, 2, 3, 5, 7, 8, 11, 12], [0, 1, 2, 3, 4, 5, 6, 7], '第六、七级之间有一个增二度的宽步'],
    melodic: ['旋律小调（上行）', [0, 2, 3, 5, 7, 9, 11, 12], [0, 1, 2, 3, 4, 5, 6, 7], '低的三级配高的六、七级，后半段听来像大调'],
    gong: ['宫调式', [0, 2, 4, 7, 9, 12], [0, 1, 2, 4, 5, 7], '主音上方先后是大二度、大三度'], shang: ['商调式', [0, 2, 5, 7, 10, 12], [0, 1, 3, 4, 6, 7], '没有三度，主音上方是大二度和纯四度'],
    jue: ['角调式', [0, 3, 5, 8, 10, 12], [0, 2, 3, 5, 6, 7], '没有纯五度，主音上方第一步是小三度'], zhi: ['徵调式', [0, 2, 5, 7, 9, 12], [0, 1, 3, 4, 5, 7], '没有三度，顶部以小三度到达主音'],
    yu: ['羽调式', [0, 3, 5, 7, 10, 12], [0, 2, 3, 4, 6, 7], '主音上方先小三度，再到纯四、纯五度']
  };
  const ROOTS = [[28, 0], [29, 0], [30, 0], [31, 0], [32, 0], [26, 0], [27, -1], [30, -1], [26, -1], [27, 0], [31, 1]];
  const build = (root, shape) => shape.map(([st, semi]) => {
    const idx = root[0] + st, base = S.spelled(root[0], root[1]).midi + semi;
    return S.spelled(idx, base - S.spelled(idx, 0).midi);
  });
  const fits = (notes) => notes.every((n) => Math.abs(n.alter) < 2);
  const rooted = (shapes, lo = 52, hi = 65) => { let r; do r = pick(ROOTS); while (!shapes.every((s) => fits(build(r, s))) || S.spelled(r[0], r[1]).midi < lo || S.spelled(r[0], r[1]).midi > hi); return r; };
  const choice = (keys, label) => keys.map((k) => ({ key: k, label: label(k) }));

  const TYPES = {
    degree: {
      title: '调内音级', group: 'melody', note: '听完定调的和弦，判断单音是第几级',
      levels: ['1、3、5 级', '全部七级', '加入变化音'],
      make(level) {
        const k = S.key(pick(level === 1 ? ['C', 'F', 'G-'] : Object.keys(S.KEYS)));
        const set = level === 1 ? ['1', '3', '5'] : level === 2 ? ['1', '2', '3', '4', '5', '6', '7'] : ['1', '2', 'b3', '3', '4', '#4', '5', '6', 'b7', '7'];
        const ans = pick(set), chords = home(k);
        const tone = (c) => { const acc = c[0] === '#' ? 1 : c[0] === 'b' ? -1 : 0, deg = +c.at(-1); return near(k, [deg, acc], 60, 71)[0]; };
        const events = (c = ans) => [...strum(chords), { at: 3.9, dur: 1.5, midi: tone(c).midi, vel: 0.9 }];
        const n = tone(ans), steps = [];
        for (let v = n.deg - 1 + 7 * n.oct, goal = n.deg >= 5 ? 7 * (n.oct + 1) : 7 * n.oct, d = Math.sign(goal - v); ; v += d) { steps.push(S.tone(k, (((v % 7) + 7) % 7) + 1, 0, Math.floor(v / 7))); if (v === goal || !d) break; }
        steps[0] = n;
        return {
          ask: '最后这个单音是第几级？', events: () => events(), replay: [['只听主和弦与目标音', () => [...block(chords[3], 0, 1.1, 0.55), { at: 1.3, dur: 1.5, midi: n.midi, vel: 0.9 }]]],
          options: choice(set, (c) => `${c.replace('#', '♯').replace('b', '♭')}<small>${S.SOLFA[+c.at(-1) - 1]}${c.length > 1 ? (c[0] === '#' ? ' 升' : ' 降') : ''}</small>`), answer: ans, tight: true,
          compare: (c) => [...block(chords[3], 0, 1, 0.55), { at: 1.2, dur: 1.3, midi: tone(c).midi, vel: 0.9 }],
          score: (o) => S.staff(S.melody(k, '4/4', steps.map((x, i) => ({ ...x, d: i ? 4 : 8 }))), { ...o, labels: S.degName }),
          line: ['顺着音阶走回主音', () => steps.map((x, i) => ({ at: i * 0.5, dur: i === steps.length - 1 ? 1.2 : 0.55, midi: x.midi, vel: 0.85 }))],
          why: `1 = ${k.label}，这个音是 ${S.noteName(n)}，第 ${S.degName(n)} 级。` + ({ 1: '它就是主音，听来最稳。', 3: '主和弦的三音，稳定但比主音明亮。', 5: '主和弦的五音，空而稳。', 4: '比 3 高半音，想往下落。', 7: '离主音半音，想往上走。', 2: '夹在 1 和 3 之间，可上可下。', 6: '比 5 高全音，常落回 5。' }[ans] || '它不在这个调的音阶里，会明显偏向相邻的音。')
        };
      }
    },
    interval: {
      title: '音程', group: 'melody', note: '判断两个音相距多远',
      levels: ['大二、大三、纯五、纯八', '一个八度内的常用音程', '十二种全选，可能同时发声'],
      make(level) {
        const set = [['M2', 'M3', 'P5', 'P8'], ['m2', 'M2', 'm3', 'M3', 'P4', 'P5', 'M6', 'P8'], INTERVALS.map((r) => r[0])][level - 1];
        const ans = pick(set), mode = level === 1 ? '上行' : level === 2 ? pick(['上行', '下行']) : pick(['上行', '下行', '同时']);
        const shapes = set.map((c) => [[0, 0], [IV[c][2], IV[c][3]]]), root = rooted(shapes, 55, 67);
        const pair = (c) => build(root, [[0, 0], [IV[c][2], IV[c][3]]]);
        const ev = (c) => { const [a, b] = pair(c); return mode === '同时' ? [...block([a, b], 0, 1.8, 0.75)] : roll(mode === '上行' ? [a, b] : [b, a], 0, 0.8, 1); };
        const [a, b] = pair(ans);
        return {
          ask: mode === '同时' ? '同时响起的两个音是什么音程？' : `${mode}的两个音是什么音程？`, events: () => ev(ans), options: choice(set, (c) => IV[c][1]), answer: ans,
          replay: mode === '同时' ? [['分开听', () => roll([a, b], 0, 0.8, 1)]] : [['叠起来听', () => block([a, b], 0, 1.8, 0.75)]], compare: ev,
          score: (o) => S.chords(mode === '同时' ? [{ notes: [a, b], label: IV[ans][1] }] : (mode === '上行' ? [a, b] : [b, a]).map((n) => ({ notes: [n], label: S.noteName(n) })), o),
          why: `${S.noteName(a)} 到 ${S.noteName(b)} 相距 ${IV[ans][3]} 个半音，${IV[ans][1]}。参照 ${IV[ans][4]}。`
        };
      }
    },
    scale: {
      title: '音阶与调式', group: 'melody', note: '听一条音阶，分辨它的色彩',
      levels: ['大调与小调', '三种小调', '五声调式'],
      make(level) {
        const set = [['major', 'natural', 'harmonic'], ['major', 'natural', 'harmonic', 'melodic'], ['gong', 'shang', 'jue', 'zhi', 'yu']][level - 1];
        const ans = pick(set), shape = (c) => MODES[c][1].map((s, i) => [MODES[c][2][i], s]);
        const root = rooted(set.map(shape), 57, 64), run = (c) => build(root, shape(c));
        const ev = (c) => { const up = run(c), all = [...up, ...up.slice(0, -1).reverse()]; return all.map((n, i) => ({ at: i * 0.42, dur: i === all.length - 1 ? 1.3 : 0.5, midi: n.midi, vel: 0.82 })); };
        const notes = run(ans);
        return {
          ask: level === 3 ? '主音相同，这是哪一种五声调式？' : '这条音阶是哪一种？', events: () => ev(ans), options: choice(set, (c) => MODES[c][0]), answer: ans, compare: ev,
          score: (o) => S.chords(notes.map((n) => ({ notes: [n], label: S.noteName(n) })), { ...o, width: Math.max(o.width, 300) }),
          why: `${S.noteName(notes[0])} ${MODES[ans][0]}。${MODES[ans][3]}。`
        };
      }
    },
    rhythm: {
      title: '节奏听辨', group: 'melody', note: '听一段节奏，找出对应的谱',
      levels: ['四分、八分与二分', '附点、切分与休止', '十六分与八六拍'],
      make(level) {
        const meter = level === 3 ? pick(['6/8', '2/4', '4/4']) : pick(['4/4', '3/4']), bars = meter === '2/4' ? 2 : level === 1 ? 2 : meter === '6/8' ? 2 : 1 + (level < 3);
        const k = S.key('C'), key = (c) => JSON.stringify(flat(c)), cells = rhythm(level, bars, meter), seen = new Set([key(cells)]), all = [cells];
        for (let t = 0; all.length < 4 && t < 400; t++) {
          // 干扰项只改一到两拍，长度不变。
          const c = [...cells], at = int(0, c.length - 1), len = sum(c[at]);
          const swap = pick(BEATS[meter === '6/8' ? 68 : Math.max(level, t > 150 ? 2 : 1)].filter((x) => sum(x) === len && (at || typeof x[0] !== 'string')));
          if (swap) c[at] = swap;
          if (rand() < 0.35 && at) [c[at - 1], c[at]] = [c[at], c[at - 1]];
          if (typeof c[0][0] === 'string') continue;
          const split = (list) => { let p = 0; const full = meter === '6/8' ? 12 : +meter[0] * 4; return list.every((x) => { const n = sum(x), ok = Math.floor(p / full) === Math.floor((p + n - 0.5) / full); p += n; return ok; }); };
          if (!split(c) || seen.has(key(c))) continue;
          seen.add(key(c)); all.push(c);
        }
        const mels = Object.fromEntries(all.map((c, i) => ['r' + i, S.melody(k, meter, flat(c))]));
        const bpm = [84, 80, meter === '6/8' ? 60 : 66][level - 1], ev = (c) => sing(mels[c], { bpm, count: true, clicks: true }).events;
        return {
          ask: '听到的是哪一条节奏？', hint: '先有一小节预备拍。', events: () => ev('r0'), answer: 'r0', scores: true, compare: ev,
          options: shuffle(Object.keys(mels)).map((c) => ({ key: c, draw: (o) => S.staff(mels[c], { ...o, line: true, alt: '节奏谱' }) })),
          follow: () => sing(mels.r0, { bpm, count: true, clicks: true }), score: (o) => S.staff(mels.r0, { ...o, line: true, alt: '节奏谱' }),
          why: `${meter} 拍，一共 ${mels.r0.notes.filter((n) => !n.rest).length} 次起音。跟着谱再听一遍，留意和你所选那条不同的那一拍。`
        };
      }
    },
    pick: {
      title: '听旋律选谱', group: 'melody', note: '四条谱里只有一条和听到的相同',
      levels: ['两小节，级进为主', '多种调号与小跳', '大跳与密集节奏'],
      make(level) {
        const mel = tuneFor(level, { notes: [5, level === 3 ? 11 : 8] }), sung = mel.notes.filter((n) => !n.rest), seen = new Set([sung.map((n) => n.step).join()]), all = [mel];
        for (let t = 0; all.length < 4 && t < 300; t++) {
          const steps = sung.map((n) => n.step), at = int(1, steps.length - 1), d = pick(level === 3 ? [1, -1] : [1, -1, 2, -2]);
          if (rand() < 0.5) steps[at] += d; else for (let i = at; i < steps.length - (rand() < 0.5); i++) steps[i] += d;
          if (steps.some((v) => v < -2 || v > 9) || seen.has(steps.join())) continue;
          seen.add(steps.join());
          let j = 0;
          all.push(S.melody(mel.key, mel.meter, mel.notes.map((n) => (n.rest ? n : mel.make(steps[j++], { d: n.d })))));
        }
        const mels = Object.fromEntries(all.map((m, i) => ['m' + i, m])), bpm = [88, 84, 72][level - 1], ev = (c) => sing(mels[c], { bpm, count: true }).events;
        const draw = (m) => (o) => (o.jianpu ? S.numbers : S.staff)(m, o);
        return {
          ask: '哪一条谱和听到的旋律相同？', hint: `1 = ${mel.key.label}，先有一小节预备拍。`, events: () => ev('m0'), answer: 'm0', scores: true, compare: ev,
          options: shuffle(Object.keys(mels)).map((c) => ({ key: c, draw: draw(mels[c]) })), follow: () => sing(mel, { bpm, count: true }), score: (o) => (o.jianpu ? S.numbers(mel, o) : S.staff(mel, { ...o, labels: (n) => (n.rest ? '' : S.degName(n)) })),
          why: `首音是第 ${S.degName(sung[0])} 级，末音是第 ${S.degName(sung.at(-1))} 级，最高音是 ${S.noteName(sung.reduce((a, b) => (b.midi > a.midi ? b : a)))}。先核对首尾，再找最高点落在哪一拍。`
        };
      }
    },
    diff: {
      title: '找出改动的音', group: 'melody', note: '看谱听演奏，点出唱错的那个音',
      levels: ['改动三度，两小节', '改动二度，两小节', '三小节，也可能没有改动'],
      make(level) {
        const mel = tuneFor(level, { bars: level === 3 ? 3 : 2, notes: [6, level === 3 ? 13 : 9] }), sung = mel.notes.filter((n) => !n.rest);
        const none = level === 3 && rand() < 0.25, at = int(1, sung.length - 1), target = sung[at];
        let d = pick(level === 1 ? [2, -2] : [1, -1]);
        if (target.step + d < -2 || target.step + d > 9) d = -d;
        const changed = mel.make(target.step + d, { d: target.d, i: target.i });
        const played = none ? mel : S.melody(mel.key, mel.meter, mel.notes.map((n) => (n === target ? changed : n))), bpm = [84, 80, 72][level - 1];
        return {
          ask: level === 3 ? '演奏和谱面哪里不同？也可能完全一致。' : '演奏里有一个音和谱面不同，点出它。', hint: `1 = ${mel.key.label}，先有一小节预备拍。`,
          events: () => sing(played, { bpm, count: true }).events, click: (o) => (o.jianpu ? S.numbers : S.staff)(mel, { ...o, clickable: true }), follow: () => sing(played, { bpm, count: true }),
          options: level === 3 ? [{ key: 'none', label: '完全一致' }] : [], answer: none ? 'none' : String(target.i),
          replay: [], compare: () => sing(mel, { bpm, count: true }).events, compareLabel: '听谱面原来的样子', afterMain: '听刚才的演奏',
          score: (o) => (o.jianpu ? S.numbers : S.staff)(played, { ...o, state: (n) => (!none && n.i === target.i ? 'fix' : ''), labels: (n) => (!none && n.i === target.i ? '改' : n.rest ? '' : S.degName(n)) }),
          why: none ? '这一遍和谱面完全一致。' : `第 ${at + 1} 个音，谱面是 ${S.noteName(target)}（${S.degName(target)}），演奏成了 ${S.noteName(changed)}（${S.degName(changed)}）。`
        };
      }
    },
    dictation: {
      title: '旋律听写', group: 'melody', note: '节奏已给出，逐个填入音级',
      levels: ['1 到 5 级，四到六音', '一个八度，六到八音', '两到三小节，含跳进'],
      make(level) {
        const mel = tuneFor(level, { bars: 2, notes: [[4, 6], [6, 8], [8, 12]][level - 1] }), bpm = [72, 72, 66][level - 1], sung = mel.notes.filter((n) => !n.rest);
        return {
          ask: '听旋律，按顺序填入每个音。第一个音已经给出。', hint: `1 = ${mel.key.label}，先有一小节预备拍。`, events: () => sing(mel, { bpm, count: true }).events, follow: () => sing(mel, { bpm, count: true }),
          dictate: mel, sung, answer: sung.map((n) => n.step).join(), replay: [['先听主和弦', () => block([S.tone(mel.key, 1), S.tone(mel.key, 3), S.tone(mel.key, 5)], 0, 1.4, 0.6)]],
          play: (steps) => sing(S.melody(mel.key, mel.meter, mel.notes.map((n) => { if (n.rest) return n; const v = steps[sung.indexOf(n)]; return v == null ? { rest: true, d: n.d } : mel.make(v, { d: n.d }); })), { bpm, count: true }).events,
          score: (o) => (o.jianpu ? S.numbers : S.staff)(mel, { ...o, labels: (n) => (n.rest ? '' : S.degName(n)) }),
          why: '先记首音和末音，再记最高音落在哪里，中间的级进最后补。'
        };
      }
    },
    chord: {
      title: '和弦性质', group: 'harmony', note: '分辨和弦的结构与色彩',
      levels: ['大三与小三', '四种三和弦', '五种七和弦'],
      make(level) {
        const set = [['maj', 'min'], ['maj', 'min', 'dim', 'aug'], ['maj7', 'dom7', 'min7', 'hdim', 'dim7']][level - 1];
        const ans = pick(set), root = rooted(set.map((c) => QUAL[c][1]), 55, 64), get = (c) => build(root, QUAL[c][1]), notes = get(ans);
        const split = (c) => [...roll(get(c), 0, 0.45, 0.6), ...block(get(c), get(c).length * 0.45 + 0.15, 1.8, 0.62)];
        return {
          ask: '这是什么和弦？', events: () => block(notes, 0, 2.2, 0.66), replay: [['拆开听', () => split(ans)]], options: choice(set, (c) => QUAL[c][0]), answer: ans, compare: (c) => split(c),
          score: (o) => S.chords([{ notes, label: QUAL[ans][0] }], o), why: `${S.noteName(notes[0])} 上的${QUAL[ans][0]}，由 ${notes.map(S.noteName).join('、')} 组成。${QUAL[ans][2]}。`
        };
      }
    },
    inversion: {
      title: '转位与低音', group: 'harmony', note: '追住最低的声部，判断它是和弦的哪个音',
      levels: ['原位与第一转位', '三种位置', '属七和弦的四种位置'],
      make(level) {
        const n = level === 1 ? 2 : level === 2 ? 3 : 4, set = [...Array(n).keys()].map(String), ans = pick(set), qual = level === 3 ? 'dom7' : pick(['maj', 'min']);
        const names = level === 3 ? ['原位 7', '第一转位 6/5', '第二转位 4/3', '第三转位 2'] : ['原位', '第一转位 6', '第二转位 6/4'], parts = ['根音', '三音', '五音', '七音'];
        const shape = QUAL[qual][1], root = rooted([shape], 52, 62);
        const turn = (c) => { const s = shape.map(([a, b], i) => (i < +c ? [a + 7, b + 12] : [a, b])); return build(root, [...s.slice(+c), ...s.slice(0, +c)]); };
        const notes = turn(ans), ev = (c) => block(turn(c), 0, 2.2, 0.66);
        const low = (c) => [{ at: 0, dur: 0.9, midi: turn(c)[0].midi, vel: 0.95 }, ...block(turn(c), 1, 1.8, 0.6)];
        return {
          ask: `这个${QUAL[qual][0]}是什么位置？`, events: () => ev(ans), replay: [['先听最低音', () => low(ans)], ['听原位作参照', () => ev('0')]], options: choice(set, (c) => `${names[+c]}<small>低音是${parts[+c]}</small>`), answer: ans, compare: low,
          score: (o) => S.chords([{ notes: turn('0'), label: '原位' }, ...(ans === '0' ? [] : [{ notes: notes.map((x, i) => ({ ...x, mark: !i })), label: names[+ans].replace(/ .*/, '') }])], o),
          why: `根音是 ${S.noteName(build(root, [[0, 0]])[0])}，最低音是 ${S.noteName(notes[0])}，即和弦的${parts[+ans]}，所以是${names[+ans]}。`
        };
      }
    },
    cadence: {
      title: '终止式', group: 'harmony', note: '听句尾停得稳不稳，停在哪里',
      levels: ['完全终止与半终止', '四种终止', '大小调混合'],
      make(level) {
        const minor = level === 3 && rand() < 0.5, k = S.key(pick(minor ? ['C', 'F', 'G-', 'Bb-', 'Eb'] : ['C', 'D', 'F', 'G-', 'A-', 'Bb-', 'Eb']));
        const set = level === 1 ? ['pac', 'half'] : ['pac', 'plagal', 'half', 'deceptive'];
        const M = minor ? { I: 'i', IV: 'iv-', V: 'V-', vi: 'VI', V7: 'V-' } : { I: 'I', IV: 'IV', V: 'V', vi: 'vi', V7: 'V7' };
        const plan = { pac: ['I', 'IV', 'V7', 'I'], plagal: ['I', 'V', 'IV', 'I'], half: ['I', 'vi', 'IV', 'V'], deceptive: ['I', 'IV', 'V', 'vi'] };
        // 小调的半终止用主和弦、下属和弦走到属和弦。
        if (minor) plan.half = ['I', 'IV', 'I', 'V'];
        const text = { pac: ['完全终止', '属和弦回到主和弦，导音上行，句子收住'], plagal: ['变格终止', '下属和弦到主和弦，没有导音，收得较柔和'], half: ['半终止', '停在属和弦上，还等着下一句'], deceptive: ['阻碍终止', '属和弦之后没有回主和弦，换成了第六级'] };
        const ans = pick(set), names = (c) => plan[c].map((r) => M[r]), voiced = Object.fromEntries(set.map((c) => [c, harmonize(k, names(c))])), ev = (c) => strum(voiced[c], 0.95, 0, 2);
        return {
          ask: '这一句停在哪种终止上？', events: () => ev(ans), replay: [['只听最后两个和弦', () => strum(voiced[ans].slice(2), 1.05, 0, 2)]], options: choice(set, (c) => text[c][0]), answer: ans, compare: ev,
          follow: () => ({ marks: voiced[ans].map((_, i) => ({ i, a: i * 0.95, b: i === 3 ? 4.9 : (i + 1) * 0.95 })) }),
          score: (o) => S.chords(voiced[ans].map((notes, i) => ({ notes, label: roman(names(ans)[i]) })), { ...o, sig: k.sig }),
          why: `${minor ? S.noteName(S.tone(k, 6)) + ' 小调' : k.label + ' 大调'}，${names(ans).map(roman).join(' – ')}。${text[ans][1]}。`
        };
      }
    },
    progression: {
      title: '和弦进行', group: 'harmony', note: '四个和弦，逐个写出级数',
      levels: ['只用 I、IV、V', '加入 ii 与 vi', '加入 iii、借用和弦与重属'],
      make(level) {
        const set = [['I', 'IV', 'V'], ['I', 'ii', 'IV', 'V', 'vi'], ['I', 'ii', 'iii', 'IV', 'iv', 'V/V', 'V', 'vi']][level - 1];
        const next = { I: ['IV', 'V', 'vi', 'ii', 'iii', 'V/V'], ii: ['V'], iii: ['IV', 'vi'], IV: ['I', 'V', 'ii', 'iv'], iv: ['I', 'V'], V: ['I', 'vi', 'I'], 'V/V': ['V'], vi: ['IV', 'ii', 'V/V'] };
        let list;
        do { list = ['I']; while (list.length < 4) list.push(pick(next[list.at(-1)].filter((r) => set.includes(r) && r !== list.at(-1)))); }
        while (!['I', 'V', 'vi'].includes(list[3]) || (level === 3 && !list.some((r) => ['iii', 'iv', 'V/V'].includes(r))) || (level === 2 && !list.some((r) => ['ii', 'vi'].includes(r))));
        const k = S.key(pick(['C', 'D', 'F', 'G-', 'A-', 'Bb-', 'Eb'])), voiced = harmonize(k, list), ev = (l) => strum(l, 1.25, 0, 2.2);
        return {
          ask: '依次选出四个和弦。第一个是主和弦。', events: () => ev(voiced), slots: 4, given: 'I', options: choice(set, roman), answer: list.join(), list,
          replay: [['只听低音', () => voiced.map((c, i) => ({ at: i * 1.25, dur: 1.15, midi: c[0].midi, vel: 1 }))]],
          compare: (c) => ev(harmonize(k, c.split(','))), follow: () => ({ marks: voiced.map((_, i) => ({ i, a: i * 1.25, b: (i + 1) * 1.25 + (i === 3 ? 1 : 0) })) }),
          score: (o) => S.chords(voiced.map((notes, i) => ({ notes, label: roman(list[i]) })), { ...o, sig: k.sig }),
          why: `${k.label} 大调，${list.map(roman).join(' – ')}，低音依次是 ${voiced.map((c) => S.noteName(c[0])).join('、')}。` + (list.includes('iv') ? 'iv 把第 6 级降了半音。' : '') + (list.includes('V/V') ? 'V/V 升高第 4 级，推向 V。' : '') + (level < 3 ? '先追低音，再听上方是明亮还是暗淡。' : '')
        };
      }
    }
  };
  // 读谱打拍：按空格或点按，核对每次落点。
  function beat(level) {
    const meter = level === 3 ? pick(['2/4', '6/8']) : '4/4', mel = S.melody(S.key('C'), meter, flat(rhythm(level, 2, meter)));
    return { mel, bpm: [72, 72, meter === '6/8' ? 52 : 60][level - 1] };
  }
  const fresh = (level) => ({ mel: tuneFor(Math.min(level, 3), { bars: 4, k: S.key(pick(level === 1 ? ['C', 'D', 'F'] : ['C', 'D', 'F', 'Eb'])) }), bpm: [72, 76, 72, 72][level - 1] });
  return { TYPES, seed, pick, shuffle, sing, beat, fresh, harmonize, rand: () => rand() };
})();
