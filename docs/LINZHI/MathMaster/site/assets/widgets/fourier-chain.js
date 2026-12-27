// E06 每个向量是 (bₙ + i aₙ) exp(i n x)，总纵坐标是三角部分和。
MM.widget("fourier-chain", host => {
  host.innerHTML=`
    <div class="presets e06-waves" role="group" aria-label="选择目标波形">
      <button type="button">方波</button><button type="button">三角波</button><button type="button">三项组合</button>
    </div>
    <div class="e06-adjust">
      <label>非零频率数 q<input type="range" min="1" max="9" value="4"><output></output></label>
    </div>
    <div class="e06-pair">
      <figure class="e06-plot">
        <figcaption>首尾相接的旋转向量</figcaption>
        <svg viewBox="-135 -128 270 256" role="img" aria-label="水平为实部，竖直为虚部。虚线把末端投到纵轴，橙色为末项">
          <g class="e06-axis"></g>
          <g class="e06-chain"></g>
        </svg>
      </figure>
      <figure class="e06-plot">
        <figcaption class="e06-key"><span>纵坐标之和</span><span class="e06-dashed">目标</span></figcaption>
        <svg viewBox="0 0 364 256" role="img" aria-label="从零至二π的一整周期，绿线为部分和，虚线为目标">
          <g class="e06-grid"></g>
          <path class="e06-goal" stroke="var(--orange)" stroke-width="2" fill="none" stroke-dasharray="5 4"/>
          <path class="e06-trace" fill="none" stroke="var(--g)" stroke-opacity=".28" stroke-width="2"/>
          <path class="e06-curve" fill="none" stroke="var(--g)" stroke-width="3"/>
          <path class="e06-guide" fill="none" stroke="var(--c1)" stroke-dasharray="3 3"/>
          <circle class="e06-point" r="4.8" fill="var(--c1)"/>
        </svg>
      </figure>
    </div>
    <div class="e06-stats">
      <div>角度 x<b></b></div><div>末项频率<b></b></div>
      <div>部分和<b></b></div><div>L² 误差<b></b></div>
    </div>
    <div class="e06-hint"></div>`;
  const modes=host.querySelectorAll(".e06-waves button"),slider=host.querySelector("input");
  const output=host.querySelector("output"),vals=host.querySelectorAll(".e06-stats b");
  const axis=host.querySelector(".e06-axis"),chain=host.querySelector(".e06-chain");
  const guide=host.querySelector(".e06-guide"),dot=host.querySelector(".e06-point");
  const grid=host.querySelector(".e06-grid"),curve=host.querySelector(".e06-curve");
  const pi=Math.PI,frames=192;
  const line=(g,d,axis=false)=>MM.svg("path",{d,stroke:axis?"var(--axis)":"var(--grid)",fill:"none"},g);
  const label=(g,x,y,s)=>{MM.svg("text",{x,y,"text-anchor":"middle"},g).textContent=s;};
  const sx=t=>36+309*t,sy=y=>123-68*y;
  for(let i=0;i<=4;i++){
    const x=sx(i/4);
    line(grid,"M"+x+" 23V223",!i);label(grid,x,240,["0","π/2","π","3π/2","2π"][i]);
  }
  for(const y of [-1,0,1]){
    line(grid,"M36 "+sy(y)+"H345",!y);label(grid,19,sy(y)+4,MM.number(y));
  }
  let mode=0,frame=0,terms=[],scale=1,trace=[];
  function setup(){
    modes.forEach((v,i)=>v.setAttribute("aria-pressed",String(mode===i)));
    output.textContent=slider.value;
    terms=Array.from({length:+slider.value},(_,j)=>{
      if(mode===2)return [[1,0,.8],[2,.4,0],[3,0,-.25]][j];
      const n=2*j+1;
      return [n,0,mode?8*(-1)**j/(pi*n)**2:4/(pi*n)];
    });
    const energy=[2*pi,2*pi/3,pi*(.8**2+.4**2+.25**2)][mode];
    const tail=energy-pi*terms.reduce((s,[,a,b])=>s+a*a+b*b,0);
    vals[1].textContent=terms[terms.length-1][0];
    vals[3].textContent=MM.number(Math.sqrt(Math.max(0,tail)),4);
    scale=108/Math.max(1.36,terms.reduce((s,[,a,b])=>s+Math.hypot(a,b),0));
    axis.replaceChildren();chain.replaceChildren();
    line(axis,"M-120 0H120M0 -118V117",true);
    label(axis,111,16,"实");label(axis,14,-109,"虚");
    for(const j of [-1,1]){
      line(axis,"M-5 "+(-j*scale)+"h10",true);
      label(axis,-16,-j*scale+4,MM.number(j));
    }
    for(const [i,[n,a,b]] of terms.entries()){
      const group=MM.svg("g",{},chain),stroke=i===terms.length-1?"var(--orange)":"var(--g)";
      MM.svg("circle",{r:scale*Math.hypot(a,b),stroke:"var(--axis)","stroke-opacity":.68,fill:"none"},group);
      MM.svg("path",{stroke,fill:stroke,"stroke-width":1.6,"stroke-linejoin":"round"},group);
    }
    MM.svg("path",{fill:"none",stroke:"var(--c1)","stroke-dasharray":"4 3"},chain);
    MM.svg("circle",{r:4,fill:"var(--c1)"},chain);
    MM.svg("circle",{r:3,fill:"var(--c1)"},chain);
    const target=[];
    trace=[];
    for(let i=0;i<=frames*3;i++){
      const t=i/(frames*3),x=2*pi*t;
      const y=terms.reduce((s,[n,a,b])=>s+a*Math.cos(n*x)+b*Math.sin(n*x),0);
      trace.push(sx(t).toFixed(2)+" "+sy(y).toFixed(2));
      const f=mode===1?2/pi*Math.asin(Math.sin(x)):.8*Math.sin(x)+.4*Math.cos(2*x)-.25*Math.sin(3*x);
      target.push(sx(t).toFixed(2)+" "+sy(f).toFixed(2));
    }
    const square="M36 "+sy(1)+"H"+sx(.5)+"M"+sx(.5)+" "+sy(-1)+"H345";
    host.querySelector(".e06-goal").setAttribute("d",mode?"M"+target.join("L"):square);
    host.querySelector(".e06-trace").setAttribute("d","M"+trace.join("L"));
    host.querySelector(".e06-hint").textContent=[
      "每次加一个奇次正弦。试着把 q 从 1 增到 9，比较平坦处和跳点附近的变化。",
      "还是奇数频率，向量长度改按频率平方的倒数缩短，方向还会交替反转。",
      "目标为 0.8 sin x + 0.4 cos 2x − 0.25 sin 3x。第 2 根向量在 x = 0 时朝上。"
    ][mode];
  }
  function render(i){
    frame=i;
    const t=i/frames,x=t*2*pi;
    let X=0,Y=0;
    terms.forEach(([n,a,b],j)=>{
      const C=Math.cos(n*x),S=Math.sin(n*x),dx=scale*(b*C-a*S),dy=-scale*(a*C+b*S);
      const g=chain.children[j];
      g.setAttribute("transform","translate("+X+" "+Y+")");
      const r=Math.hypot(dx,dy),h=Math.min(6,r*.42),ux=dx/r,uy=dy/r;
      const bx=dx-h*ux,by=dy-h*uy;
      g.children[1].setAttribute("d","M0 0L"+dx+" "+dy+"L"+(bx+.45*h*uy)+" "+(by-.45*h*ux)+"L"+(bx-.45*h*uy)+" "+(by+.45*h*ux)+"L"+dx+" "+dy);
      X+=dx;Y+=dy;
    });
    const tail=terms.length;
    chain.children[tail].setAttribute("d","M"+X+" "+Y+"H0");
    chain.children[tail+1].setAttribute("cx",X);chain.children[tail+1].setAttribute("cy",Y);
    chain.children[tail+2].setAttribute("cy",Y);
    curve.setAttribute("d","M"+trace.slice(0,3*i+1).join("L"));
    dot.setAttribute("cx",sx(t));dot.setAttribute("cy",sy(-Y/scale));
    guide.setAttribute("d","M"+sx(t)+" 23V223");
    vals[0].textContent=MM.number(2*t,3)+"π";vals[2].textContent=MM.number(-Y/scale,4);
  }
  setup();
  const player=MM.steps(host,{count:frames+1,render,label:"向量转过一个周期",interval:46});
  slider.addEventListener("input",()=>{setup();render(frame);});
  modes.forEach((v,i)=>v.addEventListener("click",()=>{
    mode=i;slider.max=i===2?3:9;slider.value=i===2?3:4;setup();player.reset();
  }));
});
