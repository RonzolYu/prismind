/* 练耳房的乐理与排谱：简谱记法解析、五线谱、简谱、和弦谱。 */
window.EarScore = (() => {
  'use strict';
  const G = window.EarGlyphs;
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const LETTERS = 'CDEFGAB';
  // midi 与 idx 都指 1 所在的位置，idx 为自然音级序号，C4 = 28。带减号的是低八度写法。
  const KEYS = {
    C: [60, 28, 0], G: [67, 32, 1], 'G-': [55, 25, 1], D: [62, 29, 2], 'A-': [57, 26, 3],
    F: [65, 31, -1], 'F-': [53, 24, -1], 'Bb-': [58, 27, -2], Eb: [63, 30, -3], E: [64, 30, 4], 'Ab-': [56, 26, -4]
  };
  const SHARPS = [38, 35, 39, 36, 33, 37, 34], FLATS = [34, 37, 33, 36, 32, 35, 31];
  const key = (name) => {
    const [midi, idx, sig] = KEYS[name];
    return { name, label: name.replace('-', '').replace('b', '♭'), midi, idx, sig };
  };
  const sigAcc = (sig, idx) => {
    const letter = ((idx % 7) + 7) % 7;
    const list = (sig > 0 ? SHARPS : FLATS).slice(0, Math.abs(sig)).map((n) => n % 7);
    return list.includes(letter) ? Math.sign(sig) : 0;
  };
  // 由唱名级数、变化音和八度得到音高与谱面位置。
  function tone(k, deg, acc = 0, oct = 0) {
    const idx = k.idx + deg - 1 + 7 * oct;
    return { deg, acc, oct, idx, midi: k.midi + MAJOR[deg - 1] + 12 * oct + acc, alter: sigAcc(k.sig, idx) + acc };
  }
  const natural = (idx) => 12 * Math.floor(idx / 7) + 12 + MAJOR[((idx % 7) + 7) % 7];
  const spelled = (idx, alter) => ({ idx, alter, midi: natural(idx) + alter });
  const noteName = (n) => LETTERS[((n.idx % 7) + 7) % 7] + (n.alter === 1 ? '♯' : n.alter === -1 ? '♭' : n.alter === 2 ? '𝄪' : n.alter === -2 ? '♭♭' : '');
  const degName = (n) => (n.acc === 1 ? '♯' : n.acc === -1 ? '♭' : '') + n.deg;
  const SOLFA = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si'];

  function parse(code, k, meter) {
    const [num, den] = meter.split('/').map(Number);
    const full = (num * 16) / den;
    const notes = [], bars = [];
    for (const part of code.split('|')) {
      const bar = [];
      for (const token of part.trim().split(/\s+/)) {
        if (!token) continue;
        if (token === '-') { bar.at(-1).d += 4; continue; }
        const m = token.match(/^([#b]?)([0-7])([,']*)(\.?)([_=]?)$/);
        if (!m) throw Error('无法识别 ' + token);
        let d = m[5] === '_' ? 2 : m[5] === '=' ? 1 : 4;
        if (m[4]) d *= 1.5;
        const oct = (m[3].match(/'/g) || []).length - (m[3].match(/,/g) || []).length;
        const n = m[2] === '0' ? { rest: true, d } : { ...tone(k, +m[2], m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0, oct), d };
        n.i = notes.length; notes.push(n); bar.push(n);
      }
      bars.push(bar);
    }
    const sum = (b) => b.reduce((s, n) => s + n.d, 0);
    bars.forEach((b, i) => {
      if (sum(b) !== full && i && i < bars.length - 1) throw Error('小节时值不符 ' + (i + 1));
    });
    const lead = sum(bars[0]) < full ? sum(bars[0]) : 0;
    return { key: k, meter, full, compound: den === 8, notes, bars, lead };
  }
  function melody(k, meter, list, lead = 0) {
    const [num, den] = meter.split('/').map(Number), full = (num * 16) / den;
    const notes = list.map((n, i) => ({ ...n, i })), bars = [[]];
    let fill = lead ? full - lead : 0;
    for (const n of notes) {
      if (fill >= full) { bars.push([]); fill = 0; }
      bars.at(-1).push(n); fill += n.d;
    }
    return { key: k, meter, full, compound: den === 8, notes, bars, lead };
  }

  const use = (id, x, y, cls = '') => `<path d="${G[id][0]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"${cls ? ` class="${cls}"` : ''}/>`;
  const SIGN = { 1: 'sharp', '-1': 'flat', 0: 'natural' };
  const wide = (d) => ({ 1: 19, 1.5: 22, 2: 24, 3: 29, 4: 33, 6: 41, 8: 46, 12: 56, 16: 62 })[d] || 30;
  const headOf = (d) => (d >= 16 ? 'h0' : d >= 8 ? 'h1' : 'h2');
  const dotted = (d) => [1.5, 3, 6, 12].includes(d);
  const restOf = (d) => (d >= 16 ? 'r0' : d >= 8 ? 'r1' : d >= 4 ? 'r2' : d >= 2 ? 'r3' : 'r4');

  function systems(bars, room, first) {
    const rows = [];
    for (const bar of bars) {
      const need = bar.w;
      const row = rows.at(-1);
      if (row && row.w + need <= room - (rows.length === 1 ? first : first - 22)) { row.bars.push(bar); row.w += need; }
      else rows.push({ bars: [bar], w: need });
    }
    return rows;
  }

  /* 旋律谱。opts: width 像素宽，line 单线节奏谱，labels 每音下方文字，clickable，ghost(n) 未填的音。 */
  function staff(mel, opts = {}) {
    const scale = opts.scale || (opts.width < 460 ? 0.92 : 1.12);
    const W = Math.max(opts.width || 600, 240) / scale;
    const k = mel.key, line = !!opts.line, sig = line ? 0 : k.sig;
    const sigW = Math.abs(sig) * 9.5;
    const lead = (line ? 8 : 37) + sigW + 24;
    const acc = new Map();
    const marks = new Map();
    for (const bar of mel.bars) {
      acc.clear();
      for (const n of bar) {
        if (n.rest || line) continue;
        const now = acc.has(n.idx) ? acc.get(n.idx) : sigAcc(sig, n.idx);
        if (now !== n.alter) { marks.set(n.i, SIGN[n.alter]); acc.set(n.idx, n.alter); }
      }
    }
    const nw = (n) => wide(n.d) + (marks.has(n.i) ? 11 : 0) + (opts.labels ? 3 : 0);
    const bars = mel.bars.map((notes) => ({ notes, w: notes.reduce((s, n) => s + nw(n), 0) + 15 }));
    const rows = systems(bars, W - 6, lead);
    const mid = 34, y = (idx) => (line ? 0 : (mid - idx) * 5);
    let top = 0;
    const out = [];
    rows.forEach((row, r) => {
      const notes = row.bars.flatMap((b) => b.notes).filter((n) => !n.rest);
      const ys = line ? [0] : notes.map((n) => y(n.idx));
      const hi = Math.min(line ? -40 : -39, ...ys.map((v) => v - 38)) - (opts.above || 0), lo = Math.max(line ? 16 : 37, ...ys.map((v) => v + 14), line ? 0 : Math.max(...ys.filter((v) => v <= 0), -99) + 40);
      const base = top - hi;
      const g = [];
      const last = r === rows.length - 1;
      const start = r ? lead - 22 : lead;
      const stretch = Math.min(last && rows.length > 1 ? (W - start - 8) / Math.max(row.w, W * 0.62) : (W - start - 8) / row.w, opts.loose || 1.7);
      const end = Math.min(W - 2, start + row.w * stretch + 2);
      if (line) g.push(`<path class="ln" d="M2 0H${end.toFixed(1)}"/>`);
      else {
        for (const v of [-20, -10, 0, 10, 20]) g.push(`<path class="ln" d="M2 ${v}H${end.toFixed(1)}"/>`);
        g.push(use('gclef', 5, 10));
        const order = sig > 0 ? SHARPS : FLATS;
        for (let s = 0; s < Math.abs(sig); s++) g.push(use(sig > 0 ? 'sharp' : 'flat', 33 + s * 9.5, y(order[s])));
      }
      if (!r) {
        const [a, b] = mel.meter.split('/'), tx = (line ? 8 : 37) + sigW + (sig ? 2 : 0);
        g.push(use('t' + a, tx, 0), use('t' + b, tx, 20));
      }
      let x = start;
      for (const bar of row.bars) {
        x += 9 * Math.min(stretch, 1.2);
        const placed = [];
        for (const n of bar.notes) {
          const shift = marks.has(n.i) ? 11 : 0;
          placed.push({ n, x: x + shift, y: n.rest ? 0 : y(line ? 34 : n.idx) });
          x += nw(n) * stretch - (stretch - 1) * 2;
        }
        x = Math.min(x, end);
        drawBar(g, placed, mel, marks, opts, line, lo);
        x += 4;
        bar.x = x;
        const isEnd = last && bar === row.bars.at(-1);
        const bx = isEnd || bar === row.bars.at(-1) ? end : x;
        const span = line ? 'v20' : 'v40', from = line ? -10 : -20;
        g.push(`<path class="bl" d="M${(bx - (isEnd ? 5 : 0.5)).toFixed(1)} ${from}${span}"/>`);
        if (isEnd) g.push(`<path class="be" d="M${(bx - 1.5).toFixed(1)} ${from}${span}"/>`);
      }
      const height = lo - hi + (opts.labels ? 20 : 4);
      out.push(`<g transform="translate(0 ${base.toFixed(1)})">${g.join('')}</g>`);
      top += height;
    });
    return `<svg class="ear-score" viewBox="0 0 ${W.toFixed(1)} ${(top + 2).toFixed(1)}" width="${(W * scale).toFixed(0)}" height="${((top + 2) * scale).toFixed(0)}" role="img" aria-label="${opts.alt || '五线谱'}">${out.join('')}</svg>`;
  }

  function drawBar(g, placed, mel, marks, opts, line, lo) {
    const unit = mel.compound ? 6 : 4;
    // 同一拍内的八分、十六分音符连成一组。
    let at = placed.length && mel.bars[0].includes(placed[0].n) && mel.lead ? mel.full - mel.lead : 0;
    const groups = [];
    for (const p of placed) {
      const beat = Math.floor(at / unit + 1e-6);
      const small = !p.n.rest && p.n.d < 4;
      const prev = groups.at(-1);
      if (small && prev?.open && prev.beat === beat) prev.list.push(p);
      else groups.push({ list: [p], open: small, beat });
      at += p.n.d;
    }
    for (const { list } of groups) {
      const ys = list.map((p) => p.y);
      const up = line || (Math.max(...ys) + Math.min(...ys)) / 2 >= 0.1 ;
      const beam = list.length > 1;
      const sx = (p) => p.x + (up ? 12.6 : 0.6);
      let tip = (p) => p.y + (up ? -35 : 35);
      if (beam) {
        const a = list[0], b = list.at(-1);
        let slope = Math.max(-0.22, Math.min(0.22, (b.y - a.y) / (sx(b) - sx(a)) / 2));
        let shift = (up ? Math.min : Math.max)(...list.map((p) => p.y + (up ? -31 : 31) - slope * (sx(p) - sx(a))));
        tip = (p) => shift + slope * (sx(p) - sx(a));
        const bar = (p, q, off) => {
          const t = up ? 5 : -5, o = up ? off : -off;
          g.push(`<path class="bm" d="M${(sx(p) - 0.6).toFixed(1)} ${(tip(p) + o).toFixed(1)}L${(sx(q) + 0.6).toFixed(1)} ${(tip(q) + o).toFixed(1)}v${t}L${(sx(p) - 0.6).toFixed(1)} ${(tip(p) + o + t).toFixed(1)}Z"/>`);
        };
        bar(a, b, 0);
        for (let i = 0; i < list.length; i++) {
          if (list[i].n.d >= 2) continue;
          const nxt = list[i + 1];
          if (nxt && nxt.n.d < 2) bar(list[i], nxt, 8);
          else if (!(list[i - 1]?.n.d < 2)) {
            // 附点八分后的单个十六分，短横画向前一个音。
            const q = list[i], from = i ? { x: q.x - 9, y: q.y } : { x: q.x + 9, y: q.y };
            i ? bar(from, q, 8) : bar(q, from, 8);
          }
        }
      }
      for (const p of list) {
        const { n, x, y } = p, s = [];
        const ghost = opts.ghost?.(n), cls = ['nt', ghost ? 'ghost' : '', opts.state?.(n) || ''].filter(Boolean).join(' ');
        const hx = x - 7, hw = 28;
        s.push(`<rect class="halo" x="${hx.toFixed(1)}" y="${line ? -30 : Math.min(-26, y - 12)}" width="${hw}" height="${line ? 44 : Math.max(52, Math.abs(y) + 38)}" rx="5"/>`);
        if (n.rest) {
          const id = restOf(n.d);
          s.push(use(id, x, id === 'r0' ? (line ? 0 : -10) : 0));
          if (dotted(n.d)) s.push(use('dot', x + 14, -5));
        } else {
          if (!line) {
            for (let v = 30; v <= y; v += 10) s.push(`<path class="ln" d="M${(x - 5).toFixed(1)} ${v}h23"/>`);
            for (let v = -30; v >= y; v -= 10) s.push(`<path class="ln" d="M${(x - 5).toFixed(1)} ${v}h23"/>`);
          }
          if (marks.has(n.i) && !ghost) s.push(use(marks.get(n.i), x - 12.5, y));
          s.push(use(headOf(n.d), x, y));
          if (n.d < 16) s.push(`<path class="st" d="M${sx(p).toFixed(1)} ${(y + (up ? -1.5 : 1.5)).toFixed(1)}V${tip(p).toFixed(1)}"/>`);
          if (!beam && n.d < 4) s.push(use((up ? 'u' : 'd') + (n.d < 2 ? 4 : 3), sx(p), tip(p)));
          if (dotted(n.d)) s.push(use('dot', x + 17, y % 10 ? y : y - 5));
        }
        const label = opts.labels?.(n);
        if (label) s.push(`<text class="lb" x="${(x + 6.5).toFixed(1)}" y="${lo + 13}">${label}</text>`);
        const click = opts.clickable && !n.rest;
        g.push(`<g class="${cls}" data-i="${n.i}"${click ? ` tabindex="0" role="button" aria-label="第 ${n.i + 1} 个音"` : ''}>${s.join('')}</g>`);
      }
    }
  }

  /* 简谱。 */
  function numbers(mel, opts = {}) {
    const scale = opts.width < 460 ? 1 : 1.18, W = Math.max(opts.width || 600, 240) / scale;
    const nw = (n) => (n.d >= 4 ? 27 * Math.max(1, Math.floor(n.d / 4)) + ([6, 12].includes(n.d) ? 9 : 0) : n.d >= 2 ? 22 + (n.d === 3 ? 7 : 0) : 17) + (n.acc ? 6 : 0);
    const bars = mel.bars.map((notes) => ({ notes, w: notes.reduce((s, n) => s + nw(n), 0) + 14 }));
    const rows = systems(bars, W - 6, 22);
    const out = [`<text class="jk" x="2" y="13">1 = ${mel.key.label}　${mel.meter}</text>`];
    let y = 56;
    rows.forEach((row, r) => {
      const stretch = Math.min((W - 8) / row.w, r === rows.length - 1 ? 1.25 : 1.6);
      let x = 4;
      for (const bar of row.bars) {
        x += 5;
        let at = bar === bars[0] && mel.lead ? mel.full - mel.lead : 0, prev = null;
        const unit = mel.compound ? 6 : 4;
        for (const n of bar.notes) {
          if (n.acc) x += 6;
          const w = (nw(n) - (n.acc ? 6 : 0)) * stretch, cx = x + 8, s = [];
          const beat = Math.floor(at / unit + 1e-6), ghost = opts.ghost?.(n);
          s.push(`<rect class="halo" x="${(x - 2).toFixed(1)}" y="${y - 26}" width="20" height="40" rx="5"/>`);
          s.push(`<text class="jn" x="${cx.toFixed(1)}" y="${y}">${n.rest ? 0 : ghost ? '?' : n.deg}</text>`);
          if (n.acc && !ghost) s.push(`<text class="ja" x="${(cx - 10.5).toFixed(1)}" y="${y - 10}">${n.acc > 0 ? '♯' : '♭'}</text>`);
          const lines = n.d >= 4 ? 0 : n.d >= 2 ? 1 : 2;
          if (!ghost) for (let o = 0; o < Math.abs(n.oct || 0); o++)
            s.push(`<circle cx="${cx.toFixed(1)}" cy="${n.oct > 0 ? y - 22 - o * 5 : y + 8 + lines * 4 + o * 5}" r="1.8"/>`);
          for (let l = 0; l < lines; l++) {
            const joined = prev && prev.beat === beat && prev.lines > l;
            s.push(`<path class="jl" d="M${(joined ? prev.x : x + 1).toFixed(1)} ${y + 5 + l * 4}H${(x + 15).toFixed(1)}"/>`);
          }
          if ([6, 3, 1.5].includes(n.d)) s.push(`<circle cx="${(cx + 10).toFixed(1)}" cy="${y - 6}" r="1.8"/>`);
          if (n.d >= 8) for (let q = 1; q < Math.floor(n.d / 4); q++) s.push(`<path class="jl" d="M${(x + 2 + (w / Math.floor(n.d / 4)) * q).toFixed(1)} ${y - 7}h11"/>`);
          const cls = ['nt', ghost ? 'ghost' : '', opts.state?.(n) || ''].filter(Boolean).join(' ');
          const click = opts.clickable && !n.rest;
          const label = opts.labels?.(n);
          if (label) s.push(`<text class="lb" x="${cx.toFixed(1)}" y="${y + 30}">${label}</text>`);
          out.push(`<g class="${cls}" data-i="${n.i}"${click ? ` tabindex="0" role="button" aria-label="第 ${n.i + 1} 个音"` : ''}>${s.join('')}</g>`);
          prev = { beat, lines, x: x + 1 }; at += n.d; x += w;
        }
        x += 4;
        out.push(`<path class="bl" d="M${x.toFixed(1)} ${y - 19}v25"/>`);
        if (bar === bars.at(-1)) out.push(`<path class="be" d="M${(x + 4).toFixed(1)} ${y - 19}v25"/>`);
        x += 5;
      }
      y += opts.labels ? 72 : 60;
    });
    const h = y - (opts.labels ? 34 : 38);
    return `<svg class="ear-score jp" viewBox="0 0 ${W.toFixed(1)} ${h}" width="${(W * scale).toFixed(0)}" height="${(h * scale).toFixed(0)}" role="img" aria-label="${opts.alt || '简谱'}">${out.join('')}</svg>`;
  }

  /* 和弦谱：每列若干音，低于中央 C 的音写进低音谱表。 */
  function chords(cols, opts = {}) {
    const sig = opts.sig || 0, low = cols.some((c) => c.notes.some((n) => n.idx < 28));
    const scale = opts.width < 460 ? 0.95 : 1.12, cap = Math.max(opts.width || 480, 220) / scale;
    const lead = 42 + Math.abs(sig) * 9.5, step = Math.min(74, (cap - lead - 12) / cols.length), W = lead + step * cols.length + 8;
    const g = [], gap = 92;
    const yOf = (n) => (n.idx >= 28 ? (34 - n.idx) * 5 : gap + (22 - n.idx) * 5);
    const ysAll = cols.flatMap((c) => c.notes.map(yOf));
    for (const base of low ? [0, gap] : [0]) {
      for (const v of [-20, -10, 0, 10, 20]) g.push(`<path class="ln" d="M2 ${base + v}H${W - 2}"/>`);
      g.push(base ? use('fclef', 6, base - 10) : use('gclef', 5, 10));
      for (let s = 0; s < Math.abs(sig); s++) {
        const o = (sig > 0 ? SHARPS : FLATS)[s];
        g.push(use(sig > 0 ? 'sharp' : 'flat', 34 + s * 9.5, base + (34 - o) * 5 + (base ? 10 : 0)));
      }
    }
    if (low) g.push(`<path class="bl" d="M2 -20V${gap + 20}"/>`);
    cols.forEach((c, i) => {
      const x = lead + step * i + step / 2 - 8, s = [];
      const list = [...c.notes].sort((a, b) => a.idx - b.idx);
      let off = false, prev = null, sign = 0;
      const top = Math.min(...list.map(yOf)), bottom = Math.max(...list.map(yOf));
      s.push(`<rect class="halo" x="${(x - 16).toFixed(1)}" y="${top - 12}" width="50" height="${bottom - top + 24}" rx="5"/>`);
      for (const n of list) {
        const y = yOf(n), b = n.idx >= 28 ? 0 : gap;
        off = prev !== null && n.idx - prev === 1 ? !off : false; prev = n.idx;
        const hx = x + (off ? 15 : 0);
        for (let v = b + 30; v <= y; v += 10) s.push(`<path class="ln" d="M${(hx - 5).toFixed(1)} ${v}h28"/>`);
        for (let v = b - 30; v >= y; v -= 10) s.push(`<path class="ln" d="M${(hx - 5).toFixed(1)} ${v}h28"/>`);
        if (n.alter !== sigAcc(sig, n.idx)) s.push(use(SIGN[n.alter], x - 13 - 10 * (sign++ % 2), y));
        s.push(use('h0', hx, y, n.mark ? 'hot' : ''));
      }
      if (c.label) s.push(`<text class="lb big" x="${(x + 8).toFixed(1)}" y="${(low ? gap : 0) + Math.max(44, bottom - (low ? gap : 0) + 28)}">${c.label}</text>`);
      g.push(`<g class="nt" data-i="${i}">${s.join('')}</g>`);
    });
    const hi = Math.min(-40, ...ysAll.map((v) => v - 10)), lo = Math.max((low ? gap : 0) + 52, ...ysAll.map((v) => v + 36));
    return `<svg class="ear-score" viewBox="0 ${hi} ${W.toFixed(1)} ${lo - hi}" width="${(W * scale).toFixed(0)}" height="${((lo - hi) * scale).toFixed(0)}" role="img" aria-label="${opts.alt || '和弦谱'}">${g.join('')}</svg>`;
  }
  return { MAJOR, KEYS, SOLFA, key, tone, spelled, noteName, degName, parse, melody, staff, numbers, chords, sigAcc };
})();
