// A06：交换选取精度和起点的次序。百分数用整数保存，避免严格不等式在边界上误判。
MM.widget("epsilon-n", (host) => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="量词顺序">
      <button type="button">先给 ε，后选 N</button>
      <button type="button">先定 N，再给 ε</button>
    </div>
    <div class="limit-input">
      <label>允许的误差 ε <input type="range" min="10" max="50" value="20"><output></output></label>
      <label>固定的起点 N <input type="range" min="0" max="10" value="5"><output></output></label>
      <button type="button">重置</button>
    </div>
    <figure>
      <figcaption>数列 uₙ = 1/(n + 1) · 阴影内的点严格低于 ε</figcaption>
      <svg role="img"></svg>
    </figure>
    <div class="limit-result" aria-live="polite" aria-atomic="true"><b></b><span></span></div>`;

  const buttons = host.querySelectorAll(".presets button");
  const [precision, start] = host.querySelectorAll("input");
  const [epsOut, nOut] = host.querySelectorAll("output");
  const result = host.querySelector(".limit-result"), plot = host.querySelector("svg");
  let fixed = false;

  function draw() {
    const percent = Number(precision.value);
    const N = fixed ? Number(start.value) : Math.floor(100 / percent);
    const eps = fixed ? 1 / (N + 1) : percent / 100;
    const term = (n) => n === 0 ? "1" : "1/" + (n + 1);
    const epsilon = fixed ? term(N) : eps.toFixed(2);
    buttons.forEach((btn, i) => btn.setAttribute("aria-pressed", (i === 1) === fixed));
    precision.parentElement.hidden = fixed;
    start.parentElement.hidden = !fixed;
    epsOut.textContent = eps.toFixed(2);
    precision.setAttribute("aria-valuetext", epsOut.textContent);
    nOut.textContent = N;
    result.classList.toggle("failed", fixed);
    result.querySelector("b").textContent = fixed ? "反例出现在 n = " + N : "最早从 N = " + N + " 开始";
    result.querySelector("span").textContent = fixed
      ? `选 ε = ${epsilon}。在 n = N 处，误差恰好等于 ε，严格小于的要求失败。`
      : `n = ${N - 1} 时，${term(N - 1)} ${N * percent === 100 ? "=" : ">"} ${epsilon}。从 n = ${N} 起，误差至多为 ${term(N)}，严格小于 ${epsilon}。`;

    const w = Math.max(228, Math.floor(plot.getBoundingClientRect().width));
    const left = 36, right = w - 20, top = 38, bottom = 234;
    const x = n => left + n * (right - left) / 13;
    const y = v => bottom - v * (bottom - top);
    const tick = (s, xx, yy, color = "mut", anchor = "middle") => {
      MM.svg("text", { x: xx, y: yy, fill: "var(--" + color + ")", "text-anchor": anchor }, plot).textContent = s;
    };
    const line = (x1, y1, x2, y2, color, dash = "none") =>
      MM.svg("line", { x1, x2, y1, y2, stroke: "var(--" + color + ")", "stroke-dasharray": dash }, plot);
    plot.setAttribute("viewBox", `0 0 ${w} 264`);
    plot.setAttribute("aria-label", `ε = ${epsilon}，N = ${N}。${result.querySelector("span").textContent}`);
    plot.replaceChildren();
    MM.svg("rect", { x: left, y: y(eps), width: right - left, height: bottom - y(eps), fill: "var(--mint)" }, plot);
    for (let j = 0; j <= 4; ++j) {
      line(left, y(j / 4), right, y(j / 4), j ? "grid" : "axis");
      tick(j / 4, left - 7, y(j / 4) + 4, "mut", "end");
    }
    line(left, top, left, bottom, "axis");
    line(x(N), top - 8, x(N), bottom, fixed ? "orange" : "g", "3 4");
    tick("N = " + N, x(N), 19, fixed ? "orange" : "g");
    line(left, y(eps), right, y(eps), "orange", "6 4");
    tick("ε = " + epsilon, right, y(eps) - 9, "orange", "end");
    for (let n = 0; n <= 13; ++n) {
      const good = fixed ? n > N : n >= N;
      const color = good ? "g" : n === (fixed ? N : N - 1) ? "orange" : "mut";
      if (n === N) MM.svg("circle", { cx: x(n), cy: y(1 / (n + 1)), r: 8, stroke: "var(--" + color + ")", fill: "none" }, plot);
      MM.svg("circle", { cx: x(n), cy: y(1 / (n + 1)), r: n === N ? 5 : 3.5, fill: "var(--" + color + ")" }, plot);
      if (w >= 330 || !(n % 2)) tick(n, x(n), bottom + 18, n === N ? color : "mut");
    }
    tick("n", w - 5, bottom + 4);
  }
  buttons.forEach((btn, i) => btn.addEventListener("click", () => {
    if (i === 1 && !fixed) start.value = Math.floor(100 / Number(precision.value));
    fixed = i === 1;
    draw();
  }));
  host.querySelector(".limit-input button").addEventListener("click", () => {
    precision.value = 20;
    start.value = 5;
    fixed = false;
    draw();
  });
  precision.addEventListener("input", draw);
  start.addEventListener("input", draw);
  draw();
  new ResizeObserver(draw).observe(plot);
});
