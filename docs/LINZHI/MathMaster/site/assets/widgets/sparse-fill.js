// B05：星形图的符号 Cholesky。标号 1 在中心，原图五条边。
MM.widget("sparse-fill", (host) => {
  const presets = [[1,2,3,4,5,6], [2,3,1,4,5,6], [2,3,4,5,6,1]];
  let order = presets[0].slice(), selected = -1;
  host.innerHTML = `<div class="presets">
      <button type="button">中心最先</button><button type="button">中心第三</button><button type="button">中心最后</button>
    </div>
    <small>依次选两个编号，互换它们的消元顺序。</small>
    <div class="sf-order">${'<button type="button"></button>'.repeat(6)}</div>
    <div class="sf-view"><svg viewBox="0 0 260 242" role="img" aria-label="星形图。虚线表示新添的边"></svg>
    <div><small>整次分解的新增边数</small><strong></strong>
    <div class="sf-count"></div><div class="sf-tree"></div></div></div>
    <div class="b-controls"><label>已消去 <input type="range" min="0" max="6" value="1"><output></output></label></div>
    <div class="b-readout"></div>`;
  const buttons = host.querySelectorAll(".presets button"), items = host.querySelectorAll(".sf-order button");
  const slider = host.querySelector("input"), svg = host.querySelector("svg"), note = host.querySelector(".b-readout");
  const point = (i) => {
    const a = (i - 2) * 2 * Math.PI / 5;
    return i === 1 ? [130,126] : [130+112*Math.sin(a),126-102*Math.cos(a)];
  };
  function render() {
    const stage = Number(slider.value), edges = [], tree = [], added = [];
    for (let i = 2; i <= 6; i++) edges.push([1, i, 0]);
    const adjacent = (i,j) => edges.some(([a,b]) => (a === i && b === j) || (b === i && a === j));
    order.forEach((v,d) => {
      const neighbors = order.slice(d+1).filter((u) => adjacent(u,v));
      if (neighbors.length) tree.push(`${v}→${neighbors[0]}`);
      let count = 0;
      neighbors.forEach((x,i) => neighbors.slice(i+1).forEach((y) => {
        if (!adjacent(x,y)) { edges.push([x,y,d+1]); count++; }
      }));
      added.push(count);
    });
    const removed = order.slice(0,stage);
    const attr = (i) => removed.includes(i) ? "sf-gone" : i === order[stage] ? "sf-next" : "";
    svg.replaceChildren();
    for (const [a,b,d] of edges) {
      if (d > stage) continue;
      const [x1,y1] = point(a), [x2,y2] = point(b);
      MM.svg("line", { x1,y1,x2,y2, class: (d ? "sf-fill" : "sf-edge") + (removed.includes(a) || removed.includes(b) ? " sf-gone" : "") }, svg);
    }
    for (const i of order) {
      const [x,y] = point(i);
      const g = MM.svg("g", {class: attr(i)}, svg);
      MM.svg("circle", {cx:x,cy:y,r:17},g);
      MM.svg("text", {x,y:y+5,"text-anchor":"middle"},g).textContent = i;
    }
    buttons.forEach((b,i) => b.setAttribute("aria-pressed", presets[i].join() === order.join()));
    items.forEach((b,i) => {
      b.textContent = order[i]; b.setAttribute("aria-pressed", selected === i);
      b.setAttribute("aria-label", `第 ${i+1} 个消去节点 ${order[i]}`);
    });
    host.querySelector("output").textContent = stage + " / 6";
    host.querySelector("strong").textContent = edges.length - 5;
    host.querySelector(".sf-count").textContent = `L 共 ${6+edges.length} 个非零位置（含对角线）`;
    host.querySelector(".sf-tree").textContent = "消元树（子→父） " + tree.join("，");
    note.textContent = (stage ? `刚消去节点 ${order[stage-1]}，新增 ${added[stage-1]} 条边。` : "原图有 5 条边。")
      + `到这一步累计新增 ${edges.filter((e) => e[2] && e[2] <= stage).length} 条。`
      + (stage < 6 ? `接下来消去节点 ${order[stage]}。` : "消元结束。");
  }
  buttons.forEach((b,i) => b.addEventListener("click", () => {
    order = presets[i].slice(); selected = -1; slider.value = order.indexOf(1)+1; render();
  }));
  items.forEach((b,i) => b.addEventListener("click", () => {
    if (selected < 0) selected = i;
    else { [order[selected],order[i]] = [order[i],order[selected]]; selected = -1; slider.value = order.indexOf(1)+1; }
    render();
  }));
  slider.addEventListener("input",render);
  render();
});
