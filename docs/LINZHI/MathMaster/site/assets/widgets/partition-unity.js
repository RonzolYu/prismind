// C12：移动光滑截断，控制覆盖条件与归一化。对数域归一化避免支集边缘下溢造成假缺口。
MM.widget("partition-unity", (host) => {
  const presets = [
    ["均匀覆盖", [0.15, 0.5, 0.85, 0.32, 0.5]],
    ["三项重叠", [0.25, 0.5, 0.75, 0.4, 0.5]],
    ["留下缺口", [0.12, 0.5, 0.88, 0.15, 0.31]]
  ];
  const sliders = [["中心 1",0,1], ["中心 2",0,1], ["中心 3",0,1], ["支集半径",0.12,0.5], ["取样位置 x",0,1]];
  const colors = ["var(--c1)", "var(--c2)", "var(--g)"];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="开覆盖案例">${presets.map(([label]) => `<button type="button">${label}</button>`).join("")}</div>
    <div class="cg-key"><span><i class="cg-blue"></i>函数 1</span><span><i class="cg-red"></i>函数 2</span>
      <span><i class="cg-green"></i>函数 3</span><span><i class="cg-dash"></i>三项之和</span></div>
    <div class="cg-pair">
      <figure><figcaption>截断函数 η · 各峰最高为 1</figcaption></figure>
      <figure><figcaption>归一化权重 ρ · 只在分母为正处画出</figcaption></figure>
    </div>
    <div class="cg-sliders">${sliders.map(([label,min,max]) => `<label>${label}<input type="range" min="${min}" max="${max}" step="0.01"><output></output></label>`).join("")}</div>
    <dl class="cg-numbers"><div><dt>分母 Ση</dt><dd></dd></div><div><dt>ρ₁</dt><dd></dd></div><div><dt>ρ₂</dt><dd></dd></div>
      <div><dt>ρ₃</dt><dd></dd></div><div><dt>权重之和</dt><dd></dd></div></dl>
    <div class="cg-explain" aria-live="polite"></div>`;
  const inputs = host.querySelectorAll("input"), outputs = host.querySelectorAll("output");
  const buttons = host.querySelectorAll("button"), facts = host.querySelectorAll("dd"), msg = host.querySelector(".cg-explain");
  const plots = [...host.querySelectorAll("figure")].map((fig, i) =>
    MM.svg("svg", { class: "cg-stage", viewBox: "0 0 326 215", role: "img", "aria-label": i ? "三项权重与和为 1 的虚线" : "原始三个截断与分母曲线" }, fig));
  function sample(x, centers, radius) {
    const logValues = centers.map(c => {
      const t = (x - c) / radius;
      return Math.abs(t) < 1 - 1e-12 ? 1 - 1 / (1 - t * t) : -Infinity;
    });
    const sum = a => a.reduce((s, v) => s + v, 0);
    const base = Math.max(...logValues), a = logValues.map(Math.exp);
    if (!Number.isFinite(base)) return { raw: [...a, 0], norm: null };
    const scaled = logValues.map(v => Math.exp(v - base)), denominator = sum(scaled);
    const w = scaled.map(v => v / denominator);
    return { raw: [...a, sum(a)], norm: [...w, sum(w)] };
  }
  function plot(root, samples, x0, point, normalized) {
    root.replaceChildren();
    const X = x => 27 + 286 * x, Y = y => 181 - 154 * y / (normalized ? 1 : 3);
    const label = (x,y,s) => { MM.svg("text", { x, y, "text-anchor": "middle" }, root).textContent = s; };
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      MM.svg("line", { x1: X(t), x2: X(t), y1: 17, y2: 181, stroke: "var(--line)" }, root);
      label(X(t), 201, t);
    }
    for (const y of normalized ? [0, 0.5, 1] : [0, 1, 2, 3]) {
      MM.svg("line", { x1: 27, x2: 313, y1: Y(y), y2: Y(y), stroke: y ? "var(--line)" : "var(--axis)" }, root);
      label(12, Y(y) + 4, y);
    }
    const count = samples.length - 1;
    for (let j = 0; j <= count; j++) {
      if (samples[j].norm) continue;
      const start = j;
      while (j < count && !samples[j+1].norm) j++;
      MM.svg("rect", { x: X(start/count), y: 17, width: Math.max(1.5, 286*(j-start)/count), height: 164, fill: "var(--c2)", opacity: 0.18 }, root);
    }
    const data = samples.map(s => normalized ? s.norm : s.raw);
    for (let k = 0; k < 4; k++) {
      let d = "", pen = false;
      data.forEach((row, i) => {
        if (!row) { pen = false; return; }
        d += (pen ? "L" : "M") + X(i/count).toFixed(2) + " " + Y(row[k]).toFixed(2);
        pen = true;
      });
      MM.svg("path", { d, fill: "none", stroke: colors[k] || "var(--ink)", "stroke-width": k === 3 ? 1.7 : 2.4, "stroke-dasharray": k === 3 ? "5 4" : "none" }, root);
    }
    MM.svg("line", { x1: X(x0), x2: X(x0), y1: 10, y2: 181, stroke: "var(--ink)", "stroke-width": 1.2 }, root);
    const row = normalized ? point.norm : point.raw;
    if (row) row.slice(0,3).forEach((y,j) => MM.svg("circle", { cx: X(x0), cy: Y(y), r: 4.1, fill: colors[j], stroke: "var(--surface)", "stroke-width": 1.3 }, root));
  }
  function draw() {
    const a = [...inputs].map((e, i) => { outputs[i].textContent = Number(e.value).toFixed(2); return Number(e.value); });
    const centers = a.slice(0,3), radius = a[3], x = a[4];
    buttons.forEach((b,i) => b.setAttribute("aria-pressed", a.every((v,j) => v === presets[i][1][j])));
    // 中心和半径均以 0.01 为步长。最小正覆盖余量由端点与相邻中心间距决定。
    const sorted = centers.map(c => Math.round(c * 100)).sort((p, q) => p - q);
    const r = Math.round(radius * 100);
    const covers = sorted[0] < r && 100 - sorted[2] < r && sorted[1] - sorted[0] < 2*r && sorted[2] - sorted[1] < 2*r;
    const values = Array.from({ length: 601 }, (_,j) => sample(j/600, centers, radius));
    const point = sample(x, centers, radius);
    plots.forEach((p, i) => plot(p, values, x, point, !!i));
    const D = point.raw[3];
    facts[0].textContent = point.norm && D < 0.001 ? (D ? D.toExponential(1) : "极小正数") : D.toFixed(3);
    for (let i = 0; i < 4; i++) facts[i+1].textContent = point.norm ? point.norm[i].toFixed(3) : "未定义";
    msg.classList.toggle("cg-warn", !covers);
    msg.textContent = covers ? "整个区间都有正的截断函数。取样线移动到哪里，三个权重之和都为 1。显示值分别取三位小数。" :
      (point.norm ? "这里的权重之和是 1，但有些位置没有被正值覆盖。请把取样线移到橙色阴影处。" :
       "取样点的三个截断同时为零，无法归一化。试着放大支集半径，或移动中心补上橙色缺口。");
  }
  function pick(i) { inputs.forEach((el, j) => { el.value = presets[i][1][j]; }); draw(); }
  inputs.forEach(el => el.addEventListener("input", draw));
  buttons.forEach((b,i) => b.addEventListener("click", () => pick(i)));
  pick(0);
});
