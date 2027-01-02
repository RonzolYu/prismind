(() => {
"use strict";
/* 算法演示的引擎。每个演示是一段真正运行的算法，走到关键处就拍一张快照。
   网页逐帧播放，讲义从同一组快照里取图，测试读取算法返回的结果去和暴力解核对。
   颜色都写成带默认值的变量，黑白版换暗色时只改变量。 */
const Algo = (() => {
  "use strict";
  const W = 640, D = {}, groups = {};
  const V = (k, f) => `var(--v-${k},${f})`;
  const INK = V("ink", "#273430"), SOFT = V("soft", "#526760"), LINE = V("line", "#9fada3"), PAPER = V("paper", "#f6f2e9"), CARD = V("card", "#fffdf8");
  const TONE = {
    plain:[CARD, LINE, INK], cur:[V("cur", "#a14423"), V("cur", "#a14423"), V("curt", "#ffffff")],
    cmp:[V("cmp", "#f6e3b4"), V("cmpl", "#a8701a"), INK], done:[V("done", "#cfe3da"), V("donel", "#18665d"), INK],
    blue:[V("blue", "#cfe0ea"), V("bluel", "#275d76"), INK], bad:[V("bad", "#f0d3d9"), V("badl", "#922d44"), INK],
    plum:[V("plum", "#e6d9e8"), V("pluml", "#714a78"), INK], dim:[V("dim", "#eceae1"), V("diml", "#cfd3ca"), V("dimt", "#87908b")]
  };
  const tone = t => TONE[t || "plain"] || TONE.plain;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
  const wide = s => [...String(s)].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 1 : .58), 0);
  const FONT = 'font-family="Microsoft YaHei,PingFang SC,SimHei,sans-serif"';
  const t = (x, y, s, o = {}) => `<text x="${x}" y="${y}" ${FONT} font-size="${o.size || 18}" fill="${o.fill || INK}" text-anchor="${o.at || "middle"}"${o.bold ? ' font-weight="700"' : ""}${o.halo ? ` stroke="${PAPER}" stroke-width="4" stroke-linejoin="round" paint-order="stroke"` : ""}>${esc(s)}</text>`;
  const rect = (x, y, w, h, tn, r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${tone(tn)[0]}" stroke="${tone(tn)[1]}" stroke-width="1.5"/>`;
  const line = (x1, y1, x2, y2, c = LINE, w = 2, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const path = (d, c = LINE, w = 2, fill = "none", dash) => `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const fit = (s, w, size) => Math.max(9, Math.min(size, w / Math.max(wide(s), .6)));
  const cell = (x, y, w, h, s, tn, size = 19) => rect(x, y, w, h, tn) + (s === null || s === undefined || s === "" ? "" : t(x + w / 2, y + h / 2 + fit(s, w - 6, size) * .36, s, {size:fit(s, w - 6, size), fill:tone(tn)[2], bold:tn === "cur"}));
  function head(x1, y1, x2, y2, c, k = 10) {
    const a = Math.atan2(y2 - y1, x2 - x1), p = d => `${(x2 - Math.cos(a + d) * k).toFixed(1)} ${(y2 - Math.sin(a + d) * k).toFixed(1)}`;
    return path(`M${x2.toFixed(1)} ${y2.toFixed(1)}L${p(.45)}L${p(-.45)}Z`, c, 1, c);
  }
  const arrow = (x1, y1, x2, y2, c = SOFT, w = 2) => { const a = Math.atan2(y2 - y1, x2 - x1); return line(x1, y1, x2 - Math.cos(a) * 7, y2 - Math.sin(a) * 7, c, w) + head(x1, y1, x2, y2, c); };
  const pick = (f, ...k) => typeof f === "function" ? f(...k) : f ? f[k.join(",")] : "";
  // 比 W 宽的图等比缩小，窄的居中。
  function frame(w, h, body) {
    const s = Math.min(1, (W - 16) / w);
    return {h:h * s, body:`<g transform="translate(${((W - w * s) / 2).toFixed(1)} 0)${s < 1 ? ` scale(${s.toFixed(3)})` : ""}">${body}</g>`};
  }
  const caption = (w, s) => s ? t(0, 16, s, {size:15, at:"start", fill:SOFT}) : "";

  /* ---------- 图元 ---------- */
  // 一行数组。ptr 写成 {名字: 下标}，下标可以落在两端之外。
  function arr(a, o = {}) {
    const n = Math.max(a.length, 1), cw = o.cw || Math.min(54, (W - 76) / n), top = o.label ? 26 : 4, H = o.ch || 42, pad = 30;
    let s = caption(0, o.label) + a.map((v, i) => cell(pad + i * cw, top, cw - 4, H, v, pick(o.tone, i)) + (o.idx === false ? "" : t(pad + i * cw + cw / 2 - 2, top + H + 15, o.base ? i + o.base : i, {size:12, fill:SOFT}))).join("");
    let h = top + H + (o.idx === false ? 6 : 20);
    if (o.ptr) {
      const at = {};
      for (const [k, i] of Object.entries(o.ptr)) if (i !== null && i !== undefined) (at[i] ||= []).push(k);
      for (const [i, ks] of Object.entries(at)) {
        const x = pad + Math.max(-.45, Math.min(a.length + .05, +i)) * cw + cw / 2 - 2, c = tone("cur")[1];
        s += path(`M${x} ${h + 2}l-5 8h10Z`, c, 1, c) + t(x, h + 25, ks.join(" "), {size:15, fill:c, bold:1});
      }
      h += 32;
    }
    return frame(pad * 2 + n * cw, h, s);
  }
  // 柱形。water 是 [左, 右, 高]，levels 给出每根柱子上的积水。
  function bars(a, o = {}) {
    const n = Math.max(a.length, 1), cw = o.cw || Math.min(56, (W - 60) / n), top = (o.label ? 22 : 0) + 20, H = o.H || 130, max = Math.max(1, ...a, ...(o.levels || [])), k = H / max, pad = 24, low = top + H;
    let s = caption(0, o.label);
    if (o.water) { const [l, r, h] = o.water; s += `<rect x="${pad + l * cw + cw / 2}" y="${low - h * k}" width="${(r - l) * cw}" height="${h * k}" fill="${TONE.blue[0]}" opacity=".8"/>`; }
    if (o.box) { const [l, r, h] = o.box; s += `<rect x="${pad + l * cw - 2}" y="${low - h * k}" width="${(r - l + 1) * cw}" height="${h * k}" fill="none" stroke="${TONE.bad[1]}" stroke-width="3" stroke-dasharray="6 4"/>`; }
    a.forEach((v, i) => {
      const tn = pick(o.tone, i), x = pad + i * cw;
      if (o.levels && o.levels[i] > v) s += `<rect x="${x}" y="${low - o.levels[i] * k}" width="${cw}" height="${(o.levels[i] - v) * k}" fill="${TONE.blue[0]}"/>`;
      s += `<rect x="${x + 2}" y="${(low - v * k).toFixed(1)}" width="${(cw - 4).toFixed(1)}" height="${Math.max(v * k, 2).toFixed(1)}" rx="2" fill="${tn === "cur" ? TONE.cur[0] : tone(tn)[0]}" stroke="${tone(tn)[1]}" stroke-width="1.5"/>`;
      if (!o.bare) s += t(x + cw / 2, low - v * k - 5, v, {size:Math.min(16, cw * .5), bold:tn === "cur"}) + t(x + cw / 2, low + 15, i, {size:12, fill:SOFT});
    });
    let h = low + (o.bare ? 6 : 20);
    if (o.ptr) {
      const at = {};
      for (const [q, i] of Object.entries(o.ptr)) if (i !== null && i !== undefined) (at[i] ||= []).push(q);
      for (const [i, ks] of Object.entries(at)) { const x = pad + Math.max(-.3, Math.min(a.length - .6, +i)) * cw + cw / 2, c = TONE.cur[1]; s += path(`M${x} ${h + 1}l-5 8h10Z`, c, 1, c) + t(x, h + 24, ks.join(" "), {size:15, fill:c, bold:1}); }
      h += 30;
    }
    return frame(pad * 2 + n * cw, h, s);
  }
  // 一排小方块，用来画栈、队列、集合和输出。
  function chips(label, items, o = {}) {
    const lw = o.lw || Math.max(64, wide(label) * 16 + 14), size = 17, ws = items.map(v => Math.max(34, wide(v) * size + 16));
    let x = lw, y = 4, s = t(0, 27, label, {size:15, at:"start", fill:SOFT});
    if (!items.length) s += t(lw, 27, o.empty || "空", {size:15, at:"start", fill:TONE.dim[2]});
    items.forEach((v, i) => { if (x + ws[i] > W - 24) { x = lw; y += 38; } s += cell(x, y, ws[i], 32, v, pick(o.tone, i), size); x += ws[i] + 5; });
    return frame(W - 16, y + 38, s);
  }
  // 表格。m 是二维数组，空格用 null。
  function grid(m, o = {}) {
    const cols = Math.max(...m.map(r => r.length)), hx = o.row ? (o.hx || 40) : 0, cw = o.cw || Math.min(52, (W - 30 - hx) / cols), ch = o.ch || 32, top = (o.label ? 24 : 0) + (o.col ? 22 : 2);
    let s = caption(0, o.label);
    if (o.col) s += o.col.map((c, j) => t(hx + j * cw + cw / 2, top - 6, c, {size:fit(c, cw, 15), fill:SOFT})).join("");
    m.forEach((r, i) => {
      if (o.row) s += t(hx - 8, top + i * ch + ch * .66, o.row[i] ?? "", {size:fit(o.row[i] ?? "", hx - 8, 15), at:"end", fill:SOFT});
      r.forEach((v, j) => s += cell(hx + j * cw, top + i * ch, cw - 2, ch - 2, v === Infinity ? "∞" : v, pick(o.tone, i, j), o.size || 16));
    });
    for (const [i, j, p, q] of o.from || []) s += arrow(hx + j * cw + cw / 2, top + i * ch + ch / 2, hx + q * cw + cw / 2, top + p * ch + ch / 2, TONE.cur[1], 2);
    return frame(hx + cols * cw, top + m.length * ch + 6, s);
  }
  // 树。结点是对象，kids 给出孩子；二叉树传 binary，左右按中序排位置。
  function tree(root, o = {}) {
    const kids = o.kids || (n => o.binary ? [n.left, n.right] : n.kids || []), text = o.text || (n => n.v), r = o.r || 19, dy = o.dy || 58, dx = o.dx || 46;
    const pos = new Map(); let next = 0, deep = 0;
    const wd = n => o.boxw ? o.boxw(n) : Math.max(2 * r, wide(text(n)) * 15 + 14);
    (function put(n, d) {
      if (!n) return;
      deep = Math.max(deep, d);
      const ks = kids(n);
      if (o.binary) { put(ks[0], d + 1); pos.set(n, [next++ * dx, d]); put(ks[1], d + 1); return; }
      const real = ks.filter(Boolean);
      if (!real.length) { const w = (o.box ? wd(n) : 2 * r) + 12; pos.set(n, [next + w / 2, d]); next += w; return; }
      const from = next; real.forEach(k => put(k, d + 1));
      const mid = (pos.get(real[0])[0] + pos.get(real.at(-1))[0]) / 2, need = (o.box ? wd(n) : 2 * r) + 8;
      pos.set(n, [mid, d]); next = Math.max(next, from + need);
    })(root, 0);
    const pad = o.box ? 8 : r + 6, top = (o.label ? 26 : 4) + r + (o.sub ? 12 : 0), w = Math.max(60, (o.binary ? (next - 1) * dx : next) + pad * 2), X = n => pad + pos.get(n)[0], Y = n => top + pos.get(n)[1] * dy;
    let low = "", up = "";
    for (const n of pos.keys()) {
      for (const k of kids(n).filter(Boolean)) {
        const e = o.edge ? o.edge(n, k) || {} : {}, c = e.tone ? tone(e.tone)[1] : LINE;
        low += line(X(n), Y(n), X(k), Y(k), c, e.tone ? 4 : 2);
        if (e.text !== undefined) { const mx = (X(n) + X(k)) / 2, my = (Y(n) + Y(k)) / 2; low += `<rect x="${mx - 9}" y="${my - 10}" width="18" height="19" fill="${PAPER}"/>` + t(mx, my + 5, e.text, {size:14, fill:c === LINE ? SOFT : c, bold:1}); }
      }
      const tn = o.tone ? o.tone(n) : "", x = X(n), y = Y(n), s = text(n), c = tone(tn);
      if (o.box) up += cell(x - wd(n) / 2, y - 16, wd(n), 32, s, tn, 15);
      else up += `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.fill ? o.fill(n) || c[0] : c[0]}" stroke="${c[1]}" stroke-width="2"/>` + t(x, y + fit(s, 2 * r - 8, 17) * .36, s, {size:fit(s, 2 * r - 8, 17), fill:o.ink ? o.ink(n) || c[2] : c[2], bold:tn === "cur"});
      const sub = o.sub ? o.sub(n) : "";
      if (sub !== "" && sub !== undefined && sub !== null) up += o.box ? t(x, y + 29, sub, {size:12, fill:SOFT, halo:1}) : t(x, y - r - 5, sub, {size:13, fill:SOFT, halo:1});
    }
    for (const [a, b, tn, dash] of o.links || []) if (pos.has(a) && pos.has(b)) {
      const x1 = X(a), y1 = Y(a), x2 = X(b), y2 = Y(b), c = tone(tn)[1], mx = (x1 + x2) / 2 + (y2 - y1) * .22 + 12, my = (y1 + y2) / 2 - 14, an = Math.atan2(y2 - my, x2 - mx);
      const ex = x2 - Math.cos(an) * (r + 2), ey = y2 - Math.sin(an) * (r + 2);
      low += path(`M${x1} ${y1}Q${mx} ${my} ${ex} ${ey}`, c, 2, "none", dash ? "5 4" : "") + head(mx, my, ex, ey, c);
    }
    return frame(root ? w : 120, root ? top + deep * dy + r + (o.box ? 16 : 6) : 50, caption(0, o.label) + (root ? low + up : t(60, 40, o.empty || "空树", {size:15, fill:SOFT})));
  }
  // 数组形式的完全二叉树，堆和线段树都用它。
  function heapTree(a, o = {}) {
    const mk = i => i < a.length ? {i, v:a[i], left:mk(2 * i + 1), right:mk(2 * i + 2)} : null;
    const n = a.length, dx = n > 15 ? 30 : n > 10 ? 40 : 46;
    return tree(mk(0), {binary:1, dx, dy:54, sub:k => k.i, ...o, tone:k => pick(o.tone, k.i), edge:(p, k) => o.edge && o.edge[0] === p.i && o.edge[1] === k.i || o.edge && o.edge[1] === p.i && o.edge[0] === k.i ? {tone:"cur"} : null});
  }
  // 图。位置固定，字母 A 到 G。
  const AT = {A:[44, 125], B:[176, 40], C:[176, 210], D:[310, 125], E:[444, 40], F:[444, 210], G:[576, 125]};
  function graph(g, o = {}) {
    const P = o.at || AT, r = 21, top = 22; let low = "", up = "";
    const has = (a, b) => g.edges.some(e => e[0] === a && e[1] === b);
    for (const [a, b, w] of g.edges) {
      const [x1, y1] = P[a], [x2, y2] = P[b], tn = pick(o.edge, a + b) || (!g.dir && pick(o.edge, b + a)) || "", c = tn ? tone(tn)[1] : LINE, k = tn && tn !== "dim" ? 4 : 2, an = Math.atan2(y2 - y1, x2 - x1), two = g.dir && has(b, a);
      const ox = two ? -Math.sin(an) * 7 : 0, oy = two ? Math.cos(an) * 7 : 0;
      const A = [x1 + ox + Math.cos(an) * r, y1 + oy + Math.sin(an) * r], B = [x2 + ox - Math.cos(an) * (r + 3), y2 + oy - Math.sin(an) * (r + 3)];
      low += g.dir ? arrow(...A, ...B, c, k) : line(x1, y1, x2, y2, c, k, tn === "dim" ? "3 6" : "");
      if (w !== undefined && o.weight !== false) { const mx = (x1 + x2) / 2 + ox * 2, my = (y1 + y2) / 2 + oy * 2, ww = wide(w) * 16 + 8; low += `<rect x="${mx - ww / 2}" y="${my - 11}" width="${ww}" height="21" rx="3" fill="${PAPER}"/>` + t(mx, my + 5, w, {size:15, fill:tn && tn !== "dim" ? c : SOFT, bold:1}); }
    }
    for (const n of g.nodes) {
      const [x, y] = P[n], tn = pick(o.node, n), c = tone(tn), sub = o.sub ? pick(o.sub, n) : "";
      up += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c[0]}" stroke="${c[1]}" stroke-width="2.4"/>` + t(x, y + 6, n, {size:18, fill:c[2], bold:1});
      if (sub !== "" && sub !== undefined) up += t(x, y > 150 ? y + r + 17 : y - r - 6, sub, {size:15, bold:1, fill:V("bluel", "#275d76"), halo:1});
    }
    const low2 = Math.max(...g.nodes.map(n => P[n][1]));
    return frame(620, low2 + r + (o.sub && low2 > 150 ? 24 : 6) + top, `<g transform="translate(0 ${top})">${low + up}</g>`);
  }
  // 链表。nodes 是 [{v, next}]，next 为下标或 null。
  function list(nodes, o = {}) {
    const n = nodes.length, step = Math.min(92, (W - 60) / Math.max(n, 1)), bw = step * .6, y = (o.label ? 24 : 0) + 34, H = 38, pad = 20;
    let s = caption(0, o.label);
    const X = i => pad + i * step;
    nodes.forEach((d, i) => {
      if (d.hide) return;
      s += cell(X(i), y, bw, H, d.v, pick(o.tone, i));
      const j = d.next, c = pick(o.link, i) ? tone(pick(o.link, i))[1] : SOFT;
      if (j === null || j === undefined) s += t(X(i) + bw + step * .18, y + H / 2 + 6, "∅", {size:15, fill:SOFT});
      else if (j === i + 1) s += arrow(X(i) + bw, y + H / 2, X(j), y + H / 2, c);
      else if (j === i - 1) s += arrow(X(i), y + H / 2, X(j) + bw, y + H / 2, c);
      else { const a = X(i) + bw / 2, b = X(j) + bw / 2, d2 = Math.min(30, 12 + Math.abs(j - i) * 5); s += path(`M${a} ${y + H}C${a} ${y + H + d2 * 1.5} ${b} ${y + H + d2 * 1.5} ${b} ${y + H + 8}`, c) + head(b, y + H + 30, b, y + H + 2, c); }
    });
    if (o.ptr) {
      const at = {};
      for (const [k, i] of Object.entries(o.ptr)) if (i !== null && i !== undefined) (at[i] ||= []).push(k);
      for (const [i, ks] of Object.entries(at)) { const x = X(+i) + bw / 2, c = TONE.cur[1]; s += t(x, y - 14, ks.join(" "), {size:15, fill:c, bold:1}) + path(`M${x} ${y - 2}l-5 -8h10Z`, c, 1, c); }
    }
    return frame(pad * 2 + n * step, y + H + (o.deep || 44), s);
  }
  const note = (s, tn) => { const c = tn ? tone(tn)[1] : SOFT; return frame(W - 16, 28, t((W - 16) / 2, 20, s, {size:fit(s, W - 30, 17), fill:c, bold:!!tn})); };
  const raw = (w, h, body) => frame(w, h, body);

  /* ---------- 输入 ---------- */
  const fail = m => { throw Object.assign(Error(m), {input:true}); };
  const nums = (k, label, v, max = 10, lo = 1, hi = 99, min = 2) => ({k, label, v, max, lo, hi, min, type:"nums"});
  const num = (k, label, v, lo, hi) => ({k, label, v:String(v), lo, hi, type:"num"});
  const word = (k, label, v, max = 16, re = /^[\x21-\x7e]+$/, hint = "只用英文字母、数字和符号") => ({k, label, v, max, re, hint, type:"word"});
  const list2 = (k, label, v, max = 10, re = /^\w+$/, hint = "用空格分开") => ({k, label, v, max, re, hint, type:"words"});
  const sel = (k, label, options) => ({k, label, v:options[0][0], options, type:"sel"});
  const net = (k, label, v, dir, lo = 1, hi = 30) => ({k, label, v, dir, lo, hi, type:"net"});
  function parse(f, s) {
    s = String(s ?? f.v).trim();
    const int = x => { /^-?\d+$/.test(x) || fail(`${f.label}里的“${x}”不是整数`); const n = +x; n >= f.lo && n <= f.hi || fail(`${f.label}请用 ${f.lo} 到 ${f.hi} 之间的整数`); return n; };
    if (f.type === "nums") { const a = s.split(/[\s,，、]+/).filter(Boolean).map(int); a.length >= f.min && a.length <= f.max || fail(`${f.label}请给 ${f.min} 到 ${f.max} 个`); return a; }
    if (f.type === "num") return int(s);
    if (f.type === "word") { s.length && s.length <= f.max || fail(`${f.label}请写 1 到 ${f.max} 个字符`); f.re.test(s) || fail(f.label + f.hint); return s; }
    if (f.type === "words") { const a = s.split(/[\s,，、]+/).filter(Boolean); a.length && a.length <= f.max || fail(`${f.label}请给 1 到 ${f.max} 个`); a.every(x => f.re.test(x)) || fail(f.label + f.hint); return a; }
    if (f.type === "sel") return f.options.some(o => o[0] === s) ? s : fail("没有这个选项");
    const edges = s.split(/[\s,，、]+/).filter(Boolean).map(x => { const m = x.toUpperCase().match(/^([A-G])[->]?([A-G])(?::(-?\d+))?$/) || fail(`“${x}”看不懂，请写成 AB:4 这样，字母用 A 到 G`); m[1] !== m[2] || fail("不支持自环"); return [m[1], m[2], m[3] === undefined ? undefined : int(m[3])]; });
    const seen = new Set();
    for (const [a, b] of edges) { const q = f.dir || a < b ? a + b : b + a; !seen.has(q) || fail("重复的边 " + a + b); seen.add(q); }
    edges.length >= 2 && edges.length <= 14 || fail("请给 2 到 14 条边");
    return {dir:!!f.dir, edges, nodes:[...new Set(edges.flatMap(e => [e[0], e[1]]))].sort()};
  }
  const near = (g, n) => g.edges.flatMap(([a, b, w]) => a === n ? [[b, w]] : !g.dir && b === n ? [[a, w]] : []).sort((x, y) => x[0] < y[0] ? -1 : 1);

  /* ---------- 登记与播放 ---------- */
  function demo(id, d) {
    if (D[id]) throw Error("重复的演示 " + id);
    D[id] = {id, inputs:[], legend:{}, ...d};
    (groups[d.group] ||= []).push(id);
  }
  const LIMIT = 1200;
  function play(id, given = {}) {
    const d = D[id], p = {}, frames = [], gap = 8;
    if (!d) throw Error("没有演示 " + id);
    for (const f of d.inputs) p[f.k] = parse(f, given[f.k]);
    if (d.check) d.check(p, fail);
    const snap = (say, ln, views, vars = {}) => { if (frames.length >= LIMIT) fail("步数太多，请换小一点的数据"); frames.push({say, line:[].concat(ln || []), views:views.filter(Boolean), vars:{...vars}}); };
    const result = d.run(p, snap);
    const slots = [];
    for (const f of frames) f.views.forEach((v, i) => slots[i] = Math.max(slots[i] || 0, v.h));
    const H = Math.ceil(slots.reduce((a, b) => a + b + gap, 12));
    const svg = i => { let y = 12; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d.name)}，第 ${i + 1} 步"><rect width="${W}" height="${H}" fill="${PAPER}"/>${frames[i].views.map((v, k) => { const g = `<g transform="translate(0 ${y.toFixed(1)})">${v.body}</g>`; y += slots[k] + gap; return g; }).join("")}</svg>`; };
    return {frames, svg, result, H, W};
  }
  return {D, W, groups, play, parse, demo, TONE, kit:{arr, bars, chips, grid, tree, heapTree, graph, list, note, raw, t, rect, line, path, cell, arrow, head, circle:(x, y, r, tn, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${tone(tn)[0]}" stroke="${tone(tn)[1]}" stroke-width="${w}"/>`, tone, fail, nums, num, word, list2, sel, net, near, AT, INK, SOFT, LINE, CARD, PAPER, wide}};
})();

/* A 起步、B 数组、C 链表与栈队列 */
(({demo, kit:{arr, bars, chips, grid, tree, list, note, raw, t, rect, line, path, tone, SOFT, LINE, fail, nums, num, word, sel, list2}}) => {
  const inr = (i, l, r) => i >= l && i <= r;
  demo("twosum", {name:"两数之和", group:"A", inputs:[nums("a", "数组", "8 3 11 5 2 7", 9), num("t", "目标和", 9, 2, 198)],
    code:["seen = {}", "for i, x in enumerate(a):", "    if t - x in seen: 返回下标", "    seen[x] = i", "返回 没有"], legend:{cur:"当前元素", done:"答案", blue:"已存入哈希表"},
    run({a, t}, snap) {
      const seen = new Map(), show = (say, l, i, ans) => snap(say, l, [arr(a, {label:"数组", tone:k => ans && ans.includes(k) ? "done" : k === i ? "cur" : k < i ? "blue" : "", ptr:{i}}), chips("哈希表", [...seen].map(([v, k]) => `${v}→${k}`), {tone:k => ans && [...seen.values()][k] === ans[0] ? "done" : ""})], i === null ? {} : {x:a[i], 需要:t - a[i]});
      show("哈希表记下见过的数和它的下标。一开始是空的。", 1, null);
      for (let i = 0; i < a.length; i++) {
        show(`读到 ${a[i]}，要找的另一半是 ${t} − ${a[i]} = ${t - a[i]}。`, [2, 3], i);
        if (seen.has(t - a[i])) { const r = [seen.get(t - a[i]), i]; show(`${t - a[i]} 在哈希表里，下标是 ${r[0]}。答案是 [${r}]。`, 3, i, r); return r; }
        seen.set(a[i], i); show(`没找到，把 ${a[i]}→${i} 存进去，留给后面的数用。`, 4, i);
      }
      show("走完一遍也没有，说明不存在这样的两个数。", 5, null); return null;
    }});
  demo("growth", {name:"操作次数随规模增长", group:"A", inputs:[sel("top", "最大规模", [["64", "n 到 64"], ["1024", "n 到 1024"], ["1048576", "n 到 2²⁰"]])],
    code:["n 每次翻倍", "log n：加 1", "n：翻倍", "n log n：略多于翻倍", "n²：变成 4 倍", "2ⁿ：平方"], legend:{done:"一秒内可以完成", cmp:"一秒左右到十几秒", bad:"太慢"},
    run({top}, snap) {
      const f = [["log n", n => Math.log2(n)], ["n", n => n], ["n log n", n => n * Math.log2(n)], ["n²", n => n * n], ["2ⁿ", n => 2 ** n]], rows = [], step = top === "64" ? 2 : top === "1024" ? 4 : 32;
      const text = v => v < 1e6 ? String(Math.round(v)) : v === Infinity || v > 1e60 ? "天文数字" : `${(v / 10 ** Math.floor(Math.log10(v))).toFixed(1)}e${Math.floor(Math.log10(v))}`;
      for (let n = 4; n <= +top; n *= step) {
        rows.push([n, ...f.map(x => x[1](n))]);
        snap(`n = ${n}。按每秒约一亿次简单操作估计，颜色表示能否在一秒内完成。`, [1, ...(rows.length > 1 ? [2, 3, 4, 5, 6] : [])], [grid(rows.map(r => r.map(text)), {cw:98, ch:38, col:["n", ...f.map(x => x[0])], tone:(i, j) => !j ? (i === rows.length - 1 ? "cur" : "") : rows[i][j] <= 1e8 ? "done" : rows[i][j] <= 2e9 ? "cmp" : "bad"})]);
      }
      return rows.length;
    }});
  demo("fib", {name:"递归树与记忆化", group:"A", inputs:[num("n", "n", 5, 2, 6), sel("m", "写法", [["no", "直接递归"], ["yes", "加备忘录"]])],
    code:["def f(n):", "    if n in memo: 返回 memo[n]", "    if n < 2: 返回 n", "    r = f(n-1) + f(n-2)", "    memo[n] = r；返回 r"], legend:{cur:"正在计算", done:"已返回", cmp:"直接取备忘录", plum:"重复计算"},
    run({n, m}, snap) {
      const root = {v:n, kids:[], st:""}, memo = {}, done = new Set(), stack = []; let calls = 0;
      const show = (say, l) => snap(say, l, [tree(root, {tone:k => k.st, sub:k => k.r ?? "", dy:54, r:17}), chips("调用栈", stack.map(k => `f(${k})`))], {调用次数:calls, ...(m === "yes" ? {备忘录:Object.entries(memo).map(([a, b]) => `${a}:${b}`).join(" ") || "空"} : {})});
      const go = node => {
        calls++; stack.push(node.v); node.st = "cur";
        show(`调用 f(${node.v})。${m === "no" && done.has(node.v) ? "它以前算过，这次又从头算。" : ""}`, 1);
        if (m === "yes" && node.v in memo) { node.r = memo[node.v]; node.st = "cmp"; stack.pop(); show(`f(${node.v}) 在备忘录里，直接返回 ${node.r}。`, 2); return node.r; }
        if (node.v < 2) { node.r = node.v; }
        else { const a = {v:node.v - 1, kids:[], st:""}; node.kids.push(a); const x = go(a); const b = {v:node.v - 2, kids:[], st:""}; node.kids.push(b); node.r = x + go(b); }
        if (m === "yes") memo[node.v] = node.r;
        node.st = m === "no" && done.has(node.v) ? "plum" : "done"; done.add(node.v); stack.pop();
        show(`f(${node.v}) = ${node.r}，返回上一层。`, node.v < 2 ? 3 : 5); return node.r;
      };
      const r = go(root); return [r, calls];
    }});
  demo("dynarr", {name:"动态数组扩容", group:"A", inputs:[num("n", "追加个数", 9, 3, 17), sel("g", "扩容方式", [["2", "容量翻倍"], ["+", "每次加 2"]])],
    code:["append(x):", "    if size == cap:", "        申请新空间，复制 size 个元素", "    data[size] = x；size += 1"], legend:{cur:"新写入", cmp:"被复制", dim:"空位"},
    run({n, g}, snap) {
      let cap = 1, a = [], copy = 0;
      const show = (say, l, tn) => snap(say, l, [arr([...a, ...Array(cap - a.length).fill("")], {label:`容量 ${cap}`, cw:Math.min(50, 560 / cap), tone:i => i >= a.length ? "dim" : tn(i)}), note(`共追加 ${a.length} 次，复制 ${copy} 个元素，平均每次 ${a.length ? ((copy + a.length) / a.length).toFixed(2) : 0} 步`)], {size:a.length, cap, 复制总数:copy});
      show("空数组，容量是 1。", 1, () => "");
      for (let i = 1; i <= n; i++) {
        if (a.length === cap) { copy += a.length; cap = g === "2" ? cap * 2 : cap + 2; show(`满了。申请容量 ${cap}，把 ${a.length} 个旧元素搬过去。`, [2, 3], () => "cmp"); }
        a.push(i); show(`写入第 ${i} 个元素。`, 4, k => k === a.length - 1 ? "cur" : "");
      }
      return copy;
    }});

  demo("master", {name:"主定理：每层合计是多少", group:"A", inputs:[sel("a", "子问题个数 a", [["2", "2"], ["1", "1"], ["3", "3"], ["4", "4"], ["7", "7"], ["8", "8"]]), sel("b", "规模除以 b", [["2", "2"], ["3", "3"], ["4", "4"]]), sel("f", "本层代价 f(n)", [["n", "n"], ["1", "1"], ["nlogn", "n log n"], ["n2", "n²"]])],
    code:["T(n) = a·T(n/b) + f(n)，T(1) = 1", "第 i 层：aⁱ 个子问题，每个规模 n/bⁱ", "本层合计 = aⁱ · f(n/bⁱ)", "往下越来越大：叶子最重，Θ(nᶜ)", "每层一样：Θ(nᶜ log n)", "往下越来越小：根最重，Θ(f(n))", "只差 log：基本形式不适用，逐层相加"], legend:{cur:"正在算的一层", done:"已经算出", cmp:"合计最大的一层"},
    run({a:A, b:B, f:F}, snap) {
      const a = +A, b = +B, L = {2:6, 3:4, 4:4}[b], n = b ** L, lg = m => Math.round(Math.log(m) / Math.log(b)), f = {1:() => 1, n:m => m, nlogn:m => m * lg(m), n2:m => m * m}[F], name = {1:"1", n:"n", nlogn:"n log n", n2:"n²"}[F];
      const d = {1:0, n:1, nlogn:1, n2:2}[F], c = Math.log(a) / Math.log(b), same = a === b ** d, C = Math.abs(c - Math.round(c)) < 1e-9 ? String(Math.round(c)) : c.toFixed(2);
      const rows = Array.from({length:L + 1}, (_, i) => { const k = a ** i, m = b ** (L - i), one = i === L ? 1 : f(m); return [i, k, m, one, k * one]; }), total = rows.reduce((x, r) => x + r[4], 0), top = Math.max(...rows.map(r => r[4])), two = a <= 4;
      const mk = (m, k) => ({v:m, d:k, kids:k < (two ? 2 : 1) ? Array.from({length:a}, () => mk(m / b, k + 1)) : []}), root = mk(n, 0);
      const X = [22, 82, 152, 232, 330], big = v => v >= 1e5 ? `${(v / 10 ** Math.floor(Math.log10(v))).toFixed(1)}e${Math.floor(Math.log10(v))}` : String(v);
      const table = (i, end) => raw(600, 24 + 29 * (L + 1), ["层", "个数", "规模", "每个代价", "本层合计"].map((h, j) => t(X[j], 15, h, {size:14, fill:SOFT})).join("") + rows.slice(0, i + 1).map((r, q) => {
        const y = 24 + q * 29, tn = end ? (r[4] === top ? "cmp" : "done") : q === i ? "cur" : "done";
        return r.map((v, j) => t(X[j], y + 18, big(v), {size:16, bold:q === i && !end})).join("") + rect(380, y + 3, Math.max(3, 212 * r[4] / top), 21, tn, 3);
      }).join(""));
      const show = (say, l, i, end) => snap(say, l, [tree(root, {tone:k => end ? "done" : k.d === i ? "cur" : k.d < i ? "done" : "", dy:50, r:two && a > 2 ? 15 : 17}), table(i, end)], {n, "c = log a ÷ log b":C, ...(end ? {总代价:total} : {})});
      const why = same && F !== "nlogn" ? 5 : same ? 7 : d > c ? 6 : 4;
      show(`取 n = ${n}。根结点自己要做 f(${n}) = ${big(rows[0][4])} 步，再分出 ${a} 个规模 ${n / b} 的子问题。`, [1, 2, 3], 0);
      for (let i = 1; i <= L; i++) show(i === L ? `到底了。一共 ${rows[i][1]} 个叶子，每个规模是 1，只做 1 步。` : `第 ${i} 层有 ${rows[i][1]} 个子问题，每个规模 ${rows[i][2]}，本层合计 ${rows[i][4]}。`, [2, 3], i);
      const crit = a === 1 ? "1" : C === "1" ? "n" : C === "2" ? "n²" : C === "3" ? "n³" : `n^${C}`, ans = why === 4 ? crit : why === 5 ? (crit === "1" ? "log n" : crit + " log n") : why === 6 ? name : "n log² n";
      show({4:`c = ${C}，f(n) = ${name} 比 ${crit} 小，差出了 n 的幂次。越往下越重，叶子说了算，结果是 Θ(${ans})。`, 5:`c = ${C}，f(n) 和 ${crit} 同阶。${L + 1} 层都一样重，所以多乘一个 log，结果是 Θ(${ans})。`, 6:`c = ${C}，f(n) = ${name} 比 ${crit} 大，差出了 n 的幂次。越往下越轻，根说了算，结果是 Θ(${ans})。`, 7:`只多一个 log，要逐层相加，结果是 Θ(${ans})。`}[why], why, L, 1);
      return [total, ans, {a, b, F, n}];
    }});
  demo("subsetsum", {name:"子集和：找答案与核对答案", group:"A", inputs:[nums("a", "几个正整数", "7 3 9 12 5", 6), num("t", "目标和", 26, 1, 300)],
    code:["找：依次试每一种选法", "    把选中的数加起来", "    等于目标就停下", "核对：只看给出的这一种选法", "    加一遍，和目标比较"], legend:{cur:"正在试的选法", done:"给出的答案"},
    run({a, t}, snap) {
      const n = a.length, all = 2 ** n; let found = 0, tries = 0;
      const show = (say, l, mask, tn, vars) => snap(say, l, [arr(a, {idx:false, label:"选或不选", tone:i => mask >> i & 1 ? tn : ""}), note(vars.和 === undefined ? " " : `${a.filter((_, i) => mask >> i & 1).join(" + ") || 0} = ${vars.和}`), chips("工作量", tn === "done" ? [`找：试了 ${tries} 种`, `核对：看 ${vars.看了} 个数`] : [`试到第 ${tries} 种，最多 ${all - 1} 种`], {tone:i => tn === "done" ? i ? "done" : "cur" : ""})], vars);
      for (let m = 1; m < all && !found; m++) { tries++; const s = a.reduce((x, v, i) => x + (m >> i & 1 ? v : 0), 0); if (s === t) found = m; show(s === t ? `和是 ${s}，找到了。一共试了 ${tries} 种选法。` : `和是 ${s}，不是 ${t}，换下一种。`, s === t ? [1, 2, 3] : [1, 2], m, "cur", {和:s, 试过:tries}); }
      if (!found) { snap(`${all - 1} 种选法全试完，才能说“没有”。要让别人相信没有答案，目前也不知道有什么简短的凭据。`, 1, [arr(a, {idx:false, label:"选或不选"}), note(`没有一种选法的和是 ${t}`), chips("工作量", [`找：试了 ${tries} 种`])], {试过:tries}); return [null, tries]; }
      const got = a.map((_, i) => i).filter(i => found >> i & 1); let s = 0;
      got.forEach((i, k) => { s += a[i]; show(k === got.length - 1 ? `加到 ${s}，正好是 ${t}。核对只看了 ${got.length} 个数。每多一个数，要试的选法翻一倍，核对最多多加一次。` : `现在有人直接给出答案，只要核对。先加上 ${a[i]}，得到 ${s}。`, [4, 5], got.slice(0, k + 1).reduce((x, q) => x | 1 << q, 0), "done", {和:s, 看了:k + 1}); });
      return [got, tries];
    }});
  demo("satreduce", {name:"归约：把 SAT 改写成独立集", group:"A", inputs:[list2("c", "子句", "abC Abc aBC", 4, /^[a-dA-D]{1,3}$/, "每组 1 到 3 个字母，用 a 到 d；大写表示取反")],
    check:({c}, bad) => c.every(x => new Set(x.toLowerCase()).size === x.length) || bad("同一个子句里，每个字母只能出现一次"),
    code:["每个子句画一组点，一个文字一个点，组内两两相连", "x 和 ¬x 之间连一条边", "挑出 k 个互不相连的点，k 是子句数", "挑不出来：原公式没有解", "挑中的文字取真，每个子句都成立"], legend:{cur:"正在考虑", done:"选入独立集", bad:"互相矛盾的一对", dim:"相连，不能选"},
    run({c}, snap) {
      const k = c.length, lit = x => x === x.toLowerCase() ? x : "¬" + x.toLowerCase(), gap = 600 / k, P = [], own = c.map(() => []);
      c.forEach((s, i) => { const x = gap * (i + .5), up = i % 2 ? 22 : 0, at = s.length === 1 ? [[0, 70]] : s.length === 2 ? [[-38, 90], [38, 90]] : [[0, 46], [-42, 122], [42, 122]]; [...s].forEach((ch, j) => { own[i].push(P.length); P.push({i, ch, x:x + at[j][0], y:at[j][1] + up + 20}); }); });
      const E = [], clash = (u, v) => u.ch !== v.ch && u.ch.toLowerCase() === v.ch.toLowerCase(); P.forEach((u, p) => P.forEach((v, q) => { if (p < q && (u.i === v.i || clash(u, v))) E.push([p, q, u.i === v.i]); }));
      const adj = (p, q) => E.some(e => e[0] === p && e[1] === q || e[0] === q && e[1] === p), say0 = c.map(s => `(${[...s].map(lit).join(" 或 ")})`).join(" 且 ");
      const draw = (o = {}) => { let low = "", mid = ""; for (const [p, q, inn] of E) { const u = P[p], v = P[q]; if (inn) { if (!o.bare) low += line(u.x, u.y, v.x, v.y, LINE, 2.5); } else if (!o.bare && !o.half) { const h = (u.y + v.y) / 2 > 105 ? 26 : -30, far = v.i - u.i > 1 ? 1.5 : 1; mid += path(`M${u.x} ${u.y}Q${(u.x + v.x) / 2} ${(u.y + v.y) / 2 + h * far * 1.5} ${v.x} ${v.y}`, tone("bad")[1], 2, "none", "6 4"); } }
        return raw(600, 206, mid + low + P.map((u, p) => { const tn = o.tone ? o.tone(p) : ""; return `<circle cx="${u.x}" cy="${u.y}" r="19" fill="${tone(tn)[0]}" stroke="${tone(tn)[1]}" stroke-width="2"/>` + t(u.x, u.y + 6, lit(u.ch), {size:17, fill:tone(tn)[2], bold:tn === "cur"}); }).join("") + c.map((_, i) => t(gap * (i + .5), 200, `子句 ${i + 1}`, {size:13, fill:SOFT})).join("")); };
      const pickd = [], show = (say, l, o, vars = {}) => snap(say, l, [note(say0), draw(o), chips("已选", pickd.map(p => lit(P[p].ch)), {lw:64, tone:() => "done"})], {子句数:k, 已选:pickd.length, ...vars});
      show("要给每个字母定真假，让所有子句都成立。先把每个文字画成一个点。", 1, {bare:1});
      show("同一个子句里的点两两相连。这样每个子句最多挑一个点。", 1, {half:1});
      show("一个字母不能又真又假，所以 x 和 ¬x 之间也连上。图画好了，只花了多项式时间。", 2, {tone:p => P.some((_, q) => clash(P[p], P[q])) ? "bad" : ""});
      let n = 0; const go = i => { if (i === k) return true;
        for (const p of own[i]) { n++; const hit = pickd.find(q => adj(p, q)), tn = q => q === p ? "cur" : pickd.includes(q) ? "done" : pickd.some(r => adj(q, r)) ? "dim" : "";
          if (hit !== undefined) { show(`子句 ${i + 1} 的 ${lit(P[p].ch)} 和已选的 ${lit(P[hit].ch)} 相连，不能选。`, 3, {tone:tn}, {试过:n}); continue; }
          show(`在子句 ${i + 1} 里选 ${lit(P[p].ch)}，它和已选的点都不相连。`, 3, {tone:tn}, {试过:n}); pickd.push(p); if (go(i + 1)) return true; pickd.pop(); }
        show(`子句 ${i + 1} 没有能选的点，退回去换前面的选择。`, 3, {tone:q => pickd.includes(q) ? "done" : own[i].includes(q) ? "bad" : ""}, {试过:n}); return false; };
      const ok = go(0), val = {};
      if (!ok) { show(`怎样都凑不够 ${k} 个点，所以原公式没有解。`, 4, {}, {试过:n}); return [false, null]; }
      for (const s of c) for (const ch of s) val[ch.toLowerCase()] ??= null; for (const p of pickd) val[P[p].ch.toLowerCase()] = P[p].ch === P[p].ch.toLowerCase();
      show(`凑齐了 ${k} 个点。${Object.entries(val).sort().map(([x, v]) => `${x} 取${v === null ? "什么都行" : v ? "真" : "假"}`).join("，")}，每个子句都成立。`, 5, {tone:p => pickd.includes(p) ? "done" : "dim"}, {试过:n});
      return [true, val];
    }});

  /* ---------- B ---------- */
  const sorted = (p, bad) => p.a.every((x, i) => !i || p.a[i - 1] <= x) || bad("二分查找要求数组从小到大排好");
  demo("bsearch", {name:"二分查找左边界", group:"B", inputs:[nums("a", "有序数组", "1 3 3 5 5 5 8 9 12", 12), num("t", "目标", 5, 0, 99)], check:sorted,
    code:["l, r = 0, n            # 左闭右开", "while l < r:", "    m = (l + r) // 2", "    if a[m] < t: l = m + 1", "    else: r = m", "返回 l"], legend:{cur:"中点", dim:"已经排除", done:"答案"},
    run({a, t}, snap) {
      let l = 0, r = a.length, k = 0;
      const show = (say, ln, m, ans) => snap(say, ln, [arr(a, {tone:i => ans !== undefined ? (i === ans ? "done" : "dim") : i === m ? "cur" : i < l || i >= r ? "dim" : "", ptr:{l, m, r}})], {l, r, 剩余:r - l, 比较:k});
      show(`找第一个不小于 ${t} 的位置。候选区间是 [0, ${r})，r 本身也可能是答案。`, 1);
      while (l < r) {
        const m = l + r >> 1; k++; show(`中点 m = ${m}，a[m] = ${a[m]}。`, 3, m);
        if (a[m] < t) { l = m + 1; show(`${a[m]} < ${t}，m 和它左边都太小，l 移到 ${l}。`, 4); } else { r = m; show(`${a[m]} ≥ ${t}，m 可能就是答案，留着它，r 移到 ${r}。`, 5); }
      }
      show(l < a.length && a[l] === t ? `l 与 r 相遇。第一个 ${t} 在下标 ${l}。` : `l 与 r 相遇在 ${l}。数组里没有 ${t}，把它插在这里仍然有序。`, 6, undefined, l); return l;
    }});
  demo("bsanswer", {name:"二分答案：吃香蕉的速度", group:"B", inputs:[nums("a", "每堆香蕉", "3 6 7 11", 7, 1, 14), num("h", "小时数", 8, 1, 60)], check:(p, bad) => p.h >= p.a.length || bad("小时数不能少于堆数，每小时只能吃一堆"),
    code:["l, r = 1, max(piles)", "while l < r:", "    k = (l + r) // 2", "    if 用时(k) <= h: r = k", "    else: l = k + 1", "返回 l"], legend:{cur:"正在试的速度", dim:"已经排除", done:"最小可行速度"},
    run({a, h}, snap) {
      let l = 1, r = Math.max(...a); const all = Array.from({length:r}, (_, i) => i + 1), cost = k => a.map(x => Math.ceil(x / k));
      const show = (say, ln, k, ans) => snap(say, ln, [arr(all, {label:"候选速度 k", idx:false, tone:i => ans ? (i + 1 === ans ? "done" : "dim") : i + 1 === k ? "cur" : i + 1 < l || i + 1 > r ? "dim" : ""}), grid([a, k || ans ? cost(k || ans) : a.map(() => "")], {row:["香蕉", "小时"], hx:60, cw:60, tone:i => i && (k || ans) ? "blue" : ""})], {l, r, ...(k ? {k, 用时:cost(k).reduce((x, y) => x + y)} : {})});
      show(`速度越快用时越少，这是单调的。在 1 到 ${r} 之间找最小的可行速度。`, 1);
      while (l < r) {
        const k = l + r >> 1, c = cost(k).reduce((x, y) => x + y);
        show(`试 k = ${k}，一共要 ${c} 小时，限时 ${h} 小时。`, 3, k);
        if (c <= h) { r = k; show(`来得及。更快的都不用看了，${k} 先留着。`, 4); } else { l = k + 1; show(`来不及。${k} 和更慢的都排除。`, 5); }
      }
      show(`只剩 ${l}，它就是最小速度。`, 6, 0, l); return l;
    }});
  demo("water", {name:"盛最多水的容器", group:"B", inputs:[nums("a", "柱高", "1 8 6 2 5 4 8 3 7", 11)],
    code:["l, r, best = 0, n-1, 0", "while l < r:", "    best = max(best, min(a[l],a[r])*(r-l))", "    if a[l] < a[r]: l += 1", "    else: r -= 1"], legend:{cur:"左右指针", dim:"已经排除"},
    run({a}, snap) {
      let l = 0, r = a.length - 1, best = 0;
      const show = (say, ln) => snap(say, ln, [bars(a, {tone:i => i === l || i === r ? "cur" : i < l || i > r ? "dim" : "", ptr:{l, r}, water:l < r ? [l, r, Math.min(a[l], a[r])] : null})], {l, r, 面积:l < r ? Math.min(a[l], a[r]) * (r - l) : "", best});
      while (l < r) {
        const s = Math.min(a[l], a[r]) * (r - l), up = s > best; best = Math.max(best, s);
        show(`宽 ${r - l}，高取较矮的 ${Math.min(a[l], a[r])}，面积 ${s}${up ? "，是目前最大的" : ""}。`, 3);
        if (a[l] < a[r]) { l++; show("左边较矮。它配更近的柱子只会更小，可以放弃它，l 右移。", 4); } else { r--; show("右边不比左边高。同样道理，r 左移。", 5); }
      }
      show(`指针相遇，最大面积是 ${best}。`, 2); return best;
    }});
  demo("rain", {name:"接雨水", group:"B", inputs:[nums("a", "柱高", "0 1 0 2 1 0 1 3 2 1 2 1", 14, 0, 30)],
    code:["l, r = 0, n-1；lm = rm = 0", "while l < r:", "    lm = max(lm, a[l]); rm = max(rm, a[r])", "    if lm < rm: 水 += lm - a[l]; l += 1", "    else:       水 += rm - a[r]; r -= 1"], legend:{cur:"刚结算的柱子"},
    run({a}, snap) {
      let l = 0, r = a.length - 1, lm = 0, rm = 0, sum = 0; const lev = [...a];
      const show = (say, ln, k) => snap(say, ln, [bars(a, {levels:lev, tone:i => i === k ? "cur" : "", ptr:{l, r}})], {lm, rm, 水:sum});
      show("一格能存多少水，看它左右两边最高的柱子里较矮的那根。", 1);
      while (l < r) {
        lm = Math.max(lm, a[l]); rm = Math.max(rm, a[r]);
        if (lm < rm) { lev[l] = lm; sum += lm - a[l]; show(`左边最高 ${lm} 小于右边最高 ${rm}，第 ${l} 格的水面由 ${lm} 决定，存 ${lm - a[l]}。`, 4, l); l++; }
        else { lev[r] = rm; sum += rm - a[r]; show(`右边最高 ${rm} 不大于左边最高 ${lm}，第 ${r} 格的水面由 ${rm} 决定，存 ${rm - a[r]}。`, 5, r); r--; }
      }
      show(`共接住 ${sum} 格雨水。`, 2); return sum;
    }});
  demo("window", {name:"最长无重复子串", group:"B", inputs:[word("s", "字符串", "abcabcbb", 14)],
    code:["last = {}；l = best = 0", "for r, c in enumerate(s):", "    if c 在窗口里: l = last[c] + 1", "    last[c] = r", "    best = max(best, r - l + 1)"], legend:{blue:"窗口", cur:"新进来的字符", bad:"重复的旧字符", dim:"已经移出"},
    run({s}, snap) {
      const a = [...s], last = new Map(); let l = 0, best = 0;
      const show = (say, ln, r, dup) => snap(say, ln, [arr(a, {tone:i => i === r ? "cur" : i === dup ? "bad" : i < l ? "dim" : i <= r ? "blue" : "", ptr:{l, r}}), chips("上次位置", [...last].map(([k, v]) => `${k}→${v}`), {lw:84})], {l, r, 窗口长:r - l + 1, best});
      for (let r = 0; r < a.length; r++) {
        const c = a[r], q = last.get(c);
        if (q !== undefined && q >= l) { show(`“${c}” 在窗口里已经有了，位置 ${q}。`, 3, r, q); l = q + 1; }
        last.set(c, r); best = Math.max(best, r - l + 1);
        show(`窗口是 [${l}, ${r}]，长 ${r - l + 1}，里面没有重复。`, [4, 5], r);
      }
      return best;
    }});
  demo("prefix", {name:"和为 K 的子数组", group:"B", inputs:[nums("a", "数组", "1 2 3 -2 2 1", 10, -20, 50), num("k", "K", 3, -50, 99)],
    code:["cnt = {0: 1}；s = ans = 0", "for x in a:", "    s += x", "    ans += cnt.get(s - k, 0)", "    cnt[s] += 1"], legend:{cur:"当前位置", done:"前缀和等于 s − k"},
    run({a, k}, snap) {
      const pre = [0], cnt = new Map([[0, 1]]); let s = 0, ans = 0;
      const show = (say, ln, i, hit) => snap(say, ln, [arr(a, {label:"数组 a", tone:q => q === i ? "cur" : ""}), arr([...pre, ...Array(a.length + 1 - pre.length).fill("")], {label:"前缀和 s，第 j 格是前 j 个数的和", tone:q => q >= pre.length ? "dim" : hit !== undefined && q < pre.length - (pre.length > i + 1 ? 1 : 0) && pre[q] === hit ? "done" : q === pre.length - 1 && i >= 0 ? "cur" : ""}), chips("计数", [...cnt].map(([x, c]) => `${x}×${c}`))], {s, ans});
      show("前 0 个数的和是 0，先记一次。这样从头开始的子数组也能数到。", 1, -1);
      a.forEach((x, i) => {
        s += x; pre.push(s); const c = cnt.get(s - k) || 0; ans += c;
        show(`前缀和变成 ${s}。要找以前出现过的 ${s} − ${k < 0 ? `(${k})` : k} = ${s - k}，出现过 ${c} 次，答案加 ${c}。`, [3, 4], i, s - k);
        cnt.set(s, (cnt.get(s) || 0) + 1); show(`把 ${s} 记入计数。`, 5, i);
      });
      return ans;
    }});
  demo("diff", {name:"差分数组", group:"B", inputs:[num("n", "长度", 7, 3, 10), list2("q", "区间加（左-右+值）", "1-4+2 2-5+3 0-2+1", 6, /^\d-\d[+]\d{1,2}$/, "写成 1-4+2 这样，表示下标 1 到 4 都加 2")], check:({n, q}, bad) => q.every(x => { const [l, r] = x.match(/\d+/g).map(Number); return l <= r && r < n; }) || bad("区间要满足 左 ≤ 右 < 长度"),
    code:["d = [0] * (n + 1)", "for l, r, v in 操作:", "    d[l] += v；d[r+1] -= v", "a[0] = d[0]", "a[i] = a[i-1] + d[i]"], legend:{cur:"加 v", bad:"减 v", done:"已还原"},
    run({n, q}, snap) {
      const d = Array(n + 1).fill(0), a = Array(n).fill("");
      const show = (say, ln, f, g = () => "dim") => snap(say, ln, [arr(d, {label:"差分 d", tone:f}), arr(a, {label:"还原后的数组 a", tone:g})]);
      show("差分数组全为 0，多留一格放 r+1。", 1, () => "");
      for (const x of q) { const [l, r, v] = x.match(/\d+/g).map(Number); d[l] += v; d[r + 1] -= v; show(`下标 ${l} 到 ${r} 加 ${v}：只改 d[${l}] 和 d[${r + 1}] 两格。`, 3, i => i === l ? "cur" : i === r + 1 ? "bad" : ""); }
      for (let i = 0; i < n; i++) { a[i] = (i ? a[i - 1] : 0) + d[i]; show(`a[${i}] = ${i ? `a[${i - 1}] + ` : ""}d[${i}] = ${a[i]}。`, i ? 5 : 4, k => k === i ? "cur" : "", k => k <= i ? "done" : "dim"); }
      return a;
    }});

  /* ---------- C ---------- */
  const chain = a => a.map((v, i) => ({v, next:i + 1 < a.length ? i + 1 : null}));
  demo("reverse", {name:"反转链表", group:"C", inputs:[nums("a", "链表", "1 2 3 4 5", 7)],
    code:["pre, cur = None, head", "while cur:", "    nxt = cur.next", "    cur.next = pre", "    pre, cur = cur, nxt", "返回 pre"], legend:{cur:"cur", done:"已经反转"},
    run({a}, snap) {
      const L = chain(a); let pre = null, cur = 0, nxt = null;
      const show = (say, ln, p) => snap(say, ln, [list(L, {deep:10, tone:i => i === cur ? "cur" : cur === null || i < cur ? "done" : "", link:i => i < (cur ?? a.length) ? "done" : "", ptr:p})]);
      show("pre 是已经反转好的那段的头，开始时为空。", 1, {cur});
      while (cur !== null) {
        nxt = L[cur].next; show("先记住下一个结点，否则改了指针就找不到后面了。", 3, {pre, cur, nxt});
        L[cur].next = pre; show(`让 ${L[cur].v} 指向 ${pre === null ? "空" : L[pre].v}。`, 4, {pre, cur, nxt});
        pre = cur; cur = nxt; show("pre 和 cur 各前进一步。", 5, {pre, cur});
      }
      show(`cur 为空，结束。新的头是 ${L[pre].v}。`, 6, {pre}); const out = []; for (let i = pre; i !== null; i = L[i].next) out.push(L[i].v); return out;
    }});
  demo("cycle", {name:"快慢指针找环入口", group:"C", inputs:[num("n", "结点数", 7, 2, 7), num("e", "尾结点指向（−1 为无环）", 2, -1, 6)], check:({n, e}, bad) => e < n || bad("入口要小于结点数"),
    code:["slow = fast = head", "while fast and fast.next:", "    slow = slow.next；fast = fast.next.next", "    if slow == fast: 有环，跳出", "p = head", "while p != slow: p, slow 各走一步", "返回 p"], legend:{cur:"快慢指针的位置", done:"环的入口"},
    run({n, e}, snap) {
      const L = Array.from({length:n}, (_, i) => ({v:i, next:i + 1 < n ? i + 1 : e < 0 ? null : e})); let s = 0, f = 0, k = 0;
      const show = (say, ln, p, d) => snap(say, ln, [list(L, {tone:i => i === d ? "done" : Object.values(p).includes(i) ? "cur" : "", ptr:p})], {步数:k});
      show("两个指针都从头出发。", 1, {慢:s, 快:f});
      for (;;) {
        if (f === null || L[f].next === null) { show("快指针走到了尽头，没有环。", 2, {慢:s}); return -1; }
        s = L[s].next; f = L[L[f].next].next; k++; show(`慢指针走一步到 ${s}，快指针走两步到 ${f ?? "空"}。`, 3, {慢:s, 快:f});
        if (s === f) break;
      }
      show("在环里相遇。此时慢指针走了 k 步，快指针多走的 k 步正好是环长的整数倍。", 4, {慢:s, 快:f});
      let p = 0; show("一个指针回到头，两个都改成每次一步。", 5, {p, 慢:s});
      while (p !== s) { p = L[p].next; s = L[s].next; show("各走一步。", 6, {p, 慢:s}); }
      show(`再次相遇的地方就是入口 ${p}。`, 7, {p}, p); return p;
    }});
  demo("bracket", {name:"括号匹配", group:"C", inputs:[word("s", "括号串", "{[()]()}", 14, /^[()\[\]{}]+$/, "只用 ( ) [ ] { }")],
    code:["for c in s:", "    if c 是左括号: 入栈", "    elif 栈空 或 栈顶不配: 返回 False", "    else: 出栈", "返回 栈空"], legend:{cur:"当前字符", done:"已配对", bad:"配不上"},
    run({s}, snap) {
      const st = [], pair = {")":"(", "]":"[", "}":"{"}, ok = new Set();
      const show = (say, ln, i, b) => snap(say, ln, [arr([...s], {tone:k => k === i ? (b ? "bad" : "cur") : ok.has(k) ? "done" : "", ptr:{i}}), chips("栈底 →", st.map(k => s[k]), {tone:k => k === st.length - 1 ? "cmp" : ""})]);
      for (let i = 0; i < s.length; i++) {
        if (!pair[s[i]]) { st.push(i); show(`“${s[i]}” 是左括号，入栈。`, 2, i); continue; }
        if (!st.length || s[st.at(-1)] !== pair[s[i]]) { show(st.length ? `栈顶是 “${s[st.at(-1)]}”，和 “${s[i]}” 不配。` : `栈是空的，“${s[i]}” 没有东西可配。`, 3, i, 1); return false; }
        ok.add(i); ok.add(st.pop()); show(`“${s[i]}” 与栈顶配成一对，出栈。`, 4, i);
      }
      show(st.length ? "读完了栈里还有剩，说明左括号多了。" : "读完了栈也空了，全部配对。", 5, null); return !st.length;
    }});
  demo("calc", {name:"双栈表达式求值", group:"C", inputs:[word("s", "算式", "2*(3+4)-6/2", 18, /^[\d+\-*\/()]+$/, "只用数字、+ - * / 和括号")],
    code:["读到数字: 压入数字栈", "读到 (: 压入符号栈", "读到 ): 一直算到遇见 (", "读到运算符: 栈顶优先级不低就先算", "           再把它压入符号栈", "读完: 算到符号栈为空"], legend:{cur:"当前记号", cmp:"栈顶", done:"刚算出的结果"},
    run({s}, snap) {
      const T = s.match(/\d+|\D/g), N = [], O = [], rank = {"+":1, "-":1, "*":2, "/":2, "(":0};
      for (let i = 0, want = true, dep = 0; i <= T.length; i++) { const c = T[i]; if (i === T.length) { !want && !dep || fail("算式不完整"); break; } const d = /\d/.test(c); if (want) { if (c === "(") dep++; else if (d) want = false; else fail("算式不完整，这里不支持负数写法"); } else { if (c === ")") { if (--dep < 0) fail("括号不配对"); } else if (d || c === "(") fail("缺少运算符"); else want = true; } }
      const show = (say, ln, i, hot) => snap(say, ln, [arr(T, {idx:false, tone:k => k === i ? "cur" : k < i ? "dim" : ""}), chips("数字栈", N, {tone:k => k === N.length - 1 ? (hot ? "done" : "cmp") : ""}), chips("符号栈", O, {tone:k => k === O.length - 1 ? "cmp" : ""})]);
      const go = (ln, i) => { const b = N.pop(), a = N.pop(), o = O.pop(); if (o === "/" && !b) fail("除数为 0"); const r = o === "+" ? a + b : o === "-" ? a - b : o === "*" ? a * b : Math.trunc(a / b); N.push(r); show(`弹出 ${a} ${o} ${b}，得到 ${r}。${o === "/" ? "整数除法向零取整。" : ""}`, ln, i, 1); };
      T.forEach((c, i) => {
        if (/\d/.test(c)) { N.push(+c); show(`数字 ${c} 入栈。`, 1, i); }
        else if (c === "(") { O.push(c); show("左括号入栈，像一道隔板。", 2, i); }
        else if (c === ")") { show("右括号：把隔板以上的都算完。", 3, i); while (O.at(-1) !== "(") go(3, i); O.pop(); show("隔板弹出。", 3, i); }
        else { while (O.length && rank[O.at(-1)] >= rank[c]) go(4, i); O.push(c); show(`“${c}” 入栈，等右边的数。`, 5, i); }
      });
      while (O.length) go(6, T.length); return N[0];
    }});
  demo("monostack", {name:"每日温度：下一个更大元素", group:"C", inputs:[nums("a", "温度", "73 74 75 71 69 72 76 73", 11)],
    code:["for i, x in enumerate(a):", "    while 栈非空 and a[栈顶] < x:", "        j = 出栈；ans[j] = i - j", "    i 入栈"], legend:{cur:"今天", cmp:"栈里等待的日子", done:"已有答案"},
    run({a}, snap) {
      const st = [], ans = a.map(() => 0), ok = new Set();
      const show = (say, ln, i) => snap(say, ln, [bars(a, {H:96, tone:k => k === i ? "cur" : st.includes(k) ? "cmp" : ok.has(k) ? "done" : ""}), chips("栈底 →", st.map(k => `${k}:${a[k]}`)), arr(ans, {label:"还要等几天", tone:k => ok.has(k) ? "done" : "dim"})]);
      a.forEach((x, i) => {
        show(`第 ${i} 天 ${x} 度。栈里从底到顶温度不增，都还没等到更暖的一天。`, 1, i);
        while (st.length && a[st.at(-1)] < x) { const j = st.pop(); ans[j] = i - j; ok.add(j); show(`${x} > ${a[j]}，第 ${j} 天等到了，隔 ${i - j} 天。`, [2, 3], i); }
        st.push(i); show(`第 ${i} 天入栈，开始等。`, 4, i);
      });
      show("留在栈里的日子后面没有更暖的，答案是 0。", 4, null); return ans;
    }});
  demo("histogram", {name:"柱状图中最大的矩形", group:"C", inputs:[nums("a", "柱高", "2 1 5 6 2 3", 9, 0, 30)],
    code:["for i in 0 … n:          # 第 n 根高为 0", "    while 栈非空 and a[栈顶] >= a[i]:", "        h = a[出栈]", "        l = 栈顶 + 1（栈空则为 0）", "        best = max(best, h * (i - l))", "    i 入栈"], legend:{cur:"当前柱子", cmp:"栈里的柱子", bad:"正在计算的矩形"},
    run({a}, snap) {
      const b = [...a, 0], st = []; let best = 0;
      const show = (say, ln, i, box) => snap(say, ln, [bars(b, {tone:k => k === i ? "cur" : st.includes(k) ? "cmp" : "", box}), chips("栈底 →", st.map(k => `${k}:${b[k]}`))], {best});
      b.forEach((x, i) => {
        show(i === a.length ? "末尾补一根高 0 的柱子，把栈里剩下的都结算掉。" : `来到第 ${i} 根，高 ${x}。`, 1, i);
        while (st.length && b[st.at(-1)] >= x) { const h = b[st.pop()], l = st.length ? st.at(-1) + 1 : 0, s = h * (i - l); best = Math.max(best, s); show(`以高 ${h} 为顶，左到 ${l}，右到 ${i - 1}，面积 ${h} × ${i - l} = ${s}。`, [3, 4, 5], i, [l, i - 1, h]); }
        st.push(i); show(`第 ${i} 根入栈，栈里高度递增。`, 6, i);
      });
      return best;
    }});
  demo("monoqueue", {name:"滑动窗口最大值", group:"C", inputs:[nums("a", "数组", "1 3 -1 -3 5 3 6 7", 11, -20, 99), num("k", "窗口长", 3, 1, 8)], check:({a, k}, bad) => k <= a.length || bad("窗口不能比数组长"),
    code:["for i, x in enumerate(a):", "    while 队非空 and a[队尾] <= x: 队尾出", "    i 从队尾入", "    if 队首 <= i - k: 队首出", "    if i >= k - 1: 记下 a[队首]"], legend:{blue:"窗口", cur:"新进来的数", done:"队首，就是最大值", bad:"被淘汰"},
    run({a, k}, snap) {
      const q = [], out = [];
      const show = (say, ln, i, bad) => snap(say, ln, [arr(a, {tone:j => j === bad ? "bad" : j === i ? "cur" : j > i - k && j < i ? "blue" : ""}), chips("队首 →", q.map(j => `${j}:${a[j]}`), {tone:j => j ? "" : "done"}), chips("最大值", out)]);
      a.forEach((x, i) => {
        while (q.length && a[q.at(-1)] <= x) { const j = q.pop(); show(`${a[j]} 不比 ${x} 大，又比它先离开窗口，以后不可能当最大值，从队尾去掉。`, 2, i, j); }
        q.push(i); show(`${x} 从队尾进队，队里的值递减。`, 3, i);
        if (q[0] <= i - k) { const j = q.shift(); show(`队首下标 ${j} 已经滑出窗口，去掉。`, 4, i, j); }
        if (i >= k - 1) { out.push(a[q[0]]); show(`窗口 [${i - k + 1}, ${i}] 的最大值是队首 ${a[q[0]]}。`, 5, i); }
      });
      return out;
    }});
  demo("minstack", {name:"最小栈", group:"C", inputs:[list2("ops", "操作（数字入栈，pop 出栈）", "5 3 7 3 pop pop 2 pop", 12, /^(pop|-?\d{1,2})$/, "只写整数或 pop")],
    code:["push(x):", "    data.push(x)", "    mins.push(min(x, mins 的栈顶))", "pop():  data 和 mins 一起弹出", "getMin(): mins 的栈顶"], legend:{cur:"刚入栈", done:"当前最小值"},
    run({ops}, snap) {
      const a = [], m = [], out = [];
      const show = (say, ln, hot) => snap(say, ln, [chips("data", a, {tone:i => hot && i === a.length - 1 ? "cur" : ""}), chips("mins", m, {tone:i => i === m.length - 1 ? "done" : ""})], {最小值:m.length ? m.at(-1) : "栈空"});
      for (const o of ops) {
        if (o === "pop") { if (!a.length) { show("栈已经空了，这次 pop 不做事。", 4); continue; } const x = a.pop(); m.pop(); show(`弹出 ${x}，mins 也弹一格，最小值自动退回到上一状态。`, 4); }
        else { a.push(+o); m.push(m.length ? Math.min(+o, m.at(-1)) : +o); show(`压入 ${o}，同时在 mins 压入当前最小值 ${m.at(-1)}。`, [2, 3], 1); }
        out.push(m.length ? m.at(-1) : null);
      }
      return out;
    }});
})(Algo);

/* D 排序，E 堆 */
(({demo, kit:{arr, bars, chips, grid, tree, heapTree, note, fail, nums, num, sel, list2, raw, t, rect, tone}}) => {
  const A = (v, max = 12) => nums("a", "数组", v, max, 0);
  demo("bubble", {name:"冒泡排序", group:"D", inputs:[A("6 3 8 2 7 4", 9)],
    code:["for end = n-1 … 1:", "    swapped = False", "    for i = 0 … end-1:", "        if a[i] > a[i+1]: 交换", "    if not swapped: 结束"], legend:{cmp:"正在比较", cur:"刚交换", done:"已经归位"},
    run({a}, snap) {
      a = [...a]; const n = a.length; let c = 0, s = 0, end = n - 1;
      const show = (say, ln, f = {}) => snap(say, ln, [bars(a, {tone:i => f[i] || (i > end ? "done" : "")})], {比较:c, 交换:s});
      for (; end > 0; end--) {
        let sw = false;
        for (let i = 0; i < end; i++) { c++; show(`比较 ${a[i]} 和 ${a[i + 1]}。`, 3, {[i]:"cmp", [i + 1]:"cmp"}); if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; s++; sw = true; show("前面的大，交换。", 4, {[i]:"cur", [i + 1]:"cur"}); } }
        if (!sw) { end = -1; show("这一轮没有交换，说明已经有序，提前结束。", 5); return a; }
      }
      end = -1; show("全部归位。", 1); return a;
    }});
  demo("insertion", {name:"插入排序", group:"D", inputs:[A("6 3 8 2 7 4", 10)],
    code:["for i = 1 … n-1:", "    x = a[i]；j = i", "    while j > 0 and a[j-1] > x:", "        a[j] = a[j-1]；j -= 1", "    a[j] = x"], legend:{cur:"要插入的数", cmp:"右移", done:"已经有序的前缀"},
    run({a}, snap) {
      a = [...a]; let mv = 0;
      const show = (say, ln, i, f = {}) => snap(say, ln, [bars(a, {tone:k => f[k] || (k < i ? "done" : "")})], {移动:mv});
      for (let i = 1; i < a.length; i++) { const x = a[i]; let j = i; show(`取出 ${x}，要插进左边有序的部分。`, 2, i, {[i]:"cur"});
        while (j > 0 && a[j - 1] > x) { a[j] = a[j - 1]; a[j - 1] = x; j--; mv++; show(`${a[j + 1]} 比 ${x} 大，右移一格。`, 4, i + 1, {[j]:"cur", [j + 1]:"cmp"}); }
        show(`${x} 落在下标 ${j}。`, 5, i + 1, {[j]:"cur"}); }
      show("整个数组有序。", 1, a.length); return a;
    }});
  demo("selection", {name:"选择排序", group:"D", inputs:[A("6 3 8 2 7 4", 9)],
    code:["for i = 0 … n-2:", "    m = i", "    for j = i+1 … n-1:", "        if a[j] < a[m]: m = j", "    交换 a[i], a[m]"], legend:{cmp:"正在看", cur:"目前最小", done:"已经归位"},
    run({a}, snap) {
      a = [...a]; let c = 0;
      const show = (say, ln, i, f = {}) => snap(say, ln, [bars(a, {tone:k => f[k] || (k < i ? "done" : "")})], {比较:c});
      for (let i = 0; i < a.length - 1; i++) { let m = i; for (let j = i + 1; j < a.length; j++) { c++; const s = a[j] < a[m]; if (s) m = j; show(s ? `${a[j]} 更小，记下它。` : `${a[j]} 不比 ${a[m]} 小。`, s ? 4 : 3, i, {[j]:"cmp", [m]:"cur"}); }
        [a[i], a[m]] = [a[m], a[i]]; show(`把最小的 ${a[i]} 换到下标 ${i}。`, 5, i + 1, {[i]:"cur"}); }
      show("剩下最后一个自然最大。", 1, a.length); return a;
    }});
  demo("shell", {name:"希尔排序", group:"D", inputs:[A("9 8 3 7 5 6 4 1", 12)],
    code:["for gap = n/2, n/4, …, 1:", "    for i = gap … n-1:", "        x = a[i]；j = i", "        while j >= gap and a[j-gap] > x:", "            a[j] = a[j-gap]；j -= gap", "        a[j] = x"], legend:{blue:"同一组", cur:"要插入的数", cmp:"右移"},
    run({a}, snap) {
      a = [...a]; let mv = 0; const n = a.length;
      for (let g = n >> 1; g; g >>= 1) for (let i = g; i < n; i++) {
        const x = a[i]; let j = i; const show = (say, ln, f) => snap(say, ln, [bars(a, {tone:k => f[k] || (k % g === i % g && k <= i ? "blue" : "")})], {gap:g, 移动:mv});
        show(`间隔 ${g}。${x} 只和同组的数比。`, [1, 3], {[i]:"cur"});
        while (j >= g && a[j - g] > x) { a[j] = a[j - g]; a[j - g] = x; j -= g; mv++; show(`${a[j + g]} 更大，一次移动 ${g} 格。`, 5, {[j]:"cur", [j + g]:"cmp"}); }
      }
      snap("间隔为 1 时就是插入排序，这时数组已经基本有序。", 1, [bars(a, {tone:() => "done"})], {gap:0, 移动:mv}); return a;
    }});
  demo("mergesort", {name:"归并排序与逆序对", group:"D", inputs:[A("5 2 8 4 7 1 3 6", 10)],
    code:["sort(l, r):                # 左闭右开", "    if r - l < 2: 返回", "    m = (l + r) // 2；sort(l, m)；sort(m, r)", "    合并：两段队首取较小的", "        取右段时，逆序对 += 左段剩余个数", "    写回 a[l:r]"], legend:{blue:"左段", cmp:"右段", cur:"刚取走", done:"合并结果"},
    run({a}, snap) {
      a = [...a]; let inv = 0;
      const show = (say, ln, f, b, l, m, r) => snap(say, ln, [bars(a, {H:100, tone:f}), chips("临时区", b)], {l, m, r, 逆序对:inv});
      const go = (l, r) => {
        if (r - l < 2) return;
        const m = l + r >> 1; show(`把 [${l}, ${r}) 从 ${m} 处分成两半。`, 3, k => k >= l && k < m ? "blue" : k >= m && k < r ? "cmp" : "", [], l, m, r);
        go(l, m); go(m, r); const b = []; let i = l, j = m;
        while (i < m || j < r) {
          const left = j >= r || i < m && a[i] <= a[j], k = left ? i++ : j++; b.push(a[k]); if (!left) inv += m - i;
          show(left ? `左段的 ${a[k]} 较小${j < r ? "或相等" : ""}，先取。相等时取左边，所以稳定。` : `右段的 ${a[k]} 较小，它和左段剩下的 ${m - i} 个数都构成逆序对。`, left ? 4 : 5, q => q === k ? "cur" : q >= i && q < m ? "blue" : q >= j && q < r ? "cmp" : q >= l && q < r ? "dim" : "", b, l, m, r);
        }
        b.forEach((v, q) => a[l + q] = v); show(`写回，[${l}, ${r}) 有序。`, 6, q => q >= l && q < r ? "done" : "", b, l, m, r);
      };
      go(0, a.length); return [a, inv];
    }});
  demo("quicksort", {name:"快速排序", group:"D", inputs:[A("5 2 8 4 7 1 3 6", 11), sel("p", "基准", [["last", "取最后一个"], ["mid", "取中间那个"]])],
    code:["sort(l, r):", "    选基准，换到 a[r]；i = l", "    for j = l … r-1:", "        if a[j] < 基准: 交换 a[i], a[j]；i += 1", "    交换 a[i], a[r]      # 基准归位", "    sort(l, i-1)；sort(i+1, r)"], legend:{plum:"基准", cur:"正在看", blue:"小于基准", cmp:"不小于基准", done:"已经归位"},
    run({a, p}, snap) {
      a = [...a]; const ok = new Set(); let c = 0, deep = 0;
      const go = (l, r, d) => {
        deep = Math.max(deep, d); if (l > r) return; if (l === r) { ok.add(l); return; }
        const show = (say, ln, i, j) => snap(say, ln, [bars(a, {tone:k => ok.has(k) ? "done" : k < l || k > r ? "dim" : k === r ? "plum" : k === j ? "cur" : k < i ? "blue" : k < j ? "cmp" : "", ptr:{i, j}})], {比较:c, 递归深度:d});
        if (p === "mid") { const m = l + r >> 1; [a[m], a[r]] = [a[r], a[m]]; }
        let i = l; show(`处理 [${l}, ${r}]，基准是 ${a[r]}。`, 2, i, null);
        for (let j = l; j < r; j++) { c++; const s = a[j] < a[r]; if (s) { [a[i], a[j]] = [a[j], a[i]]; i++; } show(s ? `小于基准，换到左边的区域，i 前进到 ${i}。` : `${a[j]} 不小于基准，留在原处。`, s ? 4 : 3, i, j); }
        [a[i], a[r]] = [a[r], a[i]]; ok.add(i);
        snap(`基准 ${a[i]} 换到下标 ${i}，它的最终位置确定了。`, 5, [bars(a, {tone:k => ok.has(k) ? "done" : k < l || k > r ? "dim" : k < i ? "blue" : "cmp", ptr:{i}})], {比较:c, 递归深度:d});
        go(l, i - 1, d + 1); go(i + 1, r, d + 1);
      };
      go(0, a.length - 1, 1); snap("全部归位。", 6, [bars(a, {tone:() => "done"})], {比较:c, 最大深度:deep}); return a;
    }});
  demo("threeway", {name:"三路划分（荷兰国旗）", group:"D", inputs:[A("2 0 2 1 1 0 2 1 0", 12), num("v", "基准", 1, 0, 99)],
    code:["lt, i, gt = 0, 0, n-1", "while i <= gt:", "    if a[i] < v: 交换 a[lt],a[i]; lt,i 各加 1", "    elif a[i] > v: 交换 a[i],a[gt]; gt 减 1", "    else: i += 1"], legend:{blue:"小于基准", plum:"等于基准", cmp:"大于基准", cur:"正在看"},
    run({a, v}, snap) {
      a = [...a]; let lt = 0, i = 0, gt = a.length - 1;
      const show = (say, ln) => snap(say, ln, [arr(a, {tone:k => k < lt ? "blue" : k > gt ? "cmp" : k < i ? "plum" : k === i ? "cur" : "", ptr:{lt, i, gt}})]);
      show("三个指针把数组分成四段：小于、等于、未处理、大于。", 1);
      while (i <= gt) { const x = a[i];
        if (x < v) { [a[lt], a[i]] = [a[i], a[lt]]; lt++; i++; show(`${x} < ${v}，换到左段。换来的数已经看过，i 可以前进。`, 3); }
        else if (x > v) { [a[i], a[gt]] = [a[gt], a[i]]; gt--; show(`${x} > ${v}，换到右段。换来的数还没看过，i 不动。`, 4); }
        else { i++; show(`${x} 等于基准，留在中间。`, 5); } }
      show("i 越过 gt，没有未处理的数了。", 2); return a;
    }});
  demo("quickselect", {name:"快速选择第 K 大", group:"D", inputs:[A("3 2 1 5 6 4 9 7", 11), num("k", "K", 3, 1, 11)], check:({a, k}, bad) => k <= a.length || bad("K 不能超过元素个数"),
    code:["目标下标 t = n - k；l, r = 0, n-1", "while True:", "    i = 划分(l, r)", "    if i == t: 返回 a[i]", "    if i < t: l = i + 1", "    else: r = i - 1"], legend:{plum:"基准", dim:"不用再看", done:"答案"},
    run({a, k}, snap) {
      a = [...a]; const n = a.length, g = n - k; let l = 0, r = n - 1, c = 0;
      snap(`第 ${k} 大，就是升序后下标 ${g} 的数。`, 1, [bars(a, {ptr:{t:g}})], {比较:0});
      for (;;) {
        const m = l + r >> 1; [a[m], a[r]] = [a[r], a[m]]; snap(`在 [${l}, ${r}] 里取基准 ${a[r]}，放到末尾。`, 3, [bars(a, {tone:q => q < l || q > r ? "dim" : q === r ? "plum" : "", ptr:{t:g}})], {比较:c});
        let i = l; for (let j = l; j < r; j++) { c++; if (a[j] < a[r]) { [a[i], a[j]] = [a[j], a[i]]; i++; } } [a[i], a[r]] = [a[r], a[i]];
        snap(`划分完成，${a[i]} 落在下标 ${i}，左边都比它小，右边都不比它小。`, 3, [bars(a, {tone:q => q < l || q > r ? "dim" : q === i ? "plum" : q < i ? "blue" : "cmp", ptr:{t:g, i}})], {比较:c});
        if (i === g) { snap(`正好是目标位置，第 ${k} 大是 ${a[i]}。`, 4, [bars(a, {tone:q => q === i ? "done" : "dim", ptr:{t:g}})], {比较:c}); return a[i]; }
        if (i < g) l = i + 1; else r = i - 1;
        snap(`目标在${i < g ? "右" : "左"}边，另一边整段丢掉。`, i < g ? 5 : 6, [bars(a, {tone:q => q < l || q > r ? "dim" : "", ptr:{t:g}})], {比较:c});
      }
    }});
  demo("counting", {name:"计数排序", group:"D", inputs:[nums("a", "数组", "4 2 2 8 3 3 1", 11, 0, 9)],
    code:["for x in a: cnt[x] += 1", "for v = 1 … m: cnt[v] += cnt[v-1]", "for x in reversed(a):", "    cnt[x] -= 1", "    out[cnt[x]] = x"], legend:{cur:"当前元素", cmp:"改动的格子", done:"已放好"},
    run({a}, snap) {
      const c = Array(Math.max(...a) + 1).fill(0), out = a.map(() => "");
      const show = (say, ln, i, v, p) => snap(say, ln, [arr(a, {label:"输入", tone:k => k === i ? "cur" : ""}), arr(c, {label:"计数数组，下标就是数值", tone:k => k === v ? "cmp" : ""}), arr(out, {label:"输出", tone:k => k === p ? "cur" : out[k] === "" ? "dim" : "done"})]);
      a.forEach((x, i) => { c[x]++; show(`${x} 出现一次，cnt[${x}] = ${c[x]}。`, 1, i, x); });
      for (let v = 1; v < c.length; v++) { c[v] += c[v - 1]; show(`累加后 cnt[${v}] = ${c[v]}，表示不超过 ${v} 的数有 ${c[v]} 个。`, 2, null, v); }
      for (let i = a.length - 1; i >= 0; i--) { const x = a[i]; out[--c[x]] = x; show(`从后往前放 ${x}，位置是 ${c[x]}。倒着放可以保持稳定。`, [4, 5], i, x, c[x]); }
      return out;
    }});
  demo("radix", {name:"基数排序", group:"D", inputs:[nums("a", "数组", "170 45 75 90 802 24 2 66", 10, 0, 999)],
    code:["for d = 个位, 十位, 百位:", "    按第 d 位把数依次放进 10 个桶", "    从 0 号桶起按顺序收回"], legend:{cur:"刚放入", done:"收回后的顺序"},
    run({a}, snap) {
      a = [...a]; const name = ["个", "十", "百"], m = String(Math.max(...a)).length;
      for (let d = 0; d < m; d++) { const b = Array.from({length:10}, () => []);
        const box = hot => grid(Array.from({length:Math.max(1, ...b.map(x => x.length))}, (_, r) => b.map(x => x[r] ?? null)), {label:`按${name[d]}位分桶`, col:b.map((_, i) => i), cw:58, tone:(r, q) => b[q][r] === undefined ? "dim" : hot && hot[0] === q && hot[1] === r ? "cur" : ""});
        a.forEach((x, i) => { const q = Math.floor(x / 10 ** d) % 10; b[q].push(x); snap(`${x} 的${name[d]}位是 ${q}，放进 ${q} 号桶。`, 2, [arr(a, {tone:k => k === i ? "cur" : k < i ? "dim" : ""}), box([q, b[q].length - 1])]); });
        a = b.flat(); snap(`依次收回。现在按后 ${d + 1} 位有序，同一桶里保持了上一轮的先后。`, 3, [arr(a, {tone:() => "done"}), box()]); }
      return a;
    }});
  const sorts = {
    插入:function*(a) { for (let i = 1; i < a.length; i++) for (let j = i; j && a[j - 1] > a[j]; j--) { [a[j - 1], a[j]] = [a[j], a[j - 1]]; yield j - 1; } },
    选择:function*(a) { for (let i = 0; i < a.length - 1; i++) { let m = i; for (let j = i + 1; j < a.length; j++) { if (a[j] < a[m]) m = j; yield j; } [a[i], a[m]] = [a[m], a[i]]; } },
    归并:function*(a, l = 0, r = a.length) { if (r - l < 2) return; const m = l + r >> 1; yield* sorts.归并(a, l, m); yield* sorts.归并(a, m, r); const L = a.slice(l, m), R = a.slice(m, r); let i = 0, j = 0; for (let k = l; k < r; k++) { a[k] = j >= R.length || i < L.length && L[i] <= R[j] ? L[i++] : R[j++]; yield k; } },
    快排:function*(a, l = 0, r = a.length - 1) { if (l >= r) return; const m = l + r >> 1; [a[m], a[r]] = [a[r], a[m]]; let i = l; for (let j = l; j < r; j++) { if (a[j] < a[r]) { [a[i], a[j]] = [a[j], a[i]]; i++; } yield j; } [a[i], a[r]] = [a[r], a[i]]; yield i; yield* sorts.快排(a, l, i - 1); yield* sorts.快排(a, i + 1, r); },
    堆排:function*(a) { const n = a.length, down = function*(i, n) { for (;;) { let c = 2 * i + 1; if (c >= n) return; if (c + 1 < n && a[c + 1] > a[c]) c++; yield c; if (a[i] >= a[c]) return; [a[i], a[c]] = [a[c], a[i]]; i = c; } }; for (let i = (n >> 1) - 1; i >= 0; i--) yield* down(i, n); for (let e = n - 1; e; e--) { [a[0], a[e]] = [a[e], a[0]]; yield e; yield* down(0, e); } }
  };
  demo("race", {name:"五种排序同时跑", group:"D", inputs:[sel("d", "数据", [["random", "随机"], ["near", "基本有序"], ["rev", "完全倒序"], ["dup", "大量重复"]])],
    code:["每一帧，每种算法各做一步", "一步 = 一次比较后移动，或一次写入", "先整理完的先停下"], legend:{cur:"正在处理", done:"已经完成"},
    run({d}, snap) {
      const n = 20, base = Array.from({length:n}, (_, i) => d === "rev" ? n - i : d === "dup" ? 4 + (i * 7 % 4) * 5 : d === "near" ? i + 1 : (i * 13 + 5) % n + 1);
      if (d === "near") { [base[3], base[5]] = [base[5], base[3]]; [base[12], base[13]] = [base[13], base[12]]; }
      const R = Object.entries(sorts).map(([name, f]) => { const a = [...base]; return {name, a, g:f(a), n:0, at:null, end:false}; }), jump = 3;
      const draw = () => R.map(r => { let s = t(0, 36, r.name, {size:16, at:"start", bold:1}); r.a.forEach((v, i) => { const h = v / n * 40, q = tone(r.end ? "done" : i === r.at ? "cur" : "plain"); s += `<rect x="${60 + i * 22}" y="${46 - h}" width="19" height="${h}" fill="${q[0]}" stroke="${q[1]}"/>`; }); return raw(620, 50, s + t(600, 36, r.end ? `${r.n} 步` : r.n, {size:15, at:"end", bold:r.end})); });
      snap("五份同样的数据，准备开始。", 1, draw());
      while (R.some(r => !r.end)) { for (const r of R) for (let k = 0; k < jump && !r.end; k++) { const x = r.g.next(); if (x.done) { r.end = true; r.at = null; } else { r.n++; r.at = x.value; } } const live = R.filter(r => !r.end).map(r => r.name); snap(live.length ? `还在跑：${live.join("、")}。` : "全部完成。比较各自的步数。", live.length ? 2 : 3, draw()); }
      return R.map(r => r.a);
    }});

  /* ---------- E 堆 ---------- */
  const kind = sel("m", "类型", [["min", "小根堆"], ["max", "大根堆"]]);
  const above = m => m === "min" ? (x, y) => x < y : (x, y) => x > y;
  demo("heap", {name:"堆的插入与弹出", group:"E", inputs:[nums("a", "依次插入", "5 3 8 1 9 2 7", 12), kind, num("k", "再弹出几次", 2, 0, 12)], check:({a, k}, bad) => k <= a.length || bad("弹出次数不能超过元素个数"),
    code:["push(x): 放到末尾，然后上浮", "    while 比父结点更优先: 和父结点交换", "pop(): 取走堆顶，把末尾搬到堆顶", "    while 有孩子更优先:", "        和更优先的那个孩子交换"], legend:{cur:"正在移动", cmp:"与它比较"},
    run({a, m, k}, snap) {
      const h = [], out = [], up = above(m), word = m === "min" ? "小" : "大";
      const show = (say, ln, f = {}, e) => snap(say, ln, [heapTree(h, {tone:i => f[i], edge:e, empty:"空堆"}), arr(h.length ? h : [""], {label:"同一个堆在数组里的样子", tone:i => f[i], cw:44}), ...(k ? [chips("弹出", out)] : [])]);
      for (const x of a) {
        h.push(x); let i = h.length - 1; show(`插入 ${x}，先放在末尾，下标 ${i}。`, 1, {[i]:"cur"});
        while (i) { const p = i - 1 >> 1; if (!up(h[i], h[p])) { show(`父结点 ${h[p]} 已经不比 ${x} ${word === "小" ? "大" : "小"}，停下。`, 2, {[i]:"cur", [p]:"cmp"}); break; } [h[i], h[p]] = [h[p], h[i]]; show(`${x} 比父结点 ${h[i]} ${word}，交换。`, 2, {[p]:"cur", [i]:"cmp"}, [p, i]); i = p; }
      }
      for (let q = 0; q < k; q++) {
        out.push(h[0]); const x = h.pop(); if (!h.length) { show(`弹出 ${x}，堆空了。`, 3); break; }
        h[0] = x; let i = 0; show(`弹出堆顶 ${out.at(-1)}，把末尾的 ${x} 搬到堆顶。`, 3, {0:"cur"});
        for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && up(h[c + 1], h[c])) c++; if (!up(h[c], h[i])) { show(`两个孩子都不比 ${x} ${word}，停下。`, 4, {[i]:"cur", [c]:"cmp"}); break; } [h[i], h[c]] = [h[c], h[i]]; show(`和更${word}的孩子 ${h[i]} 交换。`, 5, {[c]:"cur", [i]:"cmp"}, [i, c]); i = c; }
      }
      return [h, out];
    }});
  demo("heapify", {name:"自底向上建堆", group:"E", inputs:[nums("a", "数组", "9 4 7 1 8 2 6 3 5", 14), kind],
    code:["for i = n//2 - 1 … 0:      # 最后一个有孩子的结点", "    把 a[i] 下沉到合适的位置"], legend:{cur:"正在下沉", cmp:"与它交换", done:"子树已经是堆"},
    run({a, m}, snap) {
      a = [...a]; const n = a.length, up = above(m); let sw = 0, from = n >> 1;
      const show = (say, ln, f = {}, e) => snap(say, ln, [heapTree(a, {tone:i => f[i] || (i >= from ? "done" : ""), edge:e}), arr(a, {tone:i => f[i] || (i >= from ? "done" : ""), cw:42})], {交换:sw});
      show("叶子没有孩子，各自已经是堆。从最后一个有孩子的结点开始。", 1);
      for (let i = (n >> 1) - 1; i >= 0; i--) { let p = i; show(`处理下标 ${i}，值 ${a[i]}。`, 1, {[i]:"cur"});
        for (;;) { let c = 2 * p + 1; if (c >= n) break; if (c + 1 < n && up(a[c + 1], a[c])) c++; if (!up(a[c], a[p])) break; [a[p], a[c]] = [a[c], a[p]]; sw++; show(`与孩子 ${a[p]} 交换。`, 2, {[c]:"cur", [p]:"cmp"}, [p, c]); p = c; } from = i; }
      show(`建堆完成，一共交换 ${sw} 次。`, 1); return a;
    }});
  demo("heapsort", {name:"堆排序", group:"E", inputs:[nums("a", "数组", "4 8 1 7 3 6 2", 11, 0)],
    code:["建大根堆", "for end = n-1 … 1:", "    交换 a[0] 和 a[end]     # 最大的归位", "    a[0] 在 [0, end) 里下沉"], legend:{cur:"正在下沉", done:"已经归位", cmp:"与它交换"},
    run({a}, snap) {
      a = [...a]; const n = a.length; let end = n;
      const show = (say, ln, f = {}) => snap(say, ln, [heapTree(a.slice(0, end), {tone:i => f[i], empty:"堆已取空"}), arr(a, {tone:i => i >= end ? "done" : f[i], cw:46})]);
      const down = (i, say) => { for (;;) { let c = 2 * i + 1; if (c >= end) return; if (c + 1 < end && a[c + 1] > a[c]) c++; if (a[i] >= a[c]) return; [a[i], a[c]] = [a[c], a[i]]; i === undefined || say && show(`${a[c]} 下沉，与较大的孩子 ${a[i]} 交换。`, 4, {[c]:"cur", [i]:"cmp"}); i = c; } };
      for (let i = (n >> 1) - 1; i >= 0; i--) down(i); show("先把数组建成大根堆，堆顶最大。", 1, {0:"cur"});
      while (end > 1) { end--; [a[0], a[end]] = [a[end], a[0]]; show(`堆顶 ${a[end]} 与末尾交换，归位。堆缩小一格。`, 3, {0:"cur"}); down(0, 1); }
      end = 0; show("排序完成，只用了常数个额外变量。", 2); return a;
    }});
  demo("median", {name:"数据流的中位数", group:"E", inputs:[nums("a", "数据流", "5 2 9 4 7 1 8", 12, -50, 99, 1)],
    code:["小的一半放大根堆 low，大的一半放小根堆 high", "add(x): x 先进 low，再把 low 的最大值送给 high", "    if high 比 low 多: 把 high 的最小值还给 low", "中位数: low 多一个时取 low 顶，否则取两个堆顶平均"], legend:{cur:"刚加入", done:"决定中位数的堆顶"},
    run({a}, snap) {
      const lo = [], hi = [], out = [];
      a.forEach((x, i) => {
        lo.push(x); lo.sort((p, q) => q - p); hi.push(lo.shift()); hi.sort((p, q) => p - q); if (hi.length > lo.length) { lo.push(hi.shift()); lo.sort((p, q) => q - p); }
        const m = lo.length > hi.length ? lo[0] : (lo[0] + hi[0]) / 2; out.push(m);
        snap(`加入 ${x}。两边相差不超过一个。中位数是 ${lo.length > hi.length ? `low 的堆顶 ${m}` : `(${lo[0]} + ${hi[0]}) / 2 = ${m}`}。`, lo.length > hi.length ? [2, 3, 4] : [2, 4], [arr(a, {idx:false, tone:k => k === i ? "cur" : k < i ? "" : "dim"}), chips("low 大根堆", lo, {lw:108, tone:k => k ? "" : "done"}), chips("high 小根堆", hi, {lw:108, tone:k => !k && lo.length === hi.length ? "done" : ""}), note(`排好序看：${[...lo].reverse().concat("|", hi).join("  ")}`)], {中位数:m});
      });
      return out;
    }});
  demo("kmerge", {name:"K 路归并", group:"E", inputs:[list2("rows", "每路写成 1-4-7", "1-4-7 2-5-8-9 3-6", 5, /^\d{1,2}(-\d{1,2})*$/, "用连字符连接数字，路与路之间空格分开")], check:({rows}, bad) => rows.every(r => { const v = r.split("-").map(Number); return v.length < 8 && v.every((x, i) => !i || v[i - 1] <= x); }) || bad("每一路都要从小到大，最多 7 个数"),
    code:["每一路的第一个数进小根堆", "while 堆非空:", "    弹出最小的，写到输出", "    它所在的那一路补进下一个数"], legend:{cmp:"在堆里", cur:"刚弹出", dim:"已经输出"},
    run({rows}, snap) {
      const R = rows.map(r => r.split("-").map(Number)), at = R.map(() => 0), out = [], n = Math.max(...R.map(r => r.length));
      const heap = () => R.map((r, i) => at[i] < r.length ? [r[at[i]], i] : null).filter(Boolean).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
      const show = (say, ln, hot) => snap(say, ln, [grid(R.map(r => Array.from({length:n}, (_, j) => r[j] ?? null)), {row:R.map((_, i) => `第${i}路`), hx:60, cw:58, tone:(i, j) => hot && hot[0] === i && hot[1] === j ? "cur" : j >= R[i].length || j < at[i] ? "dim" : j === at[i] ? "cmp" : ""}), chips("堆", heap().map(x => x[0])), chips("输出", out)]);
      show(`${R.length} 路各出一个代表进堆，堆的大小始终不超过 ${R.length}。`, 1);
      for (let h; (h = heap()).length;) { const [v, i] = h[0]; out.push(v); at[i]++; show(`最小的是第 ${i} 路的 ${v}，输出。${at[i] < R[i].length ? `第 ${i} 路补进 ${R[i][at[i]]}。` : `第 ${i} 路已经取完。`}`, [3, 4], [i, at[i] - 1]); }
      return out;
    }});
})(Algo);

/* F 哈希、G 树 */
(({demo, kit:{arr, bars, chips, grid, tree, note, fail, nums, num, word, sel, list2, raw, t, rect, line, path, arrow, circle, tone, cell, INK, SOFT, LINE}}) => {
  const keys = (v, max = 12) => list2("a", "依次插入", v, max, /^\d{1,2}$/, "只写 0 到 99 的整数");
  const rows = (b, o = {}) => { const h = 36; let s = ""; b.forEach((r, i) => { s += cell(70, i * h + 2, 40, 30, i, o.head && o.head === i + 1 ? "cur" : "dim", 15); let x = 122; r.forEach((v, j) => { s += line(x - 12, i * h + 17, x, i * h + 17, LINE) + cell(x, i * h + 2, 46, 30, v, o.tone && o.tone(i, j), 17); x += 58; }); }); return raw(560, b.length * h + 4, s); };
  demo("hashchain", {name:"哈希表：拉链法与扩容", group:"F", inputs:[keys("15 8 23 1 30 9 16 42", 12), num("m", "初始桶数", 5, 3, 7)],
    code:["put(x):", "    i = x mod m", "    在第 i 个桶里找，没有就接在后面", "    if 元素数 / m > 0.75:", "        m 扩大到两倍多一，全部重新放"], legend:{cur:"刚放入", cmp:"同一个桶里要比较的"},
    run({a, m}, snap) {
      let b = Array.from({length:m}, () => []), n = 0, cmp = 0;
      const show = (say, ln, i, f) => snap(say, ln, [rows(b, {head:i === undefined ? 0 : i + 1, tone:f})], {元素:n, 桶数:m, 装载因子:(n / m).toFixed(2), 比较:cmp});
      show("每个桶是一条链。先算出该去哪个桶。", 1);
      for (const s of a) {
        const x = +s; let i = x % m; cmp += b[i].length; show(`${x} mod ${m} = ${i}，去 ${i} 号桶${b[i].length ? `，和里面 ${b[i].length} 个逐一比较` : "，桶是空的"}。`, 2, i, (p) => p === i ? "cmp" : "");
        if (b[i].includes(x)) { show(`${x} 已经在里面，不重复放。`, 3, i, (p, q) => p === i && b[i][q] === x ? "cur" : ""); continue; }
        b[i].push(x); n++; show(`${x} 接到链尾。`, 3, i, (p, q) => p === i && q === b[i].length - 1 ? "cur" : "");
        if (n / m > .75) { const old = b.flat(); m = 2 * m + 1; b = Array.from({length:m}, () => []); old.forEach(v => b[v % m].push(v)); show(`装载因子超过 0.75，桶数扩到 ${m}。取模的除数变了，所有元素都要重新算位置。`, [4, 5]); }
      }
      return [b.flat().sort((x, y) => x - y), m];
    }});
  demo("hashprobe", {name:"哈希表：线性探测与墓碑", group:"F", inputs:[list2("ops", "操作（数字插入，-数字删除，?数字查找）", "22 33 11 44 -33 ?44 12", 12, /^[-?]?\d{1,2}$/, "写成 22、-22 或 ?22")],
    code:["i = x mod 11", "while 第 i 格不是空:", "    是 x 就停下", "    i = (i + 1) mod 11", "删除: 放一块墓碑，不能直接清空"], legend:{cur:"停在这里", cmp:"探测过的格子", bad:"墓碑"},
    run({ops}, snap) {
      const m = 11, T = Array(m).fill(null), out = []; let n = 0;
      const show = (say, ln, seen, at) => snap(say, ln, [arr(T.map(v => v === "x" ? "✕" : v ?? ""), {cw:50, tone:i => i === at ? "cur" : seen.includes(i) ? "cmp" : T[i] === "x" ? "bad" : T[i] === null ? "dim" : ""})], {探测次数:seen.length + (at !== undefined && !seen.includes(at) ? 1 : 0)});
      for (const s of ops) {
        const x = +s.replace(/^[-?]/, ""), op = s[0] === "-" ? "删除" : s[0] === "?" ? "查找" : "插入"; let i = x % m, free = -1, steps = 0; const seen = [];
        show(`${op} ${x}。从 ${x} mod ${m} = ${i} 开始。`, 1, [], i);
        while (T[i] !== null && T[i] !== x && steps < m) { if (T[i] === "x" && free < 0) free = i; seen.push(i); show(T[i] === "x" ? "这是墓碑，说明后面可能还有，继续往后。" : `这里是 ${T[i]}，不是 ${x}，看下一格。`, 4, seen.slice()); i = (i + 1) % m; steps++; }
        const hit = T[i] === x;
        if (op === "插入") { if (hit) show(`${x} 已经在表里。`, 3, seen, i); else if (n === m - 1) show("只剩最后一个空格，必须留着让查找停下。真实的表早就扩容了。", 2, seen); else { const p = free >= 0 ? free : i; T[p] = x; n++; show(`${free >= 0 ? "用掉前面那块墓碑" : "遇到空格"}，放在第 ${p} 格。`, 2, seen, p); } }
        else if (op === "查找") { out.push(hit); show(hit ? `在第 ${i} 格找到。` : "遇到空格，说明不存在。", hit ? 3 : 2, seen, i); }
        else if (hit) { T[i] = "x"; n--; show("立一块墓碑。直接清空会让后面的元素断了线索，再也找不到。", 5, seen, i); } else show("没有这个数，不用删。", 2, seen, i);
      }
      return out;
    }});
  demo("rollhash", {name:"字符串哈希值怎样算", group:"F", inputs:[word("s", "字符串", "abcab", 9, /^[a-z]+$/, "只用小写字母"), num("B", "底数 B", 31, 2, 131), num("M", "模数 M", 1009, 97, 9973)],
    code:["h = 0", "for c in s:", "    h = (h * B + code(c)) mod M", "返回 h"], legend:{cur:"当前字符", done:"已经算完"},
    run({s, B, M}, snap) {
      let h = 0; const H = [0];
      const show = (say, ln, i) => snap(say, ln, [arr([...s], {tone:k => k === i ? "cur" : k < i ? "done" : "", cw:54}), arr([...s].map(c => c.charCodeAt(0) - 96), {label:"编号，a 是 1", idx:false, cw:54, tone:k => k === i ? "cur" : ""}), arr([...H, ...Array(s.length + 1 - H.length).fill("")], {label:"前缀哈希", cw:54, tone:k => k === H.length - 1 ? "cur" : k < H.length ? "done" : "dim"})], {h});
      show("把字符串看成一个 B 进制数，再对 M 取余。", 1, -1);
      [...s].forEach((c, i) => { const v = c.charCodeAt(0) - 96, g = h; h = (h * B + v) % M; H.push(h); show(`(${g} × ${B} + ${v}) mod ${M} = ${g * B + v} mod ${M} = ${h}。`, 3, i); });
      show(`哈希值是 ${h}。相同的字符串一定得到相同的值，不同的字符串也可能撞上。`, 4, s.length); return h;
    }});
  demo("lru", {name:"LRU 缓存", group:"F", inputs:[num("c", "容量", 3, 1, 5), list2("ops", "操作（a=1 写入，a 读取）", "a=1 b=2 c=3 a d=4 b c=9", 12, /^[a-z](=\d{1,2})?$/, "写成 a=1 或 a")],
    code:["get(k): 没有则返回 -1", "    把结点移到链表头，返回值", "put(k, v): 有则改值，移到头", "    没有则在头部新建", "    超出容量: 删尾结点，也从哈希表删掉"], legend:{cur:"刚访问", bad:"被淘汰"},
    run({c, ops}, snap) {
      let L = []; const out = [];
      const draw = (A, hot, dead) => { const w = 92; let s = t(4, 32, "头", {size:15, fill:SOFT, at:"start"}); A.forEach(([k, v], i) => { const x = 34 + i * w; s += cell(x, 8, 62, 38, `${k}:${v}`, k === dead ? "bad" : k === hot ? "cur" : ""); if (i) s += arrow(x - w + 62, 21, x, 21, SOFT) + arrow(x, 34, x - w + 62, 34, SOFT); }); return raw(Math.max(200, 50 + A.length * w), 54, s + t(40 + A.length * w - 20, 32, "尾", {size:15, fill:SOFT, at:"start"})); };
      const show = (say, ln, hot, dead) => snap(say, ln, [draw(L, hot, dead), chips("哈希表", L.map(x => x[0] + "→结点"))], {容量:c, 已用:L.length});
      show("哈希表负责一步找到结点，双向链表负责维护先后。", 1);
      for (const o of ops) { const [k, v] = o.split("="), i = L.findIndex(x => x[0] === k);
        if (v === undefined) { if (i < 0) { out.push(-1); show(`读 ${k}：不在缓存里，返回 −1。`, 1); } else { const n = L.splice(i, 1)[0]; L.unshift(n); out.push(+n[1]); show(`读 ${k}：值是 ${n[1]}，把它移到头部。`, 2, k); } }
        else if (i >= 0) { L.splice(i, 1); L.unshift([k, v]); show(`${k} 已经存在，改成 ${v}，移到头部。`, 3, k); }
        else { L.unshift([k, v]); show(`新建 ${k}:${v}，放在头部。`, 4, k); if (L.length > c) { show(`超出容量，尾部的 ${L.at(-1)[0]} 最久没用，删掉。`, 5, k, L.at(-1)[0]); L.pop(); show("哈希表里的记录也要一起删。", 5, k); } } }
      return [out, L.map(x => x[0])];
    }});
  demo("lfu", {name:"LFU 缓存", group:"F", inputs:[num("c", "容量", 2, 1, 4), list2("ops", "操作（a=1 写入，a 读取）", "a=1 b=2 a c=3 b c d=4 a", 12, /^[a-z](=\d{1,2})?$/, "写成 a=1 或 a")],
    code:["每个频次一条链，链头是最近用的", "访问 k: 从频次 f 的链移到 f+1 的链头", "    若 f 是最小频次且链空了: minf += 1", "新建前若已满: 删 minf 链的链尾", "新结点频次为 1，minf = 1"], legend:{cur:"刚访问", bad:"被淘汰"},
    run({c, ops}, snap) {
      const val = {}, f = {}, B = {}, out = []; let minf = 0;
      const show = (say, ln, hot, dead) => snap(say, ln, [...[1, 2, 3, 4, 5].map(q => chips(`频次 ${q}${q === minf ? " ←minf" : ""}`, (B[q] || []).map(k => `${k}:${val[k]}`), {lw:134, empty:"—", tone:i => B[q][i] === dead ? "bad" : B[q][i] === hot ? "cur" : ""}))], {minf, 已用:Object.keys(val).length});
      const touch = k => { const q = f[k]; B[q] = B[q].filter(x => x !== k); if (q === minf && !B[q].length) minf++; f[k] = q + 1; (B[q + 1] ||= []).unshift(k); };
      for (const o of ops) { const [k, v] = o.split("=");
        if (v === undefined) { if (!(k in val)) { out.push(-1); show(`读 ${k}：没有，返回 −1。`, 2); } else { touch(k); out.push(+val[k]); show(`读 ${k}，频次升到 ${f[k]}。`, [2, 3], k); } continue; }
        if (k in val) { val[k] = v; touch(k); show(`${k} 改成 ${v}，频次升到 ${f[k]}。`, [2, 3], k); continue; }
        if (Object.keys(val).length === c) { const d = B[minf].at(-1); show(`满了。频次最低的是 ${minf}，其中最久没用的是 ${d}，删掉。`, 4, "", d); B[minf].pop(); delete val[d]; delete f[d]; }
        val[k] = v; f[k] = 1; minf = 1; (B[1] ||= []).unshift(k); show(`新建 ${k}:${v}，频次为 1。`, 5, k); }
      return out;
    }});
  const H3 = (s, k, m) => { let h = k * 131 + 7; for (const c of s) h = (h * 33 + c.charCodeAt(0)) % 100003; return h % m; };
  demo("bloom", {name:"布隆过滤器", group:"F", inputs:[list2("a", "加入", "cat dog fish", 6, /^[a-z]{1,8}$/, "只用小写单词"), list2("q", "查询", "dog bird cow", 6, /^[a-z]{1,8}$/, "只用小写单词"), sel("m", "位数", [["20", "20 位"], ["12", "12 位"]])],
    code:["加入 x: 把 h1(x)、h2(x)、h3(x) 三位置 1", "查询 x: 三位里有 0 → 一定没有", "        三位全是 1 → 可能有"], legend:{cur:"这次用到的位", done:"已经是 1"},
    run({a, q, m}, snap) {
      const n = +m, b = Array(n).fill(0), out = [];
      const show = (say, ln, at = []) => snap(say, ln, [arr(b, {cw:n > 12 ? 29 : 46, ch:34, tone:i => at.includes(i) ? "cur" : b[i] ? "done" : ""})], {"为 1 的位":b.reduce((x, y) => x + y)});
      for (const s of a) { const h = [1, 2, 3].map(k => H3(s, k, n)); h.forEach(i => b[i] = 1); show(`加入 ${s}，三个哈希值是 ${h.join("、")}，对应的位都置 1。`, 1, h); }
      for (const s of q) { const h = [1, 2, 3].map(k => H3(s, k, n)), yes = h.every(i => b[i]); out.push(yes); show(yes ? `查询 ${s}：${h.join("、")} 全是 1，回答“可能有”。${a.includes(s) ? "它确实加过。" : "其实没加过，这就是误判。"}` : `查询 ${s}：第 ${h.find(i => !b[i])} 位是 0，一定没加过。`, yes ? 3 : 2, h); }
      return [out, q.map(s => a.includes(s))];
    }});
  demo("conshash", {name:"一致性哈希", group:"F", inputs:[num("k", "键的个数", 16, 4, 20), sel("v", "虚拟结点", [["4", "每台 4 个"], ["1", "每台 1 个"]]), sel("op", "变化", [["add", "加入服务器 D"], ["del", "撤掉服务器 B"]])],
    code:["服务器和键都映射到 0 … 359 的环上", "键归顺时针遇到的第一台服务器", "增减一台，只影响相邻的一段"], legend:{},
    run({k, v, op}, snap) {
      const hue = {A:"blue", B:"cmp", C:"done", D:"plum"}, ang = s => { let h = 2166136261; for (const c of s + "/316") h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 13; return (h >>> 0) % 360; };
      const key = Array.from({length:k}, (_, i) => ({id:"k" + i, at:ang("key-" + i)})), nodes = S => S.flatMap(s => Array.from({length:+v}, (_, i) => ({s, at:ang(s + "#" + i)}))).sort((x, y) => x.at - y.at);
      const own = (S, x) => { const N = nodes(S); return (N.find(n => n.at >= x) || N[0]).s; };
      const draw = (S, moved = []) => { const cx = 170, cy = 150, R = 112, p = (a, r) => [cx + Math.sin(a * Math.PI / 180) * r, cy - Math.cos(a * Math.PI / 180) * r]; let s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${LINE}" stroke-width="2"/>`;
        for (const q of key) { const [x, y] = p(q.at, R), o = own(S, q.at); s += circle(x, y, moved.includes(q.id) ? 9 : 6, hue[o], moved.includes(q.id) ? 4 : 2); }
        for (const n of nodes(S)) { const [x, y] = p(n.at, R + 22), [a, b] = p(n.at, R - 8), [c, d] = p(n.at, R + 10); s += line(a, b, c, d, tone(hue[n.s])[1], 4) + rect(x - 13, y - 12, 26, 24, hue[n.s]) + t(x, y + 6, n.s, {size:16, bold:1}); }
        S.forEach((q, i) => { const c = key.filter(x => own(S, x.at) === q).length; s += rect(360, 60 + i * 46, 30, 30, hue[q]) + t(375, 81 + i * 46, q, {size:17, bold:1}) + t(404, 81 + i * 46, `${c} 个键`, {size:17, at:"start"}); });
        return raw(560, 306, s); };
      const S = ["A", "B", "C"]; snap("字母是服务器，圆点是键，颜色表示归属。从键出发顺时针走，遇到的第一台就是它的服务器。", [1, 2], [draw(S)]);
      const N = op === "add" ? [...S, "D"] : ["A", "C"], mv = key.filter(x => own(S, x.at) !== own(N, x.at)).map(x => x.id), mod = key.filter(x => x.at % S.length !== x.at % N.length).length;
      snap(`${op === "add" ? "加入 D" : "撤掉 B"} 以后，只有 ${mv.length} 个键换了服务器（圈变大的）。如果用“哈希值 mod 台数”，会有 ${mod} 个键要搬。`, 3, [draw(N, mv)], {搬动:mv.length, 取模法搬动:mod});
      return [mv.length, key.every(x => own(S, x.at) === own(N, x.at) || (op === "add" ? own(N, x.at) === "D" : own(S, x.at) === "B"))];
    }});

  /* ---------- G 树 ---------- */
  const level = (v, max = 15) => list2("a", "按层写，# 表示空", v, max, /^(#|-?\d{1,2})$/, "只写整数或 #");
  function build(a) {
    if (a[0] === "#") fail("根不能为空");
    const root = {v:+a[0]}, q = [root]; let i = 1;
    while (i < a.length) { const n = q.shift() || fail("多出来的结点没有父结点"); for (const k of ["left", "right"]) if (i < a.length) { const x = a[i++]; if (x !== "#") q.push(n[k] = {v:+x}); } }
    return root;
  }
  demo("traverse", {name:"二叉树的四种遍历", group:"G", inputs:[sel("m", "次序", [["pre", "前序"], ["in", "中序"], ["post", "后序"], ["level", "层序"], ["stack", "中序（用栈）"]]), level("8 3 10 1 6 # 14 # # 4 7")],
    code:["visit(n):  空则返回", "    前序: 在这里输出 n", "    visit(n.left)", "    中序: 在这里输出 n", "    visit(n.right)", "    后序: 在这里输出 n", "层序: 队首出队并输出，孩子依次入队", "用栈: 一路向左入栈，弹出时输出，再转向右"], legend:{cur:"当前结点", cmp:"在栈或队列里", done:"已经输出"},
    run({m, a}, snap) {
      const root = build(a), out = [], ok = new Set(), st = [];
      const show = (say, ln, cur) => snap(say, ln, [tree(root, {binary:1, tone:n => n === cur ? "cur" : ok.has(n) ? "done" : st.includes(n) ? "cmp" : ""}), chips(m === "level" ? "队首 →" : "栈底 →", st.map(n => n.v)), chips("输出", out)]);
      const emit = (n, ln, why) => { out.push(n.v); ok.add(n); show(why + `输出 ${n.v}。`, ln, n); };
      if (m === "level") { st.push(root); show("根先入队。", 7); while (st.length) { const n = st.shift(); for (const k of [n.left, n.right]) if (k) st.push(k); emit(n, 7, "队首出队，它的孩子排到队尾。"); } return out; }
      if (m === "stack") { let n = root; while (n || st.length) { while (n) { st.push(n); show(`${n.v} 入栈，继续往左。`, 8, n); n = n.left; } n = st.pop(); emit(n, 8, "左边到头了，弹出栈顶，"); n = n.right; } return out; }
      const go = n => { if (!n) return; st.push(n); if (m === "pre") emit(n, 2, "第一次来到它，"); else show(`进入 ${n.v}，先去左子树。`, 3, n); go(n.left); if (m === "in") emit(n, 4, "左子树走完，"); go(n.right); if (m === "post") emit(n, 6, "左右子树都走完，"); st.pop(); };
      go(root); return out;
    }});
  demo("lca", {name:"最近公共祖先", group:"G", inputs:[level("3 5 1 6 2 0 8 # # 7 4"), num("p", "结点 p", 7, -99, 99), num("q", "结点 q", 6, -99, 99)],
    code:["lca(n):", "    if n 为空 or n 是 p 或 q: 返回 n", "    L = lca(n.left)；R = lca(n.right)", "    if L and R: 返回 n       # 一边一个", "    返回 L 或 R 中不空的那个"], legend:{cur:"当前结点", plum:"p 和 q", cmp:"向上返回了结果", dim:"返回空", done:"答案"},
    run({a, p, q}, snap) {
      const root = build(a), R = new Map(), all = []; (function w(n) { if (n) { all.push(n.v); w(n.left); w(n.right); } })(root);
      all.includes(p) && all.includes(q) || fail("p 和 q 都要在树里"); new Set(all).size === all.length || fail("结点值不能重复");
      const show = (say, ln, cur, ans) => snap(say, ln, [tree(root, {binary:1, tone:n => n === ans ? "done" : n === cur ? "cur" : n.v === p || n.v === q ? "plum" : R.has(n) ? (R.get(n) ? "cmp" : "dim") : "", sub:n => R.has(n) ? (R.get(n) ? "↑" + R.get(n).v : "空") : ""})]);
      const go = n => { if (!n) return null; if (n.v === p || n.v === q) { R.set(n, n); show(`遇到 ${n.v}，直接把它返回，不用再往下。`, 2, n); return n; }
        show(`进入 ${n.v}，先问左右子树。`, 3, n); const L = go(n.left), r = go(n.right), x = L && r ? n : L || r; R.set(n, x); show(L && r ? `左边找到 ${L.v}，右边找到 ${r.v}，${n.v} 就是分叉点。` : x ? `只有一边有结果，把 ${x.v} 往上传。` : "两边都没有，返回空。", L && r ? 4 : 5, n); return x; };
      const x = go(root); show(`最近公共祖先是 ${x.v}。`, 4, null, x); return x.v;
    }});
  const bdraw = (root, f, o = {}) => tree(root, {binary:1, tone:f, ...o});
  demo("bst", {name:"二叉搜索树的增删查", group:"G", inputs:[list2("ops", "操作（数字插入，-数字删除，?数字查找）", "50 30 70 20 40 60 80 65 ?60 -50", 14, /^[-?]?\d{1,2}$/, "写成 50、-50 或 ?50")],
    code:["比结点小往左，比结点大往右", "插入: 走到空位，挂上新结点", "删除: 没有孩子，直接去掉", "      一个孩子，孩子顶上来", "      两个孩子，用右子树最小的值替换，再删那个结点"], legend:{cur:"当前结点", cmp:"走过的路", done:"操作完成"},
    run({ops}, snap) {
      let root = null; const found = [];
      for (const s of ops) {
        const x = +s.replace(/^[-?]/, ""), op = s[0] === "-" ? "删除" : s[0] === "?" ? "查找" : "插入", seen = []; let n = root, fa = null;
        const show = (say, ln, f = {}) => snap(say, ln, [bdraw(root, k => k === f.cur ? "cur" : k === f.ok ? "done" : seen.includes(k) ? "cmp" : "")], {操作:op + " " + x});
        while (n && n.v !== x) { seen.push(n); show(`${x} ${x < n.v ? "<" : ">"} ${n.v}，往${x < n.v ? "左" : "右"}。`, 1, {cur:n}); fa = n; n = x < n.v ? n.left : n.right; }
        if (op === "插入") { if (n) { show(`${x} 已经在树里。`, 2, {cur:n}); continue; } const z = {v:x}; if (!fa) root = z; else fa[x < fa.v ? "left" : "right"] = z; show(`到了空位，挂上 ${x}。`, 2, {ok:z}); continue; }
        if (op === "查找") { found.push(!!n); show(n ? `找到 ${x}，比较了 ${seen.length + 1} 次。` : `走到空处，没有 ${x}。`, 1, {ok:n}); continue; }
        if (!n) { show(`没有 ${x}，不用删。`, 1); continue; }
        if (n.left && n.right) { let p = n, y = n.right; while (y.left) { p = y; y = y.left; } show(`${x} 有两个孩子。右子树里最小的是 ${y.v}，它是 ${x} 的后继。`, 5, {cur:n, ok:y}); n.v = y.v; if (p === n) p.right = y.right; else p.left = y.right; show(`把值换成 ${n.v}，再删掉原来的后继结点。`, 5, {ok:n}); }
        else { const c = n.left || n.right || null; show(c ? `${x} 只有一个孩子 ${c.v}，让它顶上来。` : `${x} 是叶子，直接去掉。`, c ? 4 : 3, {cur:n}); if (!fa) root = c; else if (fa.left === n) fa.left = c; else fa.right = c; show("删除完成，中序仍然有序。", c ? 4 : 3, {ok:c}); }
      }
      const out = []; (function w(n) { if (n) { w(n.left); out.push(n.v); w(n.right); } })(root); return [out, found];
    }});
  const ht = n => n ? n.h : 0;
  demo("avl", {name:"AVL 树的旋转", group:"G", inputs:[keys("30 20 10 25 28 40 50", 12)],
    code:["按二叉搜索树插入，回溯时更新高度", "平衡因子 = 左高 − 右高，绝对值不超过 1", "左左: 右旋", "右右: 左旋", "左右: 先左旋孩子，再右旋", "右左: 先右旋孩子，再左旋"], legend:{cur:"失衡的结点", cmp:"插入经过的路", done:"新的子树根"},
    run({a}, snap) {
      let root = null; const fix = n => n.h = Math.max(ht(n.left), ht(n.right)) + 1, bf = n => ht(n.left) - ht(n.right);
      const show = (say, ln, f, hot) => snap(say, ln, [bdraw(root, n => n === hot ? "cur" : f && f(n), {sub:n => bf(n) > 0 ? "+" + bf(n) : bf(n)})], {树高:ht(root)});
      const R = y => { const x = y.left; y.left = x.right; x.right = y; fix(y); fix(x); return x; }, L = x => { const y = x.right; x.right = y.left; y.left = x; fix(x); fix(y); return y; };
      for (const s of a) { const x = +s, way = []; let dup = false;
        const ins = (n, put) => {
          if (!n) { const z = {v:x, h:1}; put(z); return; }
          if (n.v === x) { dup = true; return; } way.push(n); const left = x < n.v; ins(n[left ? "left" : "right"], z => n[left ? "left" : "right"] = z); if (dup) return; const old = n.h; fix(n); const b = bf(n);
          if (Math.abs(b) < 2) return;
          const c = b > 0 ? n.left : n.right, ty = b > 0 ? (bf(c) >= 0 ? 3 : 5) : (bf(c) <= 0 ? 4 : 6), nm = {3:"左左", 4:"右右", 5:"左右", 6:"右左"}[ty];
          show(`插入 ${x} 后，${n.v} 的平衡因子是 ${b}，属于“${nm}”。`, [2, ty], k => way.includes(k) || k.v === x ? "cmp" : "", n);
          if (ty === 5) { n.left = L(c); show(`先把 ${c.v} 左旋，变成“左左”。`, 5, null, n); } if (ty === 6) { n.right = R(c); show(`先把 ${c.v} 右旋，变成“右右”。`, 6, null, n); }
          const z = b > 0 ? R(n) : L(n); put(z); show(`${n.v} ${b > 0 ? "右" : "左"}旋，${z.v} 成为子树的根，恢复平衡。`, ty, k => k === z ? "done" : "");
        };
        ins(root, z => root = z); show(dup ? `${x} 已经存在。` : `${x} 插入完成。结点上方是平衡因子。`, 1, k => k.v === x ? "done" : way.includes(k) ? "cmp" : ""); }
      const out = []; let good = true; (function w(n) { if (n) { w(n.left); out.push(n.v); good &&= Math.abs(bf(n)) < 2; w(n.right); } })(root); return [out, good];
    }});
  demo("rbtree", {name:"红黑树的插入修复", group:"G", inputs:[keys("10 20 30 15 25 5 1 7", 14)],
    code:["新结点涂红，按二叉搜索树插入", "while 父结点是红的:", "    叔叔是红: 父、叔涂黑，祖父涂红，上移到祖父", "    叔叔是黑且成折线: 旋转父结点，变成直线", "    叔叔是黑且成直线: 父涂黑、祖涂红，旋转祖父", "根涂黑"], legend:{},
    run({a}, snap) {
      let root = null; const red = n => !!n && n.red;
      const show = (say, ln, z) => snap(say, ln, [tree(root, {binary:1, fill:n => n.red ? "#b3273a" : "#2b2f31", ink:() => "#ffffff", tone:n => n === z ? "cmp" : "plain", sub:n => n === z ? "▼" : ""})]);
      const swap = (p, c) => { if (!p.p) root = c; else if (p.p.left === p) p.p.left = c; else p.p.right = c; c.p = p.p; p.p = c; };
      const L = x => { const y = x.right; x.right = y.left; if (y.left) y.left.p = x; swap(x, y); y.left = x; }, R = x => { const y = x.left; x.left = y.right; if (y.right) y.right.p = x; swap(x, y); y.right = x; };
      for (const s of a) { const x = +s; let p = null, n = root; while (n && n.v !== x) { p = n; n = x < n.v ? n.left : n.right; } if (n) { show(`${x} 已经存在。`, 1, n); continue; }
        let z = {v:x, red:true, p}; if (!p) root = z; else p[x < p.v ? "left" : "right"] = z; show(`插入红结点 ${x}。${red(p) ? "父结点也是红的，要修复。" : ""}`, 1, z);
        while (red(z.p)) { const f = z.p, g = f.p, left = f === g.left, u = left ? g.right : g.left;
          if (red(u)) { f.red = u.red = false; g.red = true; z = g; show(`叔叔 ${u.v} 是红的。父和叔变黑，祖父 ${g.v} 变红，从祖父继续检查。`, 3, z); }
          else { if (z === (left ? f.right : f.left)) { z = f; left ? L(z) : R(z); show(`叔叔是黑的，成折线。旋转 ${f.v}，变成直线。`, 4, z); } z.p.red = false; g.red = true; left ? R(g) : L(g); show(`${z.p.v} 变黑、${g.v} 变红，旋转 ${g.v}。`, 5, z); } }
        if (root.red) { root.red = false; show("根必须是黑的。", 6, root); } }
      const out = []; let good = !red(root); const bh = n => { if (!n) return 1; if (n.red && (red(n.left) || red(n.right))) good = false; const l = bh(n.left); out.push(n.v); const r = bh(n.right); if (l !== r) good = false; return l + (n.red ? 0 : 1); }; bh(root); return [out, good];
    }});
  demo("bptree", {name:"B+ 树的插入与分裂", group:"G", inputs:[keys("10 20 5 15 25 30 35 40 12", 16)],
    code:["从根往下找到该去的叶子", "插进叶子，保持有序", "叶子超过 3 个键: 分成两半，右半第一个键复制到父结点", "内部结点超过 3 个键: 中间的键上移到父结点", "根分裂: 树长高一层"], legend:{cur:"有变化的结点", cmp:"查找路径"},
    run({a}, snap) {
      const M = 3; let root = {k:[], leaf:true};
      const leaves = () => { const r = []; (function w(n) { n.leaf ? r.push(n) : n.c.forEach(w); })(root); return r; };
      const show = (say, ln, hot = [], way = []) => { const L = leaves(); snap(say, ln, [tree(root, {box:1, kids:n => n.leaf ? [] : n.c, text:n => n.k.join(" | ") || " ", dy:66, tone:n => hot.includes(n) ? "cur" : way.includes(n) ? "cmp" : n.leaf ? "blue" : ""}), note("叶子从左到右连成链表：" + L.map(n => n.k.join(",")).join(" → "))]); };
      for (const s of a) { const x = +s, way = []; let n = root; while (!n.leaf) { way.push(n); let i = 0; while (i < n.k.length && x >= n.k[i]) i++; n = n.c[i]; }
        if (n.k.includes(x)) { show(`${x} 已经存在。`, 1, [n], way); continue; } n.k.push(x); n.k.sort((p, q) => p - q); show(`沿路找到叶子，插入 ${x}。`, [1, 2], [n], way);
        while (n.k.length > M) { const m = n.k.length >> 1; let up, y;
          if (n.leaf) { y = {leaf:true, k:n.k.splice(m)}; up = y.k[0]; } else { y = {k:n.k.splice(m + 1), c:n.c.splice(m + 1)}; up = n.k.pop(); }
          const was = n.leaf, p = way.pop(); if (!p) { root = {k:[up], c:[n, y]}; show(`${was ? "叶子" : "内部结点"}满了，分成两半，${up} ${was ? "复制" : "移动"}到新的根。树长高一层。`, [was ? 3 : 4, 5], [n, y, root]); break; }
          const i = p.c.indexOf(n); p.k.splice(i, 0, up); p.c.splice(i + 1, 0, y); show(`${was ? "叶子" : "内部结点"}满了，分成两半，${up} ${was ? "复制" : "移动"}到父结点。`, was ? 3 : 4, [n, y, p]); n = p; } }
      return leaves().flatMap(n => n.k);
    }});
  demo("skiplist", {name:"跳表的查找", group:"G", inputs:[nums("a", "有序数据", "3 7 12 19 23 26 31 38 44", 11), num("x", "查找", 31, 0, 99)], check:({a}, bad) => a.every((v, i) => !i || a[i - 1] < v) || bad("数据要从小到大且不重复"),
    code:["从最高层的头开始", "while 层 >= 0:", "    右边的数 < x: 向右走", "    否则: 下降一层", "最底层右边一格就是候选"], legend:{cur:"当前位置", cmp:"走过的结点", done:"找到"},
    run({a, x}, snap) {
      const n = a.length, H = a.map((_, i) => 1 + (i % 2 === 1 ? 1 : 0) + (i % 4 === 3 ? 1 : 0) + (i % 8 === 7 ? 1 : 0)), top = Math.max(...H), w = Math.min(54, 560 / (n + 1)); let cmp = 0;
      const draw = (l, i, seen, hit) => { let s = ""; for (let q = 0; q < top; q++) { const y = (top - 1 - q) * 42 + 4, at = [-1, ...a.map((_, j) => j).filter(j => H[j] > q)]; at.forEach((j, z) => { const X = (j + 1) * w; if (z) s += arrow((at[z - 1] + 1) * w + w - 10, y + 15, X, y + 15, LINE); s += cell(X, y, w - 10, 30, j < 0 ? "头" : a[j], hit === j ? "done" : q === l && j === i ? "cur" : seen.has(q + "," + j) ? "cmp" : "", 16); }); } return raw((n + 1) * w, top * 42, s); };
      let l = top - 1, i = -1; const seen = new Set(); snap("为了便于观察，这里按固定间隔抽层。真实的跳表靠抛硬币决定每个结点有几层。", 1, [draw(l, i, seen)], {比较:0});
      while (l >= 0) { seen.add(l + "," + i); let j = i + 1; while (j < n && H[j] <= l) j++; if (j < n) cmp++;
        if (j < n && a[j] < x) { i = j; snap(`第 ${l} 层右边是 ${a[j]}，小于 ${x}，向右。`, 3, [draw(l, i, seen)], {比较:cmp}); } else { snap(`第 ${l} 层右边${j < n ? `是 ${a[j]}，不小于 ${x}` : "到头了"}，下降一层。`, 4, [draw(l, i, seen)], {比较:cmp}); l--; } }
      const ok = a[i + 1] === x; snap(ok ? `底层右边正是 ${x}，一共比较 ${cmp} 次。` : `没有 ${x}。它应该插在 ${i < 0 ? "最前面" : a[i] + " 后面"}。`, 5, [draw(0, i, seen, ok ? i + 1 : undefined)], {比较:cmp}); return ok;
    }});
  demo("trie", {name:"前缀树", group:"G", inputs:[list2("a", "单词", "car cat cart dog do", 8, /^[a-z]{1,7}$/, "只用小写单词"), word("p", "查前缀", "ca", 7, /^[a-z]+$/, "只用小写字母")],
    code:["insert(w): 逐字往下，没有这个孩子就新建", "    最后一个结点打上结尾标记", "search(p): 逐字往下，走不通就没有", "    停下的结点以下，都是以 p 开头的词"], legend:{cur:"当前结点", done:"单词结尾", cmp:"以 p 开头的词"},
    run({a, p}, snap) {
      const root = {v:"·", kids:[]}; let n = 1, hit = new Set();
      const show = (say, ln, cur) => snap(say, ln, [tree(root, {r:16, dy:48, tone:k => k === cur ? "cur" : hit.has(k) ? "cmp" : k.end ? "done" : ""})], {结点数:n});
      show("根不存字符。", 1, root);
      for (const w of a) { let c = root, add = 0; for (const ch of w) { let k = c.kids.find(x => x.v === ch); if (!k) { k = {v:ch, kids:[]}; c.kids.push(k); c.kids.sort((x, y) => x.v < y.v ? -1 : 1); n++; add++; } c = k; } c.end = w; show(`插入 ${w}，新建 ${add} 个结点，共用了 ${w.length - add} 个。末尾打上标记。`, [1, 2], c); }
      let c = root; for (const ch of p) { const k = c.kids.find(x => x.v === ch); if (!k) { show(`查 ${p}：走到“${c === root ? "根" : c.v}”，没有孩子“${ch}”，不存在这个前缀。`, 3, c); return []; } c = k; show(`查 ${p}：走到“${ch}”。`, 3, c); }
      const out = []; (function w(k) { hit.add(k); if (k.end) out.push(k.end); k.kids.forEach(w); })(c); show(`以 ${p} 开头的词有：${out.join("、")}。`, 4, c); return out.sort();
    }});
})(Algo);

/* H 区间结构与并查集、I 图 */
(({demo, kit:{arr, bars, chips, grid, tree, graph, note, fail, nums, num, word, sel, list2, net, near, raw, t, rect, line, arrow, cell, AT, SOFT, LINE}}) => {
  demo("dsu", {name:"并查集", group:"H", inputs:[num("n", "元素个数", 8, 3, 10), list2("q", "依次合并", "0-1 2-3 1-3 4-5 6-7 5-7 3-7 0-6", 12, /^\d-\d$/, "写成 0-1 这样"), sel("m", "优化", [["both", "按大小合并，路径压缩"], ["none", "都不用"]])], check:({n, q}, bad) => q.every(x => x.split("-").every(v => +v < n)) || bad("编号要小于元素个数"),
    code:["find(x): 一直走到根", "    顺路把经过的结点直接挂到根上", "union(x, y):", "    a, b = find(x), find(y)；相同则已连通", "    把小的那棵挂到大的下面"], legend:{cur:"两个根", cmp:"查找经过", done:"合并后的根"},
    run({n, q, m}, snap) {
      const p = Array.from({length:n}, (_, i) => i), sz = Array(n).fill(1); let hop = 0, parts = n;
      const show = (say, ln, f = {}) => { const mk = i => ({v:i, kids:p.map((x, j) => x === i && j !== i ? mk(j) : null).filter(Boolean)}), R = {v:"", kids:p.map((x, i) => x === i ? mk(i) : null).filter(Boolean)}; snap(say, ln, [forest(R, f), arr(p, {label:"parent 数组", cw:48, tone:i => f[i]})], {连通块:parts, 走过的边:hop}); };
      const forest = (R, f) => { const v = R.kids.map(k => tree(k, {tone:x => f[x.v], r:17, dy:50, dx:40})); let x = 0, h = 0, s = ""; for (const [i, g] of R.kids.entries()) { const w = width(g); s += `<g transform="translate(${x - (640 - w) / 2} 0)">${v[i].body}</g>`; x += w; h = Math.max(h, v[i].h); } return raw(x, h, s); };
      const width = g => { const leaf = k => k.kids.length ? Math.max(k.kids.reduce((a, c) => a + leaf(c), 0), 42) : 46; return Math.max(60, leaf(g) + 46); };
      show("开始时每个元素自成一棵树，父结点是自己。", 1);
      const find = (x, seen) => { const way = []; let r = x; while (p[r] !== r) { way.push(r); r = p[r]; hop++; } seen.push(...way); if (m === "both") way.forEach(w => p[w] = r); return r; };
      for (const e of q) { const [x, y] = e.split("-").map(Number), seen = []; let a = find(x, seen), b = find(y, seen); const f = Object.fromEntries(seen.map(k => [k, "cmp"]));
        if (a === b) { show(`${x} 和 ${y} 的根都是 ${a}，本来就连通。`, 4, {...f, [a]:"cur"}); continue; }
        show(`${x} 的根是 ${a}，${y} 的根是 ${b}。`, [1, 4], {...f, [a]:"cur", [b]:"cur"}); if (m === "both" && sz[a] > sz[b]) [a, b] = [b, a]; p[a] = b; sz[b] += sz[a]; parts--; show(m === "both" ? `把较小的 ${a} 挂到 ${b} 下面，树不会变高太多。` : `把 ${a} 挂到 ${b} 下面。`, 5, {[a]:"cmp", [b]:"done"}); }
      return [parts, p.map((_, i) => { let r = i; while (p[r] !== r) r = p[r]; return r; })];
    }});
  demo("fenwick", {name:"树状数组", group:"H", inputs:[nums("a", "数组", "3 2 5 1 4 6 2 7", 10, -20, 50), num("i", "求前几个数的和", 7, 1, 10), num("u", "给第几个数加", 3, 1, 10), num("d", "加多少", 4, -20, 50)], check:({a, i, u}, bad) => i <= a.length && u <= a.length || bad("下标不能超过数组长度"),
    code:["lowbit(i) = i & -i     # 最低位的 1", "c[i] 管 a[i-lowbit(i)+1 … i]", "sum(i):  s += c[i]；i -= lowbit(i)", "add(i,d): c[i] += d；i += lowbit(i)"], legend:{cur:"当前 c[i]", blue:"它管的那一段", done:"已经加上"},
    run({a, i, u, d}, snap) {
      a = [...a]; const n = a.length, c = Array(n + 1).fill(0), lb = x => x & -x; for (let k = 1; k <= n; k++) for (let j = k; j <= n; j += lb(j)) c[j] += a[k - 1];
      const w = Math.min(60, 560 / n), lanes = [1, 2, 4, 8].filter(x => x <= n);
      const draw = (hot, ok = []) => { let s = ""; lanes.slice().reverse().forEach((l, r) => { for (let k = l; k <= n; k += 2 * l) s += cell(30 + (k - l) * w, 4 + r * 36, l * w - 5, 30, `c${k}=${c[k]}`, k === hot ? "cur" : ok.includes(k) ? "done" : "", 15); }); return raw(60 + n * w, lanes.length * 36 + 6, s); };
      const show = (say, ln, hot, ok, v) => snap(say, ln, [draw(hot, ok), arr(a, {base:1, cw:w, tone:k => hot && k < hot && k >= hot - lb(hot) ? "blue" : ok && ok.some(z => k < z && k >= z - lb(z)) ? "done" : ""})], v);
      const bin = x => x.toString(2).padStart(4, "0"); show("c[i] 覆盖以 i 结尾、长度为 lowbit(i) 的一段。", [1, 2], null);
      let s = 0; const ok = []; for (let k = i; k; k -= lb(k)) { s += c[k]; show(`i = ${k}（二进制 ${bin(k)}），加上 c[${k}] = ${c[k]}，去掉最低位的 1，接着看 ${k - lb(k)}。`, 3, k, [...ok], {和:s}); ok.push(k); }
      show(`前 ${i} 个数的和是 ${s}，只加了 ${ok.length} 项。`, 3, null, ok, {和:s}); a[u - 1] += d;
      for (let k = u; k <= n; k += lb(k)) { c[k] += d; show(`a[${u}] 加 ${d}。c[${k}] 管着它，也加 ${d}。${k + lb(k) <= n ? `下一个是 ${k + lb(k)}` : `下一个 ${k + lb(k)} 超出范围，结束`}。`, 4, k, [], {和:""}); }
      let z = 0; for (let k = i; k; k -= lb(k)) z += c[k]; return [s, z];
    }});
  const op = sel("op", "维护", [["sum", "区间和"], ["max", "区间最大值"], ["min", "区间最小值"]]);
  const F = {sum:[(x, y) => x + y, 0], max:[Math.max, -Infinity], min:[Math.min, Infinity]};
  const mk = (a, f, l = 0, r = a.length - 1) => { if (l === r) return {l, r, v:a[l], z:0, kids:[]}; const m = l + r >> 1, k = [mk(a, f, l, m), mk(a, f, m + 1, r)]; return {l, r, v:f(k[0].v, k[1].v), z:0, kids:k}; };
  const seg = (root, f, lazy) => tree(root, {box:1, dy:56, boxw:() => 46, text:n => n.v, sub:n => (n.l === n.r ? `[${n.l}]` : `[${n.l},${n.r}]`) + (lazy && n.z ? ` 欠${n.z}` : ""), tone:f});
  demo("segtree", {name:"线段树：查询与单点修改", group:"H", inputs:[nums("a", "数组", "2 5 1 4 9 3 7 6", 9, -20, 99), op, num("l", "查询左端", 2, 0, 8), num("r", "查询右端", 6, 0, 8), num("i", "修改下标", 3, 0, 8), num("x", "改成", 8, -20, 99)], check:({a, l, r, i}, bad) => l <= r && r < a.length && i < a.length || bad("要求 左 ≤ 右，下标都小于数组长度"),
    code:["query(n, l, r):", "    n 与 [l, r] 不相交: 返回单位元", "    n 被 [l, r] 包住: 返回 n.v", "    返回 合并(左孩子的答案, 右孩子的答案)", "update(i, x): 改叶子，沿路回去重算"], legend:{cur:"正在访问", done:"整段拿来用", dim:"不相交", cmp:"部分相交，继续往下"},
    run({a, op, l, r, i, x}, snap) {
      a = [...a]; const [f, e] = F[op], root = mk(a, f), st = new Map();
      const show = (say, ln, v) => snap(say, ln, [seg(root, n => st.get(n)), arr(a, {cw:46, tone:k => k >= l && k <= r ? "blue" : ""})], v); show("每个结点存一段区间的答案，叶子是单个数。", 1);
      const q = n => { if (n.r < l || n.l > r) { st.set(n, "dim"); show(`[${n.l}, ${n.r}] 和查询区间不相交，跳过。`, 2); return e; } if (l <= n.l && n.r <= r) { st.set(n, "done"); show(`[${n.l}, ${n.r}] 整段都在查询里，直接用 ${n.v}。`, 3); return n.v; } st.set(n, "cmp"); show(`[${n.l}, ${n.r}] 只有一部分相交，问两个孩子。`, 4); return f(q(n.kids[0]), q(n.kids[1])); };
      const s = q(root); show(`查询 [${l}, ${r}] 的结果是 ${s}，用了 ${[...st.values()].filter(v => v === "done").length} 段。`, 4, {结果:s}); st.clear();
      const up = n => { if (n.l === n.r) { n.v = x; a[i] = x; st.set(n, "cur"); show(`下标 ${i} 改成 ${x}。`, 5); return; } up(n.kids[i <= n.kids[0].r ? 0 : 1]); n.v = f(n.kids[0].v, n.kids[1].v); st.set(n, "cur"); show(`回到 [${n.l}, ${n.r}]，重算得 ${n.v}。`, 5); };
      up(root); return [s, q2(root, l, r, f, e)];
    }});
  const q2 = (n, l, r, f, e) => n.r < l || n.l > r ? e : l <= n.l && n.r <= r ? n.v : f(q2(n.kids[0], l, r, f, e), q2(n.kids[1], l, r, f, e));
  demo("seglazy", {name:"线段树：区间加与懒标记", group:"H", inputs:[nums("a", "数组", "1 3 5 7 9 11 2 4", 8, -20, 99), list2("q", "操作（l-r+v 区间加，l-r? 求和）", "0-5+2 2-3?", 5, /^\d-\d([+]\d{1,2}|[?])$/, "写成 0-5+2 或 2-3?")], check:({a, q}, bad) => q.every(x => { const [l, r] = x.match(/\d+/g).map(Number); return l <= r && r < a.length; }) || bad("要求 左 ≤ 右 < 数组长度"),
    code:["add(n, l, r, v):", "    整段被包住: n.sum += v*长度；n.lazy += v；返回", "    pushdown(n)       # 先把欠的账交给孩子", "    递归处理相交的孩子；n.sum = 左 + 右", "query 往下走之前，同样要 pushdown"], legend:{cur:"正在访问", done:"记账后返回", plum:"标记刚下推到这里", dim:"不相交"},
    run({a, q}, snap) {
      const root = mk(a, (x, y) => x + y), st = new Map(), out = [], show = (say, ln) => snap(say, ln, [seg(root, n => st.get(n), 1)]); show("结点里是区间和。“欠 v”表示这一段每个数都该加 v，但还没告诉孩子。", 1);
      const give = (n, v) => { n.v += v * (n.r - n.l + 1); if (n.kids.length) n.z += v; }, push = (n, ln) => { if (!n.z) return; const v = n.z; n.kids.forEach(k => { give(k, v); st.set(k, "plum"); }); n.z = 0; show(`要往下走，先把 [${n.l}, ${n.r}] 欠的 ${v} 交给两个孩子。`, ln); };
      for (const o of q) { const [l, r, v] = o.match(/\d+/g).map(Number), ask = o.endsWith("?"); st.clear();
        const go = n => { if (n.r < l || n.l > r) { st.set(n, "dim"); return 0; } if (l <= n.l && n.r <= r) { if (!ask) give(n, v); st.set(n, "done"); show(ask ? `[${n.l}, ${n.r}] 整段要，取 ${n.v}。` : `[${n.l}, ${n.r}] 整段都加 ${v}，和改成 ${n.v}${n.l === n.r ? "" : "，记一笔账就返回"}。`, ask ? 5 : 2); return n.v; }
          st.set(n, "cur"); show(`${ask ? "求和" : "区间加"} [${l}, ${r}]，来到 [${n.l}, ${n.r}]，只有一部分相交。`, ask ? 5 : 1); push(n, ask ? 5 : 3); const s = go(n.kids[0]) + go(n.kids[1]); if (!ask) { n.v = n.kids[0].v + n.kids[1].v; st.set(n, "cur"); show(`回到 [${n.l}, ${n.r}]，重算为 ${n.v}。`, 4); } return s; };
        const s = go(root); if (ask) { out.push(s); show(`[${l}, ${r}] 的和是 ${s}。`, 5); } }
      return out;
    }});
  demo("sparse", {name:"稀疏表：区间最值", group:"H", inputs:[nums("a", "数组", "5 2 8 6 3 7 1 9 4", 11), num("l", "左端", 1, 0, 10), num("r", "右端", 6, 0, 10)], check:({a, l, r}, bad) => l <= r && r < a.length || bad("要求 左 ≤ 右 < 数组长度"),
    code:["st[0][i] = a[i]", "st[k][i] = min(st[k-1][i], st[k-1][i + 2^(k-1)])", "query(l, r): k = ⌊log2(r-l+1)⌋", "    min(st[k][l], st[k][r - 2^k + 1])"], legend:{cur:"正在填", cmp:"由这两格得到", done:"查询用的两段", blue:"查询区间"},
    run({a, l, r}, snap) {
      const n = a.length, S = [a.slice()], K = Math.floor(Math.log2(n)); for (let k = 1; k <= K; k++) S.push(Array(n).fill(null));
      const show = (say, ln, f = {}, g) => snap(say, ln, [grid(S, {row:S.map((_, k) => `长 ${2 ** k}`), hx:60, cw:Math.min(50, 540 / n), tone:(k, i) => f[k + "," + i] || (S[k][i] === null ? "dim" : ""), col:a.map((_, i) => i)}), arr(a, {tone:i => g && i >= l && i <= r ? "blue" : ""})]); show("第 k 行第 i 格，是从 i 开始长 2ᵏ 的一段的最小值。", 1);
      for (let k = 1; k <= K; k++) for (let i = 0; i + 2 ** k <= n; i++) { const h = 2 ** (k - 1); S[k][i] = Math.min(S[k - 1][i], S[k - 1][i + h]); show(`从 ${i} 开始长 ${2 ** k} 的最小值 = min(${S[k - 1][i]}, ${S[k - 1][i + h]}) = ${S[k][i]}。`, 2, {[k + "," + i]:"cur", [k - 1 + "," + i]:"cmp", [k - 1 + "," + (i + h)]:"cmp"}); }
      const k = Math.floor(Math.log2(r - l + 1)), j = r - 2 ** k + 1, m = Math.min(S[k][l], S[k][j]); show(`区间长 ${r - l + 1}，取 k = ${k}。用从 ${l} 和从 ${j} 开始的两段盖住它，重叠也没关系，最小值是 ${m}。`, [3, 4], {[k + "," + l]:"done", [k + "," + j]:"done"}, 1); return m;
    }});

  /* ---------- I 图 ---------- */
  const UN = net("g", "边（AB 表示 A、B 相连）", "AB AC BD CD BE DE DF CF EG FG"), from = (g, s) => g.nodes.includes(s) ? s : fail("起点不在图里");
  const S = (v = "A") => word("s", "起点", v, 1, /^[A-G]$/, "写 A 到 G 的一个字母");
  demo("bfs", {name:"广度优先搜索", group:"I", inputs:[UN, S()],
    code:["dist[s] = 0；s 入队", "while 队非空:", "    u = 出队", "    for v in u 的邻居:", "        if v 没到过: dist[v] = dist[u]+1；入队"], legend:{cur:"刚出队", cmp:"在队列里", done:"处理完"},
    run({g, s}, snap) {
      from(g, s); const d = {[s]:0}, q = [s], ok = [], E = {}; let u = null;
      const show = (say, ln) => snap(say, ln, [graph(g, {weight:false, node:n => n === u ? "cur" : ok.includes(n) ? "done" : q.includes(n) ? "cmp" : "", edge:E, sub:n => d[n] ?? ""}), chips("队首 →", q), chips("访问次序", ok)]); show(`从 ${s} 出发，距离是 0。`, 1);
      while (q.length) { u = q.shift(); ok.push(u); show(`${u} 出队，距离 ${d[u]}。`, 3); for (const [v] of near(g, u)) if (!(v in d)) { d[v] = d[u] + 1; q.push(v); E[u + v] = "done"; show(`${v} 第一次到达，距离 ${d[v]}，入队。`, 5); } }
      u = null; show("队空了。到达的先后就是距离从近到远。", 2); return d;
    }});
  demo("dfs", {name:"深度优先搜索", group:"I", inputs:[UN, S()],
    code:["dfs(u):", "    标记 u", "    for v in u 的邻居:", "        if v 没到过: dfs(v)", "    u 处理完，回到上一层"], legend:{cur:"当前结点", cmp:"在调用栈里", done:"处理完"},
    run({g, s}, snap) {
      from(g, s); const seen = [], st = [], ok = new Set(), E = {};
      const show = (say, ln) => snap(say, ln, [graph(g, {weight:false, node:n => n === st.at(-1) ? "cur" : ok.has(n) ? "done" : st.includes(n) ? "cmp" : "", edge:E, sub:n => seen.includes(n) ? seen.indexOf(n) + 1 : ""}), chips("调用栈", st), chips("访问次序", seen)]);
      const go = u => { seen.push(u); st.push(u); show(`来到 ${u}，第 ${seen.length} 个。`, [1, 2]); for (const [v] of near(g, u)) if (!seen.includes(v)) { E[u + v] = "done"; go(v); show(`回到 ${u}，看还有没有别的邻居。`, 3); } ok.add(u); show(`${u} 的邻居都到过了，退回上一层。`, 5); st.pop(); };
      go(s); return seen;
    }});
  const MAZE = ["S..#....", ".#.#.##.", ".#...#..", ".####.#.", "......#T"];
  demo("gridsearch", {name:"网格最短路：BFS 与 A*", group:"I", inputs:[sel("m", "方法", [["bfs", "BFS"], ["astar", "A*（曼哈顿距离）"]]), word("z", "迷宫（S 起点 T 终点 # 墙，行之间用 /）", MAZE.join("/"), 90, /^[ST.#\/]+$/, "只用 S T . # /")],
    code:["起点入队，步数 0", "取出一格：BFS 取最早进队的", "          A* 取 已走步数 + 估计剩余 最小的", "四个方向，没到过的入队；有更短的就更新", "取到终点时停下，沿来路回溯"], legend:{cur:"刚取出", cmp:"在队列里", done:"最短路径", blue:"已经处理", dim:"墙"},
    run({m, z}, snap) {
      const G = z.split("/").map(r => [...r]), h = G.length, w = G[0].length; G.every(r => r.length === w) && h <= 7 && w <= 12 || fail("每行要一样长，最多 7 行 12 列");
      const find = c => { const r = []; G.forEach((a, i) => a.forEach((v, j) => v === c && r.push([i, j]))); return r.length === 1 ? r[0] : fail("S 和 T 各要一个"); }, s = find("S"), T = find("T"), K = p => p.join();
      const d = {[K(s)]:0}, pre = {}, closed = new Set(), est = p => m === "bfs" ? 0 : Math.abs(p[0] - T[0]) + Math.abs(p[1] - T[1]); let q = [s], n = 0, way = [];
      const show = (say, ln, c) => snap(say, ln, [grid(G.map((r, i) => r.map((v, j) => v === "#" ? null : v !== "." ? v : d[i + "," + j] ?? "")), {cw:Math.min(56, 600 / w), ch:40, tone:(i, j) => { const k = i + "," + j; return G[i][j] === "#" ? "dim" : way.includes(k) ? "done" : c && K(c) === k ? "cur" : closed.has(k) ? "blue" : q.some(p => K(p) === k) ? "cmp" : ""; }})], {处理过的格子:n}); show("格子里写的是从起点走来的步数。", 1);
      while (q.length) { let b = 0; if (m === "astar") q.forEach((p, i) => { const x = d[K(p)] + est(p), y = d[K(q[b])] + est(q[b]); if (x < y || x === y && est(p) < est(q[b])) b = i; }); const c = q.splice(b, 1)[0]; if (closed.has(K(c))) continue; closed.add(K(c)); n++;
        if (K(c) === K(T)) { for (let k = K(T); k; k = pre[k]) way.push(k); show(`到达终点，最短 ${d[K(T)]} 步，处理了 ${n} 格。`, 5, c); return d[K(T)]; }
        for (const [x, y] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const p = [c[0] + x, c[1] + y], k = K(p); if (G[p[0]]?.[p[1]] && G[p[0]][p[1]] !== "#" && !closed.has(k) && !(d[k] <= d[K(c)] + 1)) { if (!(k in d)) q.push(p); d[k] = d[K(c)] + 1; pre[k] = K(c); } }
        show(m === "bfs" ? `取出步数为 ${d[K(c)]} 的格子，把能走的邻格排进队。` : `取出 ${d[K(c)]} + ${est(c)} = ${d[K(c)] + est(c)} 最小的格子。`, [m === "bfs" ? 2 : 3, 4], c); }
      show("队空了也没到终点，走不通。", 2); return -1;
    }});
  demo("topo", {name:"拓扑排序", group:"I", inputs:[net("g", "依赖（AB 表示先 A 后 B）", "AB AC BD CD CF DE FE EG", 1)],
    code:["算出每个结点的入度，入度 0 的入队", "while 队非空:", "    u 出队，写进结果", "    u 的每个后继入度减 1", "    减到 0 的入队", "结果不足 n 个: 有环"], legend:{cur:"刚出队", cmp:"入度为 0，在队里", done:"已经排好", bad:"困在环里"},
    run({g}, snap) {
      const deg = Object.fromEntries(g.nodes.map(n => [n, 0])), out = [], cut = {}; g.edges.forEach(e => deg[e[1]]++); const q = g.nodes.filter(n => !deg[n]); let u = null, bad = false;
      const show = (say, ln) => snap(say, ln, [graph(g, {weight:false, node:n => n === u ? "cur" : out.includes(n) ? "done" : q.includes(n) ? "cmp" : bad ? "bad" : "", edge:cut, sub:n => out.includes(n) ? "" : deg[n]}), chips("队列", q), chips("结果", out)]); show("结点上方是入度，也就是还有几件事要先做。", 1);
      while (q.length) { u = q.shift(); out.push(u); const z = []; for (const [v] of near(g, u)) { cut[u + v] = "dim"; if (!--deg[v]) { q.push(v); z.push(v); } } show(`${u} 排进结果，去掉它出去的边。${z.length ? `${z.join("、")} 的入度变成 0，入队。` : "没有新的结点可以入队。"}`, [3, 4, 5]); }
      u = null; bad = out.length < g.nodes.length; show(bad ? `只排出 ${out.length} 个，剩下的互相等待，图里有环。` : "全部排完，没有环。", 6); return bad ? null : out;
    }});
  const WG = (v, dir, lo = 1) => net("g", dir ? "有向边（AB:4）" : "边（AB:4 表示权为 4）", v, dir, lo), inf = v => v === Infinity || v === undefined ? "∞" : v;
  demo("dijkstra", {name:"Dijkstra 最短路", group:"I", inputs:[WG("AB:4 AC:1 CB:2 BD:5 CD:8 BE:3 DE:1 DF:2 EG:6 FG:3"), S()],
    code:["dist[s] = 0，其余为 ∞；(0, s) 入堆", "while 堆非空:", "    弹出距离最小的 (d, u)", "    if d > dist[u]: 跳过     # 过期的记录", "    for v, w in u 的邻边:", "        if d + w < dist[v]: 更新并入堆"], legend:{cur:"刚确定", done:"最短距离已定", cmp:"在堆里", blue:"最短路树"},
    run({g, s}, snap) {
      from(g, s); const d = Object.fromEntries(g.nodes.map(n => [n, Infinity])), ok = new Set(), pre = {}; d[s] = 0; let h = [[0, s]], u = null;
      const E = () => Object.fromEntries(Object.entries(pre).map(([v, p]) => [p + v, ok.has(v) ? "done" : "blue"]));
      const show = (say, ln, hot) => snap(say, ln, [graph(g, {node:n => n === u ? "cur" : ok.has(n) ? "done" : d[n] < Infinity ? "cmp" : "", edge:{...E(), ...(hot ? {[hot]:"cur", [hot[1] + hot[0]]:"cur"} : {})}, sub:n => inf(d[n])}), chips("堆", h.map(x => `${x[1]}:${x[0]}`))]); show("结点上方是目前知道的最短距离。", 1);
      while (h.length) { h.sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : 1)); const [k, v] = h.shift(); if (k > d[v]) { show(`弹出 ${v}:${k}，但 ${v} 已经有更短的 ${d[v]}，跳过。`, 4); continue; } u = v; ok.add(u); show(`弹出 ${u}，距离 ${k}。边权不为负，绕别的路只会更远，所以 ${k} 就是最终答案。`, 3);
        for (const [x, w] of near(g, u)) if (!ok.has(x)) { if (k + w < d[x]) { const o = d[x]; d[x] = k + w; pre[x] = u; h.push([d[x], x]); show(`经过 ${u} 到 ${x}：${k} + ${w} = ${k + w}，小于 ${inf(o)}，更新。`, 6, u + x); } else show(`经过 ${u} 到 ${x} 要 ${k + w}，不比 ${d[x]} 短。`, 5, u + x); } }
      u = null; show("堆空，所有能到的点都确定了。", 2); return d;
    }});
  demo("bellman", {name:"Bellman–Ford：允许负权", group:"I", inputs:[WG("AB:4 AC:5 CB:-3 BD:2 DE:3 CE:7 EF:-1 DF:5", 1, -20), S()],
    code:["dist[s] = 0", "重复 n-1 轮:", "    for 每条边 (u, v, w):", "        if dist[u] + w < dist[v]: 更新", "    这一轮没有更新就提前结束", "第 n 轮还能更新: 有负环"], legend:{cur:"正在看的边", cmp:"刚更新", bad:"负环还在变小"},
    run({g, s}, snap) {
      from(g, s); const d = Object.fromEntries(g.nodes.map(n => [n, Infinity])), n = g.nodes.length; d[s] = 0;
      const show = (say, ln, e, v, tn = "cmp", i) => snap(say, ln, [graph(g, {node:k => k === v ? tn : "", edge:e ? {[e]:"cur"} : {}, sub:k => inf(d[k])})], {轮次:i || 0}); show("不挑次序，把所有边反复检查。", 1);
      for (let i = 1; i <= n; i++) { let ch = false; for (const [u, v, w = 1] of g.edges) if (d[u] + w < d[v]) { if (i === n) { show(`第 ${n} 轮 ${v} 还能变小，说明有负环，最短路没有意义。`, 6, u + v, v, "bad", i); return null; } const o = d[v]; d[v] = d[u] + w; ch = true; show(`边 ${u}→${v}：${d[u]} + ${w < 0 ? `(${w})` : w} = ${d[v]}，小于 ${inf(o)}，更新。`, 4, u + v, v, "cmp", i); } if (!ch) { show(`第 ${i} 轮没有任何更新，结束。`, 5, null, null, "", i); break; } }
      return d;
    }});
  demo("floyd", {name:"Floyd：任意两点最短路", group:"I", inputs:[WG("AB:3 AC:8 BC:2 BD:7 CD:1 DA:4", 1, -20)], check:({g}, bad) => g.nodes.length <= 6 || bad("为了看清表格，请控制在 6 个结点以内"),
    code:["d[i][j] = 边权，没有边为 ∞，对角为 0", "for k in 结点:            # 允许经过 k", "    for i, j:", "        d[i][j] = min(d[i][j], d[i][k] + d[k][j])"], legend:{cur:"刚变小", cmp:"k 所在的行和列"},
    run({g}, snap) {
      const N = g.nodes, d = N.map((a, i) => N.map((b, j) => i === j ? 0 : g.edges.find(e => e[0] === a && e[1] === b)?.[2] ?? (g.edges.some(e => e[0] === a && e[1] === b) ? 1 : Infinity)));
      const show = (say, ln, k, i, j) => snap(say, ln, [graph(g, {node:n => N[k] === n ? "cmp" : ""}), grid(d, {row:N, col:N, cw:54, tone:(p, q) => p === i && q === j ? "cur" : p === k || q === k ? "cmp" : ""})]); show("表里先填直达的边。", 1);
      N.forEach((K, k) => { let c = 0; N.forEach((a, i) => N.forEach((b, j) => { if (d[i][k] + d[k][j] < d[i][j]) { const o = d[i][j]; d[i][j] = d[i][k] + d[k][j]; c++; show(`${a} 经过 ${K} 到 ${b}：${d[i][k]} + ${d[k][j]} = ${d[i][j]}，小于 ${inf(o)}。`, 4, k, i, j); } })); if (!c) show(`允许经过 ${K}，没有变短的。`, 2, k); });
      if (N.some((_, i) => d[i][i] < 0)) fail("这张图有负环，最短路没有意义"); show("所有结点都当过中转，表格就是答案。", 1); return d;
    }});
  const MG = WG("AB:4 AC:2 BC:1 BD:5 CD:8 BE:10 DE:2 DF:6 EF:3 EG:7 FG:4");
  demo("kruskal", {name:"Kruskal 最小生成树", group:"I", inputs:[MG],
    code:["边按权从小到大排序", "for (u, v, w) in 边:", "    if find(u) != find(v):", "        选这条边，union(u, v)", "    else: 会成环，跳过"], legend:{cur:"正在看", done:"已选", dim:"会成环，丢弃"},
    run({g}, snap) {
      const p = Object.fromEntries(g.nodes.map(n => [n, n])), find = x => p[x] === x ? x : find(p[x]), E = {}; let sum = 0, c = 0; const L = g.edges.map(e => [e[0], e[1], e[2] ?? 1]).sort((x, y) => x[2] - y[2]);
      const show = (say, ln, k = -1) => snap(say, ln, [graph(g, {edge:E, node:n => Object.entries(E).some(([e, v]) => v === "done" && e.includes(n)) ? "done" : ""}), chips("排好的边", L.map(e => e[0] + e[1] + e[2]), {lw:84, tone:i => i === k ? "cur" : i < k ? E[L[i][0] + L[i][1]] : ""})], {总权:sum, 已选:c}); show("先排序，从最轻的边开始。", 1);
      L.forEach(([a, b, w], i) => { const ok = find(a) !== find(b); if (ok) { p[find(a)] = find(b); sum += w; c++; } E[a + b] = ok ? "done" : "dim"; show(ok ? `${a}${b} 权 ${w}，两端不连通，选它。` : `${a}${b} 权 ${w}，两端已经连通，选了会成环，丢掉。`, ok ? 4 : 5, i); });
      show(c === g.nodes.length - 1 ? `选了 ${c} 条边，总权 ${sum}。` : "图不连通，得到的是最小生成森林。", 2); return sum;
    }});
  demo("prim", {name:"Prim 最小生成树", group:"I", inputs:[MG, S()],
    code:["从 s 开始，它的边入堆", "while 堆非空:", "    弹出最轻的边 (w, u, v)", "    if v 已在树里: 跳过", "    选这条边，v 加入，v 的边入堆"], legend:{done:"已在树里", cur:"刚加入", cmp:"堆里的边"},
    run({g, s}, snap) {
      from(g, s); const I = new Set([s]), E = {}; let h = near(g, s).map(([v, w = 1]) => [w, s, v]), sum = 0, hot = s;
      const show = (say, ln) => { h.sort((x, y) => x[0] - y[0]); snap(say, ln, [graph(g, {edge:{...Object.fromEntries(h.filter(x => !I.has(x[2])).map(x => [x[1] + x[2], "cmp"])), ...E}, node:n => n === hot ? "cur" : I.has(n) ? "done" : ""}), chips("堆", h.map(x => x[1] + x[2] + ":" + x[0]))], {总权:sum}); }; show(`树里先只有 ${s}，它的边进堆。`, 1);
      while (h.length) { h.sort((x, y) => x[0] - y[0]); const [w, u, v] = h.shift(); if (I.has(v)) { hot = null; show(`${u}${v} 的另一端已经在树里，跳过。`, 4); continue; } I.add(v); E[u + v] = "done"; sum += w; hot = v; near(g, v).forEach(([x, z = 1]) => I.has(x) || h.push([z, v, x])); show(`最轻的是 ${u}${v}，权 ${w}。${v} 加入，它通向外面的边进堆。`, 5); }
      hot = null; show(`总权 ${sum}。`, 2); return sum;
    }});
  demo("tarjan", {name:"Tarjan 强连通分量", group:"I", inputs:[net("g", "有向边（AB）", "AB BC CA CD DE ED EF FG", 1)],
    code:["dfs(u): dfn[u] = low[u] = ++时间；u 入栈", "    for v in u 的后继:", "        没到过: dfs(v)；low[u] = min(low[u], low[v])", "        在栈里: low[u] = min(low[u], dfn[v])", "    if low[u] == dfn[u]:", "        弹栈直到 u，这些是一个分量"], legend:{cur:"当前结点", cmp:"在栈里"},
    run({g}, snap) {
      const dfn = {}, low = {}, st = [], comp = {}, out = [], pal = ["done", "blue", "plum", "bad"]; let k = 0;
      const show = (say, ln, u, e) => snap(say, ln, [graph(g, {weight:false, node:n => n === u ? "cur" : n in comp ? pal[comp[n] % 4] : st.includes(n) ? "cmp" : "", edge:e ? {[e]:"cur"} : {}, sub:n => n in dfn ? `${dfn[n]}/${low[n]}` : ""}), chips("栈", st), chips("分量", out.map(x => x.join("")))]);
      const go = u => { dfn[u] = low[u] = ++k; st.push(u); show(`来到 ${u}。上方写的是 dfn/low。`, 1, u); for (const [v] of near(g, u)) { if (!(v in dfn)) { go(v); low[u] = Math.min(low[u], low[v]); show(`从 ${v} 回到 ${u}，low[${u}] = ${low[u]}。`, 3, u, u + v); } else if (st.includes(v)) { low[u] = Math.min(low[u], dfn[v]); show(`${v} 还在栈里，说明能绕回去，low[${u}] = ${low[u]}。`, 4, u, u + v); } } if (low[u] === dfn[u]) { const c = []; let x; do { x = st.pop(); comp[x] = out.length; c.push(x); } while (x !== u); out.push(c.sort()); show(`low 等于 dfn，${u} 是分量的根，弹出 ${c.join("、")}。`, [5, 6]); } };
      g.nodes.forEach(n => n in dfn || go(n)); show(`一共 ${out.length} 个强连通分量。`, 6); return out.map(x => x.join("")).sort();
    }});
  demo("bipartite", {name:"二分图最大匹配", group:"I", inputs:[list2("e", "谁能做什么（甲1 写成 A1）", "A1 A2 B1 C2 C3 D2", 12, /^[A-E][1-5]$/, "写成 A1，左边 A 到 E，右边 1 到 5")],
    code:["try(u):", "    for v in u 能选的:", "        if v 这一轮没问过:", "            if v 空着 or try(v 现在的对象):", "                v 配给 u；返回 成功", "每个左边的点各 try 一次"], legend:{cur:"正在找对象", done:"已匹配", cmp:"正在被问"},
    run({e}, snap) {
      const L = [...new Set(e.map(x => x[0]))].sort(), R = [...new Set(e.map(x => x[1]))].sort(), has = new Set(e), mt = {}; let n = 0;
      const show = (say, ln, u, v) => { const X = (i, m) => 320 + (i - (m - 1) / 2) * 110; let s = ""; for (const x of has) { const a = X(L.indexOf(x[0]), L.length), b = X(R.indexOf(x[1]), R.length), on = mt[x[1]] === x[0], q = x[0] === u && x[1] === v; s += line(a, 44, b, 136, q ? "#a14423" : on ? "#18665d" : LINE, on || q ? 5 : 2, q && !on ? "6 6" : ""); } const dot = (x, y, w, tn) => cell(x - 22, y, 44, 36, w, tn); L.forEach((x, i) => s += dot(X(i, L.length), 10, x, x === u ? "cur" : Object.values(mt).includes(x) ? "done" : "")); R.forEach((x, i) => s += dot(X(i, R.length), 134, x, x === v ? "cmp" : mt[x] ? "done" : "")); snap(say, ln, [raw(640, 176, s)], {匹配数:n}); };
      const go = (u, seen) => { for (const v of R) if (has.has(u + v) && !seen.has(v)) { seen.add(v); if (!mt[v]) { mt[v] = u; show(`${v} 空着，${u} 配 ${v}。`, 5, u, v); return true; } show(`${u} 想要 ${v}，但 ${v} 配给了 ${mt[v]}。问 ${mt[v]} 能不能换一个。`, 4, u, v); if (go(mt[v], seen)) { mt[v] = u; show(`换成了，${v} 让给 ${u}。`, 5, u, v); return true; } } show(`${u} 没有别的选择。`, 2, u); return false; };
      L.forEach(u => { show(`轮到 ${u}。`, 6, u); if (go(u, new Set())) { n++; } }); show(`最大匹配是 ${n} 对。`, 6); return n;
    }});
})(Algo);

/* J 字符串、K 动态规划、L 搜索、贪心与综合 */
(({demo, kit:{arr, bars, chips, grid, tree, note, fail, nums, num, word, sel, list2, raw, t, rect, line, cell, SOFT, LINE, tone}}) => {
  const low = (k, l, v, max) => word(k, l, v, max, /^[A-Za-z0-9]+$/, "只用字母和数字");
  const nextOf = p => { const f = Array(p.length).fill(0); for (let i = 1, j = 0; i < p.length; i++) { while (j && p[i] !== p[j]) j = f[j - 1]; if (p[i] === p[j]) j++; f[i] = j; } return f; };
  demo("kmpnext", {name:"KMP：求部分匹配表", group:"J", inputs:[low("p", "模式串", "ababaca", 12)],
    code:["next[0] = 0；j = 0", "for i = 1 … m-1:", "    while j > 0 and p[i] != p[j]: j = next[j-1]", "    if p[i] == p[j]: j += 1", "    next[i] = j"], legend:{cur:"p[i]", cmp:"p[j]", done:"相等的前缀", blue:"相等的后缀"},
    run({p}, snap) {
      const f = Array(p.length).fill(""); f[0] = 0; let j = 0;
      const show = (say, ln, i, k) => snap(say, ln, [arr([...p], {label:"后缀落在这里", tone:q => q === i ? "cur" : q < i && q >= i - k ? "blue" : "", ptr:{i}}), arr([...p], {label:"前缀从头开始", idx:false, tone:q => q === k && i !== null ? "cmp" : q < k ? "done" : "", ptr:{j:k}}), arr(f, {label:"next", idx:false, tone:q => f[q] === "" ? "dim" : ""})], {j:k}); show("next[i] 是 p[0…i] 里，相等的真前缀与真后缀最长有多长。第一个字符没有，填 0。", 1, 0, 0);
      for (let i = 1; i < p.length; i++) { show(`比较 p[${i}] = ${p[i]} 和 p[${j}] = ${p[j]}。`, 2, i, j); while (j && p[i] !== p[j]) { const o = j; j = f[j - 1]; show(`不相等。长 ${o} 的不行，退到次长的 next[${o - 1}] = ${j}，再比。`, 3, i, j); } if (p[i] === p[j]) { j++; f[i] = j; show(`相等，长度变成 ${j}，next[${i}] = ${j}。`, [4, 5], i, j); } else { f[i] = 0; show(`退到 0 仍不相等，next[${i}] = 0。`, 5, i, 0); } }
      return f;
    }});
  demo("kmp", {name:"KMP：匹配", group:"J", inputs:[low("s", "文本串", "abababacaba", 18), low("p", "模式串", "ababaca", 9)],
    code:["j = 0", "for i, c in enumerate(s):", "    while j > 0 and c != p[j]: j = next[j-1]", "    if c == p[j]: j += 1", "    if j == m: 找到，位置 i-m+1；j = next[j-1]"], legend:{cur:"正在比较", done:"已经匹配", bad:"不相等"},
    run({s, p}, snap) {
      const f = nextOf(p), m = p.length, n = s.length, out = []; let j = 0, c = 0; const w = Math.min(46, 590 / Math.max(n, m)), pw = Math.max(n, m);
      const show = (say, ln, i, tn, k = j) => snap(say, ln, [raw(pw * w + 10, 122, [...s].map((x, q) => cell(5 + q * w, 4, w - 3, 36, x, q === i ? tn : q < i && q >= i - k ? "done" : "") + t(5 + q * w + w / 2, 55, q, {size:11, fill:SOFT})).join("") + [...p].map((x, q) => { const at = i - k + q; return at < pw ? cell(5 + at * w, 66, w - 3, 36, x, at === i ? tn : q < k ? "done" : "") : ""; }).join("")), arr(f, {label:"next", idx:false, cw:44, tone:q => k > 0 && q === k - 1 && tn === "bad" ? "cmp" : ""})], {i, j:k, 比较:c});
      for (let i = 0; i < n; i++) {
        for (;;) { c++; if (s[i] === p[j]) { show(`s[${i}] = ${s[i]}，等于 p[${j}]。`, 4, i, "cur"); j++; break; } if (!j) { show(`s[${i}] = ${s[i]}，与 p[0] 不同，文本前进一格。`, 2, i, "bad"); break; } const o = j; show(`s[${i}] = ${s[i]}，p[${j}] = ${p[j]}，不相等。前面 ${j} 个已经匹配，其中最长的相同前后缀长 ${f[j - 1]}。`, 3, i, "bad"); j = f[j - 1]; show(`模式串右移 ${o - j} 格，i 不回头，从 p[${j}] 继续比。`, 3, i, "cur"); }
        if (j === m) { out.push(i - m + 1); show(`整个模式串匹配上了，起点是 ${i - m + 1}。`, 5, i, "done", m - 1); j = f[j - 1]; } }
      snap(out.length ? `找到 ${out.length} 处：${out.join("、")}。一共比较 ${c} 次。` : `没有找到。一共比较 ${c} 次。`, 2, [arr([...s], {cw:w, tone:q => out.some(o => q >= o && q < o + m) ? "done" : ""})], {比较:c}); return out;
    }});
  demo("rabinkarp", {name:"Rabin–Karp：滚动哈希匹配", group:"J", inputs:[word("s", "文本串", "abcabcab", 16, /^[a-z]+$/, "只用小写字母"), word("p", "模式串", "cab", 6, /^[a-z]+$/, "只用小写字母"), num("M", "模数", 101, 5, 997)], check:({s, p}, bad) => p.length <= s.length || bad("模式串不能比文本长"),
    code:["hp = hash(p)；h = hash(s[0…m-1])", "for i = 0 … n-m:", "    if h == hp: 再逐字核对", "    h = ((h - 首字符*Bᵐ⁻¹)*B + 新字符) mod M"], legend:{blue:"当前窗口", done:"匹配", bad:"哈希相同但字符串不同", cur:"新进来的字符", dim:"离开的字符"},
    run({s, p, M}, snap) {
      const B = 31, v = c => c.charCodeAt(0) - 96, m = p.length, H = x => [...x].reduce((h, c) => (h * B + v(c)) % M, 0), hp = H(p), out = []; let pw = 1, h = H(s.slice(0, m)), fake = 0; for (let i = 1; i < m; i++) pw = pw * B % M;
      const show = (say, ln, f, k) => snap(say, ln, [arr([...s], {tone:f}), arr([...p], {label:`模式串，哈希值 ${hp}`, idx:false})], {窗口哈希:h, 误撞:fake}); show(`模式串的哈希是 ${hp}，第一个窗口的哈希是 ${h}。`, 1, q => q < m ? "blue" : "");
      for (let i = 0; i + m <= s.length; i++) { if (h === hp) { const ok = s.slice(i, i + m) === p; ok ? out.push(i) : fake++; show(ok ? `哈希相等，逐字核对也相等，起点 ${i}。` : `哈希都是 ${h}，可是字符串不同，这是碰撞，不能算。`, 3, q => q >= i && q < i + m ? (ok ? "done" : "bad") : ""); } else show(`窗口哈希 ${h} ≠ ${hp}，不用逐字比。`, 2, q => q >= i && q < i + m ? "blue" : "");
        if (i + m < s.length) { const a = s[i], b = s[i + m], o = h; h = (((h - v(a) * pw) % M + M) * B + v(b)) % M; show(`去掉 ${a}，加上 ${b}：哈希从 ${o} 变成 ${h}，只做常数次运算。`, 4, q => q === i ? "dim" : q === i + m ? "cur" : q > i && q < i + m ? "blue" : ""); } }
      return out;
    }});
  demo("manacher", {name:"Manacher：最长回文子串", group:"J", inputs:[low("s", "字符串", "babadab", 10)],
    code:["t = # 插在字符之间；c = r = 0", "for i in range(len(t)):", "    d[i] = min(d[2c-i], r-i) if i < r else 0", "    两边继续扩展，相等就 d[i] += 1", "    if i + d[i] > r: c, r = i, i + d[i]"], legend:{cur:"中心 i", cmp:"对称点 2c − i", blue:"已知最靠右的回文", done:"新扩展出来的"},
    run({s}, snap) {
      const T = ("#" + [...s].join("#") + "#").split(""), d = Array(T.length).fill(""), w = Math.min(30, 600 / T.length); let c = 0, r = 0, best = 0;
      const show = (say, ln, i, e = 0) => snap(say, ln, [arr(T, {cw:w, ch:34, tone:q => q === i ? "cur" : e && Math.abs(q - i) <= e ? "done" : i < r && q === 2 * c - i ? "cmp" : q >= 2 * c - r && q <= r && r ? "blue" : "", ptr:{c, r}}), arr(d, {label:"d[i]，正好等于以 i 为中心的回文在原串里的长度", cw:w, ch:30, idx:false, tone:q => d[q] === "" ? "dim" : ""})], {c, r});
      for (let i = 0; i < T.length; i++) { d[i] = i < r ? Math.min(d[2 * c - i], r - i) : 0; show(i < r ? `i 在右边界以内，对称点的半径是 ${d[2 * c - i]}，先取 min(${d[2 * c - i]}, ${r - i}) = ${d[i]}。` : "i 不在右边界以内，从 0 开始扩展。", 3, i); let g = 0; while (i - d[i] - 1 >= 0 && T[i - d[i] - 1] === T[i + d[i] + 1]) { d[i]++; g++; } if (g) show(`向两边扩展 ${g} 步，半径 ${d[i]}。`, 4, i, d[i]); if (i + d[i] > r) { c = i; r = i + d[i]; show(`右边界推进到 ${r}，中心改为 ${i}。`, 5, i); } if (d[i] > d[best]) best = i; }
      const a = (best - d[best]) / 2, x = s.slice(a, a + d[best]); snap(`最长回文是 ${x}，长 ${x.length}。`, 5, [arr([...s], {tone:q => q >= a && q < a + x.length ? "done" : ""})]); return x;
    }});
  demo("ac", {name:"AC 自动机", group:"J", inputs:[list2("w", "模式串", "he she his hers", 6, /^[a-z]{1,6}$/, "只用小写单词"), word("s", "文本", "ushers", 14, /^[a-z]+$/, "只用小写字母")],
    code:["把模式串建成前缀树", "按层求 fail：父亲的 fail 沿同一个字母走", "for c in 文本:", "    走不通就跳 fail，直到走得通或回到根", "    沿 fail 链收集所有到此结束的模式串"], legend:{cur:"当前状态", done:"单词结尾", plum:"fail 指针", cmp:"刚算出 fail"},
    run({w, s}, snap) {
      const root = {v:"·", kids:[], fail:null}, all = [], links = []; for (const x of new Set(w)) { let c = root; for (const ch of x) { let k = c.kids.find(z => z.v === ch); if (!k) { k = {v:ch, kids:[], p:c}; c.kids.push(k); c.kids.sort((p, q) => p.v < q.v ? -1 : 1); } c = k; } c.end = x; }
      const show = (say, ln, cur, hot, i) => snap(say, ln, [tree(root, {r:16, dy:54, tone:n => n === cur ? "cur" : n === hot ? "cmp" : n.end ? "done" : "", links}), ...(i === undefined ? [] : [arr([...s], {cw:38, ch:32, idx:false, tone:q => q === i ? "cur" : q < i ? "dim" : ""})])], out.length ? {命中:out.map(o => `${o[1]}@${o[0]}`).join(" ")} : {}); const out = []; show("先建前缀树。", 1, root);
      const q = [root]; while (q.length) { const n = q.shift(); for (const k of n.kids) { let f = n.fail; while (f && !f.kids.some(z => z.v === k.v)) f = f.fail; k.fail = f ? f.kids.find(z => z.v === k.v) : root; q.push(k); if (k.fail !== root) { links.push([k, k.fail, "plum", 1]); show(`这个 ${k.v} 的 fail 指向另一个 ${k.fail.v}：两条路径有相同的最长后缀。指回根的不画。`, 2, null, k); } } }
      let c = root; [...s].forEach((ch, i) => { let hop = 0; while (c !== root && !c.kids.some(z => z.v === ch)) { c = c.fail; hop++; } c = c.kids.find(z => z.v === ch) || root; const hit = []; for (let k = c; k; k = k.fail) if (k.end) hit.push(k.end); hit.forEach(x => out.push([i - x.length + 1, x])); show(`读到 ${ch}，${hop ? `跳了 ${hop} 次 fail，` : ""}${c === root ? "回到根" : `来到 ${c.v}`}。${hit.length ? `命中 ${hit.join("、")}。` : ""}`, hit.length ? [4, 5] : 4, c, null, i); });
      return out.map(o => o.join(":")).sort();
    }});

  /* ---------- K 动态规划 ---------- */
  demo("rob", {name:"打家劫舍", group:"K", inputs:[nums("a", "每家金额", "2 7 9 3 1 8", 11, 0)],
    code:["dp[i] = 前 i 家最多能拿多少", "dp[0] = 0；dp[1] = a[0]", "dp[i] = max(dp[i-1],          # 不拿第 i 家", "            dp[i-2] + a[i-1])  # 拿"], legend:{cur:"正在填", cmp:"来自这两格", done:"选中的房子"},
    run({a}, snap) {
      const n = a.length, d = Array(n + 1).fill(""); d[0] = 0; d[1] = a[0]; const show = (say, ln, i, ok = []) => snap(say, ln, [arr(a, {label:"金额", base:1, tone:k => ok.includes(k) ? "done" : k === i - 1 ? "cur" : ""}), arr(d, {label:"dp", tone:k => d[k] === "" ? "dim" : k === i ? "cur" : i > 1 && (k === i - 1 || k === i - 2) ? "cmp" : ""})]); show("没有房子是 0，只有一家就拿它。", 2, 1);
      for (let i = 2; i <= n; i++) { const x = d[i - 1], y = d[i - 2] + a[i - 1]; d[i] = Math.max(x, y); show(`第 ${i} 家：不拿得 ${x}，拿则 ${d[i - 2]} + ${a[i - 1]} = ${y}。取 ${d[i]}。`, [3, 4], i); }
      const ok = []; for (let i = n; i > 0;) if (i === 1 || d[i] !== d[i - 1]) { if (a[i - 1]) ok.push(i - 1); i -= 2; } else i--; show(`最多 ${d[n]}。从后往前看哪一步选了“拿”，可以还原方案。`, 1, -1, ok); return d[n];
    }});
  demo("knapsack", {name:"背包问题", group:"K", inputs:[nums("w", "重量", "2 3 4 5", 6, 1, 12, 1), nums("v", "价值", "3 4 5 8", 6, 1, 99, 1), num("c", "容量", 8, 1, 12), sel("m", "类型", [["01", "0-1 背包（每件一次）"], ["inf", "完全背包（不限次）"]])], check:({w, v}, bad) => w.length === v.length || bad("重量和价值的个数要一样"),
    code:["dp[i][j]: 前 i 件、容量 j 的最大价值", "放不下: dp[i][j] = dp[i-1][j]", "0-1:  max(不拿, dp[i-1][j-w] + v)", "完全: max(不拿, dp[i][j-w] + v)"], legend:{cur:"正在填", cmp:"不拿，来自上一行", blue:"拿，来自这一格", done:"最优方案经过"},
    run({w, v, c, m}, snap) {
      const n = w.length, d = Array.from({length:n + 1}, (_, i) => Array(c + 1).fill(i ? "" : 0)), show = (say, ln, f) => snap(say, ln, [grid(d, {col:d[0].map((_, j) => j), row:["无", ...w.map((x, i) => `重${x}值${v[i]}`)], hx:88, cw:Math.min(46, 520 / (c + 1)), tone:(i, j) => f[i + "," + j] || (d[i][j] === "" ? "dim" : "")})]); show("第 0 行没有物品，价值都是 0。", 1, {});
      for (let i = 1; i <= n; i++) for (let j = 0; j <= c; j++) { const no = d[i - 1][j], r = m === "01" ? i - 1 : i, k = j - w[i - 1]; if (k < 0) { d[i][j] = no; if (j === w[i - 1] - 1) show(`容量不超过 ${j} 时放不下重 ${w[i - 1]} 的，照抄上一行。`, 2, {[i + "," + j]:"cur", [i - 1 + "," + j]:"cmp"}); continue; } const yes = d[r][k] + v[i - 1]; d[i][j] = Math.max(no, yes); show(`容量 ${j}：不拿 ${no}，拿 ${d[r][k]} + ${v[i - 1]} = ${yes}，取 ${d[i][j]}。`, m === "01" ? 3 : 4, {[i + "," + j]:"cur", [i - 1 + "," + j]:"cmp", [r + "," + k]:"blue"}); }
      const f = {}, used = []; for (let i = n, j = c; i > 0;) { f[i + "," + j] = "done"; if (d[i][j] === d[i - 1][j]) i--; else { used.push(w[i - 1]); j -= w[i - 1]; if (m === "01") i--; } } show(`最大价值 ${d[n][c]}，拿了重量为 ${used.reverse().join("、") || "无"} 的物品。`, 1, f); return d[n][c];
    }});
  demo("lis", {name:"最长递增子序列", group:"K", inputs:[nums("a", "数组", "10 9 2 5 3 7 101 18 20", 12, -50, 200)],
    code:["tails = []      # tails[k]: 长 k+1 的递增子序列，末尾最小是几", "for x in a:", "    k = tails 里第一个 >= x 的位置（二分）", "    k 在末尾之后: 追加 x，长度加 1", "    否则: tails[k] = x，末尾变小"], legend:{cur:"当前的数", done:"刚写入 tails"},
    run({a}, snap) {
      const T = [], show = (say, ln, i, k) => snap(say, ln, [arr(a, {tone:q => q === i ? "cur" : q < i ? "dim" : ""}), arr(T.length ? T : [""], {label:"tails，始终递增", cw:56, tone:q => q === k ? "done" : ""})], {长度:T.length});
      a.forEach((x, i) => { let l = 0, r = T.length; while (l < r) { const m = l + r >> 1; if (T[m] < x) l = m + 1; else r = m; } const o = T[l]; T[l] = x; show(o === undefined ? `${x} 比所有末尾都大，能接在最长的后面，长度变成 ${T.length}。` : `把 tails[${l}] 从 ${o} 换成 ${x}。长度不变，但以后更容易接上。`, o === undefined ? 4 : 5, i, l); }); show(`最长 ${T.length}。注意 tails 本身不一定是原数组里的一个子序列。`, 1, a.length); return T.length;
    }});
  const pair = (A, B) => [low("s", "字符串 s", A, 9), low("q", "字符串 t", B, 11)];
  const table = (s, q, d, f, o = {}) => grid(d, {row:["空", ...s], col:["空", ...q], cw:Math.min(48, 560 / (q.length + 1)), tone:(i, j) => f[i + "," + j] || (d[i][j] === "" ? "dim" : ""), ...o});
  demo("lcs", {name:"最长公共子序列", group:"K", inputs:pair("abcbdab", "bdcaba"),
    code:["dp[i][j]: s 前 i 个与 t 前 j 个的 LCS 长度", "s[i] == t[j]: dp[i-1][j-1] + 1", "不相等: max(dp[i-1][j], dp[i][j-1])", "从右下角往回走，斜着走的格子就是公共字符"], legend:{cur:"正在填", cmp:"来自这里", done:"回溯路径"},
    run({s, q}, snap) {
      const n = s.length, m = q.length, d = Array.from({length:n + 1}, (_, i) => Array(m + 1).fill("").map((x, j) => i && j ? "" : 0)), show = (say, ln, f = {}) => snap(say, ln, [table(s, q, d, f)]); show("有一个是空串，长度就是 0。", 1);
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const e = s[i - 1] === q[j - 1]; d[i][j] = e ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]); show(e ? `两个都是 ${s[i - 1]}，左上角加 1，得 ${d[i][j]}。` : `${s[i - 1]} ≠ ${q[j - 1]}，取上方和左方较大的 ${d[i][j]}。`, e ? 2 : 3, {[i + "," + j]:"cur", ...(e ? {[i - 1 + "," + (j - 1)]:"cmp"} : {[i - 1 + "," + j]:"cmp", [i + "," + (j - 1)]:"cmp"})}); }
      const f = {}; let r = ""; for (let i = n, j = m; i && j;) { f[i + "," + j] = "done"; if (s[i - 1] === q[j - 1]) { r = s[i - 1] + r; f[i + "," + j] = "cur"; i--; j--; } else if (d[i - 1][j] >= d[i][j - 1]) i--; else j--; } show(`往回走，深色格子是斜着走的那几步，得到 ${r || "空串"}，长 ${d[n][m]}。`, 4, f); return [d[n][m], r];
    }});
  demo("edit", {name:"编辑距离", group:"K", inputs:pair("horse", "ros"),
    code:["dp[i][j]: s 前 i 个变成 t 前 j 个的最少步数", "相等: dp[i-1][j-1]", "不等: 1 + min(", "    dp[i-1][j-1] 替换,", "    dp[i-1][j] 删除, dp[i][j-1] 插入)"], legend:{cur:"正在填", cmp:"三个来源", done:"一种最优做法"},
    run({s, q}, snap) {
      const n = s.length, m = q.length, d = Array.from({length:n + 1}, (_, i) => Array(m + 1).fill("").map((x, j) => i ? (j ? "" : i) : j)), show = (say, ln, f = {}) => snap(say, ln, [table(s, q, d, f)]); show("变成空串要全部删除，从空串开始要全部插入。", 1);
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const e = s[i - 1] === q[j - 1], [x, y, z] = [d[i - 1][j - 1], d[i - 1][j], d[i][j - 1]]; d[i][j] = e ? x : 1 + Math.min(x, y, z); show(e ? `都是 ${s[i - 1]}，不用动，沿用左上角的 ${x}。` : `替换 ${x}、删除 ${y}、插入 ${z}，最小的再加 1，得 ${d[i][j]}。`, e ? 2 : [3, 4, 5], {[i + "," + j]:"cur", [i - 1 + "," + (j - 1)]:"cmp", ...(e ? {} : {[i - 1 + "," + j]:"cmp", [i + "," + (j - 1)]:"cmp"})}); }
      const f = {"0,0":"done"}, L = []; for (let i = n, j = m; i || j;) { f[i + "," + j] = "done"; if (i && j && s[i - 1] === q[j - 1]) { i--; j--; } else if (i && j && d[i][j] === d[i - 1][j - 1] + 1) { L.unshift(`${s[i - 1]} 换成 ${q[j - 1]}`); i--; j--; } else if (i && d[i][j] === d[i - 1][j] + 1) { L.unshift(`删 ${s[i - 1]}`); i--; } else { L.unshift(`插 ${q[j - 1]}`); j--; } } show(`最少 ${d[n][m]} 步${L.length ? "：" + L.join("，") : ""}。`, 1, f); return d[n][m];
    }});
  demo("interval", {name:"区间 DP：戳气球", group:"K", inputs:[nums("a", "气球", "3 1 5 8", 6, 1, 20, 1)],
    code:["两端各补一个 1", "dp[i][j]: 戳光 (i, j) 之间的最大得分", "for 长度 从小到大:", "    k 是 (i, j) 里最后一个戳的", "    dp[i][k] + dp[k][j] + a[i]*a[k]*a[j]"], legend:{cur:"正在填", cmp:"左右两段", done:"最后戳的气球"},
    run({a}, snap) {
      const b = [1, ...a, 1], n = b.length, d = b.map((_, i) => b.map((_, j) => j < i ? null : j - i < 2 ? 0 : "")), show = (say, ln, f = {}, g = {}) => snap(say, ln, [arr(b, {tone:q => g[q]}), grid(d, {row:b.map((_, i) => i), col:b.map((_, i) => i), cw:58, tone:(i, j) => f[i + "," + j] || (d[i][j] === null || d[i][j] === "" ? "dim" : "")})]); show("相邻的两格之间没有气球，得分是 0。", 1);
      for (let L = 2; L < n; L++) for (let i = 0; i + L < n; i++) { const j = i + L; let best = -1, bk = 0; for (let k = i + 1; k < j; k++) { const x = d[i][k] + d[k][j] + b[i] * b[k] * b[j]; if (x > best) { best = x; bk = k; } } d[i][j] = best; show(`(${i}, ${j}) 之间最后戳 ${b[bk]}：${d[i][bk]} + ${d[bk][j]} + ${b[i]}×${b[bk]}×${b[j]} = ${best}。`, [4, 5], {[i + "," + j]:"cur", [i + "," + bk]:"cmp", [bk + "," + j]:"cmp"}, {[i]:"blue", [j]:"blue", [bk]:"done"}); }
      show(`全部戳完最多 ${d[0][n - 1]}。`, 2, {["0," + (n - 1)]:"cur"}); return d[0][n - 1];
    }});
  demo("tsp", {name:"状态压缩：旅行商", group:"K", inputs:[num("n", "城市数", 4, 3, 5), num("z", "地图编号", 1, 1, 9)],
    code:["dp[S][v]: 去过集合 S、现在在 v 的最短路", "dp[{0}][0] = 0", "for S 从小到大, v in S, u 不在 S:", "    dp[S+u][u] = min(dp[S][v] + d[v][u])", "答案: min(dp[全部][v] + d[v][0])"], legend:{cur:"刚更新", cmp:"来自这里", done:"最优回路经过"},
    run({n, z}, snap) {
      const w = (i, j) => i === j ? 0 : 2 + ((Math.min(i, j) * 7 + Math.max(i, j) * 5 + z * 3 + i * j) % 9), G = Array.from({length:n}, (_, i) => Array.from({length:n}, (_, j) => w(i, j))), N = 1 << n, d = Array.from({length:N}, () => Array(n).fill(Infinity)), pre = {}; d[1][0] = 0; const rows = [...Array(N).keys()].filter(s => s & 1), name = s => s.toString(2).padStart(n, "0");
      const show = (say, ln, f = {}) => snap(say, ln, [grid(G, {label:"城市之间的距离", row:G.map((_, i) => i), col:G.map((_, i) => i), cw:44, ch:26}), grid(rows.map(s => d[s]), {label:"dp，行是去过的集合（最右一位是 0 号城市）", row:rows.map(name), hx:60, col:G.map((_, i) => i), cw:58, ch:n > 4 ? 23 : 28, tone:(r, v) => f[rows[r] + "," + v] || (d[rows[r]][v] === Infinity ? "dim" : "")})]); show("从 0 号城市出发，集合里只有它。", 2);
      for (const s of rows) for (let u = 1; u < n; u++) if (!(s >> u & 1)) { let b = Infinity, bv = -1; for (let v = 0; v < n; v++) if (d[s][v] + G[v][u] < b) { b = d[s][v] + G[v][u]; bv = v; } const q = s | 1 << u; if (b < d[q][u]) { d[q][u] = b; pre[q + "," + u] = [s, bv]; show(`去过 ${name(s)}，从 ${bv} 去 ${u}：${d[s][bv]} + ${G[bv][u]} = ${b}。`, 4, {[q + "," + u]:"cur", [s + "," + bv]:"cmp"}); } }
      let b = Infinity, e = 0; for (let v = 1; v < n; v++) if (d[N - 1][v] + G[v][0] < b) { b = d[N - 1][v] + G[v][0]; e = v; } const f = {}, path = [0]; for (let c = [N - 1, e]; c; c = pre[c.join()]) { f[c.join()] = "done"; path.unshift(c[1]); } show(`最短回路长 ${b}：${path.join(" → ")}。`, 5, f); return [b, G];
    }});
  demo("stock", {name:"股票：持有与不持有", group:"K", inputs:[nums("a", "每天价格", "7 1 5 3 6 4", 11, 0, 99), sel("m", "规则", [["many", "不限次数"], ["cool", "卖出后冷冻一天"], ["one", "只能买卖一次"]])],
    code:["hold = -a[0]；free = 0", "for 价格 p:", "    hold = max(hold, 买入前的钱 - p)", "    free = max(free, hold + p)", "返回 free"], legend:{cur:"今天", done:"这一格是新高"},
    run({a, m}, snap) {
      const n = a.length, H = Array(n).fill(""), F = Array(n).fill(""), show = (say, ln, i) => snap(say, ln, [bars(a, {H:90, tone:k => k === i ? "cur" : ""}), grid([H, F], {row:["持有", "空手"], hx:52, cw:Math.min(50, 540 / n), tone:(r, k) => k === i ? "cur" : k > i ? "dim" : ""})], {持有:H[i], 空手:F[i]}); H[0] = -a[0]; F[0] = 0; show(`第 0 天：买入则手里的钱是 −${a[0]}，不买是 0。`, 1, 0);
      for (let i = 1; i < n; i++) { const b = m === "one" ? 0 : m === "cool" ? (i > 1 ? F[i - 2] : 0) : F[i - 1]; H[i] = Math.max(H[i - 1], b - a[i]); F[i] = Math.max(F[i - 1], H[i - 1] + a[i]); show(`持有 = max(${H[i - 1]}, ${b} − ${a[i]}) = ${H[i]}；空手 = max(${F[i - 1]}, ${H[i - 1]} + ${a[i]}) = ${F[i]}。`, [3, 4], i); }
      return F[n - 1];
    }});
  demo("kadane", {name:"最大子数组和", group:"K", inputs:[nums("a", "数组", "-2 1 -3 4 -1 2 1 -5 4", 12, -50, 50, 1)],
    code:["cur = best = a[0]", "for x in a[1:]:", "    cur = max(x, cur + x)   # 接上，还是重新开始", "    best = max(best, cur)"], legend:{blue:"当前这一段", cur:"当前的数", done:"目前最好的一段"},
    run({a}, snap) {
      let c = a[0], b = a[0], s = 0, B = [0, 0]; const show = (say, ln, i) => snap(say, ln, [arr(a, {label:"以当前位置结尾的最好一段", tone:k => k === i ? "cur" : k >= s && k < i ? "blue" : ""}), arr(a, {label:"目前最好的一段", idx:false, tone:k => k >= B[0] && k <= B[1] ? "done" : ""})], {cur:c, best:b}); show(`从 ${a[0]} 开始。`, 1, 0);
      for (let i = 1; i < a.length; i++) { const x = a[i], re = c < 0; if (re) { c = x; s = i; } else c += x; if (c > b) { b = c; B = [s, i]; } show(re ? `前面的和是负的，带着只会拖累，从 ${x} 重新开始。` : `前面的和不是负的，接上，cur = ${c}。`, [3, 4], i); } return b;
    }});
  demo("treerob", {name:"树形 DP：二叉树上的打家劫舍", group:"K", inputs:[list2("a", "按层写，# 表示空", "3 4 5 1 3 # 1", 15, /^(#|\d{1,2})$/, "只写非负整数或 #")],
    code:["f(n) 返回 (拿 n, 不拿 n) 两个最大值", "    L = f(n.left)；R = f(n.right)", "    拿   = n.v + L.不拿 + R.不拿", "    不拿 = max(L) + max(R)"], legend:{cur:"正在算", done:"已经算好"},
    run({a}, snap) {
      a[0] !== "#" || fail("根不能为空"); const root = {v:+a[0]}, q = [root]; let i = 1; while (i < a.length) { const n = q.shift() || fail("多出来的结点没有父结点"); for (const k of ["left", "right"]) if (i < a.length) { const x = a[i++]; if (x !== "#") q.push(n[k] = {v:+x}); } }
      const show = (say, ln, cur) => snap(say, ln, [tree(root, {binary:1, dx:58, dy:64, tone:n => n === cur ? "cur" : n.f ? "done" : "", sub:n => n.f ? `拿${n.f[0]} 不${n.f[1]}` : ""})]); show("从叶子往上算，每个结点交回两个数。", 1);
      const go = n => { if (!n) return [0, 0]; const L = go(n.left), R = go(n.right); n.f = [n.v + L[1] + R[1], Math.max(...L) + Math.max(...R)]; show(`${n.v}：拿 = ${n.v} + ${L[1]} + ${R[1]} = ${n.f[0]}，不拿 = ${Math.max(...L)} + ${Math.max(...R)} = ${n.f[1]}。`, [3, 4], n); return n.f; }; return Math.max(...go(root));
    }});

  /* ---------- L ---------- */
  demo("subset", {name:"回溯：全排列与子集", group:"L", inputs:[list2("a", "元素", "1 2 3", 4, /^\w$/, "每个元素写一个字符"), sel("m", "求", [["perm", "全排列"], ["sub", "子集"]])], check:({a}, bad) => new Set(a).size === a.length || bad("元素不要重复"),
    code:["def dfs(路径):", "    满足条件: 记录一份路径的拷贝", "    for x in 还能选的:", "        路径.append(x)       # 做选择", "        dfs(路径)", "        路径.pop()          # 撤销"], legend:{cur:"当前位置", done:"记录过的答案", cmp:"在当前路径上"},
    run({a, m}, snap) {
      const root = {v:"起点", kids:[]}, path = [], out = [], on = [root], show = (say, ln) => snap(say, ln, [tree(root, {r:a.length > 3 ? 11 : 17, dy:52, tone:n => n === on.at(-1) ? "cur" : on.includes(n) ? "cmp" : n.hit ? "done" : ""}), chips("路径", path), note(`已记录 ${out.length} 个${out.length ? "，最近是 " + (out.at(-1) || "空集") : ""}`)]);
      const go = (n, k) => { if (m === "sub" || path.length === a.length) { out.push(path.join("")); n.hit = true; show(`记录 {${path.join(", ")}}。`, 2); } a.forEach((x, i) => { if (m === "perm" ? path.includes(x) : i < k) return; const c = {v:x, kids:[]}; n.kids.push(c); path.push(x); on.push(c); show(`选 ${x}。`, 4); go(c, i + 1); path.pop(); on.pop(); show(`撤销 ${x}，回到上一层。`, 6); }); }; go(root, 0); return out;
    }});
  demo("queens", {name:"N 皇后", group:"L", inputs:[num("n", "N", 5, 4, 6), sel("m", "目标", [["one", "找到一个就停"], ["all", "找出全部（N 取 4 或 5）"]])], check:({n, m}, bad) => m === "one" || n < 6 || bad("找全部时步数很多，N 请取 4 或 5"),
    code:["def put(r):", "    if r == n: 记录答案", "    for c in 每一列:", "        if 列、两条斜线都没占用:", "            放下，put(r+1)，再拿走"], legend:{cur:"刚放下", done:"已放好", bad:"冲突", dim:"被攻击"},
    run({n, m}, snap) {
      const q = []; let k = 0, tries = 0; const hit = (r, c) => q.some((x, i) => x === c || Math.abs(x - c) === r - i), show = (say, ln, r, c, tn) => snap(say, ln, [grid(Array.from({length:n}, (_, i) => Array.from({length:n}, (_, j) => q[i] === j ? "♛" : i === r && j === c ? "×" : "")), {cw:44, ch:44, size:26, tone:(i, j) => i === r && j === c ? tn : q[i] === j ? "done" : i >= q.length && hit(i, j) ? "dim" : ""})], {尝试:tries, 答案数:k});
      const go = r => { if (r === n) { k++; show(`第 ${k} 个答案：各行的列号是 ${q.join("、")}。`, 2); return m === "one"; } for (let c = 0; c < n; c++) { tries++; if (hit(r, c)) { m === "one" && n < 6 && show(`第 ${r} 行第 ${c} 列会被攻击。`, 4, r, c, "bad"); continue; } q.push(c); show(`第 ${r} 行放在第 ${c} 列。`, 5, r, c, "cur"); if (go(r + 1)) return true; q.pop(); show(`第 ${r} 行第 ${c} 列走不通或已数完，拿走。`, 5, r, c, "cmp"); } return false; }; go(0); return m === "one" ? [...q] : k;
    }});
  demo("schedule", {name:"区间调度", group:"L", inputs:[list2("a", "活动（开始-结束）", "1-4 3-5 0-6 5-7 3-9 6-10 8-11 12-14", 10, /^\d{1,2}-\d{1,2}$/, "写成 1-4"), sel("k", "按什么排序", [["end", "结束早的优先"], ["start", "开始早的优先"], ["len", "时间短的优先"]])], check:({a}, bad) => a.every(x => { const [l, r] = x.split("-").map(Number); return l < r && r <= 24; }) || bad("要求 开始 < 结束 ≤ 24"),
    code:["按结束时间排序", "last = -∞", "for (l, r) in 活动:", "    if l >= last: 选它，last = r", "    else: 与已选的冲突，跳过"], legend:{cur:"正在看", done:"已选", dim:"冲突"},
    run({a, k}, snap) {
      const L = a.map(x => x.split("-").map(Number)), key = {end:x => x[1], start:x => x[0], len:x => x[1] - x[0]}[k]; L.sort((x, y) => key(x) - key(y) || x[1] - y[1]); const st = [], top = Math.max(...L.map(x => x[1])), u = 540 / top, pick = [];
      const show = (say, ln, i) => snap(say, ln, [raw(600, L.length * 27 + 24, L.map((x, j) => rect(30 + x[0] * u, j * 27 + 2, (x[1] - x[0]) * u, 22, j === i && !st[j] ? "cur" : st[j]) + t(30 + (x[0] + x[1]) / 2 * u, j * 27 + 18, x.join("–"), {size:13, fill:tone(j === i && !st[j] ? "cur" : st[j])[2]})).join("") + Array.from({length:top + 1}, (_, h) => h % 2 ? "" : t(30 + h * u, L.length * 27 + 18, h, {size:12, fill:SOFT})).join(""))], {已选:pick.length}); show(`先按${{end:"结束时间", start:"开始时间", len:"时长"}[k]}排好。${k === "end" ? "" : "这种排法不保证最优，和“结束早的优先”对比看看。"}`, 1);
      L.forEach((x, i) => { const ok = pick.every(p => x[0] >= p[1] || x[1] <= p[0]); if (ok) pick.push(x); st[i] = ok ? "done" : "dim"; show(ok ? `${x.join("–")} 不冲突，选它。` : `${x.join("–")} 与已选的重叠，跳过。`, ok ? 4 : 5, i); }); show(`选了 ${pick.length} 个活动。`, 3); return pick.length;
    }});
  demo("huffman", {name:"哈夫曼编码", group:"L", inputs:[word("s", "文本", "abracadabra", 24, /^[a-z]+$/, "只用小写字母")], check:({s}, bad) => new Set(s).size > 1 && new Set(s).size < 10 || bad("请用 2 到 9 种不同的字母"),
    code:["每个字符一棵单结点树，按频次进小根堆", "while 堆里多于一棵:", "    取出频次最小的两棵，合成一棵放回", "左边记 0，右边记 1，根到叶子就是编码"], legend:{cur:"刚合成", done:"字符"},
    run({s}, snap) {
      const c = {}; for (const x of s) c[x] = (c[x] || 0) + 1; let h = Object.entries(c).map(([v, n]) => ({v, n, k:v, kids:[]})), id = 0; const sort = () => h.sort((x, y) => x.n - y.n || (x.k < y.k ? -1 : 1)); sort();
      const text = n => n.kids.length ? n.n : n.v, show = (say, ln, hot, lab) => { const v = h.map(r => tree(r, {r:16, dy:50, text, sub:n => n.kids.length ? "" : n.n, tone:n => n === hot ? "cur" : n.kids.length ? "" : "done", edge:(p, k) => lab ? {text:p.kids[0] === k ? 0 : 1} : null})); let x = 0, H = 0, b = ""; h.forEach((r, i) => { const w = (function lf(n) { return n.kids.length ? n.kids.reduce((z, k) => z + lf(k), 0) : 44; })(r) + 16; b += `<g transform="translate(${x - (640 - w) / 2} 0)">${v[i].body}</g>`; x += w; H = Math.max(H, v[i].h); }); snap(say, ln, [raw(x, H, b), ...(lab ? [chips("编码", lab)] : [])]); }; show("统计频次，小的在前。", 1);
      while (h.length > 1) { const [x, y] = h.splice(0, 2), z = {n:x.n + y.n, k:"~" + String(id++).padStart(2, "0"), kids:[x, y]}; h.push(z); sort(); show(`最小的两棵是 ${x.n} 和 ${y.n}，合成 ${z.n}。`, 3, z); }
      const code = {}; (function w(n, p) { if (!n.kids.length) code[n.v] = p; else n.kids.forEach((k, i) => w(k, p + i)); })(h[0], ""); const bits = [...s].reduce((z, x) => z + code[x].length, 0), fix = Math.ceil(Math.log2(Object.keys(c).length)) * s.length; show(`总长 ${bits} 位。等长编码要 ${fix} 位。没有哪个编码是另一个的前缀，所以能直接解码。`, 4, null, Object.entries(code).sort().map(([k, v]) => `${k} ${v}`)); return [bits, code];
    }});
  demo("bits", {name:"位运算", group:"L", inputs:[sel("m", "做什么", [["single", "只出现一次的数"], ["count", "数 1 的个数"], ["sub", "枚举子集"]]), nums("a", "数（数个数和枚举只用第一个）", "13 7 13 9 7", 9, 0, 63, 1)], check:({m, a}, bad) => m !== "sub" || a[0].toString(2).replace(/0/g, "").length <= 4 || bad("枚举子集时，第一个数的二进制里最多有 4 个 1"),
    code:["x ^ x = 0，x ^ 0 = x：成对的全部抵消", "x & (x-1): 去掉最低位的 1", "x & -x: 只留最低位的 1", "s = (s-1) & m: 依次列出 m 的子集"], legend:{done:"这一位是 1", cur:"结果里的 1"},
    run({m, a}, snap) {
      const B = 6, r = [], row = (n, v) => r.push([n, v]), show = (say, ln) => snap(say, ln, [grid(r.slice(-7).map(([n, v]) => [...v.toString(2).padStart(B, "0")]), {row:r.slice(-7).map(x => x[0]), hx:130, col:[32, 16, 8, 4, 2, 1], cw:56, tone:(i, j) => r.slice(-7)[i][1] >> B - 1 - j & 1 ? (i === Math.min(r.length, 7) - 1 ? "cur" : "done") : "dim"})]);
      if (m === "single") { let x = 0; row("x = 0", 0); show("从 0 开始，把所有数异或起来。", 1); for (const v of a) { x ^= v; row("异或 " + v, x); show(`异或 ${v}，得 ${x}。`, 1); } return x; }
      if (m === "count") { let x = a[0], c = 0; row("x = " + x, x); show("每次去掉最低位的 1，去几次就有几个。", 2); while (x) { x &= x - 1; c++; row(`第 ${c} 次后`, x); show(`x & (x−1) = ${x}。`, 2); } return c; }
      const M = a[0], out = []; row("m = " + M, M); show("从 m 开始，每次减 1 再与 m 相与。", 4); for (let s = M; ; s = s - 1 & M) { out.push(s); row("子集 " + s, s); show(`得到子集 ${s}。`, 4); if (!s) break; } return out;
    }});
  const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1831565813 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  demo("reservoir", {name:"蓄水池抽样", group:"L", inputs:[num("n", "数据个数", 10, 4, 14), num("k", "抽几个", 3, 1, 5), num("seed", "随机种子", 1, 1, 99)], check:({n, k}, bad) => k < n || bad("抽取个数要小于数据个数"),
    code:["前 k 个直接放进池子", "for 第 i 个数 (i > k):", "    j = 1 到 i 的随机整数", "    if j <= k: 用它替换池中第 j 个"], legend:{cur:"刚读到", done:"在池子里", bad:"被换掉"},
    run({n, k, seed}, snap) {
      const R = rnd(seed * 7919), p = [], show = (say, ln, i, at) => snap(say, ln, [arr(Array.from({length:n}, (_, q) => q + 1), {idx:false, label:"数据流", tone:q => q + 1 === i ? "cur" : p.includes(q + 1) ? "done" : q + 1 < i ? "" : "dim"}), arr(p, {label:"池子", base:1, cw:56, tone:q => q === at ? "cur" : "done"})], {每个数留下的概率:i ? `${Math.min(k, i)}/${i}` : ""}); for (let i = 1; i <= k; i++) p.push(i); show(`前 ${k} 个先放满。`, 1, k);
      for (let i = k + 1; i <= n; i++) { const j = 1 + Math.floor(R() * i); if (j <= k) { const o = p[j - 1]; p[j - 1] = i; show(`抽到 j = ${j} ≤ ${k}，${i} 换掉 ${o}。`, 4, i, j - 1); } else show(`抽到 j = ${j} > ${k}，${i} 不要。`, 3, i); } return p;
    }});
  demo("shuffle", {name:"洗牌算法", group:"L", inputs:[num("n", "张数", 7, 3, 12), num("seed", "随机种子", 3, 1, 99)],
    code:["for i = n-1 … 1:", "    j = 0 到 i 的随机整数", "    交换 a[i], a[j]"], legend:{cur:"被交换的两张", done:"位置已定"},
    run({n, seed}, snap) { const R = rnd(seed * 104729), a = Array.from({length:n}, (_, i) => i + 1), show = (say, ln, i, f = []) => snap(say, ln, [arr(a, {tone:q => f.includes(q) ? "cur" : q >= i ? "done" : ""})]); show("从最后一张开始。", 1, n); for (let i = n - 1; i; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; show(j === i ? `在 0 到 ${i} 里抽到 ${j}，和自己交换，也就是不动。` : `在 0 到 ${i} 里抽到 ${j}，交换。下标 ${i} 定下来了。`, [2, 3], i, [i, j]); } show("每种排列出现的机会相等。", 1, 0); return a; }});
})(Algo);


window.Algo = Algo;
})();
(() => {
  "use strict";
  const C = window.COURSE, main = document.getElementById("main");
  if (!C) { main.textContent = "课程数据没有载入，请确认 data 文件夹完整。"; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const lessons = new Map(C.lessons.map((l, i) => [l.code, Object.assign(l, {i})]));
  const chapters = new Map(C.chapters.map(c => [c.code, c]));
  const tasks = new Map(), homeOf = {}, order = [];
  for (const l of C.lessons) {
    l.tasks.forEach((t, i) => tasks.set(l.code + "." + (i + 1), {...t, l, n:i + 1}));
    for (const b of l.blocks) if (b.t === "demo" && !homeOf[b.id]) { homeOf[b.id] = l; order.push(b.id); }
  }
  const problems = new Map();
  for (const l of C.lessons) l.lc.forEach((ids, later) => ids.forEach(n => { const p = problems.get(n) || {n, in:[], later:1}; p.in.push(l.code); p.later = Math.min(p.later, later); problems.set(n, p); }));

  // 浏览器禁用存储时仍可练习，只是不保留记录。
  const KEY = "prismind." + C.id + ".v1";
  const state = {done:{}, notes:{}, quiz:{}, lc:{}, last:"", lang:"py", pace:"900"};
  let memoryOnly = false;
  const isMap = v => v && typeof v === "object" && !Array.isArray(v);
  const read = k => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return isMap(v) ? v : {}; } catch { return {}; } };
  Object.assign(state, read(KEY));
  for (const k of ["done", "notes", "quiz", "lc"]) if (!isMap(state[k])) state[k] = {};
  if (!lessons.has(state.last)) state.last = "";
  if (state.lang !== "cpp") state.lang = "py";
  const PACES = [["1700", "慢"], ["900", "中"], ["380", "快"]];
  if (!PACES.some(p => p[0] === state.pace)) state.pace = "900";
  for (const [key, r] of Object.entries(state.quiz)) {
    const t = tasks.get(key), ok = v => Array.isArray(v) && v.every(i => Number.isInteger(i) && i >= 0 && i < t.options.length);
    if (!t || !r || !ok(r.picks) || !ok(r.first) || !ok(r.last)) delete state.quiz[key];
  }
  function save(message) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); memoryOnly = false; }
    catch { memoryOnly = true; }
    const status = document.getElementById("note-status");
    if (status && message) status.textContent = memoryOnly ? "仅当前页可用" : message;
    const warning = document.getElementById("storage-note");
    if (warning) warning.hidden = !memoryOnly;
  }
  const letter = i => "ABCDE"[i], letters = ids => ids.map(letter).join("、");
  const blank = {picks:[], sent:false, first:[], last:[]};
  const record = key => state.quiz[key] || blank;
  const right = (t, picks) => t.options.every(([, good], i) => picks.includes(i) === !!good);
  const keysOf = l => l.tasks.map((t, i) => l.code + "." + (i + 1));
  function standing(l) {
    const keys = keysOf(l), sent = keys.filter(k => record(k).last.length);
    if (sent.some(k => !right(tasks.get(k), record(k).last))) return "待订正";
    return sent.length === keys.length ? "已答对" : sent.length ? `${sent.length} / ${keys.length}` : "";
  }
  const row = l => `<li><a href="#lesson/${l.code}"><b>${l.code}</b><span>${l.title}</span><span class="ok">${state.done[l.code] ? "已学" : standing(l)}</span></a></li>`;
  const crumb = (...items) => `<div class="crumb"><a href="#home">${C.title}</a>${items.map(x => `<span aria-hidden="true">/</span>${x}`).join("")}</div>`;

  function reviewList() {
    const sent = [...tasks.keys()].filter(k => record(k).last.length), wrong = sent.filter(k => !right(tasks.get(k), record(k).last));
    if (!sent.length) return "";
    return `<details class="review" ${wrong.length ? "open" : ""}><summary>点选练习　${sent.length} / ${tasks.size} 已提交${wrong.length ? `　待订正 ${wrong.length}` : ""}</summary>
      ${wrong.length ? `<ul>${wrong.map(k => { const t = tasks.get(k); return `<li><a href="#lesson/${t.l.code}/q${t.n}"><b>${t.l.code}</b> ${t.l.title}<small>第 ${t.n} 题</small></a></li>`; }).join("")}</ul>` : "<p>提交过的题都答对了。</p>"}</details>`;
  }
  function home(at) {
    const next = lessons.get(state.last) || C.lessons[0], done = C.lessons.filter(l => state.done[l.code]).length;
    return {tone:"Pine", title:"", focus:at ? "ch" + at : "", html:`<section class="cover"><div><h1>${C.title}</h1><p class="sub">${C.subtitle}</p><p>${C.intro}</p>
      <p class="facts">${C.facts}${done ? `，已学 ${done} 课` : ""}</p>
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头开始"}　${next.title}</a><a href="#bench">打开演示台</a></div></div>
      <figure><img src="${C.cover}" width="${C.coverSize[0]}" height="${C.coverSize[1]}" alt="${esc(C.coverAlt)}"></figure></section>
      ${reviewList()}
      <p class="lead">${C.lead}</p>
      ${C.chapters.map(c => `<section class="chapter" data-tone="${c.tone}" id="ch${c.code}" tabindex="-1"><div><h2>${c.title}</h2><p class="deck">${c.deck}</p></div>
        <ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol></section>`).join("")}
      `};
  }

  /* ---------- 演示播放器 ---------- */
  const players = new Map();
  const stop = p => { clearInterval(p.timer); p.timer = 0; };
  const stopAll = () => { for (const p of players.values()) stop(p); };
  function field(p, f) {
    const id = `in-${p.key}-${f.k}`, v = p.given[f.k] ?? f.v;
    if (f.type === "sel") return `<label for="${id}">${f.label}<select id="${id}" name="${f.k}">${f.options.map(([a, b]) => `<option value="${esc(a)}"${a === v ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></label>`;
    return `<label for="${id}"${f.type === "num" ? ' class="short"' : ""}>${f.label}<input id="${id}" name="${f.k}" value="${esc(v)}" autocomplete="off" spellcheck="false" aria-describedby="err-${p.key}"${f.type === "num" ? ' inputmode="numeric"' : ""}></label>`;
  }
  function player(id, title, base, key, level = "h2") {
    const d = Algo.D[id], p = {id, d, key, base, given:{...base}, i:0, timer:0};
    p.run = Algo.play(id, p.given);
    players.set(key, p);
    const random = d.inputs.some(f => f.type === "nums");
    return `<section class="lab player" id="demo-${key}" data-player="${key}" aria-labelledby="dt-${key}" tabindex="-1">
      <${level} id="dt-${key}">${title || d.name}</${level}>
      ${d.inputs.length ? `<form class="feed" novalidate><div class="fields">${d.inputs.map(f => field(p, f)).join("")}</div><div class="feed-acts"><button type="submit">应用</button>${random ? '<button type="button" data-do="random">换一组</button>' : ""}<button type="button" data-do="reset">还原</button></div><p class="err" id="err-${key}" role="alert"></p></form>` : ""}
      <div class="screen" tabindex="0" role="group" aria-label="${esc(d.name)}，按左右方向键逐步查看"></div>
      <p class="now" role="status"></p>
      <div class="keys"><button type="button" data-do="first">开头</button><button type="button" data-do="back">上一步</button><button type="button" data-do="play" class="main">播放</button><button type="button" data-do="next">下一步</button><button type="button" data-do="last">结尾</button>
        <label class="pace">速度<select data-pace>${PACES.map(([v, n]) => `<option value="${v}"${v === state.pace ? " selected" : ""}>${n}</option>`).join("")}</select></label></div>
      <input class="bar" type="range" min="1" max="${p.run.frames.length}" value="1" aria-label="第几步">
      <div class="both"><ol class="pseudo" aria-label="步骤">${d.code.map(c => `<li><code>${esc(c)}</code></li>`).join("")}</ol><div class="watch"><dl class="vars"></dl>
      ${Object.keys(d.legend).length ? `<ul class="legend" aria-label="图例">${Object.entries(d.legend).map(([t, n]) => `<li><i style="background:${Algo.TONE[t][0]};border-color:${Algo.TONE[t][1]}"></i>${esc(n)}</li>`).join("")}</ul>` : ""}</div></div></section>`;
  }
  // 窄屏上裁掉舞台两侧的空白，字会大一些。所有帧合在一起量，播放时画面不会左右跳。
  function frameBox(p, screen) {
    if (p.view && p.view.run === p.run) return p.view.box;
    const {W, H, frames} = p.run, probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:0;height:0;overflow:hidden";
    probe.innerHTML = `<svg width="${W}" height="${H}"><g>${frames.map((_, i) => p.run.svg(i).replace(/^<svg[^>]*>\s*<rect[^>]*\/?>(?:<\/rect>)?/, "").replace(/<\/svg>$/, "")).join("")}</g></svg>`;
    screen.append(probe);
    const b = probe.querySelector("g").getBBox(), w = Math.min(W, Math.max(b.width + 24, 330)), x = Math.max(0, Math.min(W - w, b.x + b.width / 2 - w / 2));
    probe.remove();
    p.view = {run:p.run, box:`${x.toFixed(1)} 0 ${w.toFixed(1)} ${H}`};
    return p.view.box;
  }
  const boxOf = p => document.getElementById("demo-" + p.key);
  function show(p, i) {
    const box = boxOf(p), n = p.run.frames.length;
    if (!box) { stop(p); return; }
    p.i = Math.max(0, Math.min(n - 1, i));
    const f = p.run.frames[p.i], q = s => box.querySelector(s);
    const stage = q(".screen"), crop = stage.clientWidth < 560 ? frameBox(p, stage) : "";
    stage.innerHTML = p.run.svg(p.i);
    if (crop) stage.firstElementChild.setAttribute("viewBox", crop);
    q(".now").setAttribute("aria-live", p.timer ? "off" : "polite");
    q(".now").innerHTML = `<b>${p.i + 1} / ${n}</b>${esc(f.say)}`;
    q(".bar").max = n; q(".bar").value = p.i + 1;
    q(".bar").setAttribute("aria-valuetext", `第 ${p.i + 1} 步，共 ${n} 步`);
    box.querySelectorAll(".pseudo li").forEach((li, k) => li.classList.toggle("on", f.line.includes(k + 1)));
    q(".vars").innerHTML = Object.entries(f.vars).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    for (const [name, off] of [["first", p.i === 0], ["back", p.i === 0], ["next", p.i === n - 1], ["last", p.i === n - 1]]) q(`[data-do=${name}]`).setAttribute("aria-disabled", off);
    if (p.i === n - 1) stop(p);
    q("[data-do=play]").textContent = p.timer ? "暂停" : p.i === n - 1 ? "重播" : "播放";
  }
  function toggle(p) {
    if (p.timer) { stop(p); show(p, p.i); return; }
    stopAll();
    const from = p.i === p.run.frames.length - 1 ? 0 : p.i + 1;
    p.timer = setInterval(() => show(p, p.i + 1), +state.pace);
    show(p, from);
  }
  function load(p, given) {
    const run = Algo.play(p.id, given);
    stop(p);
    p.given = given; p.run = run;
    show(p, 0);
  }
  function say(p, e) {
    const box = boxOf(p), err = box.querySelector(".err");
    err.textContent = e ? e.input ? e.message : "这组数据没法演示，请换一组。" : "";
    for (const f of box.querySelectorAll(".feed input")) f.toggleAttribute("aria-invalid", false);
    if (e && !e.input) console.error(e);
  }
  const values = box => Object.fromEntries([...box.querySelectorAll(".feed [name]")].map(x => [x.name, x.value]));
  function fill(p) { for (const x of boxOf(p).querySelectorAll(".feed [name]")) { const f = p.d.inputs.find(f => f.k === x.name); x.value = p.given[x.name] ?? f.v; } }
  // 随机数据沿用默认数据的长短和范围；默认数据是升序的，随机数据也排好。
  function randomSet(p) {
    const now = values(boxOf(p));
    for (const f of p.d.inputs) {
      if (f.type !== "nums") continue;
      const a = f.v.split(/[\s,]+/).map(Number), lo = Math.max(f.lo, Math.min(...a)), hi = Math.min(f.hi, Math.max(...a) + 2);
      const b = a.map(() => lo + Math.floor(Math.random() * (hi - lo + 1)));
      if (a.every((x, i) => !i || a[i - 1] <= x)) b.sort((x, y) => x - y);
      now[f.k] = b.join(" ");
    }
    return now;
  }
  function drive(p, what) {
    const n = p.run.frames.length;
    if (what === "play") return toggle(p);
    if (what === "reset") { load(p, {...p.base}); fill(p); say(p); return; }
    if (what === "random") {
      for (let k = 0; k < 80; k++) { try { load(p, randomSet(p)); fill(p); say(p); return; } catch (e) { if (!e.input) throw e; } }
      return say(p, {input:true, message:"没有找到合适的随机数据，请自己填一组。"});
    }
    stop(p);
    show(p, {first:0, back:p.i - 1, next:p.i + 1, last:n - 1}[what]);
  }
  function wake() { for (const p of players.values()) show(p, p.i); }

  /* ---------- 课文里的各种块 ---------- */
  function codeBlock(b) {
    const tab = (k, name) => `<button type="button" data-lang="${k}" aria-pressed="${state.lang === k}">${name}</button>`;
    return `<section class="code" aria-label="代码"><div class="tabs">${tab("py", "Python")}${tab("cpp", "C++")}<button type="button" data-copy>复制</button></div>
      ${["py", "cpp"].map(k => `<pre tabindex="0" data-code="${k}"${state.lang === k ? "" : " hidden"}><code>${b[k]}</code></pre>`).join("")}</section>`;
  }
  const problem = (n, extra = "") => { const [name, slug] = C.problems[n]; return `<li><input type="checkbox" data-lc="${n}" aria-label="做过 ${n} ${esc(name)}"${state.lc[n] ? " checked" : ""}><a class="ext" href="https://leetcode.cn/problems/${slug}/" target="_blank" rel="noopener"><b>${n}</b> ${esc(name)}</a>${extra}</li>`; };
  function block(b, i, code) {
    if (b.t === "html") return b.html;
    if (b.t === "code") return codeBlock(b);
    return player(b.id, b.title, b.given, `${code}-${i}`);
  }

  function quiz(key) {
    const t = tasks.get(key), {picks, sent, first} = record(key), wrong = [], missing = [], name = key.replace(".", "-");
    const choices = t.options.map(([text, good, reason], i) => {
      const on = picks.includes(i), status = !sent ? "" : on ? good ? "right" : "wrong" : good ? "missed" : "";
      if (status === "wrong") wrong.push(i);
      if (status === "missed") missing.push(i);
      const word = {right:"选对", wrong:"误选", missed:"正确项"}[status];
      return `<label class="answer ${status}"><input type="radio" name="${name}" value="${i}" ${on ? "checked" : ""} ${sent ? "disabled" : ""}>
        <span><b>${letter(i)}.</b> ${word ? `<strong>${word}</strong> ` : ""}${text}${sent ? `<small>${reason}</small>` : ""}</span></label>`;
    }).join("");
    const result = [wrong.length ? "误选 " + letters(wrong) : "", missing.length ? "正确项 " + letters(missing) : ""].filter(Boolean).join("，");
    const before = first.length && (!sent || letters(first) !== letters(picks)) ? "初选 " + letters(first) : "";
    return `<h2 id="${name}-t">第 ${t.n} 题<small>单选${before ? "　" + before : ""}</small></h2>
      <p id="${name}-p" class="prompt">${t.prompt}</p>
      <div class="options" role="group" aria-labelledby="${name}-t ${name}-p">${choices}</div>
      <div class="verdict" role="status">${sent ? result || "选对了" : ""}</div>
      <div class="quiz-actions">${sent ? "<button type=\"button\" data-retry>重新选择</button>" : "<button type=\"button\" data-submit>提交判断</button>"}</div>`;
  }
  const quizCard = key => `<section class="quiz" id="q${key.split(".")[1]}" data-key="${key}" aria-labelledby="${key.replace(".", "-")}-t" tabindex="-1">${quiz(key)}</section>`;

  function lesson(code, sub) {
    const l = lessons.get(code), c = chapters.get(l.chapter), prev = C.lessons[l.i - 1], next = C.lessons[l.i + 1];
    if (state.last !== code) { state.last = code; save(); }
    return {tone:c.tone, title:l.title, focus:/^(q\d|demo\d?)$/.test(sub || "") ? sub : "", html:`${crumb(`<a href="#chapter/${c.code}">${c.title}</a>`)}
      <div class="study"><article class="read"><p class="no">${l.code}</p><h1>${l.title}</h1>
      <p class="scene">${l.scene}</p>
      <p class="lookfor"><b>看一看</b>${l.look}</p>
      ${l.blocks.map((b, i) => block(b, i, code)).join("")}
      <section class="asks"><h2>面试追问</h2>${l.qa.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>
      ${keysOf(l).map(quizCard).join("")}
      <section class="lc"><h2>力扣练习</h2><h3>先做</h3><ul>${l.lc[0].map(n => problem(n)).join("")}</ul><h3>再做</h3><ul>${l.lc[1].map(n => problem(n)).join("")}</ul></section>
      <section class="src"><h3>资料</h3><ul>${l.sources.map(([t, by, url]) => `<li><a class="ext" href="${url}" target="_blank" rel="noopener">${t}</a><small>${by}</small></li>`).join("")}</ul></section>
      <details class="journal"><summary>个人笔记 · 可选${state.notes[code] ? "（已记录）" : ""}</summary>
        <label for="note">本课笔记</label><span id="note-status" role="status"></span>
        <textarea id="note" data-note="${code}" placeholder="只保存在当前浏览器，不计分">${esc(state.notes[code] || "")}</textarea></details>
      <p class="finish"><button class="mark" type="button" aria-pressed="${!!state.done[code]}" data-done="${code}">${state.done[code] ? "已学完" : "标记学完"}</button></p>
      <div class="pager">${prev ? `<a href="#lesson/${prev.code}">← ${prev.title}</a>` : '<a href="#home">← 目录</a>'}${next ? `<a href="#lesson/${next.code}">${next.title} →</a>` : '<a href="#home">回到目录 →</a>'}</div></article>
      <aside class="rail"><h2>${c.title}</h2><ol>${c.lessons.map(x => lessons.get(x)).map(x => `<li><a href="#lesson/${x.code}"${x === l ? ' aria-current="page"' : ""}>${x.code} ${x.title}</a></li>`).join("")}</ol></aside></div>`};
  }

  /* ---------- 演示台与题单 ---------- */
  function bench() {
    return {tone:"Pine", title:"演示台", html:`${crumb("演示台")}<div class="page"><h1>演示台</h1><p class="deck">${order.length} 个演示，每一步都由算法算出来。可以换成自己的数据。</p></div>
      ${C.chapters.map(c => { const ids = order.filter(id => homeOf[id].chapter === c.code); return ids.length ? `<section class="shelfful" data-tone="${c.tone}"><h2>${c.title}</h2><ul class="cards">${ids.map(id => { const r = Algo.play(id); return `<li><a href="#demo/${id}"><span aria-hidden="true">${r.svg(Math.floor(r.frames.length * .6))}</span>${Algo.D[id].name}</a></li>`; }).join("")}</ul></section>` : ""; }).join("")}`};
  }
  function demoPage(id) {
    const l = homeOf[id], i = order.indexOf(id), c = chapters.get(l.chapter), a = order[i - 1], b = order[i + 1];
    return {tone:c.tone, title:Algo.D[id].name, html:`${crumb('<a href="#bench">演示台</a>', `<a href="#chapter/${c.code}">${c.title}</a>`)}
      <div class="solo">${player(id, "", {}, "solo", "h1")}
      <p class="onward"><b>讲解与代码</b><a href="#lesson/${l.code}">${l.code} ${l.title}</a></p>
      <div class="pager">${a ? `<a href="#demo/${a}">← ${Algo.D[a].name}</a>` : '<a href="#bench">← 演示台</a>'}${b ? `<a href="#demo/${b}">${Algo.D[b].name} →</a>` : '<a href="#bench">回到演示台 →</a>'}</div></div>`};
  }
  let pick = "";
  function listView() {
    const all = [...problems.values()].filter(p => !pick || p.in.some(x => x[0] === pick)).sort((x, y) => x.later - y.later || C.lessons.findIndex(l => l.code === x.in[0]) - C.lessons.findIndex(l => l.code === y.in[0])), done = all.filter(p => state.lc[p.n]).length;
    const part = (later, name) => { const ps = all.filter(p => p.later === later); return ps.length ? `<h2>${name}<small>${ps.length} 道</small></h2><ul class="lc-all">${ps.map(p => problem(p.n, `<span>${p.in.map(x => `<a href="#lesson/${x}">${x}</a>`).join(" ")}</span>`)).join("")}</ul>` : ""; };
    return `<p class="count" role="status">共 ${all.length} 道，做过 ${done} 道</p>${part(0, "先做")}${part(1, "再做")}`;
  }
  function list() {
    return {tone:"Pine", title:"题单", html:`${crumb("题单")}<div class="page problems"><h1>题单</h1><p class="deck">题目来自力扣，按课整理。“先做”是这一课的基本题，“再做”换了条件或更难。后面的编号是讲到它的课。</p>
      <div class="picks" role="group" aria-label="按大类筛选"><button type="button" data-pick="" aria-pressed="${!pick}">全部</button>${C.chapters.map(c => `<button type="button" data-pick="${c.code}" aria-pressed="${pick === c.code}">${c.title}</button>`).join("")}</div>
      <div id="lc-list">${listView()}</div></div>`};
  }

  function jump(id) {
    const node = document.getElementById(id) || (/^demo\d?$/.test(id) ? main.querySelectorAll(".player")[+(id.slice(4) || 1) - 1] : null);
    if (!node) return;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:"start"});
  }
  function grade(card, retry) {
    const key = card.dataset.key, r = record(key);
    if (!retry && !r.picks.length) {
      card.querySelector(".verdict").textContent = "请先选择答案。";
      card.querySelector("input").focus();
      return;
    }
    state.quiz[key] = retry ? {...r, picks:[], sent:false} : {...r, sent:true, first:r.first.length ? r.first : r.picks, last:r.picks};
    save();
    card.innerHTML = quiz(key);
    jump(card.id);
  }
  function resolve(hash) {
    const [kind, id, sub] = hash.replace(/^#/, "").split("/");
    if (kind === "lesson" && lessons.has(id)) return lesson(id, sub);
    if (kind === "chapter" && chapters.has(id)) return home(id);
    if (kind === "bench") return bench();
    if (kind === "demo" && homeOf[id]) return demoPage(id);
    if (kind === "problems") return list();
    return home();
  }
  let ready = false, typing = null;
  const flush = () => { if (typing) { clearTimeout(typing); typing = null; save(); } };
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    flush(); stopAll(); players.clear();
    const page = resolve(location.hash);
    main.innerHTML = `<p id="storage-note" role="status" ${memoryOnly ? "" : "hidden"}>浏览器未能保存记录，刷新或离开页面后可能丢失。</p>` + page.html;
    document.body.dataset.tone = page.tone;
    document.title = (page.title ? page.title + " · " : "") + C.title + " · " + C.spectrum;
    wake();
    const kind = location.hash.slice(1).split("/")[0] || "home", now = kind === "demo" ? "bench" : kind;
    for (const a of document.querySelectorAll("header nav a")) a.getAttribute("href") === "#" + now ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    if (page.focus) jump(page.focus);
    else if (ready) { scrollTo(0, 0); main.focus({preventScroll:true}); }
    ready = true;
  }

  const playerAt = node => { const box = node.closest?.("[data-player]"); return box && players.get(box.dataset.player); };
  main.addEventListener("submit", e => {
    const p = playerAt(e.target);
    if (!p) return;
    e.preventDefault();
    try { load(p, values(boxOf(p))); say(p); } catch (err) { say(p, err); }
  });
  main.addEventListener("input", e => {
    if (e.target.matches(".bar")) { const p = playerAt(e.target); stop(p); show(p, +e.target.value - 1); return; }
    const k = e.target.dataset?.note;
    if (!k) return;
    if (e.target.value.trim()) state.notes[k] = e.target.value; else delete state.notes[k];
    clearTimeout(typing);
    typing = setTimeout(() => {
      typing = null;
      save("笔记已保存");
      main.querySelector(".journal summary").textContent = "个人笔记 · 可选" + (state.notes[k] ? "（已记录）" : "");
    }, 700);
  });
  main.addEventListener("change", e => {
    const t = e.target, card = t.closest(".quiz");
    if (t.dataset.lc) {
      if (t.checked) state.lc[t.dataset.lc] = 1; else delete state.lc[t.dataset.lc];
      save();
      const count = main.querySelector("#lc-list .count");
      if (count) count.textContent = count.textContent.replace(/\d+(?= 道$)/, main.querySelectorAll("#lc-list [data-lc]:checked").length);
    } else if (t.dataset.pace !== undefined) {
      state.pace = t.value; save();
      for (const x of main.querySelectorAll("[data-pace]")) x.value = t.value;
      for (const p of players.values()) if (p.timer) { stop(p); toggle(p); }
    } else if (t.matches(".feed select")) t.form.requestSubmit();
    else if (card) {
      const key = card.dataset.key;
      state.quiz[key] = {...record(key), picks:[...card.querySelectorAll("input:checked")].map(x => Number(x.value))};
      card.querySelector(".verdict").textContent = "";
      save();
    }
  });
  main.addEventListener("keydown", e => {
    if (e.ctrlKey || e.altKey || e.metaKey || !e.target.matches(".screen,.player,.keys button")) return;
    const p = playerAt(e.target), act = {ArrowLeft:"back", ArrowRight:"next", Home:"first", End:"last"}[e.key] || (e.key === " " && !e.target.matches("button") ? "play" : "");
    if (act) { e.preventDefault(); drive(p, act); }
  });
  async function copy(button) {
    const text = button.closest(".code").querySelector("pre:not([hidden])").textContent;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch {
      const box = Object.assign(document.createElement("textarea"), {value:text}); box.style.cssText = "position:fixed;opacity:0";
      document.body.append(box); box.select();
      try { ok = document.execCommand("copy"); } catch { /* 下面给出提示 */ }
      box.remove(); button.focus();
    }
    button.textContent = ok ? "已复制" : "请手动选中复制";
    setTimeout(() => { button.textContent = "复制"; }, 1600);
  }
  document.addEventListener("click", e => {
    const at = s => e.target.closest?.(s), key = at("[data-do]"), answer = at("[data-submit],[data-retry]"), mark = at("[data-done]"), lang = at("[data-lang]"), want = at("[data-pick]");
    if (key) { if (key.getAttribute("aria-disabled") !== "true") drive(playerAt(key), key.dataset.do); }
    else if (answer) grade(answer.closest(".quiz"), answer.hasAttribute("data-retry"));
    else if (lang) {
      const y = lang.getBoundingClientRect().top;
      state.lang = lang.dataset.lang; save();
      for (const b of main.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", b.dataset.lang === state.lang);
      for (const b of main.querySelectorAll("[data-code]")) b.hidden = b.dataset.code !== state.lang;
      scrollBy(0, lang.getBoundingClientRect().top - y);
    } else if (at("[data-copy]")) copy(at("[data-copy]"));
    else if (want) {
      pick = want.dataset.pick;
      for (const b of main.querySelectorAll("[data-pick]")) b.setAttribute("aria-pressed", b.dataset.pick === pick);
      document.getElementById("lc-list").innerHTML = listView();
    } else if (mark) {
      const code = mark.dataset.done;
      if (state.done[code]) delete state.done[code]; else state.done[code] = 1;
      mark.setAttribute("aria-pressed", !!state.done[code]);
      mark.textContent = state.done[code] ? "已学完" : "标记学完";
      save();
    }
  });
  addEventListener("hashchange", render);
  addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => { if (document.hidden) for (const p of players.values()) if (p.timer) { stop(p); show(p, p.i); } });
  render();
})();
