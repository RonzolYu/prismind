// C14：对每条直边取 atan2(叉积, 点积) 求连续幅角变化，两端及自动闭合边均检查。
MM.widget("winding", (host) => {
  const presets = [
    ["逆时针一圈", 1, 108, 0], ["顺时针一圈", -1, 108, 0],
    ["绕两圈", 2, 99, 0], ["不围原点", 1, 54, 93], ["穿过原点", 0, 0, 0]
  ];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="闭曲线预设">${presets.map(([name]) => `<button type="button">${name}</button>`).join("")}</div>
    <div class="cg-panels">
      <div></div>
      <div>
        <div class="cg-key"><span><i class="cg-green"></i>路径与方向</span><span><i class="cg-dash"></i>闭合边</span>
          <span><i class="cg-red"></i>原点 / 问题边</span><span><i class="cg-blue"></i>键盘光标</span></div>
        <dl class="cg-numbers"><div><dt>绕数</dt><dd></dd></div><div><dt>∮ dθ</dt><dd></dd></div></dl>
        <div class="cg-help">按住鼠标或手指画一条曲线，松开后自动连回起点。键盘操作请先清空，用 Tab 选中画板，方向键移动光标，空格加点，回车闭合。</div>
        <div class="cg-tools"><button type="button" class="outline">撤销一点</button>
          <button type="button" class="outline">闭合</button><button type="button" class="outline">清空</button></div>
      </div>
    </div>
    <div class="cg-explain" aria-live="polite"></div>`;
  const buttons = host.querySelectorAll(".presets button"), [undo, close, clear] = host.querySelectorAll(".cg-tools button");
  const [turns, integral] = host.querySelectorAll("dd"), msg = host.querySelector(".cg-explain");
  const root = MM.svg("svg", { class:"cg-stage cg-draw", viewBox:"0 0 360 360", tabindex:0, role:"group",
    "aria-label":"闭曲线画板。方向键移动光标，空格添加顶点，回车闭合，退格撤销，Esc 清空。" }, host.querySelector(".cg-panels > div"));
  const layer = MM.svg("g", { transform:"translate(180 180) scale(1 -1)" }, root);
  for (let i=-4; i<=4; i++) {
    const t = 40*i;
    MM.svg("path", { d:`M-172 ${t}H172 M${t} -172V172`, stroke: i ? "var(--line)" : "var(--axis)" }, layer);
  }
  const stroke = MM.svg("polyline", { fill:"none", stroke:"var(--g)", "stroke-width":3, "stroke-linejoin":"round" }, layer);
  const segment = MM.svg("polyline", { fill:"none", stroke:"var(--axis)", "stroke-dasharray":"5 4", "stroke-width":2.4 }, layer);
  const arrows = MM.svg("g", { fill:"var(--g)" }, layer);
  const problem = MM.svg("polyline", { fill:"none", stroke:"var(--c2)", "stroke-width":4 }, layer);
  const first = MM.svg("circle", { r:4, fill:"var(--g)", stroke:"var(--surface)", "stroke-width":1.5 }, layer);
  MM.svg("circle", { cx:0, cy:0, r:5, stroke:"var(--c2)", fill:"var(--surface)", "stroke-width":2.5 }, layer);
  const cursor = MM.svg("path", { d:"M-9 0H9 M0 -9V9", fill:"none", stroke:"var(--c1)", "stroke-width":2.6 }, layer);
  let path = [], pen = [100, 0], pointer = null, done = false, chosen = -1;
  const clamp = t => Math.max(-168, Math.min(168, t));
  const difference = (a,b) => [a[0]-b[0], a[1]-b[1]];
  const length = a => Math.hypot(...a);
  // 以画板单位为尺度。数学上只有穿过原点才无定义，过近则单列数值警示。
  function measure(pts) {
    let angle = 0, nearest = Infinity, edge = null;
    for (let i=0; i<pts.length; i++) {
      const a = pts[i], b = pts[(i+1)%pts.length];
      const [dx,dy] = difference(b,a), norm2 = dx*dx+dy*dy;
      const t = norm2 ? Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/norm2)) : 0;
      const dist = Math.hypot(a[0]+t*dx, a[1]+t*dy);
      if (dist < nearest) { nearest = dist; edge = [a,b]; }
      angle += Math.atan2(a[0]*b[1] - a[1]*b[0], a[0]*b[0] + a[1]*b[1]);
    }
    const n = Math.round(angle / (2*Math.PI));
    const ref = pts.length && pts.find(v => length(difference(v,pts[0])) > 1e-8);
    const flat = !ref || pts.every(v => {
      const [a,b] = difference(ref,pts[0]), [x,y] = difference(v,pts[0]);
      return Math.abs(a*y-b*x) <= 1e-8 * Math.hypot(a,b);
    });
    return { angle, n, nearest, edge, flat };
  }
  function drawCursor() {
    cursor.setAttribute("transform", `translate(${pen.join(" ")})`);
    cursor.style.display = pointer === null && !done ? "" : "none";
    root.setAttribute("aria-label", `闭曲线画板。已取 ${path.length} 点，光标 (${Math.round(pen[0])}, ${Math.round(pen[1])})。方向键移动，空格加点，回车闭合。`);
  }
  function draw() {
    drawCursor();
    buttons.forEach((b,i) => b.setAttribute("aria-pressed", chosen === i));
    undo.disabled = !path.length; close.disabled = done || path.length < 3;
    stroke.setAttribute("points", path.join(" "));
    segment.setAttribute("points", path.length > 1 ? [path.at(-1),path[0]].join(" ") : "");
    first.style.display = path.length ? "" : "none";
    if (path.length) { first.setAttribute("cx", path[0][0]); first.setAttribute("cy", path[0][1]); }
    arrows.replaceChildren();
    let distance = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i-1], b = path[i], [x,y] = difference(b,a), len = Math.hypot(x,y);
      if (!len) continue;
      distance += len;
      if (distance < 50) continue;
      const u = x/len, v = y/len, p = (a[0]+b[0])/2, q = (a[1]+b[1])/2;
      MM.svg("polygon", { points:[[p+7*u,q+7*v],[p-6*u-5*v,q-6*v+5*u],[p-6*u+5*v,q-6*v-5*u]].join(" ") }, arrows);
      distance = 0;
    }
    const { angle, n, nearest, edge, flat } = measure(path);
    turns.textContent = integral.textContent = "—";
    const warning = nearest < 2;
    msg.classList.toggle("cg-warn", warning);
    problem.setAttribute("points", warning ? edge.join(" ") : "");
    if (nearest < 1e-7) {
      msg.textContent = "曲线或闭合边经过原点，dθ 在那里没有定义，不能给出绕数。请换一条路径。"; return;
    }
    if (warning) {
      msg.textContent = "路径离原点不足 2 个画板单位。当前采样无法可靠判断从哪一侧绕过，请把线画得离孔远些。"; return;
    }
    if (path.length < 3) {
      msg.textContent = "在网格上画线，至少取三个点。画线过程中按虚线闭合预览，松开后确认。"; return;
    }
    if (Math.abs(angle-2*Math.PI*n) > 1e-6) {
      msg.textContent = "累计角度未通过闭合检查，请重新画线。"; return;
    }
    turns.textContent = n > 0 ? `+${n}` : MM.number(n);
    integral.textContent = n ? `${2*n}π ≈ ${MM.number(2*Math.PI*n,3)}` : "0";
    const why = flat ? "曲线退化成点或沿直线往返，没有净绕行。" :
      n === 0 ? "总转角为零。路径可能没有包围原点，也可能有方向相反的绕行互相抵消。" :
      `净绕行 ${Math.abs(n)} 圈，方向为${n>0?"逆":"顺"}时针。`;
    msg.textContent = (done ? "已经闭合。" : "按直线补回起点预览。") + why;
  }
  function preset(i) {
    const [,n,r,c] = presets[i]; chosen = i; done = true;
    path = n ? Array.from({length: Math.abs(n)*120+1}, (_,j) => {
      const t = j*Math.sign(n)*Math.PI/60, radius = n === 2 ? r+18*Math.cos(t/2) : r;
      return [c+radius*Math.cos(t), radius*Math.sin(t)];
    }) : [[-106,0],[106,0],[0,118]];
    draw();
  }
  const reset = () => { chosen = -1; path = []; pen = [100,0]; done = false; draw(); };
  const add = () => { if (!path.length || length(difference(path.at(-1),pen)) > 1e-8) path.push([...pen]); };
  const finish = () => { done = path.length >= 3; draw(); };
  function sample(e,force) {
    const p = new DOMPoint(e.clientX,e.clientY).matrixTransform(layer.getScreenCTM().inverse());
    pen = [clamp(p.x),clamp(p.y)];
    if (force || !path.length || length(difference(path.at(-1),pen)) >= 2) { add(); draw(); }
  }
  root.addEventListener("pointerdown", e => {
    if (pointer !== null || e.button !== 0) return;
    pointer = e.pointerId; root.setPointerCapture(pointer);
    root.focus({preventScroll:true}); chosen = -1; done = false; path = []; sample(e,true);
  });
  root.addEventListener("pointermove", e => { if (e.pointerId === pointer) sample(e,false); });
  root.addEventListener("pointerup", e => {
    if (pointer !== e.pointerId) return;
    sample(e,true); pointer = null; finish();
  });
  root.addEventListener("lostpointercapture", e => { if (pointer === e.pointerId) { pointer = null; draw(); } });
  function pop() { chosen = -1; done = false; path.pop(); pen = path.at(-1) || [100,0]; draw(); }
  root.addEventListener("keydown", e => {
    if (pointer !== null) return;
    const dir = { ArrowUp:[0,1], ArrowDown:[0,-1], ArrowLeft:[-1,0], ArrowRight:[1,0] }[e.key];
    if (dir || e.key === " ") {
      if (done) reset();
      if (dir) { pen = pen.map((v,i) => clamp(v+dir[i]*(e.shiftKey?2:20))); drawCursor(); }
      else { add(); draw(); }
    } else if (e.key === "Escape") reset();
    else if (e.key === "Enter") finish();
    else if (e.key === "Backspace") pop();
    else return;
    e.preventDefault();
  });
  buttons.forEach((b,i) => b.addEventListener("click", () => preset(i)));
  undo.addEventListener("click", pop); close.addEventListener("click", finish);
  clear.addEventListener("click", () => { reset(); root.focus({preventScroll:true}); });
  preset(0);
});
