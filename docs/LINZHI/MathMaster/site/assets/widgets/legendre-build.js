// E03　各多项式以低次在前的系数存储，读数直接逐项积分。
MM.widget("legendre-build", host => {
  const polynomials=[[1],[0,1],[-.5,0,1.5],[0,-1.5,0,2.5]];
  const labels=["P₀","P₁","P₂","P₃"];
  const frames=[
    [0,[1],"从常数 1 开始","P₀ = 1","没有旧方向可扣，右端点的值已经是 1。"],
    [1,[0,1],"试一试 x","(x, P₀) = 0","x 是奇函数，左右两半的面积相抵。"],
    [1,polynomials[1],"保留线性项","P₁ = x","与常数正交，端点也已达标。"],
    [2,[0,0,1],"加入 x²","(x², P₀) = 2/3","常数方向的投影系数是 (2/3) ÷ 2 = 1/3。奇函数方向没有贡献。"],
    [2,[-1/3,0,1],"减掉常数投影","q₂ = x² − 1/3","原抛物线向下移了 1/3。与两条旧基的内积都为 0，右端点只到 2/3。"],
    [2,polynomials[2],"把端点调到 1","P₂ = 3q₂ / 2","把整条曲线按纵向放大 3/2 倍，正交关系保持。"],
    [3,[0,0,0,1],"加入 x³","(x³, P₁) = 2/5","常数和二次方向都是偶函数，只有一次方向的内积非零。"],
    [3,[0,0,0,1],"算出要扣多少","(2/5) ÷ (2/3) = 3/5","分母是 P₁ 的范数平方，投影为 (3/5)x。"],
    [3,[0,-.6,0,1],"减掉线性投影","q₃ = x³ − (3/5)x","三个旧方向的读数同时为 0。此时 q₃(1) = 2/5。"],
    [3,polynomials[3],"得到第三阶","P₃ = 5q₃ / 2","端点固定为 1。四个方向两两正交，张成所有至多三次的多项式。"]
  ];
  host.innerHTML=`<ol class="e03-order">${labels.map(t=>`<li>${t}</li>`).join("")}</ol>
    <div class="e03-stage"><figure><svg viewBox="0 0 310 230" role="img" aria-label="单项式与当前构造的多项式"></svg>
    <figcaption class="e01-key"><span>原单项式</span><span>当前曲线</span></figcaption></figure>
    <section><b></b><div class="e03-expression"></div>
    <dl>${["与 P₀ 的内积","与 P₁ 的内积","与 P₂ 的内积","在 x = 1 的值"].map(t=>`<dt>${t}</dt><dd></dd>`).join("")}</dl>
    <small>横线表示该方向还不属于旧基。</small></section></div>
    <div class="e01-note" aria-live="polite"></div>`;
  const stage=host.querySelector("svg"), order=host.querySelectorAll("li"), values=host.querySelectorAll("dd");
  const X=x=>157+128*x,Y=y=>109-87*y;
  const line=(d,color,w)=>MM.svg("path",{d,stroke:color,"stroke-width":w,fill:"none","stroke-linejoin":"round"},stage);
  const label=(x,y,t)=>{MM.svg("text",{x,y,"text-anchor":"middle"},stage).textContent=MM.number(t);};
  for(const v of [-1,-.5,0,.5,1]) {
    line(`M29,${Y(v)}H285 M${X(v)},13V204`,v?"var(--grid)":"var(--axis)",v?1:1.4);
    label(X(v),222,v);
    if(Number.isInteger(v))label(13,Y(v)+4,v);
  }
  const source=line("","var(--c2)",3), current=line("","var(--g)",2.5);
  source.setAttribute("stroke-dasharray","5 4");
  const endpoint=MM.svg("circle",{cx:X(1),r:5,fill:"var(--g)",stroke:"var(--surface)","stroke-width":1.5},stage);
  const evalPoly=(c,x)=>c.reduceRight((v,t)=>v*x+t,0);
  const graph=f=>"M"+Array.from({length:241},(_,j)=>{
    const x=j/120-1;return [X(x).toFixed(3),Y(f(x)).toFixed(3)];
  }).join("L");
  function inner(c,b) {
    let v=0;
    c.forEach((a,i)=>b.forEach((z,j)=>{if((i+j)%2===0) v+=a*z*2/(i+j+1);}));
    return v;
  }
  function render(index){
    const [n,p,title,formula,description]=frames[index];
    order.forEach((el,j)=>{el.className=j===n?"e03-active":j<n?"e03-ready":"";});
    source.setAttribute("d",graph(x=>x**n));
    current.setAttribute("d",graph(x=>evalPoly(p,x)));
    endpoint.setAttribute("cy",Y(evalPoly(p,1)));
    values.forEach((el,j)=>{
      el.textContent=j===3?MM.number(evalPoly(p,1),4):j<n?MM.number(inner(p,polynomials[j]),4):"—";
    });
    host.querySelector("section b").textContent=title;
    host.querySelector(".e03-expression").textContent=formula;
    host.querySelector(".e01-note").textContent=description;
  }
  MM.steps(host,{count:frames.length,render,label:"勒让德正交化",interval:2600});
});
