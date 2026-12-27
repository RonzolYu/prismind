// G03 以细游走的首次出界方向关联各帧。另一组 1024 条游走单独估计终点概率。
MM.widget("g03-walk", host => {
  const levels = [4, 16, 64, 256, 1024, 4096], fine = levels.at(-1), samples = 1024;
  host.innerHTML = `
    <div class="g-row">
      <label>种子<select><option selected>43</option><option>17</option><option>109</option></select></label>
      <label><input type="checkbox" checked>叠看 4096 步的折线</label>
    </div>
    <div class="g-pair">
      <figure class="g-plot">
        <figcaption>一条插值游走 · 横轴为年</figcaption>
        <svg viewBox="0 0 320 220" role="img" aria-label="一条缩放后的随机游走与最细游走对照"></svg>
        <div class="g-key"><span><i></i>当前折线</span><span><i class="g-blue"></i>最细折线</span></div>
      </figure>
      <figure class="g-plot">
        <figcaption>终点不超过 x 的概率</figcaption>
        <svg viewBox="0 0 320 220" role="img" aria-label="终点的二项累积分布和标准正态分布函数"></svg>
        <div class="g-key"><span><i></i>二项分布</span><span><i class="g-orange"></i>正态极限</span></div>
      </figure>
    </div>
    <dl class="g-stats">
      <div><dt>步数 n</dt><dd></dd></div>
      <div><dt>步幅 1/√n</dt><dd></dd></div>
      <div><dt>模拟折线终点</dt><dd></dd></div>
      <div><dt>理论年方差</dt><dd>1</dd></div>
      <div><dt>终点 ≤ 0 的概率</dt><dd></dd></div>
      <div><dt>抽样频率（1024 条）</dt><dd></dd></div>
      <div><dt>频率的标准误</dt><dd></dd></div>
    </dl>
    <div class="g-info"></div>`;
  const seed = host.querySelector("select"), overlay = host.querySelector("input");
  const [walk, cdf] = host.querySelectorAll("svg");
  const info = host.querySelector(".g-info");
  const stats = host.querySelectorAll("dd");
  const fmt = x => MM.number(x, 5);
  // Mulberry32。从同一初始状态重新读方向，保证任意顺序跳转帧的结果一致。
  function signs(value) {
    return () => {
      let a = value = (value + 0x6d2b79f5) | 0;
      a = Math.imul(a ^ a >>> 15, a | 1);
      a ^= a + Math.imul(a ^ a >>> 7, a | 61);
      return ((a ^ a >>> 14) >>> 0) < 0x80000000 ? 1 : -1;
    };
  }
  function linkedWalk(n) {
    const step = signs(Number(seed.value)), stride = Math.sqrt(fine / n);
    const heights = [0];
    let x = 0;
    for (let k = 1; k <= n; k++) {
      const last = x;
      while (Math.abs(x - last) < stride) x += step();
      heights.push(x / Math.sqrt(fine));
    }
    return heights;
  }
  function counts() {
    const step = signs(Number(seed.value));
    // 选项中展示折线最长用 8040 个正负号，跨过这部分再抽样。
    for (let i = 0; i < 16384; i++) step();
    const hits = levels.map(() => 0);
    for (let i = 0; i < samples; i++) {
      let x = 0, used = 0;
      levels.forEach((n, j) => {
        for (; used < n; used++) x += step();
        if (x <= 0) hits[j]++;
      });
    }
    return hits;
  }
  const X = t => 38 + 264*t, Y = u => 182 - 158*u;
  const px = x => X((x + 3)/6);
  function label(svg, x, y, text, anchor = "middle") {
    MM.svg("text", {x, y, "text-anchor": anchor}, svg).textContent = text;
  }
  function grid(svg, xticks, yticks) {
    for (const [x, v] of xticks) {
      MM.svg("path", {d: `M${x} 24V182`, stroke: "var(--grid)"}, svg);
      label(svg, x, 204, v);
    }
    for (const [y, v] of yticks) {
      MM.svg("path", {d: `M38 ${y}H302`, stroke: v ? "var(--grid)" : "var(--axis)"}, svg);
      label(svg, 32, y+4, v, "end");
    }
  }
  const point = (x,y) => x.toFixed(2) + " " + y.toFixed(2);
  function curve(svg, d, color, thickness, extra = {}) {
    return MM.svg("path", {d, fill: "none", stroke: `var(--${color})`,
      "stroke-width": thickness, "stroke-linejoin": "round", ...extra}, svg);
  }
  // 以 0 为中心用梯形法积分标准正态密度，步长 0.01。
  function normalPath() {
    const phi = x => Math.exp(-x*x/2) / Math.sqrt(2*Math.PI);
    const c = [.5];
    for (let i = 1; i <= 300; i++) c.push(c[i-1] + .005*(phi((i-1)/100) + phi(i/100)));
    return "M" + Array.from({length: 601}, (_, k) => {
      const j = k-300;
      return point(px(j/100), Y(j < 0 ? 1-c[-j] : c[j]));
    }).join("L");
  }
  // 从中心项向外递推，避免直接算阶乘或 2^4096。
  function binomial(n) {
    const m = n/2, mass = new Float64Array(n+1);
    mass[m] = 1;
    for (let j = 1; j <= m; j++) mass[m] *= (2*j-1)/(2*j);
    for (let j = 1; j <= m; j++) mass[m-j] = mass[m+j] = mass[m+j-1]*(m-j+1)/(m+j);
    let d = "", u = 0;
    for (let k = 0; k <= n; k++) {
      const x = (2*k-n)/Math.sqrt(n);
      if (x > 3) break;
      if (x >= -3) {
        if (!d) d = "M" + point(px(-3), Y(u));
        d += "H" + px(x).toFixed(2) + "V" + Y(u+mass[k]).toFixed(2);
      }
      u += mass[k];
    }
    return {d: d+"H302", prob: .5 + mass[m]/2};
  }
  const normal = normalPath(), laws = levels.map(binomial);
  let paths, hits, yRange, frame;
  function generate() {
    paths = levels.map(linkedWalk);
    hits = counts();
    yRange = Math.ceil(Math.max(...paths.flat().map(Math.abs)));
  }
  function drawWalk() {
    walk.replaceChildren();
    const y = h => Y(.5+h/(2*yRange));
    grid(walk, [0,.25,.5,.75,1].map(t => [X(t),t]),
      [-1,-.5,0,.5,1].map(a => [y(a*yRange), a*yRange]));
    const line = h => "M" + h.map((v,k) => point(X(k/(h.length-1)), y(v))).join("L");
    if (overlay.checked) curve(walk, line(paths.at(-1)), "c1", 1.1, {opacity: .48});
    const h = paths[frame];
    curve(walk, line(h), "g", h.length > 257 ? 1.5 : 2.4);
    MM.svg("circle", {cx: X(1), cy: y(h.at(-1)), r: 4, fill: "var(--g)"}, walk);
  }
  function render(i) {
    frame = i;
    drawWalk();
    cdf.replaceChildren();
    grid(cdf, [-3,-2,-1,0,1,2,3].map(x => [px(x),x]), [0,.25,.5,.75,1].map(p => [Y(p),p]));
    const {d, prob} = laws[i];
    curve(cdf, d, "g", 2);
    curve(cdf, normal, "c2", 2.3, {"stroke-dasharray": "6 4"});
    MM.svg("circle", {cx: px(0), cy: Y(prob), r: 4, fill: "var(--g)"}, cdf);
    const n = levels[i], freq = hits[i]/samples, se = Math.sqrt(prob*(1-prob)/samples);
    [n, 1/Math.sqrt(n), paths[i].at(-1), 1, prob, freq, se].forEach((x,k) => {
      stats[k].textContent = k === 1 || k === 2 ? MM.number(x, 6) : fmt(x);
    });
    info.textContent = `终点不超过零的概率比正态极限 0.5 高 ${fmt(prob - .5)}。本批有 ${hits[i]} 条终点不超过零，抽样频率减去精确概率为 ${fmt(freq - prob)}。`;
  }
  generate();
  const player = MM.steps(host, {count: levels.length, render, label: "扩散缩放", interval: 1550});
  overlay.addEventListener("change", drawWalk);
  seed.addEventListener("change", () => { generate(); player.reset(); });
});
