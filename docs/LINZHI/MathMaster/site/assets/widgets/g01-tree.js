// G01 先把完整情景按已观察的前缀分组，再在每个单元内归一化。
MM.widget("g01-tree", host => {
  const paths = ["UU", "UD", "DU", "DD"];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="揭示的信息">
      <button type="button">还没看</button><button type="button">看第一抛</button><button type="button">看两抛</button>
    </div>
    <div class="g-row">
      <label>完整情景<select>${paths.map(s => `<option>${s}</option>`).join("")}</select></label>
      <label>预测目标<select><option>正面总数</option><option>两次相同</option></select></label>
    </div>
    <div class="g-adjust">
      <label>正面概率 p<input type="range" min="1" max="9" value="5" step="1"><output></output></label>
    </div>
    <figure class="g-plot">
      <figcaption>节点内为预测值 · 绿底为当前单元</figcaption>
      <svg viewBox="0 0 320 226" role="img" aria-label="按揭示程度分组的二次投掷情景树"></svg>
      <div class="g-key"><span><i></i>已观察</span><span><i class="g-orange"></i>仍可能发生</span></div>
    </figure>
    <dl class="g-stats">
      <div><dt>当前单元概率</dt><dd></dd></div>
      <div><dt>当前预测</dt><dd></dd></div>
      <div><dt>单元内条件方差</dt><dd></dd></div>
      <div><dt>全树均方误差</dt><dd></dd></div>
    </dl>
    <div class="g-info" aria-live="polite"></div>`;
  const [scenario, target] = host.querySelectorAll("select");
  const buttons = host.querySelectorAll("button");
  const slider = host.querySelector("input"), graph = host.querySelector("svg");
  let time = 1;
  scenario.value = "UD";
  const fmt = v => MM.number(v, 4);
  const put = (x, y, text, fill = "var(--mut)") => {
    const node = MM.svg("text", {x, y, fill, "text-anchor": "middle"}, graph);
    node.style.fontSize = "15px";
    node.textContent = text;
  };
  const point = s => {
    if (!s) return [45, 122];
    if (s.length === 1) return [151, s === "U" ? 74 : 170];
    return [268, 50 + 48 * paths.indexOf(s)];
  };
  function render() {
    const p = Number(slider.value) / 10;
    const seen = scenario.value.slice(0, time);
    const leaves = paths.map(s => {
      const heads = Number(s[0] === "U") + Number(s[1] === "U");
      const x = target.selectedIndex ? Number(s[0] === s[1]) : heads;
      return {s, x, prob: p ** heads * (1 - p) ** (2 - heads)};
    });
    function cell(prefix) {
      const items = leaves.filter(t => t.s.startsWith(prefix));
      const mass = items.reduce((a, t) => a + t.prob, 0);
      const mean = items.reduce((a, t) => a + t.prob * t.x, 0) / mass;
      const variance = items.reduce((a, t) => a + t.prob * (t.x - mean) ** 2, 0) / mass;
      return {items, mass, mean, variance};
    }
    const current = cell(seen);
    const nodes = ["", "U", "D", ...paths];
    let risk = 0;
    graph.replaceChildren();
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === time));
    host.querySelector("output").textContent = fmt(p);
    slider.setAttribute("aria-valuetext", fmt(p));
    put(45, 18, "未看");
    put(151, 18, "第一抛");
    put(268, 18, "两抛");
    for (const s of nodes.slice(1)) {
      const [x1, y1] = point(s.slice(0, -1)), [x2, y2] = point(s);
      const known = seen.startsWith(s), possible = s.startsWith(seen);
      const stroke = known ? "var(--g)" : possible ? "var(--c2)" : "var(--axis)";
      MM.svg("line", {x1, y1, x2, y2, stroke, "stroke-width": known ? 3 : 1.8,
        "stroke-dasharray": !known && possible ? "5 3" : "none"}, graph);
    }
    for (const s of nodes) {
      const {mean, mass, variance} = cell(s);
      if (s.length === time) risk += mass * variance;
      const on = s === seen, inCell = s.startsWith(seen);
      const [x, y] = point(s);
      MM.svg("rect", {x: x - 43, y: y - 17, width: 86, height: 34, rx: 10,
        stroke: on ? "var(--g)" : inCell ? "var(--c2)" : "var(--axis)",
        fill: on ? "var(--g)" : inCell ? "var(--tan)" : "var(--surface)"}, graph);
      put(x, y + 5, (s ? s + "   " : "") + fmt(mean), on ? "var(--on-g)" : "var(--ink)");
    }
    const stats = [current.mass, current.mean, current.variance, risk];
    host.querySelectorAll("dd").forEach((dd, j) => { dd.textContent = fmt(stats[j]); });
    const group = current.items.map(t => t.s).join("、");
    const sum = current.items.map(t => fmt(t.prob / current.mass) + " × " + t.x).join(" + ");
    host.querySelector(".g-info").textContent =
      `当前单元含 ${group}。用条件权重乘各自的目标值，得到 ${sum} = ${fmt(current.mean)}。全树均方误差按同一时刻各单元的概率加权。`;
  }
  buttons.forEach((b, i) => b.addEventListener("click", () => { time = i; render(); }));
  [target, scenario].forEach(select => select.addEventListener("change", render));
  slider.addEventListener("input", render);
  render();
});
