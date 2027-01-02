/* 电磁学的演示与插图。网页、讲义插图和测试共用。长度用 cm，电量用 nC，电场用 V/m。 */
const Fields = (() => {
  "use strict";
  const EPS0 = 8.8541878188e-12, K = 1 / (4 * Math.PI * EPS0) * 1e-9 / 1e-4; // V/m，电量 1 nC、距离 1 cm
  const INK = "var(--g-ink,#273430)", SOFT = "var(--g-soft,#526760)", HAIR = "var(--g-hair,#b7c7c0)", PAPER = "var(--g-paper,#fff)",
    POS = "var(--g-pos,#a14423)", NEG = "var(--g-neg,#275d76)", SUM = "var(--g-sum,#18665d)";
  const f1 = x => (Math.round(x * 10) / 10).toFixed(1);
  const charges = s => [{x:-s.d / 2, q:1}, {x:s.d / 2, q:s.q2}];
  const part = (c, x, y) => { const dx = x - c.x, r2 = dx * dx + y * y, k = K * c.q / (r2 * Math.sqrt(r2)); return [k * dx, k * y]; };
  const total = (cs, x, y) => { let a = 0, b = 0; for (const c of cs) { const e = part(c, x, y); a += e[0]; b += e[1]; } return [a, b]; };
  // 绕连线转一圈的通量函数，沿场线不变，用来核对数值积分。
  const psi = (cs, x, y) => cs.reduce((s, c) => s + c.q * (x - c.x) / Math.hypot(x - c.x, y), 0);

  const PER = 10; // 每 1 nC 画几条（上半平面），相邻两条之间的通量相等
  function trace(cs, from, angle) {
    const dir = Math.sign(from.q), r0 = .02, pts = [[from.x, 0], [from.x + r0 * Math.cos(angle), r0 * Math.sin(angle)]];
    let [x, y] = pts[1];
    const step = (x, y) => { const [a, b] = total(cs, x, y), n = Math.hypot(a, b) || 1; return [dir * a / n, dir * b / n]; };
    for (let i = 0; i < 9000; i++) {
      const near = Math.min(...cs.filter(c => c.q).map(c => Math.hypot(x - c.x, y))), h = Math.min(1, .06 * near);
      const k1 = step(x, y), k2 = step(x + h / 2 * k1[0], y + h / 2 * k1[1]), k3 = step(x + h / 2 * k2[0], y + h / 2 * k2[1]), k4 = step(x + h * k3[0], y + h * k3[1]);
      x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      pts.push([x, y]);
      const end = cs.find(c => c.q * from.q < 0 && Math.hypot(x - c.x, y) < .03);
      if (end) { pts.push([end.x, 0]); return {pts, from, end}; }
      if (Math.hypot(x, y) > 400) break;
    }
    return {pts, from, end:null};
  }
  function lines(s) {
    const cs = charges(s), [a, b] = cs, out = [];
    const src = a.q * b.q < 0 ? [Math.abs(a.q) >= Math.abs(b.q) ? a : b] : cs.filter(c => c.q);
    for (const c of src) {
      const n = Math.round(PER * Math.abs(c.q)), other = c === a ? b : a, toward = other.x > c.x ? 0 : Math.PI;
      for (let k = 1; k <= n; k++) { const t = Math.acos(1 - (2 * k - 1) / n); out.push({...trace(cs, c, toward ? Math.PI - t : t), t}); }
    }
    return out;
  }
  // 电场零点到 q1 的有向距离；没有有限零点时返回 null。
  function zero(s) {
    const r = Math.sqrt(Math.abs(s.q2)), d = s.d;
    if (!s.q2 || s.q2 === -1) return null;
    return s.q2 > 0 ? d / (1 + r) : d / (1 - r);
  }
  function read(s) {
    const cs = charges(s);
    if (cs.some(c => c.q && Math.hypot(s.x - c.x, s.y) < .05)) return null;
    const e1 = part(cs[0], s.x, s.y), e2 = s.q2 ? part(cs[1], s.x, s.y) : [0, 0], e = [e1[0] + e2[0], e1[1] + e2[1]];
    return {e1, e2, e, size:Math.hypot(...e), angle:Math.atan2(e[1], e[0]) * 180 / Math.PI};
  }
  const share = s => s.q2 >= 0 ? null : Math.abs(s.q2) <= 1 ? {from:1, part:Math.abs(s.q2)} : {from:2, part:1 / Math.abs(s.q2)};

  const head = (x, y, a, r, c) => `<path d="M${f1(x + r * Math.cos(a))} ${f1(y + r * Math.sin(a))}L${f1(x + r * Math.cos(a + 2.5))} ${f1(y + r * Math.sin(a + 2.5))}L${f1(x + r * Math.cos(a - 2.5))} ${f1(y + r * Math.sin(a - 2.5))}Z" fill="${c}"/>`;
  const arrow = (x1, y1, x2, y2, c, w = 2, r = 6, extra = "") => { const a = Math.atan2(y2 - y1, x2 - x1); return `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2 - r * .8 * Math.cos(a))}" y2="${f1(y2 - r * .8 * Math.sin(a))}" stroke="${c}" stroke-width="${w}"${extra}/>` + head(x2 - r * Math.cos(a), y2 - r * Math.sin(a), a, r, c); };
  const open = (w, h, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" font-family="'PingFang SC','Microsoft YaHei',sans-serif" font-size="15">`;
  const text = (x, y, s, o = {}) => `<text x="${f1(x)}" y="${f1(y)}" fill="${o.c || INK}" text-anchor="${o.a || "middle"}"${o.size ? ` font-size="${o.size}"` : ""}${o.halo ? ` paint-order="stroke" stroke="${PAPER}" stroke-width="${o.halo}" stroke-linejoin="round"` : ""}>${s}</text>`;
  const it = s => `<tspan font-family="'Times New Roman',serif" font-style="italic" font-size="1.12em">${s}</tspan>`;
  const sub = s => `<tspan dy=".28em" font-size=".72em">${s}</tspan><tspan dy="-.2em">&#8203;</tspan>`;

  const W = 24, H = 15, U = 30;
  /* s:{q2,d,x,y}；big 是标注的放大倍数，窄屏用；probe 为假时不画测点。 */
  function draw(s, {big = 1, probe = true} = {}) {
    const X = x => (x + W / 2) * U, Y = y => (H / 2 - y) * U, cs = charges(s), inside = ([x, y]) => Math.abs(x) < W / 2 + 1 && Math.abs(y) < H / 2 + 1;
    let g = "", tips = "";
    for (const l of lines(s)) for (const m of [1, -1]) {
      let d = "", on = false, seen = [], last = null;
      for (const p of l.pts) {
        const q = [p[0], m * p[1]];
        if (!inside(q)) { on = false; continue; }
        if (on && Math.hypot(q[0] - last[0], q[1] - last[1]) < .12 && p !== l.pts.at(-1)) continue;
        d += (on ? "L" : "M") + f1(X(q[0])) + " " + f1(Y(q[1])); on = true; last = q; seen.push(q);
      }
      g += `<path d="${d}"/>`;
      // 箭头放在离起点固定弧长处，整族看起来整齐
      let run = 0; const goal = Math.min(2.6, s.d * .5 + .4);
      for (let i = 1; i < seen.length; i++) {
        const [a, b] = [seen[i - 1], seen[i]]; run += Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (run > goal) { const e = total(cs, ...b); tips += head(X(b[0]), Y(b[1]), Math.atan2(-e[1], e[0]), 5 * Math.sqrt(big), SOFT); break; }
      }
    }
    let o = open(W * U, H * U, `两个点电荷的场线，q1 为 1 nC，q2 为 ${s.q2} nC，相距 ${s.d} cm`) + `<rect width="${W * U}" height="${H * U}" fill="${PAPER}"/><g fill="none" stroke="${SOFT}" stroke-width="${1.3 * Math.sqrt(big)}">${g}</g>${tips}`;
    const z = zero(s);
    if (z !== null && Math.abs(z - s.d / 2) < W / 2) { const a = X(z - s.d / 2), b = Y(0), r = 6 * big ** .6; o += `<path d="M${a - r} ${b - r}L${a + r} ${b + r}M${a - r} ${b + r}L${a + r} ${b - r}" stroke="${INK}" stroke-width="${2 * big ** .6}"/>` + text(Math.min(a, W * U - 30 * big), b - 13 * big, `${it("E")} = 0`, {halo:5 * big, size:15 * big}); }
    cs.forEach((c, i) => {
      const r = 11 * big ** .7, col = c.q > 0 ? POS : c.q < 0 ? NEG : PAPER, x = X(c.x), y = Y(0), m = r * .55;
      o += `<circle cx="${f1(x)}" cy="${y}" r="${f1(r)}" fill="${col}" stroke="${c.q ? col : SOFT}" stroke-width="2"${c.q ? "" : ' stroke-dasharray="4 3"'}/>`;
      if (c.q) o += `<path d="M${f1(x - m)} ${y}H${f1(x + m)}${c.q > 0 ? `M${f1(x)} ${f1(y - m)}V${f1(y + m)}` : ""}" stroke="${PAPER}" stroke-width="${2.4 * big ** .5}"/>`;
      o += text(x, y + r + 17 * big, it("q") + sub(i + 1), {halo:5 * big, size:15 * big});
    });
    const v = probe && read(s);
    if (probe) {
      const x = X(s.x), y = Y(s.y), rr = 4.5 * big ** .7;
      if (v) {
        const k = 88 * big ** .5 / Math.max(Math.hypot(...v.e1), Math.hypot(...v.e2), v.size), to = (e, c, w, dash = "") => Math.hypot(...e) * k > 9 ? arrow(x, y, x + k * e[0], y - k * e[1], c, w * big ** .5, 7 * big ** .5, dash) : "";
        o += to(v.e1, POS, 2.4, ' stroke-dasharray="6 4"') + (s.q2 ? to(v.e2, NEG, 2.4, ` stroke-dasharray="${2.5 * big} ${3 * big}"`) : "") + to(v.e, SUM, 3.6);
      }
      o += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${PAPER}" stroke="${INK}" stroke-width="${2 * big ** .5}"/>`;
    }
    return o + "</svg>";
  }

  /* ---------- 课文插图，每幅拆成两栏，窄屏上下排 ---------- */
  function plot({w = 360, h = 270, x:[x0, x1], y:[y0, y1], xt, yt, xl, yl, curves, extra = () => "", label}) {
    const L = 48, R = 14, T = 30, B = 46, X = v => L + (v - x0) / (x1 - x0) * (w - L - R), Y = v => h - B - (v - y0) / (y1 - y0) * (h - T - B);
    let o = open(w, h, label) + `<rect width="${w}" height="${h}" fill="${PAPER}"/>`;
    for (const t of yt) o += `<line x1="${L}" x2="${w - R}" y1="${f1(Y(t))}" y2="${f1(Y(t))}" stroke="${HAIR}" stroke-width="${t ? .8 : 1.6}"/>` + text(L - 8, Y(t) + 5, t, {a:"end", c:SOFT, size:13});
    for (const t of xt) o += `<line x1="${f1(X(t))}" x2="${f1(X(t))}" y1="${h - B}" y2="${h - B + 5}" stroke="${SOFT}"/>` + text(X(t), h - B + 20, t, {c:SOFT, size:13});
    o += text(w - R, h - 8, xl, {a:"end"}) + text(6, 17, yl, {a:"start"});
    for (const c of curves) { let d = "", on = false; for (let i = 0; i <= 400; i++) { const v = c.x[0] + (c.x[1] - c.x[0]) * i / 400; d += (on ? "L" : "M") + f1(X(v)) + " " + f1(Y(c.f(v))); on = true; } o += `<path d="${d}" fill="none" stroke="${c.c}" stroke-width="2.6"${c.dash ? ` stroke-dasharray="${c.dash}"` : ""}/>`; }
    return o + extra(X, Y) + "</svg>";
  }
  const F = {
    ring() {
      const cx = 92, cy = 140, a = 26, b = 84, px = 232;
      let o = open(360, 270, "圆环轴线上一点的电场，上下两个电荷元的垂直分量抵消") + `<rect width="360" height="270" fill="${PAPER}"/>`;
      o += `<line x1="20" x2="348" y1="${cy}" y2="${cy}" stroke="${HAIR}" stroke-width="1.5" stroke-dasharray="6 4"/><ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${b}" fill="none" stroke="${POS}" stroke-width="4"/>`;
      const u = Math.hypot(px - cx, b), ex = (px - cx) / u * 74, ey = b / u * 74;
      for (const m of [-1, 1]) { const y = cy + m * b; o += `<line x1="${cx}" y1="${y}" x2="${px}" y2="${cy}" stroke="${SOFT}" stroke-width="1.2" stroke-dasharray="4 4"/><circle cx="${cx}" cy="${y}" r="6.5" fill="${POS}"/>` + arrow(px, cy, px + ex, cy - m * ey, POS, 2.2); }
      o += arrow(px, cy, px + 2 * ex * .84, cy, SUM, 3.6, 7) + `<circle cx="${px}" cy="${cy}" r="4.5" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`;
      o += `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - b}" stroke="${INK}" stroke-width="1.3"/>` + text(cx - 10, cy - 34, it("R")) + text((cx + px) / 2 + 8, cy + 19, it("z")) + text(px - 2, cy + 25, it("P")) + text(px + ex + 4, cy - ey - 12, "d" + it("E"), {c:POS}) + text(345, cy + 25, it("E"), {c:SUM, a:"end"});
      const g = z => z / (1 + z * z) ** 1.5, m = Math.SQRT1_2;
      return [o + "</svg>", plot({x:[0, 4], y:[0, .45], xt:[0, 1, 2, 3, 4], yt:[0, .1, .2, .3, .4], xl:`${it("z")} / ${it("R")}`, yl:`${it("E")}，单位 ${it("Q")}/(4π${it("ε")}${sub(0)}${it("R")}²)`, label:"圆环轴线上的电场随距离变化，在 z 等于 R 除以根号 2 处最大",
        curves:[{x:[0, 4], f:g, c:SUM}], extra:(X, Y) => `<line x1="${f1(X(m))}" x2="${f1(X(m))}" y1="${f1(Y(0))}" y2="${f1(Y(g(m)))}" stroke="${INK}" stroke-width="1.3" stroke-dasharray="4 4"/><circle cx="${f1(X(m))}" cy="${f1(Y(g(m)))}" r="5" fill="${SUM}"/>` + text(X(m) + 46, Y(.345), `${it("z")} = ${it("R")}/√2`, {a:"start", halo:5}) + text(X(m) + 62, Y(.308), "最大值 0.385", {a:"start", halo:5})})];
    },
    flux() {
      const blob = "M128 62C178 26 268 40 300 92C330 142 296 214 232 224C176 232 120 220 108 168C98 128 100 84 128 62Z";
      const base = l => open(360, 270, l) + `<rect width="360" height="270" fill="${PAPER}"/><path d="${blob}" fill="${HAIR}" fill-opacity=".28" stroke="${INK}" stroke-width="2"/>`;
      let a = base("电荷在闭合曲面外，细锥穿入一次、穿出一次");
      a += `<path d="M34 142L350 96M34 142L350 166" stroke="${SOFT}" stroke-width="1.2" stroke-dasharray="4 4"/><circle cx="34" cy="142" r="10" fill="${POS}"/><path d="M28 142H40M34 136V148" stroke="${PAPER}" stroke-width="2.4"/>`;
      a += `<path d="M103.500 132Q102.500 140 105 149" fill="none" stroke="${NEG}" stroke-width="6"/><path d="M303.500 103Q313 130 308 160" fill="none" stroke="${POS}" stroke-width="6"/>`;
      a += arrow(104, 139, 168, 138, SUM, 3) + arrow(312, 131, 352, 131, SUM, 3) + arrow(104, 141, 64, 146, INK, 1.6, 5) + text(66, 168, it("n")) + text(145, 127, it("E"), {c:SUM}) + text(70, 205, "穿入，为负", {c:NEG}) + text(308, 205, "穿出，为正", {a:"middle", c:POS, halo:5}) + text(200, 254, "电荷在外，通量为零");
      let b = base("电荷在闭合曲面内，挖去小球后两个面的通量相等"); const x = 206, y = 134;
      for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6 + .2, c = Math.cos(t), s = Math.sin(t); b += arrow(x + 30 * c, y + 30 * s, x + 128 * c, y + 112 * s, SOFT, 1.3, 5); }
      b += `<circle cx="${x}" cy="${y}" r="30" fill="${PAPER}" stroke="${SUM}" stroke-width="2.4" stroke-dasharray="5 4"/><circle cx="${x}" cy="${y}" r="10" fill="${POS}"/><path d="M${x - 6} ${y}H${x + 6}M${x} ${y - 6}V${y + 6}" stroke="${PAPER}" stroke-width="2.4"/>`;
      b += text(70, 205, "挖去的小球", {c:SUM, halo:5}) + `<path d="M104 196L178 149" stroke="${SUM}" stroke-width="1.2"/>` + text(200, 262, `电荷在内，通量为 ${it("q")}/${it("ε")}${sub(0)}`, {halo:5});
      return [a + "</svg>", b + "</svg>"];
    },
    ball() {
      const common = {x:[0, 3], y:[0, 1.1], xt:[0, 1, 2, 3], yt:[0, .25, .5, .75, 1], xl:`${it("r")} / ${it("R")}`, yl:`${it("E")}，单位 ${it("Q")}/(4π${it("ε")}${sub(0)}${it("R")}²)`};
      const out = {x:[1, 3], f:r => 1 / r / r, c:SUM};
      return [plot({...common, label:"均匀带电实心球的电场，球内正比于 r，球外反比于 r 平方", curves:[{x:[0, 1], f:r => r, c:SUM}, out], extra:(X, Y) => text(X(1.25), Y(.9), "实心球", {a:"start"}) + text(X(.66), Y(.4), "∝ " + it("r"), {a:"start", c:SOFT}) + text(X(1.8), Y(.43), `∝ 1/${it("r")}²`, {a:"start", c:SOFT})}),
        plot({...common, label:"均匀带电球壳的电场，壳内为零，在 r 等于 R 处突变", curves:[{x:[0, 1], f:() => 0, c:SUM}, out], extra:(X, Y) => `<line x1="${f1(X(1))}" x2="${f1(X(1))}" y1="${f1(Y(0))}" y2="${f1(Y(1))}" stroke="${INK}" stroke-width="1.5" stroke-dasharray="4 4"/>` + text(X(1.25), Y(.9), "球壳", {a:"start"}) + text(X(.94), Y(.55), `突变 ${it("σ")}/${it("ε")}${sub(0)}`, {a:"end"}) + text(X(.5), Y(0) - 10, "壳内为零", {c:SOFT})})];
    },
  };
  const STILL = {"-1":"等量异号。从一个电荷出发的场线全部落到另一个。", "-0.5":"一半场线落到较小的电荷，其余伸向远处。叉号是电场零点。", "0":"只剩一个电荷，场线沿径向均匀散开。", "1":"等量同号。场线互相避开，零点在正中。"};
  /* 演示共用的坐标框，画布 720×405。x、y：[下限, 上限, [刻度…]]；box：左、上、右、下。 */
  function frame(x, y, xl, yl, big, box) {
    const [l, t, r, b] = box || [20 + 30 * big, 16 + 24 * big, 720 - 12 - 14 * big, 405 - 12 - 34 * big], X = v => l + (v - x[0]) / (x[1] - x[0]) * (r - l), Y = v => b - (v - y[0]) / (y[1] - y[0]) * (b - t), z = 14 * big; let g = "";
    for (const v of y[2]) g += `<line x1="${l}" x2="${r}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" stroke="${HAIR}" stroke-width="${v === 0 ? 1.6 : .8}"/>` + text(l - 7, Y(v) + z * .36, String(v).replace("-", "−"), {a:"end", c:SOFT, size:z});
    for (const v of x[2]) g += `<line x1="${f1(X(v))}" x2="${f1(X(v))}" y1="${f1(b)}" y2="${f1(b + 5)}" stroke="${SOFT}"/>` + text(X(v), b + 5 + z, String(v).replace("-", "−"), {c:SOFT, size:z});
    g += text(r, b + 6 + z * 2.1, xl, {a:"end", size:z * 1.05}) + text(6, t - 6 - 9 * big, yl, {a:"start", size:z * 1.05});
    const line = (f, c, w, o = {}) => { const [p, q] = o.x || x, n = 480; let d = "", on = false; for (let i = 0; i <= n; i++) { const u = p + (q - p) * i / n, v = f(u), ok = Number.isFinite(v) && v <= y[1] && v >= y[0]; if (ok) d += (on ? "L" : "M") + f1(X(u)) + " " + f1(Y(v)); on = ok; }
      return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} stroke-linejoin="round"/>`; };
    const fill = (f, h, p, q, c, o = .25) => { let d = "", e = ""; for (let i = 0; i <= 160; i++) { const u = p + (q - p) * i / 160, k = v => f1(X(u)) + " " + f1(Y(Math.max(y[0], Math.min(y[1], v)))); d += (i ? "L" : "M") + k(f(u)); e = "L" + k(h(u)) + e; } return `<path d="${d}${e}Z" fill="${c}" fill-opacity="${o}"/>`; };
    const mark = (u, c, dash = "5 5", top = y[1]) => `<line x1="${f1(X(u))}" x2="${f1(X(u))}" y1="${f1(b)}" y2="${f1(Y(top))}" stroke="${c}" stroke-width="${2 * big ** .5}" stroke-dasharray="${dash}"/>`;
    const dot = (u, v, c) => `<circle cx="${f1(X(u))}" cy="${f1(Y(v))}" r="${f1(6 * big ** .6)}" fill="${c}" stroke="${PAPER}" stroke-width="2"/>`;
    return {g, X, Y, line, fill, mark, dot, l, t, r, b};
  }
  return {K, charges, total, part, psi, lines, zero, read, share, draw, figures:F, STILL, START:{q2:-1, d:4, x:0, y:3}, kit:{INK, SOFT, HAIR, PAPER, POS, NEG, SUM, f1, head, arrow, open, text, it, sub, frame}};
})();
if (typeof module !== "undefined") module.exports = Fields;
/* 热学四个演示：速率分布、等温线、伊辛模型、三种占据数。网页、讲义和测试共用，接口与 demos.js 相同。 */
const Demos = (() => {
  "use strict";
  const Kt = (typeof Fields !== "undefined" ? Fields : require("./fields.js")).kit, {INK, SOFT, HAIR, PAPER, POS, NEG, SUM, f1, open, text, it, sub, frame} = Kt;
  const num = (v, n = 2) => { const s = v.toFixed(n).replace("-", "−"); return /^−[0.]+$/.test(s) ? s.slice(1) : s; }, W = 720, H = 405;
  const back = `<rect width="${W}" height="${H}" fill="${PAPER}"/>`, scale = [1, 1.5, 1.45];
  const small = v => { if (v >= .001) return num(v * 100, v < .1 ? 2 : 1) + "%"; if (v < 1e-12) return "小于 10⁻¹²"; const e = Math.floor(Math.log10(v)); return num(v / 10 ** e, 1) + "×10" + String(e).replace(/[-\d]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]); };

  /* ---------- 速率分布：M 以 g/mol，速率以 m/s ---------- */
  const R = 8.31446261815324, GAS = {2:"氢", 4:"氦", 18:"水蒸气", 28:"氮", 44:"二氧化碳"}, MOL = {2:2.016, 4:4.0026, 18:18.015, 28:28.014, 44:44.010};
  const speed = {
    start:{T:300, M:28, cut:800}, scale,
    say:"曲线下的总面积始终为 1，纵轴是每 1 km/s 速率范围内的分子比例。三条竖线是最概然、平均和方均根速率，涂色部分是速率超过界线的分子。",
    sliders:[["T", "温度 T", 150, 1200, 10, s => s.T + " K"], ["cut", "速率界线", 100, 3800, 50, s => s.cut + " m/s"]],
    preset:["气体", "M", [[2, "氢"], [4, "氦"], [18, "水蒸气"], [28, "氮"], [44, "二氧化碳"]]],
    key:[["--g-sum", "solid", "速率分布"], ["--g-ink", "dashed", "三种代表速率"], ["--g-pos", "solid", "超过界线的部分"]],
    density(s) { const p = Math.sqrt(2 * R * s.T / (MOL[s.M] / 1000)); return v => 4 / Math.sqrt(Math.PI) * v * v / p ** 3 * Math.exp(-v * v / p / p); },
    read(s) {
      const p = Math.sqrt(2 * R * s.T / (MOL[s.M] / 1000)), f = this.density(s), a = s.cut, h = 9 * p / 2000; let t = 0;
      for (let i = 0; i <= 2000; i++) t += f(a + i * h) * (i % 2000 ? i % 2 ? 4 : 2 : 1); // 辛普森公式，由界线积到九倍最概然速率以外
      return {p, mean:2 * p / Math.sqrt(Math.PI), rms:p * Math.sqrt(1.5), tail:t * h / 3};
    },
    draw(s, big = 1) {
      const v = this.read(s), f = this.density(s), F = frame([0, 4000, [0, 1000, 2000, 3000, 4000]], [0, 3.6, [0, 1, 2, 3]], `速率，m/s`, "分子比例，每 1 km/s", big), q = u => f(u) * 1000, w = 3 * big ** .5;
      let g = back + F.g + F.fill(q, () => 0, s.cut, 4000, POS, .4) + F.line(q, SUM, w);
      for (const u of [v.p, v.mean, v.rms]) g += F.mark(u, INK, "5 4", q(u));
      g += F.mark(s.cut, POS, "", 2.9) + text(F.X(s.cut) + (s.cut > 3000 ? -8 : 8), F.Y(2.65), `${s.cut} m/s`, {a:s.cut > 3000 ? "end" : "start", c:POS, size:15 * big, halo:5}) + text(W - 16, F.t + 20 * big, `${GAS[s.M]}，${s.T} K`, {a:"end", size:17 * big, halo:5});
      return open(W, H, `${GAS[s.M]}气在 ${s.T} 开时的速率分布`.replace("水蒸气气", "水蒸气").replace("二氧化碳气", "二氧化碳")) + g + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["最概然速率", num(v.p, 0) + " m/s"], ["平均速率", num(v.mean, 0) + " m/s"], ["方均根速率", num(v.rms, 0) + " m/s"], ["超过界线的比例", small(v.tail)]]; },
    told(s) { const v = this.read(s), up = this.read({...s, T:s.T + 30}).tail / v.tail; return `温度再升高 30 K，超过 ${s.cut} m/s 的分子变为现在的 ${up > 99.5 ? "百倍以上" : num(up, 2) + " 倍"}。${s.cut > 2 * v.p ? "界线离峰值越远，比例对温度越敏感。" : s.cut < v.p ? "界线在峰值以下，大部分分子都超过它。" : "界线在峰值右侧，超过它的是较快的分子。"}`; },
    stills:[[{T:300, M:28, cut:800}, "氮气，300 K。约 7% 的分子超过 800 m/s。"], [{T:900, M:28, cut:800}, "温度升到 900 K，峰变宽变低，约一半分子超过同一界线。"], [{T:300, M:2, cut:800}, "换成氢气，300 K。分子轻，整体快得多。"]],
  };

  /* ---------- 范德瓦耳斯等温线，对比坐标 ---------- */
  const vp = (t, v) => 8 * t / (3 * v - 1) - 3 / v / v, slope = (t, v) => -24 * t / (3 * v - 1) ** 2 + 6 / v ** 3;
  const cut = (f, a, b) => { let p = f(a); for (let i = 0; i < 100; i++) { const m = (a + b) / 2, q = f(m); if (p > 0 === q > 0) { a = m; p = q; } else b = m; } return (a + b) / 2; };
  const memo = new Map();
  function dome(t) { // 等面积法则：两端压强相等且积分相等；t ≥ 1 时没有两相
    if (t >= 1) return null; if (memo.has(t)) return memo.get(t);
    const lo = cut(v => slope(t, v), .34, 1), hi = cut(v => slope(t, v), 1, 400), pl = vp(t, lo), ph = vp(t, hi);
    const ends = p => [cut(v => vp(t, v) - p, 1 / 3 + 1e-9, lo), cut(v => vp(t, v) - p, hi, 1e6)], area = p => { const [a, b] = ends(p); return 8 * t / 3 * Math.log((3 * b - 1) / (3 * a - 1)) + 3 / b - 3 / a - p * (b - a); };
    const p = cut(area, Math.max(pl, 1e-9) + 1e-12, ph - 1e-12), [a, b] = ends(p), out = {p, l:a, g:b, lo, hi}; memo.set(t, out); return out;
  }
  const isotherm = {
    start:{t:.85, v:1.5}, scale,
    say:"坐标都以临界点的值为单位。细线是范德瓦耳斯方程，粗线是实际走过的平衡状态。两块涂色的面积相等，由此定出水平线的高度。",
    sliders:[["t", "温度 T/T꜀", .8, 1.2, .01, s => num(s.t)], ["v", "体积 V/V꜀", .5, 5, .05, s => num(s.v)]],
    preset:["常用温度", "t", [[.85, "0.85"], [.9, "0.90"], [.95, "0.95"], [1, "临界温度"], [1.1, "1.10"]]],
    key:[["--g-sum", "solid", "平衡等温线"], ["--g-neg", "dashed", "方程给出的曲线"], ["--g-ink", "dotted", "两相共存的边界"]],
    read(s) { const d = dome(s.t); if (!d) return {p:vp(s.t, s.v), raw:vp(s.t, s.v), two:false, kind:"单相"}; const two = s.v > d.l && s.v < d.g, x = two ? (s.v - d.l) / (d.g - d.l) : s.v <= d.l ? 0 : 1; return {...d, sat:d.p, p:two ? d.p : vp(s.t, s.v), raw:vp(s.t, s.v), two, x, kind:!two ? x ? "气体" : "液体" : s.v < d.lo ? "过热液体" : s.v > d.hi ? "过饱和蒸气" : "不稳定"}; },
    draw(s, big = 1) {
      const F = frame([0, 5, [0, 1, 2, 3, 4, 5]], [-.4, 2, [0, .5, 1, 1.5, 2]], `${it("V")}/${it("V")}${sub("c")}`, `${it("p")}/${it("p")}${sub("c")}`, big), d = dome(s.t), v = this.read(s), f = u => vp(s.t, u), w = big ** .5; let g = back + F.g;
      if (d) { const m = cut(u => f(u) - d.p, d.lo, d.hi); g += F.fill(f, () => d.p, d.l, m, NEG, .35) + F.fill(f, () => d.p, m, d.g, POS, .35); }
      const ls = [], gs = []; for (let t = .8; t < .9999; t += t < .97 ? .01 : .003) { const e = dome(Math.round(t * 1000) / 1000); ls.push([e.l, e.p]); gs.unshift([e.g, e.p]); } // 边界两支在临界点相接
      g += `<path d="M${[...ls, [1, 1], ...gs].filter(p => p[0] < 5).map(p => f1(F.X(p[0])) + " " + f1(F.Y(p[1]))).join("L")}" fill="none" stroke="${INK}" stroke-width="${1.8 * w}" stroke-dasharray="2 5" stroke-linecap="round"/>`;
      if (d) g += F.line(f, NEG, 2 * w, {x:[d.l, d.g], dash:"7 5"}) + F.line(f, SUM, 3.2 * w, {x:[.36, d.l]}) + F.line(() => d.p, SUM, 3.2 * w, {x:[d.l, d.g]}) + F.line(f, SUM, 3.2 * w, {x:[d.g, 5]}); else g += F.line(f, SUM, 3.2 * w, {x:[.36, 5]});
      if (Math.abs(v.p) < 2) g += F.mark(s.v, INK, "4 4", v.p) + F.dot(s.v, v.p, INK);
      return open(W, H, `对比温度 ${num(s.t)} 的等温线`) + g + text(W - 16, F.t + 20 * big, `${it("T")}/${it("T")}${sub("c")} = ${num(s.t)}`, {a:"end", size:17 * big, halo:5}) + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["饱和压强", v.sat === undefined ? "没有" : num(v.sat, 3)], ["液体与气体的体积", v.sat === undefined ? "不分两相" : `${num(v.l, 3)}，${num(v.g, 3)}`], ["平衡压强", num(v.p, 3)], ["气体所占质量", v.sat === undefined ? "不分两相" : num(v.x * 100, 1) + "%"]]; },
    told(s) { const v = this.read(s); return v.sat === undefined ? s.t === 1 ? "正好在临界温度，等温线在临界点有一个水平拐点，两相的差别消失。" : "高于临界温度，压强随体积一直下降，不会分成两相。" : !v.two ? `现在是单一的${v.kind}，方程给出的压强就是平衡压强。` : v.kind === "不稳定" ? "均匀状态在这里不稳定，必定分成液体和气体，压强停在水平线上。" : `分成两相才是平衡状态。若没有气泡或液滴产生，均匀的${v.kind}可以暂时保持，压强为 ${num(v.raw, 3)}。`; },
    stills:[[{t:.85, v:1.5}, "0.85 倍临界温度。水平线上下两块面积相等，体积取 1.5 时约 37% 的质量是气体。"], [{t:.95, v:1.5}, "0.95 倍临界温度。水平线缩短，两相更接近。"], [{t:1, v:1}, "临界温度。水平线缩成一点。"], [{t:1.1, v:1.5}, "1.1 倍临界温度。没有两相。"]],
  };

  /* ---------- 正方格伊辛模型：J=k=1，周期边界，梅特罗波利斯算法 ---------- */
  function sweep({t, h, n, cold, L = 64, seed = 20270102, keep}) {
    let a = seed >>> 0; const rnd = () => { a = a + 0x6D2B79F5 | 0; let r = Math.imul(a ^ a >>> 15, 1 | a); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
    const s = new Int8Array(L * L), N = L * L, acc = new Float64Array(20); for (let i = 0; i < N; i++) s[i] = cold ? 1 : rnd() < .5 ? 1 : -1;
    for (let d = -4; d <= 4; d += 2) for (const u of [-1, 1]) acc[(d + 4) + (u > 0 ? 10 : 0)] = Math.exp(-2 * u * (d + h) / t);
    for (let k = 0; k < n; k++) { for (let m = 0; m < N; m++) { const i = rnd() * N | 0, x = i % L, y = i - x, d = s[y + (x + 1) % L] + s[y + (x + L - 1) % L] + s[(y + L) % N + x] + s[(y + N - L) % N + x], p = acc[d + 4 + (s[i] > 0 ? 10 : 0)]; if (p >= 1 || rnd() < p) s[i] = -s[i]; } if (keep) keep(k, s); }
    return s;
  }
  function tally(s, h = 0) { const L = Math.sqrt(s.length); let m = 0, e = 0; for (let i = 0; i < s.length; i++) { const x = i % L, y = i - x; m += s[i]; e -= s[i] * (s[y + (x + 1) % L] + s[(y + L) % s.length + x]); } return {m:m / s.length, e:(e - h * m) / s.length}; }
  const TC = 2 / Math.log(1 + Math.SQRT2), exact = t => t < TC ? (1 - Math.sinh(2 / t) ** -4) ** .125 : 0; let last = ["", null];
  const ising = {
    start:{t:2.3, h:0, n:400, cold:0}, scale, sweep, tally, TC, exact,
    say:"64×64 个自旋，涂色的朝上，没有涂色的朝下，边界首尾相接。每一轮平均尝试翻转每个自旋一次。温度以 J/k 为单位，转变温度是 2.269。随机数固定，所以同样的参数得到同样的图。",
    sliders:[["t", "温度 kT/J", 1, 4, .05, s => num(s.t)], ["h", "外场 h/J", -.5, .5, .05, s => (s.h > 0 ? "+" : "") + num(s.h)], ["n", "已进行的轮数", 0, 1000, 20, s => s.n + " 轮"]],
    preset:["起始状态", "cold", [[0, "朝向随机"], [1, "全部朝上"]]],
    key:[["--g-sum", "solid", "朝上的自旋"], ["--g-neg", "solid", "无限大格子的磁化大小"], ["--g-pos", "solid", "这次算出的磁化大小"]],
    run(s) { const k = [s.t, s.h, s.n, s.cold].join(); if (last[0] !== k) last = [k, sweep(s)]; return last[1]; },
    read(s) { return tally(this.run(s), s.h); },
    draw(s, big = 1) {
      const a = this.run(s), v = tally(a, s.h), L = 64, u = 5.8, y0 = (H - u * L) / 2, x0 = 14; let d = "";
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) if (a[y * L + x] > 0) { let w = 1; while (x + w < L && a[y * L + x + w] > 0) w++; d += `M${f1(x0 + x * u)} ${f1(y0 + y * u)}h${f1(w * u)}v${u}h-${f1(w * u)}z`; x += w; }
      const F = frame([1, 4, [1, 2, 3, 4]], [0, 1, [0, .5, 1]], `${it("kT")}/${it("J")}`, "", big, [x0 + u * L + 24 + 24 * big, 24 + 26 * big, W - 16, H - 16 - 30 * big]);
      return open(W, H, `温度 ${num(s.t)} 时的自旋排列`) + back + `<rect x="${x0}" y="${f1(y0)}" width="${f1(u * L)}" height="${f1(u * L)}" fill="${HAIR}" fill-opacity=".4"/><path d="${d}" fill="${SUM}"/>` + F.g + text(x0 + u * L + 18, 24, "磁化的大小", {a:"start", size:15 * big})
        + F.line(exact, NEG, 2.4 * big ** .5) + F.mark(s.t, POS, "4 4") + F.dot(s.t, Math.abs(v.m), POS) + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["平均磁化", (v.m > 0 ? "+" : "") + num(v.m, 3)], ["每个自旋的能量", num(v.e, 3) + " J"], ["无限大格子，无外场", s.t < TC ? "±" + num(exact(s.t), 3) : "0"]]; },
    told(s) { const v = this.read(s), m = Math.abs(v.m); return s.n === 0 ? "还没有开始翻转。拖动轮数，看小块怎样连成大块。" : s.h ? "外场使自旋偏向一边，高温时也有磁化，转变变得平缓。" : s.t > 2.5 ? "高于转变温度，只有小块同向，正负大致抵消。温度越接近 2.269，小块越大。" : s.t > 2.1 ? "接近转变温度，大小不同的块同时存在，起伏大，数值要很久才稳定。" : m < .8 * exact(s.t) ? "低于转变温度，但从随机朝向开始，两种大块还在互相争夺，尚未到达平衡。增加轮数或从全部朝上开始再看。" : "低于转变温度，绝大多数自旋朝同一边，零散的反向小块由热运动产生。"; },
    stills:[[{t:1.5, h:0, n:400, cold:1}, "温度 1.5，低于转变温度。绝大多数自旋同向。"], [{t:2.3, h:0, n:400, cold:0}, "温度 2.3，略高于转变温度。大小不同的块同时存在。"], [{t:3.5, h:0, n:400, cold:0}, "温度 3.5，明显高于转变温度。只有小块同向。"]],
  };

  /* ---------- 三种平均占据数：能量以某个固定单位计，最低能级为 0 ---------- */
  const NAME = {1:"玻色子", 0:"经典粒子", "-1":"费米子"}, TONE = {1:POS, 0:INK, "-1":NEG};
  const occupation = {
    start:{t:.5, mu:-.5, kind:1, e:1}, scale,
    say:"横轴是单粒子能量，最低能级取为 0。三条曲线用同一温度和同一化学势。玻色子要求化学势低于最低能级，达到零时曲线不再画出。",
    sliders:[["t", "温度 kT", .05, 1.5, .05, s => num(s.t)], ["mu", "化学势 μ", -2, 3, .1, s => (s.mu > 0 ? "+" : "") + num(s.mu, 1)], ["e", "观察的能级 ε", 0, 4, .1, s => num(s.e, 1)]],
    preset:["突出显示", "kind", [[1, "玻色子"], [0, "经典粒子"], [-1, "费米子"]]],
    key:[["--g-pos", "solid", "玻色子"], ["--g-ink", "dashed", "经典粒子"], ["--g-neg", "dotted", "费米子"]],
    mean(s, k, e) { if (k === 1 && s.mu >= -1e-9) return NaN; const x = (e - s.mu) / s.t; return k ? 1 / (Math.exp(x) - k) : Math.exp(-x); },
    draw(s, big = 1) {
      const F = frame([0, 4, [0, 1, 2, 3, 4]], [0, 3, [0, 1, 2, 3]], `能量 ${it("ε")}`, "平均占据数", big), w = big ** .5; let g = back + F.g;
      if (s.mu >= 0) g += F.mark(s.mu, SOFT, "3 5") + text(F.X(s.mu) + 7, F.Y(2.8), it("μ"), {a:"start", size:17 * big, halo:5});
      for (const k of [1, 0, -1].sort((a, b) => (a === s.kind) - (b === s.kind))) g += F.line(u => this.mean(s, k, u), TONE[k], (k === s.kind ? 4.2 : 2) * w, {dash:k ? k < 0 ? "2.5 5" : "" : "9 6"});
      const v = this.mean(s, s.kind, s.e); if (v <= 3) g += F.dot(s.e, v, TONE[s.kind]);
      return open(W, H, `kT 为 ${num(s.t)}、化学势为 ${num(s.mu, 1)} 时的三种占据数`) + g + "</svg>";
    },
    rows(s) { const f = k => { const v = this.mean(s, k, s.e); return Number.isFinite(v) ? v > 9999 ? "大于 9999" : num(v, 3) : "化学势过高，不适用"; }, v = this.mean(s, s.kind, s.e), d = v * (1 + s.kind * v); return [["玻色子", f(1)], ["经典粒子", f(0)], ["费米子", f(-1)], [`${NAME[s.kind]}占据数的方差`, Number.isFinite(d) ? d > 9999 ? "大于 9999" : num(d, 3) : "不适用"]]; },
    told(s) { const x = (s.e - s.mu) / s.t; return s.kind === 1 && s.mu >= -1e-9 ? "化学势达到最低能级，玻色分布的公式不再适用，多出的粒子聚到最低能级上。" : x > 3 ? "这个能级高出化学势三倍 kT 以上，三种占据数几乎相同，都远小于 1。" : s.kind === -1 && x < -3 ? "这个能级远低于化学势，费米子几乎占满，占据数接近 1，起伏很小。" : s.kind === -1 && Math.abs(x) < 1e-9 ? "能级正好等于化学势，费米子的占据数是二分之一，方差最大。" : s.mu >= -1e-9 ? "费米子的占据数总比经典粒子少。化学势不低于最低能级，玻色分布不适用。" : "同一能级上，玻色子最多，经典粒子居中，费米子最少。"; },
    stills:[[{t:.5, mu:-.5, kind:1, e:1}, "化学势低于最低能级。能量低处三条曲线分开，能量高处合在一起。"], [{t:.2, mu:2, kind:-1, e:2}, "化学势为 2，温度较低。费米分布接近台阶，玻色分布不适用。"], [{t:.5, mu:-.1, kind:1, e:.5}, "化学势接近零，玻色子在最低能级的占据数急剧增大。"]],
  };
  return {speed, isotherm, ising, occupation, vdw:{p:vp, slope, dome}};
})();
if (typeof module !== "undefined") module.exports = Demos;
(() => {
  "use strict";
  const C = window.COURSE, main = document.getElementById("main"), root = document.documentElement;
  if (!C || !window.katex) { main.textContent = "课程数据没有载入，请确认 data 和 assets 文件夹完整。"; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
  const lessons = new Map(C.lessons.map(l => [l.code, l])), all = C.units.flatMap(u => u.lessons), unit = k => C.units.find(u => u.code === k);

  // 浏览器禁用存储时仍可练习，只是不保留记录。
  const KEY = "prismind." + C.id + ".v1", state = {done:{}, notes:{}, quiz:{}, last:"", look:"light"};
  const isMap = v => v && typeof v === "object" && !Array.isArray(v);
  try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); if (isMap(v)) Object.assign(state, v); } catch { /* 当作没有记录 */ }
  for (const k of ["done", "notes", "quiz"]) if (!isMap(state[k])) state[k] = {};
  for (const [k, r] of Object.entries(state.quiz)) if (!isMap(r) || !Array.isArray(r.picks)) delete state.quiz[k];
  let stored = true;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); stored = true; } catch { stored = false; } const n = document.getElementById("storage-note"); if (n) n.hidden = stored; };

  const lookButton = document.getElementById("look");
  function look() { const dark = state.look === "dark"; root.dataset.look = dark ? "dark" : "light"; lookButton.textContent = dark ? "亮色" : "暗色"; lookButton.setAttribute("aria-label", dark ? "切换到亮色外观" : "切换到暗色外观"); }
  lookButton.onclick = () => { state.look = state.look === "dark" ? "light" : "dark"; save(); look(); };
  look();

  function paint(box) {
    for (const el of box.querySelectorAll(".m,.eq")) {
      if (el.firstElementChild) continue;
      const block = el.classList.contains("eq");
      katex.render(el.textContent, el, {displayMode:block, macros:{...C.macros}, throwOnError:false, strict:"ignore"});
      if (block) continue;
      // 公式后的标点不落到下一行行首
      const next = el.nextSibling, mark = next && next.nodeType === 3 && /^[，。、；：？！）”]+/.exec(next.data), base = el.querySelectorAll(".base");
      if (mark && base.length) { const s = document.createElement("span"); s.className = "end"; s.textContent = mark[0]; base[base.length - 1].append(s); next.data = next.data.slice(mark[0].length); }
    }
  }

  // 括号里的长公式不能换行，窄屏略微缩小，最多缩到七成。
  function fit() { for (const e of main.querySelectorAll(".eq")) { e.style.fontSize = ""; const r = e.clientWidth / e.scrollWidth; if (e.clientWidth && r < .995) e.style.fontSize = Math.max(.7, r * .985) + "em"; } }
  let was = innerWidth; addEventListener("resize", () => { if (innerWidth !== was) { was = innerWidth; fit(); } }); main.addEventListener("toggle", fit, true); document.fonts.ready.then(fit);

  /* ---------- 演示，初值、算图和读数由各演示自己给出 ---------- */
  function lab(box, n) {
    const D = Demos[box.dataset.demo], s = {...D.start, ...JSON.parse(box.dataset.given)}, id = k => `f${n}-${k}`, [title, pk, picks] = D.preset;
    box.insertAdjacentHTML("beforeend", `<p class="say">${D.say}</p><div class="stage"></div>
      <div class="key">${D.key.map(([c, t, name]) => `<span><i style="border-color:var(${c});border-top-style:${t}"></i>${name}</span>`).join("")}</div>
      <fieldset class="ctl"><legend>${title}</legend><div>${picks.map(([v, name]) => `<button type="button" data-v="${v}">${name}</button>`).join("")}</div></fieldset>
      <div class="tune">${D.sliders.map(([k, name, lo, hi, step]) => `<label for="${id(k)}">${name}<output for="${id(k)}"></output><input type="range" id="${id(k)}" data-k="${k}" min="${lo}" max="${hi}" step="${step}"></label>`).join("")}</div>
      <dl class="nums"></dl><p class="told" role="status"></p>`);
    const stage = box.querySelector(".stage"); let width = 0;
    function show() {
      width = stage.clientWidth;
      stage.innerHTML = D.draw(s, D.scale[width < 520 ? 1 : 0]);
      for (const i of box.querySelectorAll("input")) { const t = D.sliders.find(x => x[0] === i.dataset.k)[5](s); i.value = s[i.dataset.k]; i.previousElementSibling.textContent = t; i.setAttribute("aria-valuetext", t); }
      for (const b of box.querySelectorAll("[data-v]")) b.setAttribute("aria-pressed", +b.dataset.v === s[pk]);
      box.querySelector(".nums").innerHTML = D.rows(s).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
      box.querySelector(".told").textContent = D.told(s);
    }
    box.addEventListener("input", e => { const k = e.target.dataset.k; if (k) { s[k] = Math.round(+e.target.value * 1000) / 1000; show(); } });
    box.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) { s[pk] = +b.dataset.v; show(); } });
    new ResizeObserver(() => { if (stage.isConnected && Math.abs(stage.clientWidth - width) > 4) show(); }).observe(stage);
    show();
  }

  /* ---------- 选择题 ---------- */
  const letters = a => a.map(i => "ABCD"[i]).join("、"), record = k => state.quiz[k] || {picks:[], sent:false}, taskOf = k => { const [c, n] = k.split("."); return lessons.get(c).tasks[n - 1]; };
  const right = (t, picks) => t.options.every((o, i) => picks.includes(i) === !!o[1]);
  function quiz(key) {
    const t = taskOf(key), {picks, sent} = record(key), n = key.split(".")[1], name = key.replace(".", "-"), multi = t.options.filter(o => o[1]).length > 1;
    const wrong = [], missed = [];
    const rows = t.options.map(([text, good, why], i) => {
      const on = picks.includes(i), st = !sent ? "" : on ? good ? "right" : "wrong" : good ? "missed" : "";
      if (st === "wrong") wrong.push(i); if (st === "missed") missed.push(i);
      const word = {right:"选对", wrong:"误选", missed:"正确项"}[st];
      return `<label class="answer ${st}"><input type="${multi ? "checkbox" : "radio"}" name="${name}" value="${i}"${on ? " checked" : ""}${sent ? " disabled" : ""}><span><b>${"ABCD"[i]}.</b> ${word ? `<strong>${word}</strong> ` : ""}${text}${sent ? `<small>${why}</small>` : ""}</span></label>`;
    }).join("");
    return `<h2 id="${name}-t">第 ${n} 题<small>${multi ? "多选" : "单选"}</small></h2><p class="prompt" id="${name}-p">${t.prompt}</p><div class="options" role="group" aria-labelledby="${name}-t ${name}-p">${rows}</div>
      <div class="verdict" role="status">${sent ? [wrong.length ? "误选 " + letters(wrong) : "", missed.length ? "正确项 " + letters(missed) : ""].filter(Boolean).join("，") || "选对了" : ""}</div>
      <div class="quiz-actions">${sent ? '<button type="button" data-retry>重新选择</button>' : '<button type="button" data-submit>提交判断</button>'}</div>`;
  }
  const standing = l => { const k = l.tasks.map((_, i) => l.code + "." + (i + 1)).filter(k => record(k).sent); return state.done[l.code] ? "已学" : k.some(x => !right(taskOf(x), record(x).picks)) ? "待订正" : k.length === l.tasks.length ? "已答对" : ""; };

  /* ---------- 页面 ---------- */
  function home(at) {
    const go = lessons.get(state.last) || C.lessons[0];
    return {tone:"Pine", title:"", focus:at ? "u" + at : "", html:`<section class="intro"><div><h1>${C.title}</h1><p class="sub">${C.subtitle}</p>
      <p>${C.intro}</p><p>${C.lead}</p>
      <div class="acts"><a class="go" href="#lesson/${go.code}">${state.last ? "继续" : "从头学起"}　${go.title}</a></div></div>
      <img src="${C.cover}" width="720" height="450" alt="${C.coverAlt}"></section>
      ${C.units.map(u => `<section class="chapter" data-tone="${u.tone}" id="u${u.code}" tabindex="-1"><div><h2>${u.title}</h2><p class="deck">${u.deck}</p></div><ol class="rows">${u.lessons.map(([c, t]) => { return `<li><a href="#lesson/${c}"><b>${c}</b><span>${t}</span><span class="ok">${standing(lessons.get(c))}</span></a></li>`; }).join("")}</ol></section>`).join("")}`};
  }
  const demos = () => ({tone:"Pine", title:"演示", html:`<div class="read"><h1>演示</h1><p class="lead">本册的演示集中放在这里，拖动滑块只改变一个量。推导在各课里。</p>
    ${C.demos.map(([code, title, kind, given]) => `<section class="lab field" data-demo="${kind}" data-given="${esc(JSON.stringify(given))}"><h2>${title}</h2><p class="say"><a href="#lesson/${code}">${code} ${lessons.get(code).title}</a></p></section>`).join("")}</div>`});
  const symbols = () => ({tone:"Pine", title:"符号对照", html:`<div class="read"><h1>符号对照</h1><p class="lead">本册符号，以及与知谱已有分册写法的关系。</p><div class="scroll" tabindex="0"><table class="data"><thead><tr><th scope="col">符号</th><th scope="col">本册含义</th><th scope="col">已有分册的写法</th></tr></thead><tbody>${C.symbols.map(r => `<tr><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div></div>`});
  function lesson(code, sub) {
    const l = lessons.get(code), u = unit(l.unit), i = all.findIndex(x => x[0] === code), near = (x, back) => !x ? '<a href="#home">目录</a>' : `<a href="#lesson/${x[0]}">${back ? "← " : ""}${x[1]}${back ? "" : " →"}</a>`;
    if (state.last !== code) { state.last = code; save(); }
    return {tone:u.tone, title:l.title, focus:/^q\d$/.test(sub || "") ? sub : "", html:`<div class="crumb"><a href="#home">${C.title}</a><span aria-hidden="true">/</span><a href="#unit/${u.code}">${u.title}</a></div>
      <div class="study"><article class="read"><p class="no">${code}</p><h1>${l.title}</h1><p class="lead">${l.pre.length ? `先修　${l.pre.map(p => Array.isArray(p) ? `<a href="${p[2]}">${p[0]} ${p[1]}</a>` : `<a href="#lesson/${p}">${p} ${lessons.get(p).title}</a>`).join("、")}<br>` : ""}</p>
      <p class="scene">${l.scene}</p><p class="lookfor"><b>想一想</b>${l.look}</p>${l.html}
      ${l.tasks.map((_, k) => `<section class="quiz" id="q${k + 1}" data-key="${code}.${k + 1}" tabindex="-1">${quiz(code + "." + (k + 1))}</section>`).join("")}
      ${l.links.length ? `<section class="linked"><h3>联读</h3><ul>${l.links.map(([a, t, url, why]) => `<li>${url ? `<a class="ext" href="${url}" target="_blank" rel="noopener">${a} ${t}</a>` : a}<small>${why}</small></li>`).join("")}</ul></section>` : ""}
      <section class="src"><h3>出处</h3><ul>${l.sources.map(([t, by, url]) => `<li><a class="ext" href="${url}" target="_blank" rel="noopener">${t}</a><small>${by}</small></li>`).join("")}</ul></section>
      <details class="journal"><summary>个人笔记 · 可选</summary><label for="note">本课笔记</label><textarea id="note" data-note="${code}" placeholder="只保存在当前浏览器，不计分">${esc(state.notes[code] || "")}</textarea></details>
      <p class="finish"><button class="mark" type="button" aria-pressed="${!!state.done[code]}" data-done="${code}">${state.done[code] ? "已学完" : "标记学完"}</button></p>
      <div class="pager">${near(all[i - 1], true)}${near(all[i + 1], false)}</div></article>
      <aside class="rail"><h2>${u.title}</h2><ol>${u.lessons.map(([c, t]) => `<li><a href="#lesson/${c}"${c === code ? ' aria-current="page"' : ""}>${c} ${t}</a></li>`).join("")}</ol></aside></div>`};
  }
  const jump = id => { const n = document.getElementById(id); if (n) { n.focus({preventScroll:true}); n.scrollIntoView({block:"start"}); } };
  let ready = false;
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    const [kind, id, sub] = location.hash.slice(1).split("/");
    const page = kind === "lesson" && lessons.has(id) ? lesson(id, sub) : kind === "unit" && unit(id) ? home(id) : kind === "symbols" ? symbols() : kind === "demos" ? demos() : home();
    main.innerHTML = `<p id="storage-note" role="status"${stored ? " hidden" : ""}>浏览器未能保存记录，刷新后可能丢失。</p>` + page.html;
    document.body.dataset.tone = page.tone;
    document.title = (page.title ? page.title + " · " : "") + C.title + " · 物谱";
    paint(main); fit();
    main.querySelectorAll(".field").forEach(lab);
    for (const a of document.querySelectorAll("header nav a")) a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + (kind || "home"));
    if (page.focus) jump(page.focus); else if (ready) { scrollTo(0, 0); main.focus({preventScroll:true}); }
    ready = true;
  }
  main.addEventListener("change", e => { const c = e.target.closest(".quiz"); if (!c) return; state.quiz[c.dataset.key] = {picks:[...c.querySelectorAll("input:checked")].map(x => +x.value), sent:false}; c.querySelector(".verdict").textContent = ""; save(); });
  main.addEventListener("input", e => { const k = e.target.dataset.note; if (k) { if (e.target.value.trim()) state.notes[k] = e.target.value; else delete state.notes[k]; save(); } });
  main.addEventListener("click", e => {
    const b = e.target.closest("[data-submit],[data-retry],[data-done]"); if (!b) return;
    if (b.dataset.done) { const k = b.dataset.done; if (state.done[k]) delete state.done[k]; else state.done[k] = 1; b.setAttribute("aria-pressed", !!state.done[k]); b.textContent = state.done[k] ? "已学完" : "标记学完"; save(); return; }
    const c = b.closest(".quiz"), key = c.dataset.key, r = record(key);
    if (b.hasAttribute("data-submit") && !r.picks.length) { c.querySelector(".verdict").textContent = "请先选择答案。"; return; }
    state.quiz[key] = b.hasAttribute("data-retry") ? {picks:[], sent:false} : {...r, sent:true}; save();
    c.innerHTML = quiz(key); paint(c); jump(c.id);
  });
  addEventListener("hashchange", render);
  render();
})();
