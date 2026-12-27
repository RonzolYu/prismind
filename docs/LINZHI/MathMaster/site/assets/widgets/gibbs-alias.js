// E07 普通部分和使用连续积分的精确系数，采样实验另用 M 个等距点。
MM.widget("gibbs-alias",host=>{
  host.innerHTML=`
    <div class="presets e07-case" role="group" aria-label="选择实验">
      <button type="button">跳跃与过冲</button><button type="button">采样与混叠</button>
    </div>
    <section class="e07-jump">
      <div class="e06-adjust">
        <label>奇次项数 q<input type="range" min="1" max="48" value="6"><output></output></label>
      </div>
      <div class="e07-checks">
        <label><input type="checkbox">放大跳点附近</label>
        <label><input type="checkbox" checked>叠加 Fejér 平均</label>
      </div>
    </section>
    <section class="e07-sample" hidden>
      <div class="e06-adjust">
        <label>真实频率 k<input type="range" min="1" max="18" value="9"><output></output></label>
        <label>采样点 M<input type="range" min="4" max="40" value="8"><output></output></label>
      </div>
      <div class="presets e07-test" role="group" aria-label="采样示例">
        <button type="button">9 变成 1</button><button type="button">刚好半频</button><button type="button">分辨 9</button>
      </div>
      <label class="e07-im"><input type="checkbox">看虚部 sin(kx)</label>
    </section>
    <figure class="e06-plot">
      <figcaption class="e06-key">
        <span></span><span class="e06-dashed"></span><span class="e06-blue"></span>
      </figcaption>
      <svg viewBox="0 0 526 246" role="img"></svg>
    </figure>
    <div class="e06-stats e07-stats">
      <div><span></span><b></b></div><div><span></span><b></b></div><div><span></span><b></b></div>
    </div>
    <div class="e06-hint" role="status"></div>`;
  const pi=Math.PI,svg=host.querySelector("svg");
  const modes=host.querySelectorAll(".e07-case button"),presets=host.querySelectorAll(".e07-test button");
  const [q,zoom,fejer,k,M,imag]=host.querySelectorAll("input"),out=host.querySelectorAll("output");
  const key=host.querySelectorAll(".e06-key span"),titles=host.querySelectorAll(".e07-stats span");
  const values=host.querySelectorAll(".e07-stats b"),hint=host.querySelector(".e06-hint");
  const cases=[[9,8],[4,8],[9,19]];
  const X=t=>38+462*t,Y=f=>112-74*f;
  const path=(d,stroke,width=1,dash="")=>MM.svg("path",{d,stroke,"stroke-width":width,"stroke-dasharray":dash,fill:"none","stroke-linejoin":"round"},svg);
  const label=(x,y,str)=>{MM.svg("text",{x,y,"text-anchor":"middle"},svg).textContent=str;};
  const mark=(t,y)=>MM.svg("circle",{cx:X(t),cy:Y(y),r:4.3,fill:"var(--c1)",stroke:"var(--surface)","stroke-width":1.2},svg);
  function graph(f,color,dash=""){
    const pts=[];
    for(let i=0;i<=1440;i++)pts.push(X(i/1440).toFixed(2)+" "+Y(f(i/1440)).toFixed(2));
    path("M"+pts.join("L"),color,2.45,dash);
  }
  function axes(ticks,origin){
    ticks.forEach((v,i)=>{
      const t=i/4;
      path("M"+X(t)+" 10V215",i===origin?"var(--axis)":"var(--grid)");
      label(X(t),237,v);
    });
    for(const y of [-1,0,1]){
      path("M38 "+Y(y)+"H500",y?"var(--grid)":"var(--axis)");
      label(17,Y(y)+5,MM.number(y));
    }
  }
  function stats(labels,numbers,legend,msg){
    titles.forEach((v,i)=>v.textContent=labels[i]);
    values.forEach((v,i)=>v.textContent=numbers[i]);
    key.forEach((v,i)=>{v.textContent=legend[i];v.hidden=!legend[i];});
    hint.textContent=msg;
    svg.setAttribute("aria-label",msg);
  }
  function gibbs(){
    const n=+q.value,x0=pi/(2*n),wide=zoom.checked&&n>1?2*x0:pi/2;
    const jump=(x,avg)=>{
      let sum=0;
      for(let j=1;j<2*n;j+=2)sum+=Math.sin(j*x)/j*(avg?1-j/(2*n):1);
      return sum*4/pi;
    };
    const peak=jump(x0,false),pct=50*(peak-1);
    const left=zoom.checked&&n>1?"π/"+n:"π/2",mid=zoom.checked&&n>1?"π/"+(2*n):"π/4";
    axes(["−"+left,"−"+mid,"0",mid,left],2);
    path("M38 "+Y(-1)+"H269M269 "+Y(1)+"H500","var(--orange)",2,"5 4");
    graph(t=>jump((2*t-1)*wide,false),"var(--g)");
    if(fejer.checked)graph(t=>jump((2*t-1)*wide,true),"var(--c1)","3 3");
    const t=.5+.5*x0/wide;
    path("M"+X(t)+" "+Y(peak)+"V"+Y(1),"var(--c1)",2);
    mark(t,peak);
    stats(["首峰位置","普通和首峰","过冲 ÷ 跳幅"],
      ["π/"+(2*n),MM.number(peak,5),MM.number(pct,3)+"%"],
      ["普通和","目标方波",fejer.checked?"Fejér 平均":""],
      "最高频率为 "+(2*n-1)+"，蓝点是跳点右侧的首个峰。跳幅为 2，峰高超出 1 的部分是 "+MM.number(peak-1,5)+"。"+
      (fejer.checked?"平均后峰值被压低，过渡带更宽。":"可勾选平均曲线，比较过渡带。"));
  }
  function alias(){
    const freq=+k.value,num=+M.value,half=Math.floor(num/2),rep=(freq+half)%num-half;
    const f=imag.checked?Math.sin:Math.cos;
    axes(["0","π/2","π","3π/2","2π"],0);
    graph(t=>f(freq*2*pi*t),"var(--g)");
    graph(t=>f(rep*2*pi*t),"var(--orange)","6 5");
    for(let j=0;j<num;j++)mark(j/num,f(freq*2*pi*j/num));
    const msg=2*Math.abs(rep)===num?"恰在 Nyquist 频率。正负频率给出相同样本，正弦样本全部为零。":
      rep===freq?"在限定频带 |k| ≤ "+freq+" 内可分辨。相差 M 的更高频率仍会给出相同样本。":
      rep===0?"所有网格上的相位都是整圈。余弦样本恒为 1，正弦样本全为零。":
      "每一步，两条波的相位增量相差 "+((freq-rep)/num)+" 个整圈。采样点无法分辨它们。";
    stats(["真实频率 k","代表频率 r","相差的整圈数"],
      [freq,MM.number(rep),(freq-rep)/num],["真实波形","代表波形","M 个样本"],msg);
    presets.forEach((v,i)=>v.setAttribute("aria-pressed",String(freq===cases[i][0]&&num===cases[i][1])));
  }
  let mode=0;
  function draw(){
    svg.replaceChildren();
    modes.forEach((v,i)=>v.setAttribute("aria-pressed",String(i===mode)));
    host.querySelector(".e07-jump").hidden=!!mode;host.querySelector(".e07-sample").hidden=!mode;
    out[0].textContent=q.value;out[1].textContent=k.value;out[2].textContent=M.value;
    if(mode)alias();else gibbs();
  }
  modes.forEach((v,i)=>v.addEventListener("click",()=>{mode=i;draw();}));
  presets.forEach((v,i)=>v.addEventListener("click",()=>{[k.value,M.value]=cases[i];draw();}));
  for(const v of [q,zoom,fejer,k,M,imag])v.addEventListener("input",draw);
  draw();
});
