// C07：G = I + (k−1) w wᵀ。椭圆与等高线相切的点是度量归一化的梯度。
MM.widget("metric-gradient", (host) => {
  host.innerHTML=`
    <div class="presets" role="group" aria-label="选择度量">
      <button type="button">欧氏度量</button><button type="button">横向较贵</button><button type="button">斜向较贵</button>
    </div>
    <div class="cm-pair">
      <svg viewBox="-145 -144 290 288" role="img" aria-label="斜线为 x 加 y 的等高线，蓝色虚箭头为欧氏单位法向，橙色实箭头指向度量单位椭圆与最高等高线的切点">
        <defs><clipPath id="cgclip"><rect x="-118" y="-118" width="236" height="236" rx="8"/></clipPath></defs>
        <g clip-path="url(#cgclip)">
          <g class="cm-levels" stroke="var(--grid)"></g>
          <path d="M-118 0H118M0 -118V118" stroke="var(--axis)"/>
          <ellipse rx="94" ry="94" fill="var(--mint)" fill-opacity=".5" stroke="var(--g)" stroke-width="2"/>
          <path class="cm-support" stroke="var(--orange)" stroke-width="1.6" stroke-dasharray="3 3"/>
          <g class="cm-normal"></g>
          <g class="cm-best"></g>
        </g>
        <text x="130" y="5">x</text><text x="0" y="-125">y</text><text x="-74" y="136">f = x + y</text>
      </svg>
      <div class="cm-info">
        <div class="cm-key"><i></i>欧氏单位法向</div><div class="cm-key"><i></i>度量单位上升方向</div>
        <div>度量矩阵 G</div><div class="cm-matrix"></div>
        <div>梯度分量</div><b></b>
      </div>
    </div>
    <div class="cm-controls"><label>代价系数 k <input type="range" min="1" max="9" step=".25" value="4"><output></output></label>
    <label>主轴角 β <input type="range" min="-90" max="90" step="5" value="0"><output></output></label></div>
    <div class="cm-note" role="status"></div>`;
  const [cost,angle]=host.querySelectorAll("input"), [kOut,bOut]=host.querySelectorAll("output");
  const levels=host.querySelector(".cm-levels");
  // x+y=c，投影坐标为 (94x, −94y)。
  const line=c=>"M-240 "+(-240-94*c)+"L240 "+(240-94*c);
  for(let i=-5;i<=5;i++) MM.svg("path",{d:line(i/2)},levels);
  const scale=94/MM.UNIT;
  const normal=host.querySelector(".cm-normal");
  MM.arrow(normal,"var(--c1)",3)([scale/Math.sqrt(2),scale/Math.sqrt(2)]);
  normal.querySelector("line").setAttribute("stroke-dasharray","5 4");
  const best=MM.arrow(host.querySelector(".cm-best"),"var(--c2)",3);
  const buttons=host.querySelectorAll("button"), options=[[1,0],[4,0],[6,-25]];
  function draw(){
    const k=Number(cost.value), deg=Number(angle.value), t=deg*Math.PI/180;
    const c=Math.cos(t),s=Math.sin(t),m=(1-1/k)*(c+s);
    const gx=1-m*c,gy=1-m*s,height=Math.sqrt(gx+gy);
    const shift=Math.acos(Math.min(1,height*height/(Math.SQRT2*Math.hypot(gx,gy))))*180/Math.PI;
    kOut.textContent=k; bOut.textContent=deg+"°";
    const ellipse=host.querySelector("ellipse");
    ellipse.setAttribute("rx",94/Math.sqrt(k)); ellipse.setAttribute("transform","rotate("+(-deg)+")");
    host.querySelector(".cm-support").setAttribute("d",line(height));
    best([scale*gx/height,scale*gy/height]);
    host.querySelector(".cm-info b").textContent=MM.vector([gx,gy]);
    host.querySelector(".cm-matrix").innerHTML=[1+(k-1)*c*c,(k-1)*c*s,(k-1)*c*s,1+(k-1)*s*s].map(x=>"<span>"+MM.number(x,2)+"</span>").join("");
    host.querySelector(".cm-note").textContent="两方向在坐标纸上的夹角为 "+shift.toFixed(2)+"°。走一个单位的度量长度，f 最多增加 "+height.toFixed(4)+"。"+(shift<.001?"两支箭头方向重合。":"");
    buttons.forEach((el,i)=>el.setAttribute("aria-pressed",String(k===options[i][0]&&deg===options[i][1])));
  }
  buttons.forEach((el,i)=>el.addEventListener("click",()=>{[cost.value,angle.value]=options[i];draw();}));
  cost.addEventListener("input",draw); angle.addEventListener("input",draw); draw();
});
