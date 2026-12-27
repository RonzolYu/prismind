// H06　给定 H05 的协方差。转动以无风险点为轴心的直线，并单独调整真正的切点仓位。
MM.widget("h06-tangent", host => {
  const cases = [["从甲出发",2,.6,50],["精确相切"],["借入一半",2,null,150]];
  const controls = [["无风险利率",0,7,.25],["试算斜率",0,1.1,.001],["切点仓位 x",-50,150,5]];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="资本配置线">
      ${cases.map(c=>`<button type="button">${c[0]}</button>`).join("")}
    </div>
    <div class="hpf-grid">
      <figure class="hpf-plot">
        <figcaption>拖动图面转动橙线，或调节试算斜率</figcaption>
        <svg class="h06-angle" viewBox="0 0 365 369" role="img" aria-label="试算直线、风险资产前沿、真正的切点与配置结果"></svg>
        <div class="hpf-legend h06-key"><span>风险资产有效段</span><span>试算线</span><span>● 最终组合</span><span>◇ 切点</span><span>○ 无风险</span></div>
      </figure>
      <div class="hpf-params">
        ${controls.map(([name,min,max,step])=>`<label>${name}<input type="range" aria-label="${name}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join("")}
        <dl class="hpf-numbers">
          ${["切点甲权重","切点乙权重","切点均值","切点标准差","最终均值","最终标准差"].map(x=>`<div><dt>${x}</dt><dd></dd></div>`).join("")}
        </dl>
      </div>
    </div>
    <div class="hpf-report" role="status"><div></div><div></div></div>`;
  const svg=host.querySelector("svg"), inputs=[...host.querySelectorAll("input")];
  const buttons=host.querySelectorAll("button"), outputs=host.querySelectorAll("output");
  const values=host.querySelectorAll("dd"), reports=host.querySelectorAll(".hpf-report div");
  const X=v=>43+1000*v, Y=v=>26+1000*(.24-v);
  const num=(v,d=3)=>MM.number(v,d), pct=v=>num(100*v)+"%";
  const label=(x,y,str,anchor="middle")=>{
    MM.svg("text",{x,y,"text-anchor":anchor},svg).textContent=str;
  };
  const line=(d,stroke="var(--grid)",width=1,dash="")=>
    MM.svg("path",{d,fill:"none",stroke,"stroke-width":width,"stroke-dasharray":dash},svg);
  const dot=(x,y,r,fill,stroke)=>MM.svg("circle",{cx:x,cy:y,r,fill,stroke,"stroke-width":2},svg);
  let exact=false;
  function draw() {
    const rf=+inputs[0].value/100, x=+inputs[2].value/100;
    // 两行消元：2z₁ + z₂ = 200e₁，z₁ + 8z₂ = 200e₂。
    const f=200*(.08-rf), g=200*(.14-rf);
    const z2=(2*g-f)/15, z1=(f-z2)/2, w=z1/(z1+z2);
    const mt=.14-.06*w, st=Math.sqrt(.009375+.04*(w-.875)**2);
    const maxSlope=(mt-rf)/st, slope=exact?maxSlope:+inputs[1].value;
    if(exact) inputs[1].value=maxSlope;
    const mu=rf+x*(mt-rf), sigma=Math.abs(x)*st;
    [pct(rf),num(slope,5),pct(x)].forEach((v,i)=>outputs[i].textContent=v);
    [w,1-w,mt,st,mu,sigma].forEach((v,i)=>values[i].textContent=pct(v));
    buttons[0].setAttribute("aria-pressed",!exact && rf===.02 && slope===.6 && x===.5);
    buttons[1].setAttribute("aria-pressed",exact);
    buttons[2].setAttribute("aria-pressed",exact && rf===.02 && x===1.5);
    const diff=(slope-maxSlope)*st*100;
    const precise=exact || Math.abs(diff)<1e-10;
    const delta=Math.abs(diff)<.001?"不到 0.001":num(Math.abs(diff),3);
    reports[0].textContent=precise ?
      `已相切。最高夏普比率为 ${num(maxSlope,5)}。改变无风险利率，直线将保持相切。` :
      (diff<0?`在切点的风险水平上，试算线低了 ${delta} 个百分点。还能提高斜率。`:
       `试算线在切点风险处高了 ${delta} 个百分点，超过了可行的最高斜率。试着调低。`);
    reports[1].textContent=`最终仓位为甲 ${pct(x*w)}、乙 ${pct(x*(1-w))}、账户 ${pct(1-x)}。`+
      (x===0?"全存入无风险账户，标准差为零，夏普比率无定义。":
       x<0?"卖空切点组合，超额均值为负，标准差仍为正。":
       x>1?`借款为自有财富的 ${pct(x-1)}，风险和超额均值均放大到切点的 ${num(x)} 倍。`:
       "按实际切点分配风险资金，其余存入账户。");
    svg.replaceChildren();
    label(8,16,"均值 μ（%）","start");
    label(343,363,"标准差 σ（%）","end");
    for(let j=0;j<=5;j++) {
      const v=.06*j;
      line(`M${X(v)} 26 V326`,j?"var(--grid)":"var(--axis)");
      label(X(v),343,6*j);
      line(`M43 ${Y(v-.06)} H343`,j===1?"var(--axis)":"var(--grid)");
      label(32,Y(v-.06)+5,num(6*j-6),"end");
    }
    // 由 H05 的方差配方，σ² = 0.009375 + (μ − 0.0875)² / 0.09。
    const d=.3*Math.sqrt(.3**2-.009375);
    for(const side of [-1,1]) {
      const points=Array.from({length:161},(_,j)=>{
        const step=side*d*j/160;
        return [X(Math.sqrt(.009375+step*step/.09)),Y(.0875+step)];
      });
      line("M"+points.join("L"),side>0?"var(--g)":"var(--axis)",3,side>0?"":"6 4");
    }
    const end=slope>0?Math.min(.30,(.24-rf)/slope):.30;
    line(`M43 ${Y(rf)} L${X(end)} ${Y(rf+slope*end)}`,"var(--c2)",3);
    const tx=X(st), ty=Y(mt);
    if(!precise) line(`M${tx} ${ty} V${Y(rf+slope*st)}`,"var(--orange)",2,"4 3");
    dot(43,Y(rf),6,"var(--surface)","var(--ink)");
    line(`M${tx} ${ty-10} l10 10 -10 10 -10 -10 Z`,"var(--orange)",2.5);
    if(x<0) line(`M43 ${Y(rf)} L${X(sigma)} ${Y(mu)}`,"var(--c1)",1.8,"3 4");
    dot(X(sigma),Y(mu),4.8,"var(--c1)","var(--surface)");
    svg.setAttribute("aria-label",reports[0].textContent+reports[1].textContent);
  }
  function preset(i) {
    const [,rf,s,x]=cases[i];
    if(rf!==undefined) {inputs[0].value=rf; inputs[2].value=x;}
    exact=s==null;
    if(!exact) inputs[1].value=s;
    draw();
  }
  buttons.forEach((btn,i)=>btn.addEventListener("click",()=>preset(i)));
  inputs.forEach((el,i)=>el.addEventListener("input",()=>{if(i===1) exact=false; draw();}));
  let pointer=null;
  function rotate(e) {
    if(e.pointerId!==pointer) return;
    const loc=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    if(loc.x<=X(0)+2) return;
    inputs[1].value=(Y(+inputs[0].value/100)-loc.y)/(loc.x-X(0));
    exact=false; draw();
  }
  svg.addEventListener("pointerdown",e=>{
    if(pointer!==null || e.button!==0) return;
    svg.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    rotate(e);
  });
  svg.addEventListener("pointermove",rotate);
  svg.addEventListener("lostpointercapture",e=>{if(e.pointerId===pointer) pointer=null;});
  preset(0);
});
