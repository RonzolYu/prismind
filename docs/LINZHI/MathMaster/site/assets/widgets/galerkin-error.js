// E01　(0,π) 上的正弦 Galerkin 解，误差由两种正交分解直接计算。
MM.widget("galerkin-error", host => {
  const pi=Math.PI, s=pi/3, max=24;
  const sets=[
    {name:"均匀源", u:x=>x*(pi-x)/2, c:k=>k%2?4/(pi*k**3):0,
      energy:pi**3/12, mass:pi**5/120,
      info:"均匀源关于中点对称，偶数频率的系数为零。比较 N = 1、2、3 的误差。"},
    {name:"单点加载", u:x=>Math.min(x,s)*(pi-Math.max(x,s))/pi, c:k=>k%3?2*Math.sin(k*s)/(pi*k*k):0,
      energy:s*(pi-s)/pi, mass:s*s*(pi-s)**2/(3*pi),
      info:"尖角在 π/3，三的倍数频率在这里恰为零。位移已很接近时，斜率仍可能差得较多。"},
    {name:"两种频率", u:x=>Math.sin(x)+Math.sin(4*x)/4, c:k=>k===1?1:k===4?.25:0,
      energy:pi, mass:17*pi/32,
      info:"精确解只含第一和第四个方向。达到 N = 4 后，两个误差同时为零。"}
  ];
  host.innerHTML=`<div class="presets" role="group" aria-label="载荷类型">
    ${sets.map(d=>`<button type="button">${d.name}</button>`).join("")}</div>
    <div class="e01-plots">
      <figure><figcaption>位移 u(x)</figcaption><svg viewBox="0 0 312 202" role="img" aria-label="精确解与有限项正弦近似"></svg>
      <div class="e01-key"><span>精确解</span><span>近似解</span></div></figure>
      <figure><figcaption>误差随基函数个数变化</figcaption><svg viewBox="0 0 312 202" role="img" aria-label="能量误差与 L² 误差对数刻度，零误差单列"></svg>
      <div class="e01-key"><span>能量范数</span><span>L² 范数</span></div></figure>
    </div>
    <div class="e01-range"><label>基函数个数 N<input type="range" min="1" max="24" value="1" step="1"><output></output></label></div>
    <dl class="e01-stats"><div><dt>新增系数 cₙ</dt><dd></dd></div>
      <div><dt>能量误差</dt><dd></dd></div><div><dt>L² 误差</dt><dd></dd></div></dl>
    <div class="e01-note" role="status"></div>`;
  const [sol,err]=host.querySelectorAll("svg"), slider=host.querySelector("input"), buttons=host.querySelectorAll("button");
  const stats=host.querySelectorAll("dd"), tip=host.querySelector(".e01-note");
  const line=(svg,d,color="var(--grid)",w=1)=>MM.svg("path",{d,fill:"none",stroke:color,"stroke-width":w,"stroke-linejoin":"round"},svg);
  const tag=(svg,x,y,msg,anchor="middle")=>{MM.svg("text",{x,y,"text-anchor":anchor},svg).textContent=msg;};
  const curve=pts=>"M"+pts.map(pt=>pt.map(t=>t.toFixed(3)).join(",")).join("L");
  const X=k=>45+(k-1)*253/(max-1), Y=v=>v===0?169:19-32*Math.log10(v);
  const fmt=v=>v===0?"0":v.toPrecision(5).replace("-","−");
  let active=0;
  function draw(){
    const d=sets[active], n=+slider.value;
    host.querySelector("output").textContent=n;
    buttons.forEach((button,i)=>button.setAttribute("aria-pressed",active===i));
    const coeff=Array.from({length:max},(_,i)=>d.c(i+1));
    let a=d.energy,m=d.mass;
    const errors=coeff.map((c,i)=>{
      const q=pi*c*c/2;
      a-=(i+1)**2*q; m-=q;
      if(active===2 && i>=3) return [0,0]; // 两项有限展开，消掉最后一次相减的舍入误差。
      return [Math.sqrt(Math.max(0,a)),Math.sqrt(Math.max(0,m))];
    });
    const approximate=x=>coeff.slice(0,n).reduce((sum,c,i)=>sum+c*Math.sin((i+1)*x),0);
    sol.replaceChildren();err.replaceChildren();
    const high=active===1?.8:1.5;
    const vertical=y=>156-132*y/high;
    for(const f of [0,.5,1]){
      const y=vertical(f*high);
      line(sol,`M39,${y}H298`,f?"var(--grid)":"var(--axis)");
      tag(sol,33,y+5,MM.number(f*high),"end");
    }
    ["0","π/3","2π/3","π"].forEach((t,i)=>{
      const x=39+259*i/3;
      line(sol,`M${x},14V164`,i?"var(--grid)":"var(--axis)");
      tag(sol,x,190,t);
    });
    [d.u,approximate].forEach((fn,i)=>{
      const pts=Array.from({length:481},(_,j)=>[39+259*j/480,vertical(fn(j*pi/480))]);
      const path=line(sol,curve(pts),i?"var(--g)":"var(--c2)",i?2.5:3);
      if(!i) path.setAttribute("stroke-dasharray","6 4");
    });
    ["1","10⁻¹","10⁻²","10⁻³","10⁻⁴","零"].forEach((t,i)=>{
      const y=i===5?169:Y(10**(-i));
      line(err,`M45,${y}H298`,i===5?"var(--axis)":"var(--grid)");
      tag(err,38,y+4,t,"end");
    });
    for(const k of [1,6,12,18,24]) tag(err,X(k),191,k);
    line(err,`M${X(n)},12V175`,"var(--axis)",1.4);
    for(let i=0;i<2;i++){
      const color=i?"var(--g)":"var(--c2)", pts=errors.map((pair,j)=>[X(j+1),Y(pair[i])]);
      const positive=pts.filter((pt,j)=>errors[j][i]>0);
      const path=line(err,curve(positive),color,2.2);
      if(!i) path.setAttribute("stroke-dasharray","5 3");
      pts.forEach(([cx,cy],j)=>MM.svg("circle",{cx,cy,r:j+1===n?(i?4:6):(i?1.9:2.7),fill:i?color:"var(--surface)",stroke:color,"stroke-width":1.6},err));
    }
    [coeff[n-1],...errors[n-1]].forEach((v,i)=>{stats[i].textContent=fmt(v);});
    tip.textContent=d.info+(n>1 && !coeff[n-1]?" 本次新增方向的系数为 0，近似解没有改变。":"");
  }
  buttons.forEach((button,i)=>button.addEventListener("click",()=>{active=i;draw();}));
  slider.addEventListener("input",draw);
  draw();
});
