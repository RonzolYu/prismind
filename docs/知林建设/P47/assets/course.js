(() => {
"use strict";
/* 本科数学五册的演示。每个演示给出控件和一个纯函数：输入一组取值，算出图、数值和说明。
   网页、讲义插图和测试都调用同一个函数。颜色写成变量，暗色外观只改变量。 */
const Lab = (() => {
  "use strict";
  const D = {}, F = {};
  const V = (k, f) => `var(--v-${k},${f})`;
  const C = {ink:V("ink", "#273430"), soft:V("soft", "#526760"), line:V("line", "#9fada3"), paper:V("paper", "#f6f2e9"), blue:V("bluel", "#275d76"), rust:V("cur", "#a14423"), pine:V("donel", "#18665d"), plane:V("blue", "#cfe0ea")};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
  const n1 = x => (Math.abs(x) < .05 ? 0 : x).toFixed(1);

  /* ---------- 图元 ---------- */
  const line = (a, b, c = C.line, w = 2, dash) => `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const poly = (ps, fill, c = "none", o = 1) => `<path d="M${ps.map(p => p.map(n1).join(" ")).join("L")}Z" fill="${fill}" fill-opacity="${o}" stroke="${c}" stroke-width="1.5"/>`;
  const dot = (p, c, r = 5) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" fill="${c}"/>`;
  function arrow(a, b, c, w = 3.5) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 4) return dot(a, c, 4);
    const k = Math.min(14, d * .6), t = Math.atan2(b[1] - a[1], b[0] - a[0]), p = s => [b[0] - Math.cos(t + s) * k, b[1] - Math.sin(t + s) * k];
    return line(a, [b[0] - Math.cos(t) * k * .7, b[1] - Math.sin(t) * k * .7], c, w) + poly([b, p(.42), p(-.42)], c, c);
  }
  // 标签里 u_1 写成下标，字母用斜体。
  function label(p, s, c = C.ink, o = {}) {
    const math = o.text ? esc(s) : esc(s).replace(/([A-Za-z])(?:_([A-Z\d]))?/g, (_, a, i) => `<tspan font-style="italic">${a}</tspan>${i ? `<tspan dy="5" font-size="70%">${i}</tspan><tspan dy="-5">\u200b</tspan>` : ""}`);
    return `<text x="${n1(p[0])}" y="${n1(p[1])}" font-family="${o.text ? "Microsoft YaHei,PingFang SC,SimHei,sans-serif" : "KaTeX_Main,Times New Roman,STSong,serif"}" font-size="${o.size || 23}" fill="${c}" text-anchor="${o.at || "middle"}" stroke="${C.paper}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${math}</text>`;
  }
  const sheet = (w, h, body, name) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(name)}"><rect width="${w}" height="${h}" fill="${C.paper}"/>${body}</svg>`;

  /* ---------- 分数：[分子, 分母]，分母为正 ---------- */
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  const Q = (a, b = 1) => { if (!b) throw Error("分母为零"); const g = gcd(a, b) || 1, s = b < 0 ? -1 : 1; return [s * a / g, s * b / g]; };
  const add = (x, y) => Q(x[0] * y[1] + y[0] * x[1], x[1] * y[1]), mul = (x, y) => Q(x[0] * y[0], x[1] * y[1]), neg = x => [-x[0], x[1]], inv = x => Q(x[1], x[0]);
  const num = x => x[0] / x[1];
  const texQ = x => x[1] === 1 ? `${x[0]}` : `${x[0] < 0 ? "-" : ""}\\tfrac{${Math.abs(x[0])}}{${x[1]}}`;
  // 分母只含 2 和 5 时写成小数，读起来比分数快。
  const texD = x => { let d = x[1]; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1 ? String(+num(x).toFixed(6)) : texQ(x); };
  const texM = A => `\\begin{pmatrix}${A.map(r => r.map(texD).join("&")).join("\\\\")}\\end{pmatrix}`;
  /* 逐列消元，只把主元行的倍数加到下面的行，必要时换行，不缩放。返回阶梯形和主元所在的列。 */
  function echelon(A) {
    const M = A.map(r => r.map(x => [...x])), pivots = [];
    for (let c = 0, r = 0; c < M[0].length && r < M.length; c++) {
      const k = M.findIndex((row, i) => i >= r && row[c][0]);
      if (k < 0) continue;
      [M[r], M[k]] = [M[k], M[r]];
      for (let i = r + 1; i < M.length; i++) { const f = neg(mul(M[i][c], inv(M[r][c]))); M[i] = M[i].map((x, j) => add(x, mul(f, M[r][j]))); }
      pivots.push(c); r++;
    }
    return {M, pivots, rank:pivots.length};
  }
  // 齐次方程组 Ax=0 的一组基础解，每个自由未知数给一个。
  function kernel(A) {
    const {M, pivots} = echelon(A), n = A[0].length, out = [];
    for (let f = 0; f < n; f++) {
      if (pivots.includes(f)) continue;
      const x = Array.from({length:n}, (_, j) => Q(j === f ? 1 : 0));
      for (let r = pivots.length - 1; r >= 0; r--) {
        let s = Q(0);
        for (let j = pivots[r] + 1; j < n; j++) s = add(s, mul(M[r][j], x[j]));
        x[pivots[r]] = neg(mul(s, inv(M[r][pivots[r]])));
      }
      out.push(x);
    }
    return out;
  }

  /* ---------- 三维正投影。方位角和仰角以度计 ---------- */
  function camera(az, el, scale, origin) {
    const a = az * Math.PI / 180, e = el * Math.PI / 180, R = [-Math.sin(a), Math.cos(a), 0], U = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)], N = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
    const dot3 = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    return {at:p => [origin[0] + scale * dot3(p, R), origin[1] - scale * dot3(p, U)], N};
  }
  const start = d => Object.fromEntries(d.controls.map(c => [c.k, c.v]));
  // 取值落到刻度上，越界时取端点。
  const tidy = (d, s) => Object.fromEntries(d.controls.map(c => { const x = Number.isFinite(+s[c.k]) ? +s[c.k] : c.v; return [c.k, +(c.min + Math.round((Math.min(c.max, Math.max(c.min, x)) - c.min) / c.step) * c.step).toFixed(6)]; }));
  const view = (id, s = {}) => { const d = D[id]; return d.view(tidy(d, {...start(d), ...s})); };
  return {D, F, C, view, tidy, start, kit:{line, poly, dot, arrow, label, sheet, Q, add, mul, neg, inv, num, texQ, texD, texM, echelon, kernel, camera}};
})();

// 高等代数与解析几何
(() => {
  "use strict";
  const {D, F, C, kit} = Lab, {line, poly, dot, arrow, label, sheet, Q, num, texD, texM, echelon, kernel, camera} = kit;

  /* D02　第三个向量什么时候多余。仰角取 arctan(√2/4)，转到 120° 时平面正好侧对着读者。 */
  const sign = x => String(+x.toFixed(2)).replace("-", "−");
  const TILT = Math.atan(Math.SQRT2 / 4) * 180 / Math.PI;
  D.span = {
    name:"第三个向量什么时候多余",
    hint:"拖动 t，看第三个向量离开平面。再转动视角，让平面侧过来。",
    controls:[{k:"t", label:"第三个向量的第三个分量 t", min:-1, max:3, step:.05, v:2, show:sign, marks:[[1, "t = 1"], [1.05, "t = 1.05"]]},
      {k:"turn", short:"视角", label:"视角（只转动图，不改变向量）", min:0, max:120, step:1, v:60, show:x => x + "°", marks:[[60, "斜看"], [120, "侧面"]]}],
    print:[{t:0}, {t:1}, {t:2}, {t:2, turn:120}],
    view({t, turn}) {
      const q = Q(Math.round(t * 20), 20), A = [[Q(2), Q(0), Q(1)], [Q(0), Q(2), Q(1)], [Q(1), Q(1), q]], {M, rank} = echelon(A), sol = kernel(A);
      const cam = camera(turn - 135, TILT, 84, [290, 318]), P = cam.at, O = P([0, 0, 0]);
      const u = A[0].map((_, j) => A.map(r => num(r[j]))), mix = (a, b) => P(u[0].map((x, i) => a * x + b * u[1][i]));
      const grid = [-.5, 0, .5, 1, 1.25].map(a => line(mix(a, -.5), mix(a, 1.25), C.blue, a ? .7 : 1.1) + line(mix(-.5, a), mix(1.25, a), C.blue, a ? .7 : 1.1)).join("");
      const plane = poly([mix(-.5, -.5), mix(1.25, -.5), mix(1.25, 1.25), mix(-.5, 1.25)], C.plane, C.blue, .72) + grid;
      const axes = [[[2.6, 0, 0], "x_1"], [[0, 2.6, 0], "x_2"], [[0, 0, 2.5], "x_3"]].map(([p, s]) => { const e = P(p), d = Math.hypot(e[0] - O[0], e[1] - O[1]); return d < 30 ? "" : line(O, e, C.line, 1.5) + label([e[0] + (e[0] - O[0]) / d * 16, e[1] + (e[1] - O[1]) / d * 16 + 6], s, C.soft, {size:18}); }).join("");
      const end = P(u[2]), foot = P([1, 1, 1]), gap = Math.abs(t - 1), third = (gap ? line(foot, end, C.rust, 2, "5 5") + dot(foot, C.rust, 4) : "") + arrow(O, end, C.rust, 4.5);
      const tag = (p, s, c) => { const d = Math.hypot(p[0] - O[0], p[1] - O[1]) || 1; return label([p[0] + (p[0] - O[0]) / d * 20, p[1] + (p[1] - O[1]) / d * 20 + 7], s, c); };
      const body = axes + (t < 1 ? third + plane : plane + third) + arrow(O, P(u[0]), C.blue) + arrow(O, P(u[1]), C.blue) + dot(O, C.ink, 4) + tag(P(u[0]), "u_1", C.blue) + tag(P(u[1]), "u_2", C.blue) + tag(end, "u_3", C.rust);
      const free = !sol.length, c = free ? null : sol[0].map(x => kit.mul(x, Q(-2)));
      const side = turn === 120 ? "平面侧对着你，看上去是一条线。" : "";
      return {
        svg:sheet(640, 440, body, `两个蓝色向量张成的平面和第三个向量，t 等于 ${+t.toFixed(2)}`), rank,
        facts:[["消元后", texM(M)], ["主元个数", String(rank)], ["使 $c_1u_1+c_2u_2+c_3u_3=0$ 的系数", free ? "只有\\ (0,0,0)" : `(${c.map(texD).join(",")})\\ 的倍数`], ["$u_3$ 沿竖直方向离开平面", texD(Q(Math.round(gap * 20), 20))]],
        say:side + (free ? `t = ${sign(t)}，第三个主元是 ${sign(t - 1)}，不为零。三个向量线性无关，张成整个空间。${t < 1 && turn < 120 ? "第三个向量在平面后面，所以画得淡。" : ""}` : "t = 1，第三个向量落在平面里，等于前两个向量之和的一半。删掉它，张成的仍是这个平面。")
      };
    }
  };

  /* D01　过原点与不过原点的直线 */
  F.lines = () => {
    const panel = (x0, line0, u, v, name) => {
      const k = 50, at = p => [x0 + p[0] * k, 250 - p[1] * k], s = [u[0] + v[0], u[1] + v[1]], on = Math.abs(line0(s[0]) - s[1]) < 1e-9, O = at([0, 0]), c = on ? C.pine : C.rust;
      const axis = line(at([-1.3, 0]), at([4.3, 0]), C.line, 1.5) + line(at([0, -.8]), at([0, 4.4]), C.line, 1.5);
      const gap = on ? "" : line(at([s[0], line0(s[0])]), at(s), C.rust, 2, "5 5");
      return axis + line(at([-1.3, line0(-1.3)]), at([4.3, line0(4.3)]), C.blue, 3) + arrow(O, at(s), c, 3) + arrow(O, at(u), C.ink, 3) + arrow(O, at(v), C.ink, 3) + gap + dot(at(u), C.ink) + dot(at(v), C.ink) + dot(at(s), c, 6) + dot(O, C.ink, 4)
        + label([at(u)[0], at(u)[1] + (on ? 30 : -14)], "u") + label([at(v)[0], at(v)[1] + (on ? 30 : -14)], "v") + label([at(s)[0] - 8, at(s)[1] - 14], "u+v", c) + label([x0 + 75, 322], name, C.soft, {size:20});
    };
    return sheet(640, 340, panel(95, x => x / 2, [1, .5], [2.4, 1.2], "x_1−2x_2=0") + panel(405, x => x / 2 + 1, [1, 1.5], [2, 2], "x_1−2x_2=−2"), "过原点的直线对加法封闭，不过原点的直线不封闭");
  };
  F.cover = () => D.span.view({t:2, turn:60}).svg;
})();

// 高等代数与解析几何：曲面、二次曲线、标准形和二次型的演示与插图
(() => {
  "use strict";
  const {D, F, C, kit} = Lab, {line, poly, dot, arrow, label, sheet, camera} = kit;
  const sign = (x, d = 2) => String(+x.toFixed(d)).replace("-", "−"), tex = (x, d = 2) => String(+x.toFixed(d));
  const path = (ps, c, w = 2, dash) => ps.length < 2 ? "" : `<path d="M${ps.map(p => p.map(x => x.toFixed(1)).join(" ")).join("L")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const range = (a, b, n) => Array.from({length:n + 1}, (_, i) => a + (b - a) * i / n);
  // 直角标记：在 p 处，两条边的方向是屏幕坐标下的 u、v。
  const corner = (p, u, v, c = C.soft, s = 13) => { const e = w => { const d = Math.hypot(...w) || 1; return [w[0] / d * s, w[1] / d * s]; }, a = e(u), b = e(v); return path([[p[0] + a[0], p[1] + a[1]], [p[0] + a[0] + b[0], p[1] + a[1] + b[1]], [p[0] + b[0], p[1] + b[1]]], c, 1.5); };
  const minus = (p, q) => [p[0] - q[0], p[1] - q[1]];

  /* A04　平面 x1=k 截曲面 x1²+x2²−x3²=m。左图是曲面和平面，右图是截面内的曲线 x2²−x3²=m−k²。 */
  const Z = 2;
  // 平面内的截线，按支分开，只取 |x3|≤Z 的部分。
  function section(c) {
    if (Math.abs(c) < 1e-9) return [[[-Z, -Z], [Z, Z]], [[-Z, Z], [Z, -Z]]];
    if (c > 0) return [1, -1].map(s => range(-Z, Z, 48).map(z => [s * Math.sqrt(c + z * z), z]));
    const r = Math.sqrt(-c), y = Math.sqrt(Math.max(0, Z * Z + c));
    return r >= Z ? [] : [1, -1].map(s => range(-y, y, 48).map(t => [t, s * Math.sqrt(t * t - c)]));
  }
  D.quadric = {
    name:"平面截二次曲面",
    hint:"先让 m = 1，拖动 k，看截线怎样从双曲线变成两条直线。再改变 m，看曲面怎样断开。",
    controls:[{k:"k", label:"平面的位置 k", min:-2, max:2, step:.05, v:.5, show:sign, marks:[[0, "k = 0"], [1, "k = 1"], [1.5, "k = 1.5"]]},
      {k:"m", label:"方程右边的 m", min:-1, max:1, step:.05, v:1, show:sign, marks:[[1, "m = 1"], [0, "m = 0"], [-1, "m = −1"]]}],
    print:[{k:.5}, {k:1}, {k:1.5}, {k:.5, m:-1}],
    view({k, m}) {
      const c = +(m - k * k).toFixed(6), cam = camera(28, 20, 58, [185, 205]), P = cam.at, zs = range(-Z, Z, 8).filter(z => m + z * z > 1e-9);
      const ring = (z, front) => { const r = Math.sqrt(m + z * z), out = []; let run = []; for (const a of range(0, 2 * Math.PI, 72)) { const p = [r * Math.cos(a), r * Math.sin(a), z]; if ((p[0] >= k - 1e-9) === front) run.push(P(p)); else { out.push(run); run = []; } } out.push(run); return out.map(q => path(q, C.ink, front ? 1.5 : 1)).join(""); };
      const ribs = front => range(0, 2 * Math.PI, 16).slice(0, -1).map(a => { const out = []; let run = []; for (const z of range(-Z, Z, 64)) { const q = m + z * z, r = q >= 0 ? Math.sqrt(q) : NaN, p = [r * Math.cos(a), r * Math.sin(a), z]; if (q >= 0 && (p[0] >= k - 1e-9) === front) run.push(P(p)); else { out.push(run); run = []; } } out.push(run); return out.map(q => path(q, C.soft, front ? 1.1 : .8)).join(""); }).join("");
      const plane = poly([[k, -2.5, -2.2], [k, 2.5, -2.2], [k, 2.5, 2.2], [k, -2.5, 2.2]].map(P), C.plane, C.blue, .72);
      const S = section(c), curve = S.map(b => path(b.map(([y, z]) => P([k, y, z])), C.rust, 4)).join("");
      const at = ([y, z]) => [500 + y * 52, 205 - z * 52], axes = line(at([-2.5, 0]), at([2.5, 0]), C.line, 1.5) + line(at([0, -2.4]), at([0, 2.4]), C.line, 1.5) + label([644, 212], "x_2", C.soft, {size:18}) + label([518, 85], "x_3", C.soft, {size:18});
      const frame = poly([at([-2.5, -2.2]), at([2.5, -2.2]), at([2.5, 2.2]), at([-2.5, 2.2])], C.plane, C.blue, .35);
      const body = zs.map(z => ring(z, false)).join("") + ribs(false) + plane + curve + zs.map(z => ring(z, true)).join("") + ribs(true) + frame + axes + S.map(b => path(b.map(at), C.rust, 4)).join("") + label([185, 404], "曲面和平面", C.soft, {text:1, size:18}) + label([500, 404], "平面里的截线", C.soft, {text:1, size:18});
      const kind = Math.abs(c) < 1e-9 ? "两条相交直线" : c > 0 ? "双曲线，两支左右分开" : "双曲线，两支上下分开", surf = m > 0 ? "单叶双曲面" : m < 0 ? "双叶双曲面" : "圆锥面";
      return {
        svg:sheet(660, 425, body, `${surf}被平面截开，截线是${kind}`), c, kind, S,
        facts:[["曲面", `x_1^2+x_2^2-x_3^2=${tex(m)}`], ["截线方程", `x_2^2-x_3^2=${tex(c, 4)}`], ["这个曲面叫", `\\text{${surf}}`], ["截线是", `\\text{${Math.abs(c) < 1e-9 ? "两条相交直线" : "双曲线"}}`]],
        say:`截线方程的右边是 m − k² = ${sign(c, 4)}，${Math.abs(c) < 1e-9 ? "等于零，截线是两条相交直线。" : `${c > 0 ? "大于" : "小于"}零，截线是${kind}。`}${m > 0 ? "" : m < 0 ? "m 小于零，曲面分成上下两片，截线不会是直线。" : Math.abs(c) < 1e-9 ? "平面通过锥的顶点。" : "曲面是圆锥面。"}`
      };
    }
  };

  /* E06　若尔当块 [[λ,1],[0,λ]] 反复作用在 (0,1) 上：第 m 步是 (mλ^{m−1}, λ^m)。对照是没有右上角 1 的矩阵。 */
  const orbit = (l, m) => [m ? m * l ** (m - 1) : 0, l ** m];
  D.jordan = {
    name:"反复作用若尔当块",
    hint:"增加步数，看向量先变长还是先变短。再改变 λ，找到一直变短的情形。",
    controls:[{k:"m", label:"作用的次数 m", min:0, max:40, step:1, v:10, show:x => String(x), marks:[[0, "m = 0"], [9, "m = 9"], [40, "m = 40"]]},
      {k:"l", short:"λ", label:"特征值 λ", min:.3, max:1, step:.05, v:.9, show:sign, marks:[[.5, "λ = 0.5"], [.9, "λ = 0.9"], [1, "λ = 1"]]}],
    print:[{m:9}, {m:40}, {m:9, l:.5}, {m:9, l:1}],
    view({m, l}) {
      const pts = range(0, 40, 40).map(i => orbit(l, i)), len = pts.map(p => Math.hypot(...p)), now = pts[m];
      // 横轴按这条轨道的最大值定刻度，至少到 4。
      const top = [4, 8, 12, 20, 40].find(t => Math.max(...len) <= t * 1.01), x = i => 70 + i * 13.6, y = v => 340 - v / top * 270;
      const ticks = range(0, top, 4).map(v => line([70, y(v)], [614, y(v)], C.line, v ? .8 : 1.5) + label([58, y(v) + 6], String(+v.toFixed(1)), C.soft, {size:17, at:"end"})).join("") + [0, 10, 20, 30, 40].map(i => label([x(i), 364], String(i), C.soft, {size:17})).join("");
      const plain = range(0, 40, 40).map(i => [x(i), y(l ** i)]), block = len.map((v, i) => [x(i), y(v)]);
      const body = ticks + path(plain, C.blue, 2.5, "6 5") + path(block, C.line, 2) + path(block.slice(0, m + 1), C.rust, 3.5) + block.map((p, i) => dot(p, i <= m ? C.rust : C.line, 3)).join("") + line([x(m), y(0)], block[m], C.rust, 1.5, "4 4") + dot(block[m], C.rust, 7)
        + label([342, 392], "作用的次数", C.soft, {text:1, size:18}) + label([70, 38], "向量的长度", C.soft, {text:1, size:18, at:"start"}) + line([330, 32], [366, 32], C.rust, 3.5) + label([374, 38], "若尔当块", C.rust, {text:1, size:18, at:"start"}) + line([474, 32], [510, 32], C.blue, 2.5, "6 5") + label([518, 38], "对角矩阵", C.blue, {text:1, size:18, at:"start"});
      const peak = len.indexOf(Math.max(...len)), d = v => v !== 0 && v < .001 ? v.toExponential(1).replace(/e-(\d+)/, "\\times10^{-$1}") : tex(v, 3);
      return {
        svg:sheet(640, 410, body, `特征值为 ${l} 时，向量长度随作用次数的变化`), now, len, peak,
        facts:[["若尔当块", `J=\\begin{pmatrix}${tex(l)}&1\\\\0&${tex(l)}\\end{pmatrix}`], [`从 $(0,1)$ 出发，第 ${m} 步`, `\\bigl(${d(now[0])},\\ ${d(now[1])}\\bigr)`], ["它的长度", d(len[m])], ["换成对角矩阵时的长度", d(l ** m)]],
        say:l === 1 ? `λ = 1，第一个分量每步加 1，第 ${m} 步等于 ${m}，长度一直增加。对角矩阵则什么也不改变。` : `λ = ${sign(l)}。长度${peak ? `在第 ${peak} 步最大，约为 ${tex(len[peak])}，` : "从一开始就不再超过 1，"}以后一直下降，趋于零。${m === 0 ? "现在还没有作用。" : m < peak ? "现在仍在上升。" : m === peak ? "现在正在最高处。" : "现在已在下降。"}`
      };
    }
  };

  /* F05　二次型换坐标 x=Py，P=[[1,s],[0,h]] 的两列是新基 f1=(1,0)、f2=(s,h)，矩阵变成 PᵀAP。 */
  const KINDS = {2:["两个正号", [[2, 1], [1, 2]]], 1:["一正一负", [[1, 1], [1, -1]]], 0:["一正一零", [[1, 1], [1, 1]]]};
  const eig = ([[a, b], [, d]]) => { const t = (a + d) / 2, r = Math.hypot((a - d) / 2, b); return [t + r, t - r]; };
  const cong = (A, s, h) => { const a = A[0][0], b = A[0][1], d = A[1][1]; return [[a, a * s + b * h], [a * s + b * h, a * s * s + 2 * b * s * h + d * h * h]]; };
  D.inertia = {
    name:"换坐标时什么不变",
    hint:"拖动 s 和 h 换坐标。两个特征值都会变，看它们的正负号变不变。",
    controls:[{k:"s", label:"第二个新基向量向右倾斜 s", min:-2, max:2, step:.05, v:0, show:sign, marks:[[-1, "s = −1"], [0, "s = 0"], [1, "s = 1"]]},
      {k:"h", label:"第二个新基向量的高度 h", min:.2, max:2, step:.05, v:1, show:sign, marks:[[.5, "h = 0.5"], [1, "h = 1"], [2, "h = 2"]]},
      {k:"q", short:"二次型", label:"选一个二次型", min:0, max:2, step:1, v:1, show:x => KINDS[x][0], marks:[[2, "两个正号"], [1, "一正一负"], [0, "一正一零"]]}],
    print:[{s:0}, {s:1}, {s:-1, h:2}, {s:1, q:2}],
    view({s, h, q}) {
      const A = KINDS[q][1], B = cong(A, s, h), e0 = eig(A), e = eig(B).map(x => Math.abs(x) < 1e-9 ? 0 : x);
      const k = 46, at = (ox, p) => [ox + p[0] * k, 205 - p[1] * k], W = 2.9;
      // 等值线 q=±1：按方向 (cosθ,sinθ) 求半径。
      const level = (ox, M, v, c) => { const out = []; let run = []; for (const t of range(0, 2 * Math.PI, 720)) { const u = [Math.cos(t), Math.sin(t)], f = M[0][0] * u[0] * u[0] + 2 * M[0][1] * u[0] * u[1] + M[1][1] * u[1] * u[1], r = f * v > 1e-9 ? 1 / Math.sqrt(f * v) : 99, p = [r * u[0], r * u[1]]; if (Math.max(Math.abs(p[0]), Math.abs(p[1])) < W) run.push(at(ox, p)); else { out.push(run); run = []; } } out.push(run); return out.map(z => path(z, c, 3)).join(""); };
      const panel = (ox, M, name, a, b) => poly([at(ox, [-W, -W]), at(ox, [W, -W]), at(ox, [W, W]), at(ox, [-W, W])], C.plane, C.line, .3) + line(at(ox, [-W, 0]), at(ox, [W, 0]), C.line, 1.5) + line(at(ox, [0, -W]), at(ox, [0, W]), C.line, 1.5) + level(ox, M, 1, C.rust) + level(ox, M, -1, C.blue) + label([ox, 372], name, C.soft, {text:1, size:18}) + label([ox + W * k - 14, 226], a, C.soft, {size:18}) + label([ox + 17, 205 - W * k + 20], b, C.soft, {size:18});
      const O = at(165, [0, 0]), f2 = [s, h], basis = arrow(O, at(165, [1, 0]), C.ink, 3) + arrow(O, at(165, f2), C.ink, 3) + label([at(165, [1, 0])[0] + 4, 230], "f_1", C.ink, {size:19}) + label([at(165, f2)[0] + (s < 0 ? -16 : 16), at(165, f2)[1] - 8], "f_2", C.ink, {size:19});
      const body = panel(165, A, "原坐标", "x_1", "x_2") + basis + panel(485, B, "新坐标", "y_1", "y_2") + line([180, 30], [212, 30], C.rust, 3) + label([220, 36], "q = 1", C.rust, {size:19, at:"start"}) + (q === 1 ? line([370, 30], [402, 30], C.blue, 3) + label([410, 36], "q = −1", C.blue, {size:19, at:"start"}) : "");
      const count = [e.filter(x => x > 0).length, e.filter(x => x < 0).length], pair = v => v.map(x => tex(x, 3)).join(",\\ "), M = X => `\\begin{pmatrix}${X.map(r => r.map(x => tex(x, 3)).join("&")).join("\\\\")}\\end{pmatrix}`;
      return {
        svg:sheet(650, 390, body, "同一个二次型在原坐标和新坐标下的等值线"), B, e, count,
        facts:[["新矩阵 $P^TAP$", M(B)], ["原来的特征值", pair(e0.map(x => Math.abs(x) < 1e-9 ? 0 : x))], ["新的特征值", pair(e)], ["正、负特征值的个数", count.join(",\\ ")]],
        say:`特征值从 ${e0.map(x => sign(Math.abs(x) < 1e-9 ? 0 : x)).join("、")} 变成 ${e.map(x => sign(x)).join("、")}。正的仍是 ${count[0]} 个，负的仍是 ${count[1]} 个。${["等值线始终是两条平行直线。", "等值线始终是双曲线。", "等值线始终是椭圆，只有形状在变。"][q]}`
      };
    }
  };

  /* A03　异面直线与公垂线：直线 x=(s,s,s) 与 x=(1−t,t,0)，垂足 (1/3,1/3,1/3)、(1/2,1/2,0)。 */
  F.skew = () => {
    const P = camera(70, 10, 190, [300, 265]).at, a = P([1 / 3, 1 / 3, 1 / 3]), b = P([.5, .5, 0]), l1 = s => P([s, s, s]), l2 = t => P([1 - t, t, 0]);
    const other = line(l1(.85), l2(.1), C.soft, 2, "5 6") + dot(l1(.85), C.soft, 4) + dot(l2(.1), C.soft, 4);
    return sheet(560, 380, line(l1(-.08), l1(1.15), C.blue, 3.5) + line(l2(-.45), l2(1.5), C.ink, 3.5) + other + line(a, b, C.rust, 4.5) + corner(a, minus(b, a), minus(l1(1), a), C.rust) + corner(b, minus(a, b), minus(l2(1), b), C.rust) + dot(a, C.rust) + dot(b, C.rust) + label([l1(1.15)[0] - 22, l1(1.15)[1] + 8], "l_1", C.blue) + label([l2(1.5)[0] - 4, l2(1.5)[1] - 16], "l_2") + label([(a[0] + b[0]) / 2 + 20, (a[1] + b[1]) / 2 + 2], "d", C.rust), "两条异面直线、公垂线和另一条较长的连线");
  };
  /* A05　5x²+4xy+8y²=36：新轴方向 (1,2)/√5，长短半轴 3 和 2。 */
  F.conic = () => {
    const k = 52, O = [280, 200], at = ([x, y]) => [O[0] + x * k, O[1] - y * k], c = 1 / Math.sqrt(5), s = 2 / Math.sqrt(5), turn = ([u, v]) => at([u * c - v * s, u * s + v * c]);
    const arc = range(0, Math.atan2(s, c), 20).map(t => at([.72 * Math.cos(t), .72 * Math.sin(t)]));
    return sheet(560, 400, line(at([-4.6, 0]), at([4.6, 0]), C.line, 1.5) + line(at([0, -3.5]), at([0, 3.5]), C.line, 1.5) + line(turn([-3.5, 0]), turn([3.5, 0]), C.blue, 2.5) + line(turn([0, -4]), turn([0, 4]), C.blue, 2.5) + path(range(0, 2 * Math.PI, 90).map(t => turn([2 * Math.cos(t), 3 * Math.sin(t)])), C.rust, 4) + path(arc, C.soft, 2) + label([O[0] + 68, O[1] - 26], "63.4°", C.soft, {size:18, at:"start"}) + label([at([4.6, 0])[0] - 8, O[1] + 26], "x") + label([O[0] - 18, at([0, 3.5])[1] + 20], "y") + label([turn([3.5, 0])[0] + 22, turn([3.5, 0])[1] + 14], "x'", C.blue) + label([turn([0, 4])[0] + 4, turn([0, 4])[1] - 14], "y'", C.blue), "椭圆、原坐标轴和转过约 63.4 度的新坐标轴");
  };
  /* D03　同一个向量 v=(4,3)，旧基网格与新基 (2,1)、(1,1) 网格。 */
  F.grids = () => {
    const panel = (x0, e, f, name, a, b, steps) => {
      const k = 50, O = [x0, 290], at = (p, q) => [O[0] + (p * e[0] + q * f[0]) * k, O[1] - (p * e[1] + q * f[1]) * k];
      const g = [...Array(steps[0] + 1).keys()].map(i => line(at(i, 0), at(i, steps[1]), C.line, 1.3)).join("") + [...Array(steps[1] + 1).keys()].map(i => line(at(0, i), at(steps[0], i), C.line, 1.3)).join("");
      const end = [O[0] + 4 * k, O[1] - 3 * k], [p, q] = steps;
      return g + path([O, at(p, 0), end], C.blue, 2.5, "6 5") + arrow(O, end, C.rust, 4.5) + arrow(O, at(1, 0), C.ink, 4) + arrow(O, at(0, 1), C.ink, 4) + dot(O, C.ink, 4) + label([end[0] + 16, end[1] - 8], "v", C.rust) + a(at(1, 0)) + b(at(0, 1)) + label([x0 + 100, 348], name, C.soft, {text:1, size:19});
    };
    return sheet(640, 365, panel(70, [1, 0], [0, 1], "旧基：向右 4，向上 3", p => label([p[0], p[1] + 28], "e_1"), p => label([p[0] - 24, p[1] + 6], "e_2"), [4, 3]) + panel(390, [2, 1], [1, 1], "新基：1 个和 2 个", p => label([p[0] + 20, p[1] + 20], "f_1"), p => label([p[0] - 16, p[1] - 10], "f_2"), [1, 2]), "同一个向量在两组基下的网格和坐标");
  };
  /* D07　平行线作为陪集。斜率 1/2。 */
  F.cosets = () => {
    const k = 56, O = [240, 290], at = ([x, y]) => [O[0] + x * k, O[1] - y * k], L = (c, col, w) => line(at([-3.4, -1.7 + c]), at([4.2, 2.1 + c]), col, w), v = [-1.6, 0], v2 = [1, 1.3], w = [-.6, 1.3], w2 = [.8, 2], sum = (p, q) => [p[0] + q[0], p[1] + q[1]];
    const a = sum(v, w), b = sum(v2, w2), name = (c, s, col) => label([at([4.2, 2.1 + c])[0] + 10, at([4.2, 2.1 + c])[1] + 7], s, col, {size:20, at:"start"});
    return sheet(620, 400, L(0, C.ink, 3.5) + L(.8, C.blue, 3) + L(1.6, C.pine, 3) + L(2.4, C.rust, 3.5) + [[v, w, a], [v2, w2, b]].map(([p, q, t]) => line(O, at(p), C.soft, 1.5, "5 5") + line(O, at(q), C.soft, 1.5, "5 5") + line(at(p), at(t), C.soft, 1.5, "5 5") + line(at(q), at(t), C.soft, 1.5, "5 5")).join("") + [v, v2].map(p => dot(at(p), C.blue, 5)).join("") + [w, w2].map(p => dot(at(p), C.pine, 5)).join("") + dot(at(a), C.rust, 6) + dot(at(b), C.rust, 6) + dot(O, C.ink, 5) + label([O[0] + 4, O[1] + 28], "0") + name(0, "U", C.ink) + name(.8, "v+U", C.blue) + name(1.6, "w+U", C.pine) + name(2.4, "(v+w)+U", C.rust), "过原点的直线和与它平行的陪集");
  };
  /* F02　向平面的垂线最短。 */
  F.nearest = () => {
    const P = camera(28, 20, 78, [250, 275]).at, O = P([0, 0, 0]), p = [.6, 1.9, 0], v = [.6, 1.9, 2.2], u = [1.5, 3, 0];
    const plane = poly([[-1.6, -1.6, 0], [2.6, -1.6, 0], [2.6, 3.4, 0], [-1.6, 3.4, 0]].map(P), C.plane, C.blue, .7), a = P(p), e = P(v), q = P(u);
    return sheet(600, 380, plane + line(e, q, C.soft, 2, "5 6") + line(a, q, C.soft, 2, "5 6") + arrow(O, a, C.blue, 3.5) + arrow(O, e, C.ink, 3.5) + line(a, e, C.rust, 4.5) + corner(a, minus(e, a), minus(O, a), C.rust) + dot(q, C.soft) + dot(O, C.ink, 4) + label([e[0] + 18, e[1] - 4], "v") + label([a[0] - 30, a[1] + 26], "P_Uv", C.blue) + label([q[0] - 2, q[1] + 27], "u", C.soft) + label([P([-1.6, 3.4, 0])[0] - 30, P([-1.6, 3.4, 0])[1] + 36], "U", C.blue), "向量 v、它在平面 U 上的投影和另一条较长的连线");
  };
})();


window.Lab = Lab;
})();
(() => {
  "use strict";
  const C = window.COURSE, main = document.getElementById("main");
  if (!C || !window.katex) { main.textContent = "课程数据没有载入，请确认 data 和 assets 文件夹完整。"; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
  const tex = s => katex.renderToString(s, {throwOnError:false, strict:"ignore"});
  const mixed = s => s.split(/(\$[^$]+\$)/).map(p => p[0] === "$" ? tex(p.slice(1, -1)) : esc(p)).join("");
  const lessons = new Map(C.lessons.map((l, i) => [l.code, Object.assign(l, {i})])), chapters = new Map(C.chapters.map(c => [c.code, c]));
  const tasks = new Map(C.lessons.flatMap(l => l.tasks.map((t, i) => [l.code + "." + (i + 1), {...t, l, n:i + 1, many:t.options.filter(o => o[1]).length > 1}])));
  const homeOf = new Map();
  for (const l of C.lessons) for (const m of l.html.matchAll(/data-lab="(\w+)"/g)) if (!homeOf.has(m[1])) homeOf.set(m[1], l);

  // 浏览器禁用存储时仍可练习，只是不保留记录。
  const KEY = "prismind." + C.id + ".v1", state = {done:{}, notes:{}, quiz:{}, last:""};
  let memoryOnly = false;
  const isMap = v => v && typeof v === "object" && !Array.isArray(v);
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (isMap(v)) Object.assign(state, v); } catch { /* 当作没有记录 */ }
  for (const k of ["done", "notes", "quiz"]) if (!isMap(state[k])) state[k] = {};
  if (!lessons.has(state.last)) state.last = "";
  for (const [key, r] of Object.entries(state.quiz)) {
    const t = tasks.get(key), ok = v => Array.isArray(v) && v.every(i => Number.isInteger(i) && i >= 0 && i < t.options.length);
    if (!t || !r || !ok(r.picks) || !ok(r.first) || !ok(r.last)) delete state.quiz[key];
  }
  function save(message) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); memoryOnly = false; } catch { memoryOnly = true; }
    const status = document.getElementById("note-status"), warning = document.getElementById("storage-note");
    if (status && message) status.textContent = memoryOnly ? "仅当前页可用" : message;
    if (warning) warning.hidden = !memoryOnly;
  }
  const letters = ids => ids.map(i => "ABCDE"[i]).join("、");
  const record = key => state.quiz[key] || {picks:[], sent:false, first:[], last:[]};
  const right = (t, picks) => t.options.every(([, good], i) => picks.includes(i) === !!good);
  const keysOf = l => l.tasks.map((_, i) => l.code + "." + (i + 1));
  function standing(l) {
    const keys = keysOf(l), sent = keys.filter(k => record(k).last.length);
    if (sent.some(k => !right(tasks.get(k), record(k).last))) return "待订正";
    return sent.length === keys.length ? "已答对" : sent.length ? `${sent.length} / ${keys.length}` : "";
  }
  const crumb = (...items) => `<div class="crumb"><a href="#home">${C.title}</a>${items.map(x => `<span aria-hidden="true">/</span>${x}`).join("")}</div>`;

  function home(at) {
    const next = lessons.get(state.last) || C.lessons[0], done = C.lessons.filter(l => state.done[l.code]).length;
    return {tone:"Pine", title:"", focus:at ? "ch" + at : "", html:`<section class="cover"><div><h1>${C.title}</h1><p class="sub">${C.subtitle}</p><p>${C.intro}</p>
      <p class="facts">${C.facts}${done ? `，已学 ${done} 课` : ""}</p>
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头开始"}　${next.title}</a></div></div>
      <figure><img src="${C.cover}" width="640" height="440" alt="${esc(C.coverAlt)}"></figure></section>
      <p class="lead">${C.lead}</p>
      ${C.chapters.map(c => `<section class="chapter" data-tone="${c.tone}" id="ch${c.code}" tabindex="-1"><div><h2>${c.title}</h2><p class="deck">${c.deck}</p></div>
        <ol class="rows">${c.lessons.map(x => lessons.get(x)).map(l => `<li><a href="#lesson/${l.code}"><b>${l.code}</b><span>${l.title}</span><span class="ok">${state.done[l.code] ? "已学" : standing(l)}</span></a></li>`).join("")}</ol></section>`).join("")}`};
  }

  /* ---------- 演示 ---------- */
  function lab(box, id, level) {
    const d = Lab.D[id], uid = "lab-" + id;
    let now = Lab.start(d);
    box.id = uid; box.setAttribute("aria-labelledby", uid + "-name"); box.tabIndex = -1;
    box.innerHTML = `<${level} id="${uid}-name">${esc(d.name)}</${level}><p class="say">${mixed(d.hint)}</p>
      <div class="trial"><div><div class="screen"></div>${d.controls.map(c => `<div class="dial"><label for="${uid}-${c.k}"><span>${esc(c.label)}</span><output for="${uid}-${c.k}"></output></label>
        <div><button type="button" data-step="${c.k},-1" aria-label="${esc(c.label)}，减少">−</button><input id="${uid}-${c.k}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" data-k="${c.k}"><button type="button" data-step="${c.k},1" aria-label="${esc(c.label)}，增加">＋</button></div>${c.marks ? `<div class="marks">${c.marks.map(([v, n]) => `<button type="button" data-set="${c.k},${v}">${esc(n)}</button>`).join("")}</div>` : ""}</div>`).join("")}
        <button type="button" class="reset">还原</button></div><div><dl class="facts-now"></dl><p class="tell" role="status"></p></div></div>`;
    const $ = s => box.querySelector(s);
    function draw(next) {
      now = Lab.tidy(d, {...now, ...next});
      const r = Lab.view(id, now);
      $(".screen").innerHTML = r.svg;
      $(".facts-now").innerHTML = r.facts.map(([k, v]) => `<div><dt>${mixed(k)}</dt><dd>${tex(v)}</dd></div>`).join("");
      $(".tell").textContent = r.say;
      for (const c of d.controls) { const x = $(`[data-k=${c.k}]`); x.value = now[c.k]; x.setAttribute("aria-valuetext", c.show(now[c.k])); $(`#${uid}-${c.k}`).closest(".dial").querySelector("output").textContent = c.show(now[c.k]); }
    }
    box.addEventListener("input", e => { if (e.target.dataset.k) draw({[e.target.dataset.k]:+e.target.value}); });
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.matches(".reset")) return draw(Lab.start(d));
      const [k, v] = (b.dataset.step || b.dataset.set).split(",");
      draw({[k]:b.dataset.set ? +v : now[k] + v * d.controls.find(c => c.k === k).step});
    });
    draw({});
  }
  // 独立公式只比版面宽一点时缩小放下；还放不下的，留在自己的框内横向滚动。
  function fit() {
    for (const el of main.querySelectorAll(".eq")) {
      el.style.fontSize = "";
      const k = el.clientWidth / el.scrollWidth;
      if (k < 1 && k > .78) el.style.fontSize = Math.floor(k * 98) + "%";
    }
  }
  addEventListener("resize", fit);
  main.addEventListener("toggle", fit, true);
  // 公式、图和演示都在页面写入后再填。
  function fill(root, level) {
    for (const el of root.querySelectorAll(".m,.eq")) { const s = el.textContent; katex.render(s, el, {displayMode:el.matches(".eq"), throwOnError:false, strict:"ignore"}); }
    // 公式后面的标点并进公式末段，免得窄屏时标点落到行首。
    for (const el of root.querySelectorAll(".m")) {
      const after = el.nextSibling, end = [...el.querySelectorAll(".base")].pop(), hit = after?.nodeType === 3 && /^[，。、；：？！）”]+/.exec(after.data);
      if (!hit || !end) continue;
      const s = document.createElement("span"); s.className = "stop"; s.textContent = hit[0]; end.append(s); after.data = after.data.slice(hit[0].length);
    }
    fit();
    for (const el of root.querySelectorAll("[data-fig]")) el.firstElementChild.innerHTML = Lab.F[el.dataset.fig]();
    for (const el of root.querySelectorAll("[data-lab]")) lab(el, el.dataset.lab, level || "h2");
  }

  function quiz(key) {
    const t = tasks.get(key), {picks, sent, first} = record(key), wrong = [], missing = [], name = key.replace(".", "-");
    const choices = t.options.map(([text, good, reason], i) => {
      const on = picks.includes(i), status = !sent ? "" : on ? good ? "right" : "wrong" : good ? "missed" : "";
      if (status === "wrong") wrong.push(i);
      if (status === "missed") missing.push(i);
      const word = {right:"选对", wrong:"误选", missed:t.many ? "漏选" : "正确项"}[status];
      return `<label class="answer ${status}"><input type="${t.many ? "checkbox" : "radio"}" name="${name}" value="${i}" ${on ? "checked" : ""} ${sent ? "disabled" : ""}>
        <span><b>${"ABCDE"[i]}.</b> ${word ? `<strong>${word}</strong> ` : ""}${text}${sent ? `<small>${reason}</small>` : ""}</span></label>`;
    }).join("");
    const result = [wrong.length ? "误选 " + letters(wrong) : "", missing.length ? (t.many ? "漏选 " : "正确项 ") + letters(missing) : ""].filter(Boolean).join("，");
    const before = first.length && (!sent || letters(first) !== letters(picks)) ? "　初选 " + letters(first) : "";
    return `<h2 id="${name}-t">第 ${t.n} 题<small>${t.many ? "多选" : "单选"}${before}</small></h2><p id="${name}-p" class="prompt">${t.prompt}</p>
      <div class="options" role="group" aria-labelledby="${name}-t ${name}-p">${choices}</div><div class="verdict" role="status">${sent ? result || "选对了" : ""}</div>
      <div class="quiz-actions">${sent ? '<button type="button" data-retry>重新选择</button>' : '<button type="button" data-submit>提交判断</button>'}</div>`;
  }

  function lesson(code, sub) {
    const l = lessons.get(code), c = chapters.get(l.chapter), prev = C.lessons[l.i - 1], next = C.lessons[l.i + 1];
    if (state.last !== code) { state.last = code; save(); }
    return {tone:c.tone, title:l.title, focus:/^q\d$/.test(sub || "") ? sub : sub === "lab" ? "lab" : "", html:`${crumb(`<a href="#chapter/${c.code}">${c.title}</a>`)}
      <div class="study"><article class="read"><p class="no">${l.code}</p><h1>${l.title}</h1>
      ${l.req.length ? `<p class="papers"><b>先修</b>${l.req.map(r => r.href ? `<a href="${r.href}">${r.code} ${r.title}</a>` : `<span>${r.code} ${r.title}</span>`).join("")}</p>` : ""}
      <p class="scene">${l.scene}</p><p class="lookfor"><b>这一课要回答</b>${l.look}</p>
      ${l.html}
      <section class="practice"><h2>练习</h2><p class="lead">先自己写，再打开解答对照。这部分不计分。</p>${l.ex}</section>
      ${keysOf(l).map(k => `<section class="quiz" id="q${k.split(".")[1]}" data-key="${k}" aria-labelledby="${k.replace(".", "-")}-t" tabindex="-1">${quiz(k)}</section>`).join("")}
      <p class="onward"><b>下一课</b>${l.next}${next ? `<br><a href="#lesson/${next.code}">${next.code} ${next.title}</a>` : ""}</p>
      ${l.links.length ? `<section class="src"><h3>联读</h3><ul class="kin">${l.links.map(r => `<li><a href="${r.href}">${r.code} ${r.title}</a><small>${r.why}</small></li>`).join("")}</ul></section>` : ""}
      <section class="src"><h3>资料</h3><ul>${l.sources.map(([t, by, url]) => `<li><a class="ext" href="${url}" target="_blank" rel="noopener">${t}</a><small>${by}</small></li>`).join("")}</ul></section>
      <details class="journal"><summary>个人笔记 · 可选${state.notes[code] ? "（已记录）" : ""}</summary><label for="note">本课笔记</label><span id="note-status" role="status"></span>
        <textarea id="note" data-note="${code}" placeholder="只保存在当前浏览器，不计分">${esc(state.notes[code] || "")}</textarea></details>
      <p class="finish"><button class="mark" type="button" aria-pressed="${!!state.done[code]}" data-done="${code}">${state.done[code] ? "已学完" : "标记学完"}</button></p>
      <div class="pager">${prev ? `<a href="#lesson/${prev.code}">← ${prev.title}</a>` : '<a href="#home">← 目录</a>'}${next ? `<a href="#lesson/${next.code}">${next.title} →</a>` : '<a href="#home">回到目录 →</a>'}</div></article>
      <aside class="rail"><h2>${c.title}</h2><ol>${c.lessons.map(x => lessons.get(x)).map(x => `<li><a href="#lesson/${x.code}"${x === l ? ' aria-current="page"' : ""}>${x.code} ${x.title}</a></li>`).join("")}</ol></aside></div>`};
  }
  const bench = () => ({tone:"Pine", title:"演示", html:`${crumb("演示")}<div class="page"><h1>演示</h1><p class="deck">图和数值都由同一段计算给出。</p></div><ul class="cards">${[...homeOf.keys()].map(id => `<li><a href="#demo/${id}"><span aria-hidden="true">${Lab.view(id).svg}</span>${Lab.D[id].name}</a></li>`).join("")}</ul>`});
  const demo = id => { const l = homeOf.get(id); return {tone:chapters.get(l.chapter).tone, title:Lab.D[id].name, level:"h1", html:`${crumb('<a href="#bench">演示</a>')}<div class="solo"><section class="lab" data-lab="${id}"></section><p class="onward"><b>讲解</b><a href="#lesson/${l.code}">${l.code} ${l.title}</a></p></div>`}; };
  const symbols = () => ({tone:"Pine", title:"符号", html:`${crumb("符号")}<div class="page"><h1>符号</h1><p class="deck">全册统一使用下面的写法。与数谱其他分册不同的，在最后一栏说明。</p>${C.symbols}</div>`});

  function jump(id) {
    const node = id === "lab" ? main.querySelector(".lab") : document.getElementById(id);
    if (!node) return;
    node.focus({preventScroll:true}); node.scrollIntoView({block:"start"});
  }
  function grade(card, retry) {
    const key = card.dataset.key, r = record(key);
    if (!retry && !r.picks.length) { card.querySelector(".verdict").textContent = "请先选择答案。"; card.querySelector("input").focus(); return; }
    state.quiz[key] = retry ? {...r, picks:[], sent:false} : {...r, sent:true, first:r.first.length ? r.first : r.picks, last:r.picks};
    save(); card.innerHTML = quiz(key); fill(card); jump(card.id);
  }
  function resolve(hash) {
    const [kind, id, sub] = hash.replace(/^#/, "").split("/");
    if (kind === "lesson" && lessons.has(id)) return lesson(id, sub);
    if (kind === "chapter" && chapters.has(id)) return home(id);
    if (kind === "bench") return bench();
    if (kind === "demo" && homeOf.has(id)) return demo(id);
    if (kind === "symbols") return symbols();
    return home();
  }
  let ready = false, typing = null;
  const flush = () => { if (typing) { clearTimeout(typing); typing = null; save(); } };
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    flush();
    const page = resolve(location.hash);
    main.innerHTML = `<p id="storage-note" role="status" ${memoryOnly ? "" : "hidden"}>浏览器未能保存记录，刷新或离开页面后可能丢失。</p>` + page.html;
    fill(main, page.level);
    document.body.dataset.tone = page.tone;
    document.title = (page.title ? page.title + " · " : "") + C.title + " · " + C.spectrum;
    const kind = location.hash.slice(1).split("/")[0] || "home", now = kind === "demo" ? "bench" : kind;
    for (const a of document.querySelectorAll("header nav a")) a.getAttribute("href") === "#" + now ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    if (page.focus) jump(page.focus); else if (ready) { scrollTo(0, 0); main.focus({preventScroll:true}); }
    ready = true;
  }
  main.addEventListener("input", e => {
    const k = e.target.dataset?.note;
    if (!k) return;
    if (e.target.value.trim()) state.notes[k] = e.target.value; else delete state.notes[k];
    clearTimeout(typing);
    typing = setTimeout(() => { typing = null; save("笔记已保存"); main.querySelector(".journal summary").textContent = "个人笔记 · 可选" + (state.notes[k] ? "（已记录）" : ""); }, 700);
  });
  main.addEventListener("change", e => {
    const card = e.target.closest(".quiz");
    if (!card) return;
    state.quiz[card.dataset.key] = {...record(card.dataset.key), picks:[...card.querySelectorAll("input:checked")].map(x => +x.value)};
    card.querySelector(".verdict").textContent = ""; save();
  });
  main.addEventListener("click", e => {
    const answer = e.target.closest("[data-submit],[data-retry]"), mark = e.target.closest("[data-done]");
    if (answer) grade(answer.closest(".quiz"), answer.hasAttribute("data-retry"));
    else if (mark) {
      const code = mark.dataset.done;
      if (state.done[code]) delete state.done[code]; else state.done[code] = 1;
      mark.setAttribute("aria-pressed", !!state.done[code]); mark.textContent = state.done[code] ? "已学完" : "标记学完"; save();
    }
  });
  addEventListener("hashchange", render);
  addEventListener("pagehide", flush);
  render();
})();
