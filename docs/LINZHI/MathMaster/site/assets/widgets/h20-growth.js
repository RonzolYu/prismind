// H20　常比例下，对数增长率和 CRRA 确定性等价增长率均有显式解。
MM.widget("h20-growth",host=>{
  const pct = (x,n=2) => (100*x).toFixed(n)+"%";
  const clamp = x => Math.max(0,Math.min(x,1));
  const cases = [
    ["讲义参数",8,20,1,100],["漂移 6%",6,20,1,125],
    ["漂移 10%",10,20,1,125],["厌恶系数 3",9,25,3,32],["负超额收益",2,25,3,0]
  ];
  host.innerHTML=`<div class="presets" role="group" aria-label="选择参数">${cases.map(p=>`<button type="button">${p[0]}</button>`).join("")}</div>
    <div class="h2-charts">
      <div>
        <b>年化连续增长率 · 横轴为股票比例</b>
        <svg viewBox="0 0 358 252" role="img" aria-label="股票比例与增长率的关系"></svg>
        <div class="h2-caption">实线为对数增长率，蓝虚线为所选效用的确定性等价增长率。实心点代表当前比例，空心圈代表各自最优点。</div>
      </div>
      <div>
        ${[["股票比例 π",-125,275,1],["真实漂移 μ",-1,13,.5],["波动率 σ",20,40,1],["风险厌恶 γ",1,4,.5]].map(([k,a,b,h])=>`<label class="h2-range">${k}<input type="range" min="${a}" max="${b}" step="${h}"><output></output></label>`).join("")}
        <div class="h2-inputs"><label><input type="checkbox">不借款、不做空</label></div>
        <button type="button" class="outline">采用最优比例（取整）</button>
      </div>
    </div>
    <div class="h2-results" aria-live="polite"></div>`;
  const presets=host.querySelectorAll(".presets button"), plot=host.querySelector("svg");
  const [pi,mu,vol,risk,limited]=host.querySelectorAll("input");
  let target;
  function render() {
    const m=mu.value/100, s=vol.value/100, g=+risk.value, excess=m-.03;
    const optimum = a => excess/(a*s*s);
    const feasible = a => limited.checked ? clamp(optimum(a)) : optimum(a);
    const score = (p,a) => .03+excess*p-a*s*s*p*p/2;
    target=feasible(g);
    pi.min=limited.checked ? 0 : -125;
    pi.max=limited.checked ? 100 : 275;
    const p=pi.value/100;
    const labels=[pct(p,0),pct(m,1),pct(s,0),g.toFixed(1)];
    host.querySelectorAll("output").forEach((o,j)=>o.textContent=labels[j]);
    presets.forEach((btn,j)=>btn.setAttribute("aria-pressed",String(!limited.checked &&
      cases[j].slice(1).every((v,k)=>v===+[mu,vol,risk,pi][k].value))));
    const a=limited.checked ? 0 : -1.25;
    const b=limited.checked ? 1 : 2.75;
    const low=Math.min(score(a,g),score(b,g)), high=score(feasible(1),1);
    const dy=Math.max(.0025,Math.ceil((high-low)*1000/4)/1000);
    const x=t=>68+270*(t-a)/(b-a), y=u=>26+184*(high-u)/(4*dy);
    let svg="";
    for(let k=0;k<=4;++k) {
      const f=high-k*dy, u=a+k*(b-a)/4;
      svg+=`<line x1="68" x2="338" y1="${y(f)}" y2="${y(f)}"/>
        <text x="62" y="${y(f)+5}" text-anchor="end">${pct(f,1)}</text>
        <text x="${x(u)}" y="235" text-anchor="middle">${pct(u,0)}</text>`;
    }
    svg+=`<line class="h2-marker" x1="${x(p)}" y1="17" x2="${x(p)}" y2="211"/>`;
    for(const [gamma,cls] of [[1,"h2-green"],[g,"h2-blue"]]) {
      const pts=Array.from({length:161},(_,i)=>{
        const u=a+i*(b-a)/160;
        return [x(u),y(score(u,gamma))].join(",");
      });
      const t=feasible(gamma);
      svg+=`<polyline points="${pts.join(" ")}" class="${cls}"/>
        <circle class="${cls} h20-opt" cx="${x(t)}" cy="${y(score(t,gamma))}" r="7"/>
        <circle class="${cls}" cx="${x(p)}" cy="${y(score(p,gamma))}" r="4"/>`;
    }
    plot.innerHTML=svg;
    const loss=score(target,g)-score(p,g);
    host.querySelector(".h2-results").innerHTML=`<dl class="h2-read">${[
      ["当前对数增长",pct(score(p,1),3)],["当前等价增长",pct(score(p,g),3)],
      ["对数最优比例",pct(feasible(1))],["效用最优比例",pct(target)]
    ].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <div class="h2-info">${g===1?"γ = 1，两线重合。":""}无约束默顿比例为 ${pct(optimum(g))}。${limited.checked?"当前只允许 0 到 100%。":""}与可行最优点相比，当前等价增长率低 ${(Math.max(loss,0)*100).toFixed(4)} 个百分点。漂移估计上调 1 个百分点，无约束比例上移 ${(1/(g*s*s)).toFixed(2)} 个百分点。</div>`;
  }
  function use(j) {
    limited.checked=false;
    pi.min=-125; pi.max=275;
    [mu,vol,risk,pi].forEach((el,k)=>el.value=cases[j][k+1]);
    render();
  }
  presets.forEach((btn,j)=>btn.addEventListener("click",()=>use(j)));
  host.querySelector(".outline").addEventListener("click",()=>{pi.value=Math.round(100*target);render();});
  host.addEventListener("input",render);
  use(0);
});
