// H18、H19 共用一份无股息看涨合约。货币单位、年、连续复利，初值和执行价均为 100。
(() => {
  "use strict";
  const K = 100, r = .05, seed = 20261022;
  const money = x => x.toFixed(4), signed = x => (x > 0 ? "+" : "") + money(x);
  const payoff = s => Math.max(s - K, 0);
  // Marsaglia 的正项级数乘标准正态密度。双精度下不再增加时截断。
  function phi(x) {
    if (Math.abs(x) > 8.3) return x > 0 ? 1 : 0;
    let term = x, sum = x;
    for (let i = 3; i < 401; i += 2) {
      term *= x*x / i;
      if (sum + term === sum) break;
      sum += term;
    }
    return Math.min(1, Math.max(0, .5 + sum * Math.exp(-x*x/2) / Math.sqrt(2*Math.PI)));
  }
  function call(s, t, vol) {
    if (!t || !s || !vol) return Math.max(0, s - K*Math.exp(-r*t));
    const d = (Math.log(s/K) + (r + vol*vol/2)*t) / (vol*Math.sqrt(t));
    return s*phi(d) - K*Math.exp(-r*t)*phi(d - vol*Math.sqrt(t));
  }
  // Mulberry32 产生开区间 (0,1) 上的数，每两个数用 Box–Muller 余弦支生成一个正态样本。
  function normal(state) {
    function uniform() {
      state = (state + 0x6D2B79F5) >>> 0;
      let z = Math.imul(state ^ (state >>> 15), state | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return (((z ^ (z >>> 14)) >>> 0) + .5) / 4294967296;
    }
    return () => Math.sqrt(-2*Math.log(uniform())) * Math.cos(2*Math.PI*uniform());
  }
  function tree(n, vol) {
    const u = Math.exp(vol/Math.sqrt(n)), d = 1/u, R = Math.exp(r/n);
    if (!(d < R && R < u)) throw Error("树的步长不满足无套利条件");
    const p = (R-d)/(u-d);
    const v = Array.from({length:n+1}, (_, j) => payoff(K*u**(2*j-n)));
    for (let i=n; i>0; --i)
      for (let j=0; j<i; ++j) v[j] = ((1-p)*v[j] + p*v[j+1]) / R;
    return v[0];
  }
  function mc(sizes, vol, initial) {
    let mean = 0, squares = 0, m = 0;
    const rng = normal(initial), center = K*Math.exp(r-vol*vol/2);
    return sizes.map(size => {
      while (m < size) {
        const f = Math.exp(vol*rng());
        const y = .5*Math.exp(-r)*(payoff(center*f) + payoff(center/f));
        const diff = y-mean;
        mean += diff / ++m;
        squares += diff*(y-mean);
      }
      return {mean, se:Math.sqrt(squares/(m*(m-1)))};
    });
  }
  // 以剩余期限为正向时间。仅在中心差分会产生负的左系数时改用向前差商。
  function grid(J, vol, explicit) {
    const N = explicit ? Math.ceil(1.05*(vol*vol*(J-1)**2+r)) : J;
    const h = 400/J;
    const array = () => new Float64Array(J+1);
    let v = array(), next = array();
    const a = array(), b = array(), c = array(), upper = array(), inv = array();
    for (let i=0; i<=J; ++i) v[i] = payoff(i*h);
    for (let i=1; i<J; ++i) {
      const variance = (vol*i)**2;
      a[i] = (variance - (variance < r*i ? 0 : r*i))/(2*N);
      c[i] = a[i] + r*i/N;
      b[i] = a[i]+c[i]+r/N;
      if (!explicit) {
        inv[i] = 1/(1+b[i]-a[i]*upper[i-1]);
        upper[i] = c[i]*inv[i];
      }
    }
    for (let m=1; m<=N; ++m) {
      next[J] = 400-K*Math.exp(-r*m/N);
      if (explicit) {
        for (let i=1; i<J; ++i)
          next[i] = a[i]*v[i-1] + (1-b[i])*v[i] + c[i]*v[i+1];
      } else {
        for (let i=1; i<J; ++i) next[i] = (v[i] + a[i]*next[i-1])*inv[i];
        for (let i=J-1; i>=1; --i) next[i] += upper[i]*next[i+1];
      }
      [v,next] = [next,v];
    }
    return {price:v[J/4], N};
  }

  const stages = [25,26,49,50,99,100,199,200,399,400];
  const sizes = [500,1000,2000,4000,6000,10000,15000,20000,35000,50000];
  const cells = [40,48,64,80,100,120,160,200,300,400];
  const tag = (x,y,t,align="middle") => `<text x="${x}" y="${y}" text-anchor="${align}">${t}</text>`;
  const line = (x,y,X,Y,cls="") => `<line class="${cls}" x1="${x}" y1="${y}" x2="${X}" y2="${Y}"/>`;
  const dot = (x,y,cls,radius=3.5) => `<circle cx="${x}" cy="${y}" r="${radius}" class="${cls}"/>`;
  const series = (pts,cls) => `<polyline points="${pts.join(" ")}" class="${cls}"/>`;
  function panel(caption, arr, indices, limit, frame, se) {
    const x = i => 55+28*i, y = d => 96-74*d/limit;
    let svg = "";
    for (const v of [-limit,0,limit]) {
      svg += line(45,y(v),318,y(v),v?"":"h2-axis") + tag(40,y(v)+5,v,"end");
    }
    for (let j=0; j<stages.length; ++j) {
      svg += tag(x(j),j%2 ? 209 : 191,indices[j]);
    }
    arr.forEach((data,k) => {
      const pts = data.map((d,j) => [x(j),y(d)]);
      const cls = se ? "h2-green" : k ? "h2-blue" : "h2-rust";
      svg += series(pts,cls+" h2-ghost") + series(pts.slice(0,frame+1),cls);
      pts.forEach(([X,Y], j) => {
        if (se) {
          const h = 74*1.96*se[j]/limit, style = cls+(j>frame?" h2-ghost":"");
          svg += line(X,Y-h,X,Y+h,style) + line(X-4,Y-h,X+4,Y-h,style) + line(X-4,Y+h,X+4,Y+h,style);
        }
        if (j<=frame) svg += dot(X,Y,cls,j===frame?5:2.5);
      });
    });
    return `<div><b>${caption}</b><svg viewBox="0 0 330 218" aria-label="${caption}" role="img">${svg}</svg></div>`;
  }
  function stats(rows) {
    return `<dl class="h2-read">${rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  }
  function compare(host) {
    host.innerHTML = `
      <div class="h2-inputs">
        <label>波动率<select><option>20%</option><option>30%</option></select></label>
        <label>时间差分<select><option>隐式</option><option>显式</option></select></label>
        <label>随机种子<select><option>${seed}</option><option>${seed+1}</option><option>${seed+2}</option></select></label>
      </div>
      <div class="h2-info"></div>
      <div class="h2-charts"></div>
      <div class="h2-results" aria-live="polite"></div>`;
    const [sigma,scheme,random] = host.querySelectorAll("select");
    const memo = new Map();
    let base, sim, trees, grids, frame=0;
    function compute() {
      const vol = parseInt(sigma.value,10)/100, key = vol+"/"+scheme.selectedIndex;
      base = call(K,1,vol);
      sim = mc(sizes,vol,+random.value);
      if (!memo.has(key)) memo.set(key,[stages.map(n=>tree(n,vol)),cells.map(J=>grid(J,vol,!!scheme.selectedIndex))]);
      [trees,grids] = memo.get(key);
      host.querySelector(".h2-info").innerHTML = `解析看涨 <b>${base.toFixed(6)}</b>　纵轴为计算值减解析价。<span class="h2-key">橙线为树</span>，<span class="h2-key2">蓝线为差分</span>，绿线带近似 95% 误差条。`;
      render(frame);
    }
    function render(j) {
      frame=j;
      const {mean,se}=sim[j], {price,N}=grids[j];
      const err = sim.map(s=>s.mean-base), bars = sim.map(s=>s.se);
      const scale = Math.ceil(10*Math.max(...err.map((d,i)=>Math.abs(d)+1.96*bars[i])))/10;
      const ds = [trees.map(v=>v-base),grids.map(g=>g.price-base)];
      const bound = Math.ceil(100*Math.max(...ds.flat().map(Math.abs)))/100;
      host.querySelector(".h2-charts").innerHTML =
        panel("树与差分 · 横轴标树步数",ds,stages,bound,j) +
        panel("对偶模拟 · 横轴为千对",[err],sizes.map(m=>m/1000),scale,j,bars);
      host.querySelector(".h2-results").innerHTML = stats([
        [`树 ${stages[j]} 步`,`${money(trees[j])}（${signed(trees[j]-base)}）`],
        [`差分 ${cells[j]} 格 × ${N} 步`,`${money(price)}（${signed(price-base)}）`],
        [`模拟 ${sizes[j]} 对`,`${money(mean)}（${signed(mean-base)}）`],
        ["标准误",money(se)]
      ])+`<div class="h2-info">95% 区间 [${money(mean-1.96*se)}, ${money(mean+1.96*se)}]，本次${Math.abs(mean-base)<=1.96*se?"包含":"未包含"}解析价。括号内为有符号误差。</div>`;
    }
    host.addEventListener("change",e=>{ if(e.target.tagName==="SELECT") compute(); });
    compute();
    MM.steps(host,{count:stages.length,render,label:"定价误差比较",interval:1350});
  }

  // H19。用 3276 分之一年作日期的整数单位，只在日期并集上生成布朗增量。
  const freqs = [1,12,52,252], paths = 2048, ticks = 3276;
  const days = [...new Set(freqs.flatMap(n=>Array.from({length:n},(_,i)=>(i+1)*(ticks/n))))].sort((a,b)=>a-b);
  function simulate(vol, drift, initial) {
    const rng = normal(initial);
    const t0 = call(K,1,.2), delta0 = phi(.35);
    const jumps = days.map((day,i)=>Math.sqrt((day-(days[i-1]||0))/ticks));
    const output = freqs.map(n=>({n,logs:[],sample:[]}));
    const indices = freqs.map(n=>days.map((day,j)=>day%(ticks/n)===0?j:-1).filter(j=>j>=0));
    const spots = new Float64Array(days.length);
    for (let path=0;path<paths;++path) {
      let w = 0;
      days.forEach((day,j)=>{
        w += jumps[j]*rng();
        spots[j] = K*Math.exp((drift-vol*vol/2)*day/ticks+vol*w);
      });
      output.forEach(({n,logs,sample},index)=>{
        const R = Math.exp(r/n);
        let delta=delta0, cash=t0-K*delta, turnover=0;
        if (!path) sample.push({s:K,delta,cash,turnover,wealth:t0,trade:K*delta0});
        indices[index].forEach((idx,k)=>{
          const s = spots[idx], tau = (n-k-1)/n;
          const wealth = cash*R + delta*s;
          turnover *= R;
          let trade = 0;
          if (tau>0) {
            const after = phi((Math.log(s/K)+(r+.02)*tau)/(.2*Math.sqrt(tau)));
            trade = s*(after-delta);
            turnover += Math.abs(trade);
            cash = R*cash - trade;
            delta = after;
          } else {
            // 到期先按市价卖出余股，再结算现金支付；首尾费用单列。
            const ends = K*delta0*Math.exp(r) + delta*s;
            logs.push({gross:wealth-payoff(s),turnover,ends});
            trade = -delta*s;
            cash = wealth;
            delta = 0;
          }
          if (!path) sample.push({s,delta,cash,turnover,wealth,trade});
        });
      });
    }
    return output;
  }
  function summarize(logs, fee, ends) {
    const net = logs.map(row=>row.gross-fee*(row.turnover+(ends?row.ends:0))).sort((a,b)=>a-b);
    const mean = net.reduce((a,b)=>a+b,0)/net.length;
    const sd = Math.sqrt(net.reduce((a,b)=>a+(b-mean)**2,0)/(net.length-1));
    const cost = fee * logs.reduce((sum,row)=>sum+row.turnover+(ends?row.ends:0),0)/net.length;
    const bins = Array(25).fill(0);
    for (const v of net) bins[Math.max(0,Math.min(24,12+Math.round(2*v)))]++;
    return {mean, sd, cost, bins,q05:net[Math.ceil(.05*net.length)-1],q95:net[Math.ceil(.95*net.length)-1]};
  }
  function histogram(free,net) {
    const scale = Math.ceil(Math.max(...free.bins,...net.bins)*20/paths)*5;
    let svg = "";
    for (let i=0; i<=2; ++i) {
      svg += tag(42,185-i*80,(i*scale/2)+"%","end")+line(46,180-i*80,346,180-i*80);
    }
    for (let j=0;j<25;++j) {
      const x=52+12*j, h=v=>16000*v/(paths*scale);
      const a=h(free.bins[j]), b=h(net.bins[j]);
      svg += `<rect x="${x-5.5}" y="${180-b}" width="11" height="${b}" fill="var(--fill)"/>
        <rect x="${x-5.5}" y="${180-a}" width="11" height="${a}" stroke="var(--c2)" stroke-width="1.5" fill="none"/>`;
      if (j%4===0) svg+=tag(x,202,(j-12)/2);
    }
    return svg + line(196,14,196,180,"h2-marker");
  }
  function hedge(host) {
    host.innerHTML=`
      <div class="presets" role="group" aria-label="每年持有期数">${freqs.map(n=>`<button type="button">${n} 期</button>`).join("")}</div>
      <div class="h2-inputs">
        <label>路径波动率<select><option>20%</option><option>25%</option></select></label>
        <label>路径漂移<select><option>8%（真实）</option><option>5%（定价）</option></select></label>
        <label>种子<select><option>${seed}</option><option>${seed+1}</option></select></label>
        <label><input type="checkbox">建仓、清算也付费</label>
      </div>
      <label class="h2-range">费率<input type="range" min="0" max="50" value="10"><output></output></label>
      <div class="h2-charts">
        <div><b>到期误差 · 每组路径占比</b>
          <svg viewBox="0 0 360 212" role="img" aria-label="到期误差分布，横轴为金额"></svg>
          <div class="h2-caption">绿柱含费，橙框无费。每格宽 0.5，两端并入更远的尾部。</div>
        </div>
        <div aria-live="polite" class="h2-results"></div>
      </div>
      <div class="h2-info"></div>
      <details><summary>沿第一条路径逐笔查账</summary>
        <div class="h2-charts">
          <div><b>股价与执行价 100</b><svg viewBox="0 0 340 190" role="img" aria-label="第一条路径在各调仓日的股价和当前日期"></svg></div>
          <div class="h2-ledger"></div>
        </div>
        <div class="h2-play"></div>
      </details>`;
    const [vol,drift,random] = host.querySelectorAll("select");
    const [ends,fee] = host.querySelectorAll("input"), buttons = host.querySelectorAll(".presets button");
    const [hist,trace] = host.querySelectorAll("svg");
    const memo = new Map();
    let index=1, data, step=0;
    function read(i) {
      step=i;
      const {sample,n} = data[index], row=sample[i];
      const start = ends.checked ? K*sample[0].delta*Math.exp(r*i/n) : 0;
      const finish = ends.checked && i===n ? Math.abs(row.trade) : 0;
      const cost = (+fee.value/10000)*(row.turnover+start+finish);
      const hi = Math.ceil(Math.max(...sample.map(pt=>pt.s))/5)*5+5;
      const lo = Math.floor(Math.min(...sample.map(pt=>pt.s))/5)*5-5;
      const x = j=>44+278*j/n, y = s=>155-137*(s-lo)/(hi-lo);
      trace.innerHTML = [hi,lo].map(v=>tag(38,y(v)+5,v,"end")+line(44,y(v),322,y(v))).join("") +
        line(44,y(K),322,y(K),"h2-marker")+tag(44,178,"0")+tag(322,178,"1 年","end")+
        series(sample.map((a,j)=>[x(j),y(a.s)]),"h2-blue h2-ghost")+
        series(sample.slice(0,i+1).map((a,j)=>[x(j),y(a.s)]),"h2-blue")+dot(x(i),y(row.s),"h2-rust",5);
      host.querySelector(".h2-ledger").innerHTML = stats([
        [`第 ${i} / ${n} 期 · 股价`,money(row.s)],
        [i===n?"卖出余股所得":"买入金额（卖为负）",money(i===n?-row.trade:row.trade)],
        ["交易后持股",money(row.delta)],["累计费用含利息",money(cost)],
        ["含费现金",money(row.cash-cost)],
        i===n?["扣除支付后的误差",signed(row.wealth-cost-payoff(row.s))]:["组合净值",money(row.wealth-cost)]
      ]);
    }
    function update() {
      const {logs} = data[index], k = +fee.value/10000;
      host.querySelector("output").textContent = (+fee.value)+" 基点";
      const free = summarize(logs,0,false), net = summarize(logs,k,ends.checked);
      hist.innerHTML=histogram(free,net);
      host.querySelector(".h2-results").innerHTML=stats([
        ["净误差均值",signed(net.mean)],["样本标准差",money(net.sd)],
        ["5% 分位",signed(net.q05)],["95% 分位",signed(net.q95)],
        ["平均费用终值",money(net.cost)],["均值标准误",money(net.sd/Math.sqrt(paths))]
      ]);
      host.querySelector(".h2-info").textContent=`每年 ${freqs[index]} 期，期中调仓 ${freqs[index]-1} 次。共 ${paths} 条路径。无费误差均值 ${signed(free.mean)}，标准差 ${money(free.sd)}。${vol.selectedIndex?"沿用 20% 对冲，路径波动率高出 5 个百分点。":"路径与对冲的波动率一致。"}`;
      read(step);
    }
    function load() {
      const key = [vol.value,drift.value,random.value].join("/");
      if (!memo.has(key)) memo.set(key,simulate(vol.selectedIndex ? .25 : .2, drift.selectedIndex ? r : .08,+random.value));
      data=memo.get(key);
      buttons.forEach((btn,j)=>btn.setAttribute("aria-pressed",String(index===j)));
      step=0;
      update();
    }
    load();
    const player=MM.steps(host.querySelector(".h2-play"),{count:freqs[index]+1,render:read,label:"对冲账本",interval:650});
    function restart() { load(); player.reset(freqs[index]+1); }
    buttons.forEach((btn,j)=>btn.addEventListener("click",()=>{index=j;restart();}));
    for (const el of [vol,drift,random]) el.addEventListener("change",restart);
    ends.addEventListener("change",update);
    fee.addEventListener("input",update);
    const detail=host.querySelector("details");
    detail.addEventListener("toggle",()=>{if(!detail.open)player.reset();});
  }
  MM.widget("h18-h19-lab",host=>{
    if (host.classList.contains("h19-hedge")) hedge(host);
    else compare(host);
  });
})();
