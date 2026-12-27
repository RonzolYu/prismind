// G04 同一条布朗运动，12 种嵌套网格。两端记账从各段直接累加。
MM.widget("g04-variation", (host) => {
  const levels = 12, size = 2 ** levels;
  host.innerHTML = `
    <div class="presets" role="group" aria-label="每段持有量">
      <button type="button">左端</button><button type="button">两端平均</button><button type="button">右端</button>
    </div>
    <div class="g-row">
      <label>种子 <select>${Array.from({length: 8}, (_, i) => `<option>${104 + i}</option>`).join("")}</select></label>
      <button type="button">恢复初值</button>
    </div>
    <div class="g-adjust">
      <label>分段数 <input type="range" min="1" max="${levels}" value="5" step="1"><output></output></label>
    </div>
    <div class="g-pair">
      <figure class="g-plot">
        <figcaption>样本路径 · 时间 0 至 1</figcaption>
        <svg viewBox="0 0 310 204" role="img" aria-label="最细布朗网格和当前分割上的路径"></svg>
        <div class="g-key"><span><i class="g-blue"></i>4096 段</span><span><i></i>当前分割</span></div>
      </figure>
      <figure class="g-plot">
        <figcaption>平方和 · 向右一步，段数翻倍</figcaption>
        <svg viewBox="0 0 310 204" role="img" aria-label="逐次加密后的平方和、理论均值及当前分段数"></svg>
        <div class="g-key"><span><i></i>样本平方和</span><span><i class="g-orange"></i>理论均值 1</span></div>
      </figure>
    </div>
    <dl class="g-stats">${["样本终点 W₁", "绝对增量和", "样本平方和", "平方和理论标准差", "当前记账合计", "同路径对应极限"].map(s => `<div><dt>${s}</dt><dd></dd></div>`).join("")}</dl>
    <div class="g-info" role="status"></div>`;

  const seed = host.querySelector("select"), slider = host.querySelector("input");
  const choices = host.querySelectorAll(".presets button"), stats = host.querySelectorAll("dd");
  const [trace, chart] = host.querySelectorAll("svg");
  const W = new Float64Array(size + 1);
  let method = 0, rows, pathY;

  // Mulberry32，取开区间内均匀数再作 Box–Muller 变换。
  function simulate() {
    let state = Number(seed.value);
    function uniform() {
      let t = state = (state + 0x6d2b79f5) >>> 0;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (((t ^ (t >>> 14)) >>> 0) + 0.5) / 4294967296;
    }
    for (let i = 1; i <= size; i += 2) {
      const r = Math.sqrt(-2 * Math.log(uniform()) / size), a = 2 * Math.PI * uniform();
      W[i] = W[i - 1] + r * Math.cos(a);
      W[i + 1] = W[i] + r * Math.sin(a);
    }
    rows = Array.from({length: levels}, (_, k) => {
      const n = 2 ** (k + 1), step = size / n, sums = [0, 0, 0];
      let q = 0, v = 0;
      for (let i = 0; i < size; i += step) {
        const a = W[i], b = W[i + step], dx = b - a;
        q += dx * dx;
        v += Math.abs(dx);
        sums[0] += a * dx;
        sums[1] += (a + b) / 2 * dx;
        sums[2] += b * dx;
      }
      return {n, step, sums, q, v};
    });
    draw();
    update();
  }

  const num = v => MM.number(v, 4);
  function label(parent, x, y, value, anchor = "middle") {
    MM.svg("text", {x, y, "text-anchor": anchor}, parent).textContent = value;
  }
  function line(parent, d, stroke, width, extra = {}) {
    return MM.svg("path", {d, stroke, fill: "none", "stroke-width": width, ...extra}, parent);
  }
  function axis(parent, min, max) {
    parent.replaceChildren();
    const y = v => 170 - 154 * (v - min) / (max - min);
    for (let i = 0; i <= 4; i++) {
      const value = min + i * (max - min) / 4;
      line(parent, `M44 ${y(value)}H294`, value === 0 ? "var(--axis)" : "var(--grid)", 1);
      label(parent, 39, y(value) + 4, MM.number(value, 2), "end");
    }
    return y;
  }
  function trajectory(step) {
    let d = "";
    for (let i = 0; i <= size; i += step)
      d += (i ? "L" : "M") + (44 + 250 * i / size).toFixed(2) + " " + pathY(W[i]).toFixed(2);
    return d;
  }
  const xLevel = k => 44 + 250 * k / (levels - 1);
  let now, mark, guide, qY;
  function draw() {
    const low = Math.floor(2 * Math.min(...W)) / 2, high = Math.ceil(2 * Math.max(...W)) / 2;
    pathY = axis(trace, low, high);
    for (let i = 0; i <= 4; i++) label(trace, 44 + 250 * i / 4, 193, i / 4);
    line(trace, trajectory(1), "var(--c1)", 1.2, {opacity: .45});
    now = line(trace, "", "var(--g)", 2);
    qY = axis(chart, 0, Math.ceil(Math.max(1.5, ...rows.map(r => r.q)) * 2) / 2);
    for (const k of [0, 3, 6, 9, 11]) label(chart, xLevel(k), 193, rows[k].n);
    line(chart, `M44 ${qY(1)}H294`, "var(--c2)", 2, {"stroke-dasharray": "5 4"});
    line(chart, "M" + rows.map((r, k) => [xLevel(k), qY(r.q)]).join("L"), "var(--g)", 2);
    rows.forEach((r, k) => MM.svg("circle", {cx:xLevel(k), cy:qY(r.q), r:2.5, fill:"var(--g)"}, chart));
    guide = line(chart, "", "var(--axis)", 1.5);
    mark = MM.svg("circle", {r:5, fill:"var(--g)", stroke:"var(--surface)", "stroke-width":2}, chart);
  }
  function update() {
    choices.forEach((b, j) => b.setAttribute("aria-pressed", j === method));
    const k = Number(slider.value) - 1, {n, step, q, v, sums} = rows[k];
    const limit = (W[size] ** 2 + method - 1) / 2;
    slider.setAttribute("aria-valuetext", n + " 段");
    host.querySelector("output").value = n;
    now.setAttribute("d", trajectory(step));
    guide.setAttribute("d", `M${xLevel(k)} 16V170`);
    mark.setAttribute("cx", xLevel(k));
    mark.setAttribute("cy", qY(q));
    [W[size], v, q, Math.sqrt(2 / n), sums[method], limit].forEach((v, i) => { stats[i].textContent = num(v); });
    const hint = ["左端和减去极限等于 (1 − Q) / 2。", "对称和恰好等于终点平方的一半。", "右端和减去极限等于 (Q − 1) / 2。"];
    host.querySelector(".g-info").textContent = `记账合计减去极限为 ${num(sums[method] - limit)}。${hint[method]}此路径的平方和 Q 与 1 相差 ${num(Math.abs(q - 1))}。`;
  }
  choices.forEach((b, j) => b.addEventListener("click", () => { method = j; update(); }));
  slider.addEventListener("input", update);
  seed.addEventListener("change", simulate);
  host.querySelector(".g-row button").addEventListener("click", () => {
    seed.selectedIndex = 0;
    slider.value = 5;
    method = 0;
    simulate();
  });
  simulate();
});
