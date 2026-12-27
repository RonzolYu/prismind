// B06：选择一维列空间，拖动 b，展示正交分解以及任取另一点的误差。
MM.widget("ls-project", (host) => {
  const axes = [[1,1],[1,0],[0,1]];
  let axis = 0, b = [3,1];
  host.innerHTML = `<div class="presets">
    <button type="button">a = (1, 1)</button><button type="button">a = (1, 0)</button><button type="button">a = (0, 1)</button>
    <button type="button">复原</button></div>
    <div class="ls-view"><div class="ls-plane"></div><div>
    <b>最短的残差</b><dl class="facts"><dt>输入 b</dt><dd></dd><dt>系数 x*</dt><dd></dd>
    <dt>投影 p</dt><dd></dd><dt>残差 r</dt><dd></dd><dt>aᵀr</dt><dd></dd></dl>
    <div class="b-controls"><label>试选 x <input type="range" min="-3.5" max="3.5" step="0.125" value="0"><output></output></label></div>
    <button type="button" class="outline">取最优 x</button></div></div>
    <div class="b-readout"></div>`;
  const buttons = host.querySelectorAll(".presets button"), values = host.querySelectorAll("dd");
  const slider = host.querySelector("input");
  const p = MM.plane(host.querySelector(".ls-plane"), "拖动蓝点，也可选中后按方向键", "向量 b、列空间、正交投影和残差");
  p.setGrid([1,0,0,1]);
  const line = MM.line(p,"var(--axis)");
  const testLine = MM.svg("path", {stroke:"var(--mut)","stroke-dasharray":"5 5",fill:"none","stroke-width":1.7},p.root);
  const drawB = MM.arrow(p.root,"var(--c1)",2), drawP = MM.arrow(p.root,"var(--c3)",4);
  const drawR = MM.arrow(p.root,"var(--c2)",3);
  const corner = MM.svg("path", {stroke:"var(--mut)",fill:"none","stroke-width":1.5},p.root);
  const dot = MM.svg("circle", {r:5,fill:"var(--surface)",stroke:"var(--ink)","stroke-width":2},p.root);
  const tagB = MM.tag(p.root,"b"), tagP = MM.tag(p.root,"p");
  const handle = MM.handle(p,"向量 b","var(--c1)",(v) => { b = v; render(); });
  const times = (s,v) => v.map((x) => s*x);
  const add = (v,w) => v.map((x,i) => x+w[i]);
  const inner = (v,w) => v[0]*w[0]+v[1]*w[1];
  function optimal() { return inner(b,axes[axis])/inner(axes[axis],axes[axis]); }
  function render() {
    const a = axes[axis], x = optimal(), q = times(x,a), r = add(b,times(-1,q));
    const c = Number(slider.value), z = times(c,a), norm = Math.hypot(...a);
    line.put([-a[1]/norm,a[0]/norm],0,[0,0]);
    drawB(b); drawP(q); drawR(b,q); handle(b); tagB(b,-1); tagP(q,1);
    testLine.setAttribute("d",MM.path([z,b]));
    dot.setAttribute("cx",MM.UNIT*z[0]); dot.setAttribute("cy",-MM.UNIT*z[1]);
    const len = Math.hypot(...r), l = Math.min(0.18,len/2);
    const h = times((x>0 ? -1:1)*l/norm,a), k = len ? times(l/len,r) : [0,0];
    corner.setAttribute("d",len ? MM.path([add(q,h),add(add(q,h),k),add(q,k)]) : "");
    buttons.forEach((btn,i) => { if(i<3) btn.setAttribute("aria-pressed",i===axis); });
    const entries = [MM.vector(b),MM.number(x),MM.vector(q),MM.vector(r),MM.number(inner(a,r))];
    values.forEach((v,i) => { v.textContent=entries[i]; });
    host.querySelector("output").textContent = MM.number(c);
    host.querySelector(".b-readout").textContent = `试选点 ax = ${MM.vector(z)}，距离 ${MM.number(Math.hypot(...add(b,times(-1,z))))}。最短距离 ${MM.number(len)}。`
      + (c === x ? "两点重合，已达到最小值。" : "空心点离投影越远，虚线越长。");
  }
  buttons.forEach((btn,i) => btn.addEventListener("click", () => {
    if (i<3) axis=i;
    else { axis=0; b=[3,1]; slider.value=0; }
    render();
  }));
  host.querySelector(".outline").addEventListener("click",() => { slider.value=optimal(); render(); });
  slider.addEventListener("input",render);
  render();
});
