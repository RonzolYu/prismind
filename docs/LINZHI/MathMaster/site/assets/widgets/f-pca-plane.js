// F02 · 八个原始点逐点投影。画面中的三维正投影独立于 PCA 投影。
MM.widget("f-pca-plane", host => {
  const presets = [
    ["水平面",0,0,0,false], ["倾斜 60°",60,0,0,false],
    ["换一套基",60,0,45,false], ["边界重根",60,0,0,true],
  ];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="平面和点云">
      ${presets.map(([name]) => `<button type="button">${name}</button>`).join("")}
    </div>
    <div class="f02-panel">
      <label>平面倾角 <input type="range" min="0" max="90" value="60"><output></output></label>
      <label>转轴方位 <input type="range" min="0" max="180" value="0"><output></output></label>
      <label>基内转角 <input type="range" min="-180" max="180" value="0"><output></output></label>
    </div>
    <label class="f02-repeated"><input type="checkbox">第三坐标改为 ±2</label>
    <div class="planes f02-plots">
      <figure><figcaption>空间中的投影 · 灰色虚线为水平面</figcaption>
        <svg viewBox="-174 -174 348 348" role="img" aria-label="三维点、平面及残差线段"></svg></figure>
      <figure><figcaption>投影坐标 · 每格 1 个单位</figcaption>
        <svg viewBox="-174 -174 348 348" role="img" aria-label="八个投影点在当前正交标架下的坐标"></svg></figure>
    </div>
    <div class="f02-hint">橙点是原始样本，蓝圈是垂足，橙线是重构残差。放大的点对应样本 (3, 2, z)，z 取正值。垂足可能重合。粗绿箭头是基的第一列，细箭头是第二列，图中等倍放大。</div>
    <dl class="f02-values">
      <div><dt>保留方差</dt><dd></dd></div><div><dt>平均平方误差</dt><dd></dd></div>
      <div><dt>最小误差</dt><dd></dd></div><div><dt>放大点的坐标</dt><dd></dd></div>
    </dl>
    <div class="f02-status" role="status"></div>`;
  const sliders = [...host.querySelectorAll('input[type="range"]')];
  const repeat = host.querySelector('input[type="checkbox"]');
  const [scene, chart] = host.querySelectorAll("svg");
  const num = MM.number, pi = Math.PI;
  const dot = (x,y) => x.reduce((a,v,i) => a+v*y[i],0);
  const combine = (s,x,t,y) => x.map((v,i) => s*v+t*y[i]);
  function project(theta,phi,psi,z) {
    const c = Math.cos(phi), s = Math.sin(phi), h = Math.cos(theta);
    const u = [c,s,0], v = [-s*h,c*h,Math.sin(theta)];
    const a = combine(Math.cos(psi),u,Math.sin(psi),v);
    const b = combine(-Math.sin(psi),u,Math.cos(psi),v);
    let error = 0, kept = 0;
    const points = Array.from({length:8},(_,i) => {
      const x = [i&1 ? -3:3,i&2 ? -2:2,i&4 ? -z:z];
      const p = dot(a,x), q = dot(b,x), foot = combine(p,a,q,b);
      const residual = combine(1,x,-1,foot);
      error += dot(residual,residual)/8;
      kept += (p*p+q*q)/8;
      return {x,foot,coords:[p,q]};
    });
    return {a,b,u,v,error,kept,points};
  }
  const unit = 32;
  const flat = ([x,y]) => [unit*x,-unit*y];
  const view = ([x,y,z]) => [unit*(.8*x-.6*y),unit*(.48*(.6*x+.8*y)-Math.sqrt(1-.48**2)*z)];
  const line = (parent,p,q,color,width=1,dash="none") => MM.svg("line",{
    x1:p[0],y1:p[1],x2:q[0],y2:q[1],stroke:color,"stroke-width":width,"stroke-dasharray":dash,
  },parent);
  const label = (parent,[x,y],txt) => MM.svg("text",{x,y:y+5,"text-anchor":"middle"},parent).textContent = txt;
  const point = (parent,[cx,cy],raw,selected) => MM.svg("circle",{
    cx,cy,r:(raw?4:5)+(selected?2:0),fill:raw?"var(--c2)":"none",
    stroke:raw?"var(--surface)":"var(--c1)","stroke-width":raw?1.5:2.2,
  },parent);
  function disk(u,v,current) {
    const pts = Array.from({length:120},(_,i) => {
      const t = i*pi/60;
      return view(combine(4.28*Math.cos(t),u,4.28*Math.sin(t),v));
    });
    MM.svg("polygon",{
      points:pts.join(" "),fill:current?"var(--c1)":"none","fill-opacity":.10,
      stroke:current?"var(--c1)":"var(--mut)","stroke-width":1.7,"stroke-dasharray":current?"none":"5 4",
    },scene);
  }
  function draw({u,v,a,b,points}) {
    const e1=[1,0,0], e2=[0,1,0], e3=[0,0,1];
    scene.replaceChildren(); chart.replaceChildren();
    disk(e1,e2,false);
    disk(u,v,true);
    [e1,e2,e3].forEach((e,j) => {
      const p = view(e);
      line(scene,p.map(v=>-4.1*v),p.map(v=>4.52*v),"var(--axis)",1.4);
      label(scene,p.map(v=>4.92*v),["e₁","e₂","e₃"][j]);
    });
    [a,b].forEach((e,j) => {
      const [x,y] = view(e);
      MM.arrow(scene,"var(--g)",j?2.7:4.3)([2.5*x/MM.UNIT,-2.5*y/MM.UNIT]);
    });
    for (let i=-4; i<=4; i++) {
      const color = i?"var(--grid)":"var(--axis)";
      line(chart,flat([-4.45,i]),flat([4.45,i]),color,i?1:1.7);
      line(chart,flat([i,-4.45]),flat([i,4.45]),color,i?1:1.7);
    }
    label(chart,[154,0],"第 1"); label(chart,[0,-155],"第 2");
    points.forEach(({x,foot}) => line(scene,view(x),view(foot),"var(--c2)",1.8));
    points.forEach(({x},i) => point(scene,view(x),true,i===0));
    points.forEach(({foot,coords},i) => {
      point(scene,view(foot),false,i===0);
      point(chart,flat(coords),false,i===0);
    });
    const [x,y] = flat(points[0].coords);
    MM.svg("circle",{cx:x,cy:y,r:3,fill:"var(--c2)"},chart);
  }
  function update() {
    const values = sliders.map(el=>+el.value);
    const z = repeat.checked?2:1;
    const data = project(...values.map(t=>t*pi/180),z);
    draw(data);
    host.querySelectorAll("output").forEach((e,i)=>e.textContent = values[i]+"°");
    host.querySelectorAll("button").forEach((e,i)=>{
      const row = presets[i];
      e.setAttribute("aria-pressed",[...values,repeat.checked].every((v,j)=>v===row[j+1]));
    });
    const text = [num(data.kept,4),num(data.error,4),z*z,MM.vector(data.points[0].coords)];
    host.querySelectorAll("dd").forEach((el,i)=>el.textContent = text[i]);
    const tip = z===1 ? "最优平面由 e₁ 和 e₂ 张成。" : "最大方差沿 e₁，其余两个特征值相等。包含 e₁ 的平面都最优。";
    const gap = data.error-z*z;
    host.querySelector(".f02-status").textContent = tip + (gap<1e-10 ?
      "当前已达到最小误差。试着只转动基。" : `当前多损失 ${num(gap,5)} 的方差。试着调节倾角，观察橙线如何变化。`);
  }
  sliders.forEach(el=>el.addEventListener("input",update));
  repeat.addEventListener("change",update);
  host.querySelectorAll("button").forEach((button,i)=>button.addEventListener("click",()=>{
    sliders.forEach((s,j)=>s.value = presets[i][j+1]);
    repeat.checked = presets[i][4];
    update();
  }));
  update();
});
