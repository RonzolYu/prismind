// E04　节点可以移动，每次重积 Lagrange 基，逐次核对单项式矩。
MM.widget("gauss-moments", host => {
  const outer=Math.sqrt((15+2*Math.sqrt(30))/35),inner=Math.sqrt((15-2*Math.sqrt(30))/35);
  const rules=[[-1/Math.sqrt(3),1/Math.sqrt(3)],[-Math.sqrt(.6),0,Math.sqrt(.6)],[-outer,-inner,inner,outer]];
  const moment=k=>k%2?0:2/(k+1);
  function weights(nodes){
    return nodes.map((x,i)=>{
      let poly=[1];
      nodes.forEach((y,j)=>{
        if(i===j)return;
        // 乘上 (t−y)/(x−y)，系数按幂次递增存放。
        const p=new Array(poly.length+1).fill(0);
        poly.forEach((a,k)=>{p[k]-=a*y/(x-y);p[k+1]+=a/(x-y);});
        poly=p;
      });
      return poly.reduce((sum,a,k)=>sum+a*moment(k),0);
    });
  }
  host.innerHTML=`<div class="presets" role="group" aria-label="求积规则">
    <button type="button">2 点</button><button type="button">3 点</button><button type="button">4 点</button>
    <button type="button">恢复 Gauss</button><button type="button">含端点等距</button></div>
    <svg class="e04-rule" viewBox="0 0 360 92" role="img" aria-label="可拖动的求积节点，虚线标记 Gauss 位置"></svg>
    <small>拖动带编号的点，或用下方滑块。竖虚线标记 Gauss 位置，节点间距至少 0.16。</small>
    <div class="e04-rows">${Array.from({length:4},(_,i)=>`<div>
        <label>点 ${i+1}<input type="range" min="-1" max="1" step="0.001"><output></output></label>
        <span>权重 <b></b></span></div>`).join("")}</div>
    <div class="e04-degree"><b></b><span></span></div>
    <div class="e04-tests" aria-label="单项式积分逐项比较"></div>
    <div class="e01-note" role="status"></div>`;
  const buttons=host.querySelectorAll(".presets button"),svg=host.querySelector("svg");
  const inputs=host.querySelectorAll("input"),outputs=host.querySelectorAll("output"),weightText=host.querySelectorAll(".e04-rows b");
  const rows=host.querySelectorAll(".e04-rows > div"),testArea=host.querySelector(".e04-tests"), info=host.querySelector(".e01-note");
  const X=x=>180+153*x;
  const fmt=v=>Math.abs(v)<1e-12?"0":Math.abs(v)<1e-4?v.toExponential(3):MM.number(v,6);
  const names=["1","x","x²","x³","x⁴","x⁵","x⁶","x⁷","x⁸"];
  let nodes=rules[1].slice(),selected=null,drag=-1;
  const equal=()=>nodes.map((_,i)=>-1+2*i/(nodes.length-1));
  const markers=[];
  function build(){
    selected=null;drag=-1;
    svg.replaceChildren();markers.length=0;
    const label=(x,y,t,parent=svg)=>{MM.svg("text",{x,y,"text-anchor":"middle"},parent).textContent=t;};
    MM.svg("path",{d:"M27,42 H333",stroke:"var(--axis)","stroke-width":2},svg);
    for(const v of [-1,-.5,0,.5,1]){
      MM.svg("path",{d:`M${X(v)},36V61`,stroke:"var(--axis)"},svg);
      label(X(v),80,MM.number(v));
    }
    for(const v of rules[nodes.length-2])MM.svg("path",{d:`M${X(v)},7V63`,stroke:"var(--c2)","stroke-width":2,"stroke-dasharray":"4 3"},svg);
    nodes.forEach((x,i)=>{
      const g=MM.svg("g",{},svg);
      MM.svg("circle",{cy:42,r:16,fill:"var(--g)","fill-opacity":.13},g);
      MM.svg("circle",{cy:42,r:10.8,fill:"var(--g)"},g);
      label(0,46.8,i+1,g);markers.push(g);
    });
    testArea.innerHTML=names.slice(0,2*nodes.length+1).map(t=>`<button type="button">${t}<span></span></button>`).join("");
    testArea.querySelectorAll("button").forEach((b,k)=>b.addEventListener("click",()=>{selected=k;draw();}));
    draw();
  }
  function draw(){
    const n=nodes.length, weightsNow=weights(nodes);
    const exact=rules[n-2].every((x,i)=>x===nodes[i]);
    const spaced=equal().every((x,i)=>x===nodes[i]);
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",i<3?i+2===n:i===3?exact:spaced));
    rows.forEach((row,i)=>{
      row.hidden=i>=n;
      inputs[i].disabled=i>=n;
      if(i>=n)return;
      markers[i].setAttribute("transform",`translate(${X(nodes[i])} 0)`);
      inputs[i].value=nodes[i];outputs[i].textContent=fmt(nodes[i]);weightText[i].textContent=fmt(weightsNow[i]);
      inputs[i].setAttribute("aria-valuetext",fmt(nodes[i])+"，权重 "+fmt(weightsNow[i]));
    });
    const approx=names.slice(0,2*n+1).map((_,k)=>nodes.reduce((sum,x,i)=>sum+weightsNow[i]*x**k,0));
    const diff=approx.map((q,k)=>Math.abs(q-moment(k)));
    const fail=diff.findIndex(d=>d>1e-10);
    const k=selected===null?fail:selected;
    host.querySelector(".e04-degree b").textContent="连续通过到 "+(fail-1)+" 次";
    host.querySelector(".e04-degree span").textContent="首个超差项为 "+names[fail];
    testArea.querySelectorAll("button").forEach((b,j)=>{
      const ok=diff[j]<=1e-10;
      b.setAttribute("aria-pressed",k===j);
      b.setAttribute("aria-label",names[j]+(ok?" 通过":" 超差"));
      b.className=ok?"":"e04-fail";
      b.querySelector("span").textContent=ok?"✓":"×";
    });
    info.textContent=`${names[k]} 的积分为 ${fmt(moment(k))}，求积值为 ${fmt(approx[k])}，绝对误差 ${diff[k]<1e-12?"小于 10⁻¹²":fmt(diff[k])}。`+
      (weightsNow.some(w=>w< -1e-10)?"移动后出现了负权，低次矩仍可通过。":exact?"当前使用 Gauss 节点，连续精确到 2N−1 次。":spaced&&n===3?"三点等距给出 Simpson 公式，三次也通过。":"个别高次项通过，不能越过较低的失败项计算精确次数。");
  }
  function move(i,value){
    if(i<0 || i>=nodes.length || !Number.isFinite(value))return;
    const low=i===0?-1:nodes[i-1]+.16,high=i===nodes.length-1?1:nodes[i+1]-.16;
    nodes[i]=Math.max(low,Math.min(high,Math.round(value*1000)/1000));
    selected=null;draw();
  }
  const position=e=>(new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x-180)/153;
  svg.addEventListener("pointerdown",e=>{
    const x=position(e);
    drag=nodes.reduce((best,v,i)=>Math.abs(v-x)<Math.abs(nodes[best]-x)?i:best,0);
    svg.setPointerCapture(e.pointerId);
    if(Math.abs(nodes[drag]-x)>.075)move(drag,x);
  });
  svg.addEventListener("pointermove",e=>{if(drag>=0 && svg.hasPointerCapture(e.pointerId)) move(drag,position(e));});
  svg.addEventListener("lostpointercapture",()=>{drag=-1;});
  inputs.forEach((el,i)=>el.addEventListener("input",()=>move(i,+el.value)));
  buttons.forEach((b,i)=>b.addEventListener("click",()=>{
    nodes=i===4?equal():rules[i===3?nodes.length-2:i].slice();build();
  }));
  build();
});
