// A15：用三位二进制数记录一个点是否属于 S、T、U，恰好对应八个区域。
MM.widget("venn", (host) => {
  const sets = [
    { name: "S", label: "已报名", cx: 141, cy: 108, color: "g", tx: 54, ty: 40 },
    { name: "T", label: "数学组", cx: 253, cy: 108, color: "orange", tx: 340, ty: 40 },
    { name: "U", label: "编程组", cx: 197, cy: 196, color: "c1", tx: 290, ty: 269 }
  ];
  const radius = 94;
  const points = [[45, 249], [94, 93], [300, 93], [197, 69], [197, 244], [140, 171], [254, 171], [197, 134]];
  host.innerHTML = `
    <div class="venn-layout">
      <figure>
        <svg viewBox="0 0 394 309" role="img" aria-label="三个相交的圆，点选任意区域或使用成员按钮"></svg>
        <figcaption>绿色底纹表示入选范围，x 标出当前区域</figcaption>
      </figure>
      <div class="venn-data">
        <div class="presets" role="group" aria-label="切换学生 x 的成员关系"></div>
        <div class="venn-values" role="status" aria-atomic="true">
          <b></b>
          <div><span>S ∩ (T ∪ U)</span><strong></strong></div>
          <small></small>
          <div><span>(S ∩ T) ∪ (S ∩ U)</span><strong></strong></div>
          <small></small>
          <p></p>
        </div>
        <div class="venn-actions">
          <button type="button" class="outline">下一区域</button>
          <button type="button" class="outline">重置</button>
          <small></small>
        </div>
      </div>
    </div>`;
  const svg = host.querySelector("svg"), menu = host.querySelector(".presets");
  const defs = MM.svg("defs", {}, svg);
  const id = "venn-" + [...document.querySelectorAll('[data-widget="venn"]')].indexOf(host);
  const rect = { x: 0, y: 0, width: 394, height: 309 };
  const circle = (i, attrs, parent) => MM.svg("circle", {
    cx: sets[i].cx, cy: sets[i].cy, r: radius, ...attrs
  }, parent);
  // 先画 S 与 (T ∪ U) 共同覆盖的部分，再用遮罩单独标出选中区域。
  const clip = MM.svg("clipPath", { id: id + "-s" }, defs);
  circle(0, {}, clip);
  const shade = MM.svg("g", { "clip-path": "url(#" + id + "-s)", fill: "var(--here)" }, svg);
  circle(1, {}, shade);
  circle(2, {}, shade);
  const mask = MM.svg("mask", { id, maskUnits: "userSpaceOnUse", ...rect }, defs);
  const cell = MM.svg("rect", { ...rect, mask: "url(#" + id + ")" }, svg);
  sets.forEach(({ name, tx, ty, color }, i) => {
    circle(i, { fill: "none", stroke: "var(--" + color + ")", "stroke-width": 2.4 }, svg);
    MM.svg("text", { x: tx, y: ty, "text-anchor": "middle", fill: "var(--" + color + ")" }, svg).textContent = name;
  });
  const marker = MM.svg("text", { "text-anchor": "middle", fill: "var(--on-g)" }, svg);
  marker.textContent = "x";
  const panel = host.querySelector(".venn-values");
  const [left, right] = panel.querySelectorAll("strong");
  const [a, b] = panel.querySelectorAll("small");
  const [next, reset] = host.querySelectorAll(".venn-actions button");
  const visited = new Set();
  const truth = value => value ? "真" : "假";
  let current;
  function choose(code) {
    current = code;
    visited.add(code);
    const bits = sets.map((_, i) => Boolean(code & (1 << i)));
    const [s, t, u] = bits, lhs = s && (t || u), rhs = (s && t) || (s && u);
    const selected = sets.filter((_, i) => bits[i]).map(item => item.name);
    mask.replaceChildren();
    MM.svg("rect", { ...rect, fill: "white" }, mask);
    sets.forEach(({ cx, cy }, i) => {
      // 属于该集合时遮住圆外，否则遮住圆内。
      if (bits[i]) {
        const arc = `a${radius} ${radius} 0 1 0`;
        const d = `M0 0H394V309H0Z M${cx - radius} ${cy} ${arc} ${2 * radius} 0 ${arc} ${-2 * radius} 0Z`;
        MM.svg("path", { d, fill: "black", "fill-rule": "evenodd" }, mask);
      } else circle(i, { fill: "black" }, mask);
      menu.children[i].setAttribute("aria-pressed", bits[i]);
    });
    cell.setAttribute("fill", lhs ? "var(--g)" : "var(--orange)");
    marker.setAttribute("x", points[code][0]);
    marker.setAttribute("y", points[code][1] + 7);
    panel.querySelector("b").textContent = selected.length ? "x 属于 " + selected.join("、") : "x 不在三个集合中";
    left.textContent = truth(lhs);
    right.textContent = truth(rhs);
    panel.dataset.accepted = String(lhs);
    a.textContent = `${truth(s)} ∧ (${truth(t)} ∨ ${truth(u)}) = ${truth(s)} ∧ ${truth(t || u)}`;
    b.textContent = `(${truth(s)} ∧ ${truth(t)}) ∨ (${truth(s)} ∧ ${truth(u)}) = ${truth(s && t)} ∨ ${truth(s && u)}`;
    panel.querySelector("p").textContent = !s ? "没有报名。无论参加哪个组，两种筛法都会排除这位同学。"
      : t && u ? "两个组都参加了。集合的并只记录是否入选，同一个人仍只算一次。"
      : lhs ? "已经报名，且参加了" + (t ? "数学组" : "编程组") + "。两种筛法都会保留这位同学。"
      : "虽然报了名，两个组却都没参加。两种筛法都不选。";
    host.querySelector(".venn-actions small").textContent = "已检查 " + visited.size + " / 8";
  }
  sets.forEach(({ name, label }, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = name + " " + label;
    btn.addEventListener("click", () => choose(current ^ (1 << i)));
    menu.append(btn);
  });
  svg.addEventListener("click", event => {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    choose(sets.reduce((bits, { cx, cy }, i) =>
      Math.hypot(p.x - cx, p.y - cy) <= radius ? bits | (1 << i) : bits, 0));
  });
  next.addEventListener("click", () => {
    let code = (current + 1) % 8;
    while (visited.size < 8 && visited.has(code)) code = (code + 1) % 8;
    choose(code);
  });
  reset.addEventListener("click", () => { visited.clear(); choose(5); });
  choose(5);
});
