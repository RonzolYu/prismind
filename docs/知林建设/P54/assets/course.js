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
/* 光学四个演示：透镜组、多缝衍射、圆孔衍射、波片。网页、讲义和测试共用，接口与 demos.js 相同。 */
const Demos = (() => {
  "use strict";
  const {INK, SOFT, HAIR, PAPER, POS, NEG, SUM, f1, arrow, open, text, it, sub, frame} = (typeof Fields !== "undefined" ? Fields : require("./fields.js")).kit;
  const num = (v, n = 2) => { const s = v.toFixed(n).replace("-", "−"); return /^−[0.]+$/.test(s) ? s.slice(1) : s; }, W = 720, H = 405, {sin, cos, sqrt, abs, PI, atan2} = Math;
  const back = `<rect width="${W}" height="${H}" fill="${PAPER}"/>`, scale = [1, 1.5, 1.45], rad = PI / 180;
  const sinc = x => abs(x) < 1e-9 ? 1 : sin(x) / x, seg = (a, b, c, w, dash) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${f1(w)}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const J0 = x => { const n = 20 + Math.ceil(.6 * x); let s = 0; for (let i = 0; i < n; i++) s += cos(x * sin((i + .5) * PI / n)); return s / n; };  // 周期函数的中点求和，点数随 x 增加，误差小于 1e-9

  /* ---------- 两块薄透镜，长度都以 mm 计 ---------- */
  const lens = {
    start:{f1:80, f2:-120, d:40, s:200}, scale,
    say:"左边的箭头是物，光向右传播。虚线 H′ 是像方主平面，等效焦距从那里量起。虚像用虚线表示。竖直方向放大了约 4 倍。",
    sliders:[["s", "物到第一块透镜", 30, 400, 5, s => s.s + " mm"], ["d", "两透镜间隔", 0, 160, 5, s => s.d + " mm"], ["f1", "第一块焦距", 50, 150, 5, s => s.f1 + " mm"]],
    preset:["第二块透镜", "f2", [[0, "不放"], [60, "焦距 60"], [150, "焦距 150"], [-60, "焦距 −60"], [-120, "焦距 −120"]]],
    key:[["--g-sum", "solid", "光线"], ["--g-ink", "solid", "物与透镜"], ["--g-pos", "solid", "像"], ["--g-neg", "dashed", "像方主平面"]],
    read(s) {
      const d = s.f2 ? s.d : 0, p = 1 / s.f1, q = s.f2 ? 1 / s.f2 : 0, A = 1 - d * p, B = d, C = -p - q + d * p * q, D = 1 - d * q;  // 从第一块透镜到第二块透镜之后
      const b = A * s.s + B, g = C * s.s + D, far = abs(g) < 1e-9, x = far ? Infinity : -b / g, m = far ? Infinity : A + x * C, f = abs(C) < 1e-12 ? Infinity : -1 / C;
      return {A, B, C, D, x, m, f, d, h:abs(C) < 1e-12 ? NaN : d + (1 - A) / C, real:x > 0, far};  // x 从第二块透镜量起，h 是像方主平面的坐标
    },
    draw(s, big = 1) {
      const v = this.read(s), x0 = -420, x1 = 520, X = x => 10 + (x - x0) / (x1 - x0) * (W - 20), y0 = 200, k = (W - 20) / (x1 - x0) * 4, Y = y => y0 - k * y, w = big ** .5, o = 16; let g = back + seg([0, y0], [W, y0], HAIR, 1.5);
      const lim = y => Math.max(-90, Math.min(90, y)), glass = (x, f, n) => { const r = 150, c = f > 0 ? 9 : -6, e = f > 0 ? 0 : 7; return `<path d="M${f1(X(x) - e)} ${y0 - r}Q${f1(X(x) - e - c * 2)} ${y0} ${f1(X(x) - e)} ${y0 + r}H${f1(X(x) + e)}Q${f1(X(x) + e + c * 2)} ${y0} ${f1(X(x) + e)} ${y0 - r}Z" fill="${SUM}" fill-opacity=".14" stroke="${INK}" stroke-width="${1.5 * w}"/>` + text(X(x) + n, y0 - r - 9, `${it("f")} = ${String(f).replace("-", "−")}`, {size:14 * big, a:n < 0 ? "end" : n > 0 ? "start" : "middle"}); };
      const d = v.d;
      for (const h of [-14, 0, 14]) {
        const t0 = (h - o) / s.s, t1 = t0 - h / s.f1, y2 = h + d * t1, t2 = t1 - (s.f2 ? y2 / s.f2 : 0), e = y2 + (x1 - d) * t2;
        g += seg([X(-s.s), Y(o)], [X(0), Y(h)], SUM, 2 * w) + seg([X(0), Y(h)], [X(d), Y(y2)], SUM, 2 * w);
        const cut = abs(e) > 300 ? d + (300 * Math.sign(e) - y2) / t2 : x1; g += seg([X(d), Y(y2)], [X(cut), Y(y2 + (cut - d) * t2)], SUM, 2 * w);
        if (!v.real && !v.far && d + v.x > x0 - 200 && abs(v.m * o) < 300) g += seg([X(d), Y(y2)], [X(d + v.x), Y(v.m * o)], SUM, 1.3 * w, "5 5");
      }
      if (Number.isFinite(v.h) && v.h > x0 && v.h < x1) g += seg([X(v.h), y0 - 128], [X(v.h), y0 + 158], NEG, 2 * w, "7 5") + text(X(v.h), y0 + 158 + 16 * big, `${it("H")}′`, {c:NEG, size:16 * big, halo:4});
      g += glass(0, s.f1, s.f2 && s.d < 90 ? -4 : 0) + (s.f2 ? glass(s.d, s.f2, s.d < 90 ? 4 : 0) : "") + arrow(X(-s.s), y0, X(-s.s), Y(o), INK, 3.4 * w, 9 * w) + text(X(-s.s), y0 + 20 * big, "物", {size:15 * big});
      const at = d + v.x; if (!v.far && at > x0 && at < x1) { const y = lim(v.m * o); g += arrow(X(at), y0, X(at), Y(y), POS, 3.4 * w, Math.min(9 * w, abs(k * y) * .6 + 1), v.real ? "" : ' stroke-dasharray="6 4"') + text(X(at) + (at > x1 - 40 ? -14 : 0), y0 + (y > 0 ? 20 * big : -9), v.real ? "实像" : "虚像", {size:15 * big, c:POS, halo:5}); }
      else g += text(W - 12, H - 14, v.far ? "出射光平行，像在无穷远" : v.real ? "像在图的右边以外" : "像在图的左边以外", {a:"end", size:15 * big, c:POS, halo:5});
      return open(W, H, `物距 ${s.s} 毫米时两块透镜的光路`) + g + "</svg>";
    },
    rows(s) { const v = this.read(s), from = s.f2 ? "第二块透镜" : "透镜"; return [["等效焦距", Number.isFinite(v.f) ? num(v.f, 1) + " mm" : "无穷大"], ["像的位置", v.far ? "无穷远" : `${from}${v.x >= 0 ? "右" : "左"}侧 ${num(abs(v.x), 1)} mm`], ["横向放大率", v.far ? "没有" : num(v.m, 2)], ["像的性质", v.far ? "平行光" : `${v.real ? "实像" : "虚像"}，${v.m < 0 ? "倒立" : "正立"}，${abs(abs(v.m) - 1) < .005 ? "等大" : abs(v.m) > 1 ? "放大" : "缩小"}`]]; },
    told(s) { const v = this.read(s); return v.far ? "物恰好在物方焦点上，出射光平行。" : !Number.isFinite(v.f) ? "两块透镜的焦点重合，平行光射入，平行光射出，这是望远系统。" : v.f < 0 ? "整组透镜是发散的。" : s.f2 < 0 && v.h < 0 ? "像方主平面在第一块透镜前面，焦距比镜筒长，这是长焦镜头的结构。" : !v.real ? "像是虚像，眼睛从右边看得见，屏幕接不到。" : abs(v.m) < 1 ? "物较远，得到缩小的实像。移近物体，像会远离并变大。" : abs(abs(v.m) - 1) < .005 ? "物和像一样大。" : "物较近，得到放大的实像。移远物体，像会靠近并变小。"; },
    stills:[[{f1:80, f2:0, d:0, s:200}, "单块透镜，物距 200 mm。像距 133 mm，倒立，放大率为 −0.67。"], [{f1:80, f2:-120, d:40, s:400}, "长焦结构。像方主平面移到第一块透镜前面，等效焦距 120 mm，而平行光会聚在第一块透镜后 100 mm 处。"], [{f1:100, f2:0, d:0, s:60}, "物在焦点以内，成正立放大的虚像。虚线是出射光的反向延长。"]],
  };

  /* ---------- 多缝：缝宽、间距以 μm，波长以 nm，屏在 1 m 处，位置以 mm ---------- */
  const slits = {
    start:{N:5, a:20, d:80, lam:550}, scale,
    say:"屏在 1 m 处。上方是屏上看到的条纹，曲线是强度，以中央最大值为 1。虚线是单缝衍射的因子，所有亮纹都在它下面。",
    sliders:[["N", "缝数", 1, 12, 1, s => s.N + " 条"], ["a", "缝宽", 10, 40, 2, s => s.a + " μm"], ["d", "缝间距", 40, 120, 4, s => s.d + " μm"]],
    preset:["波长", "lam", [[450, "450 nm"], [550, "550 nm"], [650, "650 nm"]]],
    key:[["--g-sum", "solid", "多缝强度"], ["--g-pos", "dashed", "单缝因子"]],
    one(s, x) { return sinc(PI * s.a * sin(Math.atan(x / 1000)) / (s.lam / 1000)) ** 2; },
    many(s, x) { const g = PI * s.d * sin(Math.atan(x / 1000)) / (s.lam / 1000), q = sin(g); return abs(q) < 1e-7 ? 1 : (sin(s.N * g) / q / s.N) ** 2; },
    read(s) { const q = s.d / s.a, r = s.lam / 1000; return {gap:1000 * Math.tan(Math.asin(r / s.d)), half:s.N > 1 ? 1000 * r / s.N / s.d : 1000 * r / s.a, zero:1000 * Math.tan(Math.asin(r / s.a)), miss:abs(q - Math.round(q)) < 1e-9 ? Math.round(q) : 0, peak:s.N ** 2}; },
    draw(s, big = 1) {
      const t = 92, F = frame([-40, 40, [-40, -20, 0, 20, 40]], [0, 1.05, [0, .5, 1]], "屏上位置，mm", "强度，以最大值为 1", big, [20 + 30 * big, t + 10 * big, W - 12 - 14 * big, H - 12 - 34 * big]), f = x => this.one(s, x) * this.many(s, x), w = big ** .5, n = 1600; let d = "", b = "", run = -1;
      for (let i = 0; i <= n; i++) { const x = -40 + 80 * i / n; d += (i ? "L" : "M") + f1(F.X(x)) + " " + f1(F.Y(f(x))); }
      const m = 200, u = (F.r - F.l) / m; for (let i = 0; i < m; i++) { let v = 0; for (let j = 0; j < 8; j++) v += f(-40 + 80 * (i + (j + .5) / 8) / m) / 8; v = Math.min(1, sqrt(v)); if (v > .04) b += `<rect x="${f1(F.l + i * u)}" y="14" width="${f1(u + .4)}" height="40" fill-opacity="${num(v, 2)}"/>`; }
      const tint = {450:"#6d9bff", 550:"#9be15d", 650:"#ff7a5c"}[s.lam] || "#fff";
      return open(W, H, `${s.N} 条缝的衍射图样`) + back + `<rect x="${f1(F.l)}" y="14" width="${f1(F.r - F.l)}" height="40" fill="#10161a"/><g fill="${tint}">${b}</g>` + F.g + F.line(x => this.one(s, x), POS, 1.8 * w, {dash:"7 5"}) + `<path d="${d}" fill="none" stroke="${SUM}" stroke-width="${f1(2.2 * w)}" stroke-linejoin="round"/></svg>`;
    },
    rows(s) { const v = this.read(s); return [["主亮纹间距", s.N > 1 ? num(v.gap, 2) + " mm" : "只有一条缝"], ["中央亮纹半宽", num(v.half, 2) + " mm"], ["单缝第一暗纹", num(v.zero, 1) + " mm"], ["中央强度", s.N > 1 ? `单缝的 ${v.peak} 倍` : "作为标准"]]; },
    told(s) { const v = this.read(s); return s.N === 1 ? "只有一条缝，图样就是单缝衍射。缝越窄，亮纹越宽。" : v.miss ? `间距是缝宽的 ${v.miss} 倍，第 ${v.miss} 级正好落在单缝的暗纹上，看不见。` : s.N === 2 ? "两条缝，亮纹和暗纹一样宽。增加缝数，亮纹的位置不动，只是变细。" : `两个主亮纹之间有 ${s.N - 1} 个零点和 ${s.N - 2} 个很弱的次极大。`; },
    stills:[[{N:2, a:20, d:80, lam:550}, "两条缝。第 4 级落在单缝暗纹上，没有出现。"], [{N:5, a:20, d:80, lam:550}, "五条缝。亮纹位置不变，宽度变窄。"], [{N:12, a:20, d:80, lam:550}, "十二条缝。亮纹更细，中间几乎全黑。"]],
  };

  /* ---------- 圆孔的菲涅耳衍射：a 以 mm，z 以 m，λ 以 nm，强度以没有屏时为 1 ---------- */
  const fresnel = (N, t) => { const M = 60 + 4 * Math.ceil(N + t / 3), n = M * 2, h = 1 / n; let a = 0, b = 0; for (let i = 0; i <= n; i++) { const x = i * h, c = (i % n ? i % 2 ? 4 : 2 : 1) * J0(t * x) * x; a += c * cos(PI * N * x * x); b += c * sin(PI * N * x * x); } return (2 * PI * N * h / 3) ** 2 * (a * a + b * b); };  // t=2πaρ/λz
  const memo = new Map();
  const aperture = {
    start:{a:1, z:1, lam:500}, scale, fresnel,
    say:"左边是屏上的亮斑，图宽 5 mm，亮度按平方根显示。右边是中央强度随距离的变化，以没有孔屏时为 1。",
    sliders:[["a", "孔的半径", .3, 1.6, .05, s => num(s.a) + " mm"], ["z", "屏的距离", .5, 5, .05, s => num(s.z) + " m"]],
    preset:["波长", "lam", [[450, "450 nm"], [500, "500 nm"], [633, "633 nm"]]],
    key:[["--g-sum", "solid", "中央强度"], ["--g-pos", "solid", "现在的距离"]],
    read(s) { const N = s.a ** 2 / (s.lam * s.z) * 1000; return {N, axis:4 * sin(PI * N / 2) ** 2, geo:s.a}; },
    profile(s) { const k = [s.a, s.z, s.lam].join(); if (!memo.has(k)) { if (memo.size > 60) memo.clear(); const {N} = this.read(s), q = []; for (let i = 0; i <= 70; i++) { const r = i * 2.5 / 70; q.push([r, fresnel(N, 2 * PI * s.a * r / (s.lam * s.z) * 1000)]); } memo.set(k, q); } return memo.get(k); },
    draw(s, big = 1) {
      const v = this.read(s), p = this.profile(s), u = 330, x0 = 12, y0 = (H - u) / 2, cx = x0 + u / 2, cy = H / 2, k = u / 5; let g = "";
      for (let i = p.length - 1; i >= 1; i--) { const I = (p[i - 1][1] + p[i][1]) / 2, q = Math.round(Math.min(1, sqrt(I / 4)) * 100); g += `<circle cx="${cx}" cy="${cy}" r="${f1(p[i][0] * k)}" fill="rgb(${Math.round(16 + 2.3 * q)},${Math.round(22 + 2.1 * q)},${Math.round(26 + 1.5 * q)})"/>`; }
      const F = frame([0, 5, [0, 1, 2, 3, 4, 5]], [0, 4.2, [0, 1, 2, 3, 4]], "屏的距离，m", "", big, [x0 + u + 16 + 20 * big, 24 + 26 * big, W - 16, H - 16 - 30 * big]), f = z => 4 * sin(PI * s.a ** 2 / (s.lam * z) * 500) ** 2, w = big ** .5;
      return open(W, H, `半径 ${num(s.a)} 毫米的圆孔在 ${num(s.z)} 米处的衍射图样`) + back + `<rect x="${x0}" y="${f1(y0)}" width="${u}" height="${u}" fill="rgb(16,22,26)"/>` + g + `<circle cx="${cx}" cy="${cy}" r="${f1(s.a * k)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="3 5"/>`
        + F.g + text(x0 + u + 12, 24, "中央强度", {a:"start", size:15 * big}) + F.line(f, SUM, 2.4 * w, {x:[Math.max(.12, s.a ** 2 / s.lam * 1000 / 12), 5]}) + F.mark(s.z, POS, "4 4", v.axis) + F.dot(s.z, v.axis, POS) + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["半波带的数目", num(v.N, 2)], ["中央强度", num(v.axis, 2) + " 倍"], ["第一半波带半径", num(sqrt(s.lam * s.z / 1000), 2) + " mm"], ["再次变黑的距离", v.N > 2 ? num(s.a ** 2 / s.lam * 1000 / (2 * Math.floor(v.N / 2 - 1e-9)), 2) + " m" : "不再变黑"]]; },
    told(s) { const {N, axis} = this.read(s), m = Math.round(N); return N < .5 ? "不到半个半波带，接近远场，中央一直最亮。白色虚线是几何影子的边界，光已经散到外面。" : abs(N - m) < .08 ? `孔中约有 ${m} 个半波带，是${m % 2 ? "奇数个，中央最亮，约为没有孔屏时的四倍。" : "偶数个，互相抵消，中央变黑。"}` : axis > 1 ? "中央比没有孔屏时还亮，能量来自外围。" : "中央比没有孔屏时暗，能量转移到外围的亮环。"; },
    stills:[[{a:1, z:2, lam:500}, "半径 1 mm，距离 2 m。孔中恰好一个半波带，中央最亮。"], [{a:1, z:1, lam:500}, "移近到 1 m，含两个半波带，中央变黑。"], [{a:.5, z:3, lam:500}, "半径 0.5 mm，距离 3 m，接近远场。光斑比孔大得多。"]],
  };

  /* ---------- 波片：快轴沿水平方向，角度以度计 ---------- */
  const waveplate = {
    start:{alpha:45, gamma:90, out:0}, scale,
    say:"迎着光看。水平虚线是波片的快轴，竖直虚线是慢轴。细线是入射的线偏振，粗线是出射光电场末端的轨迹。右边是检偏片转动一周中前半周的透过比例。",
    sliders:[["alpha", "入射偏振与快轴的夹角", 0, 90, 5, s => s.alpha + "°"], ["gamma", "慢轴落后的相位", 0, 360, 5, s => s.gamma + "°"], ["out", "检偏片的方向", 0, 180, 5, s => s.out + "°"]],
    preset:["常用波片", "gamma", [[0, "没有"], [90, "四分之一波片"], [180, "二分之一波片"], [270, "四分之三波片"]]],
    key:[["--g-neg", "solid", "入射"], ["--g-sum", "solid", "出射"], ["--g-pos", "solid", "检偏片"]],
    pass(s, t) { const a = 2 * s.alpha * rad, b = 2 * t * rad; return .5 * (1 + cos(b) * cos(a) + sin(b) * sin(a) * cos(s.gamma * rad)); },
    read(s) { const a = 2 * s.alpha * rad, g = s.gamma * rad, c = sin(a) * sin(g), e = Math.tan(Math.asin(Math.max(-1, Math.min(1, c))) / 2); return {ratio:abs(e), hand:abs(e) < 1e-6 ? 0 : Math.sign(e), tilt:atan2(sin(a) * cos(g), cos(a)) / 2 / rad, pass:this.pass(s, s.out)}; },
    draw(s, big = 1) {
      const v = this.read(s), cx = 180, cy = H / 2, R = 128, w = big ** .5, al = s.alpha * rad, ga = s.gamma * rad, at = t => [cx + R * cos(al) * cos(t), cy - R * sin(al) * cos(t - ga)], pts = Array.from({length:121}, (_, i) => at(i * PI / 60));
      let g = back + seg([cx - R - 30, cy], [cx + R + 30, cy], SOFT, 1.4, "5 5") + seg([cx, cy - R - 30], [cx, cy + R + 30], SOFT, 1.4, "5 5") + text(cx + R + 32, cy + 20 * big, "快轴", {size:14 * big, c:SOFT, a:"end", halo:4}) + text(cx + 8, cy - R - 24 + 4 * big, "慢轴", {size:14 * big, c:SOFT, a:"start", halo:4});
      g += seg([cx - R * cos(al), cy + R * sin(al)], [cx + R * cos(al), cy - R * sin(al)], NEG, 2 * w) + seg([cx - 155 * cos(s.out * rad), cy + 155 * sin(s.out * rad)], [cx + 155 * cos(s.out * rad), cy - 155 * sin(s.out * rad)], POS, 2 * w, "11 5");
      g += `<path d="M${pts.map(p => f1(p[0]) + " " + f1(p[1])).join("L")}Z" fill="none" stroke="${SUM}" stroke-width="${f1(3.4 * w)}" stroke-linejoin="round"/>`;
      if (v.hand && v.ratio > .08) { const [a, b] = [at(.6), at(.66)], m = Math.hypot(b[0] - a[0], b[1] - a[1]); g += arrow(a[0], a[1], a[0] + (b[0] - a[0]) / m * 20 * w, a[1] + (b[1] - a[1]) / m * 20 * w, SUM, 3.4 * w, 10 * w); }
      const F = frame([0, 180, [0, 45, 90, 135, 180]], [0, 1.05, [0, .5, 1]], "检偏片的方向，度", "", big, [366 + 22 * big, 24 + 26 * big, W - 20, H - 16 - 30 * big]);
      return open(W, H, `相位差 ${s.gamma} 度时的出射偏振`) + g + F.g + text(364, 24, "透过的比例", {a:"start", size:15 * big}) + F.line(t => this.pass(s, t), SUM, 2.6 * w) + F.mark(s.out, POS, "4 4", v.pass) + F.dot(s.out, v.pass, POS) + "</svg>";
    },
    kind(s) { const v = this.read(s); return v.ratio < .005 ? "线偏振" : `${v.ratio > .995 ? "圆" : "椭圆"}偏振，${v.hand > 0 ? "左旋" : "右旋"}`; },
    rows(s) { const v = this.read(s); return [["出射光", this.kind(s)], ["短轴与长轴之比", num(v.ratio)], ["长轴方向", v.ratio > .995 ? "没有" : num((v.tilt + 180) % 180, 0) + "°"], ["通过检偏片", num(100 * v.pass, 1) + "%"]]; },
    told(s) { const v = this.read(s); return s.alpha % 90 === 0 ? "入射偏振沿着波片的一个轴，只有一个分量，相位差不起作用，出射光不变。" : v.ratio > .995 ? "两个分量等强，相差四分之一周期，出射为圆偏振。转动检偏片，亮度不变。" : v.ratio < .005 ? s.gamma % 360 === 0 ? "相位差是整周期，出射光与入射光相同。" : `出射仍是线偏振，方向对快轴作了反射，转过 ${2 * s.alpha}°。` : "出射为椭圆偏振。转动检偏片，亮度有变化，但不会全黑。"; },
    stills:[[{alpha:45, gamma:90, out:0}, "入射与快轴成 45°，相位差 90°。出射为左旋圆偏振，检偏片转到哪里都透过一半。"], [{alpha:30, gamma:180, out:60}, "二分之一波片。线偏振从 30° 变到 −30°，即 150°，检偏片在 60° 时全黑。"], [{alpha:30, gamma:60, out:45}, "一般情形是椭圆偏振，亮度随检偏片变化，但不会全黑。"]],
  };
  return {lens, slits, aperture, waveplate};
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
