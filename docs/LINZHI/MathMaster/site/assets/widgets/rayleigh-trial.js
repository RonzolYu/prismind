// D06：图像按横坐标采样，读数则用三项正弦的正交性或逐段精确积分。
MM.widget("rayleigh-trial", (host) => {
  const pi = Math.PI, lambda = pi*pi, r = Math.SQRT1_2;
  const cases = [
    ["第一模态", false, [r,1,r]],
    ["第二模态", false, [1,0,-1]],
    ["混入第三模态", false, [r,1/3,r]],
    ["帐篷", true, [.5,1,.5]],
    ["零函数", false, [0,0,0]]
  ];
  const buttons = labels => labels.map(text => `<button type="button">${text}</button>`).join("");
  host.innerHTML = `
    <div class="presets" role="group" aria-label="试探函数预设">${buttons(cases.map(row=>row[0]))}</div>
    <div class="dd-config">
      <div class="presets" role="group" aria-label="插值方式"><b>连接三个内点</b>${buttons(["三项正弦","分段直线"])}</div>
    </div>
    <div class="dd-screen dd-split">
      <figure>
        <div class="dd-keys"><span><i></i>试探函数</span><span><i class="dd-knot"></i>可拖动的点</span></div>
        <figcaption>上下拖动蓝点。也可用 Tab 选点，方向键调高度，按 0 归零。两端固定。</figcaption>
      </figure>
      <div>
        <div class="dd-score">
          <b></b>
          <div class="dd-line" aria-hidden="true"><i></i><i></i><i></i><b></b></div>
          <div class="dd-hint">圆点为当前商值。三条刻线依次为 π²、4π²、9π²，首条是下界。</div>
        </div>
        <div class="dd-equation"></div>
      </div>
    </div>
    <dl class="dd-values"><div><dt>能量 a(u,u)</dt><dd></dd></div><div><dt>质量 m(u,u)</dt><dd></dd></div>
      <div><dt>Rayleigh 商 R</dt><dd></dd></div><div><dt>R − π²</dt><dd></dd></div></dl>
    <div class="dd-message" aria-live="polite"><b></b><span></span></div>`;
  const [presets, interpolation] = host.querySelectorAll(".presets");
  const figure = host.querySelector("figure"), message = host.querySelector(".dd-message");
  const root = MM.svg("svg", { class:"dd-chart",viewBox:"0 0 400 270",role:"group","aria-label":"三个试探函数控制点" });
  figure.insertBefore(root,figure.querySelector("figcaption"));
  const X = x=>40+336*x, Y = y=>123-80*y;
  for (const y of [-1,-.5,0,.5,1]) {
    MM.svg("line",{x1:40,x2:376,y1:Y(y),y2:Y(y),stroke:y?"var(--line)":"var(--axis)"},root);
    MM.svg("text",{x:32,y:Y(y)+4,"text-anchor":"end"},root).textContent = MM.number(y);
  }
  const names = ["0","1/4","1/2","3/4","1"];
  names.forEach((name,i) => {
    const x=X(i/4);
    MM.svg("line",{x1:x,x2:x,y1:18,y2:228,stroke:i===0||i===4?"var(--axis)":"var(--line)"},root);
    MM.svg("text",{x,y:253,"text-anchor":"middle"},root).textContent = name;
  });
  const curve = MM.svg("polyline",{fill:"none",stroke:"var(--g)","stroke-linejoin":"round","stroke-width":3},root);
  [0,1].forEach(x => MM.svg("circle",{cx:X(x),cy:Y(0),r:4,fill:"var(--g)"},root));
  const marker = host.querySelector(".dd-line b");
  const position = ratio => (100*ratio/14)+"%";
  host.querySelectorAll(".dd-line i").forEach((bar,j) => bar.style.left=position((j+1)**2));
  let linear = false, heights = [...cases[0][2]];
  function measure(y, polygon) {
    let a = 0, m = 0;
    if (polygon) {
      const v = [0,...y,0], h = .25;
      for (let i = 0; i < 4; i++) {
        const p = v[i], q = v[i+1];
        a += (p-q)**2/h;
        m += h*(p*p+p*q+q*q)/3;
      }
      return {a,m,points:v.map((z,i)=>[i/4,z])};
    }
    const c = [1,2,3].map(j => y.reduce((s,z,i) => s+z*Math.sin(j*pi*(i+1)/4),0)/2);
    c.forEach((z,i) => { a += lambda*((i+1)*z)**2/2; m += z*z/2; });
    const points = Array.from({length:241},(_,i)=>{
      const x=i/240;
      return [x,c.reduce((s,z,j) => s+z*Math.sin((j+1)*pi*x),0)];
    });
    return {a,m,c,points};
  }
  const points = [0,1,2].map(i=>{
    const node=MM.svg("g",{class:"dd-grip",role:"slider",tabindex:0,"aria-orientation":"vertical",
      "aria-label":`x = ${names[i+1]} 处的高度`,"aria-valuemin":-1,"aria-valuemax":1},root);
    MM.svg("circle",{r:23,fill:"transparent"},node);
    MM.svg("circle",{r:8,fill:"var(--c1)",stroke:"var(--surface)","stroke-width":2.5},node);
    const change = value => {
      heights[i] = Math.max(-1,Math.min(1,Math.round(100*value)/100));
      draw();
    };
    node.addEventListener("pointerdown",e=>{
      if (!e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      node.focus({preventScroll:true});
      node.setPointerCapture(e.pointerId);
    });
    node.addEventListener("pointermove",e=>{
      if (!node.hasPointerCapture(e.pointerId)) return;
      const matrix = root.getScreenCTM();
      if (matrix) change((123-new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()).y)/80);
    });
    node.addEventListener("keydown",e=>{
      const step=e.shiftKey ? .01 : .05;
      const k=heights[i];
      const to={ArrowUp:k+step,ArrowRight:k+step,ArrowDown:k-step,ArrowLeft:k-step,Home:-1,End:1,"0":0};
      if (!Object.hasOwn(to,e.key)) return;
      e.preventDefault();
      change(to[e.key]);
    });
    return node;
  });
  const mark = (group,index) => group.querySelectorAll("button").forEach((button,i)=>button.setAttribute("aria-pressed",i===index));
  function draw() {
    mark(presets,cases.findIndex(([,kind,y])=>kind===linear && y.every((v,i)=>v===heights[i])));
    mark(interpolation,Number(linear));
    const f=measure(heights,linear);
    curve.setAttribute("points",f.points.map(([x,y])=>[X(x),Y(y)]).join(" "));
    points.forEach((node,i)=>{
      node.setAttribute("transform",`translate(${X((i+1)/4)} ${Y(heights[i])})`);
      node.setAttribute("aria-valuenow",heights[i]);
      node.setAttribute("aria-valuetext",MM.number(heights[i],4));
    });
    const list = arr => arr.map(z=>MM.number(z,4)).join("，");
    host.querySelector(".dd-equation").textContent=`内点高度约为 (${list(heights)})。`+
      (linear ? "逐段积分，计入每段斜率。" : `正弦系数约为 (${list(f.c)})。`);
    const empty = f.m===0;
    const score = empty ? null : f.a/f.m;
    const format=v=>v===null?"未定义":MM.number(v,6);
    [f.a,f.m,score,empty?null:score-lambda].forEach((v,i)=>host.querySelectorAll("dd")[i].textContent=format(v));
    marker.hidden=empty;
    if (!empty) marker.style.left=position(score/lambda);
    host.querySelector(".dd-score > b").textContent=empty ? "R 未定义" : `R ≈ ${MM.number(score/lambda,5)} × π²`;
    message.classList.toggle("dd-invalid",empty);
    const first = !empty && Math.abs(score-lambda)<1e-11;
    const orthogonal = Math.abs(heights[1]+r*(heights[0]+heights[2]))<1e-12;
    const [heading,note] = empty ? ["分母为零","把任一点拖离横轴，再计算商值。零函数不参与最小化。"] :
      first ? ["达到下界 π²","当前曲线是 sin(πx) 的非零倍数。只改变整体振幅，能量与质量按相同比例变化。"] :
      orthogonal ? ["与第一模态正交，R ≥ 4π²","第一方向的分量消失了。第二模态给出这个限制下能达到的最小商值。"] :
      linear ? ["折线也有有限能量","每段斜率的平方都贡献能量。固定这些内点，试试改用正弦连接，比较两次商值。"] :
      ["含有高频分量，R > π²","第二、第三项对能量的权重分别是第一项的 4 倍和 9 倍。试试让两侧同高，再调整中点。"];
    message.querySelector("b").textContent=heading;
    message.querySelector("span").textContent=note;
  }
  presets.querySelectorAll("button").forEach((button,i)=>button.addEventListener("click",()=>{
    linear=cases[i][1]; heights=[...cases[i][2]]; draw();
  }));
  interpolation.querySelectorAll("button").forEach((button,i)=>button.addEventListener("click",()=>{
    linear=Boolean(i); draw();
  }));
  draw();
});
