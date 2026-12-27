// D04：Dirichlet Green 算子。曲线用采样点绘制，误差由 Parseval 等式计算。
MM.widget("green-expansion", (host) => {
  host.innerHTML = `
    <div class="presets ds-entries" role="group" aria-label="选择输入函数 f">
      <button type="button">x</button><button type="button">x(1 − x)</button>
      <button type="button">sin(πx) + ½ sin(3πx)</button>
    </div>
    <div class="presets ds-target" role="group" aria-label="选择重建目标">
      <button type="button">重建 f</button><button type="button">重建 Kf</button>
    </div>
    <div class="ds-charts">
      <figure>
        <figcaption>特征值 λₙ（纵轴取对数）</figcaption>
        <svg viewBox="0 0 256 184" role="img" aria-label="特征值随着序号按平方倒数衰减，实心点为已取的项">
          <g class="ds-spectral ds-axes"></g>
        </svg>
      </figure>
      <figure>
        <figcaption><span class="ds-true">目标</span><span class="ds-sum">前 N 项之和</span></figcaption>
        <svg viewBox="0 0 356 256" role="img" aria-label="横轴为 x，橙色虚线为目标函数，绿色实线为特征展开部分和">
          <g class="ds-fn ds-axes"></g>
          <path class="ds-partial" fill="none" stroke="var(--g)" stroke-width="3.5" stroke-linejoin="round"/>
          <path class="ds-exact" fill="none" stroke="var(--orange)" stroke-width="2.4" stroke-dasharray="6 4"/>
        </svg>
      </figure>
    </div>
    <div class="ds-summary">
      <div>已取项数 N<b></b></div>
      <div>特征值 λ<sub>N</sub><b></b></div>
      <div>第 N 项系数<b></b></div>
      <div>L² 误差<b></b></div>
    </div>
    <div role="status" class="ds-note"></div>`;
  const entries = host.querySelectorAll(".ds-entries button"), targets = host.querySelectorAll(".ds-target button");
  const spec = host.querySelector(".ds-spectral"), fn = host.querySelector(".ds-fn");
  const vals = host.querySelectorAll(".ds-summary b"), exact = host.querySelector(".ds-exact");
  const partial = host.querySelector(".ds-partial"), note = host.querySelector(".ds-note");
  const pi = Math.PI, root2 = Math.SQRT2, last = 12;
  const sine = (n,x) => x === 1 ? 0 : Math.sin(n*pi*x);
  const eigen = n => 1/(n*pi)**2;
  // norm2 两个分量依次对应输入与输出的精确范数平方。
  const data = [
    {f:x=>x, K:x=>(x-x**3)/6,
     c:n=>root2*(n%2?1:-1)/(n*pi), norm2:[1/3, 2/945], top:[1.25,.08]},
    {f:x=>x*(1-x), K:x=>(x-2*x**3+x**4)/12,
     c:n=>n%2?4*root2/(n*pi)**3:0, norm2:[1/30, 31/90720], top:[.28,.032]},
    {f:x=>sine(1,x)+sine(3,x)/2, K:x=>eigen(1)*sine(1,x)+eigen(3)*sine(3,x)/2,
     c:n=>(n===1?1:n===3 ? .5 : 0)/root2, norm2:[5/8, (1+.25/81)/(2*pi**4)], top:[1.2,.12]}
  ];
  const text = (g,x,y,msg,anchor="middle")=>{
    MM.svg("text",{x,y,"text-anchor":anchor},g).textContent = msg;
  };
  const line = (g,d,axis=false)=>MM.svg("path",{d,fill:"none",stroke:axis?"var(--axis)":"var(--grid)"},g);
  const spectralY = v=>19-61*(1+Math.log10(v));
  for(const v of [.1,.01,.001]){
    const y=spectralY(v);
    line(spec,"M42 "+y+"h203");
    text(spec,36,y+4,String(v),"end");
  }
  line(spec,"M42 6V158H245",true);
  const dots=[];
  for(let n=1;n<=last;n++){
    const cx=51+(n-1)*17,cy=spectralY(eigen(n));
    line(spec,"M"+cx+" 158V"+cy);
    dots.push(MM.svg("circle",{cx,cy,"stroke-width":1.5},spec));
    if(n===1||n%2===0)text(spec,cx,175,n);
  }
  text(spec,249,175,"n");
  let input=0, target=0, frame=0;
  const xCoord = x=>48+285*x;
  const yCoord = y=>220-200*y/data[input].top[target];
  function curve(f){
    const pts=[];
    for(let i=0;i<=360;i++){
      const x=i/360;
      pts.push(xCoord(x).toFixed(2)+" "+yCoord(f(x)).toFixed(2));
    }
    return "M"+pts.join("L");
  }
  function axes(){
    entries.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===input)));
    targets.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===target)));
    fn.replaceChildren();
    for(let i=0;i<=4;i++){
      const t=i/4,x=xCoord(t),y=220-200*t;
      line(fn,"M"+x+" 20V220",!i);
      line(fn,"M48 "+y+"H333",!i);
      text(fn,x,241,MM.number(t));
      text(fn,41,y+4,MM.number(t*data[input].top[target],4),"end");
    }
    text(fn,348,241,"x");
    exact.setAttribute("d",curve(target?data[input].K:data[input].f));
  }
  const number = v=>v===0?"0":Number(v.toPrecision(4)).toString().replaceAll("-","−");
  function render(N){
    frame=N;
    const model=data[input], coeff=[];
    let err2=model.norm2[target];
    for(let n=1;n<=N;n++){
      const a=model.c(n)*(target?eigen(n):1);
      coeff.push(a);
      err2-=a*a;
    }
    if(input===2 && N>=3)err2=0;
    partial.setAttribute("d",curve(x=>root2*coeff.reduce((s,a,i)=>s+a*sine(i+1,x),0)));
    dots.forEach((dot,i)=>{
      const active=i+1===N;
      dot.setAttribute("r",active?5:3.4);
      dot.setAttribute("fill",active?"var(--c1)":i<N?"var(--g)":"var(--surface)");
      dot.setAttribute("stroke",active?"var(--c1)":i<N?"var(--g)":"var(--axis)");
    });
    vals[0].textContent=N;
    vals[1].textContent=N?number(eigen(N)):"—";
    vals[2].textContent=N?number(coeff[N-1]):"—";
    vals[3].textContent=number(Math.sqrt(Math.max(0,err2)));
    const msg = !N?"从零函数出发。每步多取一个正弦方向，蓝点标出刚取的特征值。":
      input===2 && N>=3?"只用到第 1、3 两个方向，已经精确重建。后续特征值虽非零，对应系数都为零。":
      !coeff[N-1]?"这一项系数为零，曲线和误差都保持不变。":
      target?"第 "+N+" 个方向的输入系数乘以 "+number(eigen(N))+" 后才加入。频率越高，缩小得越多。":
      input===0?"所有部分和在 x = 1 处都为零。留意右端附近的波动，再对照 L² 误差。":
      input===1?"输入关于 x = ½ 对称。偶数项的正弦关于中点反对称，投影会抵消。":
      "第一项已经取到。继续到第 3 项，看看曲线两侧如何变化。";
    note.textContent=msg;
  }
  axes();
  const player=MM.steps(host,{count:last+1,render,label:"逐项重建",interval:1550});
  entries.forEach((b,i)=>b.addEventListener("click",()=>{input=i;axes();player.reset();}));
  targets.forEach((b,i)=>b.addEventListener("click",()=>{target=i;axes();render(frame);}));
});
