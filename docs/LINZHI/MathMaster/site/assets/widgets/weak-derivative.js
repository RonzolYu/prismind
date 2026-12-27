// D01：把支撑区间缩放到 (−1,1)，在 x=0 处分段积分，避免把跳跃画成斜坡。
MM.widget("weak-derivative", (host) => {
  host.innerHTML = `<div class="presets">
    <button type="button">折线 |x|</button><button type="button">阶跃 H</button></div>
    <div class="dw-plots">
      <figure><figcaption><b>函数与测试窗口</b>　横轴 x</figcaption>
        <svg viewBox="0 0 310 200" role="img" aria-label="函数与紧支撑光滑测试函数"></svg>
        <div class="dw-key"><span>函数 u</span><span>测试函数 φ</span></div>
      </figure>
      <figure><figcaption><b>带符号的面积</b>　横轴 t</figcaption>
        <svg viewBox="0 0 310 200" role="img" aria-label="负的函数乘测试函数导数，换元后正负面积"></svg>
        <div class="dw-key dw-area"><span>正贡献</span><span>负贡献</span></div>
      </figure>
    </div>
    <div class="dw-controls"><label>中心 a<input type="range" min="-0.65" max="0.65" step="0.01" value="0"><output></output></label>
      <label>半宽 h<input type="range" min="0.05" max="0.34" step="0.01" value="0.3"><output></output></label></div>
    <div class="presets"><button type="button">左移</button><button type="button">对准 0</button><button type="button">右移</button></div>
    <div class="dw-values"><div>−∫ u φ′ dx<b></b></div><div><span></span><b></b></div></div>
    <div class="dw-note" aria-live="polite"></div>`;
  const [left,right]=host.querySelectorAll("svg"), buttons=host.querySelectorAll("button");
  const [center,width]=host.querySelectorAll("input"), [aOut,hOut]=host.querySelectorAll("output");
  const [lhs,rhs]=host.querySelectorAll(".dw-values b"), formula=host.querySelector(".dw-values span");
  const readout=host.querySelector(".dw-note"), anchors=[-.48,0,.48];
  const eta=t=>Math.abs(t)<1?Math.exp(1-1/(1-t*t)):0;
  const slope=t=>Math.abs(t)<1?-2*t*eta(t)/(1-t*t)**2:0;
  const X=t=>165+134*t;
  const trace=(svg,d,stroke,w=1.2,fill="none")=>MM.svg("path",{d,stroke,"stroke-width":w,fill,"stroke-linejoin":"round"},svg);
  const label=(svg,x,y,s,anchor="middle")=>{MM.svg("text",{x,y,"text-anchor":anchor},svg).textContent=s;};
  function axes(svg,y,marks) {
    svg.replaceChildren();
    for (const k of [-1,-.5,0,.5,1]) {
      trace(svg,`M${X(k)},12V172`,k?"var(--grid)":"var(--axis)");
      if(Number.isInteger(k))label(svg,X(k),193,MM.number(k));
    }
    for(const value of marks){
      trace(svg,`M31,${y(value)}H299`,value?"var(--grid)":"var(--axis)");
      label(svg,25,y(value)+5,MM.number(value),"end");
    }
  }
  function simpson(f,l,r) {
    if(l===r) return 0;
    const n=256, step=(r-l)/n;
    let sum=f(l)+f(r);
    for(let j=1;j<n;j++) sum+=(j%2?4:2)*f(l+step*j);
    return sum*step/3;
  }
  let jump=false;
  function draw() {
    const a=Number(center.value), h=Number(width.value), cut=Math.max(-1,Math.min(1,-a/h));
    aOut.textContent=MM.number(a,2);hOut.textContent=MM.number(h,2);
    buttons.forEach((button,j)=>button.setAttribute("aria-pressed",j<2?j===Number(jump):a===anchors[j-2]));
    const Y=y=>168-y*146, Z=y=>92-36*y;
    axes(left,Y,[0,.5,1]);axes(right,Z,[-2,-1,0,1,2]);
    MM.svg("rect",{x:X(a-h),y:12,width:268*h,height:156,fill:"var(--c2)",opacity:.1},left);
    trace(left,jump?"M31,168H165 M165,22H299":"M31,22 L165,168 L299,22","var(--c1)",3);
    if(jump) for(const y of [22,168]) MM.svg("circle",{cx:165,cy:y,r:4,fill:"var(--surface)",stroke:"var(--c1)","stroke-width":2},left);
    const path=(lo,hi,xy)=>Array.from({length:121},(_,j)=>xy(lo+(hi-lo)*j/120).map(v=>v.toFixed(3)).join(",")).join("L");
    const curve=path(-1,1,t=>[X(a+h*t),Y(eta(t))]);
    // 窗口外的零线与阶跃左支重叠，用虚线让两种颜色都可见。
    trace(left,`M31,168H${X(a-h)} M${X(a+h)},168H299`,"var(--c2)",2).setAttribute("stroke-dasharray","5 5");
    trace(left,"M"+curve,"var(--c2)",2.5);
    // 分别在符号不变的区间作图。阶跃左支和右支在断点采用各自的单侧极限。
    const nodes=[-1,Math.min(cut,0),Math.max(cut,0),1];
    let sum=0, comparison=jump?eta(-a/h):0;
    for(let j=0;j<3;j++){
      const l=nodes[j],r=nodes[j+1];if(l===r)continue;
      const positiveSide=l>=cut, sign=positiveSide?1:-1;
      const integrand=t=>-(jump?Number(positiveSide):Math.abs(a+h*t))*slope(t);
      sum+=simpson(integrand,l,r);
      if(!jump) comparison+=sign*h*simpson(eta,l,r);
      const color=r<=0?"var(--c2)":"var(--g)";
      const seg=path(l,r,t=>[X(t),Z(integrand(t))]);
      trace(right,`M${X(l)},92 L${seg} L${X(r)},92Z`,"none",0,color).setAttribute("fill-opacity",.21);
      trace(right,"M"+seg,color,2.4);
    }
    if(Math.abs(cut)<1) trace(right,`M${X(cut)},12V172`,"var(--mut)").setAttribute("stroke-dasharray","3 4");
    lhs.textContent=MM.number(sum,5);rhs.textContent=MM.number(comparison,5);
    formula.textContent=jump?"φ(0)":"∫ sign(x) φ dx";
    readout.textContent=(jump
      ? (a===0?"测试函数的峰顶正好压在跳点，半宽再小，读数仍为 1。":Math.abs(a)>=h?"跳点在窗口外或边缘，φ(0) 为 0。":"窗口跨过跳点，读数为测试函数在 0 处的高度。")
      : (a===0?"对称窗口两侧的面积恰好抵消。向左或向右移动，观察读数怎样变号。":a<0?"测试窗口偏左，斜率 −1 的部分占优。":"测试窗口偏右，斜率 +1 的部分占优。"))
      +(Math.abs(cut)<1?" 面积图中的竖虚线标出 x = 0 的位置。":"");
  }
  buttons.forEach((button,j)=>button.addEventListener("click",()=>{if(j<2)jump=!!j;else center.value=anchors[j-2];draw();}));
  [center,width].forEach(input=>input.addEventListener("input",draw));
  draw();
});
