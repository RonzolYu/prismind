// G02 用同一条完整序列比较不同离场规则。提前离场也保留剩下各轮的概率权重。
MM.widget("g02-game", host => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="下注策略">
      <button type="button">每轮一注</button><button type="button">跟上一轮</button>
      <button type="button">输后加倍</button><button type="button">偷看本轮</button>
    </div>
    <div class="g-row">
      <label>离场<select><option>到 ±2 分</option><option>赢到 1 分</option><option>到期才停</option></select></label>
      <label>样本量<select><option>64</option><option selected>512</option><option>4096</option></select></label>
      <label>种子<select><option>17</option><option>43</option><option>109</option></select></label>
    </div>
    <div class="g-adjust">
      <label>轮数上限 N<input type="range" min="1" max="12" value="10"><output></output></label>
    </div>
    <div class="g-pair">
      <figure class="g-plot">
        <figcaption>离场得分的概率分布</figcaption>
        <svg viewBox="0 0 320 202" role="img" aria-label="终值的精确概率与抽样频率"></svg>
        <div class="g-key"><span><i></i>精确概率</span><span><i class="g-orange"></i>抽样频率</span></div>
      </figure>
      <figure class="g-plot">
        <figcaption>首条样本的累计得分</figcaption>
        <svg viewBox="0 0 320 202" role="img" aria-label="单条路径的累计收益与离场时刻"></svg>
        <div class="g-key"><span><i class="g-blue"></i>参与</span><span><i class="g-orange"></i>已离场</span></div>
      </figure>
    </div>
    <div class="g-adjust">
      <label>查得分<select aria-label="查看某一得分的概率"></select></label>
      <span></span>
    </div>
    <dl class="g-stats">
      <div><dt>精确均值</dt><dd></dd></div>
      <div><dt>精确胜率</dt><dd></dd></div>
      <div><dt>抽样均值</dt><dd></dd></div>
      <div><dt>均值的标准误</dt><dd></dd></div>
    </dl>
    <div class="g-info" aria-live="polite"></div>`;
  const buttons = host.querySelectorAll("button"), horizon = host.querySelector("input");
  const [stop, size, seed, inspect] = host.querySelectorAll("select");
  const [dist, path] = host.querySelectorAll("svg");
  const info = host.querySelector(".g-info"), detail = host.querySelector(".g-adjust span");
  let strategy = 0;
  // Mulberry32 每次给出一个 32 位字，最低的 N 位依次代表本路径的 N 次投掷。
  function wordSource(value) {
    return () => {
      let a = value = (value + 0x6d2b79f5) | 0;
      a = Math.imul(a ^ a >>> 15, a | 1);
      a ^= a + Math.imul(a ^ a >>> 7, a | 61);
      return (a ^ a >>> 14) >>> 0;
    };
  }
  function game(word, n, rule) {
    let gain = 0, stake = 1;
    const history = [0];
    for (let k = 0; k < n; k++) {
      const sign = (word >>> k) & 1 ? 1 : -1;
      gain += strategy === 3 ? sign * sign : stake * sign;
      history.push(gain);
      if ((rule === 0 && Math.abs(gain) >= 2) || (rule === 1 && gain >= 1)) break;
      if (strategy === 1) stake = sign;
      if (strategy === 2) stake = sign < 0 ? 2 : 1;
    }
    return history;
  }
  const fmt = n => MM.number(n, 4);
  const percent = x => MM.number(x * 100, 4) + "%";
  function label(svg, x, y, s, anchor = "middle") {
    MM.svg("text", {x, y, "text-anchor": anchor}, svg).textContent = s;
  }
  function line(svg, x1, y1, x2, y2, color = "grid", width = 1) {
    MM.svg("line", {x1, y1, x2, y2, stroke: `var(--${color})`, "stroke-width": width}, svg);
  }
  function massPlot(data, total, m) {
    dist.replaceChildren();
    const points = [...data.keys()].sort((a,b) => a-b);
    const lo = points[0], hi = points.at(-1), span = hi - lo;
    const x = g => span ? 57 + (g-lo) * 237 / span : 175;
    const barWidth = Math.min(23, 180 / (span || 1));
    const peak = Math.max(...Array.from(data.values(), t => Math.max(t.count/total, t.observed/m)));
    const cap = Math.min(1, Math.ceil(peak * 10) / 10);
    const y = p => 169 - 144 * p / cap;
    for (const p of [0, cap/2, cap]) {
      label(dist, 41, y(p) + 4, percent(p), "end");
      line(dist, 45, y(p), 309, y(p));
    }
    for (const [g, t] of data) {
      const top = y(t.count / total);
      MM.svg("rect", {x: x(g) - barWidth/2, y: top, width: barWidth, height: 169-top, fill: "var(--g)", opacity: .8}, dist);
      line(dist, x(g) - barWidth * .62, y(t.observed / m), x(g) + barWidth * .62, y(t.observed / m), "c2", 3);
    }
    const stride = Math.max(1, Math.ceil(span/6));
    for (let i = lo; i <= hi; i += stride) {
      if (i === hi || x(hi) - x(i) >= 30) label(dist, x(i), 190, i);
    }
    if (span % stride) label(dist, x(hi), 190, hi);
    const saved = Number(inspect.value);
    inspect.replaceChildren(...points.map(g => new Option(String(g), String(g))));
    inspect.value = String(data.has(saved) ? saved : lo);
    const marker = MM.svg("path", {fill: "var(--ink)"}, dist);
    inspect.onchange = () => {
      const g = Number(inspect.value), t = data.get(g);
      marker.setAttribute("d", `M${x(g)} 172l-5 6h10z`);
      detail.textContent = `精确 ${percent(t.count/total)}，抽样 ${t.observed}/${m}`;
    };
    inspect.onchange();
  }
  function pathPlot(history, n) {
    path.replaceChildren();
    const end = history.length - 1;
    const lo = Math.min(-1, ...history), hi = Math.max(1, ...history);
    const x = k => 35 + 260*k/n, y = g => 161 - 132*(g-lo)/(hi-lo);
    for (const g of [lo, 0, hi]) {
      line(path, 35, y(g), 295, y(g), g ? "grid" : "axis");
      label(path, 27, y(g) + 4, g, "end");
    }
    label(path, 35, 190, "0");
    label(path, 295, 190, `${n} 轮`);
    if (x(n) - x(end) > 32) label(path, x(end), 190, end);
    for (let k = 1; k <= end; k++) {
      line(path, x(k-1), y(history[k-1]), x(k), y(history[k]), "c1", 2.5);
    }
    line(path, x(end), y(history[end]), x(n), y(history[end]), "c2", 2.5);
    history.forEach((g,k) => MM.svg("circle", {cx: x(k), cy: y(g), r: k === end ? 5 : 3,
      fill: k === end ? "var(--c2)" : "var(--c1)"}, path));
    label(path, 162, 15, `第 ${end} 轮离场 · ${history[end]} 分`);
  }
  function render() {
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === strategy));
    const n = Number(horizon.value), m = Number(size.value), total = 2 ** n;
    host.querySelector("output").textContent = n;
    const data = new Map();
    let sum = 0, sumSq = 0, wins = 0;
    for (let word = 0; word < total; word++) {
      const g = game(word, n, stop.selectedIndex).at(-1);
      if (!data.has(g)) data.set(g, {count: 0, observed: 0});
      data.get(g).count++;
      sum += g;
      sumSq += g*g;
      if (g > 0) wins++;
    }
    const next = wordSource(Number(seed.value));
    let observedSum = 0;
    for (let i = 0; i < m; i++) {
      const history = game(next(), n, stop.selectedIndex), g = history.at(-1);
      if (!i) pathPlot(history, n);
      data.get(g).observed++;
      observedSum += g;
    }
    massPlot(data, total, m);
    const mean = sum / total, meanMC = observedSum / m;
    const se = Math.sqrt((sumSq / total - mean*mean) / m);
    const stats = [fmt(mean), percent(wins/total), fmt(meanMC), fmt(se)];
    host.querySelectorAll("dd").forEach((dd, i) => { dd.textContent = stats[i]; });
    info.classList.toggle("g-warn", strategy === 3);
    info.textContent = strategy === 3
      ? "偷看本轮才能押中每次结果。离场得分固定，抽样标准误为零。这份收益用到了未来信息。"
      : `枚举 ${total} 条路径，平均得分为零。本批样本均值与零相差 ${MM.number(Math.abs(meanMC)/se, 2)} 个标准误。提高胜率也可能加重亏损。`;
  }
  buttons.forEach((b, i) => b.addEventListener("click", () => { strategy = i; render(); }));
  [stop, size, seed].forEach(s => s.addEventListener("change", render));
  horizon.addEventListener("input", render);
  render();
});
