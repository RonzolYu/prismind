// D03：按百分之一为单位记录实部、虚部，整点判定 |λ|=1，避免浮点比较吞掉圆周。
MM.widget("resolvent-plane", (host) => {
  host.innerHTML = `
    <div class="presets ds-modes" role="group" aria-label="选择算子">
      <button type="button">对角阵</button><button type="button">乘法算子</button>
      <button type="button">单边右移</button><button type="button">Jordan 块</button>
    </div>
    <div class="ds-plane">
      <figure>
        <svg viewBox="-187 -149 374 298" role="img" aria-label="复平面。橙色为谱，绿色等值带显示预解范数。可拖动蓝点，也可使用下方实部和虚部滑块">
          <defs><clipPath id="ds-clip"><rect x="-150" y="-120" width="300" height="240" rx="3"/></clipPath></defs>
          <g class="ds-tints" clip-path="url(#ds-clip)"></g>
          <g class="ds-axes"></g>
          <g class="ds-spec"></g>
          <path class="ds-guide" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="4 3"/>
          <g class="ds-dot">
            <circle r="11" fill="var(--c1)" fill-opacity=".15" stroke="var(--c1)"/>
            <circle r="5" fill="var(--c1)" stroke="var(--surface)" stroke-width="2"/>
          </g>
        </svg>
        <figcaption>橙色为谱。谱外绿色由浅入深表示范数依次超过 2、4、10、20。</figcaption>
      </figure>
      <div class="ds-values">
        <span>算子</span><b></b>
        <span>谱 σ(A)</span><b></b>
        <span>复参数 λ</span><b></b>
        <span>到谱的距离</span><b></b>
        <span>预解范数</span><b></b>
      </div>
    </div>
    <div class="ds-controls">
      <label>实部<input type="range" min="-150" max="150" value="50" step="1"><output></output></label>
      <label>虚部<input type="range" min="-120" max="120" value="20" step="1"><output></output></label>
    </div>
    <div class="presets ds-places" role="group" aria-label="将 λ 移到指定位置">
      <button type="button">λ = 0</button><button type="button">λ = 0.5</button>
      <button type="button">λ = 1</button><button type="button">λ = 1.1</button>
      <button type="button">λ = 0.1i</button>
    </div>
    <div class="ds-note" role="status"></div>`;
  const svg = host.querySelector("svg"), grid = host.querySelector(".ds-axes");
  const tints = host.querySelector(".ds-tints"), spec = host.querySelector(".ds-spec");
  const modes = host.querySelectorAll(".ds-modes button"), places = host.querySelectorAll(".ds-places button");
  const coords = [[0,0],[50,0],[100,0],[110,0],[0,10]], [re,im] = host.querySelectorAll("input");
  const [reOut,imOut] = host.querySelectorAll("output"), values = host.querySelectorAll(".ds-values b");
  const labels = ["diag(0, 1)", "Mf(t) = t f(t)", "S(x₁, …) = (0, x₁, …)", "J = [0, 1; 0, 0]"];
  const spectra = ["{0, 1}", "[0, 1]", "|λ| ≤ 1", "{0}"];
  const label=(x,y,msg)=>{ MM.svg("text",{x,y,"text-anchor":"middle"},grid).textContent=msg; };
  for(let i=-150;i<=150;i+=50){
    MM.svg("path",{d:"M"+i+" -120v240",stroke:i?"var(--grid)":"var(--axis)"},grid);
    label(i,137,MM.number(i/100));
  }
  for(let j=-100;j<=100;j+=50){
    MM.svg("path",{d:"M-150 "+j+"h300",stroke:j?"var(--grid)":"var(--axis)"},grid);
    label(-168,j+4,MM.number(-j/100));
  }
  label(166,5,"实"); label(0,-130,"虚");
  let mode=0;
  function background(){
    tints.replaceChildren(); spec.replaceChildren();
    for(const level of [2,4,10,20]){
      const attrs={fill:"var(--g)","fill-opacity":".11",stroke:"var(--g)","stroke-opacity":".35","stroke-width":.7};
      // 对 Jordan 块，‖R‖=L 的等值圆半径为 √(1/L+1/L²)。
      const r=100/level;
      if(mode===0) for(const cx of [0,100]) MM.svg("circle",{cx,r,...attrs},tints);
      if(mode===1) MM.svg("rect",{x:-r,y:-r,width:100+2*r,height:2*r,rx:r,...attrs},tints);
      if(mode===2) MM.svg("circle",{r:100+r,...attrs},tints);
      if(mode===3) MM.svg("circle",{r:100*Math.sqrt(1/level+1/level**2),...attrs},tints);
    }
    const orange="var(--orange)";
    if(mode===2) MM.svg("circle",{r:100,fill:"var(--tan)","fill-opacity":".84",stroke:orange,"stroke-width":2.4},spec);
    else {
      if(mode===1) MM.svg("path",{d:"M0 0H100",stroke:orange,"stroke-width":5,"stroke-linecap":"round"},spec);
      for(const cx of mode===3?[0]:[0,100]) MM.svg("circle",{cx,r:4.6,fill:orange},spec);
    }
    modes.forEach((b,i)=>b.setAttribute("aria-pressed",String(mode===i)));
    values[0].textContent=labels[mode]; values[1].textContent=spectra[mode];
  }
  function evaluate(x,y){
    const r=Math.hypot(x,y);
    let px=0,py=0;
    if(mode===0) px=x>50?100:0;
    if(mode===1) px=Math.min(100,Math.max(x,0));
    if(mode===2){
      if(x*x+y*y<=10000) return {px:x,py:y,d:0,type:x*x+y*y===10000?"连续谱":"剩余谱"};
      px=100*x/r;py=100*y/r;
    }
    const d=Math.hypot(x-px,y-py)/100;
    if(!d) return {px,py,d,type:mode===1?"连续谱":"点谱"};
    const norm=mode===3?(1+Math.hypot(1,2*d))/(2*d*d):1/d;
    return {px,py,d,norm,type:"预解集"};
  }
  function draw(){
    const x=Number(re.value),y=Number(im.value);
    const {px,py,d,norm,type}=evaluate(x,y);
    host.querySelector(".ds-dot").setAttribute("transform","translate("+x+","+(-y)+")");
    host.querySelector(".ds-guide").setAttribute("d",d?"M"+x+" "+(-y)+"L"+px+" "+(-py):"");
    const z=!y?MM.number(x/100):(!x?"":MM.number(x/100))+(y<0?" − ":x?" + ":"")+(Math.abs(y)===100?"":Math.abs(y)/100)+"i";
    values[2].textContent=z;
    values[3].textContent=MM.number(d,5);
    values[4].textContent=d?MM.number(norm,4):"未定义";
    reOut.textContent=(x/100).toFixed(2); imOut.textContent=(y/100).toFixed(2);
    re.setAttribute("aria-valuetext",reOut.textContent); im.setAttribute("aria-valuetext",imOut.textContent);
    places.forEach((b,i)=>b.setAttribute("aria-pressed",String(x===coords[i][0]&&y===coords[i][1])));
    const reason=d?(mode===3?"此时距离的倒数为 "+MM.number(1/d,4)+"，非正规性使预解范数更大。":"此算子的预解范数等于到谱距离的倒数。"):
      type==="连续谱"?"单射，值域稠密但没有覆盖全空间。值域上的逆无界。":
      type==="剩余谱"?"单射，但值域不稠密。这里值域上的逆甚至有界，却无法解所有右端。":
      "存在非零本征向量。只要有解，就可以叠加任意核向量。";
    host.querySelector(".ds-note").textContent="λ = "+z+"，属于"+type+"。"+reason;
  }
  function select(x,y){re.value=Math.round(x);im.value=Math.round(y);draw();}
  function place(e){
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    select(Math.max(-150,Math.min(150,pt.x)),Math.max(-120,Math.min(120,-pt.y)));
  }
  svg.addEventListener("pointerdown",e=>{if(e.button!==0)return;svg.setPointerCapture(e.pointerId);place(e);});
  svg.addEventListener("pointermove",e=>{if(svg.hasPointerCapture(e.pointerId))place(e);});
  modes.forEach((b,i)=>b.addEventListener("click",()=>{mode=i;background();draw();}));
  places.forEach((b,i)=>b.addEventListener("click",()=>select(...coords[i])));
  for(const slider of [re,im])slider.addEventListener("input",draw);
  background();draw();
});
