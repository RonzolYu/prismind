// D08  u_t - u'' = f。约定 η 为向外法向导数，热传导系数、长度和热容均为 1。
MM.widget("neumann-balance", (host) => {
  const cases = [["均匀供热", 2, -1, -1], ["两端绝热", 2, 0, 0], ["左进右出", 0, 1, -1], ["检验 x²", -2, 0, 2]];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="热棒情景">
      ${cases.map(c => `<button type="button">${c[0]}</button>`).join("")}
      <button type="button">调右端使收支平衡</button>
    </div>
    <div class="dp-layout">
      <figure class="dp-plot"><figcaption>单位长热棒 · 相对温度</figcaption>
        <svg viewBox="0 0 360 231" role="img" aria-label="初始零均值温度、选定时刻温度和平均值"></svg>
        <div class="dp-key"><span><i class="dp-ghost"></i>初始</span><span><i></i>当前</span>
          <span><i class="dp-mean"></i>当前均值</span></div>
      </figure>
      <dl class="dp-stats">
        <div><dt>两端净输入 η₀ + η₁</dt><dd></dd></div>
        <div><dt>总输入 b</dt><dd></dd></div>
        <div><dt>稳态解</dt><dd></dd></div>
        <div><dt>当前均值 bt</dt><dd></dd></div>
      </dl>
    </div>
    <div class="dp-adjust">
      <label>体热源 f<input type="range" min="-4" max="4" step=".5" value="2"><output></output></label>
      <label>左端 η₀<input type="range" min="-4" max="4" step=".5" value="-1"><output></output></label>
      <label>右端 η₁<input type="range" min="-8" max="8" step=".5" value="-1"><output></output></label>
      <label>时间 t<input type="range" min="0" max="1" step=".05" value=".5"><output></output></label>
    </div>
    <div class="dp-info" role="status"></div>`;
  const root = host.querySelector("svg"), sliders = [...host.querySelectorAll("input")];
  const buttons = [...host.querySelectorAll("button")], values = host.querySelectorAll("output");
  const stats = host.querySelectorAll("dd"), info = host.querySelector(".dp-info");
  function draw() {
    const [f,l,r,t] = sliders.map(el=>+el.value);
    const net = l+r, b = f+net, avg = b*t;
    // 固定两端外法向导数，取一条均值为零的初始抛物线，温度随后整体平移。
    const initial = x => net*(x*x-1/3)/2-l*(x-1/2);
    const extremes = [initial(0),initial(1)];
    if (net && l/net>0 && l/net<1) extremes.push(initial(l/net));
    const mid = (Math.min(...extremes)+Math.max(...extremes)+b)/2;
    const span = Math.max(.5, Math.ceil((Math.max(...extremes)-Math.min(...extremes)+Math.abs(b))*2.25)/4);
    const screenY = u => 106-(u-mid)*86/span;
    root.replaceChildren();
    const path = (d,stroke,w,dash="")=>MM.svg("path",{d,stroke,fill:"none","stroke-width":w,"stroke-dasharray":dash},root);
    const text = (x,y,s,anchor="middle")=>{MM.svg("text",{x,y,"text-anchor":anchor},root).textContent=s;};
    for (let j=-1;j<=1;j++) {
      path("M53 "+(106-86*j)+"h281","var(--line)",1);
      text(47,111-86*j,MM.number(mid+j*span,2),"end");
    }
    for (let i=0;i<=2;i++) {
      path("M"+(53+140*i)+" 20v172","var(--line)",1);
      text(53+140*i,214,MM.number(i/2));
    }
    text(350,214,"x");
    const profile = shift => "M"+Array.from({length:121},(_,i)=>[53+280*i/120,screenY(initial(i/120)+shift)]).join("L");
    path(profile(0),"var(--axis)",2.5,"5 4");
    path(profile(avg),"var(--g)",3.4);
    path("M53 "+screenY(avg)+"h280","var(--c2)",2.2,"3 5");
    for (const x of [0,1]) MM.svg("circle",{cx:53+280*x,cy:screenY(initial(x)+avg),r:4,fill:"var(--g)"},root);
    [f,l,r,t].forEach((a,i)=>{ values[i].textContent=MM.number(a); });
    cases.forEach((c,i)=>buttons[i].setAttribute("aria-pressed",c[1]===f && c[2]===l && c[3]===r));
    [MM.number(net),MM.number(b),b ? "不存在" : "相差常数",MM.number(avg)].forEach((v,i)=>{stats[i].textContent=v;});
    stats[2].classList.toggle("dp-warn",b!==0);
    info.classList.toggle("dp-warn",b!==0);
    info.textContent = b ? `每单位时间均值${b>0?"上升":"下降"} ${MM.number(Math.abs(b))}。图中为随时间变化的解。若要有稳态，把右端 η₁ 调到 ${MM.number(-f-l)}。` :
      "总输入为 0。图中取均值为零的稳态，初始曲线和当前曲线重合。给整条曲线加同一个常数，仍满足方程。";
  }
  sliders.forEach(el=>el.addEventListener("input",draw));
  cases.forEach((c,i)=>buttons[i].addEventListener("click",()=>{
    c.slice(1).forEach((val,j)=>{sliders[j].value=val;});
    sliders[3].value=.5; draw();
  }));
  buttons[4].addEventListener("click",()=>{sliders[2].value=-(+sliders[0].value)-(+sliders[1].value);draw();});
  draw();
});
