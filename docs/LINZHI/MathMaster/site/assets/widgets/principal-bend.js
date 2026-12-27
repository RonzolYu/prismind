// C10　抛物面原点的正交主方向与法截面。滑块以十分之一为步长。
MM.widget("principal-bend", (host) => {
  host.innerHTML = `
    <div class="presets">
      <button type="button">碗面</button><button type="button">抛物柱面</button>
      <button type="button">鞍面</button><button type="button">平面</button>
    </div>
    <div class="cg-pair">
      <figure><figcaption>曲面与过原点的截线</figcaption>
        <svg class="cg-stage" viewBox="0 0 320 266" role="img" aria-label="二次曲面，蓝橙两线沿主方向，绿色沿选定方向"></svg></figure>
      <figure><figcaption>竖直截面 · 横纵单位相同</figcaption>
        <svg class="cg-stage" viewBox="0 0 320 266" role="img" aria-label="沿三个方向分别剖开曲面得到的抛物线"></svg></figure>
    </div>
    <div class="cg-key"><span><i class="cg-blue"></i>x 方向</span><span><i class="cg-red"></i>y 方向</span>
      <span><i class="cg-green"></i>选定方向</span><span>法向朝上</span></div>
    <div class="cg-sliders">
      <label>主曲率 κ₁<input type="range" min="-1.5" max="1.5" step="0.1" value="1"><output></output></label>
      <label>主曲率 κ₂<input type="range" min="-1.5" max="1.5" step="0.1" value="-1"><output></output></label>
      <label>方向角 θ<input type="range" min="0" max="180" value="45"><output></output></label>
    </div>
    <dl class="cg-numbers">
      <div><dt>Gauss 曲率 K</dt><dd></dd></div><div><dt>平均曲率 H</dt><dd></dd></div>
      <div><dt>法曲率 κ(θ)</dt><dd></dd></div><div><dt>原点处的形状</dt><dd></dd></div>
    </dl><div class="cg-explain" role="status"></div>`;
  const [surface, cuts] = host.querySelectorAll("svg"), buttons = host.querySelectorAll("button");
  const sliders = [...host.querySelectorAll("input")], values = host.querySelectorAll("output"), stats = host.querySelectorAll("dd");
  const presets = [[1, 1], [1, 0], [1, -1], [0, 0]];
  const path = (root, pts, color, w, dash = "") =>
    MM.svg("path", { d: "M" + pts.join("L"), stroke: color, "stroke-width": w,
      "stroke-dasharray": dash, fill: "none", "stroke-linecap": "round" }, root);
  const dot = (root, cx, cy) => MM.svg("circle", { cx, cy, r: 4, fill: "var(--ink)", stroke: "var(--surface)", "stroke-width": 1.4 }, root);
  const label = (x, y, name) => { MM.svg("text", { x, y, "text-anchor": "middle" }, cuts).textContent = name; };
  const sample = (fn) => Array.from({ length: 65 }, (_, i) => fn(i / 32 - 1));
  function render() {
    const [a, b, deg] = sliders.map(s => +s.value);
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
    const k = a * c * c + b * s * s;
    const shape = a * b < 0 ? "鞍形" : a * b > 0 ? (a > 0 ? "开口向上" : "开口向下") : a || b ? "柱形" : "平坦";
    const fmt = x => MM.number(x, 4);
    values.forEach((o, i) => { o.textContent = i === 2 ? deg + "°" : fmt(i ? b : a); });
    [fmt(a * b), fmt((a + b) / 2), fmt(k), shape].forEach((x, i) => { stats[i].textContent = x; });
    buttons.forEach((el, i) => el.setAttribute("aria-pressed", a === presets[i][0] && b === presets[i][1]));
    surface.replaceChildren();
    cuts.replaceChildren();
    // 正投影，视线仰角约 53°。网格按远近顺序绘制。
    const xyz = (x, y) => [160 + 62 * (.8 * x - .6 * y), 133 + 62 * (.8 * (.6 * x + .8 * y) - .6 * (a*x*x + b*y*y)/2)];
    for (let j = -7; j < 7; j++) {
      for (let i = -7; i < 7; i++) {
        const pts = [[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v]) => xyz(u/7,v/7));
        MM.svg("polygon", { points: pts.join(" "), fill: "var(--mint)", stroke: "var(--g)", "stroke-opacity": .45, "stroke-width": .8 }, surface);
      }
    }
    path(cuts, [[32,133],[288,133]], "var(--axis)", 1);
    path(cuts, [[160,18],[160,247]], "var(--axis)", 1);
    for (const x of [-1,1]) {
      path(cuts, [[160+108*x,129],[160+108*x,137]], "var(--axis)", 1);
      label(160+108*x, 154, fmt(x));
    }
    label(173, 24, "z"); label(298, 138, "r");
    [[1,0,a,"var(--c1)"], [0,1,b,"var(--c2)"], [c,s,k,"var(--g)"]].forEach(([u,v,h,col], i) => {
      const dash = ["", "8 5", "3 5"][i];
      path(surface, sample(r => xyz(u*r,v*r)), col, 3, dash);
      path(cuts, sample(r => [160 + 108*r, 133 - 54*h*r*r]), col, 3.5, dash);
    });
    dot(surface, 160, 133); dot(cuts, 160, 133);
    let msg = "绿色截线" + (Math.abs(k) < 1e-12 ? "是一条直线。" : k > 0 ? "向上弯。" : "向下弯。");
    if (a === b) msg += "所有方向的截线在右图重合。";
    else if (a * b < 0) msg += "两个主曲率异号，旋转截面时法曲率会跨过零。";
    else if (a * b === 0) msg += "沿主曲率为零的方向切开，就能找到直线。";
    else msg += "两个主曲率同号，任何方向都向同一侧弯。";
    host.querySelector(".cg-explain").textContent = msg;
  }
  sliders.forEach(el => el.addEventListener("input", render));
  buttons.forEach((el, i) => el.addEventListener("click", () => {
    [...presets[i], 45].forEach((x,j) => { sliders[j].value = x; }); render();
  }));
  render();
});
