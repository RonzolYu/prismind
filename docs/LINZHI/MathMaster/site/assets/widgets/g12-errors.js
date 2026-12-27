// G12　先抽每条路径的 256 个细增量，再原地两两相加。所有层共用同一个精确终值。
MM.widget("g12-errors", (host) => {
  const mu = .2, sigma = .4, levels = 8, fine = 2 ** levels;
  const labels = ["强误差 · 理论", "强误差 · 模拟", "强误差标准误 ≈", "弱偏差 · 理论", "弱偏差 · 模拟", "弱偏差标准误"];
  host.innerHTML = '<div class="g-row">' +
    '<label>路径数 M <select><option>256</option><option selected>1024</option><option>4096</option></select></label>' +
    '<label>种子 <select><option>1201</option><option>1202</option><option>1203</option></select></label></div>' +
    '<div class="g-adjust"><label>步数 N <input type="range" min="1" max="8" step="1" value="4"><output></output></label></div>' +
    '<div class="g-pair"><figure class="g-plot"><figcaption>第一条路径 · 横轴为时间</figcaption>' +
    '<svg viewBox="0 0 320 224" role="img" aria-label="精确网格值与欧拉折线"></svg>' +
    '<div class="g-key"><span><i></i>精确值</span><span><i class="g-blue"></i>欧拉值</span></div></figure>' +
    '<figure class="g-plot"><figcaption>误差大小 · 横轴为步数</figcaption>' +
    '<svg viewBox="0 0 320 224" role="img" aria-label="双对数图，实线连理论值，点为模拟值，竖线标出当前步数"></svg>' +
    '<div class="g-key"><span><i></i>强误差</span><span><i class="g-orange"></i>弱偏差绝对值</span></div></figure></div>' +
    '<dl class="g-stats g12-stats">' + labels.map(x => '<div><dt>' + x + '</dt><dd></dd></div>').join("") + '</dl>' +
    '<div class="g-info" role="status"></div>';
  const [sample, seed] = host.querySelectorAll("select");
  const slider = host.querySelector("input"), output = host.querySelector("output");
  const [pathPlot, errorPlot] = host.querySelectorAll("svg"), stats = host.querySelectorAll("dd");
  const exact = new Float64Array(fine + 1);
  const rows = Array.from({length: levels}, (_, k) => {
    const n = 2 ** (k + 1), h = 1 / n, a = 1 + mu * h, b = sigma ** 2 * h;
    const second = Math.exp(2 * mu + sigma ** 2);
    const mixed = Math.exp(mu) * (a + b) ** n;
    return {
      n, h, a, path: new Float64Array(n + 1),
      strong: Math.sqrt(second + (a * a + b) ** n - 2 * mixed),
      bias: a ** n - Math.exp(mu)
    };
  });
  function simulate() {
    const m = Number(sample.value), dw = new Float64Array(fine);
    let state = Number(seed.value);
    function uniform() {
      state = (state + 0x6d2b79f5) >>> 0;
      let z = Math.imul(state ^ (state >>> 15), state | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return (((z ^ (z >>> 14)) >>> 0) + .5) / 4294967296;
    }
    rows.forEach(row => { row.s1 = row.s2 = row.s4 = 0; row.path[0] = 1; });
    exact[0] = 1;
    for (let i = 0; i < m; ++i) {
      for (let j = 0; j < fine; j += 2) {
        const radius = Math.sqrt(-2 * Math.log(uniform()) / fine), angle = 2 * Math.PI * uniform();
        dw[j] = radius * Math.cos(angle);
        dw[j + 1] = radius * Math.sin(angle);
      }
      let w = 0;
      const value = t => Math.exp((mu - sigma ** 2 / 2) * t + sigma * w);
      for (let j = 0; j < fine; j++) {
        w += dw[j];
        if (i === 0) exact[j + 1] = value((j + 1) / fine);
      }
      const end = value(1);
      for (let k = levels - 1; k >= 0; --k) {
        const row = rows[k];
        let y = 1;
        for (let j = 0; j < row.n; j++) {
          y *= row.a + sigma * dw[j];
          if (i === 0) row.path[j + 1] = y;
        }
        const d = y - end;
        row.s1 += d;
        row.s2 += d ** 2;
        row.s4 += d ** 4;
        for (let j = 0; j < row.n / 2; ++j) dw[j] = dw[2 * j] + dw[2 * j + 1];
      }
    }
    for (const r of rows) {
      r.mean = r.s1 / m;
      r.rms = Math.sqrt(r.s2 / m);
      const se = (sum, squares) => Math.sqrt(Math.max(0, squares - sum ** 2 / m) / (m * (m - 1)));
      r.se = se(r.s1, r.s2);
      r.rmsSE = se(r.s2, r.s4) / (2 * r.rms);
    }
    draw();
  }
  const green = "var(--g)", blue = "var(--c1)", orange = "var(--c2)";
  const text = (plot, x, y, t, anchor = "middle") => {
    MM.svg("text", {x, y, "text-anchor": anchor}, plot).textContent = t;
  };
  const line = (plot, d, stroke = "var(--grid)", width = 1, more = {}) =>
    MM.svg("path", {d, fill: "none", stroke, "stroke-width": width, ...more}, plot);
  const dot = (plot, cx, cy, fill, r = 3.5) => MM.svg("circle", {cx, cy, fill, r}, plot);
  const fmt = x => MM.number(x, 6);
  function draw() {
    const index = Number(slider.value) - 1, row = rows[index];
    slider.setAttribute("aria-valuetext", row.n + " 步");
    output.textContent = row.n;
    pathPlot.replaceChildren();
    const values = [0, ...exact, ...rows.flatMap(r => [...r.path])];
    const hi = Math.ceil(4 * Math.max(...values)) / 4, lo = Math.floor(4 * Math.min(...values)) / 4;
    const x = t => 46 + t * 254, y = v => 188 - 168 * (v - lo) / (hi - lo);
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, v = lo + t * (hi - lo);
      line(pathPlot, 'M46 ' + y(v) + 'h254M' + x(t) + ' 20v168');
      text(pathPlot, 40, y(v) + 4, MM.number(v, 2), "end");
      text(pathPlot, x(t), 210, t);
    }
    const trace = (values, stroke, dashed) => {
      const d = 'M' + Array.from(values, (v, j) => [x(j / (values.length - 1)), y(v)]).join("L");
      line(pathPlot, d, stroke, 2.1, dashed ? {"stroke-dasharray": "5 3"} : {});
      dot(pathPlot, x(1), y(values[values.length - 1]), stroke);
    };
    trace(exact, green, false);
    trace(row.path, blue, true);

    errorPlot.replaceChildren();
    const smallest = Math.min(...rows.flatMap(r => [Math.abs(r.bias), Math.abs(r.mean)]).filter(v => v > 0));
    const decades = Math.max(5, Math.ceil(-Math.log10(smallest)));
    const X = k => 46 + k * 36, Y = v => 20 - 168 * Math.log10(v) / decades;
    for (let j = 0; j <= decades; j++) {
      const yy = Y(10 ** -j);
      line(errorPlot, 'M46 ' + yy + 'h252');
      text(errorPlot, 38, yy + 4, j ? '1e−' + j : '1', "end");
    }
    rows.forEach((r, k) => {
      line(errorPlot, 'M' + X(k) + ' 20v168', k === index ? 'var(--axis)' : 'var(--grid)', k === index ? 2 : 1);
      text(errorPlot, X(k), 210, r.n);
    });
    for (const [target, estimate, color] of [["strong", "rms", green], ["bias", "mean", orange]]) {
      line(errorPlot, 'M' + rows.map((r, k) => [X(k), Y(Math.abs(r[target]))]).join("L"), color, 1.7);
      rows.forEach((r, k) => {
        const v = Math.abs(r[estimate]);
        if (v) dot(errorPlot, X(k), Y(v), color, k === index ? 5 : 3);
      });
    }
    [row.strong, row.rms, row.rmsSE, row.bias, row.mean, row.se].forEach((v, j) => { stats[j].textContent = fmt(v); });
    host.querySelector(".g-info").textContent = "h = 1/" + row.n + "。第一条路径的终值差为 " + fmt(row.path[row.n] - exact[fine]) +
      "。误差图用双对数刻度，线连理论值，点为模拟值。弱偏差" +
      (Math.abs(row.bias) < row.se ? "的理论绝对值小于一个估计标准误，换种子时留意符号。" : "按欧拉值减精确值计算，读数保留符号。");
  }
  sample.addEventListener("change", simulate);
  seed.addEventListener("change", simulate);
  slider.addEventListener("input", draw);
  simulate();
});
