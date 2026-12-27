// H01　反需求 D(q) = a − q/2，反供给 S(q) = b + sq。税收按实际成交量计算。
MM.widget("h01-market", (host) => {
  const cases = [
    ["无税", 50, -10, 0, false],
    ["例 2 征税", 50, -10, 10, false],
    ["供给更陡", 50, -10, 12, true],
    ["刚好停市", 50, -10, 60, false]
  ];
  const controls = [["需求截距 a", 30, 70], ["供给截距 b", -10, 30], ["单位税 t", 0, 80]];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="市场情景">
      ${cases.map(c => `<button type="button">${c[0]}</button>`).join("")}
    </div>
    <div class="h01-layout">
      <figure class="h01-plot">
        <figcaption><span></span><span></span></figcaption>
        <svg viewBox="0 0 356 280" role="img" aria-label="供需曲线、无税交点与征税后的剩余面积"></svg>
        <div>上下拖动曲线或调整滑块。空心圈为无税交点。</div>
      </figure>
      <div class="h01-controls">
        ${controls.map(([label,min,max]) => `<label>${label}<input type="range" aria-label="${label}" min="${min}" max="${max}" step="1"><output></output></label>`).join("")}
        <label><input type="checkbox">供给斜率 s 从 0.5 改为 1</label>
        <dl class="h01-quantity">
          ${["无税量","成交量","买方付","卖方得"].map(x => `<div><dt>${x}</dt><dd></dd></div>`).join("")}
        </dl>
      </div>
    </div>
    <dl class="h01-areas">
      ${["消费者剩余","生产者剩余","税收","无谓损失"].map(x => `<div><dt>${x}</dt><dd></dd></div>`).join("")}
    </dl>
    <div class="h01-summary" role="status"></div>`;
  const sliders = [...host.querySelectorAll('input[type="range"]')];
  const steep = host.querySelector('input[type="checkbox"]');
  const buttons = [...host.querySelectorAll("button")];
  const outputs = host.querySelectorAll("output"), values = host.querySelectorAll("dd");
  const summary = host.querySelector(".h01-summary"), keys = host.querySelectorAll("figcaption span");
  const svg = host.querySelector("svg"), fmt = n => MM.number(n, 2);
  const X = q => 39 + q * 3.75, Y = p => 28 + (70 - p) * 2.65;
  const blue = "var(--c1)", orange = "var(--c2)", green = "var(--g)", ink = "var(--ink)";
  const text = (x, y, str, anchor = "middle") => {
    MM.svg("text", {x, y, "text-anchor":anchor}, svg).textContent = str;
  };
  text(8, 17, "价格（元）", "start");
  text(337, 274, "数量 q", "end");
  for (let q = 0; q <= 80; q += 20) {
    text(X(q), 259, q);
    MM.svg("path", {d:`M${X(q)} 28 V240`, stroke:q ? "var(--grid)" : "var(--axis)"}, svg);
  }
  for (const p of [-10, 0, 20, 40, 60, 70]) {
    text(31, Y(p) + 5, fmt(p), "end");
    MM.svg("path", {d:`M39 ${Y(p)} H339`, stroke:p ? "var(--grid)" : "var(--axis)"}, svg);
  }
  const graph = MM.svg("g", {}, svg);
  function draw() {
    const [a,b,t] = sliders.map(el => +el.value), s = steep.checked ? 1 : 0.5;
    const q0 = (a-b)/(0.5+s), q = Math.max(0, (a-b-t)/(0.5+s));
    const p0 = a-q0/2, buyer = a-q/2, seller = b+s*q;
    const cs = q*q/4, ps = s*q*q/2, tax = t*q, total = cs+ps+tax;
    // 零成交量时损失的高只能取第一件的净收益，不能继续用 t。
    const height = Math.min(t, a-b), loss = height*(q0-q)/2;
    const base = (a-b)*q0/2;
    sliders.forEach((el,i) => { outputs[i].textContent = fmt(+el.value); });
    buttons.forEach((btn,i) => btn.setAttribute("aria-pressed",
      cases[i].slice(1).every((val,j) => val === [a,b,t,steep.checked][j])));
    keys[0].textContent = `需求 ${a} − q/2`;
    keys[1].textContent = `供给 ${fmt(b)} + ${s === 1 ? "q" : "q/2"}`;
    [q0,q,q ? buyer : null,q ? seller : null,cs,ps,tax,loss].forEach((v,i) => {
      values[i].textContent = v === null ? "无成交" : fmt(v);
    });
    summary.textContent = `总剩余 ${fmt(total)} 元，按当前供需计算的无税总剩余为 ${fmt(base)} 元。` +
      (!q ? `单位税达到或超过 ${a-b} 元，成交量为零，没有实际成交价。` :
       !t ? `无税成交价为 ${fmt(p0)} 元，买卖双方的边际收益与成本相等。` :
       `与无税价 ${fmt(p0)} 元相比，每件买方多付 ${fmt(buyer-p0)} 元，卖方少收 ${fmt(p0-seller)} 元。`);
    graph.replaceChildren();
    const shape = (pts, attrs) => MM.svg("path", {
      d:"M"+pts.map(([x,y]) => X(x)+" "+Y(y)).join("L"), fill:"none", ...attrs
    }, graph);
    const area = (pts, color) => shape(pts, {fill:color,"fill-opacity":0.24});
    const line = (pts, stroke, width, dash="") =>
      shape(pts, {stroke,"stroke-width":width,"stroke-dasharray":dash});
    if (q) {
      area([[0,a],[q,buyer],[0,buyer]], blue);
      area([[0,b],[q,seller],[0,seller]], orange);
      area([[0,buyer],[q,buyer],[q,seller],[0,seller]], green);
      line([[0,buyer],[q,buyer],[q,seller],[0,seller]], green, 1.5, "5 3");
      line([[q,seller],[q,-10]], "var(--axis)", 1.5, "4 3");
    }
    area([[q,buyer],[q0,p0],[q,seller]], ink);
    // x 轴只显示到 80，斜率为 1 时供给曲线还需按价格上限截断。
    const end = Math.min(80, (70-b)/s);
    const curves = [[[0,a],[80,a-40]], [[0,b],[end,b+s*end]]];
    curves.forEach((pts,i) => line(pts, i ? orange : blue, 3));
    const dot = (x,y,r,fill,stroke) =>
      MM.svg("circle",{cx:X(x),cy:Y(y),r,fill,stroke,"stroke-width":2},graph);
    if (q && t) {
      line([[q,buyer],[q,seller]],green,3);
      dot(q,buyer,4,blue,"var(--surface)");
      dot(q,seller,4,orange,"var(--surface)");
    }
    dot(q0,p0,5,"var(--surface)",ink);
    curves.forEach((pts,i) => shape(pts, {
      stroke:"transparent","stroke-width":20,"data-curve":i, class:"h01-drag"
    }));
  }
  function preset(index) {
    sliders.forEach((el,j) => { el.value = cases[index][j+1]; });
    steep.checked = cases[index][4];
    draw();
  }
  buttons.forEach((btn,i) => btn.addEventListener("click", () => preset(i)));
  [...sliders,steep].forEach(el => el.addEventListener("input", draw));
  // 将捕获放在不随重绘销毁的 svg 上。滑块提供同样的键盘操作。
  let drag = null;
  const localY = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).y;
  svg.addEventListener("pointerdown", e => {
    const index = e.target.dataset.curve;
    if (drag || index === undefined || e.button !== 0) return;
    const input = sliders[+index];
    drag = {id:e.pointerId, input, start:localY(e), value:+input.value};
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener("pointermove", e => {
    if (drag?.id !== e.pointerId) return;
    drag.input.value = Math.round(drag.value + (drag.start-localY(e))/2.65);
    draw();
  });
  svg.addEventListener("lostpointercapture", e => {
    if (e.pointerId === drag?.id) drag = null;
  });
  preset(1);
});
