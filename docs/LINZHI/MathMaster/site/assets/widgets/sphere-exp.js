// C08：单位球的解析测地线。正投影的视线为 (0,−cos e,sin e)。
MM.widget("sphere-exp", (host) => {
  host.innerHTML=`
    <div class="presets" role="group" aria-label="选择初速度长度">
      <button type="button">四分之一圈</button><button type="button">到反极点</button>
      <button type="button">长弧</button><button type="button">一整圈</button>
    </div>
    <div class="cm-duo cm-exp">
      <figure><figcaption>北极切平面 · 初速度 v</figcaption>
        <svg viewBox="-142 -142 284 284" role="img" aria-label="从切平面原点出发的初速度，内外圆半径分别为 π 与 2π">
          <circle r="106" fill="var(--bg)" stroke="var(--axis)"/>
          <circle r="53" fill="var(--mint)" stroke="var(--g)" stroke-dasharray="4 3"/>
          <path d="M-114 0H114M0 -114V114" stroke="var(--axis)"/>
          <text x="124" y="4">x</text><text x="0" y="-122">y</text>
          <text x="-44" y="-38">π</text><text x="-87" y="-77">2π</text>
          <g class="cm-velocity"></g><circle r="3" fill="var(--g)"/>
          <circle class="cm-tv" r="5.5" stroke="var(--surface)" stroke-width="1.5" fill="var(--c2)"/>
        </svg>
      </figure>
      <figure><figcaption>球面 · 从 p 出发</figcaption>
        <svg viewBox="-142 -142 284 284" role="img" aria-label="从北极出发的大圆弧，实线位于球面前侧，虚线位于背侧">
          <circle r="108" fill="var(--mint)" stroke="var(--axis)"/>
          <g class="cm-net" stroke="var(--axis)" stroke-width=".8" fill="none"></g>
          <g class="cm-exp-arc" fill="none" stroke="var(--g)" stroke-width="3.3" stroke-linecap="round"></g>
          <circle class="cm-north" r="4.3" fill="var(--c1)"/>
          <text class="cm-p">p</text><text class="cm-neg">−p</text>
          <circle class="cm-exp-at" r="5.6" fill="var(--c2)" stroke="var(--surface)" stroke-width="1.6"/>
        </svg>
      </figure>
    </div>
    <div class="cm-controls">
      <label>长度 ‖v‖ <input type="range" min="0" max="24" value="6"><output></output></label>
      <label>方位 φ <input type="range" min="-180" max="180" step="15" value="0"><output></output></label>
    </div>
    <div class="cm-note" role="status"></div>
    <div class="cm-tip">橙点分别表示 tv 和 expₚ(tv)。球面实线在正面，虚线在背面。</div>`;
  const [length,azimuth]=host.querySelectorAll("input"), [lOut,aOut]=host.querySelectorAll("output");
  const speeds=[6,12,18,24], buttons=host.querySelectorAll("button");
  const pi=Math.PI, e=.58, c=Math.cos(e),s=Math.sin(e), R=108;
  const project=([x,y,z])=>[R*x,-R*(s*y+c*z),-c*y+s*z];
  const point=(theta,phi)=>[Math.sin(theta)*Math.cos(phi),Math.sin(theta)*Math.sin(phi),Math.cos(theta)];
  function put(sel,[x,y],isText=false){
    const el=host.querySelector(sel); el.setAttribute(isText?"x":"cx",x); el.setAttribute(isText?"y":"cy",y);
  }
  // 把跨越轮廓的线分开画，避免把背面弧线误当成近处的轨迹。
  function traces(at,steps){
    const d=["",""];
    let a=project(at(0)),prev=-1;
    for(let i=1;i<=steps;i++){
      const b=project(at(i/steps)), k=a[2]+b[2]<0?1:0;
      if(k!==prev) d[k]+="M"+a[0]+","+a[1];
      d[k]+="L"+b[0]+","+b[1]; prev=k;
      a=b;
    }
    return d;
  }
  const grid=host.querySelector(".cm-net");
  for(let j=0;j<12;j++) MM.svg("path",{d:traces(t=>point(pi*t,j*pi/6),72)[0]},grid);
  for(let j=1;j<6;j++) MM.svg("path",{d:traces(t=>point(j*pi/6,2*pi*t),120)[0]},grid);
  const arc=host.querySelector(".cm-exp-arc");
  const far=MM.svg("path",{"stroke-dasharray":"4 5",opacity:".68","stroke-width":2.2},arc);
  const near=MM.svg("path",{},arc);
  const velocity=MM.arrow(host.querySelector(".cm-velocity"),"var(--c1)",3);
  put(".cm-north",project([0,0,1])); put(".cm-p",[-13,-R*c-6],true); put(".cm-neg",[-15,R*c+14],true);
  const showPi=n=>{
    const gcd=(a,b)=>b===0?a:gcd(b,a%b);
    const num=Math.round(n*144), g=gcd(num,144);
    return num===0?"0":(num===g?"":num/g)+"π"+(g===144?"":"/"+(144/g));
  };
  function params(){
    const a=Number(length.value)/12, deg=Number(azimuth.value), phi=deg*pi/180;
    const dx=53*a*Math.cos(phi),dy=53*a*Math.sin(phi);
    velocity([dx/MM.UNIT,dy/MM.UNIT]);
    lOut.textContent=showPi(a); aOut.textContent=deg+"°";
    length.setAttribute("aria-valuetext",lOut.textContent);
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(Number(length.value)===speeds[j])));
    return {a,phi,dx,dy};
  }
  let config=params();
  function draw(t){
    const {a,phi,dx,dy}=config, b=t*a*pi;
    put(".cm-tv",[t*dx,-t*dy]);
    const [front,back]=traces(u=>point(u*b,phi),Math.max(1,Math.ceil(120*b/pi)));
    near.setAttribute("d",front); far.setAttribute("d",back);
    put(".cm-exp-at",project(point(b,phi)));
  }
  let last=0, id;
  const player=MM.steps(host,{count:13,label:"球面指数映射",render:i=>{
    const {a,phi}=config, t=i/12, b=a*t, dist=Math.min(b,2-b);
    cancelAnimationFrame(id);
    if(Math.abs(last-i)===1 && matchMedia("(prefers-reduced-motion: no-preference)").matches){
      const from=last/12, start=performance.now();
      const frame=now=>{
        const u=Math.min(1,Math.max(0,(now-start)/560));
        draw(from+u*(t-from));
        if(u<1) id=requestAnimationFrame(frame);
      };
      id=requestAnimationFrame(frame);
    } else draw(t);
    last=i;
    const status=b>1?"长弧已超过最短距离。":b===1?"到达反极点，最短路线不唯一。":b===0?"位于起点。":"此段为最短弧。";
    host.querySelector(".cm-note").textContent="t = "+i+"/12，球面点 "+MM.vector(point(b*pi,phi))+"。已走 "+showPi(b)+"，最短距离 "+showPi(dist)+"。"+status;
  }});
  function reset(){config=params();last=0;player.reset();}
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{length.value=speeds[i];reset();}));
  length.addEventListener("input",reset); azimuth.addEventListener("input",reset);
});
