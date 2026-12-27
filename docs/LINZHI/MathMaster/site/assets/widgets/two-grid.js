// B18：一维 Poisson 问题。齐次边界，15 个细内点、7 个粗内点。误差 e = 真解 − 近似解。
MM.widget("two-grid", (host) => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="初始误差">
      <button type="button">高低频混合</button><button type="button">只有低频</button><button type="button">只有高频</button>
    </div>
    <figure class="iter-figure"><figcaption></figcaption></figure>
    <dl class="iter-metrics"><div><dt>细网格最大绝对误差</dt><dd></dd></div><div><dt>相对初始误差</dt><dd></dd></div></dl>
    <div class="b-readout" aria-live="polite"></div>`;
  const buttons = host.querySelectorAll("button"), cap = host.querySelector("figcaption");
  const [peak, change] = host.querySelectorAll("dd"), message = host.querySelector(".b-readout");
  const svg = MM.svg("svg", { viewBox: "0 0 440 300", class: "iter-chart", role: "img",
    "aria-label": "上图显示细网格误差，下图按步骤显示限制后的残差、粗网格修正与插值" }, host.querySelector("figure"));
  const N = 16;
  const interior = (n, f) => Array.from({ length: n + 1 }, (_, i) => i === 0 || i === n ? 0 : f(i));
  const laplace = e => interior(N, i => (2 * e[i] - e[i - 1] - e[i + 1]) * N * N);
  const smooth = e => interior(N, i => (e[i - 1] + e[i] + e[i + 1]) / 3);
  const maxAbs = a => Math.max(...a.map(Math.abs));
  function compute(mode) {
    const lo = mode === 2 ? 0 : 1, hi = mode === 1 ? 0 : 0.4;
    const start = interior(N, i => lo * Math.sin(Math.PI * i / N) + hi * Math.sin(15 * Math.PI * i / N));
    const first = smooth(start), second = smooth(first), r = laplace(second);
    const coarse = interior(N / 2, i => (r[2*i-1] + 2*r[2*i] + r[2*i+1]) / 4);
    // 解三对角方程 (−1, 2, −1)c = H² Rr，先消元，再回代。
    const d = Array(N / 2 + 1).fill(2), c = coarse.map(v => v / (N / 2) ** 2);
    for (let i = 2; i < N / 2; i++) {
      d[i] -= 1 / d[i - 1];
      c[i] += c[i - 1] / d[i - 1];
    }
    for (let i = N / 2 - 1; i >= 1; i--) c[i] = (c[i] + c[i + 1]) / d[i];
    const fine = interior(N, i => i % 2 ? (c[(i-1)/2] + c[(i+1)/2]) / 2 : c[i/2]);
    const after = second.map((v, i) => v - fine[i]);
    const done = smooth(smooth(after));
    return [
      ["初始误差", start, null, "还没有粗网格数据", "真解已知，因而可以直接画出误差。上图每个圆点代表一个细网格节点，两端固定为 0。"],
      ["细网格平滑 1 次", first, null, "尚未限制残差", "每个内点与左右邻点的旧值取平均。相邻点符号相反的起伏会相互抵消。"],
      ["细网格平滑 2 次", second, null, "下一步要传递残差", "低频分量每轮保留约 98.7%，高频分量每轮只保留约 32.1%，且变号。"],
      ["把残差限制到粗网格", second, coarse, "粗网格残差 Rr · 单独定标", "先由细网格方程算出残差，再按 1∶2∶1 加权平均，每隔一个节点保留一个结果。此时还没有修改细网格解。"],
      ["解粗网格误差方程", second, c, "粗网格修正 c", "用三对角消元解出 7 个内点上的修正。注意网格间距加倍后，算子中的 1/H² 只剩原来的四分之一。"],
      ["把修正插回细网格", second, fine, "线性插值 Pc", "重合的节点照抄，夹在中间的新节点取两侧平均。上下两幅图使用相同纵轴，可比较修正与误差的形状。"],
      ["更新细网格近似解", after, fine, "刚才加到近似解上的修正", "近似解加上 Pc，所以误差减去 Pc。粗网格重合节点上的误差消失。若纯高频的峰值反而增大，说明这个修正也会引入新的低频误差。"],
      ["细网格再平滑 2 次", done, null, "本次两层循环完成", "继续用两次加权 Jacobi 削弱插值留下的起伏。切换初始误差，比较单独的高频和低频分别在何时下降。"]
    ];
  }
  let mode = 0, frames = compute(mode);
  const tag = (x, y, s) => { MM.svg("text", { x, y, class: "iter-key" }, svg).textContent = s; };
  function plot(a, title, center, color, scale) {
    tag(12, center - 58, title);
    const pos = (i, n) => 53 + i * 372 / n;
    for (const j of [1, 0, -1]) {
      const y = center - 51 * j;
      MM.svg("line", { x1: 53, x2: 425, y1: y, y2: y, stroke: j ? "var(--line)" : "var(--axis)" }, svg);
      MM.svg("text", { x: 47, y: y + 4, "text-anchor": "end" }, svg).textContent = MM.number(j * scale, 2);
    }
    if (!a) return;
    const points = a.map((v, i) => [pos(i, a.length - 1), center - 51 * v / scale]);
    MM.svg("polyline", { points: points.join(" "), stroke: color, "stroke-width": 2.4, fill: "none" }, svg);
    points.forEach(([cx, cy]) => MM.svg("circle", { cx, cy, r: a.length > 10 ? 3.4 : 4.6, fill: color, stroke: "var(--surface)", "stroke-width": 1.1 }, svg));
  }
  function render(i) {
    const [title, e, lower, label, why] = frames[i], scale = mode === 2 ? 0.45 : 1.5;
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", mode === j));
    svg.replaceChildren();
    cap.textContent = title;
    plot(e, "细网格误差 e", 78, "var(--g)", scale);
    plot(lower, label, 229, "var(--orange)", i === 3 ? maxAbs(lower) * 1.08 : scale);
    peak.textContent = maxAbs(e).toPrecision(4);
    change.textContent = (100 * maxAbs(e) / maxAbs(frames[0][1])).toFixed(2) + "%";
    message.textContent = why;
  }
  const player = MM.steps(host, { count: frames.length, render, label: "两层网格校正" });
  buttons.forEach((b, i) => b.addEventListener("click", () => {
    mode = i; frames = compute(mode); player.reset(frames.length);
  }));
});
