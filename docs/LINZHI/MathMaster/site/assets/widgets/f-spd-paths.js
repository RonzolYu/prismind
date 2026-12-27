// F01 · 二阶实对称矩阵沿用 MM 的行优先存储。角度指长轴与水平轴的夹角。
MM.widget("f-spd-paths", host => {
  const presets = [
    ["交换长短轴", 90, 0, 4], ["斜放的椭圆", 0, 45, 9],
    ["相同端点", 0, 0, 4], ["终点是圆", 90, 0, 1],
  ];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="两端的协方差">
      ${presets.map(([name]) => `<button type="button">${name}</button>`).join("")}
    </div>
    <div class="f01-panel">
      <label>时刻 t <input type="range" min="0" max="1" step=".01" value=".5"><output></output></label>
      <label>起点长轴 <input type="range" min="0" max="180" value="90"><output></output></label>
      <label>终点长轴 <input type="range" min="0" max="180" value="0"><output></output></label>
      <label>终点大方差 <input type="range" min="1" max="9" step=".25" value="4"><output></output></label>
    </div>
    <div class="f01-hint">起点 P 用蓝色长虚线，终点 Q 用橙色短虚线。起点大方差为 4，两端小方差均为 1。</div>
    <div class="planes"></div>
    <div class="f01-status" role="status"></div>`;
  const inputs = [...host.querySelectorAll("input")], outputs = host.querySelectorAll("output");
  const buttons = host.querySelectorAll("button");
  const axes = (a, b, angle) => {
    const c = Math.cos(angle), s = Math.sin(angle), z = c*s*(a-b);
    return [c*c*a + s*s*b, z, z, c*c*b + s*s*a];
  };
  const det = M => M[0]*M[3] - M[1]*M[2];
  function spectrum(M) {
    const [a,b,,d] = M;
    const high = (a+d+Math.hypot(a-d,2*b))/2;
    return [high, det(M)/high, Math.atan2(2*b, a-d)/2];
  }
  function power(M, t) {
    const [a,b,theta] = spectrum(M);
    return axes(a**t,b**t,theta);
  }
  function sandwich(A,B) {
    const C = MM.multiply(MM.multiply(A,B),A);
    C[1] = C[2] = (C[1]+C[2])/2;
    return C;
  }
  function interpolate(P,Q,t) {
    const B = sandwich(power(P,-.5),Q);
    const [u,v] = spectrum(B);
    return {
      line: P.map((p,i) => (1-t)*p + t*Q[i]),
      arc: sandwich(power(P,.5),power(B,t)),
      distance: Math.hypot(Math.log(u),Math.log(v)),
    };
  }
  const num = MM.number, layer = host.querySelector(".planes");
  const charts = ["直线插值","仿射不变插值"].map(name => {
    const plot = MM.plane(layer,name,name + "所得协方差椭圆与两个端点");
    plot.setGrid([1,0,0,1]);
    // 两端椭圆恰好常在 ±1 和 ±2 处经过坐标轴，将刻度移到图框边缘。
    plot.root.querySelectorAll(".tick").forEach(label => {
      if (label.getAttribute("text-anchor")==="middle") label.setAttribute("y",171);
      else {
        label.setAttribute("text-anchor","middle");
        label.setAttribute("x",-165);
      }
      label.style.fontSize="15px";
    });
    const ellipse = (color, dash, width) => MM.svg("ellipse", {
      stroke:color, "stroke-width":width, "stroke-dasharray":dash, fill:"none",
    },plot.root);
    const current = ellipse("var(--g)","none",3.6);
    current.setAttribute("fill","var(--g)");
    current.setAttribute("fill-opacity",.10);
    const start = ellipse("var(--c1)","10 6",2.2);
    const end = ellipse("var(--c2)","3 4",2.3);
    const draw = (shape,M) => {
      const [u,v,theta] = spectrum(M);
      shape.setAttribute("rx",MM.UNIT*Math.sqrt(u));
      shape.setAttribute("ry",MM.UNIT*Math.sqrt(v));
      shape.setAttribute("transform",`rotate(${-theta*180/Math.PI})`);
    };
    const out = document.createElement("div");
    out.className = "f01-result";
    out.innerHTML = `<div class="matrix two" aria-label="当前协方差">${"<span></span>".repeat(4)}</div><div></div>`;
    plot.root.after(out);
    return (P,Q,Y,distance) => {
      draw(start,P); draw(end,Q); draw(current,Y);
      out.querySelectorAll("span").forEach((e,i) => e.textContent = num(Y[i]));
      out.lastChild.innerHTML = `面积 ${num(Math.sqrt(det(Y)),4)}π<br>两端距离 ${num(distance,5)}`;
    };
  });
  function update() {
    const [t,p,q,k] = inputs.map(el => +el.value);
    const P = axes(4,1,p*Math.PI/180), Q = axes(k,1,q*Math.PI/180);
    const {line, arc, distance} = interpolate(P,Q,t);
    charts[0](P,Q,line,Math.hypot(...P.map((u,i) => u-Q[i])));
    charts[1](P,Q,arc,distance);
    outputs.forEach((el,i) => el.textContent = [num(t),p+"°",q+"°",num(k)][i]);
    buttons.forEach((el,i) => el.setAttribute("aria-pressed", presets[i].slice(1).every((v,j) => v === +inputs[j+1].value)));
    const ratio = Math.sqrt(det(line)/det(arc));
    const tip = distance < 1e-10 ? "两只椭圆相同，移动时刻也没有变化。" :
      t === 0 || t === 1 ? "在端点两条路径重合。试着把时刻移到中间。" :
      k === 1 ? "终点是圆，转动终点长轴不会改变它。" :
      k === 4 ? "端点面积相同，仿射不变路径上的面积恒为 2π。" :
      "仿射不变路径上的面积是两端面积的加权几何平均。";
    host.querySelector(".f01-status").textContent = `直线插值面积 ÷ 仿射不变插值面积 = ${num(ratio,5)}。${tip}`;
  }
  inputs.forEach(el => el.addEventListener("input",update));
  buttons.forEach((el,i) => el.addEventListener("click", () => {
    inputs.forEach((input,j) => input.value = j === 0 ? .5 : presets[i][j]);
    update();
  }));
  update();
});
