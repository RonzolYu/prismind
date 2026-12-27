// F11　参数半平面的两个坐标按相同尺度绘制。密度小图以各自旧均值为原点。
MM.widget("f-fisher-ellipse", host => {
  const presets = [
    ["均值同移", .5, 2, .25, 0], ["尺度增大", .5, 2, 0, .25],
    ["尺度减小", .5, 2, 0, -.25], ["小步核对", .5, 2, .1, .05],
    ["零位移", .5, 2, 0, 0]
  ];
  const names = ["A", "B"], colors = ["var(--c1)", "var(--c2)"];
  const fields = [["A 标准差", .5, 2.4], ["B 标准差", .5, 2.4],
    ["均值改变量", -.5, .5], ["尺度改变量", -.4, .5]];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="两台仪器的校准方案">
      ${presets.map(p => `<button type="button">${p[0]}</button>`).join("")}
    </div>
    <div class="f11-panels">
      <figure>
        <figcaption>参数半平面 · 椭圆上 Fisher 长度为 0.5</figcaption>
        <svg viewBox="0 0 360 246" role="group" aria-label="横轴为均值，纵轴为标准差，两支箭头表示同一位移"></svg>
      </figure>
      <div class="f11-controls">
        <div class="f11-hint">上下拖动圆点，或调节标准差。两支箭头共用下方的改变量。</div>
        ${fields.map(([label, min, max], i) =>
          `<label>${label}<input type="range" min="${min}" max="${max}" step=".05" value="${presets[0][i+1]}"><output></output></label>`
        ).join("")}
      </div>
    </div>
    <div class="f11-key">概率密度 · 虚线为校准前，实线为校准后。横轴是读数减去原均值，两图纵轴刻度相同。</div>
    <div class="f11-panels">
      ${names.map(n => `<figure>
        <figcaption></figcaption>
        <svg viewBox="0 0 320 112" role="img" aria-label="仪器 ${n} 校准前后两条概率密度曲线"></svg>
        <dl><div><dt>Fisher 长度</dt><dd></dd></div>
        <div><dt>KL 二阶预测</dt><dd></dd></div>
        <div><dt>精确 KL（旧到新）</dt><dd></dd></div></dl>
      </figure>`).join("")}
    </div>
    <div class="f11-info" role="status"></div>`;
  const [root, ...densities] = host.querySelectorAll("svg");
  const controls = [...host.querySelectorAll("input")], labels = host.querySelectorAll("output");
  const buttons = host.querySelectorAll("button"), values = host.querySelectorAll("dd");
  const { svg, number } = MM;
  function text(plot, x, y, t, anchor = "middle") {
    const label = svg("text", {x,y,"text-anchor":anchor}, plot);
    label.textContent = t;
    return label;
  }
  const path = (plot, d, stroke, width=1, dash="none") =>
    svg("path", {d,stroke,"stroke-width":width,"stroke-dasharray":dash,fill:"none"}, plot);
  const X = mu => 180+60*mu, Y = s => 216-60*s;
  for (let j=-2; j<=2; j++) {
    path(root, `M${X(j)} 20V216`, j ? "var(--grid)" : "var(--axis)", j ? 1 : 1.6);
    text(root, X(j), 236, number(j));
  }
  for (let j=1; j<=3; j++) {
    path(root, `M25 ${Y(j)}h310`, "var(--grid)");
    text(root, 17, Y(j)+5, j, "end");
  }
  path(root, "M25 216H335", "var(--axis)", 1.6);
  text(root, 180, 14, "σ");
  text(root, 348, 221, "μ");
  const plots = densities.map((density, i) => {
    const cx=X(i ? 1.25 : -1.25), color=colors[i];
    text(root, cx, 14, names[i]);
    path(root, `M${cx} 20V216`, "var(--axis)", 1, "3 5");
    const ellipse = svg("ellipse", {cx,stroke:color,fill:color,"fill-opacity":.11,"stroke-width":2}, root);
    const grip = svg("g", {class:"f11-grip", tabindex:0, role:"slider", "aria-label":names[i]+" 标准差",
      "aria-valuemin":.5, "aria-valuemax":2.4, "aria-orientation":"vertical"},root);
    svg("circle", {r:21,fill:"transparent"},grip);
    svg("circle", {r:6,fill:color,stroke:"var(--surface)","stroke-width":1.5},grip);
    const arrow = svg("path", {fill:"var(--ink)", "pointer-events":"none"},root);
    const setSigma = s => {
      controls[i].value = Math.round(s*20)/20;
      draw();
    };
    grip.addEventListener("pointerdown", e => grip.setPointerCapture(e.pointerId));
    grip.addEventListener("pointermove", e => {
      if (!grip.hasPointerCapture(e.pointerId)) return;
      const p = new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse());
      setSigma((216-p.y)/60);
    });
    grip.addEventListener("keydown", e => {
      const s = +controls[i].value;
      const target = {ArrowUp:s+.05, ArrowRight:s+.05, ArrowDown:s-.05, ArrowLeft:s-.05, Home:.5, End:2.4}[e.key];
      if (target===undefined) return;
      e.preventDefault();
      setSigma(target);
    });
    path(density, "M40 12H308", "var(--grid)");
    path(density, "M40 88H308M174 12V88", "var(--axis)");
    const top = text(density, 35, 17, "", "end");
    [-4,0,4].forEach(k => text(density, 174+33.5*k, 105, number(k)));
    const after = path(density, "", color, 2.7);
    const before = path(density, "", "var(--mut)", 1.8, "5 4");
    const cap = density.previousElementSibling;
    return (s, a, b, peak) => {
      const t=s+b, cy=Y(s), length=Math.hypot(a,Math.SQRT2*b)/s;
      const kl=Math.log(t/s)+(s*s+a*a)/(2*t*t)-.5;
      ellipse.setAttribute("cy",cy);
      ellipse.setAttribute("rx",30*s);
      ellipse.setAttribute("ry",30*s/Math.SQRT2);
      grip.setAttribute("transform",`translate(${cx} ${cy})`);
      grip.setAttribute("aria-valuenow",s);
      const d=60*Math.hypot(a,b), h=Math.min(d*.6,8);
      arrow.setAttribute("transform",`translate(${cx} ${cy}) rotate(${Math.atan2(-b,a)*180/Math.PI})`);
      arrow.setAttribute("d",d===0?"":`M0 -1.2H${d-h}V${-h*.6}L${d} 0L${d-h} ${h*.6}V1.2H0Z`);
      cap.textContent=`${names[i]}　σ 从 ${number(s)} 变为 ${number(t)}`;
      top.textContent=number(peak,2);
      function curve(mean, sigma) {
        return "M"+Array.from({length:321},(_,j)=>{
          const x=j/40-4, z=(x-mean)/sigma;
          const height=Math.exp(-z*z/2)/(Math.sqrt(2*Math.PI)*sigma);
          return [174+33.5*x, 88-76*height/peak];
        }).join("L");
      }
      before.setAttribute("d",curve(0,s));
      after.setAttribute("d",curve(a,t));
      [length, length*length/2, kl].forEach((x,j)=>values[3*i+j].textContent=number(x,8));
    };
  });
  function draw() {
    const current=controls.map(el=>+el.value);
    const [s1,s2,a,b]=current;
    const peak=1/(Math.sqrt(2*Math.PI)*(Math.min(s1,s2)+Math.min(0,b)));
    plots.forEach((paint,i)=>paint(current[i],a,b,peak));
    labels.forEach((el,i)=>el.textContent=number(current[i]));
    buttons.forEach((el,i)=>el.setAttribute("aria-pressed",current.every((v,k)=>presets[i][k+1]===v)));
    const summary = !a && !b ? "两台仪器都未移动，旧密度与新密度重合。" :
      s1===s2 ? "两台仪器的标准差相同，Fisher 长度与精确 KL 分别相等。" :
      `相同的参数步，${s1<s2?"A":"B"} 的 KL 二阶预测是 ${s1<s2?"B":"A"} 的 ${number((Math.max(s1,s2)/Math.min(s1,s2))**2,4)} 倍。`;
    host.querySelector(".f11-info").textContent = summary + (b>0 ? "新分布变宽，二阶预测偏大。" :
      b<0 ? "新分布变窄，二阶预测偏小。" : a ? "只改均值，二阶预测就是精确值。" : "");
  }
  buttons.forEach((el,i)=>el.addEventListener("click",()=>{
    controls.forEach((s,j)=>s.value=presets[i][j+1]);
    draw();
  }));
  controls.forEach(el=>el.addEventListener("input",draw));
  draw();
});
