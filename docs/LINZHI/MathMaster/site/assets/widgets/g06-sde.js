// G06 同一组标准正态数驱动两种精确转移。改变路径数时保留原有的前缀。
MM.widget("g06-sde", (host) => {
  const steps = 52, sizes = [128, 512, 2048, 8192];
  const params = [
    ["漂移 μ", -.2, .3, .01, .08, 2],
    ["波动 σ", 0, .6, .01, .2, 2],
    ["水平 θ", -.02, .08, .005, .04, 3],
    ["回复速度 κ", .25, 5, .25, 2, 2],
    ["噪声 η", 0, .05, .001, .01, 3],
  ];
  const indicators = [
    "理论均值", "理论中位数", "理论标准差", "样本均值", "样本中位数", "样本标准差",
    "均值标准误估计", "样本均值 − 理论值"
  ];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="随机过程">
      <button type="button">GBM · 初值 100</button><button type="button">OU · 初值 0.03</button>
    </div>
    <div class="g-row">
      <label>种子 <select>${Array.from({length: 8}, (_, i) => `<option>${106 + i}</option>`).join("")}</select></label>
      <label>路径数 <select>${sizes.map(n => `<option${n === 2048 ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <button type="button">恢复初值</button>
    </div>
    <div class="g-adjust">${params.map(([label, min, max, step, value]) =>
      `<label>${label}<input type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output></output></label>`).join("")}</div>
    <div class="g-pair">
      <figure class="g-plot">
        <figcaption>前 16 条路径 · 时间按年计</figcaption>
        <svg viewBox="0 0 330 226" role="img" aria-label="模拟路径与各时刻理论均值和中位数"></svg>
        <div class="g-key"><span><i class="g-blue"></i>样本</span><span><i></i>理论均值</span><span><i class="g-orange"></i>理论中位数</span></div>
      </figure>
      <figure class="g-plot">
        <figcaption>一年后的终值 · 概率密度</figcaption>
        <svg viewBox="0 0 330 226" role="img" aria-label="全部终值的直方图与理论概率密度"></svg>
        <div class="g-key"><span><i class="g-blue"></i>样本直方图</span><span><i></i>理论密度</span></div>
      </figure>
    </div>
    <dl class="g-stats">${indicators.map(s => `<div><dt>${s}</dt><dd></dd></div>`).join("")}</dl>
    <div class="g-info" role="status"></div>`;
  const [seed, size] = host.querySelectorAll("select"), modes = host.querySelectorAll(".presets button");
  const sliders = host.querySelectorAll("input"), outputs = host.querySelectorAll("output");
  const [plot, hist] = host.querySelectorAll("svg"), stats = host.querySelectorAll("dd");
  const cap = hist.previousElementSibling, key = hist.nextElementSibling;
  let ou = false;
  const normals = new Float64Array(steps * sizes[sizes.length - 1]);
  function sample() {
    // Mulberry32 取开区间内均匀数，Box–Muller 每次生成两个正态数。
    let state = Number(seed.value);
    function uniform() {
      let t = state = (state + 0x6d2b79f5) >>> 0;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (((t ^ (t >>> 14)) >>> 0) + .5) / 4294967296;
    }
    for (let i = 0; i < normals.length; i += 2) {
      const r = Math.sqrt(-2 * Math.log(uniform())), angle = 2 * Math.PI * uniform();
      normals[i] = r * Math.cos(angle);
      normals[i + 1] = r * Math.sin(angle);
    }
    update();
  }

  const x = t => 62 + t * 250;
  function line(parent, d, stroke, width, extra = {}) {
    MM.svg("path", {d, fill:"none", stroke, "stroke-width":width, ...extra}, parent);
  }
  function text(parent, x, y, value, anchor = "middle") {
    MM.svg("text", {x, y, "text-anchor": anchor}, parent).textContent = value;
  }
  function axes(parent, min, max, precision) {
    parent.replaceChildren();
    const y = v => 192 - 174 * (v - min) / (max - min);
    for (let j = 0; j <= 4; j++) {
      const value = min + (max - min) * j / 4;
      line(parent, `M62 ${y(value)}H312`, "var(--grid)", 1);
      text(parent, 56, y(value) + 4, MM.number(value, precision), "end");
    }
    return y;
  }
  function curve(values, y) {
    return "M" + values.map((v, i) => [x(i / (values.length - 1)).toFixed(2), y(v).toFixed(2)]).join("L");
  }
  function paths(traces, means, medians) {
    const values = [...traces.flat(), ...means, ...medians];
    const min = Math.min(...values), max = Math.max(...values);
    const pad = Math.max(.06 * (max - min), ou ? .001 : 1);
    const y = axes(plot, min - pad, max + pad, ou ? 4 : 1);
    for (let j = 0; j <= 4; j++) text(plot, x(j / 4), 215, j / 4);
    for (const trace of traces) line(plot, curve(trace, y), "var(--c1)", 1.3, {opacity:.46});
    line(plot, curve(means, y), "var(--g)", 3.4);
    line(plot, curve(medians, y), "var(--c2)", 2.5, {"stroke-dasharray":"6 4"});
  }
  function distribution(values, center, spread) {
    // 为使各路径数下组距固定，始终画标准正态变量在 [−3,3] 对应的状态范围。
    const transform = z => ou ? center + spread * z : center * Math.exp(spread * z);
    if (spread === 0) {
      hist.replaceChildren();
      cap.textContent = "一年后的终值 · 单点分布";
      key.hidden = true;
      line(hist, "M62 192H312", "var(--axis)", 1.5);
      line(hist, `M${x(.5)} 192V68`, "var(--g)", 3);
      MM.svg("circle", {cx:x(.5), cy:68, r:5, fill:"var(--g)"}, hist);
      text(hist, x(.5), 46, "概率 1");
      text(hist, x(.5), 215, MM.number(center, ou ? 7 : 4));
      return "噪声为零，所有路径重合，终值集中于一个点，没有普通的概率密度。";
    }
    cap.textContent = "一年后的终值 · 概率密度";
    key.hidden = false;
    const lo = transform(-3), hi = transform(3);
    const bins = 30, dx = (hi - lo) / bins, counts = Array(bins).fill(0);
    let outside = 0;
    for (const value of values) {
      if (value < lo || value >= hi) outside++;
      else counts[Math.min(bins - 1, Math.floor((value - lo) / dx))]++;
    }
    const heights = counts.map(c => c / (values.length * dx));
    const density = Array.from({length:301}, (_, i) => {
      const v = lo + (hi - lo) * i / 300;
      const z = (ou ? v - center : Math.log(v / center)) / spread;
      return Math.exp(-z * z / 2) / (Math.sqrt(2 * Math.PI) * spread * (ou ? 1 : v));
    });
    const top = 1.07 * Math.max(...heights, ...density);
    const y = axes(hist, 0, top, top < .1 ? 4 : top < 1 ? 3 : 1);
    heights.forEach((h, i) => MM.svg("rect", {
      x:x(i / bins), y:y(h), width:250 / bins - .65, height:192 - y(h), fill:"var(--c1)", opacity:.55
    }, hist));
    line(hist, curve(density, y), "var(--g)", 2.5);
    [lo, (lo + hi) / 2, hi].forEach((v, j) =>
      text(hist, x(j / 2), 215, MM.number(v, ou ? 5 : 2), ["start", "middle", "end"][j]));
    return `图示范围取标准正态数从 −3 到 3 对应的终值，分为 30 组。图外 ${outside} 条仍计入分母与样本统计。`;
  }

  function update() {
    modes.forEach((b, j) => b.setAttribute("aria-pressed", ou === (j === 1)));
    const [mu, sigma, theta, k, eta] = Array.from(sliders, (s, i) => {
      s.parentElement.hidden = (i < 2) === ou;
      outputs[i].value = Number(s.value).toFixed(params[i][5]);
      return Number(s.value);
    });
    const n = Number(size.value), start = ou ? .03 : 100;
    const growth = mu - sigma * sigma / 2, h = 1 / steps;
    const ouMean = t => theta + (start - theta) * Math.exp(-k * t);
    const ouSD = t => eta * Math.sqrt(-Math.expm1(-2 * k * t) / (2 * k));
    const means = Array.from({length: steps + 1}, (_, j) => ou ? ouMean(j * h) : start * Math.exp(mu * j * h));
    const medians = means.map((v, j) => ou ? v : start * Math.exp(growth * j * h));
    const mean = means[steps], median = medians[steps];
    const sd = ou ? ouSD(1) : mean * Math.sqrt(Math.expm1(sigma ** 2));
    const factor = Math.exp(-k * h), stepSD = ou ? ouSD(h) : sigma * Math.sqrt(h);
    const values = new Float64Array(n), traces = [];
    let sum = 0, below = 0;
    for (let i = 0; i < n; i++) {
      let v = start;
      const trace = i < 16 ? [start] : null;
      for (let j = 0; j < steps; j++) {
        const noise = stepSD * normals[i * steps + j];
        v = sd === 0 ? means[j + 1] : ou ? theta + (v - theta) * factor + noise : v * Math.exp(growth * h + noise);
        if (trace) trace.push(v);
      }
      if (trace) traces.push(trace);
      values[i] = v;
      sum += v;
      if (v < start) below++;
    }
    const average = sd === 0 ? mean : sum / n;
    const sampleSD = Math.sqrt(values.reduce((s, v) => s + (v - average) ** 2, 0) / (n - 1));
    values.sort();
    const middle = (values[n / 2 - 1] + values[n / 2]) / 2;
    paths(traces, means, medians);
    const description = distribution(values, median, ou ? sd : sigma);
    [mean, median, sd, average, middle, sampleSD, sampleSD / Math.sqrt(n), average - mean]
      .forEach((v, j) => { stats[j].textContent = MM.number(v, ou ? 7 : 4); });
    const result = ou ? `均值与中位数重合。偏差半衰期为 ${MM.number(Math.log(2) / k, 4)} 年。`
      : `对数漂移为 ${MM.number(growth, 5)}。样本中 ${below} / ${n}（${MM.number(100 * below / n, 2)}%）的终值低于初值。`;
    host.querySelector(".g-info").textContent = result + description;
  }
  modes.forEach((b, j) => b.addEventListener("click", () => { ou = j === 1; update(); }));
  sliders.forEach(s => s.addEventListener("input", update));
  size.addEventListener("change", update);
  seed.addEventListener("change", sample);
  host.querySelector(".g-row button").addEventListener("click", () => {
    seed.selectedIndex = 0;
    size.value = "2048";
    sliders.forEach((s, j) => { s.value = params[j][4]; });
    ou = false;
    sample();
  });
  sample();
});
