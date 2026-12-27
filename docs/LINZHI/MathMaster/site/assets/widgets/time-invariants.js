// E12 质量正交模态。使用乘子的极坐标幂，同时保留热扩散换号时的符号。
MM.widget("time-invariants", host=>{
  const labels=["精确","Euler","Crank–Nicolson"];
  const colors=["var(--g)","var(--c2)","var(--c1)"];
  const knobs=[["步长 h",1,300,100],["步数 n",0,64,10],["第二模态份额",0,100,100]];
  host.innerHTML=`
    <div class="presets" role="group" aria-label="演化方程">
      <button type="button">量子演化</button><button type="button">热扩散</button>
    </div>
    <div class="ep-adjust">${knobs.map(([label,min,max,v])=>`<label>${label}<input type="range" min="${min}" max="${max}" value="${v}"><output></output></label>`).join("")}</div>
    <div class="presets" role="group" aria-label="步长与模态预设">
      <button type="button">高频十步</button><button type="button">同一终点，步长减半</button>
      <button type="button">等权叠加</button><button type="button">热扩散临界步长</button>
    </div>
    <figure class="ep-figure"><figcaption>平方范数的常用对数 · log₁₀ Q</figcaption>
      <svg viewBox="0 0 440 236" role="img" aria-label="精确解与两种格式的平方范数随步数变化"></svg>
      <div class="ep-legend">${labels.map((s,i)=>`<span><i style="border-color:${colors[i]}; border-style:${["solid","dashed","dotted"][i]}"></i>${s}</span>`).join("")}</div>
    </figure><div class="e12-values"></div>
    <div class="ep-message" aria-live="polite"></div>`;
  const slider=host.querySelectorAll("input"), out=host.querySelectorAll("output");
  const buttons=host.querySelectorAll("button"), graph=host.querySelector("svg");
  const draw=(type,attrs)=>MM.svg(type,attrs,graph);
  let heat=false;
  function mode(j,s,k) {
    if(!k) return [1,0];
    if(heat) return [[Math.exp(-k*s), (1-s)**k, ((2-s)/(2+s))**k][j],0];
    const a=-k*[s,Math.atan(s),2*Math.atan(s/2)][j], r=j===1?Math.hypot(1,s)**k:1;
    return [r*Math.cos(a),r*Math.sin(a)];
  }
  function compute(h,n,p) {
    return Array.from({length:n+1},(_,k)=>{
      const vectors=labels.map((_,j)=>[1,4].flatMap((l,i)=>mode(j,l*h,k).map(v=>Math.sqrt(i?p:1-p)*v)));
      return vectors.map(v=>({q:Math.hypot(...v)**2,error:Math.hypot(...v.map((x,i)=>x-vectors[0][i]))}));
    });
  }
  function chart(rows) {
    graph.replaceChildren();
    const data=rows.map(row=>row.map(({q})=>Math.log10(Math.max(1e-12,q))));
    const top=Math.max(.5,Math.ceil(Math.max(...data.flat()))), low=Math.min(-.5,Math.floor(Math.min(...data.flat())));
    const n=rows.length-1;
    const X=i=>48+366*i/Math.max(1,n), Y=v=>16+178*(top-v)/(top-low);
    function text(x,y,t,a="middle"){draw("text",{x,y,"text-anchor":a}).textContent=t;}
    for(let j=0;j<=4;j++){
      const v=low+(top-low)*j/4;
      draw("path",{d:"M48 "+Y(v)+"h366",stroke:"var(--grid)"});
      text(40,Y(v)+4,MM.number(v,3),"end");
    }
    draw("path",{d:"M48 16V194H414 M48 "+Y(0)+"h366",fill:"none",stroke:"var(--axis)"});
    for(const i of new Set([0,Math.floor(n/4),Math.floor(n/2),Math.floor(n*3/4),n]))text(X(i),216,i);
    labels.forEach((_,j)=>{
      const pts=data.map((r,k)=>[X(k),Y(r[j])]);
      draw("path",{d:"M"+pts.join("L"),stroke:colors[j],"stroke-width":j===0?4:2.8,
        "stroke-dasharray":["none","8 4","1 5"][j],"stroke-linecap":"round",fill:"none"});
      draw("circle",{cx:X(n),cy:Y(data[n][j]),r:6-j*1.6,fill:colors[j]});
    });
  }
  const fmt=x=>!x?"0":(x>=1e4||x<.0001)?x.toExponential(3):MM.number(x,5);
  function render() {
    const h=slider[0].value/400,n=Number(slider[1].value),p=slider[2].value/100;
    [MM.number(h,4),n,slider[2].value+"%"].forEach((v,i)=>out[i].textContent=v);
    [!heat,heat].forEach((v,j)=>buttons[j].setAttribute("aria-pressed",v));
    buttons[3].disabled=Number(slider[0].value)%2!==0 || 2*n>64;
    const rows=compute(h,n,p);
    chart(rows);
    host.querySelector(".e12-values").innerHTML=rows[n].map(({q,error},j)=>
      `<div><b>${labels[j]}</b><span>Q = ${fmt(q)}</span><small>状态误差 ${fmt(error)}</small></div>`).join("");
    const s=(p>0?4:1)*h;
    let note=heat ? s>2?"显式 Euler 的最高活跃模态增长，CN 则换号衰减。":
      s===2?"显式 Euler 的最高活跃模态每步换号且等幅，CN 把它一步消去。":
      s>1?"显式 Euler 的最高活跃模态换号衰减。":"两个格式均无增幅。":
      "精确解与 CN 的 Q 曲线重合。对比状态误差，检查相位是否也准确。";
    if(heat&&rows.some(r=>r.some(v=>v.q<1e-12)))note+=" Q 小于 10⁻¹²（含零）时按下限 −12 绘图。";
    host.querySelector(".ep-message").textContent="横轴为步数，终点时间 t = "+MM.number(n*h,4)+"。"+(n===0?"尚未推进。":note);
  }
  function preset(h,n,p) {
    [h,n,p].forEach((v,i)=>slider[i].value=v);
    render();
  }
  slider.forEach(s=>s.addEventListener("input",render));
  buttons[0].onclick=()=>{heat=false;render();};
  buttons[1].onclick=()=>{heat=true;render();};
  buttons[2].onclick=()=>{heat=false;preset(100,10,100);};
  buttons[3].onclick=()=>preset(slider[0].value/2,2*slider[1].value,slider[2].value);
  buttons[4].onclick=()=>preset(slider[0].value,slider[1].value,50);
  buttons[5].onclick=()=>{heat=true;preset(200,10,100);};
  render();
});
