// F04：三维正投影。物体顶点随同一 SE(3) 元素运动，不对屏幕上的点插值。
MM.widget("f-rigid-turn", host => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="选取旋转轴与角度">
      <button type="button">竖轴 90°</button><button type="button">体对角线</button>
      <button type="button">极小角</button><button type="button">半周</button>
      <button type="button">整周</button>
    </div>
    <div class="f04-grid">
      <figure class="f04-scene">
        <svg viewBox="-160 -160 320 320" role="img" aria-label="刚体与标记点轨迹的正投影"></svg>
        <figcaption>虚框为初态，虚线为过原点的旋转轴。橙点从 e₁ 出发，蓝点从原点出发。采用正投影，轨迹画在表面上方。</figcaption>
      </figure>
      <div class="f04-panel">
        <div class="f04-fields">
          <label>轴分量 x<input type="range" min="-1" max="1" step=".1" value="0"><output></output></label>
          <label>轴分量 y<input type="range" min="-1" max="1" step=".1" value="0"><output></output></label>
          <label>轴分量 z<input type="range" min="-1" max="1" step=".1" value="1"><output></output></label>
          <label>转角 θ<input type="range" min="0" max="360" step="1" value="90"><output></output></label>
          <label>视角<input type="range" min="-180" max="180" step="1" value="32"><output></output></label>
        </div>
        <label><input type="checkbox">边转边走 · 身体速度 v = e₁</label>
        <div class="f04-axis"></div>
        <div class="f04-matrix"><i>R =</i><div class="matrix" aria-label="旋转矩阵，按行排列"></div></div>
        <div class="f04-test"></div>
      </div>
    </div>
    <div class="f04-info" role="status"></div>`;
  const root = host.querySelector("svg"), axis = host.querySelector(".f04-axis");
  const matrix = host.querySelector(".matrix"), check = host.querySelector(".f04-test");
  const info = host.querySelector(".f04-info"), walk = host.querySelector('[type="checkbox"]');
  const inputs = [...host.querySelectorAll('[type="range"]')], outputs = host.querySelectorAll("output");
  const {sin,cos,PI,hypot,abs} = Math, rad = PI/180;
  const unit = [[1,0,0],[0,1,0],[0,0,1]], origin = [0,0,0];
  const scale = (k,x) => x.map(v=>k*v);
  const dot = (x,y) => x.reduce((s,v,i)=>s+v*y[i],0);
  const plus = (x,y) => x.map((v,i)=>v+y[i]);
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
  const apply = (M,v) => M.map(row=>dot(row,v));
  const normed = v => scale(1/hypot(...v),v);
  const transpose = M => M[0].map((_,i)=>M.map(row=>row[i]));
  const vec = v => "("+v.map(x=>MM.number(x,4)).join(", ")+")";
  const fmt = x => abs(x)>0 && abs(x)<1e-10 ? x.toExponential(1) : MM.number(x,5);

  // 在时刻 t 的真实姿态与原点位置，V(tΩ) 乘的是 tv。
  function pose(u,angle,t,moving) {
    const a = t*angle, q = a*a, small = abs(a)<1e-3;
    const f = small ? 1-q/6+q*q/120 : sin(a)/a;
    const g = small ? .5-q/24+q*q/720 : 2*sin(a/2)**2/q;
    const k = small ? 1/6-q/120+q*q/5040 : (a-sin(a))/(a*q);
    const omega = scale(a,u);
    const combine = (v,b,c) => {
      const w = cross(omega,v);
      return plus(v,plus(scale(b,w),scale(c,cross(omega,w))));
    };
    return {R:transpose(unit.map(v=>combine(v,f,g))),p:moving?scale(t,combine(unit[0],g,k)):origin};
  }
  // 从 R 独立恢复最短旋转向量。半周取最大对角元所对应的投影列。
  function shortest(R) {
    const c = Math.min(1,Math.max(-1,(R[0][0]+R[1][1]+R[2][2]-1)/2));
    const w = scale(.5,[R[2][1]-R[1][2],R[0][2]-R[2][0],R[1][0]-R[0][1]]);
    const s = hypot(...w), phi = Math.atan2(s,c);
    let log;
    if (phi<1e-4) log = scale(1+phi*phi/6,w);
    else if (PI-phi<.1) {
      const j = [0,1,2].reduce((m,i)=>R[i][i]>R[m][m]?i:m);
      const col = R.map((row,i)=>(row[j]+R[j][i])/2-(i===j?c:0));
      log = scale(s>1e-12 && dot(w,col)<0?-phi:phi,normed(col));
    } else log = scale(phi/s,w);
    return {phi,log};
  }
  function draw(u,angle,yaw,moving,{R,p}) {
    const {svg} = MM, zoom = moving?68:106, tilt = .49;
    const right = [cos(yaw),sin(yaw),0], up = [-sin(yaw)*sin(tilt),cos(yaw)*sin(tilt),cos(tilt)];
    const eye = cross(right,up);
    const project = v=>[zoom*dot(right,v),-zoom*dot(up,v)];
    const path = points=>"M"+points.map(p=>project(p).join(",")).join("L");
    const line = (points,color,width,dash="") => svg("path",{d:path(points),stroke:color,"stroke-width":width,
      "stroke-dasharray":dash||"none",fill:"none","stroke-linejoin":"round"},root);
    const marker = (x,color,r) => {
      const [cx,cy]=project(x);
      svg("circle",{cx,cy,r,fill:color,stroke:"var(--surface)","stroke-width":1.6},root);
    };
    root.replaceChildren();
    const guide = 120/zoom;
    for (let i=-2;i<=2;i++) {
      const b = guide*i/4;
      line([[-guide*.72,b,0],[guide*.72,b,0]],"var(--grid)",1);
      line([[b,-guide*.72,0],[b,guide*.72,0]],"var(--grid)",1);
    }
    unit.forEach((v,i)=>{
      line([scale(-.23*guide,v),scale(guide,v)],"var(--axis)",1.2);
      const [x,y]=project(scale(guide*1.13,v));
      svg("text",{x:x+(i===2?10:0),y:y+4,"text-anchor":"middle"},root).textContent="xyz"[i];
    });
    const pole=scale(145/zoom,u);
    line([scale(-1,pole),pole],"var(--g)",1.7,"6 4");
    marker(pole,"var(--g)",3.6);
    const vertices = [unit[0],[-.47,-.56,-.24],[-.47,.44,-.24],[-.47,-.08,.54]];
    const faces = [[0,1,2],[0,2,3],[0,3,1],[1,2,3]];
    for (let i=0;i<4;i++) for(let j=0;j<i;j++) line([vertices[i],vertices[j]],"var(--axis)",1.15,"3 4");
    const points = vertices.map(v=>plus(p,apply(R,v)));
    // 凸四面体，按与对顶点相反的法向做背面剔除。
    const colors = ["var(--c1)","var(--c3)","var(--g)","var(--orange)"];
    faces.forEach(([i,j,k],f)=>{
      const a = points[i], b = points[j], c = points[k], opposite = points[6-i-j-k];
      const n = cross(plus(b,scale(-1,a)),plus(c,scale(-1,a)));
      if(dot(n,eye)*dot(n,plus(opposite,scale(-1,a)))>=0) return;
      svg("path",{d:path([a,b,c])+"Z",fill:colors[f],"fill-opacity":.87,
        stroke:"var(--surface)","stroke-width":1.25,"stroke-linejoin":"round"},root);
    });
    const poses=Array.from({length:97},(_,i)=>pose(u,angle,i/96,moving));
    line(poses.map(({R,p})=>plus(p,apply(R,unit[0]))),"var(--c2)",2.3);
    if(moving) line(poses.map(s=>s.p),"var(--c1)",2.7);
    line([p,points[0]],"var(--ink)",1.3,"2 3");
    marker(p,"var(--c1)",5); marker(points[0],"var(--c2)",5.5);
  }
  const buttons = [...host.querySelectorAll("button")];
  function render(){
    const vals = inputs.map(x=>Number(x.value));
    const tiny=vals[3]>0 && vals[3]<.001;
    vals.forEach((v,i)=>{
      outputs[i].textContent=MM.number(v,4)+(i>2?"°":"");
      inputs[i].setAttribute("aria-valuetext",outputs[i].textContent);
    });
    const v=vals.slice(0,3), degrees=vals[3];
    const missing=hypot(...v)===0;
    // 保留画框和控件位置，滑过零轴时手指下的滑块不会跳走。
    matrix.parentElement.style.visibility=missing?"hidden":"visible";
    if(missing) {
      root.replaceChildren();
      MM.svg("text",{x:0,y:4,"text-anchor":"middle"},root).textContent="请给旋转轴一个非零分量";
      axis.textContent="单位轴未定义";
      check.textContent="等待有效的旋转轴";
      info.textContent="三个分量都为零，无法确定单位轴。请移动任一轴分量。";
      return;
    }
    const u=normed(v), t=degrees*rad, moving=walk.checked;
    const {R,p}=pose(u,t,1,moving), {phi,log}=shortest(R);
    const orth=hypot(...R.flatMap((row,i)=>R.map((col,j)=>dot(row,col)-(i===j?1:0))));
    const det=dot(R[0],cross(R[1],R[2]));
    axis.textContent="单位轴 u = "+vec(u);
    matrix.innerHTML=R.flat().map(x=>`<span>${MM.number(x,tiny?6:4)}</span>`).join("");
    check.textContent=`det R = ${fmt(det)}　正交残差 ${fmt(orth)}`;
    const note=degrees===180?"半周时最短对数不唯一，反向轴也给出同一姿态。":
      abs(degrees-180)<=5?"接近半周。由对称部分找轴，用反对称部分选向。到 180° 时最短对数不唯一。":
      degrees===0||degrees===360?"姿态为单位阵，最短对数为零。":
      tiny?"小角系数用级数求值。":"";
    const logText=tiny?"("+log.map(x=>MM.number(x,8)).join(", ")+")":vec(log);
    info.innerHTML=`<div>最小角 ${MM.number(phi/rad,4)}°　最短旋转向量（弧度）${degrees===180?"±":""}${logText}</div>
      <div>蓝点 p = ${vec(p)}　橙点 Re₁ + p = ${vec(plus(p,apply(R,unit[0])))}</div>
      <strong>${note}</strong>`;
    draw(u,t,vals[4]*rad,moving,{R,p});
  }
  inputs.forEach((x,i)=>x.addEventListener("input",()=>{if(i===3) inputs[3].step=1;render();}));
  walk.addEventListener("change",render);
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{
    if(i===0 || i===1) inputs.slice(0,3).forEach((x,j)=>x.value=i===1||j===2?1:0);
    inputs[3].step=i===2?"any":1;
    inputs[3].value=[90,120,.0001,180,360][i];
    render();
  }));
  render();
});
