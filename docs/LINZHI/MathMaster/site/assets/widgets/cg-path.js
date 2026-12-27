// B16：对 diag(1,κ) 和齐次右端分别做 CG 和精确线搜索最速下降，起点 (2,2/κ)。
MM.widget("cg-path", (host) => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="矩阵条件数"><button type="button">κ = 2</button><button type="button">κ = 4</button>
      <button type="button">κ = 9</button><button type="button">κ = 16</button></div>
    <div class="b-controls">
      <label>条件数 κ <input type="range" min="2" max="16" step="1" value="4"><output></output></label>
      <label>迭代步数 k <input type="range" min="0" max="20" step="1" value="5"><output></output></label>
    </div>
    <figure class="iter-figure"><figcaption>绿实线为 CG，橙虚线为最速下降。圆点表示每步落点。</figcaption></figure>
    <dl class="iter-metrics"><div><dt>CG 相对能量范数误差</dt><dd></dd></div>
      <div><dt>最速下降相对能量范数误差</dt><dd></dd></div></dl>
    <div class="b-readout" aria-live="polite"></div>`;
  const root = MM.svg("svg", { viewBox: "0 0 406 310", role: "img", class: "iter-chart",
    "aria-label": "同一起点到原点，两种方法在椭圆等高线上的迭代路径" }, host.querySelector("figure"));
  const buttons = host.querySelectorAll("button"), [cond, steps] = host.querySelectorAll("input");
  const [outK, outN] = host.querySelectorAll("output"), [cgVal, sdVal] = host.querySelectorAll("dd");
  const X = x => 100 + 114 * x, Y = y => 155 - 114 * y;
  const tag = (x, y, s) => { MM.svg("text", { x, y, class: "iter-key" }, root).textContent = s; };
  function draw() {
    const K = Number(cond.value), n = Number(steps.value);
    outK.textContent = K; outN.textContent = n;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", K === [2, 4, 9, 16][i]));
    const energy = ([x, y]) => Math.hypot(x, Math.sqrt(K) * y);
    const dot = ([x, y], [u, v]) => x * u + y * v;
    const move = ([x, y], a, [u, v]) => [x + a * u, y + a * v];
    const A = ([x, y]) => [x, K * y];
    const start = [2, 2 / K];
    function solve(cg) {
      let x = start, r = A(x).map(v => -v), p = r;
      const points = [x];
      for (let i = 0; i < n && dot(r, r) > 1e-28; i++) {
        const Ap = A(p), alpha = dot(r, r) / dot(p, Ap);
        x = move(x, alpha, p);
        const next = move(r, -alpha, Ap);
        p = cg ? move(next, dot(next, next) / dot(r, r), p) : next;
        r = next;
        points.push(x);
      }
      return points;
    }
    const cg = solve(true), sd = solve(false);
    root.replaceChildren();
    // 等高线在可见坐标框内截断，两个坐标方向采用相同的比例尺。
    const panel = MM.svg("svg", { x: 9, y: 9, width: 388, height: 292, viewBox: "9 9 388 292", overflow: "hidden" }, root);
    for (const r of [energy(start), 1.8, 1.45, 1.1, 0.75, 0.4, 0.16]) {
      MM.svg("ellipse", { cx: X(0), cy: Y(0), rx: 114 * r, ry: 114 * r / Math.sqrt(K), stroke: "var(--axis)", fill: "none", opacity: 0.59 }, panel);
    }
    MM.svg("path", { d: "M10 155H396 M100 10V300", stroke: "var(--axis)" }, root);
    for (const j of [-1, 1]) tag(74, Y(j) + 4, MM.number(j));
    for (const j of [1, 2]) tag(X(j) - 4, Y(0) + 17, j);
    tag(384, 146, "x₁"); tag(107, 18, "x₂");
    function trace(points, color, dashed) {
      MM.svg("polyline", { points: points.map(([x, y]) => [X(x), Y(y)]).join(" "), fill: "none", stroke: color,
        "stroke-width": dashed ? 2.8 : 4.5, "stroke-linejoin": "round", "stroke-dasharray": dashed ? "6 5" : "none" }, root);
      points.slice(1).forEach(([x, y]) => MM.svg("circle", { cx: X(x), cy: Y(y), r: dashed ? 3.5 : 5, fill: color }, root));
    }
    trace(cg, "var(--g)", false);
    trace(sd, "var(--c2)", true);
    MM.svg("circle", { cx: X(2), cy: Y(start[1]), r: 5, fill: "var(--ink)" }, root);
    MM.svg("circle", { cx: X(0), cy: Y(0), r: 6, fill: "none", stroke: "var(--g)", "stroke-width": 2 }, root);
    tag(X(2) + 9, Y(start[1]) - 5, "起点");
    tag(59, 173, "真解");
    const ratio = pts => energy(pts.at(-1)) / energy(start);
    cgVal.textContent = ratio(cg) < 1e-13 ? "≈ 0" : ratio(cg).toFixed(4);
    sdVal.textContent = ratio(sd) < 0.0001 ? ratio(sd).toExponential(3) : ratio(sd).toFixed(4);
    host.querySelector(".b-readout").textContent = n === 0 ? `共同起点为 ${MM.vector(start)}。负梯度是 (−2, −2)。` :
      n === 1 ? `两种方法第一次都走到 ${MM.vector(sd[1])}，路径重合。` :
      `CG 第 2 步到达原点。最速下降的第 ${n} 步落在 ${MM.vector(sd.at(-1))} 附近，纵坐标每步变号。`;
  }
  buttons.forEach((b, i) => b.addEventListener("click", () => { cond.value = [2, 4, 9, 16][i]; draw(); }));
  cond.addEventListener("input", draw);
  steps.addEventListener("input", draw);
  draw();
});
