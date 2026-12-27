// B01：同一个误差圆，连乘正交矩阵与连乘剪切矩阵的对比
MM.widget("error-steps", (host) => {
  const r = Math.sqrt(3) / 2, TURN = [r, -0.5, 0.5, r], S = [1, 1, 0, 1], St = [1, 0, 1, 1];
  const RADIUS = 0.5, STEPS = 4;
  const chain = (pick) => {
    const out = [[1, 0, 0, 1]];
    for (let k = 0; k < STEPS; k++) out.push(MM.multiply(pick(k), out[k]));
    return out;
  };
  // 箭头取剪切那一串放大最多的方向 (1, φ)
  const phi = (1 + Math.sqrt(5)) / 2, len = Math.hypot(1, phi), delta = [RADIUS / len, (RADIUS * phi) / len];

  host.innerHTML = `
    <div class="planes"></div>
    <div class="controls"><label>已做步数 <input type="range" min="0" max="${STEPS}" value="0"> <output>0</output></label></div>
    <dl class="facts"><dt>旋转 30°，最大误差</dt><dd></dd><dt>剪切，最大误差</dt><dd></dd></dl>`;
  const planes = host.querySelector(".planes"), slider = host.querySelector("input"), shown = host.querySelector("output");
  const facts = host.querySelectorAll("dd");
  const runs = [["每步旋转 30°", chain(() => TURN)], ["每步剪切，S 与 Sᵀ 交替", chain((k) => (k % 2 ? St : S))]].map(([caption, list]) => {
    const p = MM.plane(planes, caption, `${caption}后的误差范围`);
    p.setGrid([1, 0, 0, 1]);
    const past = MM.svg("path", { fill: "none", stroke: "var(--axis)", "stroke-width": 1 }, p.root);
    const area = MM.svg("path", { fill: "var(--c3)", "fill-opacity": 0.18, stroke: "var(--c3)", "stroke-width": 2 }, p.root);
    return { list, past, area, arrow: MM.arrow(p.root, "var(--c2)"), tag: MM.tag(p.root, "δ") };
  });

  function draw() {
    const k = Number(slider.value);
    shown.textContent = k;
    runs.forEach((run, i) => {
      const v = MM.apply(run.list[k], delta), times = MM.singularValues(run.list[k])[0];
      run.past.setAttribute("d", run.list.slice(0, k).map((M) => MM.circlePath(M, RADIUS)).join(""));
      run.area.setAttribute("d", MM.circlePath(run.list[k], RADIUS));
      run.arrow(v);
      run.tag(v);
      facts[i].textContent = `${(RADIUS * times).toFixed(2)}，是最初的 ${times.toFixed(2)} 倍`;
    });
  }
  slider.addEventListener("input", draw);
  draw();
});
