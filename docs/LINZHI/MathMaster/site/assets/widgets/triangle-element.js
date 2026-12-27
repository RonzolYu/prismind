// E14. Drag in the plane z=const. Use all three coordinates in the Gram matrix.
MM.widget("triangle-element", host=>{
  host.classList.add("e14");
  const presets=[
    ["倾斜单元",[[0,0,0],[1,0,0],[0,1,1]]],
    ["刚体旋转",[[0,0,0],[0,-1,0],[1,0,1]]],
    ["底 2 高 1",[[0,0,0],[2,0,0],[0,1,0]]],
    ["狭长单元",[[0,0,0],[2,0,0],[1,.05,0]]],
    ["三点共线",[[0,0,0],[2,0,0],[1,0,0]]]
  ];
  host.innerHTML=`
    <div class="presets" role="group" aria-label="选择三角形">
      ${presets.map(([title])=>`<button type="button">${title}</button>`).join("")}
    </div>
    <div class="e14-pair">
      <figure>
        <svg viewBox="0 0 345 327" role="group" aria-label="三角形的斜投影。方向键调节顶点横纵坐标，翻页键调高度。"></svg>
        <figcaption>拖动顶点改变 x、y，用滑块改变 z。虚线落到 z = 0 的网格上，每小格边长 0.5。</figcaption>
      </figure>
      <div>
        <div class="presets" role="group" aria-label="选择要调高度的顶点">
          <button type="button">点 0</button><button type="button">点 1</button><button type="button">点 2</button>
        </div>
        <label>高度 z <input type="range" min="-1" max="1.5" step="0.05"><output></output></label>
        <dl class="e14-pos"></dl>
        <div class="e14-facts"></div>
      </div>
    </div>
    <div class="e14-matrix"></div>
    <div class="e14-note" aria-live="polite"></div>`;
  const [shapes,select]=host.querySelectorAll(".presets");
  const svg=host.querySelector("svg"), height=host.querySelector("input");
  const coords=host.querySelector("dl"), matrices=host.querySelector(".e14-matrix");
  const note=host.querySelector(".e14-note");
  const sub=(p,q)=>p.map((v,i)=>v-q[i]);
  const dot=(p,q)=>p.reduce((s,v,i)=>s+v*q[i],0);
  function local(T) {
    const a=sub(T[1],T[0]), b=sub(T[2],T[0]);
    const g=dot(a,a), h=dot(a,b), k=dot(b,b);
    const det=g*k-h*h;
    if (det<1e-12) return null;
    const area=Math.sqrt(det)/2, quality=4*Math.sqrt(3)*area/(2*(g+k-h));
    const B=[[-1,-1],[1,0],[0,1]];
    const K=B.map(([x,y])=>{
      const z=[(k*x-h*y)/det,(g*y-h*x)/det];
      return B.map(d=>area*dot(d,z));
    });
    const M=B.map((_,i)=>B.map((_,j)=>area*(i===j?2:1)/12));
    return {K,M,area,quality};
  }
  const project=([x,y,z])=>[123+72*x-24*y,203-54*y-46*z];
  const unproject=([u,v],z)=>{
    const y=(203-v-46*z)/54;
    return [(u-123+24*y)/72,y,z];
  };
  const line=(a,b,color,width=1)=>MM.svg("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:color,"stroke-width":width},svg);
  for (let x=-.5;x<=2.5;x+=.5) line(project([x,-1,0]),project([x,2,0]),x?"var(--line)":"var(--axis)",x?1:1.6);
  for (let y=-1;y<=2;y+=.5) line(project([-.5,y,0]),project([2.5,y,0]),y?"var(--line)":"var(--axis)",y?1:1.6);
  MM.svg("text",{x:313,y:207},svg).textContent="x";
  MM.svg("text",{x:70,y:85},svg).textContent="y";
  const shadow=MM.svg("polygon",{fill:"var(--axis)",opacity:.2},svg);
  const drops=[0,1,2].map(()=>MM.svg("line",{stroke:"var(--mut)","stroke-dasharray":"3 3","stroke-width":1.5},svg));
  const face=MM.svg("polygon",{fill:"var(--fill)","fill-opacity":.25,stroke:"var(--g)","stroke-width":2.2,"stroke-linejoin":"round"},svg);
  let nodes,selected=2;
  const limits=[[-.5,2.5],[-1,2],[-1,1.5]];
  function update(i,values) {
    selected=i;
    nodes[i]=values.map((v,k)=>Math.max(limits[k][0],Math.min(limits[k][1],Math.round(20*v)/20)));
    draw();
  }
  const grips=[0,1,2].map(i=>{
    const g=MM.svg("g",{class:"e14-grip",tabindex:0,role:"button"},svg);
    MM.svg("circle",{r:21,fill:"transparent"},g);
    MM.svg("circle",{r:11,stroke:"var(--surface)","stroke-width":2},g);
    MM.svg("text",{x:0,y:5,"text-anchor":"middle"},g).textContent=i;
    g.addEventListener("pointerdown",e=>{
      if (!e.isPrimary || e.button!==0) return;
      e.preventDefault();
      g.focus({preventScroll:true}); g.setPointerCapture(e.pointerId);
      selected=i; draw();
    });
    g.addEventListener("pointermove",e=>{
      if (!g.hasPointerCapture(e.pointerId)) return;
      const m=svg.getScreenCTM();
      if (m) {
        const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
        update(i,unproject([p.x,p.y],nodes[i][2]));
      }
    });
    g.addEventListener("keydown",e=>{
      const steps={ArrowLeft:[-1,0,0],ArrowRight:[1,0,0],ArrowUp:[0,1,0],ArrowDown:[0,-1,0],PageUp:[0,0,1],PageDown:[0,0,-1]};
      if (e.key===" "||e.key==="Enter") { e.preventDefault(); selected=i; draw(); return; }
      if (!Object.hasOwn(steps,e.key)) return;
      e.preventDefault();
      update(i,nodes[i].map((v,k)=>v+steps[e.key][k]*(e.shiftKey ? .25 : .05)));
    });
    return g;
  });
  const press=(group,i)=>group.querySelectorAll("button").forEach((b,j)=>b.setAttribute("aria-pressed",i===j));
  const fmt=v=>Math.abs(v)>=100||Math.abs(v)>1e-13&&Math.abs(v)<.0001?v.toExponential(2):MM.number(v,5);
  const table=(label,A)=>`<table><caption>${label}</caption><tbody>${A.map(row=>
    `<tr>${row.map(v=>`<td>${fmt(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  function draw() {
    const P=nodes.map(project), foot=nodes.map(([x,y])=>project([x,y,0]));
    shadow.setAttribute("points",foot.join(" "));
    face.setAttribute("points",P.join(" "));
    drops.forEach((line,i)=>{
      for (const [k,v] of Object.entries({x1:foot[i][0],y1:foot[i][1],x2:P[i][0],y2:P[i][1]})) line.setAttribute(k,v);
      grips[i].setAttribute("transform",`translate(${P[i].join(" ")})`);
      grips[i].setAttribute("aria-pressed",i===selected);
      grips[i].setAttribute("aria-label",`点 ${i}，${MM.vector(nodes[i])}。用方向键移动，翻页键调高度`);
    });
    press(select,selected); press(shapes,presets.findIndex(([,shape])=>shape.flat().every((v,i)=>v===nodes[Math.floor(i/3)][i%3])));
    height.value=nodes[selected][2]; height.setAttribute("aria-label",`点 ${selected} 的 z 坐标`);
    host.querySelector("output").textContent=MM.number(nodes[selected][2]);
    coords.innerHTML=nodes.map((p,i)=>`<div${i===selected?' class="e14-current"':""}><dt>点 ${i}</dt><dd>${MM.vector(p)}</dd></div>`).join("");
    const tri=local(nodes);
    const facts=host.querySelector(".e14-facts");
    note.classList.toggle("e14-warn",!tri||tri.quality<.15);
    if (!tri) {
      facts.textContent="面积 0，G 不可逆。";
      matrices.replaceChildren();
      note.textContent="三个点共线或重合，无法定义三角形基函数。移开一个点或换一个示例。"; return;
    }
    const {area,K,M,quality}=tri;
    facts.textContent=`面积 ${fmt(area)}，形状指标 ${MM.number(quality,4)}`;
    matrices.innerHTML=table("局部刚度 K",K)+table("局部质量 M",M);
    const rowError=Math.max(...K.map(row=>Math.abs(row.reduce((s,v)=>s+v,0))));
    const total=M.flat().reduce((s,v)=>s+v,0);
    note.textContent=`K 的各行和绝对值最大为 ${rowError===0?"0":rowError.toExponential(1)}，M 的全部元素之和为 ${fmt(total)}。`+
      (quality<.15 ? "单元非常狭长。横跨短边方向的梯度可能很大，请观察 K 的变化。" :
      "形状指标越接近 1，越接近等边。计算使用三维坐标，与屏幕投影的形状无关。");
  }
  function choose(i) { nodes=presets[i][1].map(p=>p.slice()); selected=2; draw(); }
  shapes.querySelectorAll("button").forEach((b,i)=>b.addEventListener("click",()=>choose(i)));
  select.querySelectorAll("button").forEach((b,i)=>b.addEventListener("click",()=>{selected=i;draw();}));
  height.addEventListener("input",()=>update(selected,[nodes[selected][0],nodes[selected][1],Number(height.value)]));
  choose(0);
});
