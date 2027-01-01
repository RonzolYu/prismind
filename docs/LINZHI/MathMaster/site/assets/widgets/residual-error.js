// B02：拖动近似解，比较残差与误差
MM.widget("residual-error", (host) => {
  const X = [1, 1], ANGLES = [90, 30, 10, 3];
  const rows = (t) => [45 - t / 2, 45 + t / 2].flatMap((d) => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]);
  let angle = 10, y = [0, 2];

  host.innerHTML = `
    <div class="presets" role="group" aria-label="两条直线的夹角"></div>
    <div class="presets points" role="group" aria-label="近似解"></div>
    <dl class="facts" aria-live="polite">
      <dt>条件数 κ(A)</dt><dd></dd>
      <dt>相对残差</dt><dd></dd>
      <dt>相对误差</dt><dd></dd>
      <dt>只凭残差能断定</dt><dd></dd>
    </dl>
    <div class="planes"></div>`;
  const [ddK, ddR, ddE, ddRange] = host.querySelectorAll("dd");
  const buttons = ANGLES.map((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = `夹角 ${t}°`;
    b.addEventListener("click", () => { angle = t; draw(); });
    host.querySelector(".presets").append(b);
    return b;
  });

  const candidates = [[0, 2], [1.25, 1.25]];
  const pointButtons = candidates.map((point) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "(" + point.join(", ") + ")";
    b.addEventListener("click", () => { y = [...point]; draw(); });
    host.querySelector(".points").append(b);
    return b;
  });
  const planes = host.querySelector(".planes");
  const L = MM.plane(planes, "近似解，可以拖动", "真解 x、近似解与残差相同的点组成的椭圆");
  const R = MM.plane(planes, "对应的残差 r", "残差向量 r");
  L.setGrid([1, 0, 0, 1]); R.setGrid([1, 0, 0, 1]);
  const area = (p) => MM.svg("path", { fill: "var(--c3)", "fill-opacity": 0.13, stroke: "var(--c3)", "stroke-width": 1.5 }, p.root);
  const same = area(L), ring = area(R);
  const lines = [["var(--c1)", "方程 1", 1], ["var(--c2)", "方程 2", -1]].map(([color, name, side]) => MM.line(L, color, name, side));
  const gap = MM.svg("path", { fill: "none", stroke: "var(--ink)", "stroke-width": 1.75, "stroke-dasharray": "3 4" }, L.root);
  MM.svg("circle", { cx: X[0] * MM.UNIT, cy: -X[1] * MM.UNIT, r: 5.5, fill: "var(--ink)", stroke: "var(--surface)", "stroke-width": 2 }, L.root);
  MM.tag(L.root, "x")([0.45, 0.45]);
  const hold = MM.handle(L, "近似解", "var(--c3)", (v) => { y = v; draw(); });
  const tagY = MM.tag(L.root, "x̂"), drawR = MM.arrow(R.root, "var(--c3)"), tagR = MM.tag(R.root, "r");
  const percent = (v) => `${MM.number(v * 100, v < 0.1 ? 2 : 1)}%`;

  function draw() {
    const A = rows(angle), b = MM.apply(A, X), e = [X[0] - y[0], X[1] - y[1]], r = MM.apply(A, e);
    const size = Math.hypot(...r), [big, least] = MM.singularValues(A), kappa = big / least;
    const res = size / Math.hypot(...b), err = Math.hypot(...e) / Math.hypot(...X);
    lines.forEach((l, i) => l.put(A.slice(2 * i, 2 * i + 2), b[i], X));
    same.setAttribute("d", MM.circlePath(MM.inverse(A), size, X));
    gap.setAttribute("d", MM.path([X, y]));
    ring.setAttribute("d", MM.circlePath([1, 0, 0, 1], size));
    hold(y); tagY(y); drawR(r); tagR(r);
    buttons.forEach((el, i) => el.setAttribute("aria-pressed", ANGLES[i] === angle));
    pointButtons.forEach((el, i) => el.setAttribute("aria-pressed", candidates[i].every((v, j) => Math.abs(v - y[j]) < 1e-8)));
    ddK.textContent = MM.number(kappa, 1);
    ddR.textContent = percent(res) + (Math.max(Math.abs(r[0]), Math.abs(r[1])) > 3.6 ? "，端点在画面外" : "");
    ddE.textContent = percent(err);
    ddRange.textContent = size < 1e-9 ? "残差为零，这就是真解"
      : angle === 90 ? `相对误差等于 ${percent(res)}` : `相对误差在 ${percent(res / kappa)} 到 ${percent(res * kappa)} 之间`;
  }
  draw();
});
