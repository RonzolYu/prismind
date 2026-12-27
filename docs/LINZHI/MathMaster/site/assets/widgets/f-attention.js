// F09 用带身份的三个对象追踪行列，再在 z=0 截面比较两种向量激活。
MM.widget("f-attention", host => {
  const group = (cls, label, names) => '<div class="presets ' + cls + '" role="group" aria-label="' + label + '">' +
    names.map(name => '<button type="button">' + name + '</button>').join("") + '</div>';
  const orderings = ["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"];
  host.innerHTML = [
    group("f09-modes", "选择实验", ["集合注意力", "向量激活"]),
    '<section class="f09-set">',
    '<div class="f09-key">A = 1，B = 2，C = 0。行是查询，列是键。绿色越深，权重越大。</div>',
    group("f09-order", "重排输入", orderings),
    '<label><input type="checkbox">固定因果掩码</label>',
    '<div class="f09-tables"><figure><figcaption>原次序</figcaption><div></div></figure>',
    '<figure><figcaption>重排后</figcaption><div></div></figure></div>',
    '<div class="f09-status" role="status"></div></section>',
    '<section class="f09-vector" hidden>',
    group("f09-func", "选择向量函数", ["逐坐标 ReLU", "标量门控"]),
    '<div class="f09-knobs"><label>旋转角<input type="range" min="-180" max="180" step="5" value="180"><output></output></label></div>',
    '<div class="f09-key">拖动蓝点或用方向键移动。右图绿粗箭头为先转再算，橙细箭头为先算再转，零向量画在原点。</div>',
    '<div class="planes f09-pair"></div><div class="f09-status" role="status"></div>',
    group("f09-reset", "恢复反例", ["还原例 2"]), '</section>'
  ].join("");

  const mask = host.querySelector('input[type="checkbox"]');
  const figures = host.querySelectorAll(".f09-tables figure");
  const values = { A: 1, B: 2, C: 0 };
  const fmt = x => MM.number(x, 4);
  function attention(order) {
    const v = Array.from(order, id => values[id]);
    const weights = v.map((query, i) => {
      const row = v.map((key, j) => mask.checked && j > i ? 0 : Math.exp(query * key));
      const z = row.reduce((a, t) => a + t, 0);
      return row.map(t => t / z);
    });
    const result = weights.map(row => row.reduce((a, w, j) => a + w * v[j], 0));
    return { order, weights, result };
  }
  function heatmap(figure, data) {
    const { order, weights, result } = data;
    const grid = figure.querySelector("div");
    grid.replaceChildren();
    const cell = (text, cls = "") => {
      const s = document.createElement("span");
      s.className = cls;
      s.textContent = text;
      grid.append(s);
      return s;
    };
    ["", ...order, "输出"].forEach(t => cell(t, "f09-name"));
    Array.from(order).forEach((id, i) => {
      cell(id, "f09-name");
      weights[i].forEach((w, j) => {
        const item = cell(w ? w.toFixed(2) : "×", w ? "f09-weight" : "f09-hidden");
        item.setAttribute("aria-label", id + " 读取 " + order[j] + "，" + (w ? "权重 " + fmt(w) : "已屏蔽"));
        if (w) {
          const tint = document.createElement("i");
          tint.style.opacity = String(.04 + .31 * w);
          item.append(tint);
        }
      });
      cell(result[i].toFixed(3), "f09-result");
    });
  }
  let orderIndex = 5;
  function renderSet() {
    const base = attention("ABC"), test = attention(orderings[orderIndex]);
    heatmap(figures[0], base);
    heatmap(figures[1], test);
    const expected = Array.from(test.order, id => base.result[base.order.indexOf(id)]);
    const deviations = expected.map((v, i) => Math.abs(v - test.result[i]));
    const error = Math.max(...deviations);
    const note = error > 1e-10
      ? "对象 " + test.order[deviations.indexOf(error)] + " 的偏差最大。固定的禁读位置改变了可见对象。"
      : mask.checked ? "这次未改变次序。试试 CBA，并查看带 × 的位置。"
        : "两路吻合。权重显示两位小数，输出用未舍入值计算。";
    host.querySelector(".f09-set .f09-status").textContent =
      "按 " + test.order + " 重排原输出为 (" + expected.map(fmt).join(", ") +
      ")，最大逐项误差 " + fmt(error) + "。" + note;
  }

  const [angle, degrees] = host.querySelectorAll(".f09-knobs input, .f09-knobs output");
  const pair = host.querySelector(".f09-pair");
  const input = MM.plane(pair, "输入 v 与旋转后的 Rv", "蓝点为输入，灰色箭头为旋转后");
  const output = MM.plane(pair, "两路输出", "先转再算和先算再转");
  [input, output].forEach(p => p.setGrid([1, 0, 0, 1]));
  const original = MM.arrow(input.root, "var(--c1)", 3.5);
  const rotated = MM.arrow(input.root, "var(--mut)", 3);
  const first = MM.arrow(output.root, "var(--g)", 6);
  const second = MM.arrow(output.root, "var(--orange)", 2.6);
  const zero = ["var(--g)", "var(--orange)"].map((fill, i) =>
    MM.svg("circle", { cx: 0, cy: 0, r: i ? 4 : 8, fill }, output.root));
  const valuesBelow = [input, output].map(p => {
    const b = document.createElement("b");
    p.root.parentElement.append(b);
    return b;
  });
  let v = [1, -1], gate = false;
  const drag = MM.handle(input, "输入向量", "var(--c1)", point => {
    // 每项限于 ±2.25，使任一旋转后的向量都能落在坐标框内。
    v = point.map(x => Math.min(2.25, Math.max(-2.25, x)));
    renderVector();
  });
  function activate(p) {
    const scale = 1 / (1 + p[0] ** 2 + p[1] ** 2);
    return p.map(x => gate ? x * scale : Math.max(0, x));
  }
  function renderVector() {
    degrees.textContent = MM.number(+angle.value) + "°";
    const t = +angle.value * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    const rotate = p => MM.apply([c, -s, s, c], p);
    const rv = rotate(v), a = activate(rv), b = rotate(activate(v));
    original(v);
    rotated(rv);
    drag(v);
    first(a);
    second(b);
    [a, b].forEach((value, i) => zero[i].style.display = Math.hypot(...value) < 1e-12 ? "" : "none");
    const error = Math.hypot(a[0] - b[0], a[1] - b[1]);
    valuesBelow[0].textContent = "v = " + MM.vector(v);
    valuesBelow[1].textContent = "端点距离 " + fmt(error);
    const note = gate ? "两次门控的系数都为 " + fmt(1 / (1 + Math.hypot(...v) ** 2)) + "。"
      : error > 1e-10 ? "正部截断依赖坐标轴，旋转前后保留的分量不同。"
        : "这次碰巧一致。还原例 2 可以看到反例。";
    host.querySelector(".f09-vector .f09-status").textContent =
      "F(Rv) = " + MM.vector(a) + "，R F(v) = " + MM.vector(b) + "。" + note;
  }
  function choice(groupName, selected, change) {
    const buttons = host.querySelectorAll("." + groupName + " button");
    const choose = i => {
      buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      change(i);
    };
    buttons.forEach((b, i) => b.addEventListener("click", () => choose(i)));
    choose(selected);
    return choose;
  }
  choice("f09-modes", 0, i => {
    host.querySelector(".f09-set").hidden = i === 1;
    host.querySelector(".f09-vector").hidden = i === 0;
  });
  choice("f09-order", orderIndex, i => { orderIndex = i; renderSet(); });
  const chooseActivation = choice("f09-func", 0, i => { gate = i === 1; renderVector(); });
  mask.addEventListener("change", renderSet);
  angle.addEventListener("input", renderVector);
  host.querySelector(".f09-reset button").addEventListener("click", () => {
    v = [1, -1];
    angle.value = "180";
    chooseActivation(0);
  });
});
