// B12：固定对角矩阵和等权起点。用三项递推计算小矩阵，用 Sturm 计数二分其特征值。
MM.widget("ritz-track", (host) => {
  const spectrum=[1,2,3,4,5,9], n=spectrum.length;
  const alpha=[],beta=[], frames=[];
  function countBelow(t) {
    let d=alpha[0]-t, count=Number(d<0);
    for(let j=1;j<alpha.length;j++) {
      if(Math.abs(d)<1e-24) d=1e-24;
      d=alpha[j]-t-beta[j-1]**2/d;
      if(d<0) count++;
    }
    return count;
  }
  let prev=spectrum.map(()=>0), v=spectrum.map(()=>1/Math.sqrt(n));
  for(let k=0;k<n;k++){
    const w=v.map((x,i)=>spectrum[i]*x-(k?beta[k-1]:0)*prev[i]);
    alpha[k]=w.reduce((s,x,i)=>s+x*v[i],0);
    w.forEach((x,i)=>w[i]=x-alpha[k]*v[i]);
    beta[k]=Math.hypot(...w);
    if(k<n-1){prev=v; v=w.map(x=>x/beta[k]);}
    frames.push(alpha.map((_,j)=>{
      let lo=0,hi=10;
      for(let p=0;p<50;p++){
        const t=(lo+hi)/2;
        if(countBelow(t)<=j) lo=t; else hi=t;
      }
      return (lo+hi)/2;
    }));
  }
  host.innerHTML=`<div class="ritz-summary">横轴为特征值，虚线是真值，圆点是 Ritz 值。每行增加一个基向量。</div>
    <svg class="ritz-plot" viewBox="0 0 415 244" role="img" aria-label="逐行比较一维到六维投影的特征值"></svg>
    <div class="b-readout" aria-live="polite"></div>`;
  const svg=host.querySelector("svg"), x=a=>30+40*a;
  const label=(a,b,text)=>MM.svg("text",{x:a,y:b,"font-size":13,fill:"var(--mut)","text-anchor":"middle"},svg).textContent=text;
  spectrum.forEach(a=>{
    MM.svg("line",{x1:x(a),x2:x(a),y1:22,y2:236,stroke:"var(--axis)","stroke-dasharray":"4 4"},svg);
    label(x(a),15,a);
  });
  const rows=frames.map((vals,k)=>{
    const y=42+k*36;
    label(23,y+5,"k="+(k+1));
    MM.svg("path",{d:"M52 "+y+"H405",stroke:"var(--line)"},svg);
    const g=MM.svg("g",{},svg);
    vals.forEach(a=>MM.svg("circle",{cx:x(a),cy:y,r:5.5},g));
    return g;
  });
  MM.steps(host,{count:n,label:"Ritz 值收敛",render:k=>{
    rows.forEach((g,j)=>{
      g.setAttribute("visibility",j<=k?"visible":"hidden");
      g.setAttribute("fill",j===k?"var(--g)":"var(--axis)");
    });
    const list=frames[k],err=Math.abs(9-list[k]);
    host.querySelector(".b-readout").textContent="k = "+(k+1)+"，Ritz 值为 "+list.map(t=>MM.number(t,6)).join("、")+"。最大值距 9 还有 "+MM.number(err,6)+"。";
  }});
});
