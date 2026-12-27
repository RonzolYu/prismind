// F12　同一交叉熵，在两种坐标中分别迭代。失效的候选点不参加后续计算。
MM.widget("f-natural-path", host => {
  const steps=20;
  const presets=[
    ["第一步",.2,.7,.1,1], ["大步越界",.2,.7,.3,1],
    ["小步比较",.2,.7,.05,20], ["已在极小点",.7,.7,.1,10]
  ];
  const fields=[["初始概率",.1,.9,.05], ["样本频率",.1,.9,.05],
    ["步长 α",.01,.6,.01], ["读数步数",0,steps,1]];
  const lines=["普通梯度","自然梯度","自然梯度流"];
  const colors=["var(--c1)","var(--c2)","var(--mut)"];
  host.innerHTML=`
    <div class="presets f12-preset" role="group" aria-label="选择实验">
      ${presets.map(p=>`<button type="button">${p[0]}</button>`).join("")}
    </div>
    <div class="presets f12-coordinate" role="group" aria-label="选择执行加法更新的坐标">
      <button type="button">概率 p</button><button type="button">对数几率 η</button>
    </div>
    <div class="f12-controls">
      ${fields.map(([label,min,max,step],i)=>
        `<label>${label}<input type="range" min="${min}" max="${max}" step="${step}" value="${presets[0][i+1]}"><output></output></label>`
      ).join("")}
    </div>
    <div class="f12-key">
      ${lines.map(l=>`<span><i></i>${l}</span>`).join("")}
    </div>
    <div class="f12-plots">
      ${["正面概率 p","平均交叉熵 L"].map(l=>`<figure>
        <figcaption>${l} · 横轴为迭代步数 k</figcaption>
        <svg viewBox="0 0 352 224" role="img" aria-label="${l} 随迭代步数的变化"></svg>
      </figure>`).join("")}
    </div>
    <div class="f12-readout"></div>
    <div class="f12-stats">
      ${lines.map(l=>`<div><b>${l}</b><span></span><span></span></div>`).join("")}
    </div>
    <div class="f12-info" role="status"></div>`;
  const controls=[...host.querySelectorAll("input")], labels=host.querySelectorAll("output");
  const presetsUI=host.querySelectorAll(".f12-preset button");
  const modes=host.querySelectorAll(".f12-coordinate button");
  const stats=host.querySelectorAll(".f12-stats div");
  const {svg,number}=MM;
  let logit=false;
  // 对数几率内保留 η 本身，换回 p 仅用于计算导数、目标和绘图。
  function iterate(p0,q,h,useLogit,natural) {
    const path=[p0];
    let eta=Math.log(p0/(1-p0));
    for (let k=1;k<=steps;k++) {
      const p=path[k-1], diff=p-q;
      const scaled=diff/(p*(1-p));
      const ordinaryGradient=useLogit ? diff : scaled;
      const naturalGradient=useLogit ? scaled : diff;
      const delta=h*(natural ? naturalGradient : ordinaryGradient);
      let next;
      if (useLogit) {
        eta-=delta;
        next=1/(1+Math.exp(-eta));
      } else {
        next=p-delta;
        // 避免把恰好落在边界的数舍入到开区间中，随后除以极小数。
        if (Math.abs(next)<1e-14) next=0;
        if (Math.abs(1-next)<1e-14) next=1;
      }
      if (!(next>0 && next<1)) return {path,failed:next};
      path.push(next);
    }
    return {path};
  }
  const X=k=>44+14.4*k;
  const plots=[...host.querySelectorAll("svg")].map((plot,axis)=>{
    function text(x,y,t,anchor="middle") {
      const el=svg("text",{x,y,"text-anchor":anchor},plot);
      el.textContent=t;
      return el;
    }
    const line=(d,stroke,width=1,dash="none")=>svg("path",{d,stroke,fill:"none","stroke-linejoin":"round",
      "stroke-width":width,"stroke-dasharray":dash},plot);
    const ticks=[];
    for (let j=0;j<=4;j++) {
      line(`M44 ${190-44*j}h288`,"var(--grid)");
      ticks.push(text(37,195-44*j,"","end"));
      text(X(5*j),212,5*j);
    }
    line("M44 14V190H332","var(--axis)",1.4);
    const cursor=line("","var(--axis)",1.6,"3 3");
    const curves=colors.map((c,i)=>line("",c,i===2?1.9:2.7,i===2?"5 4":"none"));
    const dots=colors.map((c,i)=>svg("circle",{r:i===0?6:i===1?4.5:2.2,fill:c,
      stroke:"var(--surface)","stroke-width":1},plot));
    return (series,k,loss)=>{
      const get=axis ? loss : p=>p;
      const top=axis ? Math.ceil(5*Math.max(...series.flatMap(a=>a.map(get))))/5 : 1;
      const Y=p=>190-176*get(p)/top;
      ticks.forEach((el,j)=>el.textContent=number(top*j/4,2));
      cursor.setAttribute("d",`M${X(k)} 14V190`);
      series.forEach((a,i)=>{
        curves[i].setAttribute("d","M"+a.map((p,j)=>[X(j),Y(p)]).join("L"));
        const dot=dots[i];
        dot.style.display=k<a.length?"":"none";
        if (k<a.length) {
          dot.setAttribute("cx",X(k));
          dot.setAttribute("cy",Y(a[k]));
        }
      });
      // 第一步就越界的曲线只剩一个合法的初始点。
      if (series[0].length===1) {
        dots[0].style.display="";
        dots[0].setAttribute("cx",X(0));
        dots[0].setAttribute("cy",Y(series[0][0]));
      }
    };
  });
  function render() {
    const current=controls.map(el=>+el.value);
    const [p0,q,h,k]=current;
    const loss=p=>-q*Math.log(p)-(1-q)*Math.log1p(-p);
    const plain=iterate(p0,q,h,logit,false);
    const nat=iterate(p0,q,h,logit,true);
    const other=iterate(p0,q,h,!logit,true);
    const flow=Array.from({length:steps+1},(_,j)=>q+(p0-q)*Math.exp(-h*j));
    const series=[plain.path,nat.path,flow];
    plots.forEach(plot=>plot(series,k,loss));
    labels.forEach((el,i)=>el.textContent=number(current[i]));
    presetsUI.forEach((el,i)=>el.setAttribute("aria-pressed", current.every((v,j)=>v===presets[i][j+1])));
    modes.forEach((el,i)=>el.setAttribute("aria-pressed",i===+logit));
    host.querySelector(".f12-readout").textContent=`第 ${k} 步 · 时间 ${number(k*h)} · 最小损失 ${number(loss(q),6)}`;
    stats.forEach((item,i)=>{
      const [prob,cost]=item.querySelectorAll("span");
      const p=series[i][k];
      prob.textContent=p===undefined?"已停止":"p = "+number(p,6);
      cost.textContent=p===undefined?"L 无定义":"L = "+number(loss(p),6);
    });
    const difference=Math.abs(nat.path[k]-other.path[k]);
    const summary=host.querySelector(".f12-info");
    const fail=plain.failed!==undefined;
    summary.classList.toggle("f12-warning",fail);
    const message=fail ? `普通梯度第 ${plain.path.length} 步给出 ${number(plain.failed,6)}，超出开区间 (0, 1)，该轨迹停止。` :
      p0===q ? "起点就在极小点，三条轨迹重合。" : "三条轨迹均在参数域内。";
    summary.textContent=message+`第 ${k} 步若改在${logit?"概率":"对数几率"}坐标中做自然梯度迭代，概率为 ${number(other.path[k],7)}，两种加法的结果相差 ${number(difference,7)}。`;
  }
  controls.forEach(el=>el.addEventListener("input",render));
  presetsUI.forEach((el,i)=>el.addEventListener("click",()=>{
    controls.forEach((c,j)=>c.value=presets[i][j+1]);
    logit=false;
    render();
  }));
  modes.forEach((el,i)=>el.addEventListener("click",()=>{
    logit=!!i;
    render();
  }));
  render();
});
