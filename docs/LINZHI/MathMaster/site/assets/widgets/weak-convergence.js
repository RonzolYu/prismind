// D01：固定和随频率移动的 L² 测试。图下读数来自精确积分公式。
MM.widget("weak-convergence", (host) => {
  host.innerHTML=`<div class="presets" role="group" aria-label="选择测试函数">
      <button type="button">1</button><button type="button">x / π</button><button type="button">sin(3x)</button><button type="button">跟随 sin(nx)</button></div>
    <div class="dw-controls"><label>频率 n<input type="range" min="1" max="40" step="1" value="3"><output></output></label></div>
    <div class="dw-plots">
      <figure><figcaption><b>曲线</b>　横轴 x</figcaption>
        <svg viewBox="0 0 310 200" role="img" aria-label="正弦函数和所选测试函数"></svg>
        <div class="dw-key"><span>sin(nx)</span><span>测试函数 v</span></div></figure>
      <figure><figcaption><b>内积</b>　横轴 n</figcaption>
        <svg viewBox="0 0 310 200" role="img" aria-label="频率一到四十的内积，圆圈标出当前频率"></svg>
        <div class="dw-key dw-area"><span>当前项</span><span>其他项</span></div></figure>
    </div>
    <div class="dw-values"><div>内积 ⟨sin(nx), v⟩<b></b></div><div>范数 ‖sin(nx)‖₂<b></b></div></div>
    <div class="dw-note" aria-live="polite"></div>`;
  const [wave,seq]=host.querySelectorAll("svg"), buttons=host.querySelectorAll("button");
  const nInput=host.querySelector("input"), output=host.querySelector("output"), note=host.querySelector(".dw-note");
  const [pair,norm]=host.querySelectorAll(".dw-values b");
  const line=(svg,d,stroke,w=1)=>MM.svg("path",{d,stroke,"stroke-width":w,fill:"none","stroke-linejoin":"round"},svg);
  const label=(svg,x,y,s,anchor="middle")=>{MM.svg("text",{x,y,"text-anchor":anchor},svg).textContent=s;};
  const Y=t=>93-71*t, X=k=>36+6.6*k, Z=t=>114-46*t;
  for(let k=0;k<=4;k++)line(wave,`M${37+k*64},10V173`,k?"var(--grid)":"var(--axis)");
  [[37,"0"],[165,"π/2"],[293,"π"]].forEach(([x,text])=>label(wave,x,192,text));
  for(const y of [-1,0,1]){
    line(wave,`M37,${Y(y)}H293`,y?"var(--grid)":"var(--axis)");
    label(wave,28,Y(y)+4,MM.number(y),"end");
  }
  const signal=line(wave,"","var(--c1)",1.9), test=line(wave,"","var(--c2)",2.8);
  test.setAttribute("stroke-dasharray","5 4");
  const pi=Math.PI;
  norm.textContent=MM.number(Math.sqrt(pi/2),5);
  let mode=1;
  function draw(){
    const n=Number(nInput.value);
    output.textContent=n;
    buttons.forEach((btn,i)=>btn.setAttribute("aria-pressed",i===mode));
    const integral=k=>[(1-(-1)**k)/k,(-1)**(k+1)/k,k===3?pi/2:0,pi/2][mode];
    const curve=f=>"M"+Array.from({length:1001},(_,j)=>[(37+256*j/1000).toFixed(2),Y(f(j*pi/1000)).toFixed(3)].join(",")).join("L");
    const f=x=>Math.sin(n*x);
    signal.setAttribute("d",curve(f));
    test.setAttribute("d",curve([()=>1,x=>x/pi,x=>Math.sin(3*x),f][mode]));
    seq.replaceChildren();
    for (const y of [-1,0,1,2]) {
      line(seq,`M36,${Z(y)}H305`,y?"var(--grid)":"var(--axis)");
      label(seq,28,Z(y)+5,MM.number(y),"end");
    }
    for (const k of [1,10,20,30,40])label(seq,X(k),192,k);
    for(let k=1;k<=40;k++){
      const x=X(k), y=Z(integral(k)), active=k===n, color=active?"var(--g)":"var(--c2)";
      line(seq,`M${x},114V${y}`,color,active?3.3:1.8);
      MM.svg("circle",{cx:x,cy:y,r:active?4.6:1.8,fill:active?"var(--surface)":color,stroke:color,"stroke-width":active?2:0},seq);
    }
    pair.textContent=MM.number(integral(n),5);
    note.textContent=[
      "固定 v = 1。偶数个半波完全抵消，奇数个半波剩下 2/n。把 n 调高，奇数项也在变小。",
      "固定 v = x / π。内积的正负交替，绝对值是 1/n。频率加倍，绝对值减半。",
      "固定 v = sin(3x)。只有 n = 3 时两条曲线重合，内积为 π/2。其余各项都等于 0。",
      "测试函数跟着 n 改变，每次内积都等于范数平方 π/2。这种比较不能用来否定弱收敛。"
    ][mode];
  }
  buttons.forEach((btn,i)=>btn.addEventListener("click",()=>{mode=i;draw();}));
  nInput.addEventListener("input",draw);
  draw();
});
