// B09：左奇异向量坐标中的数据为 (1, .004)。横轴为 log10 σ。
MM.widget("tikhonov", (host) => {
  host.innerHTML = `
    <div class="presets"><button type="button">伪逆</button><button type="button">λ = 0.001</button><button type="button">λ = 0.01</button><button type="button">λ = 1</button></div>
    <div class="b-controls"><label>正则化参数 λ <input type="range" min="-501" max="0" value="-300"><output></output></label></div>
    <svg class="tik-curve" viewBox="0 0 400 228" role="img" aria-label="横轴为对数刻度的奇异值，纵轴为保留比例"></svg>
    <p>曲线表示保留比例。圆点对应两个实测方向，虚线标出一半。</p>
    <div class="tik-norms" aria-live="polite">
      <div>残差 ‖Ax − b‖<b></b></div><div>解的长度 ‖x‖<b></b></div>
    </div><div class="b-readout"></div>`;
  const svg=host.querySelector("svg"), slider=host.querySelector("input"), buttons=host.querySelectorAll("button");
  const x=t=>42+(t+5)*65, y=f=>175-140*f;
  function label(a,b,txt,anchor="middle") {
    MM.svg("text",{x:a,y:b,"text-anchor":anchor,fill:"var(--mut)","font-size":13},svg).textContent=txt;
  }
  label(42,18,"保留比例","start"); label(205,219,"奇异值 σ");
  for (let i=0;i<=5;i++) {
    const a=x(i-5);
    MM.svg("line",{x1:a,x2:a,y1:35,y2:175,stroke:"var(--line)"},svg);
    label(a,194,["10⁻⁵","10⁻⁴","10⁻³","10⁻²","10⁻¹","1"][i]);
  }
  for (const f of [0,.5,1]) {
    MM.svg("line",{x1:42,x2:367,y1:y(f),y2:y(f),stroke:"var(--axis)","stroke-dasharray":f===.5?"4 3":"none"},svg);
    label(31,y(f)+4,String(f),"end");
  }
  const path=MM.svg("path",{fill:"none",stroke:"var(--g)","stroke-width":3},svg);
  const points=[-3,0].map(t=>MM.svg("circle",{cx:x(t),r:5,fill:"var(--c2)"},svg));
  const options=[-501,-300,-200,0];
  function draw(){
    const n=Number(slider.value), l=n===-501?0:10**(n/100), f=s=>s*s/(s*s+l*l);
    const display=l===0?"0":String(+l.toPrecision(4));
    host.querySelector("output").textContent=display;
    slider.setAttribute("aria-valuetext",display);
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(n===options[i])));
    path.setAttribute("d",Array.from({length:201},(_,i)=>{
      const t=i/40-5;
      return (i?"L":"M")+x(t)+" "+y(f(10**t));
    }).join(" "));
    const a=f(1), b=4*f(.001);
    points[0].setAttribute("cy",y(b/4)); points[1].setAttribute("cy",y(a));
    const [res,norm]=host.querySelectorAll(".tik-norms b");
    res.textContent=Number(Math.hypot(a-1,.001*b-.004).toPrecision(5));
    norm.textContent=Math.hypot(a,b).toFixed(5);
    host.querySelector(".b-readout").textContent="解 x = ("+MM.number(a,5)+", "+MM.number(b,5)+")，第二方向保留 "+(25*b).toFixed(4)+"%。";
  }
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{slider.value=options[i];draw();}));
  slider.addEventListener("input",draw); draw();
});
