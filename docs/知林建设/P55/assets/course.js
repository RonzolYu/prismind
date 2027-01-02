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
/* 固体物理四个演示：粉末衍射、双原子链、克勒尼希–彭尼能带、掺杂半导体。网页、讲义和测试共用，接口与 demos.js 相同。 */
const Demos = (() => {
  "use strict";
  const {INK, SOFT, HAIR, PAPER, POS, NEG, SUM, f1, arrow, open, text, it, sub, frame} = (typeof Fields !== "undefined" ? Fields : require("./fields.js")).kit;
  const num = (v, n = 2) => { const s = v.toFixed(n).replace("-", "−"); return /^−[0.]+$/.test(s) ? s.slice(1) : s; }, W = 720, H = 405, {sin, cos, sqrt, abs, PI, exp, log, log10} = Math;
  const back = `<rect width="${W}" height="${H}" fill="${PAPER}"/>`, scale = [1, 1.5, 1.45];
  const seg = (a, b, c, w, dash) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${f1(w)}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const sci = v => { let e = Math.floor(log10(v)), m = v / 10 ** e; if (m >= 9.95) { m /= 10; e++; } return num(m, 1) + "×10" + String(e).replace(/[-\d]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]); };

  /* ---------- 粉末衍射：边长与波长以 nm，角度以度 ---------- */
  const BASE = {0:[[0, 0, 0]], 1:[[0, 0, 0], [.5, .5, .5]], 2:[[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0]]}; BASE[3] = BASE[2].concat(BASE[2].map(p => p.map(v => v + .25)));
  const KIND = ["简单立方", "体心立方", "面心立方", "金刚石"];
  const xrd = {
    start:{kind:1, a:.36, lam:.154}, scale,
    say:"每条竖线是一个衍射峰，高度为结构因子的平方乘以方向的个数，没有计入原子形状因子和角度因子。灰色虚线是简单立方会有、这种结构却消失的峰。数字是指数。",
    sliders:[["a", "晶胞边长", .25, .6, .01, s => num(s.a) + " nm"], ["lam", "X 光波长", .07, .16, .002, s => num(s.lam, 3) + " nm"]],
    preset:["结构", "kind", KIND.map((n, i) => [i, n])],
    key:[["--g-sum", "solid", "看得到的峰"], ["--g-ink", "dashed", "消失的峰"]],
    peaks(s) { // 按指数平方和归并；同一平方和可以有几组不同的指数，强度相加
      const top = Math.floor((2 * s.a / s.lam) ** 2 + 1e-9), m = Math.floor(sqrt(top)), q = {}, b = BASE[s.kind];
      for (let h = 0; h <= m; h++) for (let k = 0; k <= h; k++) for (let l = 0; l <= k; l++) {
        const n = h * h + k * k + l * l; if (!n || n > top) continue;
        let re = 0, im = 0; for (const p of b) { const t = -2 * PI * (h * p[0] + k * p[1] + l * p[2]); re += cos(t); im += sin(t); }
        const order = h === k && k === l ? 1 : h === k || k === l ? 3 : 6, multi = order * 2 ** [h, k, l].filter(v => v).length, S = (re * re + im * im) / b.length ** 2;
        const o = q[n] ||= {n, I:0, S:0, name:""}; o.I += multi * S; if (S > 1e-9 || !o.name) { if (S > 1e-9 && o.S < 1e-9) o.name = ""; o.name ||= `${h}${k}${l}`; } o.S = Math.max(o.S, S); }
      return Object.values(q).map(o => ({...o, angle:2 * Math.asin(Math.min(1, s.lam * sqrt(o.n) / 2 / s.a)) * 180 / PI})).sort((x, y) => x.n - y.n);
    },
    read(s) { const p = this.peaks(s), on = p.filter(o => o.S > 1e-9); return {all:p, on, gone:p.length - on.length}; },
    draw(s, big = 1) {
      const v = this.read(s), F = frame([0, 180, [0, 30, 60, 90, 120, 150, 180]], [0, 1.32, []], "衍射角 2θ，度", "相对强度", big), m = Math.max(1, ...v.on.map(o => o.I)), w = big ** .5; let g = back + F.g + seg([F.X(0), F.Y(0)], [F.X(180), F.Y(0)], SOFT, 1.4), last = -99;
      for (const o of v.all) if (o.S < 1e-9) g += seg([F.X(o.angle), F.Y(0)], [F.X(o.angle), F.Y(.13)], SOFT, 1.6 * w, "4 3");
      for (const o of v.on) { const x = F.X(o.angle), y = F.Y(o.I / m); g += seg([x, F.Y(0)], [x, y], SUM, 3.2 * w); if (x - last > 31 * big) { g += text(x, y - 7, o.name, {size:13.5 * big, c:SUM, halo:4}); last = x; } }
      return open(W, H, `${KIND[s.kind]}晶体的粉末衍射峰`) + g + text(W - 16, F.t + 6 * big, KIND[s.kind], {a:"end", size:17 * big, halo:5}) + "</svg>";
    },
    rows(s) { const v = this.read(s), o = v.on; return [["晶胞内的原子", BASE[s.kind].length + " 个"], ["第一个峰", o[0] ? `${o[0].name}，${num(o[0].angle, 1)}°` : "没有"], ["前几个峰的平方和", o.slice(0, 5).map(p => p.n).join("、") || "没有"], ["看得到与消失", `${o.length} 个，${v.gone} 个`]]; },
    told(s) { return ["每一组指数都有峰，只缺平方和为 7、15 这类凑不出来的数。", "指数之和为奇数的峰消失，晶胞中心的原子与顶点的原子恰好反相。平方和按 2、4、6、8 排列。", "指数奇偶不全相同的峰消失，留下的平方和依次为 3、4、8、11、12。", "在面心立方的规则之外，(200)、(222) 等也消失，基元里的两个原子反相。"][s.kind]; },
    stills:[[{kind:1}, "体心立方，边长 0.36 nm，铜靶波长 0.154 nm。第一个峰是 (110)，(100) 与 (111) 消失。"], [{kind:2}, "同样的边长换成面心立方。第一个峰是 (111)，与 (200) 靠得很近。"], [{kind:3}, "金刚石结构。(200) 也消失，(111) 与 (220) 之间空了一段。"]],
  };

  /* ---------- 双原子链：轻原子质量与力常数取 1，重原子质量 r，波矢以 π/a 为单位 ---------- */
  const chain = {
    start:{k:.3, r:2, branch:1}, scale,
    say:"上图是两支色散曲线，阴影是频隙，圆点是选中的振动。下图是同一时刻的原子，大圆重、小圆轻。位移本来沿着链，这里画成竖直方向，便于看清。",
    sliders:[["k", "波矢", 0, 1, .05, s => num(s.k) + " π/a"], ["r", "质量之比", 1, 4, .25, s => num(s.r)]],
    preset:["振动支", "branch", [[0, "声学支"], [1, "光学支"]]],
    key:[["--g-sum", "solid", "声学支"], ["--g-pos", "solid", "光学支"]],
    square(r, k, up) { const u = r / (1 + r), q = 1 - 4 * u * u / r * sin(k * PI / 2) ** 2; return (1 + (up ? 1 : -1) * sqrt(Math.max(0, q))) / u; },
    read(s) {
      const top = sqrt(2 * (1 + s.r) / s.r), w2 = this.square(s.r, s.k, s.branch), c = cos(s.k * PI / 2); // 位移之比：轻原子对重原子，都按各自所在处的相位计
      const ratio = s.r === 1 ? (s.branch ? -1 : 1) : s.k === 1 ? (s.branch ? -Infinity : 0) : (2 - s.r * w2) / 2 / c, h = 1e-4, a = Math.min(1 - h, Math.max(h, s.k)), slope = (sqrt(this.square(s.r, a + h, s.branch)) - sqrt(this.square(s.r, a - h, s.branch))) / 2 / h / PI;
      return {w:sqrt(Math.max(0, w2)), top, ratio, low:sqrt(2 / s.r), high:sqrt(2), group:s.k === 0 && s.branch || s.k === 1 && s.r !== 1 ? 0 : slope, sound:1 / sqrt(2 * (1 + s.r))};
    },
    shift(s, x, light) { const v = this.read(s), inf = !Number.isFinite(v.ratio), m = Math.max(1, inf ? 1 : abs(v.ratio)), amp = light ? (inf ? -1 : v.ratio / m) : inf ? 0 : 1 / m; return amp * cos(s.k * PI * (x - (s.branch ? .5 : 0))); }, // x 以 a 为单位
    draw(s, big = 1) {
      const v = this.read(s), w = big ** .5, b = 262 - 22 * (big - 1), F = frame([0, 1, [0, .25, .5, .75, 1]], [0, 1.08, [0, .5, 1]], "波矢，π/a", "频率 / 最高频率", big, [20 + 30 * big, 14 + 22 * big, W - 12 - 14 * big, b - 30 * big]), f = up => k => sqrt(Math.max(0, this.square(s.r, k, up))) / v.top;
      let g = back + (s.r > 1 ? `<rect x="${f1(F.l)}" y="${f1(F.Y(v.high / v.top))}" width="${f1(F.r - F.l)}" height="${f1(F.Y(v.low / v.top) - F.Y(v.high / v.top))}" fill="${NEG}" fill-opacity=".16"/>` : "") + F.g + F.line(f(0), SUM, 3 * w) + F.line(f(1), POS, 3 * w) + F.dot(s.k, v.w / v.top, s.branch ? POS : SUM);
      const y0 = 338, N = 8, X = x => 30 + (x + .25) * (W - 60) / N, A = 38, c = s.branch ? POS : SUM; g += seg([12, y0], [W - 12, y0], HAIR, 1.6);
      for (let n = 0; n < N; n++) for (const light of [0, 1]) { const x = n + light / 2, y = y0 - A * this.shift(s, x, light), R = light ? 6.5 : 6.5 + 4 * Math.min(1, s.r - 1); if (abs(y - y0) > R + 3) g += seg([X(x), y0], [X(x), y], c, 1.6 * w); g += `<circle cx="${f1(X(x))}" cy="${f1(y)}" r="${f1(R)}" fill="${light ? PAPER : c}" stroke="${c}" stroke-width="2.4"/>`; }
      return open(W, H, `双原子链${s.branch ? "光学支" : "声学支"}，波矢 ${s.k} π/a`) + g + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["频率", num(v.w / v.top, 3) + " × 最高频率"], ["轻与重的位移之比", Number.isFinite(v.ratio) ? num(v.ratio) : "重原子不动"], ["群速度", num(v.group / v.sound) + " × 声速"], ["频隙", s.r === 1 ? "没有" : `${num(v.low / v.top, 3)} 到 ${num(v.high / v.top, 3)}`]]; },
    told(s) { return s.r === 1 ? "两种原子相同，频隙消失，两支在区边界相接，合起来就是单原子链的一条曲线。" : s.k === 1 ? s.branch ? "在区边界，光学支只有轻原子在动，相邻的轻原子反向，重原子两侧的力抵消。" : "在区边界，声学支只有重原子在动，相邻的重原子反向，轻原子两侧的力抵消。" : s.branch ? s.k === 0 ? "两种原子反向运动，质心不动，轻原子的位移按质量之比放大。带异号电荷时，它能吸收红外光。" : "两种原子大体反向运动，频率随波矢增大而降低，群速度与波矢方向相反。" : s.k === 0 ? "波长无限长，所有原子一起平移，不需要恢复力，频率为零。" : "相邻两种原子大体同向运动。波长越长，越接近连续介质中的声波。"; },
    stills:[[{k:.2, branch:0}, "声学支，波长为 10a。相邻原子几乎一起动。"], [{k:0, branch:1}, "光学支，波矢为零。轻重原子反向，位移之比等于质量之比 2。"], [{k:1, branch:1}, "光学支的区边界。只有轻原子在动。"]],
  };

  /* ---------- 克勒尼希–彭尼：能量以 ħ²π²/2ma² 为单位，q = αa/π ---------- */
  const kronig = {
    start:{P:3, k:.5}, scale,
    say:"左图的曲线落在两条横线之间时，能量允许，底下的粗线标出允许的范围。右图是由此得到的能带，虚线是自由电子。能量以宽度 a 的无限深势阱的基态为单位。",
    sliders:[["P", "势垒强度 P", 0, 20, .25, s => num(s.P)], ["k", "波矢", 0, 1, .05, s => num(s.k) + " π/a"]],
    preset:["常用强度", "P", [[0, "没有势垒"], [1, "弱"], [5, "中等"], [20, "强"]]],
    key:[["--g-sum", "solid", "允许的能带"], ["--g-pos", "solid", "选中的波矢"], ["--g-ink", "dashed", "自由电子"]],
    side(P, q) { const x = PI * q; return cos(x) + (x < 1e-9 ? P : P * sin(x) / x); },
    level(P, j, k) { // 第 j 条带（从 1 起），在 (j−1)π 与 jπ 之间二分；带内右边单调地从 ±1 变到 ∓1
      const c = cos(k * PI), up = j % 2 === 0; if (!P) return up ? j - k : j - 1 + k; let a = j - 1, b = j, n = 60; if (c === (up ? 1 : -1)) return j;
      while (n--) { const m = (a + b) / 2, v = this.side(P, m); (up ? v < c : v > c) ? a = m : b = m; } return (a + b) / 2;
    },
    band(P, j) { const e = this.level(P, j, j % 2 ? 0 : 1); return [e * e, j * j]; },
    read(s) { const b = [1, 2, 3].map(j => this.band(s.P, j)), e = [1, 2, 3].map(j => this.level(s.P, j, s.k) ** 2); return {b, e, c:cos(s.k * PI)}; },
    draw(s, big = 1) {
      const v = this.read(s), w = big ** .5, mid = 352, lo = -2, hi = 4, F = frame([0, 3.2, [0, 1, 2, 3]], [lo, hi, [-1, 0, 1, 2, 3]], "αa / π", "方程的右边", big, [18 + 26 * big, 14 + 22 * big, mid, H - 12 - 34 * big]), G = frame([0, 1, [0, .5, 1]], [0, 10, [0, 2, 4, 6, 8, 10]], "波矢，π/a", "", big, [mid + 22 + 30 * big, 14 + 22 * big, W - 12 - 8 * big, H - 12 - 34 * big]);
      let g = back + F.g + `<rect x="${f1(F.l)}" y="${f1(F.Y(1))}" width="${f1(F.r - F.l)}" height="${f1(F.Y(-1) - F.Y(1))}" fill="${NEG}" fill-opacity=".14"/>` + [1, -1].map(q => seg([F.l, F.Y(q)], [F.r, F.Y(q)], SOFT, 1.5)).join("") + F.line(q => this.side(s.P, q), INK, 2.4 * w) + F.line(() => v.c, POS, 1.6 * w, {dash:"5 4"});
      g += G.g + text(mid + 24, 14 + 13 * big, "能量", {a:"start", size:14.7 * big}) + [1, 2, 3].map(j => G.line(k => (j % 2 ? j - 1 + k : j - k) ** 2, INK, 1.2 * w, {dash:"5 4"}) + G.line(k => this.level(s.P, j, k) ** 2, SUM, 3 * w)).join("") + G.mark(s.k, POS, "4 4");
      v.b.forEach(([a, b], i) => { g += seg([F.X(sqrt(a)), F.Y(lo + .32)], [F.X(sqrt(b)), F.Y(lo + .32)], SUM, 7 * w); g += F.dot(sqrt(v.e[i]), v.c, POS) + G.dot(s.k, v.e[i], POS); });
      return open(W, H, `势垒强度 ${s.P} 时的允许能量与能带`) + g + "</svg>";
    },
    rows(s) { const {b, e} = this.read(s); return [["第一条带", `${num(b[0][0])} 到 ${num(b[0][1])}`], ["第一个禁带宽", num(b[1][0] - b[0][1])], ["第二条带", `${num(b[1][0])} 到 ${num(b[1][1])}`], ["选中波矢的能量", e.slice(0, 2).map(x => num(x)).join("、")]]; },
    told(s) { return s.P === 0 ? "没有势垒，任何能量都允许，曲线与自由电子重合，只是折回第一布里渊区。" : s.P < 1 ? "势垒很弱，只在布里渊区的边界和中心附近切开狭窄的禁带。" : s.P > 12 ? "势垒很强，能带收成窄条，靠近 1、4、9，即孤立势阱的能级。" : "带顶固定在 1、4、9，势垒越强，带底越高，能带越窄。能量越高的带越宽。"; },
    stills:[[{P:.5}, "弱势垒。能带接近自由电子，只在区边界和中心断开。"], [{P:3}, "中等势垒。第一条带明显变窄，带顶仍在 1。"], [{P:20}, "强势垒。能带收成窄条，趋近 1、4、9。"]],
  };

  /* ---------- 掺施主的半导体：温度以 K，浓度以 m⁻³，能量以 eV；能隙取不随温度变化 ---------- */
  const KB = 8.617333262e-5, MAT = [{name:"硅", Eg:1.12, Nc:2.86e25, Nv:3.10e25, Ed:.045}, {name:"锗", Eg:.66, Nc:1.04e25, Nv:6.0e24, Ed:.012}];
  const doping = {
    start:{T:300, logN:22, m:0}, scale,
    say:"左图是电子、空穴和本征浓度随温度的变化。右图是能带，粗虚线是费米能级。施主能级在导带底下方不远处，硅取磷的 45 meV，锗取 12 meV。能隙按不随温度变化计算。",
    sliders:[["T", "温度", 50, 900, 10, s => s.T + " K"], ["logN", "施主浓度", 20, 23, .25, s => sci(10 ** s.logN) + " m⁻³"]],
    preset:["材料", "m", MAT.map((q, i) => [i, q.name])],
    key:[["--g-sum", "solid", "电子"], ["--g-pos", "solid", "空穴"], ["--g-ink", "dashed", "本征浓度、费米能级"]],
    read(s) { // 以价带顶为零，二分求 μ：n + 已占据施主 − p − Nd = 0，左边随 μ 单调增加
      const q = MAT[s.m], t = KB * s.T, r = (s.T / 300) ** 1.5, Nc = q.Nc * r, Nv = q.Nv * r, N = 10 ** s.logN, n = u => Nc * exp((u - q.Eg) / t), p = u => Nv * exp(-u / t), ion = u => N / (1 + 2 * exp((u - q.Eg + q.Ed) / t));
      let a = 0, b = q.Eg, i = 80; while (i--) { const u = (a + b) / 2; n(u) - p(u) - ion(u) > 0 ? b = u : a = u; } const u = (a + b) / 2;
      return {n:n(u), p:p(u), ion:ion(u) / N, mu:u, ni:sqrt(Nc * Nv) * exp(-q.Eg / 2 / t), N, q, Nc, Nv};
    },
    draw(s, big = 1) {
      const v = this.read(s), w = big ** .5, mid = 418, lo = 12, F = frame([50, 900, [100, 300, 500, 700, 900]], [lo, 26, [12, 14, 16, 18, 20, 22, 24, 26]], "温度，K", "浓度的常用对数，m⁻³", big, [20 + 24 * big, 14 + 22 * big, mid, H - 12 - 34 * big]), at = k => T => log10(this.read({...s, T})[k]);
      let g = back + F.g + F.line(at("ni"), INK, 1.8 * w, {dash:"6 5"}) + F.line(at("p"), POS, 2.6 * w) + F.line(at("n"), SUM, 3.2 * w) + F.mark(s.T, SOFT, "4 4") + F.dot(s.T, log10(v.n), SUM) + (log10(v.p) > lo ? F.dot(s.T, log10(v.p), POS) : "");
      const x0 = mid + 26, x1 = W - 14 - 40 * big, t = 60, b = H - 52, Y = e => b - e / v.q.Eg * (b - t), lab = (y, m, c = INK) => text(x1 + 8, y + 5 * big, m, {a:"start", size:15 * big, c}); g += `<rect x="${x0}" y="${t - 26}" width="${f1(x1 - x0)}" height="26" fill="${SUM}" fill-opacity=".2"/><rect x="${x0}" y="${b}" width="${f1(x1 - x0)}" height="26" fill="${POS}" fill-opacity=".2"/>` + seg([x0, t], [x1, t], SUM, 2.4 * w) + seg([x0, b], [x1, b], POS, 2.4 * w) + seg([x0, Y(v.q.Eg - v.q.Ed)], [x1, Y(v.q.Eg - v.q.Ed)], NEG, 2 * w, "3 5") + seg([x0, Y(v.mu)], [x1, Y(v.mu)], INK, 3 * w, "9 6");
      const gap = 19 * big, yd = Math.max(t + gap * .55, Y(v.q.Eg - v.q.Ed)), ym = Math.max(yd + gap, Y(v.mu)); g += lab(t - 9 * big, `${it("E")}${sub("c")}`, SUM) + lab(yd, `${it("E")}${sub("D")}`, NEG) + lab(ym, it("μ")) + lab(b + 8, `${it("E")}${sub("v")}`, POS) + text((x0 + x1) / 2, H - 6, v.q.name, {size:15 * big});
      return open(W, H, `${v.q.name}在 ${s.T} 开时的载流子浓度与费米能级`) + g + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["电子浓度", sci(v.n) + " m⁻³"], ["空穴浓度", v.p < 1 ? "不到 1 m⁻³" : sci(v.p) + " m⁻³"], ["导带底到费米能级", num(v.q.Eg - v.mu, 3) + " eV"], ["施主电离", num(100 * v.ion, 1) + "%"]]; },
    told(s) { const v = this.read(s); return v.ni > v.N ? "本征激发的载流子已超过施主，电子和空穴数目接近，掺杂失去作用。" : v.ion < .8 ? "温度低，一部分电子落回施主，这是冻结区。" : v.n > 1.1 * v.N ? "施主全部电离，热激发的电子空穴对开始起作用，正在离开饱和区。" : "施主几乎全部电离，电子浓度等于施主浓度，与温度无关，这是饱和区。"; },
    stills:[[{T:300}, "300 K，每立方米 10²² 个施主。施主全部电离，电子浓度平坦。"], [{T:70}, "70 K，部分电子落回施主，费米能级移到施主能级附近。"], [{T:800}, "800 K，本征激发占优势，电子与空穴数目接近，费米能级回到能隙中央附近。"]],
  };
  return {xrd, chain, kronig, doping};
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
