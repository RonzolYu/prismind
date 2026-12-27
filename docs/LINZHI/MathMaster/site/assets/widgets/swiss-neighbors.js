// C16　同一张等弧长采样的曲面，分别看近邻边、真实展开和图距离给出的二维坐标。
MM.widget("swiss-neighbors", (host) => {
  const columns = 27, rows = 4, size = columns * rows, end = size - rows;
  const arc = t => (t * Math.hypot(1,t) + Math.asinh(t)) / 2;
  const length = arc(3 + 3 * Math.PI) - arc(3);
  const points = Array.from({length:size}, (_,i) => {
    const s = length * Math.floor(i / rows) / (columns - 1), z = 2*(i % rows);
    let lo = 3, hi = 3 + 3 * Math.PI;
    for (let j=0; j<50; j++) {
      const mid = (lo + hi) / 2;
      if (arc(mid) - arc(3) < s) lo = mid; else hi = mid;
    }
    const t = (lo + hi) / 2;
    return {s, t, z, x:t*Math.cos(t), y:t*Math.sin(t)};
  });
  const distances = points.map(p => points.map(q => Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)));
  const ranked = distances.map(row => row.map((_,i) => i).sort((i,j) => row[i]-row[j] || i-j).slice(1));
  function graph(k) {
    const links = [], used = new Set();
    const dist = points.map((_,i) => Float64Array.from(points, (_,j) => i===j ? 0 : Infinity));
    const next = points.map(() => new Int16Array(size).fill(-1));
    ranked.forEach((ids,i) => ids.slice(0,k).forEach(j => {
      const id = Math.min(i,j) * size + Math.max(i,j);
      if (used.has(id)) return;
      used.add(id);
      dist[i][j] = dist[j][i] = distances[i][j];
      next[i][j] = j; next[j][i] = i;
      links.push({i,j,bridge:Math.abs(points[i].t - points[j].t) > Math.PI});
    }));
    // Floyd–Warshall，同时记下最短路的第一跳。
    for (let h=0; h<size; h++) for (let i=0; i<size; i++) {
      if (!Number.isFinite(dist[i][h])) continue;
      for (let j=0; j<size; j++) {
        const via = dist[i][h] + dist[h][j];
        if (via < dist[i][j]) {
          dist[i][j] = via;
          next[i][j] = next[i][h];
        }
      }
    }
    const components = dist.filter((d,i) => d.findIndex(Number.isFinite) === i).length;
    const route = [];
    if (Number.isFinite(dist[0][end])) {
      for (let i=0; i!==end; i=next[i][end]) route.push(i);
      route.push(end);
    }
    return {links, components, route, distance:dist[0][end], coords:components === 1 ? mds(dist) : null};
  }
  // 对双中心化的平方距离矩阵做对称 Jacobi 旋转；每列 V[:,i] 对应对角元 i。
  function mds(d) {
    const means = d.map(row => row.reduce((s,x) => s+x*x,0) / size);
    const avg = means.reduce((s,x) => s+x,0) / size;
    const A = d.map((row,i) => row.map((x,j) => (means[i]+means[j]-x*x-avg)/2));
    const V = A.map((_,i) => { const unit = new Float64Array(size); unit[i] = 1; return unit; });
    for (let sweep=0; sweep<30; sweep++) {
      let count = 0;
      for (let i=0; i<size; i++) for (let j=i+1; j<size; j++) {
        const b = A[i][j];
        if (Math.abs(b) < 1e-10) continue;
        count++;
        const tau = (A[j][j]-A[i][i]) / (2*b);
        const t = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.sqrt(1+tau*tau));
        const c = 1/Math.sqrt(1+t*t), s = c*t;
        A[i][i] -= t*b; A[j][j] += t*b;
        A[i][j] = A[j][i] = 0;
        for (let r=0; r<size; r++) {
          if (r !== i && r !== j) {
            const x = A[r][i], y = A[r][j];
            A[i][r] = A[r][i] = c*x-s*y;
            A[j][r] = A[r][j] = s*x+c*y;
          }
          const u = V[r][i], v = V[r][j];
          V[r][i] = c*u-s*v; V[r][j] = s*u+c*v;
        }
      }
      if (count === 0) break;
    }
    const top = A.map((_,i)=>i).sort((i,j)=>A[j][j]-A[i][i]).slice(0,2);
    // 统一朝向便于切换 k 时观察。反射不改变距离。
    const scale = top.map((i,m) => Math.sqrt(Math.max(0,A[i][i])) * (V[m ? rows-1 : end][i] < V[0][i] ? -1 : 1));
    return V.map(row => top.map((i,m)=>row[i]*scale[m]));
  }
  host.innerHTML = `
    <div class="presets" role="group" aria-label="选择近邻数">
      <button type="button">断开 · 1</button><button type="button">局部连接 · 4</button>
      <button type="button">临界前 · 8</button><button type="button">跨层 · 9</button>
    </div>
    <div class="cg-sliders">
      <label>近邻数 k<input type="range" min="1" max="16" value="4"><output></output></label>
      <label>观察角度<input type="range" min="-180" max="180" value="-40"><output></output></label>
    </div>
    <div class="cg-pair">
      <figure><figcaption>瑞士卷 · 三维近邻图</figcaption>
        <svg class="cg-stage" viewBox="0 0 330 266" role="img" aria-label="同一瑞士卷上的近邻边与两个端点间的最短路径"></svg></figure>
      <figure><figcaption></figcaption>
        <svg class="cg-stage" viewBox="0 0 330 266" role="img" aria-label="邻接关系在二维坐标中的位置"></svg></figure>
    </div>
    <div class="cg-tools"><label><input type="checkbox">右图显示真实展开坐标</label></div>
    <div class="cg-key"><span><i class="cg-blue"></i>内端</span><span><i class="cg-green"></i>最短路</span>
      <span><i class="cg-red"></i>跨层边（虚线）</span><span>空心点为外端</span></div>
    <dl class="cg-numbers">
      <div><dt>连通分量</dt><dd></dd></div><div><dt>跨层边</dt><dd></dd></div>
      <div><dt>端点图距离</dt><dd></dd></div><div><dt>曲面距离</dt><dd></dd></div>
    </dl>
    <div class="cg-explain" role="status"></div>`;
  const [left, right] = host.querySelectorAll("svg"), buttons = host.querySelectorAll("button");
  const [degree, angle, truth] = host.querySelectorAll("input"), values = host.querySelectorAll("output");
  const preset = [1,4,8,9], cache = new Map();
  function draw(root, xy, g) {
    root.replaceChildren();
    const axis = [0,1].map(k => xy.map(p => p[k]));
    const low = axis.map(a => Math.min(...a)), high = axis.map(a => Math.max(...a));
    const factor = Math.min(282/(high[0]-low[0]), 220/(high[1]-low[1]));
    const at = xy.map(([x,y])=>[165 + (x-(low[0]+high[0])/2)*factor, 133 - (y-(low[1]+high[1])/2)*factor]);
    const line = (d, color, w, opacity=1, dash="") => {
      if (d) MM.svg("path",{d, stroke:color, "stroke-width":w, "stroke-dasharray":dash, fill:"none",
        "stroke-linejoin":"round", "stroke-linecap":"round", opacity},root);
    };
    const edges = bridge => g.links.filter(e => e.bridge===bridge).map(({i,j})=>"M"+at[i]+"L"+at[j]).join("");
    line(edges(false),"var(--axis)",.85,.63);
    if (g.route.length) line("M"+g.route.map(i=>at[i]).join("L"),"var(--g)",3.8);
    line(edges(true),"var(--c2)",2,.96,"4 4");
    at.forEach(([cx,cy],i) => {
      if (i!==0 && i!==end) MM.svg("circle",{cx,cy,r:1.9,fill:"var(--ink)"},root);
    });
    for (const i of [0,end]) MM.svg("circle", {cx:at[i][0],cy:at[i][1],r:5.5,
      fill:i ? "var(--surface)" : "var(--c1)",stroke:i ? "var(--ink)" : "var(--surface)","stroke-width":2.2},root);
  }
  function render() {
    const k = +degree.value, a = angle.value * Math.PI / 180;
    if (!cache.has(k)) cache.set(k, graph(k));
    const g = cache.get(k), bridges = g.links.filter(e => e.bridge).length;
    const actual = truth.checked || !g.coords;
    truth.disabled = !g.coords;
    values[0].textContent = k;
    values[1].textContent = angle.value+"°";
    buttons.forEach((el,i) => el.setAttribute("aria-pressed", preset[i]===k));
    draw(left,points.map(({x,y,z})=>[x*Math.cos(a)-y*Math.sin(a), .72*(x*Math.sin(a)+y*Math.cos(a))+.69*z]),g);
    draw(right,actual ? points.map(p=>[p.s,p.z]) : g.coords,g);
    host.querySelectorAll("figcaption")[1].textContent = !g.coords ? "真实展开 · 图断开，暂停降维" :
      actual ? "真实展开 · 弧长和高度" : "Isomap · 二维坐标";
    const data = [g.components,bridges,Number.isFinite(g.distance) ? MM.number(g.distance,2) : "不可达",MM.number(length,2)];
    host.querySelectorAll("dd").forEach((o,i) => { o.textContent = data[i]; });
    const msg = !g.coords ? "不同分量之间没有路径，无法对整张图的距离做经典 MDS。右图改用已知的曲面坐标。" :
      bridges ? "最短路走了跨层捷径。切换到真实展开坐标，能看到哪些边连接了相隔很远的两段。" :
      "这里还没有跨层边。边长取三维弦长，沿卷面走的实际弧长略大。";
    host.querySelector(".cg-explain").textContent = msg;
  }
  buttons.forEach((el,i)=>el.addEventListener("click",()=>{ degree.value = preset[i]; render(); }));
  for (const el of [degree,angle,truth]) el.addEventListener("input",render);
  render();
});
