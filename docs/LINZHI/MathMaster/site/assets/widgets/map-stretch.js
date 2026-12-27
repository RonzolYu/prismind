// C15　小圆用球面指数映射采样，微分椭圆用球面单位切基算出。
MM.widget("map-stretch", (host) => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="地图投影">
      <button type="button">墨卡托</button><button type="button">朗伯等积圆柱</button>
      <button type="button">等距圆柱</button>
    </div>
    <div class="cg-pair">
      <figure><figcaption>单位球 · 测地圆</figcaption>
        <svg class="cg-stage" viewBox="-150 -140 300 280" role="img" aria-label="球面的经纬网和选中小圆"></svg></figure>
      <figure><figcaption>投影局部 · 用小圆半径作单位</figcaption>
        <svg class="cg-stage" viewBox="-150 -140 300 280" role="img" aria-label="平面中的原半径参照圆、微分椭圆与小圆的真实投影"></svg></figure>
    </div>
    <div class="cg-key"><span><i class="cg-dash"></i>半径 1 参照圆</span><span><i class="cg-green"></i>实际投影</span>
      <span><i class="cg-red"></i>中心微分（虚线）</span></div>
    <div class="cg-sliders">
      <label>中心纬度<input type="range" min="0" max="70" value="60"><output></output></label>
      <label>角半径<input type="range" min="1" max="12" value="8"><output></output></label>
    </div>
    <dl class="cg-numbers">
      <div><dt>东西伸缩</dt><dd></dd></div><div><dt>南北伸缩</dt><dd></dd></div>
      <div><dt>面积倍率</dt><dd></dd></div><div><dt>能量密度</dt><dd></dd></div>
    </dl><div class="cg-explain" role="status"></div>`;
  const [globe, chart] = host.querySelectorAll("svg"), buttons = host.querySelectorAll("button");
  const [latitude, radius] = host.querySelectorAll("input");
  const values = host.querySelectorAll("output"), stats = host.querySelectorAll("dd");
  const { sin, cos, tan, PI } = Math, rad = PI / 180;
  const globeView = ([x, y, z]) => [119 * y, 119 * (x * sin(25*rad) - z * cos(25*rad))];
  const grid = MM.svg("g", {stroke:"var(--axis)", fill:"none", "stroke-width":.7}, globe);
  MM.svg("circle", { r:119, fill:"var(--mint)" }, grid);
  function graticule(horizontal, angle) {
    let d = "", pen = false;
    for (let i = -180; i <= 180; i++) {
      const f = horizontal ? angle : i*rad/2, t = horizontal ? i*rad : angle;
      const p = [cos(f)*cos(t), cos(f)*sin(t), sin(f)];
      if (p[0]*cos(25*rad) + p[2]*sin(25*rad) < 0) { pen = false; continue; }
      d += (pen ? "L" : "M") + globeView(p); pen = true;
    }
    MM.svg("path", {d}, grid);
  }
  for (let i=-5; i<=5; i++) graticule(true, i*15*rad);
  for (let i=-6; i<6; i++) graticule(false, i*30*rad);
  const ring = MM.svg("path", {fill:"var(--c3)", "fill-opacity":.32, stroke:"var(--g)", "stroke-width":2.3}, globe);
  const marker = MM.svg("circle", { r:3, fill:"var(--ink)" }, globe);
  const northing = [f => Math.asinh(tan(f)), sin, f => f];
  let mode = 0;
  function render() {
    const b = latitude.value * rad, a = radius.value * rad, y = northing[mode];
    buttons.forEach((el, i) => el.setAttribute("aria-pressed", i === mode));
    values[0].textContent = latitude.value+"°";
    values[1].textContent = radius.value+"°";
    const east = 1/cos(b), north = [east,cos(b),1][mode];
    const samples = Array.from({length:160}, (_,i) => {
      const t = i*PI/80;
      return [cos(a)*cos(b)-sin(a)*sin(t)*sin(b), sin(a)*cos(t), cos(a)*sin(b)+sin(a)*sin(t)*cos(b)];
    });
    ring.setAttribute("d", "M"+samples.map(globeView).join("L")+"Z");
    const center = globeView([cos(b),0,sin(b)]);
    marker.setAttribute("cx", center[0]); marker.setAttribute("cy", center[1]);
    const projected = samples.map(([x,l,z]) => [Math.atan2(l,x)/a, (y(Math.asin(z))-y(b))/a]);
    const scale = 109/Math.max(1.35, east, north, ...projected.flat().map(Math.abs));
    chart.replaceChildren();
    MM.svg("path", {d:"M-131 0H131M0 -127V127", stroke:"var(--axis)"}, chart);
    MM.svg("text", {x:132,y:5},chart).textContent = "东";
    MM.svg("text", {x:7,y:-118},chart).textContent = "北";
    MM.svg("circle", { r:scale, fill:"none", stroke:"var(--mut)", "stroke-dasharray":"2 3", "stroke-width":1.6 },chart);
    MM.svg("path", { d:"M"+projected.map(([x,y]) => [x*scale,-y*scale]).join("L")+"Z",
      fill:"var(--c3)", "fill-opacity":.13, stroke:"var(--g)", "stroke-width":3.2 },chart);
    MM.svg("ellipse", {rx:scale*east,ry:scale*north,fill:"none",stroke:"var(--c2)","stroke-width":2.4,"stroke-dasharray":"7 6"},chart);
    MM.svg("circle", {r:3,fill:"var(--ink)"},chart);
    const numbers = [east,north,east*north,(east*east+north*north)/2];
    stats.forEach((el,i) => { el.textContent = MM.number(numbers[i], 4); });
    const comment = ["两个方向的倍率相等，微分保持角度。向北走，比例尺也在变。","两方向的倍率互为倒数，面积倍率始终为 1。","南北长度保持，东西方向按纬度放大。"];
    host.querySelector(".cg-explain").textContent = (b === 0 ? "赤道上，三种投影在中心的微分都保持长度。" : comment[mode]) +
      "把角半径缩小，观察绿色轮廓如何靠近橙色虚线。";
  }
  buttons.forEach((el,i) => el.addEventListener("click", () => { mode = i; render(); }));
  for (const el of [latitude,radius]) el.addEventListener("input",render);
  render();
});
