// C02：正交视图中的球面。投影平面取 z=0，分别从 N、S 引射线。
MM.widget("stereo-atlas", (host) => {
  const D = Math.PI/180, tilt = 18*D, c = Math.cos(tilt), s = Math.sin(tilt);
  const cases = [[0,Math.asin(.6)/D],[0,0],[0,90],[0,-90]];
  let [lon,lat] = cases[0];
  host.innerHTML = `<div class="presets">
    <button type="button">例题点</button><button type="button">赤道</button>
    <button type="button">北极 N</button><button type="button">南极 S</button></div>
    <div class="cf-atlas">
      <figure><figcaption>球面上的点 p</figcaption><svg class="cf-globe" role="img" aria-label="球面经纬网与可拖动点" viewBox="-120 -120 240 240"></svg>
      <small></small></figure>
      ${["北极投影 u","南极投影 v"].map((label,i)=>`<figure><figcaption><i class="cf-dot-${i+1}"></i>${label}</figcaption>
        <svg class="cf-chart" role="img" aria-label="${label}的平面坐标" viewBox="-120 -120 240 240"></svg><small></small></figure>`).join("")}
    </div>
    <div class="cf-controls"><label>经度<input type="range" min="-180" max="180" step="0.1"><output></output></label>
      <label>纬度<input type="range" min="-90" max="90" step="0.1"><output></output></label></div>
    <div class="cf-note" aria-live="polite"></div>`;
  const globe=host.querySelector(".cf-globe"), charts=host.querySelectorAll(".cf-chart");
  const captions=host.querySelectorAll("small"), inputs=host.querySelectorAll("input"), outputs=host.querySelectorAll("output");
  const buttons=host.querySelectorAll("button"), note=host.querySelector(".cf-note");
  const xyz=(a,b)=>[Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)];
  const view=([x,y,z])=>[100*x,100*(s*y-c*z),c*y+s*z];
  const disk=(svg,x,y,r,fill)=>MM.svg("circle",{cx:x,cy:y,r,fill},svg);
  const line=(svg,path,color,width=1)=>MM.svg("path",{d:path,stroke:color,"stroke-width":width,fill:"none"},svg);
  const globeBg=disk(globe,0,0,100,"var(--mint)");
  globeBg.setAttribute("stroke","var(--axis)");
  function ring(fn, equator = false) {
    let front="", back="", prev;
    for (let i=0;i<=120;i++) {
      const [x,y,d]=view(fn(i/120)), next=`${x.toFixed(2)},${y.toFixed(2)}`;
      if(prev) {
        const seg=`M${prev}L${next}`;
        if(d>=0) front+=seg; else back+=seg;
      }
      prev=next;
    }
    line(globe,back,"var(--axis)").setAttribute("opacity",.24);
    line(globe,front,equator?"var(--g)":"var(--axis)",equator?1.6:.75);
  }
  for(let k=-2;k<=2;k++) ring((t)=>xyz(2*Math.PI*t,k*Math.PI/6),k===0);
  for(let k=0;k<12;k++) ring((t)=>xyz(k*Math.PI/6,(t-.5)*Math.PI));
  [1,-1].forEach((z,i)=>{
    const [x,y]=view([0,0,z]);
    disk(globe,x,y,3.5,["var(--c1)","var(--c2)"][i]);
    MM.svg("text",{x:0,y:z>0?-105:115,"text-anchor":"middle"},globe).textContent=i?"S":"N";
  });
  const radius=line(globe,"","var(--g)",1.5), dot=disk(globe,0,0,6,"var(--g)");
  dot.setAttribute("stroke","var(--surface)"); dot.setAttribute("stroke-width",2);
  function plane(svg,point,i) {
    svg.replaceChildren();
    const extent=point ? Math.max(2,Math.ceil(Math.hypot(...point))) : 2, scale=96/extent;
    const color=["var(--c1)","var(--c2)"][i];
    for (let j=-2;j<=2;j++) {
      const t=j*48;
      line(svg,`M-96,${t} H96 M${t},-96 V96`,j?"var(--grid)":"var(--axis)");
    }
    const unit=disk(svg,0,0,scale,"none");
    unit.setAttribute("stroke","var(--axis)");unit.setAttribute("stroke-dasharray","4 3");
    MM.svg("text",{x:96,y:16,"text-anchor":"end"},svg).textContent=extent;
    if(!point) {
      MM.svg("text",{x:0,y:-18,"text-anchor":"middle"},svg).textContent="图外";
      return;
    }
    const x=point[0]*scale,y=-point[1]*scale;
    line(svg,`M0,0 L${x},${y}`,color,2.5); disk(svg,x,y,5.5,color);
  }
  function draw() {
    const p=xyz(lon*D,lat*D), [x,y,z]=p, [cx,cy,depth]=view(p);
    dot.setAttribute("cx",cx);dot.setAttribute("cy",cy);
    dot.setAttribute("fill",depth>=0?"var(--g)":"var(--surface)");
    dot.setAttribute("stroke",depth>=0?"var(--surface)":"var(--g)");
    radius.setAttribute("d",`M0,0L${cx},${cy}`);
    radius.setAttribute("stroke-dasharray",depth>=0?"none":"4 3");
    captions[0].textContent=MM.vector(p)+(depth>=0?" · 前侧":" · 背侧");
    const points=[1,-1].map((sign)=>{
      if(lat===sign*90) return null;
      if(lat===-sign*90) return [0,0];
      // 在投影极附近改写小分母，避免 1 − |z| 的相消。
      const factor=sign*z>0?(1+sign*z)/(x*x+y*y):1/(1-sign*z);
      return [x*factor,y*factor];
    });
    charts.forEach((svg,i)=>{
      const a=points[i]; plane(svg,a,i);
      captions[i+1].textContent=a?MM.vector(a):"无坐标";
    });
    [lon,lat].forEach((n,i)=>{inputs[i].value=n;outputs[i].textContent=MM.number(n,1)+"°";});
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",lat===cases[i][1] && (lon===cases[i][0] || Math.abs(lat)===90)));
    if(points.every(Boolean)) {
      const [a,b]=points.map(v=>Math.hypot(...v));
      note.textContent=`两张图都有效。v = u / ‖u‖²，‖u‖ ≈ ${MM.number(a,4)}，‖v‖ ≈ ${MM.number(b,4)}，两者乘积为 1。`;
    } else note.textContent = lat>0 ? "北极不在 u 图中，v 图将它标为原点。" : "南极不在 v 图中，u 图将它标为原点。";
  }
  let side=1;
  function move(e) {
    if(!globe.hasPointerCapture(e.pointerId)) return;
    const at=new DOMPoint(e.clientX,e.clientY).matrixTransform(globe.getScreenCTM().inverse());
    const n=Math.max(100, Math.hypot(at.x,at.y)),x=at.x/n,h=-at.y/n;
    const d=side*Math.sqrt(Math.max(0,1-x*x-h*h)), y=c*d-s*h, z=s*d+c*h;
    lon=Math.atan2(y,x)/D;lat=Math.asin(Math.max(-1,Math.min(1,z)))/D;
    if(Math.abs(lat)>89.95) lat=Math.sign(lat)*90;
    draw();
  }
  globe.addEventListener("pointerdown",(e)=>{
    side=view(xyz(lon*D,lat*D))[2]<0?-1:1;
    globe.setPointerCapture(e.pointerId); move(e);
  });
  globe.addEventListener("pointermove",move);
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{[lon,lat]=cases[i];draw();}));
  inputs[0].addEventListener("input",()=>{lon=Number(inputs[0].value);draw();});
  inputs[1].addEventListener("input",()=>{lat=Number(inputs[1].value);draw();});
  draw();
});
