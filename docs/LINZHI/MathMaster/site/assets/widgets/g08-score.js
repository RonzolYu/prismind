// G08　两分量高斯混合的 VP 扩散。正向精确转移，反向比较解析得分的欧拉步与贝叶斯抽样。
MM.widget("g08-score", host => {
  const choices = ["欧拉步长 0.01", "欧拉步长 0.1", "精确反向"];
  host.innerHTML = '<div class="presets" role="group" aria-label="反向采样方法">' +
    choices.map(s => '<button type="button">' + s + '</button>').join("") + '</div>' +
    '<div class="g-row"><label>路径数 M <select><option>256</option><option selected>1024</option><option>4096</option></select></label>' +
    '<label>种子 <select><option>801</option><option>802</option><option>803</option></select></label></div>' +
    '<figure class="g-plot"><figcaption></figcaption>' +
    '<svg viewBox="0 0 360 260" role="img" aria-label="横纵坐标等比例的双峰点云、理论得分场与一条示例路径的当前位置"></svg>' +
    '<div class="g-key"><span><i class="g-blue"></i>模拟点云</span><span><i></i>理论得分</span>' +
    '<span><i class="g-orange"></i>首个样本</span></div></figure>' +
    '<dl class="g-stats">' + ["理论 E[y²]","样本 y² 均值","估计标准误","模拟减理论"].map(s =>
      '<div><dt>' + s + '</dt><dd></dd></div>').join("") + '</dl><div class="g-info"></div>';

  const buttons = host.querySelectorAll("button"), [size, seed] = host.querySelectorAll("select");
  const svg = host.querySelector("svg"), values = host.querySelectorAll("dd");
  const T = 3, steps = 30, frames = [], dt = T/steps;
  const mean = t => 2*Math.exp(-t), variance = t => 1-.84*Math.exp(-2*t);
  const scoreX = (x,m,v) => (m*Math.tanh(m*x/v)-x)/v;
  function random(seed) {
    // Mulberry32 与 Box–Muller。每次返回一对独立的标准正态数。
    function u() {
      seed = (seed+0x6D2B79F5)|0;
      let z = Math.imul(seed ^ seed >>> 15,seed | 1);
      z ^= z + Math.imul(z ^ z >>> 7,z | 61);
      return ((z ^ z >>> 14) >>> 0)/4294967296;
    }
    function pair() {
      const r = Math.sqrt(-2*Math.log(1-u())), a = 2*Math.PI*u();
      return [r*Math.cos(a),r*Math.sin(a)];
    }
    return {u,pair};
  }

  let mode = 0;
  function simulate() {
    buttons.forEach((b,i) => b.setAttribute("aria-pressed", i === mode));
    const rng = random(+seed.value), M = +size.value, a = Math.exp(-dt), b = Math.sqrt(1-a*a);
    for (let k=0;k<=2*steps;k++) frames[k] = new Float64Array(2*M);
    // 正向和两个反向实验各自按固定顺序取数，增大样本量、切换方法均保留原正向轨迹。
    const reverse = random(+seed.value + 10000);
    for (let j=0;j<2*M;j+=2) {
      const c = rng.u()<.5 ? -1 : 1, [z1,z2] = rng.pair();
      let x = 2*c+.4*z1, y = .4*z2;
      function save(k) {
        frames[k][j] = x;
        frames[k][j+1] = y;
      }
      save(0);
      for (let k=1;k<=steps;k++) {
        const [zx,zy] = rng.pair();
        x = a*x+b*zx;
        y = a*y+b*zy;
        save(k);
      }
      for (let k=0;k<steps;k++) {
        const t = (steps-k)*dt;
        if (mode===2) {
          // 给定当前点重新抽分量，随后从该分量的条件高斯中抽上一个点。
          const v = variance(t), vu = variance(t-dt), K = a*vu/v;
          const sign = reverse.u() < 1/(1+Math.exp(-2*mean(t)*x/v)) ? 1 : -1;
          const [zx,zy] = reverse.pair(), sd = b*Math.sqrt(vu/v);
          x = sign*mean(t-dt)+K*(x-sign*mean(t))+sd*zx;
          y = K*y+sd*zy;
        } else {
          // 一个粗步的噪声是十个细步的和，漂移在各自步首计算。
          const h = dt/10, sd = Math.sqrt(2*h);
          let dx = 0, dy = 0;
          for (let l=0;l<10;l++) {
            const [zx,zy] = reverse.pair();
            dx += sd*zx;
            dy += sd*zy;
            if (mode===0 || l===9) {
              const u = mode===0 ? t-l*h : t, delta = mode===0 ? h : dt;
              const v = variance(u);
              x += (x+2*scoreX(x,mean(u),v))*delta+dx;
              y += (y-2*y/v)*delta+dy;
              dx = dy = 0;
            }
          }
        }
        save(steps+k+1);
      }
    }
  }

  const X = x => 188+38*x, Y = y => 125-38*y;
  const point = (x,y) => x.toFixed(2)+","+y.toFixed(2);
  const draw = (name,attrs) => MM.svg(name,attrs,svg);
  function label(x,y,s,anchor="middle") {
    draw("text",{x,y,"text-anchor":anchor}).textContent=s;
  }
  for(let i=-4;i<=4;i+=2) {
    draw("path",{d:"M"+X(i)+" 11v228",stroke:i?"var(--grid)":"var(--axis)"});
    label(X(i),251,MM.number(i));
  }
  for(let j=-3;j<=3;j++) {
    draw("path",{d:"M29 "+Y(j)+"h318",stroke:j?"var(--grid)":"var(--axis)"});
    label(23,Y(j)+4,MM.number(j),"end");
  }
  label(350,251,"x"); label(8,16,"y");
  const cloud = draw("path",{fill:"none",stroke:"var(--c1)","stroke-linecap":"round","stroke-width":3.6});
  const field = draw("path",{fill:"none",stroke:"var(--g)","stroke-linecap":"round","stroke-width":1.45});
  const focus = draw("circle",{r:4.7,fill:"var(--c2)",stroke:"var(--surface)","stroke-width":1.6});
  const inside = (x,y) => Math.abs(x)<=4.18 && Math.abs(y)<=3;
  function render(k) {
    const data = frames[k], M = data.length/2;
    const t = (steps-Math.abs(steps-k))*dt, m = mean(t), v = variance(t);
    let path = "", arrows = "", outside = 0, avg = 0, s2 = 0;
    for(let j=0;j<data.length;j+=2) {
      const x = data[j], y = data[j+1], diff = y*y-avg;
      avg += diff/(j/2+1);
      s2 += diff*(y*y-avg);
      if (inside(x,y)) path += "M"+point(X(x),Y(y))+"h.01";
      else outside++;
    }
    cloud.setAttribute("d",path);
    cloud.setAttribute("opacity",M > 1024 ? .28 : .56);
    focus.setAttribute("cx",X(data[0]));
    focus.setAttribute("cy",Y(data[1]));
    focus.setAttribute("visibility",inside(data[0],data[1])?"visible":"hidden");
    // 箭长作饱和压缩，朝向严格按得分。零向量不画箭头。
    for(let i=-5;i<=5;i++) for(let j=-3;j<=3;j++) {
      const x = .75*i, y = .85*j;
      const sx = scoreX(x,m,v), sy = y/v, r = Math.hypot(sx,sy);
      if(r<1e-7) continue;
      const len = 17*r/(1+r), dx = sx/r, dy = sy/r, head = Math.min(4,len*.37);
      const px = X(x)+len*dx, py = Y(y)+len*dy;
      arrows += "M"+point(X(x),Y(y))+"L"+point(px,py);
      for(const side of [-.6,.6]) arrows += "M"+point(px,py)+"l"+point(head*(-dx+side*dy),head*(-dy-side*dx));
    }
    field.setAttribute("d",arrows);
    host.querySelector("figcaption").textContent = k<steps ? "正向加噪　t = "+t.toFixed(1) :
      k===steps ? "转向　t = 3.0　·　s = 0.0" : "反向采样　t = "+t.toFixed(1)+"　·　s = "+(T-t).toFixed(1);
    [v,avg,Math.sqrt(s2/(M*(M-1))),avg-v].forEach((x,i) => values[i].textContent=MM.number(x,4));
    host.querySelector(".g-info").textContent = (k<steps ? "正向用精确高斯转移。" :
      k===steps ? "反向从这批带噪样本出发。" :
      mode===2 ? "按条件概率抽上一步，保留抽样误差。" : "反向用解析得分，偏差含离散与抽样两部分。")+
      "箭长经过压缩。首个样本在 ("+MM.number(data[0],2)+", "+MM.number(data[1],2)+")，图外 "+
      outside+" 个点也计入统计。";
  }
  simulate();
  const player = MM.steps(host,{count:2*steps+1,render,label:"点云往返",interval:260});
  buttons.forEach((b,j) => b.addEventListener("click", () => {mode=j; simulate(); player.reset();}));
  for(const el of [size,seed]) el.addEventListener("change", () => {simulate(); player.reset();});
});
