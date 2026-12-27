// G07　正态初值下的布朗运动与 OU。时间网格上使用精确转移。
MM.widget("g07-density", host => {
  const modes = ["自由扩散", "均值回复", "平稳初值"];
  host.innerHTML = '<div class="presets" role="group" aria-label="扩散模型">' +
    modes.map(s => '<button type="button">' + s + '</button>').join("") + '</div>' +
    '<div class="g-row"><label>路径数 M <select><option>256</option><option selected>1024</option><option>4096</option></select></label>' +
    '<label>种子 <select><option>701</option><option>702</option><option>703</option></select></label></div>' +
    '<figure class="g-plot"><figcaption></figcaption>' +
    '<svg viewBox="0 0 360 244" role="img" aria-label="粒子带与同一位置坐标下的密度曲线和直方图"></svg>' +
    '<div class="g-key"><span><i></i>解析密度</span><span><i class="g-blue"></i>样本直方图</span>' +
    '<span><i class="g-orange"></i>区间 [0, 0.5)</span></div></figure>' +
    '<dl class="g-stats">' + ["理论均值","样本均值","均值理论标准误","理论方差"].map(s =>
      '<div><dt>' + s + '</dt><dd></dd></div>').join("") + '</dl><div class="g-info"></div>';

  const modesUI = host.querySelectorAll("button"), [size, seed] = host.querySelectorAll("select");
  const svg = host.querySelector("svg"), readouts = host.querySelectorAll("dd");
  const h = .05, n = 40, lo = -5, hi = 7, width = .5, bins = (hi-lo)/width;
  let mode = 0, frames;
  function simulate() {
    modesUI.forEach((b,j) => b.setAttribute("aria-pressed", j === mode));
    // Mulberry32。按整条路径取数，增大 M 时保留已有的样本。
    let state = +seed.value;
    function uniform() {
      state = (state + 0x6D2B79F5) | 0;
      let z = Math.imul(state ^ state >>> 15, state | 1);
      z ^= z + Math.imul(z ^ z >>> 7, z | 61);
      return ((z ^ z >>> 14) >>> 0) / 4294967296;
    }
    const normal = () => Math.sqrt(-2*Math.log(1-uniform())) * Math.cos(2*Math.PI*uniform());
    const decay = mode ? Math.exp(-h) : 1;
    const noise = mode ? Math.sqrt(1-decay**2) : Math.sqrt(h);
    frames = Array.from({length:n+1}, () => new Float64Array(+size.value));
    for (let j=0; j<+size.value; j++) {
      let x = mode === 2 ? normal() : 1 + .5*normal();
      frames[0][j] = x;
      for (let k=1; k<=n; k++) frames[k][j] = x = decay*x + noise*normal();
    }
  }

  const X = x => 36 + 25*(x-lo), Y = y => 214-146*y;
  const draw = (name, attrs) => MM.svg(name, attrs, svg);
  const label = (x,y,text,anchor="middle") => {
    draw("text", {x,y,"text-anchor":anchor}).textContent = text;
  };
  for (let i=0;i<=4;i++) {
    const y = Y(.25*i);
    label(31,y+4,MM.number(i/4),"end");
    draw("path",{d:"M36 "+y+"h300",stroke:"var(--grid)"});
  }
  for(let x=lo;x<=hi;x+=2) {
    draw("path",{d:"M"+X(x)+" 10V214",stroke:"var(--grid)"});
    label(X(x),233,MM.number(x));
  }
  label(348,233,"x");
  const dots = Array.from({length:96}, (_,j) => draw("circle",{
    r:2.1,cy:11+4.4*(j%11),fill:"var(--c1)",opacity:.7
  }));
  const bars = Array.from({length:bins}, (_,j) => draw("rect", {
    x:X(lo+j*width)+.5,width:25*width-1,rx:1.2,
    fill:j === -lo/width ? "var(--c2)" : "var(--c1)",opacity:.58
  }));
  const curve = draw("path", {fill:"none",stroke:"var(--g)","stroke-width":2.5});
  const fmt = x => x.toFixed(4).replace("-", "−");
  function render(k) {
    const t = k*h, data = frames[k], M = data.length;
    const m = mode===2 ? 0 : mode===1 ? Math.exp(-t) : 1;
    const v = mode===2 ? 1 : mode===1 ? 1-.75*Math.exp(-2*t) : .25+t;
    const density = x => Math.exp(-.5*(x-m)**2/v) / Math.sqrt(2*Math.PI*v);
    const hist = new Array(bins).fill(0);
    let sum = 0, out = 0;
    data.forEach((x,j) => {
      sum += x;
      const inside = x>=lo && x<hi;
      if (inside) hist[Math.floor((x-lo)/width)]++;
      else out++;
      if (j<dots.length) {
        dots[j].setAttribute("cx", X(x));
        dots[j].setAttribute("visibility", inside ? "visible" : "hidden");
      }
    });
    bars.forEach((el,j) => {
      const y = Y(hist[j]/(M*width));
      el.setAttribute("y", y);
      el.setAttribute("height", Y(0)-y);
    });
    curve.setAttribute("d","M"+Array.from({length:301}, (_,j) =>
      (36+j)+","+Y(density(lo+j/25)).toFixed(3)).join("L"));
    host.querySelector("figcaption").textContent = modes[mode]+"　t = "+t.toFixed(2)+"　·　上方为粒子位置";
    [m,sum/M,Math.sqrt(v/M),v].forEach((x,j) => readouts[j].textContent = fmt(x));
    // 对高斯密度作复合 Simpson 积分。比较箱内质量，避免用中点高度替代平均高度。
    let area = density(0) + density(width);
    for (let j=1;j<64;j++) area += (j%2 ? 4 : 2) * density(j*width/64);
    const p = area*width/192, count = hist[-lo/width];
    host.querySelector(".g-info").textContent = "橙色区间的理论概率约为 "+fmt(p)+
      "，模拟比例为 "+count+" / "+M+" ≈ "+fmt(count/M)+"，比例的理论标准误为 "+
      fmt(Math.sqrt(p*(1-p)/M))+"。整个横轴范围外有 "+out+" 个样本。";
  }
  simulate();
  const player = MM.steps(host,{count:n+1,render,label:"粒子扩散",interval:300});
  modesUI.forEach((b,j) => b.addEventListener("click", () => { mode=j; simulate(); player.reset(); }));
  for (const el of [size,seed]) el.addEventListener("change", () => { simulate(); player.reset(); });
});
