// E08 半圆等角取点。两种规则始终比较 N+1 个节点。
MM.widget("chebyshev-nodes",host=>{
  host.innerHTML=`
    <div class="presets e08-family" role="group" aria-label="节点种类">
      <button type="button">Lobatto 节点</button><button type="button">T 的零点</button>
    </div>
    <div class="e06-adjust"><label>次数 N<input type="range" min="2" max="18" value="8"><output></output></label></div>
    <figure class="e06-plot e08-geometry">
      <figcaption class="e06-key"><span>投影节点</span><span>等距作对照</span><span class="e06-blue">当前投影</span></figcaption>
      <svg viewBox="0 0 450 310" role="img" aria-label="单位上半圆的等角节点向下投影到横轴，底行在负一到一之间等距取点"></svg>
    </figure>
    <div class="e06-stats">
      <div>当前序号 j<b></b></div><div>横坐标 xⱼ<b></b></div>
      <div>最右两点间距<b></b></div><div>中部间距<b></b></div>
    </div>
    <div class="e06-hint"></div>`;
  const svg=host.querySelector("svg"),buttons=host.querySelectorAll(".e08-family button");
  const N=host.querySelector("input"),out=host.querySelector("output"),stats=host.querySelectorAll(".e06-stats b");
  const hint=host.querySelector(".e06-hint"),pi=Math.PI;
  const path=(d,stroke,width=1,dash="")=>MM.svg("path",{d,stroke,"stroke-width":width,fill:"none","stroke-dasharray":dash},svg);
  const circle=(cx,cy,r,fill)=>MM.svg("circle",{cx,cy,r,fill},svg);
  const text=(x,y,v)=>{MM.svg("text",{x,y,"text-anchor":"middle"},svg).textContent=v;};
  const X=x=>225+190*x,Y=y=>222-190*y;
  let zeros=false;
  const theta=j=>pi*(zeros?(j+.5)/(+N.value+1):j/+N.value);
  const gap=j=>Math.cos(theta(j))-Math.cos(theta(j+1));
  const frames=6;
  function render(frame){
    svg.replaceChildren();
    const n=+N.value,j=Math.min(n,Math.floor(frame/frames)),f=(frame%frames)/(frames-1);
    const a=theta(j),x=Math.cos(a),y=Math.sin(a);
    path("M35 222A190 190 0 0 1 415 222","var(--g)",2);
    path("M21 222H430M225 19V234M35 280H415","var(--axis)",1.4);
    for(const z of [-1,0,1])text(X(z),248,MM.number(z));
    text(433,212,"x");
    for(let i=0;i<=n;i++){
      const t=theta(i),u=X(Math.cos(t)),v=Y(Math.sin(t));
      if(i<j){
        path("M"+u+" "+v+"V222","var(--axis)",1,"4 3");
        circle(u,222,3.3,"var(--g)");
      }
      circle(u,v,3.1,i===j?"var(--c1)":"var(--g)");
      circle(X(1-2*i/n),280,3.1,"var(--orange)");
    }
    const tip=Y(y*(1-f));
    path("M225 222L"+X(x)+" "+Y(y),"var(--c1)",1.8);
    path("M"+X(x)+" "+Y(y)+"V"+tip,"var(--c1)",2.5);
    path("M"+X(x)+" "+tip+"V222","var(--c1)",1.5,"4 3");
    if(a>0)path("M258 222A33 33 0 0 0 "+(225+33*x)+" "+(222-33*y),"var(--c1)",1.7);
    circle(X(x),tip,5,"var(--c1)");
    circle(X(x),222,4,f===1?"var(--g)":"var(--surface)").setAttribute("stroke","var(--c1)");
    out.textContent=n;
    stats[0].textContent=j;stats[1].textContent=MM.number(x,5);
    stats[2].textContent=MM.number(gap(0),5);stats[3].textContent=MM.number(gap(Math.floor((n-1)/2)),5);
    const fraction=zeros?(2*j+1)+"π/"+(2*n+2):j+"π/"+n;
    hint.textContent="θⱼ = "+fraction+"。"+(zeros?"取 T"+(n+1)+" 的 "+(n+1)+" 个零点，两端都不取。":
      "包括两个端点。前后两个端点原本就在直径上。")+" 下方等距点的间距为 "+MM.number(2/n,5)+"。";
  }
  function select(){
    buttons.forEach((v,i)=>v.setAttribute("aria-pressed",String(Boolean(i)===zeros)));
  }
  select();
  const player=MM.steps(host,{count:frames*(+N.value+1),render,label:"等角点向直径投影",interval:145});
  N.addEventListener("input",()=>player.reset(frames*(+N.value+1)));
  buttons.forEach((v,i)=>v.addEventListener("click",()=>{zeros=Boolean(i);select();player.reset();}));
});
