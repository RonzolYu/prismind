// B14：A = 0.8 I + s E₁₂。按最小奇异值的精确公式画开圆盘，不采样近似边界。
MM.widget("pseudospectrum", (host) => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="选择上三角元素">
      <button type="button">正规 · s = 0</button><button type="button">s = 2</button>
      <button type="button">s = 4</button><button type="button">s = 8</button>
    </div>
    <div class="b-controls"><label>上三角元素 s <input type="range" min="0" max="8" step="0.1" value="4"><output></output></label></div>
    <div class="iter-plots">
      <figure><figcaption>复平面局部 · ε = 0.02</figcaption></figure>
      <figure><figcaption>第 k 次幂 · 实线 ‖Aᵏ‖₂，虚线 0.8ᵏ</figcaption></figure>
    </div>
    <dl class="iter-metrics"><div><dt>伪谱半径（以 0.8 为圆心）</dt><dd></dd></div>
      <div><dt>实轴右端点</dt><dd></dd></div><div><dt>前 30 步峰值（含第 0 步）</dt><dd></dd></div></dl>
    <div class="b-readout" aria-live="polite"></div>`;
  const [left, right] = [...host.querySelectorAll("figure")].map((figure, i) =>
    MM.svg("svg", { class: "iter-chart", viewBox: "0 0 310 246", role: "img",
      "aria-label": i ? "矩阵幂范数和谱半径幂的对照" : "以 0.8 为圆心的伪谱与单位圆边界" }, figure));
  const slider = host.querySelector("input"), buttons = host.querySelectorAll("button");
  const [rad, edge, peak] = host.querySelectorAll("dd");
  const label = (p, x, y, s, anchor = "middle") => {
    MM.svg("text", { x, y, "text-anchor": anchor }, p).textContent = s;
  };
  const line = (p, x1, y1, x2, y2, axis = false) =>
    MM.svg("line", { x1, y1, x2, y2, stroke: axis ? "var(--axis)" : "var(--line)" }, p);
  const cx = 146, cy = 117, scale = 224, epsilon = 0.02;
  const X = (x) => cx + scale * (x - 0.8), Y = (y) => cy - scale * y;
  for (const x of [0.4, 0.6, 0.8, 1, 1.2, 1.4]) {
    line(left, X(x), 14, X(x), 220);
    label(left, X(x), 237, x);
  }
  for (const y of [-0.4, -0.2, 0, 0.2, 0.4]) {
    line(left, 36, Y(y), 290, Y(y), !y);
    label(left, 31, Y(y) + 4, y, "end");
  }
  const disk = MM.svg("circle", { cx, cy, fill: "var(--c3)", "fill-opacity": 0.24, stroke: "var(--g)", "stroke-width": 1.8, "stroke-dasharray": "4 3" }, left);
  const arc = Array.from({ length: 81 }, (_, j) => {
    const y = (j - 40) * 0.0115;
    return [X(Math.sqrt(1 - y * y)), Y(y)];
  });
  MM.svg("polyline", { points: arc.join(" "), fill: "none", stroke: "var(--orange)", "stroke-width": 2 }, left);
  label(left, 188, 13, "单位圆", "start");
  MM.svg("circle", { cx, cy, r: 3.4, fill: "var(--ink)" }, left);
  label(left, cx - 6, cy - 10, "λ = 0.8", "end");
  label(left, 10, 12, "虚部", "start");
  label(left, 303, 109, "实部", "end");

  function draw() {
    const s = Number(slider.value), radius = Math.sqrt(epsilon * (s + epsilon));
    disk.setAttribute("r", radius * scale);
    host.querySelector("output").textContent = s.toFixed(1);
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", s === [0, 2, 4, 8][i]));
    const data = Array.from({ length: 31 }, (_, k) => {
      const d = 0.8 ** k, t = k * s * d / 0.8;
      return (Math.hypot(t, 2 * d) + t) / 2;
    });
    const max = Math.max(...data), k = data.indexOf(max);
    right.replaceChildren();
    const top = Math.max(2, Math.ceil(max / 2) * 2);
    const px = (j) => 35 + 8.6 * j, py = (v) => 213 - 181 * v / top;
    for (const j of [0, 5, 10, 15, 20, 25, 30]) {
      line(right, px(j), 28, px(j), 213);
      label(right, px(j), 232, j);
    }
    label(right, 306, 232, "k");
    for (let j = 0; j <= 4; j++) {
      const v = j * top / 4;
      line(right, 35, py(v), 293, py(v), !j);
      label(right, 28, py(v) + 4, v, "end");
    }
    const points = (d) => d.map((v, j) => [px(j), py(v)]).join(" ");
    MM.svg("polyline", { points: points(data), stroke: "var(--g)", fill: "none", "stroke-width": 3 }, right);
    MM.svg("polyline", { points: points(data.map((_, j) => 0.8 ** j)), stroke: "var(--c2)", fill: "none", "stroke-width": 2, "stroke-dasharray": "5 4" }, right);
    MM.svg("circle", { cx: px(k), cy: py(max), r: 4.3, fill: "var(--g)" }, right);
    label(right, px(k) + 7, py(max) - 8, `第 ${k} 步 · ${max.toFixed(2)}`, "start");
    rad.textContent = radius.toFixed(4);
    edge.textContent = (0.8 + radius).toFixed(4);
    peak.textContent = `${max.toFixed(3)} 倍`;
    host.querySelector(".b-readout").textContent = !s ? "两条曲线重合。矩阵是 0.8 倍的单位阵，误差每步缩小两成。"
      : (radius > 0.2 ? "伪谱越过了单位圆，允许的小扰动能让某个特征值跑到圆外。" : "这个扰动范围内的伪谱还在单位圆内。")
        + `原矩阵的谱半径始终是 0.8。到第 30 步，幂的范数为 ${data[30].toFixed(4)}。`;
  }
  buttons.forEach((b, i) => b.addEventListener("click", () => { slider.value = [0, 2, 4, 8][i]; draw(); }));
  slider.addEventListener("input", draw);
  draw();
});
