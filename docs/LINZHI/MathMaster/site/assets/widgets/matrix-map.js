// B01：拖动 2×2 矩阵的两列，看网格与单位圆怎样变形
MM.widget("matrix-map", (host) => {
  const r = Math.sqrt(3) / 2;
  const PRESETS = [
    ["不变", [1, 0, 0, 1]], ["拉伸", [2, 0, 0, 0.5]], ["剪切", [1, 1, 0, 1]], ["旋转", [r, -0.5, 0.5, r]],
    ["反射", [1, 0, 0, -1]], ["对称", [2, 1, 1, 2]], ["压扁", [1, 2, 0.5, 1]],
  ];
  let A = [1.5, -0.5, 0.5, 1.25], x = [1, 1], frame = 0;

  host.innerHTML = `
    <div class="presets" role="group" aria-label="常见矩阵"></div>
    <div class="planes"></div>
    <div class="controls">
      <div class="entry"><i>A</i> = <div class="matrix two">
        <input type="number" step="0.25" aria-label="第 1 行第 1 列"><input type="number" step="0.25" aria-label="第 1 行第 2 列">
        <input type="number" step="0.25" aria-label="第 2 行第 1 列"><input type="number" step="0.25" aria-label="第 2 行第 2 列"></div></div>
      <div class="entry"><i>x</i> = <div class="matrix">
        <input type="number" step="0.25" aria-label="x 的第 1 个分量"><input type="number" step="0.25" aria-label="x 的第 2 个分量"></div></div>
      <label><input type="checkbox">在输出平面标出 x 的方向</label>
    </div>
    <dl class="facts">
      <dt>输出 Ax</dt><dd></dd>
      <dt>面积倍数</dt><dd></dd>
      <dt>圆的最长、最短半轴</dt><dd></dd>
    </dl>
    <p class="say" aria-live="polite"></p>`;

  const inputs = [...host.querySelectorAll('input[type="number"]')];
  const box = host.querySelector('input[type="checkbox"]');
  const [ddOut, ddArea, ddAxes] = host.querySelectorAll("dd");
  const say = host.querySelector(".say");
  const buttons = PRESETS.map(([name, M]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.addEventListener("click", () => glide(M));
    host.querySelector(".presets").append(b);
    return b;
  });

  const planes = host.querySelector(".planes");
  const L = MM.plane(planes, "输入平面", "输入平面，含单位圆与向量 x");
  const R = MM.plane(planes, "输出平面", "输出平面，含变形后的圆与矩阵的两列");
  L.setGrid([1, 0, 0, 1]);
  const long = (p, dash) => MM.svg("path", { fill: "none", stroke: "var(--ink)", "stroke-width": 2, "stroke-dasharray": dash }, p.root);
  const shape = (p) => MM.svg("path", { fill: "var(--c3)", "fill-opacity": 0.13, stroke: "var(--mut)", "stroke-width": 1.5 }, p.root);
  shape(L).setAttribute("d", MM.circlePath([1, 0, 0, 1]));
  const ellipse = shape(R);
  const nullLine = long(L, "7 5"), colLine = long(R, "none");
  const trace = MM.svg("path", { fill: "none", stroke: "var(--mut)", "stroke-width": 1.5, "stroke-dasharray": "3 4" }, R.root);
  const xLine = MM.svg("path", { fill: "none", stroke: "var(--c3)", "stroke-width": 1.5, "stroke-dasharray": "8 5" }, R.root);
  MM.arrow(L.root, "var(--c1)")([1, 0]);
  MM.arrow(L.root, "var(--c2)")([0, 1]);
  const drawX = MM.arrow(L.root, "var(--c3)");
  // Ax 画得粗些并垫在两列下面，共线时三支箭头都看得见
  const drawAx = MM.arrow(R.root, "var(--c3)", 6), draw1 = MM.arrow(R.root, "var(--c1)"), draw2 = MM.arrow(R.root, "var(--c2)");
  MM.tag(L.root, "e₁")([1, 0], 1);
  MM.tag(L.root, "e₂")([0, 1], -1);
  const nullTag = MM.tag(L.root, "零空间", "cn"), colTag = MM.tag(R.root, "列空间", "cn");
  const tagX = MM.tag(L.root, "x"), tag1 = MM.tag(R.root, "a₁"), tag2 = MM.tag(R.root, "a₂"), tagAx = MM.tag(R.root, "Ax");
  const holdX = MM.handle(L, "向量 x", "var(--c3)", (v) => { x = v; draw(); });
  const hold1 = MM.handle(R, "第一列 a₁", "var(--c1)", ([p, q]) => { stop(); A = [p, A[1], q, A[3]]; draw(); });
  const hold2 = MM.handle(R, "第二列 a₂", "var(--c2)", ([p, q]) => { stop(); A = [A[0], p, A[2], q]; draw(); });

  const EPS = 1e-9;
  // 过原点、方向为 v 的直线；标签放在线上靠边处
  const through = (line, tag, v) => {
    const len = v && Math.hypot(...v);
    line.style.display = len > EPS ? "" : "none";
    if (tag) tag.el(len > EPS);
    if (!(len > EPS)) return;
    const u = [v[0] / len, v[1] / len];
    line.setAttribute("d", MM.path([[-6 * u[0], -6 * u[1]], [6 * u[0], 6 * u[1]]]));
    if (tag) tag.put([-2.7 * u[0], -2.7 * u[1]], 1);
  };
  const lineTag = (put, node) => ({ put, el: (on) => { node.style.display = on ? "" : "none"; } });
  const nodes = (p, text) => [...p.root.querySelectorAll("text.cn")].find((t) => t.textContent === text);
  const nullLabel = lineTag(nullTag, nodes(L, "零空间")), colLabel = lineTag(colTag, nodes(R, "列空间"));

  function draw(settled = true) {
    const [a, b, c, d] = A, a1 = [a, c], a2 = [b, d], y = MM.apply(A, x);
    const det = a * d - b * c, zero = Math.hypot(a, b, c, d) < EPS, flat = Math.abs(det) < EPS;
    R.setGrid(A);
    ellipse.setAttribute("d", MM.circlePath(A));
    draw1(a1); draw2(a2); drawX(x); drawAx(y);
    hold1(a1); hold2(a2); holdX(x);
    tag1(a1, 1); tag2(a2, -1); tagX(x);
    // Ax 伸出画面时，标签放在箭头离开画面的地方
    const reach = Math.max(Math.abs(y[0]), Math.abs(y[1])) / 3.3;
    tagAx(reach > 1 ? [y[0] / reach, y[1] / reach] : y, reach > 1 ? 1 : 0);
    const mid = [x[0] * a, x[0] * c];
    trace.setAttribute("d", MM.path([[0, 0], mid, y]) + MM.path([[0, 0], [x[1] * b, x[1] * d], y]));
    through(xLine, null, box.checked ? x : null);
    const col = flat && !zero ? (Math.hypot(...a1) > EPS ? a1 : a2) : null;
    through(colLine, colLabel, col);
    // 零空间与各行垂直
    const row = Math.hypot(a, b) > EPS ? [a, b] : [c, d];
    through(nullLine, nullLabel, col ? [row[1], -row[0]] : null);

    [a, b, c, d, ...x].forEach((v, i) => { if (inputs[i] !== document.activeElement) inputs[i].value = Number(v.toFixed(3)); });
    PRESETS.forEach(([, M], i) => buttons[i].setAttribute("aria-pressed", M.every((v, k) => Math.abs(v - A[k]) < EPS)));
    ddOut.textContent = `${MM.number(x[0])} × ${MM.vector(a1)} + ${x[1] < 0 ? `(${MM.number(x[1])})` : MM.number(x[1])} × ${MM.vector(a2)} = ${MM.vector(y)}`
      + (Math.max(Math.abs(y[0]), Math.abs(y[1])) > 3.6 ? "，端点在画面外" : "");
    ddArea.textContent = MM.number(Math.abs(det)) + (det < -EPS ? "，并且翻了面" : "");
    ddAxes.textContent = MM.singularValues(A).map((s) => MM.number(s)).join("，");
    if (settled) say.textContent = [shapeText(zero, flat, a1, a2), directionText(y)].filter(Boolean).join("");
  }

  function shapeText(zero, flat, a1, a2) {
    if (zero) return "两列都是零向量，任何输入都变成零。";
    if (flat) return "两列共线，平面被压成一条直线。输出平面的实线是列空间，输出只能落在它上面；输入平面的虚线是零空间，它上面的 x 都变成零。";
    const right = Math.abs(a1[0] * a2[0] + a1[1] * a2[1]) < EPS;
    if (right && Math.abs(Math.hypot(...a1) - 1) < EPS && Math.abs(Math.hypot(...a2) - 1) < EPS)
      return "两列长度为 1 且互相垂直，这是正交矩阵，圆仍是同样大小的圆。";
    return "两列不共线，列空间是整个平面，每个输出恰好对应一个输入。";
  }
  function directionText(y) {
    const lx = Math.hypot(...x), ly = Math.hypot(...y);
    if (lx < EPS) return "";
    if (ly < EPS) return "现在的 x 在零空间里。";
    if (Math.abs(x[0] * y[1] - x[1] * y[0]) > EPS * lx * ly) return "";
    const k = MM.number((x[0] * y[0] + x[1] * y[1]) / (lx * lx));
    return `现在 Ax = ${k === "1" ? "" : k === "−1" ? "−" : k + " "}x，x 沿特征方向，特征值是 ${k}。`;
  }

  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  function glide(to) {
    stop();
    const from = A, t0 = performance.now();
    if (document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) { A = to; draw(); return; }
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - t0) / 450)), s = t * t * (3 - 2 * t);
      A = t < 1 ? from.map((v, k) => v + (to[k] - v) * s) : to;
      draw(t === 1);
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  }

  inputs.forEach((el, i) => {
    el.addEventListener("input", () => {
      const v = el.valueAsNumber;
      if (!Number.isFinite(v) || Math.abs(v) > 3.5) return;
      stop();
      if (i < 4) A = A.map((old, k) => (k === i ? v : old));
      else x = x.map((old, k) => (k === i - 4 ? v : old));
      draw();
    });
    el.addEventListener("blur", () => draw());   // 填错或超出范围时恢复成当前值
    Object.assign(el, { min: -3.5, max: 3.5 });
  });
  box.addEventListener("change", () => draw());
  draw();
});
