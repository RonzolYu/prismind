// G09　同一对均匀数驱动两种球面采样。在赤道平面内正视球面，深色为近侧。
MM.widget("g09-sphere", host => {
  const rad = Math.PI / 180, M = 1000;
  const sphere = title => '<figure class="g-plot"><figcaption>' + title + '</figcaption>' +
    '<svg viewBox="0 0 270 246" role="img" aria-label="' + title + '的球面点云与北极帽"></svg><div></div></figure>';
  const angle = (title, v) => '<label>' + title + ' <input type="range" min="-180" max="180" step="1" value="' + v + '"><output></output></label>';
  const cases = [[179, -179], [0, 180], [180, -180]];
  host.innerHTML = '<div class="g-row"><b>北极帽里的点</b><label>种子 <select><option>901</option><option>902</option><option>903</option></select></label></div>' +
    '<div class="g-adjust"><label>极角上限 <input type="range" min="0" max="180" value="30" step="1"><output></output></label></div>' +
    '<div class="g-pair">' + sphere("极角均匀") + sphere("面积均匀") + '</div>' +
    '<div class="g-info">各取 1000 个点。橙点在北极帽内，背面的点颜色较浅。读数中的标准误按各自的理论概率计算。</div>' +
    '<div class="g-row"><b>两个等权方向</b><button type="button">跨过分界</button><button type="button">方向相反</button><button type="button">方向重合</button></div>' +
    '<div class="g-adjust">' + angle("甲", 179) + angle("乙", -179) + '</div>' +
    '<div class="g-pair"><figure class="g-plot"><figcaption>单位圆 · 逆时针为正</figcaption>' +
    '<svg viewBox="0 0 290 244" role="img" aria-label="输入方向、角度算术均值和内蕴中点"></svg>' +
    '<div class="g-key"><span><i class="g-blue"></i>输入</span><span><i class="g-orange"></i>算术</span><span><i></i>内蕴</span></div></figure>' +
    '<div><dl class="g-stats">' + ["角度算术均值", "归一化向量均值", "内蕴均值", "平均向量长度"].map(t => '<div><dt>' + t + '</dt><dd></dd></div>').join("") +
    '</dl><div class="g-info" role="status"></div></div></div>';
  const seed = host.querySelector("select"), [alpha, a, b] = host.querySelectorAll("input");
  const [capValue, aValue, bValue] = host.querySelectorAll("output");
  const [polar, area, dial] = host.querySelectorAll("svg"), answers = host.querySelectorAll("dd");
  const color = {green: "var(--g)", blue: "var(--c1)", orange: "var(--c2)"};
  const label = (svg, x, y, title) => { MM.svg("text", {x, y, "text-anchor": "middle"}, svg).textContent = title; };
  const path = (svg, d, stroke, width = 1, more = {}) => MM.svg("path", {d, stroke, fill:"none", "stroke-width":width, ...more}, svg);
  let samples;
  function generate() {
    let state = Number(seed.value);
    function uniform() {
      state = (state + 0x6d2b79f5) >>> 0;
      let z = Math.imul(state ^ (state >>> 15), state | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return (((z ^ (z >>> 14)) >>> 0) + .5) / 4294967296;
    }
    samples = Array.from({length:M}, () => [uniform(), uniform() * 2 * Math.PI]);
    drawClouds();
  }
  const pct = v => MM.number(100 * v, 2) + "%";
  function drawClouds() {
    const degree = Number(alpha.value), z0 = Math.cos(degree * rad);
    capValue.textContent = degree + "°";
    [polar, area].forEach((plot, method) => {
      const p = method ? (1 - z0) / 2 : degree / 180;
      plot.replaceChildren();
      MM.svg("circle", {cx:135, cy:123, r:102, fill:"var(--surface)", stroke:"var(--axis)"}, plot);
      for (const rx of [35, 75]) MM.svg("ellipse", {cx:135, cy:123, rx, ry:102, fill:"none", stroke:"var(--grid)"}, plot);
      for (const z of [-.5, 0, .5]) {
        const half = 102 * Math.sqrt(1 - z * z);
        path(plot, "M" + (135-half) + " " + (123-102*z) + "h" + 2*half, "var(--grid)");
      }
      // 相同着色和深度的点合成一条路径，拖动极角时只需重绘四组。
      const marks = ["", "", "", ""];
      let count = 0;
      for (const [u, phi] of samples) {
        const z = method ? 1 - 2*u : Math.cos(Math.PI*u);
        const x = Math.sqrt(1-z*z)*Math.cos(phi), inside = z >= z0;
        const group = (phi < Math.PI ? 2 : 0) + Number(inside);
        marks[group] += "M" + (135+102*x).toFixed(2) + " " + (123-102*z).toFixed(2) + "h.01";
        if (inside) count++;
      }
      marks.forEach((d, k) => {
        if (d) path(plot, d, k%2 ? color.orange : color.green, k < 2 ? 2.4 : 3.2,
          {"stroke-linecap":"round", opacity:k < 2 ? .27 : .85});
      });
      path(plot, "M24 " + (123 - 102*z0) + "h222", "var(--orange)", 1.5, {"stroke-dasharray":"5 3"});
      label(plot,135,14,"北");
      label(plot,135,242,"南");
      const se = Math.sqrt(p * (1 - p) / M);
      plot.nextElementSibling.textContent = "理论 " + pct(p) + "，模拟 " + count + " 点（" + pct(count / M) + "），标准误 " + MM.number(100*se,2) + " 个百分点。";
    });
  }
  const wrap = t => ((t + 540) % 360) - 180;
  const degrees = t => MM.number(t === -180 ? 180 : t, 1) + "°";
  function drawDirections() {
    const u = Number(a.value), v = Number(b.value), diff = wrap(v-u);
    const mean = (u+v)/2, middle = wrap(u + diff/2);
    const opposite = Math.abs(diff) === 180;
    aValue.textContent = u + "°";
    bValue.textContent = v + "°";
    answers[0].textContent = MM.number(mean, 1) + "°";
    const x = (Math.cos(u*rad)+Math.cos(v*rad))/2;
    const y = (Math.sin(u*rad)+Math.sin(v*rad))/2;
    const direction = Math.round(Math.atan2(y,x)/rad*2)/2;
    answers[1].textContent = opposite ? "无定义" : degrees(direction);
    answers[3].textContent = MM.number(Math.hypot(x,y),5);
    answers[2].textContent = degrees(middle) + (opposite ? " 与 " + degrees(wrap(middle + 180)) : "");
    host.querySelectorAll("button").forEach((button,i) => button.setAttribute("aria-pressed", u === cases[i][0] && v === cases[i][1]));
    host.querySelector('[role="status"]').textContent = opposite ? "合向量为零。两段半圆各有一个中点。" :
      "短弧长 " + Math.abs(diff) + "°。" + (wrap(mean-middle) === 0 ? "算术均值也在短弧中点。" : "算术均值落在中点的反方向。");
    dial.replaceChildren();
    const point = (t,r) => [145 + r*Math.cos(rad*t), 121 - r*Math.sin(rad*t)];
    MM.svg("circle", {cx:145, cy:121, r:90, stroke:"var(--axis)", fill:"var(--surface)"},dial);
    path(dial, "M55 121h180M145 31v180", "var(--grid)");
    label(dial,145,16,"90°");
    label(dial,145,238,"−90°");
    label(dial,24,126,"±180°");
    label(dial,262,126,"0°");
    function ray(t, radius, stroke, width, extra={}) {
      const [cx,cy] = point(t,radius);
      path(dial, "M145 121L"+cx+" "+cy, stroke,width,extra);
      MM.svg("circle", {cx,cy,r:4.5,fill:stroke},dial);
    }
    ray(u,90,color.blue,2);
    ray(v,90,color.blue,2);
    ray(mean,57,color.orange,3,{"stroke-dasharray":"4 3"});
    ray(middle,75,color.green,2.5,{"stroke-dasharray":"1 3"});
    if (opposite) ray(middle+180,75,color.green,2.5,{"stroke-dasharray":"1 3"});
  }
  seed.addEventListener("change",generate);
  alpha.addEventListener("input",drawClouds);
  [a,b].forEach(el => el.addEventListener("input",drawDirections));
  host.querySelectorAll("button").forEach((button,i) => button.addEventListener("click", () => {
    [a.value, b.value] = cases[i];
    drawDirections();
  }));
  generate();
  drawDirections();
});
