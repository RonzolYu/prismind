// D10　横轴 ξ=x/L，纵轴 L|Ψ|²。总概率与左右半阱的概率按解析式计算。
MM.widget("well-beats", (host) => {
  const presets=[["等权叠加",50,0],["基态",0,0],["第二能级",100,0],["初相差 π",50,180]];
  const count=48;
  const grid=Array.from({length:241},(_,i)=>[Math.SQRT2*Math.sin(Math.PI*i/240), Math.SQRT2*Math.sin(2*Math.PI*i/240)]);
  host.innerHTML=`
    <div class="presets" role="group" aria-label="初始量子态">${presets.map(p=>`<button type="button">${p[0]}</button>`).join("")}</div>
    <div class="dp-layout">
      <figure class="dp-plot"><figcaption>无限深势阱 · 概率密度 L|Ψ|²</figcaption>
        <svg viewBox="0 0 360 230" role="img" aria-label="概率密度实线与去掉交叉项的虚线，阱壁处密度为零"></svg>
        <div class="dp-key"><span><i></i>概率密度</span><span><i class="dp-ghost"></i>去掉交叉项</span></div>
        <div class="dp-split"><i></i></div>
        <div class="dp-sides"><span></span><span></span></div>
      </figure>
      <dl class="dp-stats">
        <div><dt>时间 t / T</dt><dd></dd></div><div><dt>相对相位余弦</dt><dd></dd></div>
        <div><dt>平均能量 / E₁</dt><dd></dd></div><div><dt>总概率</dt><dd></dd></div>
      </dl>
    </div>
    <div class="dp-adjust">
      <label>第二能级概率 p<input type="range" min="0" max="100" step="5" value="50"><output></output></label>
      <label>初始相位差<input type="range" min="-180" max="180" step="15" value="0"><output></output></label>
    </div>
    <div class="dp-info"></div>`;
  const root=host.querySelector("svg"), buttons=host.querySelectorAll("button");
  const [prob,phase]=host.querySelectorAll("input"), labels=host.querySelectorAll("output");
  const stats=host.querySelectorAll("dd"), sides=host.querySelectorAll(".dp-sides span");
  const path=(d,color,w,dash="")=>MM.svg("path",{d,stroke:color,"stroke-width":w,"stroke-dasharray":dash,fill:"none","stroke-linejoin":"round"},root);
  const tag=(x,y,t,anchor="middle")=>{MM.svg("text",{x,y,"text-anchor":anchor},root).textContent=t;};
  for (let j=0;j<2;j++) MM.svg("rect",{x:30+j*154,y:15,width:154,height:172,fill:j?"var(--c2)":"var(--c1)","fill-opacity":.075},root);
  for (let j=0;j<=4;j++) {
    path(`M30 ${187-43*j}h308`,"var(--grid)",1);
    tag(21,192-43*j,j,"end");
  }
  path("M30 13V187H338V13","var(--axis)",2.5);
  path("M184 15V187","var(--axis)",1,"4 4");
  tag(30,209,"0");tag(184,209,"L/2");tag(338,209,"L");
  const fill=path("","none",0), ref=path("","var(--mut)",1.9,"5 4"), curve=path("","var(--g)",3);
  fill.setAttribute("fill","var(--c3)");fill.setAttribute("fill-opacity",.14);
  const drawLine=arr=>"M"+arr.map((r,j)=>[30+308*j/240,187-43*r]).join("L");
  function render(i) {
    const p=prob.value/100, delta0=+phase.value;
    const cos=Math.cos(delta0*Math.PI/180-2*Math.PI*i/count);
    const cross=2*Math.sqrt(p*(1-p))*cos;
    const mixed=grid.map(([a,b])=>(1-p)*a*a+p*b*b);
    const rho=grid.map(([a,b],j)=>mixed[j]+cross*a*b);
    const left=.5+4*cross/(3*Math.PI);
    const d=drawLine(rho);
    ref.setAttribute("d",drawLine(mixed));curve.setAttribute("d",d);fill.setAttribute("d",d+"Z");
    host.querySelector(".dp-split i").style.width=(100*left)+"%";
    sides[0].textContent="左半阱 "+(100*left).toFixed(2)+"%";
    sides[1].textContent="右半阱 "+(100*(1-left)).toFixed(2)+"%";
    const single=p===0||p===1;
    [MM.number(i/count,4),single?"—":MM.number(cos,4),MM.number(1+3*p),"1"].forEach((v,j)=>{stats[j].textContent=v;});
    labels[0].textContent=prob.value+"%";labels[1].textContent=phase.value+"°";
    phase.disabled=single;
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",presets[j][1]===+prob.value && (single || presets[j][2]===delta0)));
    host.querySelector(".dp-info").textContent=single?"只有一个能级，整体相位随时间旋转，位置概率密度不变。此时相对相位没有定义。" :
      Math.abs(cos)<1e-10?"相对相位的余弦为零，交叉项暂时消失，左右概率各为一半。":
      `交叉项在左半阱${cross>0?"增加":"减少"}概率，在右半阱等量${cross>0?"减少":"增加"}。能量测量得到 E₁ 和 E₂ 的概率分别为 ${100-prob.value}% 和 ${prob.value}%。`;
  }
  const player=MM.steps(host,{count:count+1,render,label:"势阱相位",interval:175});
  [prob,phase].forEach(el=>el.addEventListener("input",()=>player.reset()));
  buttons.forEach((b,j)=>b.addEventListener("click",()=>{
    prob.value=presets[j][1];phase.value=presets[j][2];player.reset();
  }));
});
