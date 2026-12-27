// H07 · 欧式期权按一年期、每份一股计算。n 为带符号的份数。
MM.widget("h07-options", (host) => {
  const cases = [
    ["看涨多头", 5, 108, [[1,"C",100,10]]],
    ["牛市价差", 0, 120, [[1,"C",100,10],[-1,"C",120,4]]],
    ["跨式多头", 0, 100, [[1,"C",100,8],[1,"P",100,6]]],
    ["合成远期", 0, 100, [[1,"C",100,8],[-1,"P",100,6]]],
    ["蝶式价差", 0, 100, [[1,"C",90,14],[-2,"C",100,8],[1,"C",110,4]]]
  ];
  const types = [["1C","买看涨"],["1P","买看跌"],["-1C","卖看涨"],["-1P","卖看跌"]];
  const value = (legs,s) => legs.reduce((sum,[n,type,k]) => sum+n*Math.max(0,type==="C" ? s-k : k-s),0);
  const cost = legs => legs.reduce((sum,[n,,,p])=>sum+n*p,0);
  const knots = legs => [...new Set([0,...legs.map(leg=>leg[2])])].sort((a,b)=>a-b);

  // 在每个相邻执行价间解一次方程，最后一段延伸到无穷远。
  // 以闭区间保存解集，孤立零点用 [s,s] 表示。合并公共端点和相邻的零损益段。
  function breaks(legs,financed) {
    const points=knots(legs), roots=[], eps=1e-9;
    const add=(l,r)=>{
      const prev=roots.at(-1);
      if (prev && l <= prev[1]+eps) prev[1] = Math.max(prev[1],r);
      else roots.push([l,r]);
    };
    points.forEach((l,j)=>{
      const r=points[j+1] ?? Infinity, v=value(legs,l)-financed;
      const slope=value(legs,l+1)-value(legs,l); // 执行价均为整数
      if (slope===0) {
        if (Math.abs(v)<eps) add(l,r);
      } else {
        const s=l-v/slope;
        if (s>=l-eps && s<=r+eps) add(Math.min(r,Math.max(l,s)),Math.min(r,Math.max(l,s)));
      }
    });
    return roots;
  }

  host.innerHTML = `
    <div class="presets" role="group" aria-label="一年期期权组合">
      ${cases.map(([name])=>`<button type="button">${name}</button>`).join("")}
    </div>
    <div class="h07-legs"></div>
    <button class="h07-add" type="button">＋ 添加一条腿</button>
    <div class="h07-market">
      <label>连续年利率 r<input type="range" min="-5" max="10" step=".5"><output></output></label>
      <label><span>到期股价 S<sub>T</sub></span><input type="range" min="0" max="200" step="1"><output></output></label>
    </div>
    <div class="h07-results" role="status">
      <div>期初净成本<b></b></div><div>成本终值<b></b></div>
      <div>到期支付<b></b></div><div>到期损益<b></b></div>
    </div>
    <div class="h07-key"><span>支付</span><span>损益</span><span>盈亏平衡</span></div>
    <svg class="h07-plot" role="img" aria-label="组合到期支付与融资后损益，横轴是到期股价"></svg>
    <div class="h07-even" role="status"></div>
    <div class="h07-note">横轴为到期股价。点图可选股价。成本为负表示收到钱，期权费按每份计。图外的盈亏平衡点也会列出。</div>`;
  const buttons=[...host.querySelectorAll(".presets button")];
  const grid=host.querySelector(".h07-legs"), add=host.querySelector(".h07-add");
  const [rate,spot]=host.querySelectorAll(".h07-market input");
  const [rateOut,spotOut]=host.querySelectorAll(".h07-market output");
  const facts=host.querySelectorAll(".h07-results b"), even=host.querySelector(".h07-even");
  const svg=host.querySelector("svg");
  const fmt = v => MM.number(v,3);
  let legs;

  function chart() {
    const w=Math.max(220,svg.clientWidth), h=236;
    const a=cost(legs)*Math.exp(+rate.value/100);
    const corners=[...knots(legs),200], raw=corners.map(s=>value(legs,s));
    const lo=Math.min(0,...raw,...raw.map(v=>v-a)), hi=Math.max(0,...raw,...raw.map(v=>v-a));
    const x=s=>45+(w-62)*s/200, y=v=>hi===lo ? 105 : 14+(hi-v)*181/(hi-lo);
    svg.setAttribute("viewBox",`0 0 ${w} ${h}`);
    svg.replaceChildren();
    const path=(d,stroke,width=1,dash="")=>MM.svg("path",{d,stroke,"stroke-width":width,"stroke-dasharray":dash,"stroke-linejoin":"round",fill:"none"},svg);
    const label=(u,v,text,anchor="middle")=>{MM.svg("text",{x:u,y:v,"text-anchor":anchor},svg).textContent=text;};
    const dot=(s,v,r,color,fill)=>MM.svg("circle",{cx:x(s),cy:y(v),r,stroke:color,"stroke-width":2,fill},svg);
    for (const s of [0,50,100,150,200]) {
      path(`M${x(s)} 11 V200`,"var(--line)");
      label(x(s),222,s);
    }
    for (const v of [lo,hi]) {
      if (Math.abs(y(v)-y(0))<17) continue;
      label(39,y(v)+4,MM.number(v,Math.abs(v)>999 ? 0 : 1),"end");
      path(`M45 ${y(v)} H${x(200)}`,"var(--line)");
    }
    path(`M45 ${y(0)} H${x(200)}`,"var(--axis)",1.5);
    label(39,y(0)+4,0,"end");
    const curve=shift=>"M"+corners.map((s,i)=>[x(s),y(raw[i]-shift)]).join("L");
    path(curve(0),"var(--g)",3.5);
    path(curve(a),"var(--orange)",2.5,"7 4");
    for (const [l,r] of breaks(legs,a)) {
      if (l>200) continue;
      if (r>l) path(`M${x(l)} ${y(0)} H${x(Math.min(r,200))}`,"var(--c1)",4);
      dot(l,0,5.5,"var(--c1)","var(--surface)");
      if (r>l && r<=200) dot(r,0,5.5,"var(--c1)","var(--surface)");
    }
    const s=+spot.value, v=value(legs,s);
    path(`M${x(s)} 10 V200`,"var(--ink)",1.2,"3 4");
    dot(s,v,4,"var(--surface)","var(--g)");
    dot(s,v-a,3,"var(--surface)","var(--orange)");
  }
  function draw() {
    const s=+spot.value, k=+rate.value, a=cost(legs), end=a*Math.exp(k/100), v=value(legs,s);
    rateOut.textContent=MM.number(k,1)+"%";
    rate.setAttribute("aria-valuetext",rateOut.textContent);
    spotOut.textContent=s;
    buttons.forEach((btn,j)=>btn.setAttribute("aria-pressed",JSON.stringify(legs)===JSON.stringify(cases[j][3])));
    [a,end,v,v-end].forEach((n,j)=>{
      facts[j].textContent=fmt(n);
      facts[j].classList.toggle("h07-loss",n < 0 && j>=2);
    });
    const roots=breaks(legs,end);
    const describe=([l,r])=>l===r ? fmt(l) : !Number.isFinite(r) ?
      (l===0 ? "全部非负股价" : "不低于 "+fmt(l)) : "["+fmt(l)+", "+fmt(r)+"]";
    even.textContent=roots.length ? "盈亏平衡股价　"+roots.map(describe).join("、") :
      "没有盈亏平衡点。非负股价下始终"+(v>end?"盈利":"亏损")+"。";
    chart();
  }

  function rebuild() {
    grid.replaceChildren();
    legs.forEach(([n,type,k,p],i)=>{
      const row=document.createElement("div");
      row.className="h07-leg";
      row.setAttribute("role","group");
      row.setAttribute("aria-label",`第 ${i+1} 条腿`);
      row.innerHTML=`
        <div class="h07-position">
          <select aria-label="方向和种类">${types.map(([v,t])=>`<option value="${v}">${t}</option>`).join("")}</select>
          <select aria-label="份数">${[1,2,3].map(m=>`<option value="${m}">${m} 份</option>`).join("")}</select>
          <button type="button" aria-label="移除第 ${i+1} 条腿">移除</button>
        </div>
        <label>执行价<input type="range" min="40" max="160" step="1" value="${k}"><output>${k}</output></label>
        <label>期权费<input type="range" min="0" max="40" step=".5" value="${p}"><output>${p}</output></label>`;
      grid.append(row);
      const [kind,count]=row.querySelectorAll("select");
      const [strike,premium]=row.querySelectorAll("input");
      const [kOut,pOut]=row.querySelectorAll("output");
      const remove=row.querySelector("button");
      kind.value=Math.sign(n)+type;
      count.value=Math.abs(n);
      remove.disabled=legs.length===1;
      remove.addEventListener("click",()=>{
        legs.splice(i,1);
        rebuild();
        grid.children[Math.min(i,legs.length-1)].querySelector("select").focus({preventScroll:true});
      });
      row.addEventListener("input",()=>{
        const pos=kind.value;
        legs[i]=[+pos.slice(0,-1)*+count.value,pos.slice(-1),+strike.value,+premium.value];
        kOut.textContent=strike.value;
        pOut.textContent=premium.value;
        draw();
      });
    });
    add.disabled=legs.length>=4;
    add.textContent=add.disabled ? "最多四条腿" : "＋ 添加一条腿";
    draw();
  }

  function load(j) {
    const [,k,s,portfolio]=cases[j];
    rate.value=k;
    spot.value=s;
    legs=portfolio.map(leg=>[...leg]);
    rebuild();
  }
  buttons.forEach((btn,j)=>btn.addEventListener("click",()=>load(j)));
  add.addEventListener("click",()=>{
    legs.push([1,"C",100,10]);
    rebuild();
    grid.lastElementChild.querySelector("select").focus();
  });
  rate.addEventListener("input",draw);
  spot.addEventListener("input",draw);
  svg.addEventListener("click",e=>{
    const box=svg.getBoundingClientRect();
    spot.value=Math.round((e.clientX-box.left-45)*200/(box.width-62));
    draw();
  });
  load(0);
  new ResizeObserver(chart).observe(svg);
});
