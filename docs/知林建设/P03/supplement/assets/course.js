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
/* P03 补充单元五个演示：转动参考系、对称陀螺、氢原子、共振跃迁、直线拟合。网页、讲义和测试共用，接口与 demos.js 相同。 */
const Demos = (() => {
  "use strict";
  const {INK, SOFT, HAIR, PAPER, POS, NEG, SUM, f1, arrow, open, text, it, sub, frame} = (typeof Fields !== "undefined" ? Fields : require("./fields.js")).kit;
  const num = (v, n = 2) => { const s = v.toFixed(n).replace("-", "−"); return /^−[0.]+$/.test(s) ? s.slice(1) : s; }, W = 720, H = 405, {sin, cos, sqrt, abs, PI, exp, hypot, min, max} = Math;
  const back = `<rect width="${W}" height="${H}" fill="${PAPER}"/>`, scale = [1, 1.5, 1.45];
  const seg = (a, b, c, w, dash) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${f1(w)}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const way = (p, c, w, dash, o) => p.length > 1 ? `<path d="M${p.map(q => f1(q[0]) + " " + f1(q[1])).join("L")}" fill="none" stroke="${c}" stroke-width="${f1(w)}"${dash ? ` stroke-dasharray="${dash}"` : ""}${o ? ` stroke-opacity="${o}"` : ""} stroke-linejoin="round"/>` : "";
  const ring = (x, y, r, c, w, fill = "none") => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" stroke="${c}" stroke-width="${f1(w)}"/>`;

  /* ---------- 转盘：半径 2 m，冰面无摩擦，逆时针转动。盘外坐标系里是匀速直线 ---------- */
  const RD = 2, rotor = {
    start:{kind:0, w:1, v:1, t:1.5}, scale,
    say:"左图是盘外的人看到的，右图是盘上的人看到的，两边是同一时刻的同一个冰球。转盘半径 2 米，盘上的粗线是跟着盘转的记号。冰面没有摩擦。",
    sliders:[["w", "转动角速度", 0, 2, .1, s => num(s.w, 1) + " rad/s"], ["v", "推出的速度", 0, 2, .1, s => num(s.v, 1) + " m/s"], ["t", "时间", 0, 6, .1, s => num(s.t, 1) + " s"]],
    preset:["怎样推", "kind", [[0, "从中心向外"], [1, "从 1.5 米处向中心"]]],
    key:[["--g-sum", "solid", "走过的路"], ["--g-sum", "dashed", "以后的路"], ["--g-pos", "solid", "盘上看到的科里奥利加速度"]],
    from(s) { return s.kind ? {p:[0, -1.5], u:[1.5 * s.w, s.v]} : {p:[0, 0], u:[0, s.v]}; }, // 盘外坐标系里的初位置与初速度
    leave(s) { const {p, u} = this.from(s), a = u[0] ** 2 + u[1] ** 2, b = p[0] * u[0] + p[1] * u[1], c = p[0] ** 2 + p[1] ** 2 - RD * RD; return a < 1e-12 ? Infinity : (-b + sqrt(b * b - a * c)) / a; },
    at(s, t) { const {p, u} = this.from(s), x = p[0] + u[0] * t, y = p[1] + u[1] * t, c = cos(s.w * t), n = sin(s.w * t); return {out:[x, y], on:[c * x + n * y, -n * x + c * y], von:[c * u[0] + n * u[1] + s.w * (-n * x + c * y), -n * u[0] + c * u[1] - s.w * (c * x + n * y)]}; },
    read(s) { const end = this.leave(s), t = min(s.t, end), q = this.at(s, t), v = hypot(...q.von), r = hypot(...q.out); return {...q, t, end, gone:s.t >= end, v, r, cor:[2 * s.w * q.von[1], -2 * s.w * q.von[0]], cen:s.w ** 2 * r, speed:hypot(...this.from(s).u)}; },
    draw(s, big = 1) {
      const v = this.read(s), w = big ** .5, R = 150, cy = 216, far = min(v.end, 30), put = (c, p) => [c + p[0] * R / RD, cy - p[1] * R / RD]; let g = back;
      for (const [c, k, name] of [[182, "out", "盘外看"], [538, "on", "盘上看"]]) {
        const path = (a, b) => b - a < 1e-9 ? [] : Array.from({length:201}, (_, i) => put(c, this.at(s, a + (b - a) * i / 200)[k])), turn = k === "out" ? s.w * v.t : 0, m = put(c, [RD * cos(turn), RD * sin(turn)]);
        g += ring(c, cy, R, HAIR, 2.4) + seg([c, cy], m, HAIR, 6 * w) + ring(c, cy, 4, SOFT, 1.5) + way(path(v.t, far), SUM, 2 * w, "5 6") + way(path(0, v.t), SUM, 3.6 * w);
        const q = put(c, v[k]), n = hypot(...v.cor); if (k === "on" && n > .05) { const L = min(70, 18 * n + 14); g += arrow(q[0], q[1], q[0] + v.cor[0] / n * L, q[1] - v.cor[1] / n * L, POS, 2.8 * w, 9 * w); }
        g += `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${f1(7 * w)}" fill="${SUM}" stroke="${PAPER}" stroke-width="2"/>` + text(c, 20 + 10 * big, name, {size:15.5 * big, halo:4});
      }
      return open(W, H, `转盘上的冰球，角速度 ${s.w}，${s.kind ? "推向中心" : "从中心推出"}`) + g + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["离中心", num(v.r) + " m"], ["盘外与盘上的速度", `${num(v.speed)}、${num(v.v)} m/s`], ["科里奥利加速度", num(hypot(...v.cor)) + " m/s²"], ["离心加速度", num(v.cen) + " m/s²"]]; },
    told(s) { const v = this.read(s); return (v.gone ? `${num(v.end, 1)} 秒时冰球滑出转盘。` : "") + (s.w === 0 ? "盘不转，两个人看到的一样，没有惯性力。" : s.v === 0 ? s.kind ? "冰球原来跟着盘转，松手后沿切线直走。盘上的人看见它先向外滑，再向右偏。" : "冰球停在中心，两个惯性力都是零。" : "盘外看是匀速直线。盘上看，路线始终向右弯，离中心越远，看到的速度越大。"); },
    stills:[[{kind:0}, "从中心推出。盘外是直线，盘上是向右弯的螺线。"], [{kind:0, w:2, t:2}, "角速度加倍。盘外的直线不变，盘上弯得更厉害。"], [{kind:1, w:1, v:1.5, t:1}, "从 1.5 米处推向中心。冰球没有经过中心，从旁边滑过。"]],
  };

  /* ---------- 对称陀螺：课文里的玩具陀螺，数值积分 θ 与 φ ---------- */
  const TOP = {I1:1.825e-4, I3:4.5e-5, G:.1 * 9.8 * .04}, PUSH = [0, .5, -1]; // 松手时的进动角速度，以慢进动为单位
  const top = {
    start:{kind:0, n:40, th:30, t:1}, scale,
    say:"左图是陀螺轴端画出的曲线，从斜上方看。右图是倾角随时间的变化。数据取课文里的玩具陀螺，尖端固定，不计摩擦，也没有计入桌面的阻挡。",
    sliders:[["n", "每秒转数", 25, 100, 1, s => s.n + " 转"], ["th", "松手时的倾角", 10, 60, 1, s => s.th + "°"], ["t", "时间", .1, 2, .05, s => num(s.t) + " s"]],
    preset:["怎样松手", "kind", [[0, "静止松手"], [1, "顺着进动推一下"], [2, "逆着进动推一下"]]],
    key:[["--g-sum", "solid", "轴端的路线与倾角"], ["--g-ink", "dashed", "松手时的倾角"]],
    spin:s => TOP.I3 * 2 * PI * s.n,
    run(s, T = s.t) { // 两个守恒量给出 φ 的变化率，四阶龙格–库塔积分 θ
      const p = this.spin(s), a = s.th * PI / 180, slow = TOP.G / p, f0 = PUSH[s.kind] * slow, pf = TOP.I1 * f0 * sin(a) ** 2 + p * cos(a), {I1, G} = TOP;
      const rate = q => (pf - p * cos(q)) / I1 / sin(q) ** 2, d = ([q, u]) => { const f = rate(q); return [u, f * f * sin(q) * cos(q) - p / I1 * f * sin(q) + G / I1 * sin(q), f]; };
      const N = Math.ceil(T / 5e-4), h = T / N, out = [[0, a, 0, 0]]; let y = [a, 0, 0];
      for (let i = 1; i <= N; i++) { const add = (k, m) => y.map((v, j) => v + m * k[j]), k1 = d(y), k2 = d(add(k1, h / 2)), k3 = d(add(k2, h / 2)), k4 = d(add(k3, h)); y = y.map((v, j) => v + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); out.push([i * h, y[0], y[2], y[1]]); }
      return {path:out, slow, pf, p, wn:p / I1, energy:([, q, , u]) => .5 * I1 * u * u + (pf - p * cos(q)) ** 2 / 2 / I1 / sin(q) ** 2 + G * cos(q)};
    },
    read(s) { const r = this.run(s), long = this.run(s, 2).path, q = long.map(o => o[1]), e = long[long.length - 1]; return {...r, lo:min(...q) * 180 / PI, hi:max(...q) * 180 / PI, mean:e[2] / e[0]}; },
    draw(s, big = 1) {
      const v = this.read(s), w = big ** .5, c = [176, 300], L = min(260, 166 / sin((s.th + 9) * PI / 180)), el = 38 * PI / 180, P = (q, f) => [c[0] + L * sin(q) * sin(f), c[1] - L * (cos(q) * cos(el) - sin(q) * cos(f) * sin(el))], a = s.th * PI / 180; let g = back;
      const circle = q => Array.from({length:91}, (_, i) => P(q, i * PI / 45)), e = v.path[v.path.length - 1], end = P(e[1], e[2]), d = v.path.filter((_, i) => !(i % 3) || i === v.path.length - 1);
      g += seg([c[0], c[1] + 10], [c[0], 20], HAIR, 2) + way(circle(a), INK, 1.5, "5 5") + way(d.map(o => P(o[1], o[2])), SUM, 2.6 * w) + seg(c, end, INK, 3.4 * w) + `<circle cx="${c[0]}" cy="${c[1]}" r="4" fill="${INK}"/><circle cx="${f1(end[0])}" cy="${f1(end[1])}" r="${f1(6 * w)}" fill="${SUM}" stroke="${PAPER}" stroke-width="2"/>`;
      const pad = max(1, (v.hi - v.lo) * .15), lo = Math.floor(v.lo - pad), hi = Math.ceil(v.hi + pad), step = [1, 2, 5, 10, 20].find(x => (hi - lo) / x <= 6), ticks = []; for (let k = Math.ceil(lo / step) * step; k <= hi; k += step) ticks.push(k);
      const m = Math.min(2, .4), t0 = max(0, s.t - m), F = frame([t0, t0 + m, [0, 1, 2, 3, 4].map(k => Math.round((t0 + k * m / 4) * 1000) / 1000)], [lo, hi, ticks], "时间，秒", "", big, [372 + 26 * big, 20 + 24 * big, W - 16 - 8 * big, H - 14 - 34 * big]);
      g += text(366, 14 + 13 * big, "倾角，度", {a:"start", size:14.7 * big}) + F.g + F.line(() => s.th, INK, 1.5, {dash:"5 5"}) + way(v.path.filter(o => o[0] >= t0 - 1e-9).map(o => [F.X(o[0]), F.Y(o[1] * 180 / PI)]), SUM, 2.8 * w) + F.dot(s.t, e[1] * 180 / PI, SUM);
      return open(W, H, `每秒 ${s.n} 转的陀螺从倾角 ${s.th} 度松手后的路线`) + g + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["平均进动角速度", num(v.mean) + " rad/s"], ["慢进动公式", num(v.slow) + " rad/s"], ["倾角范围", `${num(v.lo, 1)}° 到 ${num(v.hi, 1)}°`], ["章动频率，快转公式", num(v.wn / 2 / PI, 1) + " 次/s"]]; },
    told(s) { const small = this.read(s); return ["松手时轴不动，先下沉，进动随即出现，到最低处最快。轴端画出一串尖点，尖点就是速度为零的时刻。", "顺着推，轴端始终向前，画出波浪线。推得正好等于稳定进动的角速度时，波浪消失。", "逆着推，轴端在最高处向后退，画出带圈的曲线。"][s.kind] + (small.hi - small.lo < 1 ? " 转得这么快，点头的幅度不到一度，肉眼只看到平稳的进动。" : ""); },
    stills:[[{kind:0}, "静止松手。轴端画出一串尖点。"], [{kind:1}, "顺着进动推一下。曲线变成波浪。"], [{kind:2}, "逆着进动推一下。曲线打圈。"], [{kind:0, n:90}, "每秒 90 转。章动小而快，进动变慢。"]],
  };

  /* ---------- 氢原子径向分布，长度以玻尔半径为单位 ---------- */
  const fact = n => n < 2 ? 1 : n * fact(n - 1), WIDE = [8, 20, 32, 54, 80], ER = 13.605693, LET = "spd";
  const hydro = {
    start:{l:0, nr:1, r:4}, scale,
    say:"曲线是电子离核距离的概率密度，即波函数的径向部分平方再乘以距离的平方。阴影面积是电子在选定半径以内的概率。横轴的范围随状态改变，看刻度。",
    sliders:[["nr", "径向节点数", 0, 2, 1, s => s.nr + " 个"], ["r", "半径", 0, 40, .5, s => num(s.r, 1) + " a"]],
    preset:["角动量量子数", "l", [[0, "0，s 态"], [1, "1，p 态"], [2, "2，d 态"]]],
    key:[["--g-sum", "solid", "径向概率密度"], ["--g-pos", "dashed", "平均半径"]],
    wave(nr, l) { const n = nr + l + 1, c = [1]; for (let k = 0; k < nr; k++) c.push(c[k] * 2 * (k + l + 1 - n) / (k + 1) / (k + 2 * l + 2)); let z = 0; c.forEach((a, i) => c.forEach((b, j) => { const p = 2 * l + 2 + i + j; z += a * b * fact(p) / 2 ** (p + 1); })); const N = 1 / sqrt(z * n); return r => { const x = r / n; let q = 0; for (let k = nr; k >= 0; k--) q = q * x + c[k]; return N * x ** (l + 1) * exp(-x) * q; }; },
    read(s) { const n = s.nr + s.l + 1, u = this.wave(s.nr, s.l), f = r => u(r) ** 2, M = 400, h = s.r / M; let p = 0; if (s.r) { for (let i = 0; i <= M; i++) p += (i % M ? i % 2 ? 4 : 2 : 1) * f(i * h); p *= h / 3; }
      let best = 0, at = 0; for (let i = 0; i <= 8000; i++) { const r = i * WIDE[n - 1] / 8000, y = f(r); if (y > best) { best = y; at = r; } } return {n, f, p, best, at, mean:(3 * n * n - s.l * (s.l + 1)) / 2, E:-ER / n / n}; },
    draw(s, big = 1) {
      const v = this.read(s), w = big ** .5, x = WIDE[v.n - 1], st = [2, 5, 8, 9, 20][v.n - 1], st2 = [.1, .05, .02, .02, .01][v.n - 1], ymax = Math.ceil(v.best * 1.12 / st2) * st2, F = frame([0, x, Array.from({length:Math.floor(x / st) + 1}, (_, i) => i * st)], [0, ymax, Array.from({length:Math.round(ymax / st2) + 1}, (_, i) => Math.round(i * st2 * 100) / 100)], "离核距离，玻尔半径", "概率密度", big, [30 + 34 * big, 16 + 24 * big, W - 26, H - 12 - 34 * big]), e = min(s.r, x);
      let g = back + F.fill(v.f, () => 0, 0, e, NEG, .3) + F.g + F.line(v.f, SUM, 3.4 * w) + F.mark(v.mean, POS, "6 5"); if (s.r <= x) g += F.dot(s.r, v.f(s.r), SUM);
      return open(W, H, `氢原子 ${v.n}${LET[s.l]} 态的径向概率密度`) + g + text(W - 30, F.t + 14 * big, `${v.n}${LET[s.l]} 态`, {a:"end", size:18 * big, halo:5}) + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["能量", num(v.E, 3) + " eV"], ["半径以内的概率", num(v.p, 3)], ["最可几半径", num(v.at, 1) + " a"], ["平均半径", num(v.mean, 1) + " a"]]; },
    told(s) { const v = this.read(s), nr = s.nr; return `主量子数 n = ${nr} + ${s.l} + 1 = ${v.n}。` + (nr ? `曲线有 ${nr} 处降到零，把电子云分成 ${nr + 1} 层。` : "曲线只有一个峰，峰恰在 n² 倍玻尔半径处。") + (s.l === 0 ? "s 态有一部分伸到核的附近。" : "离心势垒把电子推离原子核，靠近核的概率很小。"); },
    stills:[[{l:0, nr:0, r:1}, "1s 态。玻尔半径以内的概率是 0.323。"], [{l:0, nr:1, r:2}, "2s 态。节点在 2a，里面还有一个小峰。"], [{l:1, nr:0, r:4}, "2p 态。能量与 2s 相同，没有节点，峰在 4a。"]],
  };

  /* ---------- 两能级共振跃迁：角频率以 10³ rad/s，时间以 ms ---------- */
  const rabi = {
    start:{d:1, t:3, w:1}, scale,
    say:"左图是跃迁概率随照射时间的变化，右图是照射到选定时间时，概率随失谐的变化。实线是精确解，虚线是一阶微扰。两图的圆点是同一个状态。",
    sliders:[["d", "失谐", -5, 5, .1, s => num(s.d, 1) + "×10³ rad/s"], ["t", "照射时间", .1, 12, .1, s => num(s.t, 1) + " ms"], ["w", "拉比频率", .2, 2, .1, s => num(s.w, 1) + "×10³ rad/s"]],
    preset:["常用失谐", "d", [[0, "共振"], [1, "偏一点"], [3, "偏得多"]]],
    key:[["--g-sum", "solid", "精确解"], ["--g-pos", "dashed", "一阶微扰"]],
    exact(d, t, w) { const q = hypot(d, w); return (w / q * sin(q * t / 2)) ** 2; },
    first(d, t, w) { return abs(d) < 1e-9 ? (w * t / 2) ** 2 : (w / d * sin(d * t / 2)) ** 2; },
    read(s) { return {p:this.exact(s.d, s.t, s.w), one:this.first(s.d, s.t, s.w), top:s.w ** 2 / (s.w ** 2 + s.d ** 2), q:hypot(s.d, s.w)}; },
    draw(s, big = 1) {
      const v = this.read(s), w = big ** .5, mid = 360, y = [0, 1.05, [0, .25, .5, .75, 1]], F = frame([0, 12, [0, 3, 6, 9, 12]], y, "照射时间，ms", "跃迁概率", big, [22 + 32 * big, 14 + 24 * big, mid - 8, H - 12 - 34 * big]), G = frame([-5, 5, [-4, -2, 0, 2, 4]], y, "失谐，10³ rad/s", "", big, [mid + 18 + 32 * big, 14 + 24 * big, W - 18, H - 12 - 34 * big]);
      const g = back + F.g + F.line(t => this.first(s.d, t, s.w), POS, 2 * w, {dash:"7 5"}) + F.line(t => this.exact(s.d, t, s.w), SUM, 3.2 * w) + F.mark(s.t, SOFT, "4 4") + F.dot(s.t, v.p, SUM) + G.g + G.line(d => this.first(d, s.t, s.w), POS, 2 * w, {dash:"7 5"}) + G.line(d => this.exact(d, s.t, s.w), SUM, 3.2 * w) + G.mark(s.d, SOFT, "4 4") + G.dot(s.d, v.p, SUM);
      return open(W, H, `失谐 ${s.d}、拉比频率 ${s.w} 时的跃迁概率`) + g + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["精确概率", num(v.p, 3)], ["一阶微扰", num(v.one, 3) + (v.one > 1 ? "，已失效" : "")], ["最多能达到", num(v.top, 3)], ["广义拉比频率", num(v.q) + "×10³ rad/s"]]; },
    told(s) { const v = this.read(s); return (abs(s.d) < 1e-9 ? "正好共振，概率在 0 与 1 之间来回，照射时间合适就能完全翻转。" : v.top < .2 ? "失谐远大于拉比频率，概率始终很小，振荡更快。一阶微扰的幅度大体正确，时间长了，振荡的快慢会有偏差。" : "有失谐，原子不能完全翻转，振荡比共振时快。") + (v.one > 1 ? "微扰给出的概率超过 1，这个公式不能再用。" : abs(v.one - v.p) < .02 ? "在选定的时刻，两种算法几乎相同。" : "在选定的时刻，微扰已有明显误差。"); },
    stills:[[{d:0, t:3.1}, "共振，照射时间约为 π 除以拉比频率。几乎完全翻转，微扰公式已失效。"], [{d:3, t:3.1}, "失谐为拉比频率的三倍。概率不超过十分之一，微扰大体可用。"], [{d:0, t:9.4, w:.3}, "拉比频率减小，照射时间加长。右图的峰明显变窄。"]],
  };

  /* ---------- 直线拟合：真实关系 y = 2 + 1.5x，误差样本由固定的随机序列给出 ---------- */
  const rand = k => { let a = k * 7919 + 17; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const gauss = (k, n) => { const r = rand(k); return Array.from({length:n}, () => sqrt(-2 * Math.log(1 - r())) * cos(2 * PI * r())); };
  const fit = {
    start:{kind:0, s:1, n:8, r:3}, scale,
    say:"左图的圆点是模拟的测量值，实线是最小二乘直线，虚线是真实的关系 y = 2 + 1.5x。右图是残差，即圆点到实线的竖直距离。换一组误差，就像把实验重做一次。",
    sliders:[["s", "误差的标准差", 0, 2, .1, s => num(s.s, 1)], ["n", "点数", 4, 20, 1, s => s.n + " 个"], ["r", "第几组误差", 1, 12, 1, s => "第 " + s.r + " 组"]],
    preset:["数据", "kind", [[0, "符合直线"], [1, "有一个离群点"], [2, "真实关系是弯的"]]],
    key:[["--g-sum", "solid", "最小二乘直线"], ["--g-ink", "dashed", "真实关系"], ["--g-pos", "solid", "残差"]],
    truth:(k, x) => 2 + 1.5 * x + (k === 2 ? .12 * ((x - 5.5) ** 2 - 8) : 0),
    data(s) { const e = gauss(s.r, 20), out = s.n - 2; return Array.from({length:s.n}, (_, i) => { const x = 1 + 9 * i / (s.n - 1); return [x, this.truth(s.kind, x) + s.s * e[i] + (s.kind === 1 && i === out ? -7 : 0)]; }); },
    read(s) { const p = this.data(s), n = p.length, mx = p.reduce((a, q) => a + q[0], 0) / n, my = p.reduce((a, q) => a + q[1], 0) / n; let xx = 0, xy = 0, yy = 0; for (const [x, y] of p) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; } const b = xy / xx, a = my - b * mx, res = p.map(([x, y]) => y - a - b * x), S = res.reduce((t, e) => t + e * e, 0), sd = sqrt(S / (n - 2)); return {p, a, b, res, sd, ub:sd / sqrt(xx), ua:sd * sqrt(1 / n + mx * mx / xx), rho:xy / sqrt(xx * yy), S}; },
    draw(s, big = 1) {
      const v = this.read(s), w = big ** .5, mid = 400, F = frame([0, 11, [0, 2, 4, 6, 8, 10]], [-2, 24, [0, 5, 10, 15, 20]], "x", "y", big, [18 + 26 * big, 14 + 22 * big, mid - 6, H - 12 - 34 * big]), m = max(2, Math.ceil(max(...v.res.map(abs)) * 1.15)), st = m > 4 ? 2 : 1, tk = []; for (let k = -Math.floor(m / st) * st; k <= m; k += st) tk.push(k);
      const G = frame([0, 11, [0, 2, 4, 6, 8, 10]], [-m, m, tk], "x", "", big, [mid + 14 + 26 * big, 14 + 22 * big, W - 16, H - 12 - 34 * big]); let g = back + text(mid + 14, 8 + 13 * big, "残差", {a:"start", size:14.7 * big}) + F.g + F.line(x => this.truth(s.kind, x), INK, 1.8 * w, {dash:"6 5"}) + F.line(x => v.a + v.b * x, SUM, 3 * w) + G.g;
      v.p.forEach(([x, y], i) => { g += seg([F.X(x), F.Y(y)], [F.X(x), F.Y(v.a + v.b * x)], POS, 1.8 * w) + seg([G.X(x), G.Y(0)], [G.X(x), G.Y(v.res[i])], POS, 2.4 * w); }); v.p.forEach(([x, y], i) => { g += F.dot(x, y, SUM) + G.dot(x, v.res[i], POS); });
      return open(W, H, "模拟数据、最小二乘直线与残差") + g + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["斜率", `${num(v.b)} ± ${num(v.ub)}`], ["截距", `${num(v.a)} ± ${num(v.ua)}`], ["残差的标准差", num(v.sd)], ["相关系数", num(v.rho, 3)]]; },
    told(s) { const v = this.read(s), far = v.ub > 1e-9 ? abs(v.b - 1.5) / v.ub : 0; return s.kind === 1 ? "倒数第二个点偏低 7 个单位，直线被它拉斜，其他点的残差也跟着排成斜线。先查它为什么偏，再决定怎么处理。" : s.kind === 2 ? s.s > .8 ? "误差已经和弯曲的幅度差不多，从残差里不容易看出弧形。减小误差或增加点数，弧形才会显出来。" : "残差中间为负、两头为正，说明漏了弯曲项。相关系数仍然接近 1，不能靠它判断模型。" : s.s === 0 ? "没有误差，直线与真实关系重合。" : `斜率与真值 1.5 相差 ${num(far, 1)} 个标准不确定度。多换几组，大约六成的情形不超过 1。`; },
    stills:[[{kind:0}, "符合直线。残差有正有负，没有规律。"], [{kind:1}, "一个离群点把整条直线拉斜。"], [{kind:2, s:.3, n:12}, "真实关系是弯的。残差排成弧形。"]],
  };
  return {rotor, top, hydro, rabi, fit};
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
