// E17. A pair of oriented triangles. Every matrix entry is an incidence sign.
MM.widget("mesh-cochain",host=>{
  host.classList.add("e17");
  const presets=[["初始值",[1,4,2,-1]],["全为常数",[3,3,3,3]],["正负交替",[4,-3,2,-1]]];
  const vertices=[[67,269],[323,269],[323,43],[67,43]];
  const faces=[[0,1,2],[0,2,3]];
  function incidence(reverse) {
    const edges=[[0,1],[1,2],[2,3],[3,0],reverse?[2,0]:[0,2]];
    const D0=edges.map(([a,b])=>vertices.map((_,i)=>+(i===b)-+(i===a)));
    const D1=faces.map(f=>edges.map(([a,b])=>{
      const i=f.indexOf(a), j=f.indexOf(b);
      if (i===-1||j===-1) return 0;
      return (i+1)%3===j ? 1 : -1;
    }));
    const product=D1.map(row=>vertices.map((_,i)=>row.reduce((s,v,j)=>s+v*D0[j][i],0)));
    return {edges,D0,D1,product};
  }
  const apply=(M,x)=>M.map(row=>row.reduce((s,v,j)=>s+v*x[j],0));
  const signed=x=>x<0?`(−${-x})`:String(x);
  const fmt=x=>MM.number(x,0);
  host.innerHTML=`
    <div class="presets" role="group" aria-label="顶点赋值预设">
      ${presets.map(([label])=>`<button type="button">${label}</button>`).join("")}
    </div>
    <div class="e17-pair">
      <figure>
        <svg viewBox="0 0 390 312" role="group" aria-label="两个逆时针定向的三角形，选点调值，选边或面查看计算"></svg>
        <figcaption>圆内为点值，箭头旁为终点减起点。选点后可以调值，选边或面可查看算式。</figcaption>
      </figure>
      <div>
        <div class="e17-values">
          ${vertices.map((_,i)=>`<label>点 ${i}<input type="range" min="-5" max="5" step="1"><output></output></label>`).join("")}
        </div>
        <label class="e17-reverse"><input type="checkbox">反转公共边方向</label>
        <div class="e17-detail" aria-live="polite"></div>
      </div>
    </div>
    <div class="e17-proof"></div>
    <details><summary>展开关联矩阵</summary><div class="e17-matrices"></div></details>`;
  const root=host.querySelector("svg"), inputs=[...host.querySelectorAll('input[type="range"]')];
  const toggle=host.querySelector('input[type="checkbox"]');
  const detail=host.querySelector(".e17-detail");
  let selection={kind:"face",i:0};
  const clickable=(kind,i,fn)=>{
    const g=MM.svg("g",{class:`e17-${kind}`,tabindex:0,role:"button"},root);
    g.addEventListener("click",fn);
    g.addEventListener("keydown",e=>{
      if (e.key==="Enter"||e.key===" ") {e.preventDefault(); fn();}
    });
    return g;
  };
  const label=(g,x,y,title)=>{const t=MM.svg("text",{x,y,"text-anchor":"middle"},g);t.textContent=title;return t;};
  const areas=faces.map((f,i)=>{
    const g=clickable("face",i,()=>{selection={kind:"face",i}; draw();});
    MM.svg("polygon",{points:f.map(j=>vertices[j]).join(" ")},g);
    const [x,y]=i?[148,117]:[243,199];
    label(g,x,y-5,i?"面 B":"面 A");
    const t=label(g,x,y+18,"");
    return {g,t};
  });
  const lines=Array.from({length:5},(_,i)=>{
    const g=clickable("edge",i,()=>{selection={kind:"edge",i}; draw();});
    const shaft=MM.svg("path",{fill:"none","stroke-width":3},g);
    const hit=MM.svg("path",{fill:"none",stroke:"transparent","stroke-width":32},g);
    const arrow=MM.svg("polygon",{},g);
    const [x,y]=[[195,269],[323,156],[195,43],[67,156],[195,156]][i];
    MM.svg("rect",{x:x-19,y:y-14,width:38,height:28,rx:8},g);
    const t=label(g,x,y+6,"");
    return {g,shaft,hit,arrow,t};
  });
  const dots=vertices.map(([x,y],i)=>{
    const g=clickable("vertex",i,()=>inputs[i].focus());
    MM.svg("circle",{cx:x,cy:y,r:19},g);
    const t=label(g,x,y+6,"");
    label(g,x+(x>200?37:-37),y+6,"v"+i);
    return {g,t};
  });
  const matrix=(label,A)=>`<table><caption>${label}</caption><tbody>${A.map(row=>
    `<tr>${row.map(x=>`<td>${fmt(x)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  function draw() {
    const {edges,D0,D1,product}=incidence(toggle.checked);
    const v=inputs.map(x=>Number(x.value)), w=apply(D0,v), q=apply(D1,w);
    const {kind,i}=selection;
    host.querySelectorAll(".presets button").forEach((b,k)=>b.setAttribute("aria-pressed",presets[k][1].every((x,j)=>x===v[j])));
    host.querySelectorAll("output").forEach((o,j)=>o.textContent=fmt(v[j]));
    dots.forEach(({t,g},j)=>{t.textContent=fmt(v[j]);g.setAttribute("aria-label",`调整点 ${j}，当前值 ${v[j]}`);});
    areas.forEach(({t,g},j)=>{
      t.textContent="和 = "+fmt(q[j]);
      g.setAttribute("aria-pressed",kind==="face"&&i===j);
      g.setAttribute("aria-label",`面 ${j?"B":"A"} 的边界和为 ${q[j]}，查看算式`);
    });
    lines.forEach(({g,t,shaft,hit,arrow},j)=>{
      const [a,b]=edges[j], [x,y]=vertices[a], [X,Y]=vertices[b], len=Math.hypot(X-x,Y-y);
      const u=(X-x)/len,v=(Y-y)/len;
      const p=[X-26*u,Y-26*v], r=[X-42*u,Y-42*v];
      const d=`M${x+22*u} ${y+22*v}L${r[0]} ${r[1]}`;
      shaft.setAttribute("d",d); hit.setAttribute("d",d);
      arrow.setAttribute("points",[p,[r[0]-7*v,r[1]+7*u],[r[0]+7*v,r[1]-7*u]].join(" "));
      const active=kind==="edge"?i===j:D1[i][j]!==0;
      g.classList.toggle("e17-used",active);
      g.classList.toggle("e17-minus",kind==="face"&&D1[i][j]<0);
      g.setAttribute("aria-pressed",kind==="edge"&&i===j);
      g.setAttribute("aria-label",`点 ${a} 指向点 ${b}，边值 ${w[j]}，查看算式`);
      t.textContent=fmt(w[j]);
    });
    if (kind==="edge") {
      const [a,b]=edges[i];
      const roles=D1.map((r,j)=>`面 ${j?"B":"A"}${r[i]===1?" 加":r[i]===-1?" 减":" 不用"}`).join("，");
      detail.innerHTML=`<b>边 ${a} → ${b}</b><div>${fmt(v[b])} − ${signed(v[a])} = ${fmt(w[i])}</div>${roles}这条边的值。`;
    } else {
      const f=faces[i];
      const parts=f.map((a,j)=>{
        const b=f[(j+1)%3],k=edges.findIndex(e=>e.includes(a)&&e.includes(b));
        return D1[i][k]*w[k];
      });
      const op=D1[i][4]===1?"同向，取加号":"反向，取减号";
      detail.innerHTML=`<b>面 ${i?"B":"A"} · ${f.concat(f[0]).join(" → ")}</b><div>${parts.map(signed).join(" + ")} = ${fmt(q[i])}</div>公共边与绕面方向${op}。橙色标出需要反号的边。`;
    }
    host.querySelector(".e17-proof").textContent=`D₁D₀ c = (${q.map(fmt).join("，")})ᵀ。两面沿公共边方向相反，加总时该边的贡献抵消。`;
    host.querySelector(".e17-matrices").innerHTML=matrix("D₀",D0)+matrix("D₁",D1)+matrix("D₁D₀",product)+
      `<div>边依次取 ${edges.map(([a,b])=>a+"→"+b).join("、")}，面依次取 A、B。</div>`;
  }
  function choose(i){
    inputs.forEach((el,k)=>el.value=presets[i][1][k]); toggle.checked=false;
    selection={kind:"face",i:0}; draw();
  }
  host.querySelectorAll(".presets button").forEach((b,i)=>b.addEventListener("click",()=>choose(i)));
  inputs.forEach(el=>el.addEventListener("input",draw));
  toggle.addEventListener("change",draw);
  choose(0);
});
