// G10　用同一组布朗增量比较归一化切步与省略曲率漂移的切步。
MM.widget("g10-brownian", host => {
  const M = 512, N = 256, stride = 4;
  host.innerHTML = '<div class="g-row"><label>种子 <select><option>1001</option><option>1002</option><option>1003</option></select></label>' +
    '<label>视角 <select><option value="0">正面</option><option value="90">右侧</option><option value="180">背面</option></select></label></div>' +
    '<div class="g-pair"><figure class="g-plot"><figcaption>同一噪声 · 第一条路径</figcaption>' +
    '<svg viewBox="0 0 300 274" role="img" aria-label="单位球与两条样本路径，背向观察者的部分用浅色表示"></svg>' +
    '<div class="g-key"><span><i></i>归一化切步</span><span><i class="g-orange"></i>去掉漂移</span></div></figure>' +
    '<figure class="g-plot"><figcaption>半径平方 · 横轴为时间</figcaption>' +
    '<svg viewBox="0 0 300 274" role="img" aria-label="归一化和无漂移样本的半径平方及连续模型理论值"></svg>' +
    '<div class="g-key">实线为模拟，虚线为理论</div></figure></div>' +
    '<dl class="g-stats">' + ["时间 t", "归一化 · 半径平方", "无漂移 · 半径平方", "无漂移 · 理论 1 + 2t", "高度均值 · 模拟", "高度均值 · 理论", "均值标准误", "最大范数残差"].map(t =>
      '<div><dt>' + t + '</dt><dd></dd></div>').join("") + '</dl>' +
    '<div class="g-info">高度和残差只统计归一化方案。共 512 条路径，步长 1/256，每帧前进 4 步。切换视角不会重新抽样。</div>';
  const [seed, view] = host.querySelectorAll("select");
  const [sphere, chart] = host.querySelectorAll("svg"), cells = host.querySelectorAll("dd");
  const good = "var(--g)", bad = "var(--c2)";
  const norm2 = x => x[0]*x[0] + x[1]*x[1] + x[2]*x[2];
  function advance(x, dw, normalize) {
    const c = (x[0]*dw[0] + x[1]*dw[1] + x[2]*dw[2]) / norm2(x);
    for (let j = 0; j < 3; ++j) x[j] += dw[j] - c*x[j];
    if (normalize) {
      const r = Math.sqrt(norm2(x));
      for (let j = 0; j < 3; ++j) x[j] /= r;
    }
  }
  let data, current = 0;
  function simulate() {
    let state = Number(seed.value), spare = null;
    function uniform() {
      state = (state + 0x6d2b79f5) >>> 0;
      let z = Math.imul(state ^ (state >>> 15), state | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return (((z ^ (z >>> 14)) >>> 0) + .5) / 4294967296;
    }
    function increment() {
      if (spare !== null) { const v = spare; spare = null; return v; }
      const r = Math.sqrt(-2*Math.log(uniform())/N), t = 2*Math.PI*uniform();
      spare = r*Math.sin(t);
      return r*Math.cos(t);
    }
    data = Array.from({length:N+1}, () => ({z:0, zz:0, residual:0}));
    for (let i = 0; i < M; ++i) {
      const x = [0,0,1], y = [0,0,1];
      for (let k = 0; k <= N; ++k) {
        if (k) {
          const dw = [increment(),increment(),increment()];
          advance(x,dw,true);
          if (!i) advance(y,dw,false);
        }
        const row = data[k];
        row.z += x[2];
        row.zz += x[2]**2;
        row.residual = Math.max(row.residual, Math.abs(Math.sqrt(norm2(x))-1));
        if (!i) { row.x = x.slice(); row.y = y.slice(); }
      }
    }
  }
  const line = (parent,d,stroke,width=1,more={}) =>
    MM.svg("path",{d,stroke,"stroke-width":width,fill:"none",...more},parent);
  const text = (parent,x,y,label) => { MM.svg("text",{x,y,"text-anchor":"middle"},parent).textContent = label; };
  const dot = (parent,[cx,cy],fill) => MM.svg("circle",{cx,cy,r:4.4,fill,stroke:"var(--surface)","stroke-width":1},parent);
  function render(frame) {
    current = frame;
    const k = frame * stride, row = data[k], t = k / N, visible = data.slice(0,k+1);
    const az = Number(view.value)*Math.PI/180, tilt = .36;
    const r = 126 / Math.sqrt(Math.max(3.15, norm2(data[N].y)));
    const project = ([u,v,w]) => {
      const a = u*Math.cos(az) + v*Math.sin(az), b = -u*Math.sin(az) + v*Math.cos(az);
      return [150 + r*a,137 - r*(w*Math.cos(tilt) - b*Math.sin(tilt)),b*Math.cos(tilt)+w*Math.sin(tilt)];
    };
    sphere.replaceChildren();
    MM.svg("circle",{cx:150,cy:137,r,fill:"var(--surface)",stroke:"var(--axis)"},sphere);
    function draw3D(points,stroke,width,fade) {
      const paths = ["",""];
      let prev;
      for (const pt of points) {
        const [x,y,z] = project(pt);
        if (prev) paths[Number(z<0)] += "M"+prev+"L"+x+" "+y;
        prev = [x,y];
      }
      paths.forEach((d,i) => { if (d) line(sphere,d,stroke,width,{opacity:i ? fade : 1,"stroke-linecap":"round"}); });
    }
    const circle = fn => draw3D(Array.from({length:81},(_,i) => fn(Math.PI*i/40)), "var(--axis)", .8,.28);
    for (const z of [-.5,0,.5]) {
      const a = Math.sqrt(1-z*z);
      circle(u => [a*Math.cos(u),a*Math.sin(u),z]);
    }
    for (let j = 0; j < 5; ++j) {
      const a = Math.PI*j/5;
      circle(u => [Math.cos(a)*Math.sin(u), Math.sin(a)*Math.sin(u), Math.cos(u)]);
    }
    for (const [key,color] of [["y",bad],["x",good]]) {
      draw3D(visible.map(pt=>pt[key]),color,2.3,.42);
      dot(sphere,project(row[key]),color);
    }
    text(sphere,150,137-r*Math.cos(tilt)-10,"北");
    chart.replaceChildren();
    const max = Math.ceil(Math.max(3.25,norm2(data[N].y))*2)/2;
    const X = i => 32+246*i/N, Y = s => 234-207*(s-.5)/(max-.5);
    for(let j=0;j<=4;++j) {
      line(chart,"M"+X(j*N/4)+" 27V234","var(--grid)");
      text(chart,X(j*N/4),256,j/4);
    }
    for(let v=1;v<=max;v+=.5) {
      line(chart,"M32 "+Y(v)+"H278","var(--grid)");
      text(chart,17,Y(v)+4,v);
    }
    for (const [key,color,end] of [["y",bad,3],["x",good,1]]) {
      line(chart,"M32 "+Y(1)+"L278 "+Y(end),"var(--axis)",2,{"stroke-dasharray":"5 4"});
      if(k) line(chart,"M"+visible.map((pt,i)=>[X(i),Y(norm2(pt[key]))]).join("L"),color,2.4);
      dot(chart,[X(k),Y(norm2(row[key]))],color);
    }
    const se = Math.sqrt(Math.max(0,row.zz-row.z**2/M)/(M*(M-1)));
    const values = [t,norm2(row.x),norm2(row.y),1+2*t,row.z/M,Math.exp(-t),se];
    values.forEach((v,i)=>{cells[i].textContent=MM.number(v,i===0?6:5);});
    cells[7].textContent=row.residual ? row.residual.toExponential(1) : "0";
  }
  simulate();
  const player = MM.steps(host,{count:N/stride+1,render,label:"球面布朗运动",interval:180});
  seed.addEventListener("change",()=>{simulate(); player.reset();});
  view.addEventListener("change",()=>render(current));
});
