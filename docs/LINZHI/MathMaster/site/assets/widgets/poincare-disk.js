// C11：用圆盘自同构把第一个点移到原点，再沿半径等距取样，最后映回。
// 这同时覆盖直径、近直径、重合点，不必对几乎共线的点求外接圆心。
MM.widget("poincare-disk", (host) => {
  const presets = [
    ["弯曲的测地线", [-0.65, 0.57], [0.62, 0.56]],
    ["沿直径", [0, 0], [0.5, 0]],
    ["中心附近", [0, 0], [0.05, 0]],
    ["紧贴边界", [0.94, 0], [0.99, 0]],
    ["两点重合", [0, 0], [0, 0]]
  ];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="双曲圆盘示例">${presets.map(([s]) => `<button type="button">${s}</button>`).join("")}</div>
    <div class="cg-panels">
      <div></div>
      <div>
        <div class="cg-key"><span><i class="cg-blue"></i>点 P</span><span><i class="cg-red"></i>点 Q</span>
          <span><i class="cg-green"></i>测地线</span><span><i class="cg-dash"></i>欧氏弦</span></div>
        <dl class="cg-numbers">
          <div><dt>欧氏距离</dt><dd></dd></div><div><dt>双曲距离</dt><dd></dd></div>
          <div><dt>P 处长度倍率</dt><dd></dd></div><div><dt>Q 处长度倍率</dt><dd></dd></div>
        </dl>
        <div class="cg-help">拖动圆点，或按 Tab 选中后用方向键移动。按住 Shift 可微调。若两点重合，可用下方按钮分别选中。</div>
        <div class="cg-tools"><button type="button" class="outline">选中 P</button><button type="button" class="outline">选中 Q</button></div>
      </div>
    </div>
    <div class="cg-explain" aria-live="polite"></div>`;
  const root = MM.svg("svg", { viewBox: "0 0 370 370", role: "group", class: "cg-stage",
    "aria-label": "Poincaré 圆盘，绿线上的三个小点把测地线按双曲长度四等分" }, host.querySelector(".cg-panels > div"));
  const O = 185, R = 166, limit = 0.995;
  const screen = ([x, y]) => [O + R * x, O - R * y];
  const mag = p => Math.hypot(...p);
  const mul = ([x, y], [a, b]) => [x*a - y*b, x*b + y*a];
  const conj = ([x, y]) => [x, -y];
  const map = (a, z) => {
    const numerator = [z[0] - a[0], z[1] - a[1]];
    const [u, v] = mul(conj(a), z);
    const denominator = [1 - u, -v];
    return mul(numerator, conj(denominator)).map(w => w / (mag(denominator) ** 2));
  };
  const ring = (r, attrs) => MM.svg("circle", { cx: O, cy: O, r: R * r, fill: "none", ...attrs }, root);
  ring(1, { fill: "var(--bg)", stroke: "var(--ink)", "stroke-width": 2 });
  for (const d of [1, 2, 3, 4]) ring(Math.tanh(d / 2), { stroke: "var(--axis)", "stroke-dasharray": "3 4", opacity: 0.7 });
  MM.svg("path", { d: `M19 185H351 M185 19V351`, stroke: "var(--line)" }, root);
  ring(0.012, { fill: "var(--axis)" });
  MM.svg("text", { x: 171, y: 202 }, root).textContent = "O";
  const chord = MM.svg("polyline", { fill: "none", stroke: "var(--axis)", "stroke-width": 2, "stroke-dasharray": "5 4" }, root);
  const curve = MM.svg("polyline", { fill: "none", stroke: "var(--g)", "stroke-width": 3.5, "stroke-linejoin": "round" }, root);
  const beads = [1, 2, 3].map(() => MM.svg("circle", { r: 3.5, fill: "var(--surface)", stroke: "var(--g)", "stroke-width": 1.7 }, root));
  const buttons = host.querySelectorAll(".presets button"), values = host.querySelectorAll("dd");
  let points;
  function move(i, v) {
    const scale = Math.max(1, mag(v) / limit);
    points[i] = v.map(x => x / scale);
    draw();
  }
  const handles = ["P", "Q"].map((name, i) => {
    const g = MM.svg("g", { class: "cg-pick", role: "button", tabindex: 0 }, root);
    MM.svg("circle", { r: 17, fill: "transparent" }, g);
    MM.svg("circle", { r: i ? 7 : 8, fill: i ? "var(--c2)" : "var(--c1)", stroke: "var(--surface)", "stroke-width": 2 }, g);
    const text = MM.svg("text", { class: "cg-bold", "text-anchor": "middle", "pointer-events": "none" }, root);
    text.textContent = name;
    g.addEventListener("pointerdown", e => { g.setPointerCapture(e.pointerId); g.focus({ preventScroll: true }); });
    g.addEventListener("pointermove", e => {
      if (!g.hasPointerCapture(e.pointerId)) return;
      const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(root.getScreenCTM().inverse());
      move(i, [(pt.x - O) / R, (O - pt.y) / R]);
    });
    g.addEventListener("keydown", e => {
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1] }[e.key];
      if (!dir) return;
      e.preventDefault();
      move(i, points[i].map((v, k) => v + dir[k] * (e.shiftKey ? 0.001 : 0.01)));
    });
    host.querySelectorAll(".cg-tools button")[i].addEventListener("click", () => g.focus());
    return { g, text, name };
  });
  function draw() {
    const [p, q] = points;
    const euclidean = mag([p[0] - q[0], p[1] - q[1]]);
    const factors = points.map(v => 2 / (1 - mag(v) ** 2));
    const d = 2 * Math.asinh(euclidean * Math.sqrt(factors[0] * factors[1]) / 2);
    const w = map(p, q), length = mag(w);
    const arc = Array.from({ length: 121 }, (_, j) => {
      const r = length ? Math.tanh(d * j / 240) / length : 0;
      return screen(map([-p[0], -p[1]], [r*w[0], r*w[1]]));
    });
    chord.setAttribute("points", points.map(screen).join(" "));
    curve.setAttribute("points", arc.join(" "));
    beads.forEach((bead, j) => {
      const [x, y] = arc[(j + 1) * 30];
      bead.setAttribute("cx", x); bead.setAttribute("cy", y);
      bead.style.display = euclidean < 0.16 ? "none" : "";
    });
    handles.forEach(({ g, text, name }, i) => {
      const [x, y] = screen(points[i]);
      g.setAttribute("transform", `translate(${x} ${y})`);
      g.setAttribute("aria-label", `点 ${name}，坐标 ${MM.vector(points[i])}，方向键移动`);
      text.setAttribute("x", Math.min(360, Math.max(10, x + (i ? 11 : -11))));
      text.setAttribute("y", Math.min(362, Math.max(13, y + (i ? 22 : -12))));
    });
    [euclidean, d, ...factors].forEach((v, i) => values[i].textContent = v.toFixed(i < 2 ? 4 : 2));
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", points.every((pt, j) => pt.every((v, k) => v === presets[i][j+1][k]))));
    const note = euclidean < 1e-12 ? "两点重合，最短路径退化为一个点。" :
      Math.abs(p[0] * q[1] - p[1] * q[0]) < 1e-10 ? "两点在同一直径上，最短路径与欧氏线段重合。" :
      "绿色圆弧延长后会与边界正交。";
    host.querySelector(".cg-explain").textContent = `P = ${MM.vector(p)}，Q = ${MM.vector(q)}。${note}${euclidean < 0.16 ? "" : "三个空心点把路径按双曲长度四等分。"}虚线圆从内到外对应距中心 1、2、3、4。`;
  }
  function pick(i) { points = [presets[i][1], presets[i][2]]; draw(); }
  buttons.forEach((b, i) => b.addEventListener("click", () => pick(i)));
  pick(0);
});
