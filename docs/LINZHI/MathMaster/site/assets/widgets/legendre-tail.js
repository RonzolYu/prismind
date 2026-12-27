// E04　c_n 为未归一的 P_n 的系数。解析函数取生成函数中的 r=1/2。
MM.widget("legendre-tail", host => {
  const top=24;
  const h=k=>2/(2*k+1);
  function values(x,n) {
    const p=[1,x];
    for(let k=1;k<n;k++)p.push(((2*k+1)*x*p[k]-k*p[k-1])/(k+1));
    return p;
  }
  const atZero=values(0,top);
  const sets=[
    {name:"解析函数",value:x=>1/Math.sqrt(1.25-x),coeff:k=>2**(-k),bounds:[0,2],
      tip:"生成函数的系数每升一阶就减半。对数刻度上，误差接近一条向下的直线。"},
    {name:"折线 |x|",value:Math.abs,coeff:k=>k%2?0:-(2*k+1)*atZero[k]/((k-1)*(k+2)),bounds:[0,1.25],
      tip:"偶函数的奇数阶系数为零。尖角附近仍有误差，往后每两阶带来的改善越来越小。"},
    {name:"多项式 x³",value:x=>x*x*x,coeff:k=>k===1?.6:k===3?.4:0,bounds:[-1,1],
      tip:"x³ = (3/5)P₁ + (2/5)P₃。纳入第三阶后误差精确为零，图中单列零刻度。"}
  ];
  // 解析尾项从小到大直接累加，避免用两个相近的总能量相减。
  function error(mode,n) {
    const c=sets[mode].coeff;
    let sum=0;
    if(mode===1){
      sum=2/3;
      for(let k=0;k<=n;k++)sum-=h(k)*c(k)**2;
    } else {
      for(let k=mode===0?90:3;k>n;k--)sum+=h(k)*c(k)**2;
    }
    return Math.sqrt(Math.max(0,sum));
  }
  host.innerHTML=`<div class="presets" role="group" aria-label="投影对象">
      ${sets.map(s=>`<button type="button">${s.name}</button>`).join("")}</div>
    <div class="e01-plots">
      <figure><figcaption>原函数与截断</figcaption><svg viewBox="0 0 312 212" role="img" aria-label="原函数及其勒让德投影"></svg>
      <div class="e01-key"><span>原函数</span><span>投影</span></div></figure>
      <figure><figcaption>L² 误差 · 横轴为阶数 N</figcaption><svg viewBox="0 0 312 212" role="img" aria-label="所选函数从零阶至二十四阶的投影误差"></svg>
      <small>纵轴相邻正刻度相差 100 倍，零另列。</small></figure>
    </div>
    <div class="e01-range"><label>截断阶 N<input type="range" min="0" max="24" value="2"><output></output></label></div>
    <dl class="e01-stats"><div><dt>最高阶系数 cₙ</dt><dd></dd></div><div><dt>投影在 0 处的值</dt><dd></dd></div>
      <div><dt>L² 误差</dt><dd></dd></div></dl>
    <div class="e01-note" role="status"></div>`;
  const [graph,tail]=host.querySelectorAll("svg"),slider=host.querySelector("input"),buttons=host.querySelectorAll("button"),stats=host.querySelectorAll("dd");
  const line=(svg,d,color="var(--grid)",w=1)=>MM.svg("path",{d,fill:"none",stroke:color,"stroke-width":w,"stroke-linejoin":"round"},svg);
  const tag=(svg,x,y,t,anchor="middle")=>{MM.svg("text",{x,y,"text-anchor":anchor},svg).textContent=t;};
  const curve=pts=>"M"+pts.map(p=>p.map(t=>t.toFixed(3)).join(",")).join("L");
  const X=k=>51+245*k/top, Y=v=>v===0?179:15-17*Math.log10(v);
  const fmt=v=>Math.abs(v)<1e-14?"0":Math.abs(v)<1e-4?v.toExponential(4):MM.number(v,6);
  const grid=Array.from({length:361},(_,i)=>{const x=i/180-1;return [x,values(x,top)];});
  let mode=0;
  function draw(){
    const n=+slider.value, d=sets[mode], [lo,hi]=d.bounds;
    const coeff=Array.from({length:n+1},(_,k)=>d.coeff(k));
    const projection=p=>coeff.reduce((acc,c,j)=>acc+c*p[j],0);
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",i===mode));
    host.querySelector("output").textContent=n;
    graph.replaceChildren();tail.replaceChildren();
    const u=x=>170+125*x,v=y=>177-156*(y-lo)/(hi-lo);
    for(const x of [-1,-.5,0,.5,1]){
      line(graph,`M${u(x)},15V179`,x?"var(--grid)":"var(--axis)");
      tag(graph,u(x),202,MM.number(x));
    }
    for(const y of [lo,(lo+hi)/2,hi]){
      line(graph,`M45,${v(y)}H295`,y?"var(--grid)":"var(--axis)");
      tag(graph,39,v(y)+5,MM.number(y),"end");
    }
    line(graph,curve(grid.map(([x])=>[u(x),v(d.value(x))])),"var(--c2)",3).setAttribute("stroke-dasharray","6 4");
    line(graph,curve(grid.map(([x,p])=>[u(x),v(projection(p))])),"var(--g)",2.5);
    const errors=Array.from({length:top+1},(_,k)=>error(mode,k));
    ["1","10⁻²","10⁻⁴","10⁻⁶","10⁻⁸","零"].forEach((t,i)=>{
      const y=i===5?179:Y(10**(-2*i));
      line(tail,`M51,${y}H296`,i===5?"var(--axis)":"var(--grid)");
      tag(tail,44,y+4,t,"end");
    });
    for(let j=0;j<=24;j+=6)tag(tail,X(j),202,j);
    line(tail,`M${X(n)},9V185`,"var(--axis)",1.3);
    const pts=errors.map((v,k)=>[X(k),Y(v)]);
    line(tail,curve(pts.filter((p,k)=>errors[k]>0)),"var(--g)",2);
    pts.forEach(([cx,cy],k)=>MM.svg("circle",{cx,cy,r:k===n?5.3:2.4,fill:k===n?"var(--c2)":"var(--g)",stroke:"var(--surface)","stroke-width":1},tail));
    [d.coeff(n),projection(atZero),errors[n]].forEach((z,i)=>{stats[i].textContent=fmt(z);});
    host.querySelector(".e01-note").textContent=d.tip;
  }
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{mode=i;draw();}));
  slider.addEventListener("input",draw);
  draw();
});
