// F03：两次变换的作用次序。实测走矩阵乘法，预测独立计算李括号。
MM.widget("f-lie-order", host => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="选择生成元">
      <button type="button">横剪与竖剪</button>
      <button type="button">旋转与横剪</button>
      <button type="button">两次横剪</button>
    </div>
    <div class="f03-grid">
      <div class="f03-plot"></div>
      <div class="f03-panel">
        <div class="f03-fields">
          <label>系数 a<input type="range" min="-1" max="1" step=".1" value=".8"><output></output></label>
          <label>系数 b<input type="range" min="-1" max="1" step=".1" value=".6"><output></output></label>
          <label>步长 h<input type="range" min="0" max="1" step=".025" value="1"><output></output></label>
        </div>
        <div class="presets" role="group" aria-label="步长和系数预设">
          <button type="button">半步</button><button type="button">a = b = 0.1</button><button type="button">复原</button>
        </div>
        <div class="f03-route"><i></i><span></span><b></b></div>
        <div class="f03-route"><i></i><span></span><b></b></div>
        <div class="f03-info" role="status"></div>
      </div>
    </div>
    <div class="f03-key">灰框是单位方形。折线依次连起顶点 q、第一步和第二步的像，彩色外框是最终的像。绿色线段连接两个终点。</div>`;
  const buttons = [...host.querySelectorAll("button")];
  const controls = [...host.querySelectorAll("input")], labels = host.querySelectorAll("output");
  const routes = host.querySelectorAll(".f03-route");
  const panel = host.querySelector(".f03-info");
  const { root, setGrid } = MM.plane(host.querySelector(".f03-plot"), "同一个顶点 q = (1, 1) · 两种次序", "单位方形在两次线性变换下的像");
  const I = [1,0,0,1], H = [0,1,0,0], V = [0,0,1,0], J = [0,-1,1,0];
  const q = [1,1], corners = [[0,0],[1,0],q,[0,1]];
  const scale = (k, a) => a.map(x => x*k);
  const sub = (a,b) => a.map((x,i) => x-b[i]);
  const fmt = v => MM.number(v, 7);
  const vec = v => "("+v.map(fmt).join(", ")+")";
  const { path, apply, multiply, svg, UNIT } = MM;
  const frame = M => path(corners.map(x => apply(M,x)))+"Z";
  root.setAttribute("viewBox","-115 -170 285 285");
  setGrid(I);
  svg("path", {d:frame(I), stroke:"var(--mut)", fill:"none", "stroke-dasharray":"3 4", "stroke-width":1.8}, root);
  const shapes = svg("g",{},root);
  const tracks = svg("g",{},root);
  const gap = svg("path",{stroke:"var(--g)", "stroke-width":3},root);
  const ends = svg("g",{},root);
  const paint = ["var(--c1)","var(--c2)"].map((c,i) => {
    const shape = svg("path",{stroke:c,fill:c,"fill-opacity":.09,"stroke-width":1.7},shapes);
    const line = svg("path",{stroke:c,fill:"none","stroke-width":3,"stroke-dasharray":i?"7 4":"none"},tracks);
    const first = svg("circle",{r:4,stroke:c,"stroke-width":2,fill:"var(--surface)"},tracks);
    const last = svg("path",{d:i?"M0 -6L6 0L0 6L-6 0Z":"M-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0",
      fill:c,stroke:"var(--surface)","stroke-width":1.4},ends);
    return (M, N, name) => {
      const P = multiply(N,M), mid = apply(M,q), end = apply(P,q);
      shape.setAttribute("d",frame(P));
      line.setAttribute("d",path([q,mid,end]));
      first.setAttribute("cx",mid[0]*UNIT); first.setAttribute("cy",-mid[1]*UNIT);
      last.setAttribute("transform",`translate(${end[0]*UNIT} ${-end[1]*UNIT})`);
      routes[i].querySelector("span").textContent = name;
      routes[i].querySelector("b").textContent = MM.vector(end);
      return end;
    };
  });
  svg("text",{x:UNIT-15,y:-UNIT+15},root).textContent="q";
  let mode = 0;
  function render() {
    const [a,b,h] = controls.map((el,i) => {
      const value = Number(el.value);
      labels[i].textContent = fmt(value);
      return value;
    });
    const X = mode===1?J:H, Y = mode===0?V:H;
    const A = scale(a,X), B = scale(b,Y);
    const bracket = sub(multiply(A,B),multiply(B,A));
    const exp = (M,k) => M===J ? [Math.cos(k),-Math.sin(k),Math.sin(k),Math.cos(k)] : I.map((v,i) => v+k*M[i]);
    const U = exp(X,h*a), W = exp(Y,h*b);
    const one = mode===1 ? "旋转" : "横剪", two = mode===0 ? "竖剪" : "横剪";
    const blue = paint[0](W,U,`${two} b → ${one} a`);
    const orange = paint[1](U,W,`${one} a → ${two} b`);
    gap.setAttribute("d",path([blue,orange]));
    const delta = sub(blue,orange), predict = scale(h*h,apply(bracket,q));
    const dist = Math.hypot(...delta);
    const note = bracket[0]===0?"两生成元交换，终点重合。":h===0?"零步长，两条路线都停在 q。":
      mode===1?"旋转角为 ha 弧度。减小步长，比较实际差与二阶预测。":"两生成元平方为零，二阶预测精确。";
    panel.innerHTML = `<div>[A, B] = diag${vec([bracket[0],bracket[3]])}</div>
      <div>蓝减橙　${vec(delta)}</div><div>h²[A, B]q　${vec(predict)}</div>
      <div>终点距离　<b>${fmt(dist)}</b></div>
      <div>BCH 二阶项首元　${fmt(h*h*bracket[0]/2)}</div><div>${note}</div>`;
    buttons.slice(0,3).forEach((el,i) => el.setAttribute("aria-pressed",String(i===mode)));
  }
  buttons.forEach((el,i) => el.addEventListener("click",() => {
    if (i<3) mode=i;
    else if (i===3) controls[2].value=.5;
    else {
      mode=0;
      const preset=i===4?[.1,.1,1]:[.8,.6,1];
      controls.forEach((s,j) => s.value=preset[j]);
    }
    render();
  }));
  controls.forEach(s=>s.addEventListener("input",render));
  render();
});
