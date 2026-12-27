// B11：两个矩阵共用初始向量和迭代次数，负主特征值使箭头反向。
MM.widget("power-turn", (host) => {
  host.innerHTML = `<div class="presets"><button type="button" aria-pressed="true">λ₁ = 4</button><button type="button" aria-pressed="false">λ₁ = −4</button></div>
    <div class="power-pair"></div><div class="b-readout" aria-live="polite"></div>`;
  let first=4;
  const panels=[1,3.6].map(second=>{
    const box=document.createElement("div");
    host.querySelector(".power-pair").append(box);
    box.innerHTML=`<b></b><svg viewBox="-128 -115 256 230" role="img" aria-label="蓝色箭头是当前单位向量，圆点标出历次迭代终点">
      <circle r="96" fill="none" stroke="var(--line)" stroke-width="2"/>
      <path d="M0 -104V104" stroke="var(--axis)" />
      <path d="M-107 0H107" stroke="var(--g)" stroke-dasharray="5 3" stroke-width="2"/>
      <text fill="var(--mut)" x="111" y="5">e₁</text></svg><span></span>`;
    const root=box.querySelector("svg"), history=MM.svg("g",{},root), arrow=MM.arrow(root,"var(--c1)",3);
    return i=>{
      box.querySelector("b").textContent="diag("+first+", "+second+")";
      history.textContent="";
      let a=Math.SQRT1_2, b=a;
      for(let k=0;k<i;k++){
        MM.svg("circle",{cx:96*a,cy:-96*b,r:3.4,fill:"var(--c2)"},history);
        const norm=Math.hypot(first*a,second*b);
        a=first*a/norm; b=second*b/norm;
      }
      arrow([96*a/MM.UNIT,96*b/MM.UNIT]);
      const rho=first*a*a+second*b*b, angle=Math.atan2(b,Math.abs(a))*180/Math.PI;
      box.querySelector("span").textContent="夹角 "+angle.toFixed(3)+"° · ρ = "+MM.number(rho,5);
    };
  });
  const player=MM.steps(host,{count:13,label:"幂法方向",render:i=>{
    panels.forEach(f=>f(i));
    host.querySelector(".b-readout").textContent="k = "+i+"。两图的主特征方向都是横轴。夹角正切分别为 (1/4)ᵏ 和 (0.9)ᵏ。"+(first<0?"每步横坐标都会变号。":"橙点记录先前的方向。");
  }});
  const buttons=host.querySelectorAll(".presets button");
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{
    first=i?-4:4;
    buttons.forEach((e,j)=>e.setAttribute("aria-pressed",String(i===j)));
    player.reset();
  }));
});
