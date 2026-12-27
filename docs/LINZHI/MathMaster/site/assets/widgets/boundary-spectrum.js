// D05：α = L√λ。Robin 相位方程没有正切极点，β = 0 时直接用 Neumann 谱。
MM.widget("boundary-spectrum", (host) => {
  const pi = Math.PI;
  const types = ["Dirichlet", "Neumann", "Robin", "周期"];
  const lengths = [1, 2, pi], names = ["1", "2", "π"];
  const buttons = labels => labels.map(text => `<button type="button">${text}</button>`).join("");
  host.innerHTML = `
    <div class="presets" role="group" aria-label="选择边界条件">${buttons(types)}</div>
    <div class="dd-config">
      <div class="presets" role="group" aria-label="区间长度"><b>长度 L</b>${buttons(names)}</div>
      <label class="dd-slider" hidden>Robin 系数 β <input type="range" min="0" max="10" step="0.1" value="1"><output></output></label>
    </div>
    <div class="dd-screen dd-split">
      <figure>
        <div class="dd-keys"><span><i></i>所选特征函数</span><span><i class="dd-slope"></i>端点切线</span>
          <span hidden><i class="dd-other"></i>同一特征值的另一方向</span></div>
        <figcaption></figcaption>
      </figure>
      <div><b>前 7 项 · 按重数排列</b><div class="dd-hint">选一行查看对应的特征函数</div>
        <div class="dd-ranking" role="group" aria-label="选择特征值"></div></div>
    </div>
    <dl class="dd-values"><div><dt>λ</dt><dd></dd></div><div><dt>u(0)，u(L)</dt><dd></dd></div>
      <div><dt>u′(0)，u′(L)</dt><dd></dd></div><div><dt>重数</dt><dd></dd></div></dl>
    <div class="dd-message" aria-live="polite"><b></b><span></span></div>`;
  const figure = host.querySelector("figure"), caption = host.querySelector("figcaption");
  const root = MM.svg("svg", { class: "dd-chart", viewBox: "0 0 420 258", role: "img", "aria-label": "区间上的特征函数及两端切线" });
  figure.insertBefore(root, caption);
  const [typeGroup, lengthGroup] = host.querySelectorAll(".presets");
  const label = host.querySelector(".dd-slider"), input = label.querySelector("input");
  const readouts = host.querySelectorAll("dd");
  const explain = host.querySelector(".dd-message");
  let type = 0, lengthIndex = 0, selected = 0;
  const spectrum = host.querySelector(".dd-ranking");
  const rows = Array.from({ length: 7 }, (_,j) => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `${j+1}<span><i></i></span><b></b>`;
    b.addEventListener("click", () => { selected = j; draw(); });
    spectrum.append(b);
    return b;
  });
  function mode(type, index, L, beta) {
    let alpha, phase = 0, double = false;
    if (type === 0) {
      alpha = (index+1)*pi;
      phase = pi/2;
    } else if (type === 1 || (type === 2 && beta === 0)) {
      alpha = index*pi;
    } else if (type === 2) {
      let lo = index*pi, hi = (index+1)*pi;
      for (let n = 0; n < 56; n++) {
        const mid = (lo+hi)/2;
        if (mid-index*pi-2*Math.atan(beta*L/mid) < 0) lo = mid;
        else hi = mid;
      }
      alpha = (lo+hi)/2;
      phase = Math.atan(beta*L/alpha);
    } else {
      alpha = 2*pi*Math.ceil(index/2);
      double = index > 0;
      if (double && index % 2 === 0) phase = pi/2;
    }
    const k = alpha/L;
    const value = t => Math.cos(alpha*t-phase);
    const deriv = t => -k*Math.sin(alpha*t-phase);
    const partner = double ? t => Math.cos(alpha*t-(phase ? 0 : pi/2)) : null;
    return { k, alpha, phase, value, deriv, partner, eigenvalue: k*k };
  }
  const X = t => 43+346*t, Y = y => 120-85*y;
  function plot(row, L) {
    root.replaceChildren();
    const tag = (x,y,text,anchor = "middle") => {
      MM.svg("text", { x,y,"text-anchor":anchor }, root).textContent = text;
    };
    for (const t of [0,.25,.5,.75,1]) {
      MM.svg("line", { x1:X(t),y1:11,x2:X(t),y2:228,stroke:t===0||t===1?"var(--axis)":"var(--line)" }, root);
    }
    ["0","L/4","L/2","3L/4","L"].forEach((t,i) => tag(X(i/4),248,t));
    for (const y of [-1,-.5,0,.5,1]) {
      MM.svg("line", { x1:43,x2:389,y1:Y(y),y2:Y(y),stroke:y?"var(--line)":"var(--axis)" },root);
      tag(35,Y(y)+5,MM.number(y),"end");
    }
    const trace = (fn,color,dash) => MM.svg("polyline", {
      points: Array.from({length:361},(_,i) => [X(i/360),Y(fn(i/360))]).join(" "),
      stroke:color,fill:"none","stroke-width":dash?2.1:3,"stroke-dasharray":dash?"5 5":"none","stroke-linejoin":"round"
    },root);
    if (row.partner) trace(row.partner,"var(--c1)",true);
    trace(row.value,"var(--g)",false);
    for (const t of [0,1]) {
      const x=X(t), y=Y(row.value(t)), slope=-85*L*row.deriv(t)/346;
      const dx=23/Math.hypot(1,slope);
      MM.svg("line", { x1:x-dx, y1:y-dx*slope, x2:x+dx, y2:y+dx*slope, stroke:"var(--c2)", "stroke-width":3, "stroke-linecap":"round" },root);
      MM.svg("circle", { cx:x, cy:y, r:4.5, stroke:"var(--surface)", "stroke-width":1.5, fill:"var(--g)" },root);
    }
  }
  const mark = (group, k) => group.querySelectorAll("button").forEach((b,i) => b.setAttribute("aria-pressed",i===k));
  function draw() {
    const L = lengths[lengthIndex], beta = Number(input.value);
    label.hidden = type !== 2;
    label.querySelector("output").textContent = beta.toFixed(1);
    mark(typeGroup,type); mark(lengthGroup,lengthIndex);
    const list = rows.map((_,i) => mode(type,i,L,beta));
    const row = list[selected];
    rows.forEach((button,i) => {
      const n = list[i].eigenvalue;
      button.querySelector("b").textContent = MM.number(n,3);
      button.querySelector("i").style.width = 100*n/((7*pi/L)**2) + "%";
      button.setAttribute("aria-pressed", i===selected);
      button.setAttribute("aria-label",`第 ${i+1} 项，特征值 ${MM.number(n,3)}${list[i].partner?"，二重":""}`);
    });
    plot(row,L);
    host.querySelector(".dd-keys span:last-child").hidden = !row.partner;
    const trig = row.phase === pi/2 ? "sin" : "cos";
    const formula = !row.k ? "u(x) = 1" : type === 2 && beta > 0 ?
      `u(x) ≈ cos(${MM.number(row.k,4)}x − ${MM.number(row.phase,4)})` :
      `u(x) = ${trig}(${Math.round(row.alpha/pi) || ""}πx/L)`.replace("(1π","(π");
    caption.textContent = `${formula}。横轴按 L 的比例标记，振幅取 1。`;
    const pair = fn => [0,1].map(t => MM.number(fn(t),4)).join("，");
    [MM.number(row.eigenvalue,5),pair(row.value),pair(row.deriv),row.partner ? 2 : 1].forEach((v,i) => readouts[i].textContent = v);
    explain.querySelector("b").textContent = [
      "u(0) = u(L) = 0", "u′(0) = u′(L) = 0",
      "−u′(0) + βu(0) = 0，u′(L) + βu(L) = 0",
      "u(0) = u(L)，u′(0) = u′(L)"
    ][type];
    explain.querySelector("span").textContent = type === 0 ? "两端函数值固定为零。非零常数无法满足边界条件，所以最低特征值为正。" :
      type === 1 || (type === 2 && beta === 0) ? (type===2 ? "β = 0，Robin 退化为 Neumann。" : "") + "端点切线水平，第 1 项是常数零模态。" :
      type === 2 ? "左端外法向朝左，右端朝右。提高 β 会抬高谱值，两个端点的函数值逐渐趋向零。" :
      row.partner ? "此正特征值有两个线性无关的实方向。切换对应两行，实线和虚线互换。" : "周期边界保留常数零模态。其余每个正特征值都占两行。";
  }
  typeGroup.querySelectorAll("button").forEach((b,i) => b.addEventListener("click", () => { type=i; draw(); }));
  lengthGroup.querySelectorAll("button").forEach((b,i) => b.addEventListener("click", () => { lengthIndex=i; draw(); }));
  input.addEventListener("input",draw);
  draw();
});
