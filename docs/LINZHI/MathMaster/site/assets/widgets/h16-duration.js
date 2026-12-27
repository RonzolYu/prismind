// H16　基准曲线为连续年率 4%，单位面值 100，年末等额付息。
MM.widget("h16-duration", host => {
  const presets = [["例 2",2,5,10],["长债升息",10,5,200],["十年零息债",10,0,-200],["零冲击",2,5,0]];
  const ranges = [["期限（年）",1,30],["年票息",0,10],["冲击（bp）",-500,500]];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="收益率情景">
      ${presets.map(([s])=>`<button type="button">${s}</button>`).join("")}
      <button type="button" class="h16-play">播放利率变化</button>
    </div>
    <div class="h15-charts">
      <figure><figcaption>价格 · 横轴为冲击（bp）</figcaption>
        <svg viewBox="0 0 320 218" role="img" aria-label="平移后的直接重估、久期估计与凸性修正"></svg></figure>
      <figure><figcaption>近似价减去直接重估价 · 同一冲击</figcaption>
        <svg viewBox="0 0 320 218" role="img" aria-label="两种近似的有符号误差"></svg></figure>
    </div>
    <div class="h15-key h16-key"><span>直接重估</span><span>久期近似</span><span>凸性修正</span></div>
    <div class="h15-controls">
      ${ranges.map(([s,min,max])=>`<label>${s}<input type="range" min="${min}" max="${max}" step="1" aria-label="${s}"><output></output></label>`).join("")}
    </div>
    <div class="h16-base"></div>
    <dl class="h15-stats">${["直接重估","久期近似","凸性修正"].map(s=>`<div><dt>${s}</dt><dd></dd></div>`).join("")}</dl>
    <div class="h15-note" role="status"></div>`;
  const [priceChart,errChart] = host.querySelectorAll("svg");
  const buttons = host.querySelectorAll(".presets button"), play = host.querySelector(".h16-play");
  const inputs = [...host.querySelectorAll("input")], outputs = host.querySelectorAll("output");
  const stats = host.querySelectorAll("dd"), info = host.querySelector(".h16-base"), note = host.querySelector(".h15-note");
  const colors = ["var(--g)","var(--c2)","var(--c1)"];
  const dashes = ["none","8 5","2 5"];
  const x = bp => 178 + .25*bp;
  const points = Array.from({length:201},(_,i)=>5*i-500);

  function valuation(n,c) {
    const cash = Array.from({length:n},(_,i)=>c+(i===n-1?100:0));
    const price = y => cash.reduce((s,a,i)=>s+a*Math.exp(-y*(i+1)),0);
    const v = price(.04);
    const moment = k => cash.reduce((s,a,i)=>s+a*(i+1)**k*Math.exp(-.04*(i+1)),0)/v;
    const duration = moment(1), convexity = moment(2);
    const at = bp => {
      const h = bp/10000;
      const value = price(.04+h), first = v*(1-duration*h);
      return [value,first,first+v*convexity*h*h/2];
    };
    return {v,duration,convexity,at};
  }

  // 重建时只采样固定的横轴网格。光标读数每次由现金流直接求值。
  function chart(svg, series, errors) {
    svg.replaceChildren();
    const rows = errors ? series.map(([v,a,b])=>[0,a-v,b-v]) : series;
    let lo = Math.min(...rows.flat()), hi = Math.max(...rows.flat());
    const tick = (value) => MM.number(value,Math.abs(value)<.1 ? 3 : 1);
    const ticks = [lo,hi];
    if (errors) {
      hi = Math.max(hi,-lo*.25);
      ticks[1] = hi;
      ticks.push(0);
    } else ticks.push((lo+hi)/2);
    const y = v => 180-160*(v-lo)/(hi-lo);
    const text = (px,py,s,align="middle") => {
      MM.svg("text",{x:px,y:py,"text-anchor":align},svg).textContent=s;
    };
    for (const v of ticks) {
      MM.svg("path",{d:`M53 ${y(v)}H303`,stroke:v===0?"var(--axis)":"var(--grid)"},svg);
      text(48,y(v)+5,tick(v),"end");
    }
    for (const t of [-500,-250,0,250,500]) {
      MM.svg("path",{d:`M${x(t)} 20V180`,stroke:"var(--grid)"},svg);
      text(x(t),204,MM.number(t));
    }
    const indices = errors ? [1,2] : [0,1,2];
    for (const i of indices) {
      const d = "M"+rows.map((row,j)=>[x(points[j]),y(row[i])].join(",")).join("L");
      MM.svg("path",{d,fill:"none",stroke:colors[i],"stroke-width":2.6,
        "stroke-linecap":"round","stroke-dasharray":dashes[i]},svg);
    }
    const cursor = MM.svg("path",{stroke:"var(--mut)","stroke-width":1.2},svg);
    const markers = indices.map(i=>MM.svg("circle",{r:6-i*1.4,fill:colors[i],
      stroke:"var(--surface)","stroke-width":1},svg));
    return (bp,row) => {
      cursor.setAttribute("d",`M${x(bp)} 12V188`);
      indices.forEach((i,j)=>{
        markers[j].setAttribute("cx",x(bp));
        markers[j].setAttribute("cy",y(row[i]-(errors?row[0]:0)));
      });
    };
  }
  const fmt = v => Math.abs(v)<1e-5 && v!==0 ? v.toExponential(3).replace("-","−") : MM.number(v,7);
  let model, movePrice, moveError, timer=null;
  function draw(update) {
    const [n,c,bp] = inputs.map(input=>+input.value);
    if (update) {
      model = valuation(n,c);
      const series = points.map(model.at);
      movePrice = chart(priceChart,series,false);
      moveError = chart(errChart,series,true);
    }
    const row = model.at(bp);
    movePrice(bp,row);
    moveError(bp,row);
    [n,c,bp].forEach((val,i)=>{outputs[i].textContent=MM.number(val);});
    presets.forEach(([,a,b,d],i)=>buttons[i].setAttribute("aria-pressed",n===a && c===b && bp===d));
    info.textContent = `基准价 ${model.v.toFixed(5)}　久期 ${MM.number(model.duration,5)} 年　凸性 ${MM.number(model.convexity,5)} 年²`;
    row.forEach((v,i)=>{
      stats[i].innerHTML = `${v.toFixed(8)}<small>${i===0?"新年率 "+(4+bp/100).toFixed(2)+"%":"误差 "+fmt(v-row[0])}</small>`;
    });
    note.textContent = bp===0 ? "冲击为零，三种价格相等，误差都为零。" :
      `${bp>0?"升息":"降息"} ${Math.abs(bp)} bp，价格${bp>0?"下降":"上升"} ${Math.abs(row[0]-model.v).toFixed(5)}。切线估价偏低，二阶估价${bp>0?"偏高":"偏低"}。${row[1]<0?"一阶近似已给出负价，冲击太大，不能依靠切线。":""}`;
  }
  function stop() {
    clearInterval(timer);
    timer=null;
    play.textContent="播放利率变化";
    note.setAttribute("aria-live","polite");
  }
  presets.forEach((preset,i) => buttons[i].addEventListener("click",()=>{
    stop();
    inputs.forEach((input,j)=>{input.value=preset[j+1];});
    draw(true);
  }));
  inputs.forEach((input,i)=>input.addEventListener("input",()=>{stop();draw(i!==2);}));
  play.addEventListener("click",()=>{
    if (timer!==null) return stop();
    play.textContent="暂停";
    note.setAttribute("aria-live","off");
    if (+inputs[2].value===500) inputs[2].value=-500;
    draw(false);
    timer=setInterval(()=>{
      inputs[2].value=Math.min(500,+inputs[2].value+10);
      if (+inputs[2].value===500) stop();
      draw(false);
    },100);
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
  window.addEventListener("pagehide",stop);
  buttons[0].click();
});
