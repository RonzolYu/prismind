// C13：对 ½(x dy − y dx) 的线积分可逐边精确算为 ½(x₀y₁ − y₀x₁)。
// 用整数格点识别共享边，逐对抵消。为了能分辨两个方向，箭头向各自单元略微内移。
MM.widget("stokes-grid", (host) => {
  host.innerHTML = `
    <div class="presets" role="group" aria-label="方格定向">
      <button type="button">标准定向 · 逆时针</button><button type="button">反向 · 顺时针</button>
    </div>
    <div class="cg-panels">
      <div></div>
      <div>
        <div class="cg-key"><span><i class="cg-green"></i>外边</span><span><i class="cg-blue"></i>内边正贡献</span>
          <span><i class="cg-red"></i>内边负贡献</span></div>
        <div class="cg-help">每个小格面积为 1。箭头向格内错开少许，表示同一条公共边上的相反方向。格内数字为每格的环流。</div>
        <dl class="cg-numbers">
          <div><dt>剩余内边对数</dt><dd></dd></div><div><dt>外边积分和</dt><dd></dd></div>
          <div><dt>全部内边积分和</dt><dd></dd></div><div><dt>区域积分</dt><dd></dd></div>
        </dl>
      </div>
    </div>
    <div class="cg-explain" aria-live="polite"></div>`;
  const buttons = host.querySelectorAll("button"), facts = host.querySelectorAll("dd"), message = host.querySelector(".cg-explain");
  const root = MM.svg("svg", { viewBox: "0 0 366 366", role: "img", class: "cg-stage",
    "aria-label": "四个单位方格的有向环流，内部边成对相消，剩下大正方形外边界" }, host.querySelector(".cg-panels > div"));
  let orientation = 1;
  const X = x => 36 + 147*x, Y = y => 330 - 147*y;
  const format = v => v > 0 ? "+" + v : MM.number(v);
  function cells() {
    const list = [], groups = new Map();
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const vertices = [[i,j], [i+1,j], [i+1,j+1], [i,j+1]];
      if (orientation < 0) vertices.reverse();
      vertices.forEach(([x,y],n) => {
        const [u,v] = vertices[(n+1)%4];
        const key = [[x,y], [u,v]].sort().join("|");
        const value = (x*v-y*u)/2;
        const edge = { x, y, u, v, i, j, value, key };
        list.push(edge);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(edge);
      });
    }
    const shared = [...groups.keys()].filter(k => groups.get(k).length === 2).sort();
    return { list, shared };
  }
  function label(x,y,s,style="") {
    MM.svg("text", { x, y, class: style, "text-anchor": "middle" }, root).textContent = s;
  }
  function arrow(x0,y0,x1,y1,color,width) {
    const len = Math.hypot(x1-x0,y1-y0), dx = (x1-x0)/len, dy = (y1-y0)/len;
    MM.svg("line", { x1:x0, y1:y0, x2:x1-dx*9, y2:y1-dy*9, stroke:color, "stroke-width":width, "stroke-linecap":"round" }, root);
    MM.svg("polygon", { points: [[x1,y1],[x1-12*dx+6*dy,y1-12*dy-6*dx],[x1-12*dx-6*dy,y1-12*dy+6*dx]].join(" "), fill:color }, root);
  }
  function render(step) {
    buttons.forEach((b,i) => b.setAttribute("aria-pressed", i === 0 ? orientation > 0 : orientation < 0));
    const { list, shared } = cells();
    const gap = step === 0 ? 12 : 0;
    const removed = Math.max(0, step-1);
    const left = shared.length - removed;
    const sum = rows => rows.reduce((s,e) => s+e.value,0);
    const outside = list.filter(e => !shared.includes(e.key));
    root.replaceChildren();
    for (let i=0; i<2; i++) for (let j=0; j<2; j++) {
      const dx = gap*(i-.5), dy = gap*(.5-j);
      MM.svg("rect", { x:X(i)+dx, y:Y(j+1)+dy, width:147, height:147, fill:"var(--mint)", stroke: step === 5 ? "none" : "var(--axis)", "stroke-dasharray": "3 4" }, root);
      label(X(i+.5)+dx,Y(j+.5)+dy+5,format(sum(list.filter(e => e.i === i && e.j === j))),"cg-bold");
    }
    list.forEach(e => {
      const index = shared.indexOf(e.key), outer = index === -1;
      if (!outer && index < removed) return;
      const shift = outer ? 0 : 9;
      const dx = gap*(e.i-.5) + shift*(2*e.i+1-e.x-e.u);
      const dy = gap*(.5-e.j) - shift*(2*e.j+1-e.y-e.v);
      const color = outer ? "var(--g)" : e.value > 0 ? "var(--c1)" : "var(--c2)";
      const start = outer ? 0.05 : 0.17;
      const point = t => [X(e.x+t*(e.u-e.x))+dx,Y(e.y+t*(e.v-e.y))+dy];
      arrow(...point(start),...point(1-start),color,outer || index === removed ? 3.6 : 2.6);
      if (outer) {
        const [mx,my] = point(.5);
        label(mx + (e.x+e.u-2)*9, my - (e.y+e.v-2)*9 + 5, format(e.value));
      }
    });
    const remain = list.filter(e => shared.indexOf(e.key) >= removed);
    [left, format(sum(outside)), format(sum(remain)), format(4*orientation)].forEach((v,i) => facts[i].textContent = v);
    if (step === 0) message.textContent = `每个小格独立绕一周，环流都是 ${format(orientation)}。四个格子的环流之和为 ${format(4*orientation)}。`;
    else if (step === 1) message.textContent = "合拢四格。每条内边出现两次，蓝色方向贡献 +1/2，橙色方向贡献 −1/2。";
    else if (left) message.textContent = `第 ${removed} 对内边消去，贡献为 (+1/2) + (−1/2) = 0。还有 ${left} 对可以消去，总和保持不变。`;
    else message.textContent = `只剩绿色外边。左边和底边积分为 0，右边和顶边各为 ${format(2*orientation)}，总计 ${format(4*orientation)}。`;
  }
  const player = MM.steps(host, { count: 6, render, label: "小格环流相消" });
  buttons.forEach((b,i) => b.addEventListener("click", () => { orientation = i ? -1 : 1; player.reset(); }));
});
