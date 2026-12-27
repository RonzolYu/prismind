// C04：z = x²+y²。用倾斜视角下的正交投影拾取手指下的点。
MM.widget("tangent-split", (host) => {
  const radius=1.1, scale=92, s=.39, c=Math.sqrt(1-s*s);
  const vectors=[[0,0,1],[1,0,0],[0,1,0]];
  let x=1,y=0,axis=0;
  host.innerHTML=`<div class="presets"><button type="button">w = e₃</button><button type="button">w = e₁</button><button type="button">w = e₂</button>
    <button type="button">移到顶点</button><button type="button">复原</button></div>
    <div class="cf-legend"><span>原向量 w</span><span>法向分量</span><span>切向分量</span></div>
    <div class="cf-split"><figure>
      <figcaption>在曲面网格内拖动点 p</figcaption>
      <svg viewBox="-220 -254 440 422" class="cf-parabola" role="img" aria-label="抛物面、切平面、原向量及切法分量"></svg>
    </figure><div><b>z = x² + y²</b><div class="cf-controls">
      <label>x <input type="range" min="-1.1" max="1.1" step="0.01"><output></output></label>
      <label>y <input type="range" min="-1.1" max="1.1" step="0.01"><output></output></label></div>
      <dl class="cf-values"><dt>点 p</dt><dd></dd><dt>单位法向 n</dt><dd></dd><dt>切向分量</dt><dd></dd>
      <dt>法向分量</dt><dd></dd></dl></div></div>
    <div class="cf-note" aria-live="polite"></div>`;
  const svg=host.querySelector("svg"), buttons=host.querySelectorAll("button");
  const inputs=host.querySelectorAll("input"), outputs=host.querySelectorAll("output"), fields=host.querySelectorAll("dd");
  const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
  const add=(a,b)=>a.map((v,i)=>v+b[i]), mul=(t,v)=>v.map(a=>a*t);
  const unit=(v)=>mul(1/Math.hypot(...v),v);
  const surface=(a,b)=>[a,b,a*a+b*b];
  const project=([a,b,h])=>[scale*(.8*a-.6*b),-scale*(c*(.6*a+.8*b)+s*h)];
  const path=(points)=>"M"+points.map((v)=>project(v).map(t=>t.toFixed(2)).join(",")).join("L");
  const curve=(d,color,width=1)=>MM.svg("path",{d,stroke:color,"stroke-width":width,fill:"none"},svg);
  const ring=(r)=>Array.from({length:81},(_,k)=>surface(r*Math.cos(k*Math.PI/40),r*Math.sin(k*Math.PI/40)));
  const bg=curve(path(ring(radius))+"Z","var(--axis)",1.6);
  bg.setAttribute("fill","var(--bg)");
  for(let i=1;i<6;i++) curve(path(ring(radius*i/6)),"var(--grid)");
  for(let j=0;j<12;j++) {
    const t=j*Math.PI/12;
    const pts=Array.from({length:41},(_,k)=>{const r=radius*(k-20)/20;return surface(r*Math.cos(t),r*Math.sin(t));});
    curve(path(pts),j%6?"var(--axis)":"var(--mut)").setAttribute("opacity",j%6 ? .45 : .85);
    if(j%6===0) {
      const [tx,ty]=project(pts[40]);
      MM.svg("text",{x:tx+(j?-12:9),y:ty-6},svg).textContent=j?"y":"x";
    }
  }
  const patch=curve("","var(--g)",1.6);
  patch.setAttribute("fill","var(--c3)");patch.setAttribute("fill-opacity",.17);
  const net=curve("","var(--g)");net.setAttribute("opacity",.45);
  const links=curve("","var(--mut)",1.4);links.setAttribute("stroke-dasharray","5 4");
  const arrows=["--c1","--c2","--c3"].map((color,i)=>MM.arrow(svg,`var(${color})`,i?3.5:5));
  const marker=MM.svg("circle",{r:6,fill:"var(--ink)",stroke:"var(--surface)","stroke-width":2},svg);
  const drawPoint=(v)=>{const [a,b]=project(v);return [a/MM.UNIT,-b/MM.UNIT];};
  function draw() {
    const p=surface(x,y), n=unit([-2*x,-2*y,1]), w=vectors[axis];
    const normal=mul(dot(n,w),n), tangent=add(w,mul(-1,normal));
    const a=unit([1,0,2*x]), b=unit([-4*x*y,1+4*x*x,2*y]);
    const at=(u,v)=>add(p,add(mul(u,a),mul(v,b)));
    const h=.72;
    patch.setAttribute("d",path([at(-h,-h),at(h,-h),at(h,h),at(-h,h)])+"Z");
    net.setAttribute("d",[-.36,0,.36].map((k)=>path([at(-h,k),at(h,k)])+path([at(k,-h),at(k,h)])).join(""));
    links.setAttribute("d",path([add(p,tangent),add(p,w),add(p,normal)]));
    [w,normal,tangent].forEach((v,i)=>arrows[i](drawPoint(add(p,v)),drawPoint(p)));
    const [cx,cy]=project(p);marker.setAttribute("cx",cx);marker.setAttribute("cy",cy);
    [p,n,tangent,normal].forEach((v,i)=>{fields[i].textContent=MM.vector(v);});
    [x,y].forEach((value,i)=>{inputs[i].value=value;outputs[i].textContent=MM.number(value,2);});
    buttons.forEach((btn,i)=>{if(i<3)btn.setAttribute("aria-pressed",i===axis);});
    const square=dot(tangent,tangent);
    host.querySelector(".cf-note").textContent=`长度平方　${MM.number(square)} + ${MM.number(1-square)} = 1，切向与法向的内积为 0。`
      +(square<1e-10?"此处原向量完全沿法向，切向分量为零。":square>1-1e-10?"此处原向量已经在切平面内。":"平行四边形的对角线是原向量。画面经过投影，直角在屏幕上可能看起来是斜的。");
  }
  // 在圆片 x²+y² ≤ 1.21 内，投影的第二个坐标对纵深单调。圆周投影成椭圆。
  function move(e) {
    if(!svg.hasPointerCapture(e.pointerId)) return;
    const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const X=q.x/scale, Y=(-q.y/scale-s*radius**2)/c;
    const t=Math.max(1,Math.hypot(X,Y)/radius), u=X/t, v=Y/t;
    const depth=(-c+Math.sqrt(Math.max(0,c*c+4*s*(c*v+s*(radius*radius-u*u)))))/(2*s);
    x=.8*u+.6*depth;y=-.6*u+.8*depth;draw();
  }
  svg.addEventListener("pointerdown",(e)=>{svg.setPointerCapture(e.pointerId);move(e);});
  svg.addEventListener("pointermove",move);
  inputs.forEach((input,i)=>input.addEventListener("input",()=>{
    const value=Number(input.value), lim=Math.sqrt(Math.max(0,radius**2-value**2));
    const clamp=(n)=>Math.max(-lim,Math.min(lim,n));
    if(i===0){x=value;y=clamp(y);}else{y=value;x=clamp(x);}
    draw();
  }));
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{
    if(i<3)axis=i;
    else{x=i===3?0:1;y=0;if(i===4)axis=0;}
    draw();
  }));
  draw();
});
