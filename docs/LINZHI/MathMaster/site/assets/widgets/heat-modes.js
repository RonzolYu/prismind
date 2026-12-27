// D09 单位圆热方程的有限 Fourier 解。使用精确时间因子，时刻按先密后疏选取。
MM.widget("heat-modes", (host) => {
  const times=[0,.005,.01,.02,.04,.06,.08,.1,.15,.2,.25,.35,.5,.75,1,1.5,2,3,4,6];
  const cases=[
    {name:"三种频率", mean:2, a:[1,.6,.4]},
    {name:"只留三倍频", mean:0, a:[0,1,0]},
    {name:"去掉均值", mean:0, a:[1,.6,.4]},
    {name:"常数初温", mean:2, a:[0,0,0]}
  ];
  const frequencies=[1,3,6];
  const amp = (data,t) => frequencies.map((k,i)=>data.a[i]*Math.exp(-k*k*t));
  const norm = a => Math.sqrt(Math.PI)*Math.hypot(...a);
  host.innerHTML=`
    <div class="presets" role="group" aria-label="初始温度">${cases.map(c=>`<button type="button">${c.name}</button>`).join("")}</div>
    <div class="dp-layout">
      <figure class="dp-plot"><figcaption>圆周展开 · 两端相接</figcaption>
        <svg viewBox="0 0 360 220" role="img" aria-label="初始温度与热方程解的周期曲线"></svg>
        <div class="dp-key"><span><i class="dp-ghost"></i>初始</span><span><i></i>当前</span><span><i class="dp-mean"></i>均值</span></div>
      </figure>
      <div class="dp-modes"><b>余弦项的振幅</b>
        ${frequencies.map(k=>`<div><label>cos(${k===1?"":k}θ)<output></output></label><div class="dp-meter"><i></i></div></div>`).join("")}
        <small>三条刻度相同，满格为 1。</small>
      </div>
    </div>
    <dl class="dp-stats">
      <div><dt>时间 t</dt><dd></dd></div><div><dt>平均温度</dt><dd></dd></div>
      <div><dt>偏离均值的 L² 范数</dt><dd></dd></div><div><dt>谱隙给出的上界</dt><dd></dd></div>
    </dl><div class="dp-info"></div>`;
  const graph=host.querySelector("svg"), buttons=host.querySelectorAll("button"), stats=host.querySelectorAll("dd");
  const bars=host.querySelectorAll(".dp-meter i"), labels=host.querySelectorAll("output");
  const line=(stroke,width,extra={})=>MM.svg("path",{fill:"none",stroke,"stroke-width":width,...extra},graph);
  const tag=(x,y,label,anchor="middle")=>{const el=MM.svg("text",{x,y,"text-anchor":anchor},graph); el.textContent=label;return el;};
  const marks=[];
  for (let j=0;j<=4;j++) {
    line("var(--grid)",1,{d:`M34 ${18+j*41}h304M${34+j*76} 18v164`});
    tag(34+76*j,204,["0","π/2","π","3π/2","2π"][j]);
    marks.push(tag(26,23+41*j,"","end"));
  }
  const ghost=line("var(--axis)",2.5,{"stroke-dasharray":"5 4"});
  const current=line("var(--g)",3);
  line("var(--c2)",2,{"stroke-dasharray":"3 4",d:"M34 100h304"});
  // 纵轴以均值为中心。同一列纵向平移不会改变模态振幅。
  const curve=a=>"M"+Array.from({length:361},(_,j)=>{
    const x=Math.PI*j/180;
    const v=frequencies.reduce((s,k,i)=>s+a[i]*Math.cos(k*x),0);
    return [34+304*j/360,100-41*v];
  }).join("L");
  const fmt=x=>x===0?"0":x<.0001?x.toExponential(2):x.toFixed(4);
  let active=0;
  function render(i) {
    const data=cases[active], t=times[i], a=amp(data,t);
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",active===j));
    marks.forEach((m,j)=>{m.textContent=MM.number(data.mean+2-j);});
    ghost.setAttribute("d",curve(data.a));
    current.setAttribute("d",curve(a));
    bars.forEach((bar,j)=>{
      labels[j].textContent=fmt(a[j]);
      bar.style.width=(a[j]*100)+"%";
      bar.classList.toggle("dp-high",j===2);
    });
    [t,data.mean,fmt(norm(a)),fmt(norm(data.a)*Math.exp(-t))].forEach((v,j)=>{stats[j].textContent=v;});
    host.querySelector(".dp-info").textContent=[
      "每一项乘以 exp(−k²t)。六倍频先衰减，一倍频在后期占主导。",
      "只有 k = 3，偏差按 exp(−9t) 衰减，快于全体零均值初温的共同上界。",
      "与第一组相比，只有纵轴刻度平移了 2。振幅和偏差范数完全相同。",
      "只有零模。均值不变，整条温度曲线也不变。"
    ][active]+" 演示先密后疏地选取时刻，请按 t 读数。";
  }
  const player=MM.steps(host,{count:times.length,render,label:"热方程",interval:680});
  buttons.forEach((b,j)=>b.addEventListener("click",()=>{active=j;player.reset();}));
});
