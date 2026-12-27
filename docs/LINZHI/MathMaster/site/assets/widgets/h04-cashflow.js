// H04 · 三个年度时点。金额取整数，利率读到 0.1 个百分点。
MM.widget("h04-cashflow", (host) => {
  const dates = ["今天", "第 1 年末", "第 2 年末"];
  const cases = [
    ["原设备", [-100, 60, 60], 10],
    ["期末清理费", [-100, 230, -132], 15],
    ["恰好相切", [-100, 220, -121], 10],
    ["无实根", [-100, 220, -122], 10],
    ["全部清零", [0, 0, 0], 0]
  ];

  // x = 1 + k。只保留正根，重根只记一次。null 表示恒等式。
  function irr([a, b, c]) {
    if (!a && !b) return c ? [] : null;
    const disc = b*b - 4*a*c;
    let xs;
    if (!a) xs = [-c/b];
    else if (disc < 0) xs = [];
    else if (!disc) xs = [-b/(2*a)];
    else {
      const q = -(b + (b < 0 ? -1 : 1)*Math.sqrt(disc))/2;
      xs = [q/a, c/q];
    }
    return xs.filter(x => x > 0).map(x => 100*(x-1)).sort((u,v) => u-v);
  }

  host.innerHTML = `
    <div class="presets" role="group" aria-label="现金流案例">
      ${cases.map(([name]) => `<button type="button">${name}</button>`).join("")}
    </div>
    <div class="h04-guide">上下拖动或按 ↑ ↓ 改金额，左右拖动或按 ← → 交换日期。也可输入 −250 到 250 的整数。</div>
    <div class="h04-flow">
      ${dates.map(date => `
        <div class="h04-date">
          <label>${date}<input type="number" min="-250" max="250" step="1" required aria-label="${date}现金流"></label>
          <div class="h04-track">
            <div class="h04-stem"></div>
            <div class="h04-handle" role="slider" tabindex="0" aria-orientation="vertical"
              aria-label="${date}现金流，左右键交换日期" aria-valuemin="-250" aria-valuemax="250"></div>
          </div>
          <div class="h04-pv">现值<b></b></div>
        </div>`).join("")}
    </div>
    <label class="h04-rate">要求回报 k<input type="range" min="0" max="30" step=".1"><output></output></label>
    <div class="h04-result" role="status">
      <div>净现值 NPV<b></b></div>
      <div>内部收益率 IRR<b></b></div>
    </div>
    <svg class="h04-curve" role="img" aria-label="净现值随要求回报的变化"></svg>
    <div class="h04-caption">曲线仅画 0% 至 30%。实心点为当前值，空心圈标出区间内的孤立零点。上方列出全部有效根。</div>`;
  const all = selector => [...host.querySelectorAll(selector)];
  const fields = all('input[type="number"]'), handles = all(".h04-handle");
  const stems = all(".h04-stem"), pvs = all(".h04-pv b");
  const buttons = all(".presets button");
  const rate = host.querySelector('input[type="range"]'), display = host.querySelector("output");
  const [net, roots] = all(".h04-result b");
  const svg = host.querySelector("svg"), flow = host.querySelector(".h04-flow");
  let cash, drag = null;

  // 当前 k 用千分数算，保证整刻度上的零点读作零。
  function npv(k) {
    const x = 1000 + Math.round(k * 10);
    return (cash[0]*x*x + cash[1]*1000*x + cash[2]*1000000)/(x*x);
  }
  function amount(n) {
    if (n !== 0 && Math.abs(n) < .0005) return n.toExponential(1).replaceAll("-", "−");
    return MM.number(n);
  }
  function chart() {
    const width = Math.max(220, svg.clientWidth);
    const points = Array.from({length: 301}, (_,j) => npv(j/10));
    const lo = Math.min(0, ...points), hi = Math.max(0, ...points);
    const x = k => 48 + k*(width-67)/30;
    const y = v => hi === lo ? 63 : 12 + (hi - v)*102/(hi - lo);
    svg.setAttribute("viewBox", `0 0 ${width} 148`);
    svg.replaceChildren();
    const path = (d, stroke, w=1, dash="") => MM.svg("path", {d, stroke, "stroke-width":w, "stroke-dasharray":dash, fill:"none"}, svg);
    const label = (a,b,s,anchor="middle") => { MM.svg("text", {x:a, y:b, "text-anchor":anchor}, svg).textContent=s; };
    for (const k of [0,10,20,30]) {
      path(`M${x(k)} 10 V118`,"var(--line)");
      label(x(k), 137, k+"%");
    }
    for (const v of [hi,lo]) {
      if (Math.abs(y(v)-y(0)) < 18) continue;
      path(`M48 ${y(v)} H${x(30)}`,"var(--line)");
      label(42,y(v)+4,Math.abs(v)<.05 ? v.toPrecision(1) : MM.number(v,1),"end");
    }
    label(42,y(0)+4,"0","end");
    path(`M48 ${y(0)} H${x(30)}`, "var(--axis)", 1.5);
    path("M"+points.map((v,j)=>[x(j/10),y(v)]).join("L"), "var(--g)", 2.5);
    for (const k of irr(cash) || []) {
      if (k >= -1e-9 && k <= 30+1e-9) MM.svg("circle", {cx:x(k),cy:y(0),r:6,fill:"var(--surface)",stroke:"var(--g)","stroke-width":2}, svg);
    }
    const cx = x(+rate.value), cy = y(npv(+rate.value));
    path(`M${cx} 10 V118`, "var(--orange)", 1.5, "4 3");
    MM.svg("circle", {cx,cy,r:4, fill:"var(--orange)"},svg);
  }

  function draw() {
    const k = +rate.value, values = irr(cash), v = npv(k);
    buttons.forEach((btn,j) => btn.setAttribute("aria-pressed", cases[j][1].every((n,i)=>n===cash[i])));
    cash.forEach((n,i) => {
      const pos = 50 - n/5;
      const h = handles[i];
      h.style.top = pos+"%";
      h.parentNode.dataset.sign = n < 0 ? "-" : n > 0 ? "+" : "0";
      h.setAttribute("aria-valuenow", n);
      h.textContent = (n > 0 ? "+" : "") + MM.number(n);
      stems[i].style.top = Math.min(50,pos)+"%";
      stems[i].style.height = Math.abs(pos-50)+"%";
      pvs[i].textContent = MM.number(n/(1+k/100)**i);
    });
    display.textContent = k.toFixed(1)+"%";
    rate.setAttribute("aria-valuetext", display.textContent);
    net.textContent = amount(v);
    net.classList.toggle("h04-negative", v < 0);
    const repeated = cash[0] && cash[1]**2 === 4*cash[0]*cash[2];
    roots.textContent = !values ? "任意 k > −100%" : !values.length ? "无有效根" :
      values.map(r=>MM.number(r)+"%").join("、") + (repeated ? "（重根）" : "");
    chart();
  }

  function setCash(next) {
    cash = next;
    fields.forEach((field,i) => { field.value=cash[i]; });
    draw();
  }
  function swapped(src, i, j) {
    const next = [...src];
    [next[i],next[j]] = [next[j],next[i]];
    return next;
  }
  function load(j) {
    const [, amounts, k] = cases[j];
    rate.value = k;
    setCash([...amounts]);
  }
  buttons.forEach((btn,j) => btn.addEventListener("click",()=>load(j)));
  rate.addEventListener("input", draw);
  fields.forEach((field,i) => {
    field.addEventListener("input", () => {
      if (field.value === "" || !field.validity.valid) return;
      cash[i] = +field.value;
      draw();
    });
    field.addEventListener("blur", () => { field.value = cash[i]; });
  });

  const limit = n => Math.max(-250, Math.min(250, n));
  handles.forEach((h,i) => {
    h.addEventListener("keydown", e => {
      const shifts = {ArrowUp:1, ArrowDown:-1, PageUp:10, PageDown:-10, Home:-500, End:500};
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const j = i + (e.key === "ArrowLeft" ? -1 : 1);
        if (j >= 0 && j < 3) {
          setCash(swapped(cash,i,j));
          handles[j].focus({preventScroll:true});
        }
      } else if (Object.hasOwn(shifts,e.key)) {
        const next = [...cash];
        next[i] = limit(next[i]+shifts[e.key]);
        setCash(next);
      } else return;
      e.preventDefault();
    });
    h.addEventListener("pointerdown", e => {
      if (drag || e.button !== 0) return;
      h.setPointerCapture(e.pointerId);
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, src:[...cash], axis:null};
    });
    h.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.axis) {
        if (Math.hypot(dx,dy) < 5) return;
        drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
      if (drag.axis === "x") {
        const j = Math.max(0, Math.min(2, Math.round(i+3*dx/flow.clientWidth)));
        setCash(swapped(drag.src,i,j));
      } else {
        const next = [...drag.src];
        next[i] = limit(Math.round(next[i]-500*dy/h.parentNode.clientHeight));
        setCash(next);
      }
    });
    h.addEventListener("lostpointercapture", e => {
      if (drag && e.pointerId === drag.id) drag = null;
    });
  });
  load(0);
  new ResizeObserver(chart).observe(svg);
});
