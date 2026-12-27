// F07 两条路线分开计算。位置、位移与标量采用不同的输出作用。
MM.widget("f-action-paths", host => {
  host.innerHTML = [
    '<div class="presets f07-types" role="group" aria-label="选择输出类型">',
    ...["质心", "位移", "离散程度", "固定偏移"].map(s => '<button type="button">' + s + '</button>'),
    '</div><div class="f07-knobs">',
    '<label>旋转角<input type="range" min="-180" max="180" step="5" value="90"><output></output></label>',
    '<label>水平平移<input type="range" min="-1" max="1" step=".25" value="1"><output></output></label>',
    '<label>竖直平移<input type="range" min="-1" max="1" step=".25" value="0"><output></output></label>',
    '</div><div class="presets f07-transforms">',
    '<button type="button">只平移</button><button type="button">旋转半圈</button><button type="button">还原例 1</button>',
    '</div><div class="planes f07-pair"></div><div class="f07-status" role="status"></div>'
  ].join("");
  const [theta, tx, ty] = host.querySelectorAll("input");
  const outputs = host.querySelectorAll("output");
  const types = host.querySelectorAll(".f07-types button");
  const initial = [[0, 0], [2, 0], [1, 1.5]];
  const identity = [1, 0, 0, 1];
  const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const diff = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const center = pts => pts.reduce(plus).map(v => v / pts.length);
  const formatted = value => Array.isArray(value) ? MM.vector(value) : MM.number(value);
  let type = 0;

  function predict(pts) {
    const m = center(pts);
    if (type === 0) return m;
    if (type === 1) return diff(m, pts[0]);
    if (type === 2) return pts.reduce((s, p) => s + Math.hypot(...diff(p, m)) ** 2, 0);
    return plus(m, [1, 0]);
  }
  function makePlot(title, solid) {
    const p = MM.plane(host.querySelector(".f07-pair"), title, title);
    p.setGrid(identity);
    const color = solid ? "var(--g)" : "var(--orange)";
    const dot = (q, point, r, fill, stroke) => MM.svg("circle", {
      cx: point[0] * MM.UNIT, cy: -point[1] * MM.UNIT, r, fill, stroke, "stroke-width": 2.5
    }, q);
    MM.svg("path", { d: MM.path(initial) + "Z", fill: "none", stroke: "var(--mut)",
      "stroke-dasharray": "6 5", "stroke-width": 1.6 }, p.root);
    const cloud = MM.svg("g", {}, p.root);
    const value = document.createElement("b");
    p.root.parentElement.append(value);
    return (pts, result) => {
      cloud.replaceChildren();
      const m = center(pts);
      MM.svg("path", { d: MM.path(pts) + "Z", fill: "var(--c1)", "fill-opacity": .08,
        stroke: "var(--c1)", "stroke-width": 2.3 }, cloud);
      pts.forEach((v, i) => dot(cloud, v, i === 0 ? 6 : 4, "var(--c1)", "var(--surface)"));
      if (type === 1) {
        MM.arrow(cloud, color, 4)(plus(pts[0], result), pts[0]);
      } else if (type === 2) {
        pts.forEach(v => MM.svg("path", { d: MM.path([m, v]), stroke: color, "stroke-width": 2.6 }, cloud));
        dot(cloud, m, 4, color, color);
      } else {
        if (type === 3) {
          dot(cloud, m, 3.5, color, color);
          MM.arrow(cloud, color, 2.5)(result, m);
        }
        dot(cloud, result, 7, solid ? color : "var(--surface)", color);
      }
      value.textContent = (solid ? "F(gX) = " : "g · F(X) = ") + formatted(result);
      p.root.setAttribute("aria-label", title + "，" + value.textContent);
    };
  }
  const left = makePlot("先变换三点，再计算", true);
  const right = makePlot("先计算，再变换输出", false);
  function draw() {
    types.forEach((b, i) => b.setAttribute("aria-pressed", String(i === type)));
    [theta, tx, ty].forEach((k, i) => outputs[i].textContent = MM.number(+k.value) + (i ? "" : "°"));
    const r = +theta.value * Math.PI / 180;
    const c = Math.cos(r), s = Math.sin(r);
    const rotate = v => MM.apply([c, -s, s, c], v);
    const move = v => plus(rotate(v), [+tx.value, +ty.value]);
    const original = predict(initial), moved = initial.map(move);
    const a = predict(moved);
    const b = type === 2 ? original : type === 1 ? rotate(original) : move(original);
    left(moved, a);
    right(moved, b);
    const error = type === 2 ? Math.abs(a - b) : Math.hypot(...diff(a, b));
    const explanation = [
      "质心是位置。旋转后还要加上平移量。",
      "箭头由第一点指向质心。两端都平移，差向量只受旋转影响。",
      "三条线段的长度平方和不变。右图只把线段一起搬走。",
      error < 1e-10 ? "纯平移检不出固定偏移的问题。试着旋转半圈。"
        : "左图在新质心右移 1，右图把偏移也旋转了。"
    ][type];
    host.querySelector(".f07-status").textContent =
      "原输出 " + formatted(original) + "，两路误差 " + MM.number(error, 5) + "。" + explanation;
  }
  types.forEach((b, i) => b.addEventListener("click", () => { type = i; draw(); }));
  host.querySelectorAll(".f07-transforms button").forEach((b, i) => b.addEventListener("click", () => {
    theta.value = [0, 180, 90][i];
    tx.value = i === 1 ? 0 : 1;
    ty.value = 0;
    if (i === 2) type = 0;
    draw();
  }));
  [theta, tx, ty].forEach(k => k.addEventListener("input", draw));
  draw();
});
