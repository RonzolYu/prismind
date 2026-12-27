// F05 · 负 Rayleigh 商在 x₃=0 大圆上的精确投影与回缩。
MM.widget("f-sphere-step", host => {
  const presets = [["例 4",45,.25],["步子过大",20,1],["驻点",90,.25],["零步长",45,0]];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="起点与步长">
      ${presets.map(([s])=>`<button type="button">${s}</button>`).join("")}
    </div>
    <div class="f05-panel">
      <label>起点角度 <input type="range" min="0" max="90" value="45"><output></output></label>
      <label>步长 α <input type="range" min="0" max="1" step=".01" value=".25"><output></output></label>
    </div>
    <div class="f05-pair">
      <svg viewBox="-142 -156 426 300" role="img" aria-label="大圆截面、切线和沿下降方向更新的过程"></svg>
      <div>
        <div class="f05-status" role="status"><strong></strong><div></div></div>
        <dl class="f05-values">
          <div><dt>当前点</dt><dd></dd></div>
          <div><dt>长度</dt><dd></dd></div>
          <div><dt>起点目标</dt><dd></dd></div>
          <div><dt>更新后目标</dt><dd></dd></div>
        </dl>
      </div>
    </div>`;
  const [angle,step] = host.querySelectorAll("input");
  const out = host.querySelectorAll("output"), buttons = host.querySelectorAll(".presets button");
  const svg = host.querySelector("svg"), num = MM.number;
  const add = (x,v,t=1) => [x[0]+t*v[0],x[1]+t*v[1]];
  const norm = x => Math.hypot(...x);
  const loss = ([u,v]) => -3*u*u-v*v;
  function model(theta,alpha) {
    const c = Math.cos(theta), s = Math.sin(theta);
    const x = [c,s], raw = [6*c,2*s];
    const direction = add(raw,x,2*loss(x));
    const trial = add(x,direction,alpha);
    const next = trial.map(v=>v/norm(trial));
    const arc = alpha*norm(direction);
    const exact = [Math.cos(theta-arc),Math.sin(theta-arc)];
    return {x,raw,direction,trial,next,exact};
  }
  const R = 103, xy = p => [R*p[0],-R*p[1]];
  function line(p,q,stroke,width=1,dash="none") {
    const [x1,y1]=xy(p), [x2,y2]=xy(q);
    MM.svg("line",{x1,y1,x2,y2,stroke,"stroke-width":width,"stroke-dasharray":dash},svg);
  }
  function point(p,color,r=5) {
    const [cx,cy]=xy(p);
    MM.svg("circle",{cx,cy,r,fill:color,stroke:"var(--surface)","stroke-width":1.6},svg);
  }
  function arrow(p,q,color) {
    const scale = z => z.map(t=>R*t/MM.UNIT);
    MM.arrow(svg,color,3.4)(scale(q),scale(p));
  }
  function paint(i,t,{x,raw,direction,trial,next,exact}) {
    svg.replaceChildren();
    MM.svg("circle",{r:R,fill:"var(--mint)",stroke:"var(--g)","stroke-width":1.8},svg);
    line([-1.25,0],[2.54,0],"var(--axis)");
    line([0,-1.22],[0,1.32],"var(--axis)");
    MM.svg("text",{x:262,y:18},svg).textContent = "x₁";
    MM.svg("text",{x:-22,y:-132},svg).textContent = "x₂";
    const tangent = [x[1],-x[0]];
    line(add(x,tangent,-.38),add(x,tangent,Math.max(.6,norm(direction)*+step.value+.16)),"var(--mut)",1.6,"5 4");
    line([0,0],x,"var(--axis)",2.5);
    if (i<2) {
      const full = add(x,raw,.25);
      arrow(x,full,"var(--c1)");
      if (i===1) {
        const proj = add(x,direction,.25);
        const p = add(full,add(proj,full,-1),t);
        line(full,p,"var(--c2)",2,"4 4");
        arrow(x,p,"var(--g)");
      }
    } else {
      arrow(x,trial,"var(--g)");
      line([0,0],trial,"var(--mut)",1.5,"4 4");
      point(trial,"var(--mut)",4);
    }
    point(x,"var(--ink)",5);
    if (i===2) point(add(x,add(trial,x,-1),t),"var(--c2)",6);
    if (i>=3) point(add(trial,add(next,trial,-1),t),"var(--c2)",6);
    if (i===4) {
      const [cx,cy]=xy(exact);
      MM.svg("circle",{cx,cy,r:9,fill:"none",stroke:"var(--c1)","stroke-width":2.6},svg);
    }
  }
  let previous=0, frame=0;
  function show(i) {
    const degrees=+angle.value, alpha=+step.value;
    out[0].textContent=degrees+"°"; out[1].textContent=num(alpha);
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",degrees===presets[j][1]&&alpha===presets[j][2]));
    const data=model(degrees*Math.PI/180,alpha);
    const {x,raw,direction,trial,next,exact}=data;
    const point=i<2?x:i===2?trial:next;
    const vector=p=>MM.vector(p.map(v=>-v));
    const change=loss(next)-loss(x);
    const trend = norm(direction)<1e-10 ? "梯度为零，停在驻点。" :
      alpha===0 ? "步长为零，位置不变。" : Math.abs(change)<1e-10 ? "目标相同。" :
      change>0 ? "走过了最低点，目标上升。试着减小步长。" : "目标下降。";
    const notes = [
      ["求环境梯度",`环境梯度为 ${vector(raw)}。深色点是起点，蓝箭头是环境下降方向的 1/4。`],
      ["投影到切线",`去掉橙色虚线所示的法向分量。球面梯度 ξ = ${vector(direction)}，绿箭头为 −ξ/4。`],
      ["走到试探点",`沿绿箭头 −αξ 前进，橙点到达 y。${norm(trial)>1+1e-12?"此时长度大于 1。":"这一步没有位移。"}`],
      ["归一化",`沿过球心的射线把橙点拉回单位圆，得到 y / |y|。${trend}`],
      ["对照指数映射",`蓝圈沿大圆走 ${num(alpha*norm(direction),4)} 弧度，目标为 ${num(loss(exact),5)}。橙点保留归一化结果。`],
    ];
    host.querySelector(".f05-status strong").textContent = notes[i][0];
    host.querySelector(".f05-status div").textContent = notes[i][1];
    const vals = [MM.vector(point),num(norm(point),5),num(loss(x),5),i>=3?num(loss(next),5):"待回缩"];
    host.querySelectorAll("dd").forEach((el,j)=>el.textContent=vals[j]);
    cancelAnimationFrame(frame);
    if (i>0 && i<4 && previous===i-1 && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      const start=performance.now();
      const advance=now=>{
        const t=Math.max(0,Math.min(1,(now-start)/520));
        paint(i,t,data);
        if (t<1) frame=requestAnimationFrame(advance);
      };
      advance(start);
    } else paint(i,1,data);
    previous=i;
  }
  const player=MM.steps(host,{count:5,label:"球面上的梯度下降",render:show});
  buttons.forEach((b,j)=>b.addEventListener("click",()=>{
    angle.value=presets[j][1]; step.value=presets[j][2]; player.reset();
  }));
  [angle,step].forEach(s=>s.addEventListener("input",()=>player.reset()));
});
