// C06：前半球的正投影与切向量分量平面共用纬度，但面积按球面公式积分。
MM.widget("metric-globe", (host) => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="选择纬度"><button type="button">赤道</button><button type="button">北纬 60°</button><button type="button">南纬 70°</button></div>
    <div class="cm-duo">
      <figure><figcaption>单位球 · 选中的经纬格</figcaption>
        <svg viewBox="-136 -124 272 248" role="img" aria-label="球面经纬网与当前格子">
          <circle r="104" fill="var(--mint)" stroke="var(--axis)"/>
          <g fill="none" stroke="var(--axis)" stroke-width=".85"></g>
          <path class="cm-cell" fill="var(--c2)" fill-opacity=".68" stroke="var(--orange)" stroke-width="1.6"/>
          <text x="0" y="-110">北</text><text x="0" y="120">南</text><text x="120" y="4">赤道</text>
        </svg>
      </figure>
      <figure><figcaption>单位长度 · 向量分量</figcaption>
        <svg viewBox="-136 -124 272 248" role="img" aria-label="度量椭圆与虚线单位圆，横轴为经度分量，纵轴为余纬分量">
          <path d="M-114 0H114 M0 -96V96" stroke="var(--axis)"/>
          <ellipse rx="36" ry="36" fill="var(--mint)" fill-opacity=".66" stroke="var(--g)" stroke-width="2.5"/>
          <circle r="36" stroke="var(--mut)" stroke-dasharray="4 4" fill="none"/>
          <path d="M-72 4V-4 M72 4V-4 M36 4V-4 M-36 4V-4" stroke="var(--mut)"/>
          <text x="36" y="18">1</text><text x="72" y="18">2</text><text x="119" y="-9">经度</text><text x="0" y="-103">余纬</text>
          <text class="cm-axes" x="0" y="92"></text>
        </svg>
      </figure>
    </div>
    <div class="cm-controls">
      <label>中心纬度 <input type="range" min="-70" max="70" value="60"><output></output></label>
      <label>经纬角宽 <input type="range" min="5" max="30" step="5" value="20"><output></output></label>
    </div>
    <div class="cm-note" role="status"></div>`;
  const [latitude,width]=host.querySelectorAll("input"), [latOut,wOut]=host.querySelectorAll("output");
  const grid=host.querySelector("g"), buttons=host.querySelectorAll("button");
  const rad=Math.PI/180, R=104;
  // 屏幕横轴等于球面 y，纵轴取 −z。两条经线是投影中的椭圆弧。
  const point=(b,l)=>[R*Math.cos(b)*Math.sin(l),-R*Math.sin(b)];
  const meridian=(a,b,l)=>Array.from({length:41},(_,i)=>point(a+(b-a)*i/40,l));
  const path=points=>"M"+points.map(p=>p.join(",")).join("L");
  for(let i=-75;i<=75;i+=15){
    const t=i*rad;
    MM.svg("path",{d:path(meridian(-Math.PI/2,Math.PI/2,t))},grid);
    MM.svg("path",{d:path([point(t,-Math.PI/2),point(t,Math.PI/2)]),stroke:i?"var(--axis)":"var(--g)"},grid);
  }
  function draw(){
    const lat=Number(latitude.value), b=lat*rad, d=Number(width.value)*rad;
    latOut.textContent=lat+"°"; wOut.textContent=width.value+"°";
    const lo=b-d/2,hi=b+d/2;
    const corners=meridian(lo,hi,-d/2).concat(meridian(hi,lo,d/2));
    host.querySelector(".cm-cell").setAttribute("d",path(corners)+"Z");
    host.querySelector("ellipse").setAttribute("rx",36/Math.cos(b));
    host.querySelector(".cm-axes").textContent="水平半轴 "+MM.number(1/Math.cos(b),3);
    const area=d*(Math.sin(hi)-Math.sin(lo));
    host.querySelector(".cm-note").textContent="坐标面积 "+(d*d).toFixed(5)+"，球面面积 "+area.toFixed(5)+"，相当于赤道同角宽格子的 "+(100*Math.cos(b)).toFixed(1)+"%。中心处面积因子为 "+Math.cos(b).toFixed(4)+"。";
    buttons.forEach((el,i)=>el.setAttribute("aria-pressed",String(lat===[0,60,-70][i])));
  }
  buttons.forEach((el,i)=>el.addEventListener("click",()=>{latitude.value=[0,60,-70][i];draw();}));
  latitude.addEventListener("input",draw); width.addEventListener("input",draw); draw();
});
