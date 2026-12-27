// B15：按分量实际进行 20 轮 SOR，图中每个点都用当前解重算原方程残差。
MM.widget("sor", (host) => {
  const values = [0.5, 1, 1.25, 1.6, 2, 2.2];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="松弛因子预设">${values.map(v => `<button type="button">ω = ${v}</button>`).join("")}</div>
    <div class="b-controls"><label>松弛因子 ω <input type="range" min="0.1" max="2.2" step="0.01" value="1"><output></output></label></div>
    <div class="iter-plots">
      <figure><figcaption>各个 ω 的谱半径 ρ(G)</figcaption></figure>
      <figure><figcaption>相对残差 · 纵轴以 10 为底</figcaption></figure>
    </div>
    <dl class="iter-metrics"><div><dt>谱半径</dt><dd></dd></div><div><dt>第 1 轮相对残差</dt><dd></dd></div><div><dt>第 20 轮相对残差</dt><dd></dd></div></dl>
    <div class="b-readout" aria-live="polite"></div>`;
  const rho = (w) => {
    const q = 1 - w, t = 2 * q + (0.8 * w) ** 2;
    return Math.max(Math.abs(q), (Math.abs(t) + Math.sqrt(Math.max(0, t * t - 4 * q * q))) / 2);
  };
  const [left, right] = [...host.querySelectorAll("figure")].map((fig, i) =>
    MM.svg("svg", { class: "iter-chart", viewBox: "0 0 314 222", role: "img",
      "aria-label": i ? "当前松弛因子的相对残差随步数变化" : "迭代矩阵的谱半径随松弛因子变化，横线标出 1" }, fig));
  const slider = host.querySelector("input"), buttons = host.querySelectorAll("button");
  const [ddRho, first, last] = host.querySelectorAll("dd");
  function chart(p, xticks, yticks, xlabel, fmt) {
    const x = (v) => 41 + 246 * (v - xticks[0]) / (xticks.at(-1) - xticks[0]);
    const y = (v) => 186 - 162 * (v - yticks[0]) / (yticks.at(-1) - yticks[0]);
    const tag = (a, b, s, anchor = "middle") => {
      MM.svg("text", { x: a, y: b, "text-anchor": anchor }, p).textContent = s;
    };
    xticks.forEach((v) => {
      MM.svg("line", { x1: x(v), x2: x(v), y1: 24, y2: 186, stroke: "var(--line)" }, p);
      tag(x(v), 207, v);
    });
    tag(305, 207, xlabel);
    yticks.forEach((v) => {
      const limit = p === left ? v === 1 : v === 0;
      MM.svg("line", { x1: 41, x2: 287, y1: y(v), y2: y(v), stroke: limit ? "var(--orange)" : "var(--line)", "stroke-dasharray": limit ? "5 3" : "none" }, p);
      tag(35, y(v) + 4, fmt(v), "end");
    });
    return { x, y };
  }
  const L = chart(left, [0, 0.5, 1, 1.5, 2.2], [0, 0.25, 0.5, 0.75, 1, 1.25], "ω", String);
  const R = chart(right, [0, 5, 10, 15, 20], [-12, -9, -6, -3, 0, 3], "k", v => v ? "1e" + v : "1");
  const curve = (p) => MM.svg("polyline", { stroke: "var(--g)", "stroke-width": 2.6, fill: "none", "stroke-linejoin": "round" }, p);
  curve(left).setAttribute("points", Array.from({ length: 441 }, (_, i) => [L.x(i / 200), L.y(rho(i / 200))]).join(" "));
  const marker = MM.svg("circle", { r: 5.3, fill: "var(--c2)", stroke: "var(--surface)", "stroke-width": 1.5 }, left);
  const series = curve(right);
  const dots = Array.from({ length: 21 }, (_, i) => MM.svg("circle", { cx: R.x(i), r: 2.6, fill: "var(--g)" }, right));
  function draw() {
    const w = Number(slider.value), radius = rho(w);
    host.querySelector("output").textContent = w.toFixed(2);
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", values[i] === w));
    marker.setAttribute("cx", L.x(w)); marker.setAttribute("cy", L.y(radius));
    const errors = [1];
    let x = 0, y = 0;
    for (let j = 1; j <= 20; j++) {
      x = (1 - w) * x + w * (0.2 + 0.8 * y);
      y = (1 - w) * y + w * (0.2 + 0.8 * x);
      errors.push(Math.hypot(0.2 - x + 0.8 * y, 0.2 + 0.8 * x - y) / Math.sqrt(0.08));
    }
    series.setAttribute("points", errors.map((v, i) => {
      const cy = R.y(Math.max(-12, Math.log10(v)));
      dots[i].setAttribute("cy", cy);
      return [R.x(i), cy];
    }).join(" "));
    ddRho.textContent = radius.toFixed(4);
    first.textContent = errors[1].toFixed(4);
    last.textContent = errors[20].toExponential(3);
    host.querySelector(".b-readout").textContent = w >= 2 ?
      (w === 2 ? "谱半径等于 1，当前残差反复振荡。" : "谱半径大于 1，这组初值的残差整体在放大。") :
      (w === 1.25 ? "本例在 ω = 1.25 时谱半径最小。首轮残差却比初始值大。" :
       "谱半径小于 1，任意初值都收敛。改变 ω，比较首轮与第 20 轮的结果。")
      + " 图中 1e−3 表示千分之一。";
  }
  buttons.forEach((b, i) => b.addEventListener("click", () => { slider.value = values[i]; draw(); }));
  slider.addEventListener("input", draw);
  draw();
});
