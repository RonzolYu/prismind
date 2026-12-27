// 无股息看涨，K = 100，连续复利 5%。所有计算先用年与小数，最后换算显示。
MM.widget("h14-greeks", (host) => {
  const strike = 100, rate = 0.05;
  const phi = x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  function normal(x) {
    // 中心用正项级数，尾部用 Mills 比连分数，避免小概率由两个接近的数相减。
    const z = Math.abs(x);
    if (z < 2.5) {
      let term = x, sum = term;
      for (let j = 3; j < 101; j += 2) {
        term *= x * x / j;
        sum += term;
        if (Math.abs(term) < 1e-17) break;
      }
      return 0.5 + phi(x) * sum;
    }
    let tail = 0;
    for (let j = 80; j > 0; j--) tail = j / (z + tail);
    const q = phi(z) / (z + tail);
    return x < 0 ? q : 1 - q;
  }

  function model(s, vol, tau) {
    const d = strike * Math.exp(-rate * tau), lower = Math.max(0, s - d);
    if (tau === 0 || vol === 0) {
      const kink = s === d;
      return {lower, price: lower, delta: kink ? null : +(s > d), gamma: kink ? null : 0,
        vega: kink ? s * phi(0) * Math.sqrt(tau) : 0,
        theta: tau === 0 || kink ? null : s > d ? -rate * d : 0};
    }
    const a = vol * Math.sqrt(tau);
    const d1 = (Math.log(s / strike) + rate * tau) / a + a / 2, d2 = d1 - a;
    const delta = normal(d1), p = normal(d2);
    const extra = s > d ? d * normal(-d2) - s * normal(-d1) : s * delta - d * p;
    return {lower, price: lower + Math.max(0, extra), delta,
      gamma: phi(d1) / (s * a), vega: s * phi(d1) * Math.sqrt(tau),
      theta: -s * phi(d1) * vol / (2 * Math.sqrt(tau)) - rate * d * p};
  }

  function invert(s, tau, price) {
    const min = model(s, 0, tau).price;
    if (!Number.isFinite(price)) return "请输入有限报价。";
    if (tau === 0) return price === min ? "已到期，价格等于支付，无法识别波动率。" : "已到期，报价与支付不符。";
    if (price < min || price > s) return "报价越过无套利界，停止反解。";
    if (price === min) return "达到下界，只在波动率趋于零时取到。";
    if (price === s) return "达到上界，只有无穷大波动率的极限，没有有限解。";
    if (Math.min(price - min, s - price) < 1e-10) return "太靠近价格界，当前数值精度下不报告反解值。";
    let lo = 0, hi = 1;
    while (model(s, hi, tau).price < price) hi *= 2;
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (model(s, mid, tau).price < price) lo = mid;
      else hi = mid;
    }
    const vol = (lo + hi) / 2, check = model(s, vol, tau);
    const warning = check.vega < 1 ? " Vega 很小，末位报价变化也会影响反解。" : "";
    return "隐含波动率 " + (100 * vol).toFixed(4) + "%。代回价格 " + check.price.toFixed(6) + "。" + warning;
  }

  const keys = ["delta", "gamma", "vega", "theta"];
  const names = ["Delta", "Gamma", "Vega", "Theta"];
  const units = ["股数", "股价每涨 1", "波动率增 1.00", "每年"];
  const fmt = (n, places = 5) => n === null ? "—" : (+n.toFixed(places)).toFixed(places).replace("-", "−");
  host.innerHTML = `
    <div class="presets h14-presets">
      <button type="button">标准算例</button>
      <button type="button">剩余一天</button>
      <button type="button">零波动极限</button>
      <button type="button">到期</button>
    </div>
    <div class="h14-adjust">
      <label>股价 s <input type="range" min="60" max="140" value="100" aria-label="当前股价"><output></output></label>
      <label>波动率 <input type="range" min="0" max="80" value="20" aria-label="年化波动率，百分数"><output></output></label>
      <label>剩余期 <input type="range" min="0" max="730" value="365" aria-label="剩余日历天数"><output></output></label>
    </div>
    <div class="h14-price"></div>
    <svg class="h14-chart" role="img" aria-label="看涨价格与静态下界随股价变化"></svg>
    <div class="h14-key">实线为看涨价格，虚线为静态下界。执行价 100，年利率 5%。</div>
    <div class="h14-options" role="group" aria-label="选择下图的指标">
      ${names.map((name, i) => `<button type="button">${name}<b></b><small>${units[i]}</small></button>`).join("")}
    </div>
    <svg class="h14-chart" role="img"></svg>
    <div class="h14-tip"></div>
    <div class="h14-invert">
      <b>反解隐含波动率</b>
      <div class="h14-quote">
        <label>看涨报价 <input type="number" value="10.450584" step="any" inputmode="decimal"></label>
        <div class="presets">
          <button type="button">用模型价</button>
          <button type="button">取下界</button>
          <button type="button">越过上界</button>
        </div>
      </div>
      <div class="h14-bound"></div>
      <div class="h14-result" role="status"></div>
    </div>`;
  const [stock, vol, days, quote] = host.querySelectorAll("input");
  const [so, vo, to] = host.querySelectorAll("output");
  const [priceGraph, riskGraph] = host.querySelectorAll("svg");
  const buttons = host.querySelectorAll(".h14-options button");
  const result = host.querySelector(".h14-result");
  let s, sigma, tau, current, rows, choice = 0;

  function plot(svg, key) {
    const width = Math.max(230, Math.round(svg.getBoundingClientRect().width));
    svg.setAttribute("viewBox", "0 0 " + width + " 182");
    svg.replaceChildren();
    const left = 58, right = width - 12;
    const x = v => left + (right - left) * (v - 60) / 80;
    const label = (x, y, text, anchor = "middle") => {
      MM.svg("text", {x, y, fill: "var(--mut)", "text-anchor": anchor}, svg).textContent = text;
    };
    const line = (x1, y1, x2, y2, stroke) => MM.svg("line", {x1, y1, x2, y2, stroke}, svg);
    const vals = rows.map(a => a[key]).filter(v => v !== null);
    if (!vals.length) {
      label(width / 2, 88, "已到期，不再显示年化 Theta");
      return;
    }
    let min = Math.min(0, ...vals), max = Math.max(0, ...vals);
    const flat = max === min;
    if (flat) { min = -1; max = 1; }
    const y = v => 146 - 130 * (v - min) / (max - min);
    const levels = Math.abs(min) > Math.abs(max) ? [min, min / 2, 0] : [0, max / 2, max];
    for (const v of levels) {
      line(left, y(v), right, y(v), v === 0 ? "var(--axis)" : "var(--grid)");
      const tick = v === 0 ? "0" : +v.toPrecision(3);
      label(left - 5, y(v) + 4, tick, "end");
    }
    for (const tick of [60, 80, 100, 120, 140]) label(x(tick), 172, tick);
    label(2, 172, "股价", "start");
    line(x(s), 11, x(s), 150, "var(--axis)");
    function trace(name, color, dashed) {
      let d = "", start = true;
      for (const a of rows) {
        if (a[name] === null || (name === "vega" && sigma === 0 && a.vega > 0)) { start = true; continue; }
        d += (start ? "M" : "L") + x(a.s).toFixed(2) + " " + y(a[name]).toFixed(2);
        start = false;
      }
      MM.svg("path", {d, fill: "none", stroke: color, "stroke-width": dashed ? 1.8 : 2.8,
        "stroke-dasharray": dashed ? "6 4" : "none", "stroke-linejoin": "round"}, svg);
    }
    const color = key === "price" ? "var(--g)" : "var(--c1)";
    trace(key, color, false);
    if (key === "price") trace("lower", "var(--orange)", true);
    if (key === "vega" && sigma === 0 && tau > 0) {
      const kink = strike * Math.exp(-rate * tau);
      MM.svg("circle", {cx: x(kink), cy: y(kink * phi(0) * Math.sqrt(tau)), r: 3.5, fill: color}, svg);
    }
    if (current[key] !== null) {
      MM.svg("circle", {cx: x(s), cy: y(current[key]), r: 4.5, fill: color, stroke: "var(--surface)", "stroke-width": 1.5}, svg);
    }
  }
  function draw() {
    plot(priceGraph, "price");
    plot(riskGraph, keys[choice]);
    riskGraph.setAttribute("aria-label", names[choice] + " 随股价变化，" + units[choice]);
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", choice === i));
  }

  function check() {
    result.textContent = invert(s, tau, quote.valueAsNumber);
  }
  function update() {
    s = +stock.value;
    sigma = +vol.value / 100;
    tau = +days.value / 365;
    current = model(s, sigma, tau);
    so.textContent = s;
    vo.textContent = vol.value + "%";
    to.textContent = days.value + " 天";
    host.querySelector(".h14-price").textContent = "看涨价格 " + fmt(current.price, 6);
    // 补足执行价附近的窄峰。零波动的折点只在极限上取值，图中不跨过无导数点连线。
    const d = strike * Math.exp(-rate * tau);
    const grid = Array.from({length: 321}, (_, i) => 60 + i / 4);
    grid.push(d);
    if (sigma * tau > 0) {
      const a = sigma * Math.sqrt(tau);
      for (let i = -80; i <= 80; i++) {
        const spot = d * Math.exp(a * (i / 10 - a / 2));
        if (spot > 60 && spot < 140) grid.push(spot);
      }
    }
    rows = grid.sort((a, b) => a - b).map(s => ({s, ...model(s, sigma, tau)}));
    buttons.forEach((button, i) => button.querySelector("b").textContent = fmt(current[keys[i]], 6));
    const tip = tau === 0 ? "到期只有支付。折点处 Delta 与 Gamma 不存在，Theta 不再显示。" :
      sigma === 0 ? "零波动极限下，价格在贴现执行价处折转。折点处的 Vega 为右导数，其余位置为零。" :
      "波动率增 1 个百分点，Vega 估计价格增加 " + fmt(current.vega / 100) +
      "。过一天，Theta 估计变化 " + fmt(current.theta / 365) + "。";
    host.querySelector(".h14-tip").textContent = tip;
    host.querySelector(".h14-bound").textContent = tau === 0 ? "到期支付 " + fmt(current.price) :
      "价格界 " + fmt(current.lower, 6) + " ≤ C ≤ " + s + "（显示值已舍入）";
    draw();
    check();
  }

  [stock, vol, days].forEach(input => input.addEventListener("input", update));
  quote.addEventListener("input", check);
  buttons.forEach((b, i) => b.addEventListener("click", () => { choice = i; draw(); }));
  host.querySelectorAll(".h14-presets button").forEach((b, i) => b.addEventListener("click", () => {
    [stock.value, vol.value, days.value] = [[100, 20, 365], [100, 20, 1], [100, 0, 365], [100, 20, 0]][i];
    if (i === 0) { choice = 0; quote.value = "10.450584"; }
    update();
  }));
  host.querySelectorAll(".h14-quote button").forEach((b, i) => b.addEventListener("click", () => {
    quote.value = [current.price, current.lower, s + 1][i];
    check();
  }));
  update();
  new ResizeObserver(draw).observe(priceGraph);
});
