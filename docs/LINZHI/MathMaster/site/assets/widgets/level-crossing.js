// C03：约束失秩与逆映射不连续，用不同的实验分别观察。
MM.widget("level-crossing", (host) => {
  host.innerHTML=`<div class="cf-twins">
    <section><b>约束 xy = c</b><div class="cf-grid"></div>
      <div class="cf-controls"><label>c<input type="range" min="-4" max="4" step="0.1" value="1"><output></output></label></div>
      <div class="presets"><button type="button">c = −1</button><button type="button">c = 0</button><button type="button">c = 1</button></div>
      <div class="cf-note" aria-live="polite"></div></section>
    <section><b>开区间上的 8 字曲线</b><figure>
      <figcaption>蓝色为负参数，橙色为正参数</figcaption>
      <svg viewBox="-132 -132 264 264" class="cf-eight" role="img" aria-label="开区间上正弦曲线的两支与当前点"></svg></figure>
      <div class="cf-controls"><label>t / π<input type="range" min="-0.999" max="0.999" step="0.001" value="0.75"><output></output></label></div>
      <div class="presets"><button type="button">t = 0</button><button type="button">0.9π</button><button type="button">0.99π</button><button type="button">0.999π</button></div>
      <div class="cf-note" aria-live="polite"></div></section></div>`;
  const [c,t]=host.querySelectorAll("input"), [cv,tv]=host.querySelectorAll("output");
  const [left,right]=host.querySelectorAll(".cf-note");
  const plane=MM.plane(host.querySelector(".cf-grid"),"c = 0 时检查原点附近的四条支路","双曲线或两条相交坐标轴");
  plane.setGrid([1,0,0,1]);
  const path=(g,color,width=2)=>MM.svg("path",{stroke:color,"stroke-width":width,fill:"none","stroke-linecap":"round"},g);
  const level=path(plane.root,"var(--g)",3);
  const singular=MM.svg("circle",{cx:0,cy:0,r:6,fill:"var(--c2)",stroke:"var(--surface)","stroke-width":2},plane.root);
  const svg=host.querySelector(".cf-eight");
  const drawLine=(d,color,w)=>path(svg,color,w).setAttribute("d",d);
  for(const k of [-100,-50,0,50,100]) drawLine(`M-122,${k}H122M${k},-122V122`,k?"var(--grid)":"var(--axis)",1);
  for(const k of [-1,1]) {
    MM.svg("text",{x:100*k,y:16,"text-anchor":"middle"},svg).textContent=MM.number(k);
    MM.svg("text",{x:-5,y:-100*k+4,"text-anchor":"end"},svg).textContent=MM.number(k);
  }
  const point=(u)=>[Math.sin(u*Math.PI),Math.sin(2*u*Math.PI)];
  const loc=([x,y])=>`${100*x},${-100*y}`;
  [-1,1].forEach((sign,i)=>drawLine("M"+Array.from({length:201},(_,k)=>loc(point(sign*k/200))).join("L"),["var(--c1)","var(--c2)"][i],2.5));
  const radius=path(svg,"var(--mut)",1.5);radius.setAttribute("stroke-dasharray","4 3");
  const ring=MM.svg("circle",{cx:0,cy:0,r:7,fill:"none",stroke:"var(--ink)","stroke-width":1.4},svg);
  const marker=MM.svg("circle",{r:4.5,fill:"var(--g)",stroke:"var(--surface)","stroke-width":1.2},svg);
  const buttons=host.querySelectorAll("button"), choices=[-1,0,1,0,.9,.99,.999];
  function draw() {
    const a=Number(c.value),u=Number(t.value);
    cv.textContent=MM.number(a);tv.textContent=MM.number(u);
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",choices[i]===(i<3?a:u)));
    const branch=(sign)=>MM.path(Array.from({length:121},(_,j)=>{
      const x=sign*3.6*Math.pow(Math.abs(a)/3.6**2,j/120);
      return [x,a/x];
    }));
    level.setAttribute("d",a?branch(1)+branch(-1):"M-180,0H180M0,-180V180");
    singular.style.display=a?"none":"";
    left.textContent = a ? `曲线在第${a>0?"一、三":"二、四"}象限。点 (1, ${MM.number(a)}) 处导数为 [${MM.number(a)}, 1]，秩为 1。`
      : "两轴交于原点，那里导数为 [0, 0]。移去交点后，小邻域分成四支。";
    const b=point(u);
    radius.setAttribute("d","M0,0L"+loc(b));
    marker.setAttribute("cx",100*b[0]);marker.setAttribute("cy",-100*b[1]);
    ring.setAttribute("r",u===0?8:7);
    right.textContent=`到参数 0 的距离为 ${MM.number(Math.abs(u)*Math.PI,4)}，像点到原点的距离为 ${MM.number(Math.hypot(...b),4)}。`
      +(u===0?"开区间内只有这个参数映到原点。":Math.abs(u)>.85?"像点靠近原点，参数却远离 0。":"依次选右边三个预设，比较两种距离。");
  }
  [c,t].forEach((input)=>input.addEventListener("input",draw));
  buttons.forEach((btn,i)=>btn.addEventListener("click",()=>{(i<3?c:t).value=choices[i];draw();}));
  draw();
});
