// H15　P(0,0) 固定为 1。两段分别按 log P 线性插值。
MM.widget("h15-curve", host => {
  const presets = [
    ["例 1", .95, .89], ["第 5 题", .96, .90],
    ["零利率", 1, 1], ["次年负利率", .92, .98], ["两年负利率", 1.02, 1.04]
  ];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="贴现曲线预设">
      ${presets.map(([name]) => `<button type="button">${name}</button>`).join("")}
    </div>
    <div class="h15-charts">
      <figure><figcaption>贴现因子 · 到期年数</figcaption>
        <svg viewBox="0 0 320 218" role="group" aria-label="上下拖动一年或两年节点，或用方向键移动"></svg>
        <div class="h15-key">上下拖圆点，或用方向键微调</div></figure>
      <figure><figcaption>连续零息率与每年简单远期率</figcaption>
        <svg viewBox="0 0 320 218" role="img" aria-label="同一到期年下的两种年利率"></svg>
        <div class="h15-key"><span>零息率</span><span>该年远期率</span></div></figure>
    </div>
    <div class="h15-controls">${[1,2].map(i => `<label>P(0, ${i})<input type="range" min="0.8" max="1.05" step="0.001" aria-label="${i} 年贴现因子"><output></output></label>`).join("")}</div>
    <dl class="h15-stats">${["一年连续零息率","两年连续零息率","首年简单利率","次年简单远期率","平价互换率"].map(s => `<div><dt>${s}</dt><dd></dd></div>`).join("")}</dl>
    <div class="h15-note" role="status"></div>`;
  const [curve, rates] = host.querySelectorAll("svg");
  const controls = [...host.querySelectorAll("input")], outputs = host.querySelectorAll("output");
  const values = host.querySelectorAll("dd"), buttons = host.querySelectorAll("button");
  const X = t => 53 + t * 119, Y = p => 180 - (p - .8) * 640;
  const line = (svg,d,stroke="var(--grid)") => MM.svg("path", {d,stroke,fill:"none"}, svg);
  const text = (svg,x,y,s,anchor="middle") => {
    MM.svg("text", {x,y,"text-anchor":anchor}, svg).textContent = s;
  };
  for (let i=0; i<=5; i++) {
    const p = .8 + .05*i;
    line(curve,`M53 ${Y(p)}H300`,i===4?"var(--axis)":"var(--grid)");
    text(curve,43,Y(p)+5,p.toFixed(2),"end");
  }
  for (let i=0; i<=2; i++) {
    line(curve,`M${X(i)} 20V180`);
    text(curve,X(i),206,i ? i+" 年" : "今天");
  }
  const path = MM.svg("path", {fill:"none",stroke:"var(--g)","stroke-width":3}, curve);
  MM.svg("circle",{cx:X(0),cy:Y(1),r:4,fill:"var(--g)"},curve);

  // 圆点和下方滑条共享输入；保留节点以便连续拖动和键盘操作。
  const handles = controls.map((input,j) => {
    const g = MM.svg("g",{class:"handle",role:"slider",tabindex:0,
      "aria-valuemin":input.min,"aria-valuemax":input.max,"aria-orientation":"vertical",
      "aria-label":`${j+1} 年贴现因子`},curve);
    MM.svg("circle",{class:"hit",r:22},g);
    MM.svg("circle",{class:"dot",r:8,fill:"var(--c2)",stroke:"var(--surface)","stroke-width":2},g);
    const move = p => { input.value = p.toFixed(3); draw(); };
    g.addEventListener("pointerdown",event => { g.setPointerCapture(event.pointerId); });
    g.addEventListener("pointermove",event => {
      if (!g.hasPointerCapture(event.pointerId)) return;
      const local = new DOMPoint(event.clientX,event.clientY).matrixTransform(curve.getScreenCTM().inverse());
      move(.8 + (180-local.y)/640);
    });
    g.addEventListener("keydown",event => {
      const p = +input.value;
      const v = {ArrowUp:p+.001,ArrowRight:p+.001,ArrowDown:p-.001,ArrowLeft:p-.001,
        PageUp:p+.01,PageDown:p-.01,Home:+input.min,End:+input.max}[event.key];
      if (v === undefined) return;
      event.preventDefault();
      move(v);
    });
    input.addEventListener("input", draw);
    return g;
  });
  function draw() {
    const [p1,p2] = controls.map(input => +input.value);
    const discounts = [1,p1,p2];
    buttons.forEach((b,i) => b.setAttribute("aria-pressed",presets[i][1]===p1 && presets[i][2]===p2));
    handles.forEach((g,j) => {
      const p = discounts[j+1];
      g.setAttribute("transform",`translate(${X(j+1)} ${Y(p)})`);
      g.setAttribute("aria-valuenow",p);
      outputs[j].textContent = p.toFixed(3);
    });
    const points = Array.from({length:81},(_,i) => {
      const t = i/40, j = t<=1 ? 0 : 1;
      const p = discounts[j] * (discounts[j+1]/discounts[j])**(t-j);
      return [X(t),Y(p)].join(",");
    });
    path.setAttribute("d","M"+points.join("L"));
    const z1 = -Math.log(p1), z2 = -Math.log(p2)/2;
    const l1 = 1/p1-1, l2 = p1/p2-1, swap = (1-p2)/(p1+p2);
    const data = [z1,z2,l1,l2];
    [...data,swap].forEach((v,i) => { values[i].textContent = (100*v).toFixed(4)+"%"; });
    const span = Math.ceil(Math.max(1,...data.map(v=>100*Math.abs(v))));
    const lower = data.some(v => v < 0) ? -span : 0;
    const upper = !lower || data.some(v => v > 0) ? span : 0;
    const y = r => 180-160*(r-lower)/(upper-lower);
    rates.replaceChildren();
    const ticks = new Set([lower,upper,0]);
    if (!lower || !upper) ticks.add((upper+lower)/2);
    for (const t of ticks) {
      line(rates,`M55 ${y(t)}H306`, t===0?"var(--axis)":"var(--grid)");
      text(rates,49,y(t)+5,MM.number(t)+"%","end");
    }
    data.forEach((v,i) => {
      MM.svg("rect",{x:77+(i%2)*126+(i<2 ? 0 : 38),y:Math.min(y(100*v),y(0)),
        width:34,height:Math.abs(y(100*v)-y(0)),rx:3,fill:i<2?"var(--g)":"var(--c2)"},rates);
    });
    text(rates,113,206,"一年"); text(rates,239,206,"两年");
    const growth = (p1/p2).toFixed(6);
    host.querySelector(".h15-note").textContent =
      `明年借出 1，后年收回 ${growth}。次年远期利率${l2<0?"为负":l2>0?"为正":"为零"}。按这条曲线，例 1 的票息债值 ${(4*p1+104*p2).toFixed(3)}，例 3 付固定 6% 的互换净值为 ${MM.number(100*(1-p2-.06*(p1+p2)),4)}。`;
  }
  buttons.forEach((button,i) => button.addEventListener("click",() => {
    controls.forEach((input,j) => { input.value = presets[i][j+1]; });
    draw();
  }));
  buttons[0].click();
});
