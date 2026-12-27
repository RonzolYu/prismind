// H03　融资买入市值 100 的股票。每个跌幅都是从同一起点出发的单次检查。
MM.widget("h03-margin", host => {
  const cases = [
    ["例 3", 2.5, 25, 25],
    ["刚好达标", 2.5, 20, 25],
    ["跌穿本金", 4, 35, 20],
    ["无借款", 1, 35, 20]
  ];
  const fields = [
    ["初始杠杆", 1, 4, 0.1, " 倍"],
    ["股价跌幅", -20, 100, 1, "%"],
    ["维持比例", 10, 25, 1, "%"]
  ];
  const titles = ["持股市值", "账户权益", "权益收益率", "权益占比", "直接还债需", "留作抵押需"];
  host.innerHTML = '<div class="presets" role="group" aria-label="融资情形">' +
    cases.map(([name]) => '<button type="button">' + name + '</button>').join("") +
    '</div><div class="h03-controls">' +
    fields.map(([title, min, max, step], i) =>
      '<label>' + title + '<output></output><input type="range" aria-label="' + title +
      '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + cases[0][i+1] + '"></label>'
    ).join("") +
    '</div><div class="h03-start"></div>' +
    '<div class="h03-view"><figure><figcaption>不同跌幅下的账户金额（元）</figcaption>' +
    '<svg viewBox="0 0 320 220" role="img"></svg>' +
    '<div class="h03-key"><span>账户权益</span><span>最低要求</span><span>缺口</span></div></figure>' +
    '<dl class="h03-values">' +
    titles.map(title => '<div><dt>' + title + '</dt><dd></dd></div>').join("") +
    '</dl></div><div class="h03-result" role="status"></div>';

  const sliders = [...host.querySelectorAll("input")], labels = host.querySelectorAll("output");
  const buttons = host.querySelectorAll("button"), svg = host.querySelector("svg");
  const start = host.querySelector(".h03-start"), result = host.querySelector(".h03-result");
  const numbers = host.querySelectorAll("dd");
  const fmt = value => MM.number(value, 3), pct = value => fmt(value) + "%";
  const line = (d, stroke, width=1, dash="none") => MM.svg("path",
    {d, stroke, fill:"none", "stroke-width":width, "stroke-dasharray":dash}, svg);
  const text = (x, y, label, align="middle") =>
    MM.svg("text", {x, y, "text-anchor":align}, svg).textContent = label;

  function draw(debt, m, drop, boundary) {
    svg.replaceChildren();
    const x = d => 42 + 262*(d+20)/120, y = v => 14 + (120-v)*0.78;
    const equity = d => 100-d-debt, floor = d => (100-d)*m;
    // 两条线的交点以右，竖直间距等于直接还款的缺口。
    MM.svg("polygon", {
      points: [[x(boundary),y(floor(boundary))],[x(100),y(0)],[x(100),y(-debt)]].join(" "),
      fill:"var(--tan)"
    }, svg);
    for (const v of [-80,-40,0,40,80,120]) {
      line("M42 " + y(v) + "H304", v ? "var(--grid)" : "var(--axis)");
      text(35, y(v)+4, fmt(v), "end");
    }
    for (const d of [-20,0,20,40,60,80,100]) {
      line("M" + x(d) + " 14V170", d ? "var(--grid)" : "var(--axis)");
      text(x(d), 188, fmt(d));
    }
    text(173, 212, "跌幅（%，负值表示上涨）");
    line("M" + x(drop) + " 8V172", "var(--mut)", 1.4, "3 3");
    const plot = (fn, color, dash, radius) => {
      line("M42 " + y(fn(-20)) + "L304 " + y(fn(100)), color, 2.5, dash);
      MM.svg("circle", {cx:x(drop), cy:y(fn(drop)), r:radius, fill:color,
        stroke:"var(--surface)", "stroke-width":1.2}, svg);
    };
    plot(floor, "var(--orange)", "6 3", 6);
    plot(equity, "var(--g)", "none", 3.8);
    svg.setAttribute("aria-label", "股价跌幅 " + pct(drop) + "，账户权益 " +
      fmt(equity(drop)) + " 元，最低要求 " + fmt(floor(drop)) + " 元。");
  }

  function update() {
    const values = sliders.map(input => Number(input.value));
    const [leverage, drop, margin] = values, m = margin / 100;
    values.forEach((v, i) => {
      labels[i].textContent = fmt(v) + fields[i][4];
      sliders[i].setAttribute("aria-valuetext", i === 1 && v < 0 ? "上涨 " + pct(-v) : labels[i].textContent);
    });
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", values.every((v, j) => v === cases[i][j+1])));
    const initial = 100 / leverage, debt = 100 - initial, value = 100 - drop;
    const equity = value - debt, boundary = 100 - debt / (1-m);
    // 滑块按整数百分数步进，先消除临界点的浮点舍入误差。
    const delta = m * value - equity, equal = Math.abs(delta) < 1e-10;
    const gap = equal ? 0 : Math.max(0, delta);
    start.textContent = "期初市值 100 元，其中自有 " + fmt(initial) + " 元，借款 " + fmt(debt) + " 元。";
    const atZero = value === 0;
    const entries = [fmt(value), fmt(equity), pct(-leverage*drop), atZero ? "无定义" : pct(100*equity/value),
      fmt(gap), fmt(gap/(1-m))];
    entries.forEach((v,i) => numbers[i].textContent = v);
    result.dataset.shortfall = String(gap > 0);
    if (atZero) {
      result.textContent = debt === 0 ? "股票市值归零，本金全部损失。没有借款，无需追加。" :
        "股票市值归零，比例无定义。直接偿清全部欠款需 " + fmt(debt) +
        " 元，账户随即结清。若保留借款并补现金作抵押，需 " + fmt(gap/(1-m)) + " 元。";
    } else if (debt === 0) {
      result.textContent = "没有借款，市值为正时权益比例始终为 100%，无需追加。";
    } else {
      result.textContent = (equal ? "恰好达标，无需追加。" : gap > 0 ?
        "触发追加，权益缺口 " + fmt(gap) + " 元。" : "无需追加，权益高于最低要求 " + fmt(-delta) + " 元。") +
        "临界跌幅 " + pct(boundary) + "，超过才触发。权益在跌幅 " + pct(initial) + " 时归零。";
    }
    draw(debt, m, drop, boundary);
  }

  sliders.forEach(slider => slider.addEventListener("input", update));
  buttons.forEach((button, i) => button.addEventListener("click", () => {
    sliders.forEach((slider, j) => slider.value = cases[i][j+1]);
    update();
  }));
  update();
});
