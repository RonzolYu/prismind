// 三状态。滑块用千分数记录概率，端点与 J=0 的判定均为整数运算。
MM.widget("h09-prices", host => {
  const cases=[["看涨",0,0,20],["看跌",20,0,0],["只付中间",0,12,0],["直线支付",1,2,3]];
  const titles=["低状态概率 a","股价 80 时支付","股价 100 时支付","股价 120 时支付"];
  host.innerHTML=`
    <div class="presets" role="group" aria-label="三状态支付">
      ${cases.map(([t])=>`<button type="button">${t}</button>`).join("")}
    </div>
    <div class="h89-grid">
      <div>
        <div class="h89-controls">${titles.map((t,i)=>`
          <label><span>${t}</span><output></output>
            <input type="range" min="0" max="${i?30:375}" step="${i===2?0.5:1}" aria-label="${t}"></label>`).join("")}
        </div>
        <div class="presets h09-edge" role="group" aria-label="移动定价概率">
          <button type="button">左端</button><button type="button">a = 0.2</button><button type="button">右端</button>
        </div>
      </div>
      <figure class="h89-chart">
        <figcaption>沿横轴拖动圆点，查看对应的现值</figcaption>
        <svg viewBox="0 0 344 280" role="img"></svg>
      </figure>
    </div>
    <div class="h09-states">${[80,100,120].map(s=>`
      <div>股价 ${s}<span></span><div><i></i></div><b></b></div>`).join("")}</div>
    <div class="h09-summary" role="status"></div>
    <div class="h89-explain"></div>`;
  const all=sel=>[...host.querySelectorAll(sel)];
  const inputs=all("input"), outputs=all("output"), presets=all(":scope > .presets button");
  const edges=all(".h09-edge button"), samples=[0,200,375];
  const [chart]=all("svg"), [summary]=all(".h09-summary"), [note]=all(".h89-explain");
  const rows=all(".h09-states > div");
  const f=x=>MM.number(x,5), x=a=>43+273*a/375;
  function draw(){
    const [a,h1,h2,h3]=inputs.map(el=>+el.value);
    const h=[h1,h2,h3], q=[a,750-2*a,a+250], J=h1-2*h2+h3;
    const outside=a===0 || a===375;
    const price=t=>(750*h2+250*h3+t*J)/1050;
    const left=price(0), right=price(375), v=price(a);
    const low=Math.min(left,right), high=Math.max(left,right);
    presets.forEach((b,j)=>b.setAttribute("aria-pressed",h.every((n,k)=>n===cases[j][k+1])));
    edges.forEach((b,j)=>b.setAttribute("aria-pressed",a===samples[j]));
    [f(a/1000),...h].forEach((n,j)=>{
      outputs[j].textContent=n;
      inputs[j].setAttribute("aria-valuetext",String(n));
    });
    rows.forEach((row,j)=>{
      row.querySelector("span").textContent="q = "+f(q[j]/1000);
      row.querySelector("i").style.width=(q[j]/10)+"%";
      row.querySelector("b").textContent="π = "+f(q[j]/1050);
      row.classList.toggle("h89-warn",!q[j]);
    });
    const max=Math.max(2,Math.ceil(high/2)*2), y=z=>224-177*z/max;
    const label=(u,w,t,anchor="middle",c="var(--mut)")=>`<text x="${u}" y="${w}" text-anchor="${anchor}" fill="${c}">${t}</text>`;
    const color=outside?"var(--orange)":"var(--c1)";
    const ring=(cx,cy)=>`<circle cx="${cx}" cy="${cy}" r="6" fill="var(--surface)" stroke="var(--g)" stroke-width="2.5"/>`;
    chart.innerHTML=`
      ${label(43,22,"现值 v","start","var(--ink)") + label(316,22,`二阶差分 J = ${f(J)}`,"end","var(--ink)")}
      ${[0,.25,.5,.75,1].map(t=>`<path d="M43 ${y(t*max)}H316" stroke="var(--grid)"/>
        ${label(34,y(t*max)+5,f(t*max),"end")}`).join("")}
      ${[0,125,250,375].map(t=>`<path d="M${x(t)} 47V224" stroke="var(--grid)"/>
        ${label(x(t),247,f(t/1000))}`).join("")}
      ${label(177,273,"低状态定价概率 a")}
      <rect x="43" y="${y(high)}" width="273" height="${y(low)-y(high)}" fill="var(--g)" opacity=".07"/>
      <path d="M43 ${y(left)}L316 ${y(right)}" stroke="var(--g)" stroke-width="3"/>
      <path d="M${x(a)} 47V224" stroke="${color}" stroke-width="1.7" stroke-dasharray="5 4"/>
      ${ring(43,y(left))+ring(316,y(right))}
      <circle cx="${x(a)}" cy="${y(v)}" r="${outside?9:7}" stroke="${outside?color:'var(--surface)'}" stroke-width="3" fill="${outside?'var(--surface)':color}"/>`;
    chart.setAttribute("aria-label",`a 为 ${f(a/1000)}，现值 ${f(v)}，左端 ${f(left)}，右端 ${f(right)}，${outside?"当前概率有零分量":"当前概率严格为正"}`);
    const range=J===0 ? `唯一价格 ${f(v)}` : `开区间 (${f(low)}, ${f(high)})`;
    summary.innerHTML=`<b>${outside?"边界计算值":"当前价格"} ${f(v)}</b><span>${range}</span>`;
    note.classList.toggle("h89-warn",outside);
    if(!J){
      const delta=(h3-h1)/40, cash=(h1-80*delta)/1.05;
      note.textContent=(outside?"端点概率有零分量，不能用作等价测度。但每个内部点都给出同一个价格。":"两端支付的平均值正好等于中间支付。")+
        `持股 ${f(delta)}，期初现金 ${f(cash)}，可逐状态复制。`;
    } else if(outside){
      // 端点对应的两项正概率决定一条直线，在零权重状态多出或缺少一笔。
      const delta=a===0?(h3-h2)/20:(h3-h1)/40;
      const cash=(h3-120*delta)/1.05, which=a===0?"低":"中间";
      const action=v===low?"买合约，卖出这组持仓":"买入这组持仓，卖合约";
      note.textContent=`${which}状态权重为零。用 ${f(delta)} 股和现金 ${f(cash)} 匹配另两项支付。若按此端点报价，${action}，初始净成本为零，${which}状态净得 ${f(Math.abs(J)/(a===0?1:2))}，其余状态净得零。`;
    } else {
      note.textContent=`三项状态价格相加为 1/1.05。a 每增加 0.01，现值${J>0?"上升":"下降"} ${f(Math.abs(J)/105)}。将中间支付调到 ${f((h1+h3)/2)} 可使价格与 a 无关。`;
    }
  }
  function move(a){inputs[0].value=a;draw();}
  function load(j){inputs.slice(1).forEach((el,i)=>{el.value=cases[j][i+1];});move(200);}
  presets.forEach((b,j)=>b.addEventListener("click",()=>load(j)));
  edges.forEach((b,j)=>b.addEventListener("click",()=>move(samples[j])));
  inputs.forEach(s=>s.addEventListener("input",draw));
  function drag(e){
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(chart.getScreenCTM().inverse());
    move(Math.max(0,Math.min(375,Math.round((pt.x-43)*375/273))));
  }
  chart.addEventListener("pointerdown",e=>{
    if(e.button!==0 || !e.isPrimary)return;
    chart.setPointerCapture(e.pointerId);
    drag(e);
  });
  chart.addEventListener("pointermove",e=>{if(chart.hasPointerCapture(e.pointerId))drag(e);});
  load(0);
});
