// C01：v 与 α 用固定直角坐标表示。拖动的是换基矩阵的两列。
MM.widget("skew-basis", (host) => {
  const cases = [[1,0,0,1],[1,1,0,1],[2,0,0,1],[1,2,1,2]];
  const vx = [3,2], alpha = [1,2];
  let T = cases[1].slice();
  host.innerHTML = `<div class="presets">
    <button type="button">标准基</button><button type="button">斜基</button>
    <button type="button">横向两倍</button><button type="button">共线</button></div>
    <div class="cf-legend"><span>基 b₁</span><span>基 b₂</span><span>固定向量 v</span></div>
    <div class="cf-split"><div class="cf-grid"></div>
    <div><b>新坐标中的读数</b><dl class="cf-values">
      <dt>两根基</dt><dd></dd><dt>det T</dt><dd></dd>
      <dt>向量 v</dt><dd></dd><dt>协向量 α</dt><dd></dd>
      <dt>度量 G</dt><dd></dd><dt>梯度</dt><dd></dd></dl>
      <div class="cf-pair"><div>长度平方<b></b></div><div>配对 α(v)<b></b></div></div></div>
    </div><div class="cf-note" aria-live="polite"></div>`;
  const buttons = host.querySelectorAll(".presets button"), outputs = host.querySelectorAll("dd");
  const [length, pairing] = host.querySelectorAll(".cf-pair b"), note = host.querySelector(".cf-note");
  const p = MM.plane(host.querySelector(".cf-grid"), "拖动两端点，或选中后按方向键。刻度沿用直角坐标。", "斜基与固定向量");
  // 用坐标反变换找到覆盖当前视窗所需的全部网格线。网格过密时只取每几根。
  const grid = MM.svg("path", { fill:"none", stroke:"var(--axis)", "stroke-opacity":.45 }, p.root);
  const box = MM.svg("path", { fill:"var(--c1)", "fill-opacity":.07, stroke:"var(--c1)", "stroke-dasharray":"4 4" }, p.root);
  const arrows = ["--c1","--c2"].map((c)=> MM.arrow(p.root,`var(${c})`));
  const tags = [MM.tag(p.root,"b₁"),MM.tag(p.root,"b₂")];
  MM.arrow(p.root,"var(--c3)",4)(vx);
  MM.tag(p.root,"v")(vx,-1);
  const handles = ["第一根基","第二根基"].map((name,i) => MM.handle(p,name,["var(--c1)","var(--c2)"][i], ([x,y]) => {
    T[i] = x; T[i+2] = y; draw();
  }));
  const dot = (x,y) => x[0]*y[0]+x[1]*y[1];
  function draw() {
    const [a,b,c,d] = T, det = a*d-b*c, cols = [[a,c],[b,d]];
    const TT = [a,c,b,d], G = MM.multiply(TT,T), az = MM.apply(TT,alpha);
    buttons.forEach((btn,i) => btn.setAttribute("aria-pressed", cases[i].every((n,j)=>n===T[j])));
    cols.forEach((v,i) => { arrows[i](v); tags[i](v,i?1:-1); handles[i](v); });
    box.setAttribute("d",MM.path([[0,0],cols[0],[a+b,c+d],cols[1]])+"Z");
    const values = [cols.map(MM.vector).join("，"),MM.number(det,4),"—","—","—","—"];
    let path = "";
    if (det !== 0) {
      const inv = MM.inverse(T), v = MM.apply(inv,vx), grad = MM.apply(inv,alpha);
      values.splice(2,4,MM.vector(v),MM.vector(az),`[${G.slice(0,2).join(", ")}]  [${G.slice(2).join(", ")}]`,MM.vector(grad));
      length.textContent = MM.number(dot(v,MM.apply(G,v)));
      pairing.textContent = MM.number(dot(az,v));
      const nx = Math.ceil(3.6*(Math.abs(inv[0])+Math.abs(inv[1]))), ny = Math.ceil(3.6*(Math.abs(inv[2])+Math.abs(inv[3])));
      const point = (x,y) => MM.apply(T,[x,y]);
      const skip = Math.ceil(Math.max(nx,ny)/30);
      for(let i=0;i<=nx;i+=skip) for (const x of i ? [i,-i] : [0]) path += MM.path([point(x,-ny),point(x,ny)]);
      for(let j=0;j<=ny;j+=skip) for (const y of j ? [j,-j] : [0]) path += MM.path([point(-nx,y),point(nx,y)]);
      note.textContent = `若直接将新分量平方相加，会得到 ${MM.number(dot(v,v))}。用 G 计算才始终为 13。`
        + (skip>1 ? `为清晰起见，网格每 ${skip} 格画一条线。` : "虚线框是一格新坐标网格。");
    } else {
      length.textContent = pairing.textContent = "—";
      note.textContent = "两列线性相关，不能作为一组基。原向量的长度平方仍为 13，配对仍为 7。拖开端点恢复坐标。";
    }
    outputs.forEach((el,i)=>{el.textContent = values[i];});
    grid.setAttribute("d",path);
  }
  buttons.forEach((btn,i)=>btn.addEventListener("click",()=>{T=cases[i].slice();draw();}));
  draw();
});
