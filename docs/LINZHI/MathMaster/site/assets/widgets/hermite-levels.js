// E09 无量纲单位 m=ω=ℏ=1。归一化函数递推，不先生成高次多项式。
MM.widget("hermite-levels",host=>{
  host.innerHTML=`
    <div class="presets e09-level" role="group" aria-label="能级预设">
      <button type="button">基态</button><button type="button">第一激发态</button>
      <button type="button">n = 4</button><button type="button">n = 10</button>
    </div>
    <div class="e06-adjust"><label>量子数 n<input type="range" min="0" max="12" value="2"><output></output></label></div>
    <div class="e06-pair e09-pair">
      <figure class="e06-plot">
        <figcaption class="e06-key"><span>势能 x²/2</span><span>选中能级</span></figcaption>
        <svg viewBox="0 0 290 242" class="e09-energy" role="img" aria-label="抛物线与等间距能级。两交点是经典转折点"></svg>
      </figure>
      <figure class="e06-plot">
        <figcaption class="e06-key"><span>波函数</span><span class="e06-dashed">概率密度</span></figcaption>
        <svg viewBox="0 0 366 242" class="e09-prob" role="img" aria-label="绿色为波函数，橙色虚线为概率密度。蓝线标记两个转折点"></svg>
      </figure>
    </div>
    <div class="e06-stats">
      <div>能量 Eₙ<b></b></div><div>内部零点数<b></b></div>
      <div>转折点<b></b></div><div>两侧外部概率<b></b></div>
    </div>
    <div class="e06-hint" role="status"></div>`;
  const energy=host.querySelector(".e09-energy"),prob=host.querySelector(".e09-prob");
  const buttons=host.querySelectorAll(".e09-level button"),preset=[0,1,4,10];
  const n=host.querySelector("input"),out=host.querySelector("output"),stats=host.querySelectorAll(".e06-stats b");
  function hermite(j,x){
    let p=0,q=Math.exp(-x*x/2)/Math.PI**.25;
    for(let k=0;k<j;k++){
      const r=Math.sqrt(2/(k+1))*x*q-Math.sqrt(k/(k+1))*p;
      p=q;q=r;
    }
    return q;
  }
  function outside(j,a){
    const h=(12-a)/800;
    let mass=0;
    for(let i=0;i<=800;i++)mass+=(i===0||i===800?1:i%2?4:2)*hermite(j,a+i*h)**2;
    return 2*h*mass/3;
  }
  const draw=(g,d,stroke,width=1,dash="")=>MM.svg("path",{d,stroke,"stroke-width":width,"stroke-dasharray":dash,fill:"none"},g);
  const text=(g,x,y,t)=>{MM.svg("text",{x,y,"text-anchor":"middle"},g).textContent=t;};
  const X=x=>155+20*x,Y=y=>211-y*14.5,U=x=>198+x*22,V=y=>112-y*110;
  function graph(svg,fx,fy,f,left,right,color,dash=""){
    const points=[];
    for(let j=0;j<=480;j++){
      const t=left+(right-left)*j/480;
      points.push(fx(t).toFixed(2)+" "+fy(f(t)).toFixed(2));
    }
    draw(svg,"M"+points.join("L"),color,2.6,dash);
  }
  function update(){
    const k=+n.value,E=k+.5,a=Math.sqrt(2*k+1);
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(k===preset[i])));
    energy.replaceChildren();prob.replaceChildren();out.textContent=k;
    draw(energy,"M35 10V211H275M155 10V211","var(--axis)");
    draw(prob,"M44 12V212M44 112H352M198 12V212","var(--axis)");
    for(const t of [-6,-3,0,3,6]){
      text(energy,X(t),231,MM.number(t));text(prob,U(t),231,MM.number(t));
    }
    for(const t of [-.8,-.4,0,.4,.8]){
      draw(prob,"M44 "+V(t)+"H352",t?"var(--grid)":"var(--axis)");
      text(prob,22,V(t)+4,MM.number(t));
    }
    for(let i=0;i<=12;i++){
      const y=Y(i+.5);
      if(i%3===0)text(energy,17,y+4,i+.5);
      draw(energy,"M35 "+y+"H275",i===k?"var(--orange)":"var(--grid)",i===k?2.6:1);
    }
    graph(energy,X,Y,x=>x*x/2,-5.25,5.25,"var(--g)");
    for(const z of [-a,a]){
      draw(energy,"M"+X(z)+" "+Y(E)+"V211","var(--c1)",1.6,"4 3");
      MM.svg("circle",{cx:X(z),cy:Y(E),r:3.6,fill:"var(--c1)"},energy);
      draw(prob,"M"+U(z)+" 12V212","var(--c1)",1.6,"4 3");
    }
    graph(prob,U,V,x=>hermite(k,x),-7,7,"var(--g)");
    graph(prob,U,V,x=>hermite(k,x)**2,-7,7,"var(--orange)","5 3");
    stats[0].textContent=E;stats[1].textContent=k;stats[2].textContent="±"+MM.number(a,3);
    stats[3].textContent=MM.number(100*outside(k,a),3)+"%";
    host.querySelector(".e06-hint").textContent=(k%2?
      "奇态在原点取零，左右符号相反。":"偶态关于原点对称。")+
      "概率密度总是左右对称。两条蓝线外的势能高于 Eₙ，仍有少量概率分布在那里。";
  }
  n.addEventListener("input",update);
  buttons.forEach((v,i)=>v.addEventListener("click",()=>{n.value=preset[i];update();}));
  update();
});
