// H17　整数万分数避免 0.95 等左分位边界受浮点数影响。
MM.widget("h17-tail",host=>{
  const presets=[["单笔贷款",1,100,4,95],["两笔独立",2,100,4,95],["恰在分位点",1,100,5,95],["无损失",1,0,4,95]];
  const ranges=[["每笔损失（万）",0,250,5],["概率（%）",0,10,1],["置信度（%）",90,99,1]];
  const colors=["var(--axis)","var(--g)","var(--c2)"];
  host.innerHTML=`
    <div class="presets" role="group" aria-label="损失情景预设">${presets.map(([s])=>`<button type="button">${s}</button>`).join("")}</div>
    <label><input type="checkbox">合计两笔独立头寸（每笔金额不变）</label>
    <div class="h15-controls">${ranges.map(([s,min,max,step])=>`<label>${s}<input type="range" min="${min}" max="${max}" step="${step}" aria-label="${s}"><output></output></label>`).join("")}</div>
    <div class="h15-charts">
      <figure><figcaption>分位损失（万元）· 最右 20% 情景</figcaption>
        <svg viewBox="0 0 320 218" role="img" aria-label="分位函数阶梯，阴影是纳入平均的尾部区间"></svg>
        <div class="h15-key h17-key"><span>分位数</span><span>门槛位置</span><span>ES</span></div></figure>
      <figure class="h17-split">
        <figcaption></figcaption>
        <div class="h17-strip" aria-hidden="true"></div>
        <dl class="h17-parts"></dl>
        <small>横条只画最差的一段。每项列出损失额及占全部情景的概率，含分位点处补入的份额。</small>
      </figure>
    </div>
    <dl class="h15-stats">${["VaR（万元）","ES（万元）","严格超限率"].map(s=>`<div><dt>${s}</dt><dd></dd></div>`).join("")}</dl>
    <div class="h15-note" role="status"></div>`;
  const svg=host.querySelector("svg"), combined=host.querySelector('input[type="checkbox"]');
  const inputs=[...host.querySelectorAll('input[type="range"]')], outputs=host.querySelectorAll("output");
  const buttons=host.querySelectorAll("button"), stats=host.querySelectorAll(".h15-stats dd");
  const strip=host.querySelector(".h17-strip"), parts=host.querySelector(".h17-parts");
  const percent=v=>MM.number(v/100,2)+"%";
  function distribution(n,loss,p,alpha) {
    const masses=loss===0?[10000]:n===1?[100*(100-p),100*p]:[(100-p)**2,2*p*(100-p),p*p];
    const rows=[];
    let total=0;
    masses.forEach((mass,i)=>{
      if (!mass) return;
      const end=total+mass;
      rows.push({v:loss*i,start:total,end,take:Math.max(0,end-Math.max(total,alpha)),color:colors[i]});
      total=end;
    });
    const boundary=rows.find(row=>row.end>=alpha);
    const es=rows.reduce((s,row)=>s+row.v*row.take,0)/(10000-alpha);
    return {rows,boundary,es};
  }
  function graph(rows,alpha,q,es,limit) {
    svg.replaceChildren();
    const x=p=>48+249*(p-8000)/2000, y=v=>180-155*v/limit;
    const label=(px,py,s,anchor="middle")=>{MM.svg("text",{x:px,y:py,"text-anchor":anchor},svg).textContent=s;};
    const line=(d,stroke,width=1,dash="none")=>MM.svg("path",{d,stroke,"stroke-width":width,
      "stroke-dasharray":dash,fill:"none"},svg);
    MM.svg("rect",{x:x(alpha),y:20,width:x(10000)-x(alpha),height:160,fill:"var(--mint)"},svg);
    for(const p of [8000,8500,9000,9500,10000]) {
      line(`M${x(p)} 20V180`,"var(--grid)");
      label(x(p),206,percent(p));
    }
    for(let i=0;i<=4;i++) {
      const v=i*limit/4;
      line(`M48 ${y(v)}H297`,"var(--grid)");
      label(39,y(v)+5,MM.number(v),"end");
    }
    for(const {v,start,end} of rows) {
      line(`M${x(Math.max(8000,start))} ${y(v)}H${x(end)}`,"var(--g)",3);
      if(start>=8000) MM.svg("circle",{cx:x(start),cy:y(v),r:3.6,fill:"var(--surface)",stroke:"var(--g)","stroke-width":1.5},svg);
      MM.svg("circle",{cx:x(end),cy:y(v),r:3.6,fill:"var(--g)"},svg);
    }
    line(`M${x(alpha)} 20V180`,"var(--c2)",2.5,"7 4");
    line(`M48 ${y(es)}H297`,"var(--c1)",2.5,"3 4");
    MM.svg("circle",{cx:x(alpha),cy:y(q),r:5.4,fill:"var(--c2)",stroke:"var(--surface)","stroke-width":1.5},svg);
  }
  function draw() {
    const n=combined.checked ? 2 : 1;
    const [loss,p,level]=inputs.map(input=>+input.value), alpha=level*100, cut=10000-alpha;
    const {rows,boundary,es}=distribution(n,loss,p,alpha);
    const q=boundary.v, excess=10000-boundary.end;
    [loss,p,level].forEach((v,i)=>{outputs[i].textContent=v;});
    presets.forEach(([,a,b,c,d],i)=>buttons[i].setAttribute("aria-pressed",a===n&&b===loss&&c===p&&d===level));
    graph(rows,alpha,q,es,250*n);
    const tail=rows.filter(r=>r.take>0);
    host.querySelector(".h17-split figcaption").textContent=`最差 ${percent(cut)} 的组成`;
    strip.replaceChildren();
    parts.replaceChildren();
    tail.forEach(({v,take,color})=>{
      const band=document.createElement("span");
      band.style.width=100*take/cut+"%";
      band.style.backgroundColor=color;
      strip.append(band);
      const term=document.createElement("dt"), amount=document.createElement("dd");
      const marker=document.createElement("i");
      marker.style.backgroundColor=color;
      term.append(marker,v+" 万元");
      amount.textContent=percent(take);
      parts.append(term,amount);
    });
    [q,MM.number(es,4),percent(excess)].forEach((v,i)=>{stats[i].textContent=v;});
    host.querySelector(".h15-note").textContent=
      `在损失 ${q} 万元处，累计概率达到 ${percent(boundary.end)}。`+
      (boundary.take ? `严格超限的情景只占 ${percent(excess)}，还需从门槛处取 ${percent(boundary.take)}。` : "严格超限的情景已恰好填满尾部。")+
      (n===2 ? `两笔分别计算再相加，VaR 之和为 ${2*distribution(1,loss,p,alpha).boundary.v} 万元，ES 之和为 ${MM.number(2*distribution(1,loss,p,alpha).es,4)} 万元。` : "");
  }
  buttons.forEach((button,i)=>button.addEventListener("click",()=>{
    const [,n,...v]=presets[i];
    combined.checked=n===2;
    inputs.forEach((input,j)=>{input.value=v[j];});
    draw();
  }));
  [...inputs,combined].forEach(input=>input.addEventListener("input",draw));
  buttons[0].click();
});
