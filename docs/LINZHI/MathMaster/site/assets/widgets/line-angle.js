// B02：两条直线的夹角越小，右端的同样改动把交点推得越远
MM.widget("line-angle", (host) => {
  const X = [1, 1], REL = 0.05, ZOOM = 10, LENS = [1.9, -1.9];
  // 两个方程的系数都是单位向量，关于 45° 对称，夹角为 t 度；这时 κ = 1 / tan(t/2)
  const rows = (t) => [45 - t / 2, 45 + t / 2].flatMap((d) => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]);

  host.innerHTML = `
    <div class="presets" role="group" aria-label="夹角快选">
      <button type="button" data-angle="90">90°</button>
      <button type="button" data-angle="10">10°</button>
      <button type="button" data-angle="3">3°</button>
    </div>
    <div class="presets" role="group" aria-label="改动方向快选">
      <button type="button" data-turn="45">45° · 同向</button>
      <button type="button" data-turn="135">135° · 反向</button>
    </div>
    <div class="controls">
      <label>夹角 <input type="range" min="3" max="90" value="20" aria-label="两条直线的夹角"> <output></output></label>
      <label>改动方向 <input type="range" min="0" max="360" step="5" value="90" aria-label="右端的改动方向"> <output></output></label>
    </div>
    <dl class="facts">
      <dt>条件数 κ(A)</dt><dd></dd>
      <dt>右端的相对改动</dt><dd></dd>
      <dt>解的相对改动</dt><dd></dd>
      <dt>放大倍数</dt><dd></dd>
    </dl>
    <p class="say" aria-live="polite"></p>
    <div class="planes"></div>`;
  const planes = host.querySelector(".planes"), say = host.querySelector(".say");
  const [angle, turn] = host.querySelectorAll("input"), [angleOut, turnOut] = host.querySelectorAll("output");
  const [ddK, ddB, ddX, ddTimes] = host.querySelectorAll("dd");

  const L = MM.plane(planes, "右端 b；小圆是改动 5% 的范围，下方放大 10 倍", "右端向量 b 与它的改动范围");
  const R = MM.plane(planes, "两条直线与交点，虚线是改动之后", "两条直线、原来的交点与改动后的交点");
  L.setGrid([1, 0, 0, 1]); R.setGrid([1, 0, 0, 1]);
  const area = (p) => MM.svg("path", { fill: "var(--c3)", "fill-opacity": 0.18, stroke: "var(--c3)", "stroke-width": 1.5 }, p.root);
  const dot = (p, color, r) => {
    const c = MM.svg("circle", { r, fill: color, stroke: "var(--surface)", "stroke-width": 2 }, p.root);
    return (v) => { c.setAttribute("cx", v[0] * MM.UNIT); c.setAttribute("cy", -v[1] * MM.UNIT); };
  };

  const beam = MM.svg("path", { fill: "none", stroke: "var(--axis)", "stroke-width": 1, "stroke-dasharray": "3 4" }, L.root);
  const drawB = MM.arrow(L.root, "var(--mut)"), tagB = MM.tag(L.root, "b");
  const small = area(L), lens = area(L), drawD = MM.arrow(L.root, "var(--c3)");
  const nameD = MM.svg("text", { "text-anchor": "middle" }, L.root);
  nameD.textContent = "δb";

  const ellipse = area(R);
  const lines = [["var(--c1)", "方程 1", 1], ["var(--c2)", "方程 2", -1]].map(([color, name, side]) => {
    const moved = MM.line(R, color), still = MM.line(R, color, name, side);
    moved.el.setAttribute("stroke-dasharray", "7 5");
    moved.el.setAttribute("stroke-width", 1.75);
    return { still, moved };
  });
  MM.tag(R.root, "x")([0.45, 0.45]);
  const drawX = MM.arrow(R.root, "var(--c3)"), dotX = dot(R, "var(--ink)", 5.5), dotY = dot(R, "var(--c3)", 6.5);

  function draw() {
    host.querySelectorAll("[data-angle]").forEach(b => b.setAttribute("aria-pressed", b.dataset.angle === angle.value));
    host.querySelectorAll("[data-turn]").forEach(b => b.setAttribute("aria-pressed", b.dataset.turn === turn.value));
    const t = Number(angle.value), f = (Number(turn.value) * Math.PI) / 180;
    const A = rows(t), inv = MM.inverse(A), b = MM.apply(A, X), size = REL * Math.hypot(...b);
    const db = [size * Math.cos(f), size * Math.sin(f)], dx = MM.apply(inv, db), y = [X[0] + dx[0], X[1] + dx[1]];
    const [big, least] = MM.singularValues(A), kappa = big / least;
    const change = Math.hypot(...dx) / Math.hypot(...X), times = change / REL;

    drawB(b); tagB(b);
    small.setAttribute("d", MM.circlePath([1, 0, 0, 1], size, b));
    lens.setAttribute("d", MM.circlePath([1, 0, 0, 1], size * ZOOM, LENS));
    beam.setAttribute("d", MM.path([b, [LENS[0], LENS[1] + size * ZOOM]]));
    const from = (len) => [LENS[0] + len * Math.cos(f), LENS[1] + len * Math.sin(f)];
    drawD(from(size * ZOOM), LENS);
    const [nx, ny] = from(size * ZOOM + 0.36);
    nameD.setAttribute("x", nx * MM.UNIT); nameD.setAttribute("y", -ny * MM.UNIT + 5);
    ellipse.setAttribute("d", MM.circlePath(inv, size, X));
    lines.forEach(({ still, moved }, i) => {
      const n = A.slice(2 * i, 2 * i + 2);
      still.put(n, b[i], X);
      moved.put(n, b[i] + db[i]);
    });
    drawX(y, X); dotX(X); dotY(y);

    angleOut.textContent = `${t}°`; turnOut.textContent = `${turn.value}°`;
    ddK.textContent = MM.number(kappa, 1);
    ddB.textContent = "5%";
    ddX.textContent = `${MM.number(change * 100, 1)}%，交点移到 (${MM.number(y[0], 2)}, ${MM.number(y[1], 2)})`;
    ddTimes.textContent = MM.number(times, times < 1 ? 2 : 1);
    say.textContent = t === 90 ? "两条直线互相垂直，κ = 1。往哪个方向改，解都只变 5%。"
      : Number(turn.value) % 180 === 135 ? "这是最坏的方向，放大倍数等于 κ。交点沿着两条直线之间的窄缝滑出去。"
      : Number(turn.value) % 180 === 45 ? "这是影响最小的方向，两条直线朝同一侧平移，解也只变 5%。"
      : times > kappa * 0.995 ? "放大倍数接近最大值。把改动方向调到 135° 或 315° 可以达到 κ。"
      : times < 1.005 ? "放大倍数接近最小值。把改动方向调到 45° 或 225° 可以达到 1。"
      : "放大倍数随改动方向在 1 与 κ 之间变化。";
  }
  host.querySelectorAll("[data-angle]").forEach(b => b.addEventListener("click", () => { angle.value = b.dataset.angle; draw(); }));
  host.querySelectorAll("[data-turn]").forEach(b => b.addEventListener("click", () => { turn.value = b.dataset.turn; draw(); }));
  angle.addEventListener("input", draw);
  turn.addEventListener("input", draw);
  draw();
});
