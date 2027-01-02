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
/* 其余演示：漂移、界面、传输线。每个演示给出初值、滑块、算图、读数和静态图。网页、讲义和测试共用。 */
const Demos = (() => {
  "use strict";
  const K = (typeof Fields !== "undefined" ? Fields : require("./fields.js")).kit, {INK, SOFT, HAIR, PAPER, POS, NEG, SUM, f1, arrow, open, text, it, sub} = K;
  const num = (v, n = 2) => { const s = v.toFixed(n).replace("-", "−"); return /^−[0.]+$/.test(s) ? s.slice(1) : s; }, W = 720, H = 405;
  const back = `<rect width="${W}" height="${H}" fill="${PAPER}"/>`;

  /* ---------- 电漂移：质子质量，E 以 50 kV/m、B 以 0.05 T、速度以 10⁶ m/s 为单位，长度用 m，时间用 μs ---------- */
  const OM = 1.602176634e-19 * .05 / 1.67262192595e-27 * 1e-6; // B=1 时的回旋角频率，1/μs
  const drift = {
    start:{e:1, b:1, v:0, q:1},
    say:"电场向上，磁场指向读者。粒子的质量取质子质量，从左边圆点出发，初速度沿水平方向，图中画出 4 微秒内的轨迹，每格 1 米。",
    sliders:[["e", "电场 E", 0, 1.5, .1, s => num(s.e * 50, 0) + " kV/m"], ["b", "磁场 B", .6, 2, .1, s => num(s.b * .05, 3) + " T"], ["v", "初速度", -2, 2, .1, s => (s.v > 0 ? "+" : "") + num(s.v, 1) + "×10⁶ m/s"]],
    preset:["电荷符号", "q", [[1, "正电荷"], [-1, "负电荷"]]],
    key:[["--g-sum", "solid", "轨迹"], ["--g-neg", "dashed", "按 E/B 平移的位置"]],
    path(s, T = 4, n = 800) { // 只积分运动方程，不用现成的摆线公式
      const f = ([, , u, w]) => [u, w, s.q * OM * s.b * w, s.q * OM * (s.e - s.b * u)], h = T / n, out = [[0, 0, s.v, 0]];
      for (let i = 0, y = out[0]; i < n; i++) { const add = (k, c) => y.map((a, j) => a + c * k[j]), k1 = f(y), k2 = f(add(k1, h / 2)), k3 = f(add(k2, h / 2)), k4 = f(add(k3, h)); y = y.map((a, j) => a + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); out.push(y); }
      return out;
    },
    read(s) { const T = 2 * Math.PI / (OM * s.b), e = this.path(s, 3 * T, 1800).at(-1); return {period:T, mean:e[0] / (3 * T), rise:e[1], vd:s.e / s.b, radius:Math.abs(s.v - s.e / s.b) / (OM * s.b)}; },
    draw(s, big = 1) {
      const U = 90, X = x => (x + 1.5) * U, Y = y => H / 2 - y * U; let g = back;
      for (let i = -1; i <= 6; i++) g += `<line x1="${X(i)}" x2="${X(i)}" y1="0" y2="${H}" stroke="${HAIR}" stroke-width=".8"/>`;
      for (let i = -2; i <= 2; i++) g += `<line y1="${Y(i)}" y2="${Y(i)}" x1="0" x2="${W}" stroke="${HAIR}" stroke-width=".8"/>`;
      let d = "", on = false; for (const [x, y] of this.path(s)) { const inside = x > -1.6 && x < 6.6 && Math.abs(y) < 2.35; if (inside) d += (on ? "L" : "M") + f1(X(x)) + " " + f1(Y(y)); on = inside; }
      const end = Math.min(6.4, s.e / s.b * 4);
      g += `<line x1="${X(0)}" x2="${f1(X(end))}" y1="${Y(0)}" y2="${Y(0)}" stroke="${NEG}" stroke-width="${2 * big ** .5}" stroke-dasharray="6 5"/><path d="${d}" fill="none" stroke="${SUM}" stroke-width="${3 * big ** .5}" stroke-linejoin="round"/><circle cx="${X(0)}" cy="${Y(0)}" r="${6 * big ** .5}" fill="${s.q > 0 ? POS : NEG}"/>`;
      const x0 = 36 * big; g += s.e ? arrow(x0, 88 * big ** .8, x0, 30 * big ** .8, POS, 2.6 * big ** .5, 7 * big ** .5) + text(x0 + 20 * big, 52 * big, it("E"), {size:17 * big, halo:4}) : "";
      g += `<circle cx="${f1(x0 + 70 * big)}" cy="${f1(46 * big)}" r="${f1(9 * big ** .8)}" fill="${PAPER}" stroke="${INK}" stroke-width="${2 * big ** .5}"/><circle cx="${f1(x0 + 70 * big)}" cy="${f1(46 * big)}" r="${f1(2.6 * big ** .8)}" fill="${INK}"/>` + text(x0 + 94 * big, 52 * big, it("B"), {size:17 * big, halo:4});
      return open(W, H, `${s.q > 0 ? "正" : "负"}电荷在互相垂直的电场与磁场中的轨迹`) + g + "</svg>";
    },
    rows(s) { const r = this.read(s); return [["漂移速度 E/B", num(r.vd) + "×10⁶ m/s"], ["积分得到的平均速度", num(r.mean) + "×10⁶ m/s"], ["回旋半径", num(r.radius) + " m"], ["回旋周期", num(r.period) + " μs"]]; },
    told(s) { const r = this.read(s); return (r.radius < 1e-9 ? "初速度恰好等于 E/B，电力与磁力抵消，走直线。" : !s.e ? "没有电场，轨迹是一个圆，平均速度为零。" : s.q > 0 ? "轨迹整体向右漂移。" : "负电荷的回旋方向相反，整体仍向右漂移。") + (r.vd * 4 > 6.5 ? "4 微秒以前已经走出图外。" : ""); },
    stills:[[{e:1, b:1, v:0, q:1}, "正电荷从静止出发，走出摆线，整体向右。"], [{e:1, b:1, v:0, q:-1}, "负电荷向另一侧弯，整体仍然向右，速度相同。"], [{e:1, b:1, v:1, q:1}, "初速度等于 E/B，走直线。"], [{e:1, b:1, v:2, q:1}, "初速度更大，先向下弯，平均速度不变。"]],
  };

  /* ---------- 界面：n1 在上，n2 在下，长度以真空波长为单位 ---------- */
  const face = {
    start:{n1:1, n2:1.5, angle:40, pol:1},
    say:"光从上方射入。线越粗，电场振幅越大。发生全反射时，界面下方的色带表示倏逝场，按指数减弱。界面下方每条横线相隔一个真空波长的五分之一。",
    sliders:[["angle", "入射角", 0, 89, 1, s => s.angle + "°"], ["n1", "上方折射率 n₁", 1, 2, .05, s => num(s.n1)], ["n2", "下方折射率 n₂", 1, 2, .05, s => num(s.n2)]],
    preset:["偏振", "pol", [[0, "s 偏振"], [1, "p 偏振"]]],
    key:[["--g-pos", "solid", "入射"], ["--g-neg", "solid", "反射"], ["--g-sum", "solid", "折射或倏逝场"]],
    read(s) {
      const a = s.angle * Math.PI / 180, c1 = Math.cos(a), sn = s.n1 * Math.sin(a) / s.n2, total = sn > 1 + 1e-12, out = {total, bend:total ? null : Math.asin(Math.min(1, sn)) * 180 / Math.PI};
      out.crit = s.n1 > s.n2 ? Math.asin(s.n2 / s.n1) * 180 / Math.PI : null; out.brew = Math.atan(s.n2 / s.n1) * 180 / Math.PI;
      if (total) { out.R = 1; out.T = 0; out.r = 1; out.deep = 1 / (2 * Math.PI * Math.sqrt((s.n1 * Math.sin(a)) ** 2 - s.n2 ** 2)); return out; }
      const c2 = Math.sqrt(Math.max(0, 1 - sn * sn)), [p, q] = s.pol ? [s.n2 * c1, s.n1 * c2] : [s.n1 * c1, s.n2 * c2];
      out.r = (p - q) / (p + q); out.t = 2 * s.n1 * c1 / (p + q); out.R = out.r ** 2; out.T = s.n2 * c2 / (s.n1 * c1) * out.t ** 2; return out;
    },
    draw(s, big = 1) {
      const v = this.read(s), cx = W / 2, cy = H / 2, a = s.angle * Math.PI / 180, L = Math.min(330, 150 / Math.max(.05, Math.cos(a))), w = 9 * big ** .5, far = (an, l) => [l * Math.sin(an), l * Math.cos(an)];
      let g = back + `<rect y="${cy}" width="${W}" height="${cy}" fill="${HAIR}" fill-opacity="${f1((s.n2 - 1) * .5 + .1)}"/><rect width="${W}" height="${cy}" fill="${HAIR}" fill-opacity="${f1((s.n1 - 1) * .5)}"/>`;
      if (v.total) { const u = 150, id = `ev${Math.round(v.deep * 1e4)}`, stops = Array.from({length:14}, (_, i) => `<stop offset="${(i / 13).toFixed(3)}" stop-color="${SUM}" stop-opacity="${(.75 * Math.exp(-i / 13 * 1.3 / v.deep)).toFixed(3)}"/>`).join(""); g += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient></defs><rect x="${cx - 200}" y="${cy}" width="400" height="${1.3 * u}" fill="url(#${id})"/>`; for (let i = 1; i <= 6; i++) g += `<line x1="${cx + 200}" x2="${cx + 212}" y1="${cy + i * .2 * u}" y2="${cy + i * .2 * u}" stroke="${INK}" stroke-width="1.4"/>`; }
      g += `<line x1="0" x2="${W}" y1="${cy}" y2="${cy}" stroke="${INK}" stroke-width="2"/><line x1="${cx}" x2="${cx}" y1="20" y2="${H - 20}" stroke="${SOFT}" stroke-width="1.2" stroke-dasharray="6 5"/>`;
      const [ix, iy] = far(a, L); g += arrow(cx - ix, cy - iy, cx - ix * .03, cy - iy * .03, POS, w, w * 1.5);
      if (Math.abs(v.r) > .012) g += arrow(cx, cy, cx + ix, cy - iy, NEG, Math.max(1, w * Math.abs(v.r)), Math.max(5, w * 1.5 * Math.abs(v.r) ** .5));
      if (!v.total) { const b = v.bend * Math.PI / 180, [tx, ty] = far(b, Math.min(330, 150 / Math.max(.05, Math.cos(b)))), m = Math.min(1.6, v.t); g += arrow(cx, cy, cx + tx, cy + ty, SUM, Math.max(1, w * m), w * 1.5); }
      g += text(14 * big, 24 * big, `${it("n")}${sub(1)} = ${num(s.n1)}`, {a:"start", size:16 * big, halo:4}) + text(14 * big, H - 14 * big, `${it("n")}${sub(2)} = ${num(s.n2)}`, {a:"start", size:16 * big, halo:4});
      return open(W, H, `光在界面上的反射与折射，入射角 ${s.angle} 度`) + g + "</svg>";
    },
    rows(s) { const v = this.read(s); return [["反射率 R", num(v.R * 100, 1) + "%"], ["透射率 T", num(v.T * 100, 1) + "%"], ["折射角", v.total ? "没有折射波" : num(v.bend, 1) + "°"], ["布儒斯特角", num(v.brew, 1) + "°"], ["临界角", v.crit === null ? "没有" : num(v.crit, 1) + "°"], ["倏逝场深度 1/κ", v.total ? num(v.deep) + " 个真空波长" : "不适用"]]; },
    told(s) { const v = this.read(s); return v.total ? "入射角超过临界角，平均能流全部返回，下方仍有按指数减弱的场。" : s.n1 === s.n2 ? "两侧折射率相同，没有反射。" : v.R < 5e-4 ? "这里接近布儒斯特角，p 偏振几乎没有反射。" : s.angle > 80 ? "接近掠入射，两种偏振的反射率都在升向 100%。" : `反射带走 ${num(v.R * 100, 1)}% 的能流，其余进入下方。`; },
    stills:[[{n1:1, n2:1.5, angle:40, pol:0}, "s 偏振从空气射入玻璃，入射角 40°。反射率 7.7%。"], [{n1:1, n2:1.5, angle:56, pol:1}, "p 偏振，接近布儒斯特角。反射几乎消失。"], [{n1:1.5, n2:1, angle:35, pol:0}, "从玻璃射向空气，未到临界角。折射角大于入射角。"], [{n1:1.5, n2:1, angle:45, pol:0}, "从玻璃射向空气，超过临界角。下方只有倏逝场。"]],
  };

  /* ---------- 传输线：阻抗以 Z0 为单位，Z = r − i x，x 为正是电感，时间因子 e^{-iωt} ---------- */
  const OPEN = 1e9, line = {
    start:{r:3, x:0, phase:0},
    say:"左边是信号源，右端竖线处接负载。入射电压幅度取 1。粗线是这一时刻的电压，虚线是幅度的包络。横轴每格四分之一波长。",
    sliders:[["r", "负载电阻 R/Z₀", 0, 5, .1, s => s.r === OPEN ? "开路" : num(s.r, 1)], ["x", "负载电抗 X/Z₀", -3, 3, .1, s => (s.x > 0 ? "+" : "") + num(s.x, 1)], ["phase", "时刻（一个周期为 360°）", 0, 350, 10, s => s.phase + "°"]],
    preset:["常见负载", "r", [[0, "短路"], [1, "匹配"], [3, "三倍"], [OPEN, "开路"]]],
    key:[["--g-sum", "solid", "这一时刻的电压"], ["--g-neg", "dashed", "电压幅度"]],
    gamma(s) { const a = s.r - 1, b = -s.x, p = s.r + 1, d = p * p + b * b; return [(a * p + b * b) / d, (b * p - a * b) / d]; },
    // 距末端 l 个波长处的复振幅，V = e^{-ikl} + Γ e^{ikl}
    volt(s, l) { const [g, h] = this.gamma(s), c = Math.cos(2 * Math.PI * l), n = Math.sin(2 * Math.PI * l); return [c + g * c - h * n, -n + g * n + h * c]; },
    draw(s, big = 1) {
      const L = 1.5, X = l => W - 60 - l / L * (W - 100), Y = v => H / 2 - v * 78, f = s.phase * Math.PI / 180; let g = back, now = "", up = "", dn = "";
      for (let i = 0; i <= 6; i++) g += `<line x1="${X(i / 4)}" x2="${X(i / 4)}" y1="20" y2="${H - 20}" stroke="${HAIR}" stroke-width=".8"/>`;
      for (const v of [-2, -1, 0, 1, 2]) g += `<line x1="${X(L)}" x2="${X(0)}" y1="${Y(v)}" y2="${Y(v)}" stroke="${HAIR}" stroke-width="${v ? .8 : 1.8}"/>` + text(X(L) - 8, Y(v) + 5 * big, num(v, 0), {a:"end", c:SOFT, size:14 * big ** .8});
      for (let i = 0; i <= 300; i++) { const l = L * (1 - i / 300), [a, b] = this.volt(s, l), m = Math.hypot(a, b), c = i ? "L" : "M", x = f1(X(l)) + " "; now += c + x + f1(Y(a * Math.cos(f) + b * Math.sin(f))); up += c + x + f1(Y(m)); dn += c + x + f1(Y(-m)); }
      const k = big ** .5; g += `<path d="${up}${dn}" fill="none" stroke="${NEG}" stroke-width="${2 * k}" stroke-dasharray="7 5"/><path d="${now}" fill="none" stroke="${SUM}" stroke-width="${3.4 * k}"/><line x1="${X(0)}" x2="${X(0)}" y1="${Y(2)}" y2="${Y(-2)}" stroke="${INK}" stroke-width="${4 * k}"/>` + text(X(0) + 26, H / 2 + 6, "负载", {size:15 * big ** .6, halo:4});
      return open(W, H, "传输线上的电压分布与包络") + g + "</svg>";
    },
    read(s) { const [a, b] = this.gamma(s), m = Math.min(1, Math.hypot(a, b)), ang = Math.atan2(b, a); let low = ((Math.PI - ang) / (4 * Math.PI)) % .5; if (low < 0) low += .5; if (Math.abs(low - .5) < 1e-9) low = 0; return {m, R:m * m, swr:m > .999999 ? Infinity : (1 + m) / (1 - m), low}; },
    rows(s) { const v = this.read(s); return [["反射系数的模", num(v.m)], ["反射功率", num(v.R * 100, 1) + "%"], ["负载吸收", num((1 - v.R) * 100, 1) + "%"], ["驻波比", v.swr === Infinity ? "无穷大" : num(v.swr)], ["电压最大、最小幅度", num(1 + v.m) + "，" + num(1 - v.m)], ["最近的幅度最小点", v.m < 1e-9 ? "没有" : num(v.low, 3) + " 个波长"]]; },
    told(s) { const v = this.read(s); return v.m < 1e-9 ? "负载等于特性阻抗，没有反射，只有向右的行波。" : s.r === 0 && !s.x ? "末端短路，电压在末端始终为零，全部反射。" : s.r === OPEN ? "末端开路，电压在末端达到入射值的两倍，全部反射。" : s.r === 0 ? "负载只有电抗，不吸收平均功率，全部反射。" : `部分反射，行波与驻波叠加，驻波比 ${num(v.swr)}。`; },
    stills:[[{r:1, x:0, phase:60}, "匹配负载。包络是平的，没有反射。"], [{r:3, x:0, phase:60}, "负载为三倍特性阻抗。反射四分之一功率，驻波比为 3。"], [{r:0, x:0, phase:60}, "末端短路。末端电压为零，幅度零点相隔半个波长。"], [{r:OPEN, x:0, phase:60}, "末端开路。末端电压加倍。"]],
  };

  /* ---------- 场线，计算在 fields.js ---------- */
  const Fi = typeof Fields !== "undefined" ? Fields : require("./fields.js"), cm = v => num(v, 1) + " cm";
  const volt = v => { const a = Math.abs(v); if (a < .5) return "0 V/m"; if (a < 1e4) return num(v, 0) + " V/m"; const k = Math.floor(Math.log10(a)); return num(v / 10 ** k) + "×10" + [...String(k)].map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join("") + " V/m"; };
  const field = {
    start:{...Fi.START}, scale:[1.1, 1.9, 1.7],
    say:"左边的 q₁ 固定为 +1 nC，右边的 q₂ 可以改变。每条线代表相同的通量，绕连线转一圈就是一根管子。圆圈是测点。",
    sliders:[["q2", "电量 q₂", -2, 2, .1, s => (s.q2 > 0 ? "+" : "") + num(s.q2, 1) + " nC"], ["d", "两电荷距离 d", 2, 8, .5, s => cm(s.d)], ["x", "测点横坐标 x", -10, 10, .5, s => cm(s.x)], ["y", "测点纵坐标 y", -7, 7, .5, s => cm(s.y)]],
    preset:["q₂ 的常用取值", "q2", [[-1, "−1 nC"], [-.5, "−0.5 nC"], [0, "0 nC"], [1, "+1 nC"]]],
    key:[["--g-pos", "dashed", "q₁ 的电场"], ["--g-neg", "dotted", "q₂ 的电场"], ["--g-sum", "solid", "合电场"]],
    draw:(s, big, still) => Fi.draw(s, {big, probe:!still}),
    rows(s) {
      const v = Fi.read(s), z = Fi.zero(s), pair = e => `${volt(e[0])}，${volt(e[1])}`, no = "没有定义";
      return [["合电场大小", v ? volt(v.size) : no], ["与 x 轴夹角", v && v.size > .5 ? num(v.angle, 1) + "°" : no], ["合电场 Eₓ，E<sub>y</sub>", v ? pair(v.e) : no], ["q₁ 的贡献", v ? pair(v.e1) : no], ["q₂ 的贡献", v ? pair(v.e2) : no], ["零点到 q₁ 的距离", z === null ? "没有有限零点" : num(Math.abs(z)) + " cm"]];
    },
    told(s) {
      const v = Fi.read(s), z = Fi.zero(s), p = Fi.share(s);
      return (v ? "" : "测点落在点电荷上，那里电场没有定义。") + (!s.q2 ? "q₂ 为零，只剩 q₁ 的径向电场。" : s.q2 > 0 ? "两个电荷同号，场线互相避开，零点在两者之间，靠近较小的电荷。" : s.q2 === -1 ? "总电量为零，从 q₁ 出发的场线全部落到 q₂ 上。" :
        `q${"₁₂"[p.from - 1]} 的电量较大，它的场线有 ${num(p.part * 100, 0)}% 落到另一个电荷上，其余伸向远处。零点在较小电荷的外侧${Math.abs(z - s.d / 2) < 12 ? "。" : "，这时在图外。"}`);
    },
    stills:[-1, -.5, 0, 1].map(q => [{q2:q}, `q₂ = ${num(q, 1).replace(".0", "")} nC。${Fi.STILL[q]}`]),
  };
  for (const d of [drift, face, line]) d.scale = [1, 1.5, 1.45];
  return {field, drift, interface:face, line, OPEN};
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
