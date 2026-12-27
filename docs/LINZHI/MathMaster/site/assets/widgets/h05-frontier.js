// H05　甲固定为 (8%,10%)，乙的标准差为 20%。图框限制权重，目标计算不截断。
MM.widget("h05-frontier", host => {
  const cases = [
    ["例 2", .25, 60, 14, 12],
    ["完全反向", -1, 60, 14, 12],
    ["完全同向", 1, 100, 14, 12],
    ["均值接近", .25, 60, 8.1, 12]
  ];
  const fields = [["相关系数 ρ",-1,1,.05],["甲权重", -50,200,.5],["乙均值",6,16,.1],["目标 m",6,16,.5]];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="组合情景">
      ${cases.map(c=>`<button type="button">${c[0]}</button>`).join("")}
      <button type="button">取最小方差</button>
    </div>
    <div class="hpf-grid">
      <figure class="hpf-plot">
        <figcaption>两种风险资产 · 纵轴随均值调整</figcaption>
        <svg viewBox="0 0 370 302" role="img" aria-label="不同权重的波动率与期望收益率"></svg>
        <div class="hpf-legend"><span>有效段</span><span>受支配</span><span>● 当前</span><span>◇ 目标</span><span>□ 最小方差</span></div>
      </figure>
      <div class="hpf-params">
        ${fields.map(([name,min,max,step])=>`<label>${name}<input type="range" aria-label="${name}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join("")}
        <dl class="hpf-numbers">
          ${["乙权重","当前均值","当前方差","当前标准差"].map(x=>`<div><dt>${x}</dt><dd></dd></div>`).join("")}
        </dl>
      </div>
    </div>
    <div class="hpf-report" role="status"><div></div><div></div></div>`;
  const svg = host.querySelector("svg"), inputs = [...host.querySelectorAll("input")];
  const buttons = host.querySelectorAll("button"), outputs = host.querySelectorAll("output");
  const values = host.querySelectorAll("dd"), reports = host.querySelectorAll(".hpf-report div");
  const num = (v,d=3)=>MM.number(v,d), pct = v=>num(100*v)+"%";
  const X = v=>51+v*750, green="var(--g)", blue="var(--c1)", orange="var(--c2)", ink="var(--ink)";
  const label = (x,y,str,anchor="middle") => {
    MM.svg("text",{x,y,"text-anchor":anchor},svg).textContent=str;
  };
  const line = (d,stroke="var(--grid)",width=1,dash="") =>
    MM.svg("path",{d,fill:"none",stroke,"stroke-width":width,"stroke-dasharray":dash},svg);
  // 精确最小方差点通常不是滑块的半个百分点刻度，保留未取整的值参与计算。
  let atMinimum = false;
  function draw() {
    const [rho,weight,mu,target] = inputs.map(el=>+el.value);
    const gap = (mu-8)/100, c=.02*rho, a=.05-2*c, g=(.04-c)/a;
    const minVar = .0004*(1-rho*rho)/a;
    const variance = z=>minVar+a*(z-g)**2;
    const mean = z=>.08+gap*(1-z), risk = z=>Math.sqrt(variance(z));
    const w = atMinimum ? g : weight/100;
    if(atMinimum) inputs[1].value = 100*g;
    [num(rho),pct(w),num(mu)+"%",num(target)+"%"].forEach((v,i)=>outputs[i].textContent=v);
    [pct(1-w),pct(mean(w)),num(variance(w),6),pct(risk(w))].forEach((v,i)=>values[i].textContent=v);
    cases.forEach((c,i)=>buttons[i].setAttribute("aria-pressed",!atMinimum && c.slice(1).every((val,j)=>val===+inputs[j].value)));
    buttons[cases.length].setAttribute("aria-pressed",atMinimum);
    const tick = Math.abs(gap)/2 || .01, bottom=.08-(gap<0?3:2)*tick;
    const yAt = v=>249-42*(v-bottom)/tick;
    const point = z=>[X(risk(z)),yAt(mean(z))];
    svg.replaceChildren();
    label(9,17,"均值 μ（%）","start");
    label(351,295,"标准差 σ（%）","end");
    for(let j=0;j<=4;j++) {
      line(`M${X(j/10)} 29 V259`,j?"var(--grid)":"var(--axis)");
      label(X(j/10),277,10*j);
    }
    for(let j=0;j<=5;j++) {
      const v=bottom+j*tick;
      line(`M51 ${yAt(v)} H351`);
      label(43,yAt(v)+5,num(100*v,2),"end");
    }
    const branch = (start,end,efficient) => {
      const points=Array.from({length:161},(_,j)=>point(start+(end-start)*j/160));
      line("M"+points.join("L"),efficient?green:"var(--axis)",3,efficient?"":"6 4");
    };
    branch(-.5,g,gap>0);
    branch(g,2,gap<0);
    const [gx,gy]=point(g), [wx,wy]=point(w);
    MM.svg("rect",{x:gx-6,y:gy-6,width:12,height:12,stroke:ink,fill:"var(--surface)","stroke-width":2},svg);
    const efficient = Math.abs(w-g)<1e-10 || (gap!==0 && mean(w)>mean(g));
    reports[0].textContent = `最小方差点的甲权重为 ${pct(g)}，均值 ${pct(mean(g))}，标准差 ${pct(Math.sqrt(minVar))}。当前组合${effectiveText(efficient,gap)}`+
       (minVar===0?" 相关系数在端点，协方差矩阵奇异。":"");
    if(gap===0 && target!==8) {
      reports[1].textContent="两种资产均值均为 8%，任何权重都达不到当前目标。";
    } else {
      const z=gap===0?g:(mu-target)/(mu-8);
      const inside=z>=-.5-1e-10 && z<=2+1e-10;
      if(inside) {
        const [x,y]=point(z);
        line(`M${x} ${y-10} l10 10 -10 10 -10 -10 Z`,orange,2.6);
      }
      reports[1].textContent = (gap===0?"全体组合均满足目标，选方差最小的一组。":"")+
       `目标 ${num(target)}% 需要甲 ${pct(z)}、乙 ${pct(1-z)}，标准差 ${pct(risk(z))}。`+
       (z<0 || z>1?"禁止卖空时不可达。":"")+
       (!inside?"所需甲权重超出图示范围 [−50%, 200%]。":"");
    }
    MM.svg("circle",{cx:wx,cy:wy,r:4.8,fill:blue,stroke:"var(--surface)","stroke-width":1.5},svg);
    svg.setAttribute("aria-label",reports[0].textContent);
  }
  function effectiveText(efficient,gap) {
    if(gap===0) return efficient?"是唯一有效点。":"与最小方差点均值相同，波动却更大。";
    return efficient?"位于有效段。":"被更高均值的同风险组合支配。";
  }
  function preset(i) {
    inputs.forEach((el,j)=>el.value=cases[i][j+1]);
    atMinimum=false; draw();
  }
  cases.forEach((_,i)=>buttons[i].addEventListener("click",()=>preset(i)));
  buttons[cases.length].addEventListener("click",()=>{atMinimum=true;draw();});
  inputs.forEach((el,j)=>el.addEventListener("input",()=>{if(j===1) atMinimum=false; draw();}));
  preset(0);
});
