// E13. Unit sphere meridian x₂=0, p=(cos θ,0,sin θ).
MM.widget("surface-gradient",host=>{
  host.classList.add("e13");
  const presets=[["北纬 30°",30,1],["赤道",0,1],["北极",90,0],["法向分量为零",30,-.5]];
  host.innerHTML=`
    <div class="presets" role="group" aria-label="位置与延拓示例">
      ${presets.map(([name])=>`<button type="button">${name}</button>`).join("")}
    </div>
    <div class="e13-pair">
      <figure>
        <svg viewBox="0 0 380 342" role="img" aria-label="球面的子午截面，环境梯度分解为切向和法向"></svg>
        <figcaption>截面 x₂ = 0。灰色虚线为切线，三个向量使用同一长度比例。</figcaption>
      </figure>
      <div>
        <label>纬度 θ <input type="range" min="-90" max="90" step="1" value="30"><output></output></label>
        <label>延拓 c <input type="range" min="-2" max="2" step="0.05" value="1"><output></output></label>
        <dl class="e13-data">
          <div><dt>球面点 p</dt><dd></dd></div>
          <div><dt><i></i>环境梯度</dt><dd></dd></div>
          <div><dt><i></i>球面梯度</dt><dd></dd></div>
          <div><dt><i></i>法向分量</dt><dd></dd></div>
        </dl>
      </div>
    </div>
    <div class="e13-note" aria-live="polite"></div>`;
  const svg=host.querySelector("svg");
  const [angle,coefficient]=host.querySelectorAll("input");
  const X=153,Y=196,R=85, scale=33;
  const line=(x,y,dx,dy,color,width=1,dash="none")=>MM.svg("line",
    {x1:x,y1:y,x2:x+dx,y2:y+dy,stroke:color,"stroke-width":width,"stroke-linecap":"round","stroke-dasharray":dash},svg);
  const text=(x,y,value)=>MM.svg("text",{x,y,"text-anchor":"middle"},svg).textContent=value;
  function arrow(a,b,color,width,dash) {
    const dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy);
    if (len<.05) return;
    const ux=dx/len,uy=dy/len,l=Math.min(len,6+width),r=l*.45;
    const t=[b[0]-l*ux,b[1]-l*uy];
    line(a[0],a[1],t[0]+ux-a[0],t[1]+uy-a[1],color,width,dash);
    MM.svg("polygon",{points:[b,[t[0]-r*uy,t[1]+r*ux],[t[0]+r*uy,t[1]-r*ux]].join(" "),fill:color},svg);
  }
  function projection(degrees,c) {
    const t=degrees*Math.PI/180, x=Math.cos(t), z=Math.sin(t);
    const p=[x,0,z], full=[c*x,0,1+c*z], part=[-z*x,0,x*x], normal=[(z+c)*x,0,(z+c)*z];
    return {p,full,part,normal};
  }
  function draw() {
    const theta=Number(angle.value), c=Number(coefficient.value);
    const {p,full,part,normal}=projection(theta,c);
    const [x,,z]=p, point=[X+R*x,Y-R*z];
    const tip=v=>[point[0]+scale*v[0],point[1]-scale*v[2]];
    svg.replaceChildren();
    MM.svg("circle",{cx:X,cy:Y,r:R,fill:"var(--mint)",stroke:"var(--g)","stroke-width":1.7},svg);
    line(X,70,0,247,"var(--axis)");
    line(32,Y,245,0,"var(--axis)");
    text(X-14,79,"x₃"); text(273,Y+17,"x₁"); text(X-10,Y+17,"O");
    line(X,Y,R*x,-R*z,"var(--axis)",2);
    line(point[0]+76*z,point[1]+76*x,-152*z,-152*x,"var(--mut)",1.5,"5 5");
    const same=Math.hypot(...normal)<1e-10, pole=Math.hypot(...part)<1e-10;
    arrow(point,tip(full),"var(--c1)",same||pole?7:3.5);
    arrow(tip(part),tip(full),"var(--c2)",3.3,"4 3");
    arrow(point,tip(part),"var(--g)",3.5);
    MM.svg("circle",{cx:point[0],cy:point[1],r:4,stroke:"var(--surface)","stroke-width":1.6,fill:"var(--ink)"},svg);
    host.querySelectorAll("output").forEach((o,i)=>o.textContent=i?MM.number(c,2):MM.number(theta)+"°");
    host.querySelectorAll("dd").forEach((dd,i)=>dd.textContent=MM.vector([p,full,part,normal][i]));
    host.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",presets[i][1]===theta&&presets[i][2]===c));
    const message = pole ? "在极点，球面梯度为零。剩下的环境梯度完全沿法向，也可能同时为零。" :
      same ? "法向分量恰好消失，环境梯度与球面梯度重合。" :
      "保持纬度不变，调节 c。只有法向分量跟着变，绿色投影始终不动。";
    host.querySelector(".e13-note").textContent=`切向长度 ${MM.number(Math.hypot(...part),4)}，沿外法向的有符号分量 ${MM.number(z+c,4)}。${message}`;
  }
  host.querySelectorAll("button").forEach((b,i)=>b.addEventListener("click",()=>{
    angle.value=presets[i][1]; coefficient.value=presets[i][2]; draw();
  }));
  angle.addEventListener("input",draw); coefficient.addEventListener("input",draw); draw();
});
