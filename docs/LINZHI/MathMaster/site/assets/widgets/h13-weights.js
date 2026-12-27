// 同一批 P 路径。每个日期只用到当日为止的 W 和密度，利率变化不会重抽。
MM.widget("h13-weights", (host) => {
  const steps = 24, count = 8192, mu = 0.08, sigma = 0.20;
  let seed = 20261022;
  function uniform() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) + 0.5) / 4294967296;
  }
  const data = Array.from({length: steps + 1}, (_, k) => ({
    t: k / steps, w: new Float64Array(count), s: new Float64Array(count)
  }));
  for (let i = 0; i < count; i += 2) {
    let w = 0;
    for (const row of data) {
      if (row.t) {
        const z = Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
        w += z / Math.sqrt(steps);
      }
      const drift = (mu - sigma * sigma / 2) * row.t;
      row.w[i] = w;
      row.w[i + 1] = -w;
      row.s[i] = 100 * Math.exp(drift + sigma * w);
      row.s[i + 1] = 100 * Math.exp(drift - sigma * w);
    }
  }

  host.innerHTML = `
    <div class="presets h13-presets">
      <button type="button" data-rate="5">标准利率 5%</button>
      <button type="button" data-rate="8">r = μ</button>
      <button type="button" data-rate="-10">负利率 −10%</button>
      <button type="button" data-rate="20">高利率 20%</button>
    </div>
    <div class="h13-adjust">
      <label>利率 r <input type="range" min="-10" max="20" value="5" aria-label="连续复利年利率，百分数"><output></output></label>
      <label>时刻 t <input type="range" min="0" max="24" value="24" aria-label="时刻"><output></output></label>
    </div>
    <div class="h13-key"><b>股价</b> · 前 16 条路径，线越粗，当时权重越大</div>
    <svg class="h13-chart" role="img" aria-label="股价路径与重新加权前后的均价，横轴为时间"></svg>
    <div class="h13-actions">
      <div class="presets"><button type="button" class="h13-run">播放一年</button></div>
      <span class="h13-lambda"></span>
    </div>
    <div class="h13-read" aria-live="polite"></div>
    <div class="h13-tip"></div>
    <small>固定种子 20261022 · 4096 对反向路径 · 24 段等长时间。彩色实线为样本均价，深浅相间的虚线为理论均价。</small>
  `;
  const [rate, date] = host.querySelectorAll("input"), [or, ot] = host.querySelectorAll("output");
  const presets = host.querySelectorAll("[data-rate]");
  const svg = host.querySelector("svg"), run = host.querySelector(".h13-run");
  const read = host.querySelector(".h13-read"), tip = host.querySelector(".h13-tip");
  const value = (x, n = 3) => x.toFixed(n).replace("-", "−");
  const colorP = "var(--c1)", colorQ = "var(--orange)";
  let r, lambda, timer = null;

  function weight(w, t) {
    return Math.exp(-lambda * w - 0.5 * lambda * lambda * t);
  }
  function updateRate() {
    r = Number(rate.value) / 100;
    lambda = (mu - r) / sigma;
    or.textContent = rate.value + "%";
    presets.forEach(b => b.setAttribute("aria-pressed", b.dataset.rate === rate.value));
    host.querySelector(".h13-lambda").textContent = "μ = 8%　σ = 20%　λ = " + value(lambda, 2);
    for (const row of data) {
      let p = 0, q = 0, mass = 0, sq = 0, itm = 0;
      for (let j = 0; j < count; j++) {
        const z = weight(row.w[j], row.t);
        p += row.s[j];
        q += z * row.s[j];
        mass += z;
        sq += z * z;
        if (row.s[j] > 100) itm += z;
      }
      row.p = p / count;
      row.q = q / mass;
      row.exactP = 100 * Math.exp(mu * row.t);
      row.exactQ = 100 * Math.exp(r * row.t);
      row.z = mass / count;
      row.ess = mass * mass / sq;
      row.itm = itm / mass;
    }
    draw();
  }

  const extent = data.flatMap(row => Array.from(row.s.slice(0, 16)));
  const low = Math.floor(Math.min(...extent) / 10) * 10;
  const high = Math.ceil(Math.max(...extent) / 10) * 10;
  function draw() {
    const k = Number(date.value), row = data[k], t = row.t;
    ot.textContent = k + "/24 年";
    date.setAttribute("aria-valuetext", ot.textContent);
    const width = Math.max(230, Math.round(svg.getBoundingClientRect().width));
    svg.setAttribute("viewBox", "0 0 " + width + " 352");
    svg.replaceChildren();
    const left = 33, right = width - 12, x = u => left + (right - left) * u;
    const y = s => 164 - (s - low) * 150 / (high - low);
    const m = s => 315 - (s - 87) * 102 / 39;
    const line = (x1, y1, x2, y2, stroke) => MM.svg("line", {x1, y1, x2, y2, stroke}, svg);
    function label(x, y, text, anchor = "middle", color = "var(--mut)") {
      MM.svg("text", {x, y, fill: color, "text-anchor": anchor}, svg).textContent = text;
    }
    function grid(ticks, project) {
      for (const v of ticks) {
        line(left, project(v), right, project(v), "var(--grid)");
        label(left - 6, project(v) + 4, v, "end");
      }
    }
    grid([low, 100, high], y);
    grid([90, 100, 110, 120], m);
    label(0, 194, "均价", "start", "var(--ink)");
    label(42, 194, "━━ P 等权", "start", colorP);
    label(132, 194, "━━ Q 加权", "start", colorQ);
    for (const u of [0, 0.25, 0.5, 0.75, 1]) label(x(u), 339, u === 1 ? "1 年" : u);
    line(x(t), 11, x(t), 166, "var(--axis)");
    line(x(t), 213, x(t), 315, "var(--axis)");
    function curve(rows, project, color, size, opacity = 1, dash = "") {
      const points = rows.map(a => x(a.t).toFixed(1) + "," + project(a).toFixed(2)).join(" ");
      MM.svg("polyline", {points, fill: "none", stroke: color, "stroke-width": size,
        "stroke-opacity": opacity, "stroke-dasharray": dash, "stroke-linejoin": "round"}, svg);
    }
    for (let j = 0; j < 16; j++) {
      const z = weight(row.w[j], t);
      const strength = z / (1 + z);
      const project = a => y(a.s[j]);
      curve(data, project, "var(--axis)", 1, 0.4);
      curve(data.slice(0, k + 1), project, "var(--g)", 0.25 + 3.6 * strength, 0.1 + 0.65 * strength);
      MM.svg("circle", {cx: x(t), cy: project(row), r: 1 + 3 * strength, fill: "var(--g)"}, svg);
    }
    for (const [key, color, size] of [["p", colorP, 3.5], ["q", colorQ, 2]]) {
      const project = a => m(a[key]);
      curve(data, project, color, size, 0.18);
      curve(data.slice(0, k + 1), project, color, size);
      const exact = a => m(a["exact" + key.toUpperCase()]);
      curve(data, exact, "var(--surface)", 1.6, 0.9, "5 5");
      curve(data, exact, "var(--ink)", 0.8, 0.9, "5 5");
      MM.svg("circle", {cx: x(t), cy: project(row), r: size + 1.5, fill: color}, svg);
    }
    read.innerHTML = `
      <div>P 等权均价<b>${value(row.p)}</b>理论 ${value(row.exactP)}</div>
      <div>Q 加权均价<b>${value(row.q)}</b>理论 ${value(row.exactQ)}</div>
      <div>平均权重<b>${value(row.z, 5)}</b>理论 1</div>
      <div>有效样本量<b>${Math.round(row.ess)}</b>共 ${count} 条</div>`;
    const direction = k === 0 || lambda === 0 ? "所有路径等权。" :
      (lambda > 0 ? "同一时刻，低股价路径权重更大。" : "同一时刻，高股价路径权重更大。");
    tip.textContent = direction + " 股价超过 100 的加权比例为 " + value(100 * row.itm, 2) + "%。";
  }

  function pause() {
    clearInterval(timer);
    timer = null;
    run.textContent = Number(date.value) % steps === 0 ? "播放一年" : "继续播放";
  }
  run.addEventListener("click", () => {
    if (timer !== null) return pause();
    if (+date.value === steps) date.value = 0;
    run.textContent = "暂停";
    draw();
    timer = setInterval(() => {
      date.value = +date.value + 1;
      draw();
      if (+date.value === steps) pause();
    }, 420);
  });
  presets.forEach(b => b.addEventListener("click", () => {
    rate.value = b.dataset.rate;
    updateRate();
  }));
  rate.addEventListener("input", updateRate);
  date.addEventListener("input", () => { pause(); draw(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  window.addEventListener("pagehide", pause);
  updateRate();
  new ResizeObserver(draw).observe(svg);
});
