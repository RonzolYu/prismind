// 交互图共用：坐标平面、箭头、可拖动端点、2×2 矩阵的小工具
const MM = (() => {
  const UNIT = 50, RANGE = 3.6, HALF = UNIT * RANGE;

  const svg = (tag, attrs = {}, parent) => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent?.append(e);
    return e;
  };
  const set = (e, attrs) => { for (const k in attrs) e.setAttribute(k, attrs[k]); };
  const path = (pts) => "M" + pts.map(([x, y]) => `${(x * UNIT).toFixed(2)} ${(-y * UNIT).toFixed(2)}`).join("L");

  // 矩阵写成 [a, b, c, d]，表示 [[a, b], [c, d]]
  const apply = ([a, b, c, d], [x, y]) => [a * x + b * y, c * x + d * y];
  const multiply = ([a, b, c, d], [e, f, g, h]) => [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
  const inverse = ([a, b, c, d]) => { const det = a * d - b * c; return [d / det, -b / det, -c / det, a / det]; };
  const singularValues = ([a, b, c, d]) => {
    const s = a * a + b * b + c * c + d * d, det = a * d - b * c;
    const r = Math.sqrt(Math.max(0, s * s - 4 * det * det));
    const big = Math.sqrt((s + r) / 2);
    return [big, big ? Math.abs(det) / big : 0];
  };
  const number = (v, digits = 3) => {
    const r = Number(v.toFixed(digits));
    return String(r === 0 ? 0 : r).replace("-", "−");
  };
  const vector = (v) => `(${v.map((t) => number(t)).join(", ")})`;

  const gridPath = (A) => {
    let d = "";
    for (let i = -14; i <= 14; i++) d += path([apply(A, [i, -14]), apply(A, [i, 14])]) + path([apply(A, [-14, i]), apply(A, [14, i])]);
    return d;
  };
  // 半径为 r 的圆经 A 变形，再把圆心移到 at
  const circlePath = (A, r = 1, at = [0, 0]) =>
    path(Array.from({ length: 97 }, (_, i) => {
      const v = apply(A, [r * Math.cos((i * Math.PI) / 48), r * Math.sin((i * Math.PI) / 48)]);
      return [at[0] + v[0], at[1] + v[1]];
    }));

  function plane(host, caption, label) {
    const figure = document.createElement("figure");
    const cap = document.createElement("figcaption");
    cap.textContent = caption;
    figure.append(cap);
    host.append(figure);
    const root = svg("svg", { class: "plane", viewBox: `${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`, role: "group", "aria-label": label }, figure);
    const grid = svg("path", { fill: "none", stroke: "var(--grid)", "stroke-width": 1 }, root);
    svg("path", { d: path([[-RANGE, 0], [RANGE, 0]]) + path([[0, -RANGE], [0, RANGE]]), stroke: "var(--axis)", "stroke-width": 1 }, root);
    for (const t of [-3, -2, -1, 1, 2, 3]) {
      svg("text", { class: "tick", x: t * UNIT, y: 14, "text-anchor": "middle" }, root).textContent = number(t);
      svg("text", { class: "tick", x: -6, y: -t * UNIT + 4, "text-anchor": "end" }, root).textContent = number(t);
    }
    return { root, setGrid: (A) => grid.setAttribute("d", gridPath(A)) };
  }

  // 从 from 指向 to 的箭头
  function arrow(parent, color, width = 3) {
    const g = svg("g", { stroke: color, fill: color, "pointer-events": "none" }, parent);
    const line = svg("line", { "stroke-width": width, "stroke-linecap": "round" }, g);
    const head = svg("path", { stroke: "none" }, g);
    return (to, from = [0, 0]) => {
      const [x0, y0, x1, y1] = [from[0] * UNIT, -from[1] * UNIT, to[0] * UNIT, -to[1] * UNIT];
      const len = Math.hypot(x1 - x0, y1 - y0);
      g.style.display = len < 1 ? "none" : "";
      if (len < 1) return;
      const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len], h = Math.min(7 + 2 * width, len);
      const [bx, by] = [x1 - ux * h, y1 - uy * h];
      set(line, { x1: x0, y1: y0, x2: bx, y2: by });
      head.setAttribute("d", `M${x1} ${y1}L${bx - uy * h * 0.45} ${by + ux * h * 0.45}L${bx + uy * h * 0.45} ${by - ux * h * 0.45}Z`);
    };
  }

  // 文字放在 at 的外侧；side 为 1 或 -1 时再偏到一边，免得共线时重叠
  function tag(parent, text, cls = "") {
    const t = svg("text", { class: cls, "text-anchor": "middle", "pointer-events": "none" }, parent);
    t.textContent = text;
    return (at, side = 0) => {
      const len = Math.hypot(...at) || 1, [ux, uy] = [at[0] / len, -at[1] / len];
      const lim = HALF - 14, clamp = (v) => Math.max(-lim, Math.min(lim, v));
      set(t, { x: clamp(at[0] * UNIT + ux * 16 - uy * side * 14), y: clamp(-at[1] * UNIT + uy * 16 + ux * side * 14) + 5 });
    };
  }

  // 直线 n·x = c，n 是单位向量；名字写在离 near 远 2.4 的地方，side 决定写在线的哪一侧
  function line(p, color, name, side) {
    const solid = svg("path", { fill: "none", stroke: color, "stroke-width": 2.5 }, p.root);
    const label = name && svg("text", { class: "cn", "text-anchor": "middle", "pointer-events": "none" }, p.root);
    if (label) label.textContent = name;
    return {
      el: solid,
      put(n, c, near) {
        const d = [-n[1], n[0]], foot = [n[0] * c, n[1] * c];
        solid.setAttribute("d", path([-9, 9].map((t) => [foot[0] + t * d[0], foot[1] + t * d[1]])));
        if (label) set(label, { x: (near[0] + 2.4 * d[0]) * UNIT + side * n[0] * 28, y: -(near[1] + 2.4 * d[1]) * UNIT - side * n[1] * 28 + 5 });
      },
    };
  }

  // 可拖动的端点：鼠标、触摸、方向键都行，吸附到 0.25
  function handle(p, name, color, onMove) {
    const g = svg("g", { class: "handle", tabindex: 0, role: "button" }, p.root);
    svg("circle", { class: "hit", r: 22 }, g);
    svg("circle", { class: "dot", r: 7, fill: color, stroke: "var(--surface)", "stroke-width": 2 }, g);
    let at = [0, 0];
    const snap = (v) => Math.max(-3.5, Math.min(3.5, Math.round(v * 4) / 4));
    const go = (x, y) => { const v = [snap(x), snap(y)]; if (v[0] !== at[0] || v[1] !== at[1]) onMove(v); };
    g.addEventListener("pointerdown", (e) => { g.setPointerCapture(e.pointerId); });
    g.addEventListener("pointermove", (e) => {
      if (!g.hasPointerCapture(e.pointerId)) return;
      const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(p.root.getScreenCTM().inverse());
      go(q.x / UNIT, -q.y / UNIT);
    });
    g.addEventListener("keydown", (e) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!step) return;
      e.preventDefault();
      go(at[0] + step[0] / 4, at[1] + step[1] / 4);
    });
    return (v) => {
      at = v;
      g.setAttribute("transform", `translate(${v[0] * UNIT} ${-v[1] * UNIT})`);
      g.setAttribute("aria-label", `${name}，现在是 ${vector(v)}，用方向键移动`);
    };
  }

  // 找到页面上的某种交互图，清掉占位文字后交给 start
  function widget(name, start) {
    document.querySelectorAll(`[data-widget="${name}"]`).forEach((host) => { host.textContent = ""; start(host); });
  }

  // 课文只负责给出每一步的画面，播放器统一管理计时、手动定位和案例切换。
  function steps(host, { count, render, label, interval = 2400 }) {
    const controls = document.createElement("div");
    controls.className = "mm-steps";
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", label + "播放控制");
    controls.innerHTML = `
      <div class="step-track"><input type="range" min="0" step="1"><output></output></div>
      <div class="step-buttons">
        <button type="button">上一步</button>
        <button type="button" class="step-play">播放</button>
        <button type="button">下一步</button>
        <button type="button">重置</button>
      </div>`;
    host.append(controls);
    const [prev, play, next, restart] = controls.querySelectorAll("button");
    const slider = controls.querySelector("input"), counter = controls.querySelector("output");
    slider.setAttribute("aria-label", label + "进度");
    let index = 0, timer = null;

    function updatePlay() {
      play.textContent = timer !== null ? "暂停" : index === count - 1 ? "重播" : "播放";
    }
    function pause() {
      clearInterval(timer);
      timer = null;
      updatePlay();
    }
    function show(i) {
      index = Math.max(0, Math.min(count - 1, i));
      if (index === count - 1) pause();
      slider.value = index;
      slider.setAttribute("aria-valuetext", `第 ${index + 1} 步，共 ${count} 步`);
      counter.textContent = `${index + 1} / ${count}`;
      prev.disabled = index === 0;
      next.disabled = index === count - 1;
      updatePlay();
      render(index);
    }
    function reset(total = count) {
      pause();
      count = total;
      slider.max = count - 1;
      show(0);
    }
    play.addEventListener("click", () => {
      if (timer !== null) return pause();
      if (index === count - 1) show(0);
      timer = setInterval(() => show(index + 1), interval);
      updatePlay();
    });
    prev.addEventListener("click", () => { pause(); show(index - 1); });
    next.addEventListener("click", () => { pause(); show(index + 1); });
    restart.addEventListener("click", () => reset());
    slider.addEventListener("input", () => { pause(); show(Number(slider.value)); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
    window.addEventListener("pagehide", pause);
    reset();
    return { reset };
  }

  return { UNIT, svg, path, apply, multiply, inverse, singularValues, number, vector, circlePath, plane, arrow, line, tag, handle, widget, steps };
})();
