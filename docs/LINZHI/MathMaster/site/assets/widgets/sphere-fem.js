// E16. Unit sphere, u=x₃. Offline P1 FEM including the solve and the lifted errors.
// Seven-point quadrature and radial lift agree with manifold/code/sphere_poisson.py.
MM.widget("sphere-fem", host => {
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul = (a,s) => [a[0]*s,a[1]*s,a[2]*s];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm = a => Math.sqrt(dot(a,a));
  const at = (v,b) => add(add(mul(v[0],b[0]),mul(v[1],b[1])),mul(v[2],b[2]));
  function octahedron() {
    return { nodes:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],
      faces:[[4,0,2],[4,2,1],[4,1,3],[4,3,0],[5,2,0],[5,1,2],[5,3,1],[5,0,3]] };
  }
  function refine(mesh) {
    const nodes=mesh.nodes.slice(), faces=[], mid=new Map();
    function edge(i,j) {
      const key=Math.min(i,j)*mesh.nodes.length+Math.max(i,j);
      if (!mid.has(key)) {
        const sum=add(nodes[i],nodes[j]);
        mid.set(key,nodes.length);
        nodes.push(mul(sum,1/norm(sum)));
      }
      return mid.get(key);
    }
    for (const [a,b,c] of mesh.faces) {
      const i=edge(a,b), j=edge(b,c), k=edge(c,a);
      faces.push([a,i,k],[i,b,j],[k,j,c],[i,j,k]);
    }
    return {nodes,faces};
  }
  const rule = [[[1/3,1/3,1/3],.225]];
  for (const [p,q,w] of [[.059715871789770,.470142064105115,.132394152788506],
                        [.797426985353087,.101286507323456,.125939180544827]]) {
    for (const b of [[p,q,q],[q,p,q],[q,q,p]]) rule.push([b,w]);
  }
  const inner = (a,b) => {
    let s=0;
    for (let i=0;i<a.length;i++) s+=a[i]*b[i];
    return s;
  };
  // Add mmᵀ/area to K implicitly. For compatible F this selects the mass-mean-zero solution.
  function cg(rows,m,area,F) {
    const n=m.length, start=[0], cols=[], vals=[];
    let kernel=0;
    for (const row of rows) {
      let sum=0;
      for (const [col,val] of row) { cols.push(col); vals.push(val); sum+=val; }
      kernel=Math.max(kernel,Math.abs(sum));
      start.push(cols.length);
    }
    const product = (x,out,shift) => {
      const avg=shift ? inner(m,x)/area : 0;
      for (let i=0;i<n;i++) {
        let s=avg*m[i];
        for (let j=start[i];j<start[i+1];j++) s+=vals[j]*x[cols[j]];
        out[i]=s;
      }
    };
    const U=new Float64Array(n), r=F.slice(), d=F.slice(), q=new Float64Array(n);
    const rhs2=inner(F,F);
    let rr=rhs2, steps=0;
    while (rr>1e-24*rhs2 && steps<800) {
      product(d,q,true);
      const alpha=rr/inner(d,q);
      for (let i=0;i<n;i++) { U[i]+=alpha*d[i]; r[i]-=alpha*q[i]; }
      const next=inner(r,r), beta=next/rr;
      for (let i=0;i<n;i++) d[i]=r[i]+beta*d[i];
      rr=next; steps++;
    }
    const offset=inner(U,m)/area;
    for (let i=0;i<n;i++) U[i]-=offset;
    product(U,q,false);
    for (let i=0;i<n;i++) q[i]-=F[i];
    const residual=Math.sqrt(inner(q,q)/rhs2);
    if (!(residual<1e-9)) throw Error("线性方程残差过大，未报告实验阶。");
    return {U,steps,residual,kernel,mean:inner(m,U)/area};
  }
  function experiment(mesh) {
    const {faces,nodes}=mesh, K=nodes.map(()=>new Map());
    const m=new Float64Array(nodes.length), F=new Float64Array(nodes.length);
    let h=0, area=0;
    const cells=faces.map(ids=>{
      const v=ids.map(i=>nodes[i]), ab=sub(v[1],v[0]), ac=sub(v[2],v[0]);
      const g=cross(ab,ac), scale=norm(g), n=mul(g,1/scale), A=scale/2;
      h=Math.max(h,norm(ab),norm(ac),norm(sub(ac,ab)));
      area+=A;
      const g1=mul(cross(ac,n),1/scale), g2=mul(cross(n,ab),1/scale);
      const grad=[mul(add(g1,g2),-1),g1,g2];
      ids.forEach((i,s)=>{
        m[i]+=A/3;
        ids.forEach((j,t)=>K[i].set(j,(K[i].get(j)||0)+A*dot(grad[s],grad[t])));
      });
      for (const [b,w] of rule) {
        const y=at(v,b), f=2*y[2]/norm(y);
        for (let i=0;i<3;i++) F[ids[i]]+=A*w*f*b[i];
      }
      return {ids,v,A,n,grad};
    });
    const sum=F.reduce((s,x)=>s+x,0);
    for (let i=0;i<F.length;i++) F[i]-=m[i]*sum/area;
    const solution=cg(K,m,area,F);
    let l2=0,h1=0,sphereArea=0;
    const marks=cells.map(({v,A,n,grad,ids})=>{
      const z=ids.map(i=>solution.U[i]), dv=at(grad,z);
      for (const [b,w] of rule) {
        const y=at(v,b), r=norm(y), x=mul(y,1/r);
        const ds=A*w*Math.abs(dot(n,y))/(r*r*r);
        const lifted=mul(sub(dv,mul(n,dot(dv,x)/dot(n,x))),r);
        const exact=sub([0,0,1],mul(x,x[2])), error=sub(lifted,exact);
        sphereArea+=ds;
        l2+=ds*(dot(z,b)-x[2])**2;
        h1+=ds*dot(error,error);
      }
      const center=at(v,rule[0][0]), value=dot(z,rule[0][0]);
      return {center,n,value,error:Math.abs(value-center[2]/norm(center))};
    });
    return {mesh,h,area,sphereArea,marks,l2:Math.sqrt(l2),h1:Math.sqrt(h1),...solution};
  }
  const order = (a,b,key) => Math.log(a[key]/b[key])/Math.log(a.h/b.h);
  // UI. Compute on demand and cache the actual solution and face readings at each level.
  host.classList.add("e16");
  host.innerHTML=`
    <div class="presets" role="group" aria-label="细分层数">
      ${[0,1,2,3,4,5].map(i=>`<button type="button">${i===0?"正八面体":`第 ${i} 层`}</button>`).join("")}
    </div>
    <div class="e16-pair">
      <figure>
        <canvas width="760" height="760" role="img" aria-label="逐级细分的内接三角网格"></canvas>
        <figcaption><div class="e16-scale"><span></span><i></i><span></span></div><div class="e16-desc"></div></figcaption>
      </figure>
      <div>
        <div class="presets" role="group" aria-label="单元重心着色">
          <button type="button">数值解</button><button type="button">绝对误差</button>
        </div>
        <label>视角 <input type="range" min="0" max="360" step="2" value="32"><output></output></label>
        <dl class="e16-read"></dl>
      </div>
    </div>
    <div class="e16-note" aria-live="polite"></div>
    <div class="e16-table" tabindex="0" role="region" aria-label="误差与相邻层收敛阶，窄屏可横向滚动">
      <table><thead><tr><th>层</th><th>最大边 h</th><th>L² 误差</th><th>阶</th><th>H¹ 半范误差</th><th>阶</th></tr></thead>
      <tbody></tbody></table>
    </div>
    <details><summary>核对离散方程与积分</summary><div class="e16-check"></div></details>`;
  const results=[], [levels,modes]=host.querySelectorAll(".presets");
  const canvas=host.querySelector("canvas"), ctx=canvas.getContext("2d"), angle=host.querySelector("input");
  const format = v=>v.toExponential(2);
  let level=2, mode=0;
  const press=(group,index)=>group.querySelectorAll("button").forEach((el,i)=>el.setAttribute("aria-pressed",i===index));
  function draw() {
    const {mesh,marks}=results[level];
    const rot=Number(angle.value)*Math.PI/180, elev=.36;
    const s=Math.sin(rot), c=Math.cos(rot), a=Math.sin(elev), b=Math.cos(elev);
    const eye=[b*c,b*s,a], right=[-s,c,0], up=[-a*c,-a*s,b];
    const points=mesh.nodes.map(x=>[190+168*dot(x,right),190-168*dot(x,up)]);
    const style=getComputedStyle(host);
    const maxErr=marks.reduce((x,m)=>Math.max(x,m.error),0);
    const ramp=host.querySelector(".e16-scale i");
    const palette=mode ? [[247,226,166],[229,121,62],[158,44,53]] : [[29,93,154],[231,242,227],[24,125,94]];
    const color = t=>{
      const f=Math.max(0,Math.min(2,2*t)), i=f<1?0:1, mix=f-i;
      return `rgb(${palette[i].map((v,j)=>Math.round(v*(1-mix)+palette[i+1][j]*mix)).join(",")})`;
    };
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,380,380);
    ctx.setLineDash([4,4]);
    ctx.strokeStyle=style.getPropertyValue("--mut").trim();
    ctx.lineWidth=1.3;
    ctx.beginPath(); ctx.arc(190,190,168,0,Math.PI*2); ctx.stroke();
    ctx.setLineDash([]); ctx.lineJoin="round";
    const triangles=[];
    marks.forEach((m,i)=>{ if(dot(m.n,eye)>0) triangles.push([i,dot(m.center,eye)]); });
    triangles.sort((x,y)=>x[1]-y[1]);
    for (const [i] of triangles) {
      const m=marks[i], [p,q,r]=mesh.faces[i].map(j=>points[j]);
      ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.lineTo(...r); ctx.closePath();
      ctx.fillStyle=color(mode ? m.error/(maxErr||1) : (m.value+1)/2);
      ctx.fill();
      ctx.strokeStyle="rgba(15,57,63,.64)";
      ctx.lineWidth=[1.5,1.4,1,.8,.55,.4][level];
      ctx.stroke();
    }
    host.querySelector("output").textContent=angle.value+"°";
    canvas.setAttribute("aria-label",`第 ${level} 层，共 ${mesh.faces.length} 个三角形，按重心处的${mode?"绝对误差":"数值解"}着色`);
    ramp.style.background=`linear-gradient(90deg,${color(0)},${color(.5)},${color(1)})`;
    const labels=host.querySelectorAll(".e16-scale span");
    labels[0].textContent=mode?"0":"−1"; labels[1].textContent=mode?maxErr.toPrecision(3):"+1";
    host.querySelector(".e16-desc").textContent=mode ? "每面取重心的绝对误差，色标上限逐层调整。" : "每面取重心的数值解，虚线为单位球轮廓。";
    press(modes,mode);
  }
  function render() {
    while (results.length<=level) {
      const prev=results[results.length-1];
      const mesh=prev ? refine(prev.mesh) : octahedron();
      results.push(experiment(mesh));
    }
    const z=results[level], prev=results[level-1];
    const stats=[["节点",z.mesh.nodes.length],["三角形",z.mesh.faces.length],["折面面积",z.area.toFixed(5)],["最大边 h",z.h.toFixed(5)]];
    host.querySelector("dl").innerHTML=stats.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    host.querySelector(".e16-note").textContent=prev ?
      `从第 ${level-1} 层到第 ${level} 层，h 缩小为原来的 ${(z.h/prev.h).toFixed(3)} 倍。L² 误差降为原来的 ${(z.l2/prev.l2).toFixed(3)} 倍，H¹ 半范误差降为 ${(z.h1/prev.h1).toFixed(3)} 倍。` :
      "出发网格有 8 个平面三角形。顶点都在球上，面内部却在球内。选下一层，观察面积和两项误差。";
    host.querySelector("tbody").innerHTML=results.slice(0,level+1).map((row,i)=>{
      const q=key=>i===0?"—":order(results[i-1],row,key).toFixed(3);
      const data=[i,row.h.toFixed(5),row.l2.toPrecision(5),q("l2"),row.h1.toPrecision(5),q("h1")];
      return `<tr${i===level?' aria-current="true"':''}>${data.map(v=>`<td>${v}</td>`).join("")}</tr>`;
    }).join("");
    host.querySelector(".e16-check").textContent=`共轭梯度法 ${z.steps} 步。原方程相对残差 ${format(z.residual)}，离散均值 ${format(z.mean)}，K 的最大绝对行和残差 max |Σⱼ Kᵢⱼ| 为 ${format(z.kernel)}。提升后的球面面积求积为 ${z.sphereArea.toFixed(9)}，对照 4π ≈ ${(4*Math.PI).toFixed(9)}。`;
    press(levels,level); draw();
  }
  levels.querySelectorAll("button").forEach((btn,i)=>btn.addEventListener("click",()=>{ level=i; render(); }));
  modes.querySelectorAll("button").forEach((btn,i)=>btn.addEventListener("click",()=>{ mode=i; draw(); }));
  angle.addEventListener("input",draw);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",draw);
  render();
});
