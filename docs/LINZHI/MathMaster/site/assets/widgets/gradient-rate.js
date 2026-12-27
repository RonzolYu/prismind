// B20 两个坐标分别按 1−η 和 1−4η 的倍率变化。
MM.widget("gradient-rate", host => {
  const cases=[["慢慢靠近",.1],["消掉 y",.25],["振荡收敛",.4],["临界步长",.5],["发散",.6]];
  host.innerHTML=`
    <div class="presets" role="group" aria-label="步长示例">${cases.map(([s])=>`<button type="button">${s}</button>`).join("")}</div>
    <div class="b-controls">
      <label>步长 η <input type="range" aria-label="梯度下降步长" min="0" max=".65" step=".01" value=".4"><output></output></label>
      <label>读第几步 <input type="range" aria-label="查看迭代步" min="0" max="16" step="1" value="6"><output></output></label>
    </div>
    <div class="math-pair">
      <figure><figcaption>坐标 · 蓝色 x，橙色 y</figcaption><svg role="img" viewBox="0 0 310 216" aria-label="两个坐标随步数变化"></svg><strong></strong></figure>
      <figure><figcaption>目标函数 · 纵轴取常用对数</figcaption><svg role="img" viewBox="0 0 310 216" aria-label="目标函数的常用对数随步数变化"></svg><strong></strong></figure>
    </div>
    <div class="b-readout" role="status"></div>`;
  const [eta,step]=host.querySelectorAll("input"), outputs=host.querySelectorAll("output");
  const buttons=host.querySelectorAll("button"), charts=host.querySelectorAll("svg");
  const labels=host.querySelectorAll("figure strong"), note=host.querySelector(".b-readout");
  const fmt=v=>Math.abs(v)>999||v!==0&&Math.abs(v)<.001?v.toExponential(2):MM.number(v,4);
  function plot(svg, packs, lo, hi, k) {
    svg.replaceChildren();
    const X=i=>54+14.65*i, Y=t=>180-157*(t-lo)/(hi-lo);
    function label(x,y,txt,anchor="middle"){
      MM.svg("text",{x,y,"text-anchor":anchor},svg).textContent=txt;
    }
    const line=(d,stroke,width=1)=>MM.svg("path",{d,fill:"none",stroke,"stroke-width":width},svg);
    for (const t of [lo,0,hi]) {
      line(`M54 ${Y(t)}H289`,t?"var(--grid)":"var(--axis)");
      label(47,Y(t)+4,MM.number(t,1),"end");
    }
    for (let i=0;i<=16;i+=4) label(X(i),201,i);
    label(303,201,"k");
    line(`M${X(k)} 12V185`,"var(--mut)").setAttribute("stroke-dasharray","3 3");
    for (const [values,color] of packs) {
      line("M"+values.map((v,i)=>[X(i),Y(v)].join(" ")).join("L"),color,2.1);
      values.forEach((v,i)=>MM.svg("circle",{cx:X(i),cy:Y(v),r:i===k?5:2.6,fill:color,
        stroke:"var(--surface)","stroke-width":i===k?1.6:0},svg));
    }
  }
  function update() {
    const h=Number(eta.value), k=Number(step.value), a=1-h,b=1-4*h;
    outputs[0].textContent=h.toFixed(2);
    outputs[1].textContent=k;
    buttons.forEach((el,i)=>el.setAttribute("aria-pressed",cases[i][1]===h));
    const x=[2],y=[1];
    for(let i=0;i<16;i++) { x.push(x[i]*a); y.push(y[i]*b); }
    const f=x.map((v,i)=>(v*v+4*y[i]*y[i])/2), log=f.map(Math.log10);
    const top=Math.max(2,Math.ceil(Math.max(...y.map(Math.abs))));
    plot(charts[0],[[x,"var(--c1)"],[y,"var(--orange)"]],-top,top,k);
    plot(charts[1],[[log,"var(--g)"]],Math.min(-1,Math.floor(Math.min(...log))),Math.max(1,Math.ceil(Math.max(...log))),k);
    labels[0].textContent=`第 ${k} 步　(${fmt(x[k])}, ${fmt(y[k])})`;
    labels[1].textContent=`f = ${fmt(f[k])}　‖∇f‖ = ${fmt(Math.hypot(x[k],4*y[k]))}`;
    const why=h===0?"步长为零，点没有移动。":h<.25?"两个坐标同号缩小。":h===.25?"一步消掉第二个分量，第一个仍在收缩。":
      h<.5?"第二个坐标反复换号，振幅逐渐缩小。":h===.5?"y 在正负 1 之间跳动，函数值趋近 2。":"第二个分量交替变号且越来越大。";
    note.textContent=`x 每步乘 ${MM.number(a)}，y 每步乘 ${MM.number(b)}。${why}`;
  }
  buttons.forEach((btn,i)=>btn.addEventListener("click",()=>{eta.value=cases[i][1];update()}));
  [eta,step].forEach(el=>el.addEventListener("input",update));
  update();
});
