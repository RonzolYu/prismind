// B19 在两个相同坐标系里对照矩阵指数和错误的逐项公式。
MM.widget("linear-flow", host => {
  const cases = [
    ["旋转", [0,-1,1,0]], ["剪切", [0,1,0,0]],
    ["螺旋衰减", [-.5,-1,1,-.5]], ["鞍点", [1,0,0,-1]], ["零矩阵", [0,0,0,0]]
  ];
  const entries = ["a₁₁", "a₁₂", "a₂₁", "a₂₂"];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="动力系统示例">${cases.map(([s])=>`<button type="button">${s}</button>`).join("")}</div>
    <div class="flow-matrix b-controls">${entries.map(s=>`<label>${s} <input type="range" aria-label="矩阵元素 ${s}" min="-1.5" max="1.5" step="0.25"><output></output></label>`).join("")}</div>
    <div class="math-pair">${["矩阵指数 · 速度场与轨迹", "逐元素指数 · 错误轨迹"].map(s=>`<figure><figcaption>${s}</figcaption>
      <svg role="img" viewBox="-152 -152 304 304" aria-label="${s}"></svg><strong></strong></figure>`).join("")}</div>
    <div class="b-controls"><label>时间 t <input type="range" min="0" max="3" step=".05" value="1" aria-label="演化时间"><output></output></label></div>
    <div class="b-readout" role="status"></div>`;
  const inputs = [...host.querySelectorAll("input")], outputs = host.querySelectorAll("output");
  const presets = [...host.querySelectorAll(".presets button")], charts = host.querySelectorAll("svg");
  const labels = host.querySelectorAll("figure strong"), info = host.querySelector(".b-readout");
  // A = m I + B，B² = d I。把 e^(tB) 的偶项与奇项分别求和。
  function flow([a,b,c,h], t) {
    const m = (a+h)/2, u = (a-h)/2, d = u*u + b*c, w = Math.sqrt(Math.abs(d));
    const C = d < 0 ? Math.cos(w*t) : Math.cosh(w*t);
    const S = !w ? t : (d < 0 ? Math.sin(w*t) : Math.sinh(w*t))/w;
    return [u+b, c-u].map(z => Math.exp(m*t)*(C+z*S));
  }
  function entrywise([a,b,c,h], t) {
    return [Math.exp(a*t)+Math.exp(b*t), Math.exp(c*t)+Math.exp(h*t)];
  }
  function panel(svg, data, A, half, wrong) {
    svg.replaceChildren();
    const pos = ([x,y]) => [x*128/half, -y*128/half];
    const line = (d, stroke, width=1) => MM.svg("path", {d,stroke,fill:"none","stroke-width":width}, svg);
    for (let z=-128; z<=128; z+=32) {
      line(`M${z} -128V128M-128 ${z}H128`, z ? "var(--grid)" : "var(--axis)");
    }
    for (const s of [-1,1]) {
      MM.svg("text", {x:128*s,y:144,"text-anchor":"middle"},svg).textContent = s*half;
      MM.svg("text", {x:6,y:-128*s+4},svg).textContent = s*half;
    }
    if (!wrong) {
      // 速度箭头归一化，零向量处不绘制。
      let field = "";
      for (let x=-3;x<=3;x++) for(let y=-3;y<=3;y++) {
        const [u,v]=MM.apply(A,[x,y]), r=Math.hypot(u,v);
        if (!r) continue;
        const dx=u/r, dy=-v/r, X=x*32, Y=-y*32;
        const pt = (i,j=0) => [X+i*dx-j*dy,Y+i*dy+j*dx].join(" ");
        field += `M${pt(-7)}L${pt(7)}M${pt(2,3)}L${pt(7)}L${pt(2,-3)}`;
      }
      line(field,"var(--mut)",1.3).setAttribute("opacity",".72");
    }
    const color=wrong?"var(--orange)":"var(--g)";
    const curve=line("M"+data.map(p=>pos(p).join(" ")).join("L"),color,2.8);
    if (wrong) curve.setAttribute("stroke-dasharray","6 3");
    [data[0],data[data.length-1]].forEach((p,i)=>{
      const [cx,cy]=pos(p);
      MM.svg("circle",{cx,cy,r:i?4.4:7.5,stroke:color,"stroke-width":2,fill:i?color:"var(--surface)"},svg);
    });
  }
  function update() {
    const values=inputs.map(w=>Number(w.value)), A=values.slice(0,4), t=values[4];
    outputs.forEach((o,i)=>o.textContent=MM.number(values[i],2));
    presets.forEach((p,i)=>p.setAttribute("aria-pressed",A.every((a,j)=>a===cases[i][1][j])));
    const series=[flow,entrywise].map(fn=>Array.from({length:97},(_,j)=>fn(A,t*j/96)));
    const half=Math.max(3,Math.ceil(1.08*Math.max(...series.flat(2).map(Math.abs))));
    charts.forEach((svg,i)=>{
      panel(svg,series[i],A,half,i===1);
      const pts=series[i];
      labels[i].textContent=MM.vector(pts[0])+" → "+MM.vector(pts[96]);
    });
    const [x,y]=series[0][96], [p,q]=series[1][96];
    info.textContent=`空心圈是各自的起点，实心点对应 t = ${MM.number(t)}。两点相距 ${MM.number(Math.hypot(x-p,y-q))}。`
      + (t===0?"初值应为 (1, 1)，逐元素计算已经偏离。":"两图同尺度。灰箭头只标方向，不表示速度大小。");
  }
  function select(i) {
    cases[i][1].forEach((a,k)=>inputs[k].value=a);
    update();
  }
  presets.forEach((p,i)=>p.addEventListener("click",()=>select(i)));
  inputs.forEach(el=>el.addEventListener("input",update));
  select(0);
});
