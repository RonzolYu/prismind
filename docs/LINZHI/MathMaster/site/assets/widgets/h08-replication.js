// 以 100 元为本金，先比较整数终值，再换回倍数，避免端点误判。
MM.widget("h08-replication", host => {
  const cases = [
    ["例 1",120,80,5,100,90], ["上界",120,80,20,100,90],
    ["低于下界",120,80,-25,100,90], ["两支重合",100,100,0,100,90]
  ];
  const controls = [
    ["上行倍数 u",100,150], ["下行倍数 d",50,100],
    ["银行利率 i",-35,55], ["执行价 K",60,140], ["真实上行概率 p",5,95]
  ];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="二状态案例">
      ${cases.map(([label])=>`<button type="button">${label}</button>`).join("")}
    </div>
    <div class="h89-grid">
      <div>
        <div class="h89-modes presets" role="group" aria-label="欧式合约">
          <button type="button">看涨</button><button type="button">看跌</button>
        </div>
        <div class="h89-controls">${controls.map(([title,min,max])=>`
          <label><span>${title}</span><output></output>
           <input type="range" min="${min}" max="${max}" aria-label="${title}"></label>`).join("")}
        </div>
      </div>
      <figure class="h89-chart">
        <figcaption>今天持仓，到期分两支清算</figcaption>
        <svg viewBox="0 0 344 290" role="img"></svg>
      </figure>
    </div>
    <div class="h89-results" aria-live="polite"></div>
    <div class="h89-explain"></div>`;
  const all = sel=>[...host.querySelectorAll(sel)];
  const [svg] = all("svg"), [readout] = all(".h89-results"), [note] = all(".h89-explain");
  const buttons = all(":scope > .presets button");
  const modes = all(".h89-modes button"), sliders = all("input"), labels = all("output");
  const fmt = n => MM.number(n,5);
  let put = false;
  function draw() {
    const values = sliders.map(s=>+s.value);
    const [U,D,i,K,p] = values, F = 100+i, R=F/100;
    const payoff = s=>Math.max(0,put ? K-s : s-K);
    const hu = payoff(U), hd = payoff(D);
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",!put && values.every((v,n)=>v===cases[j][n+1])));
    modes.forEach((b,j)=>b.setAttribute("aria-pressed",j===Number(put)));
    [fmt(U/100),fmt(D/100),fmt(i)+"%",K,p+"%"].forEach((t,j)=>{
      labels[j].textContent=t;
      sliders[j].setAttribute("aria-valuetext",t);
    });

    const flat = U===D && D===F;
    const arb = !flat && (F>=U || F<=D);
    const delta = arb ? (F>=U ? -1 : 1) : flat ? 0 : (hu-hd)/(U-D);
    const bankEnd = arb ? -F*delta : hd-D*delta;
    const b = bankEnd/R, cost = arb ? 0 : 100*delta+b;
    const up = delta*U+bankEnd, down = delta*D+bankEnd;
    const q = arb || flat ? null : (F-D)/(U-D);
    const accent = arb ? "var(--orange)" : "var(--g)";
    const fill = arb ? "var(--tan)" : "var(--mint)";
    const label = (x,y,t,c="var(--ink)",bold=false)=>`<text x="${x}" y="${y}" fill="${c}" font-weight="${bold?650:400}">${t}</text>`;
    const branch = (top,s,net,name)=>`
      <rect x="169" y="${top}" width="173" height="99" rx="9" fill="${fill}"/>
      ${label(255,top+23,`${name}股价  ${s}`,accent,true)}
      ${label(255,top+45,`股票  ${fmt(delta*s)}`)}
      ${label(255,top+66,`银行  ${fmt(bankEnd)}`)}
      ${label(255,top+89,`净得  ${fmt(net)}`,accent,true)}`;
    // 末行是一根固定比例尺，圆圈为股票界，三角标记为银行倍数。
    const x = v=>18+(v-50)*308/110;
    svg.innerHTML = `
      <path d="M127 106 L169 52 M127 106 L169 164" fill="none" stroke="var(--axis)" stroke-width="2"/>
      <rect x="1" y="57" width="130" height="100" rx="9" stroke="var(--line)" fill="var(--bg)"/>
      ${label(66,81,"现价  100","var(--mut)")}
      ${label(66,108,arb?"套利成本":"复制成本",accent,true)}
      ${label(66,135,fmt(cost),accent,true)}
      ${branch(2,U,up,"上支") + branch(113,D,down,"下支")}
      ${label(172,236,`d = ${fmt(D/100)}　 R = ${fmt(R)}　 u = ${fmt(U/100)}`)}
      <path d="M18 254H326" stroke="var(--axis)" stroke-width="2"/>
      <path d="M${x(D)} 254H${x(U)}" stroke="var(--g)" stroke-width="5"/>
      ${[D,U].map(v=>`<circle cx="${x(v)}" cy="254" r="5" stroke="var(--g)" stroke-width="2" fill="var(--surface)"/>`).join("")}
      <path d="M${x(F)} 259 l-7 11 h14Z" fill="${accent}"/>
      ${label(18,282,"0.5","var(--mut)") + label(326,282,"1.6","var(--mut)")}`;
    svg.setAttribute("aria-label",`${arb?"套利":"复制"}成本 ${fmt(cost)}，上支股价 ${U} 净得 ${fmt(up)}，下支股价 ${D} 净得 ${fmt(down)}，银行倍数 ${fmt(R)}`);
    const stat=(name,value)=>`<div>${name}<b>${value}</b></div>`;
    const forecast = (p*hu+(100-p)*hd)/100;
    readout.innerHTML=stat("持股 Δ",fmt(delta))+stat("期初现金 b",fmt(b))+
      (arb ? stat("上支净得",fmt(up))+stat("下支净得",fmt(down))
           : stat("定价概率 q",flat?"不唯一":fmt(q))+stat("合约价格",fmt(cost)));
    note.classList.toggle("h89-warn",arb);
    if (arb) {
      const action = F>=U ? "卖空一股，将 100 存入银行" : "借入 100，买入一股";
      note.textContent=`存在套利。${action}，到期两支分别净得 ${fmt(up)} 和 ${fmt(down)}。股票和银行已经能套利，调节期权条款无法消除它。图中仅展示这笔交易。`;
    } else {
      const reason = flat ? "两支股价和银行本息相同，任取 0 < q < 1 均可。图中只用存款复制。" :
        `银行倍数 ▲ 落在两个空心点之间。定价概率加权的到期支付为 ${fmt(q*hu+(1-q)*hd)}。`;
      note.textContent=`${reason}这份${put?"看跌":"看涨"}的支付为 (${hu}, ${hd})。按真实概率，预期支付 ${fmt(forecast)}，扣去期初成本的本息，预期损益为 ${fmt(forecast-R*cost)}。`;
    }
  }
  function load(j) {
    put=false;
    sliders.forEach((s,n)=>{s.value=cases[j][n+1];});
    draw();
  }
  buttons.forEach((b,j)=>b.addEventListener("click",()=>load(j)));
  modes.forEach((b,j)=>b.addEventListener("click",()=>{put=!!j; draw();}));
  sliders.forEach(s=>s.addEventListener("input",draw));
  load(0);
});
