// B08：一幅由方程定义的灰度图，用单边 Jacobi SVD 分解后按秩重构。
MM.widget("svd-rank", (host) => {
  const N = 48;
  const sequence = (fn) => Array.from({length: N}, (_, i) => fn(i));
  const image = sequence(j => sequence(i => {
    const x = j / N, y = i / N;
    const hill = Math.min(.54, .25 + Math.abs(x-.27)*.92, .38 + Math.abs(x-.76)*.74);
    if (y > .67) return .41 + .15*Math.cos(100*y + 6*x) + .31*Math.exp(-70*(x-.73)**2);
    if (y > .63 - .1*Math.cos(6*x+1)) return .12 + .1*y;
    if (y > hill) return y < .34 && y < hill+.06 ? .98 : .38 + .04*Math.sin(20*x+6*y);
    if (Math.hypot(x-.73,y-.2) < .106) return 1;
    return .57 + .44*y;
  }));
  const dot = (x,y) => x.reduce((s,t,i) => s+t*y[i],0);
  // 每次将两列转向正交，对单位阵 V 施加相同变换。最终 W = AV = UΣ。
  const W = image.map(c => c.slice()), V = sequence(j => sequence(i => Number(i === j)));
  for (let sweep = 0; sweep < 32; sweep++) {
    let changed = false;
    for (let j = 0; j < N; j++) for (let k = j+1; k < N; k++) {
      const p=dot(W[j],W[j]), q=dot(W[k],W[k]), r=dot(W[j],W[k]);
      if (Math.abs(r) <= 1e-13*Math.sqrt(p*q) + 1e-26) continue;
      const t = .5*Math.atan2(2*r,p-q), c = Math.cos(t), s = Math.sin(t);
      for (const M of [W,V]) for (let i=0; i<N; i++) {
        const x=M[j][i], y=M[k][i];
        M[j][i]=c*x+s*y;
        M[k][i]=c*y-s*x;
      }
      changed=true;
    }
    if (!changed) break;
  }
  const energy = W.map(col => dot(col,col)), total = energy.reduce((a,b)=>a+b);
  const order = sequence(i=>i).sort((a,b)=>energy[b]-energy[a]);
  // 相对阈值 10⁻¹² 作用在奇异值上，energy 保存的是奇异值的平方。
  const rankLimit = energy.filter(e => e > energy[order[0]]*1e-24).length;
  host.innerHTML = `
    <div class="svd-compare">
      <svg viewBox="-125 -116 250 232" role="img" aria-label="虚线为单位圆，实线为变换后的椭圆">
        <path d="M-117 0H117 M0 -108V108" stroke="var(--axis)" />
        <circle r="50" fill="none" stroke="var(--mut)" stroke-dasharray="4 4"/>
        <g transform="rotate(-30)">
          <ellipse rx="100" ry="25" stroke="var(--g)" fill="var(--mint)" fill-opacity=".42" stroke-width="2.5" />
          <path d="M-100 0H100" stroke="var(--c1)" stroke-width="3" />
          <line y1="-25" y2="25" stroke="var(--c2)" stroke-width="3" />
        </g>
      </svg>
      <div><b>单位圆与它的像</b><p>虚线圆先沿两个坐标轴伸缩，再逆时针旋转 30°。蓝轴半长固定为 2。</p>
      <div class="b-controls"><label>橙轴半长 σ₂ <input type="range" min="0" max="2" step=".05" value=".5"><output></output></label></div></div>
    </div>
    <div class="svd-panels"><figure><figcaption>原图 · 48 × 48</figcaption><canvas aria-label="灰度山水图"></canvas></figure>
      <figure><figcaption>截断 SVD 重构</figcaption><canvas aria-label="按所选秩重构的灰度山水图"></canvas></figure></div>
    <div class="b-controls"><label>保留的项数 r <input type="range" min="1" max="${rankLimit}" value="4"><output></output></label></div>
    <div class="b-readout" aria-live="polite"></div>`;
  const [axis,rank] = host.querySelectorAll("input"), [sout,rout]=host.querySelectorAll("output");
  const [source,target] = host.querySelectorAll("canvas");
  function paint(canvas,pixels) {
    canvas.width = canvas.height = N;
    const ctx=canvas.getContext("2d"), frame=ctx.createImageData(N,N);
    for(let j=0;j<N;j++) for(let i=0;i<N;i++){
      const k=4*(i*N+j);
      frame.data[k]=frame.data[k+1]=frame.data[k+2]=255*pixels[j][i];
      frame.data[k+3]=255;
    }
    ctx.putImageData(frame,0,0);
  }
  function updateAxis() {
    const s = Number(axis.value);
    sout.textContent = s.toFixed(2);
    host.querySelector("ellipse").setAttribute("ry",50*s);
    host.querySelector("line").setAttribute("y1",-50*s);
    host.querySelector("line").setAttribute("y2",50*s);
  }
  function draw() {
    const r = Number(rank.value), data = sequence(()=>sequence(()=>0));
    rout.textContent = r+" / "+rankLimit;
    for(const k of order.slice(0,r)) for(let j=0;j<N;j++) for(let i=0;i<N;i++) data[j][i]+=W[k][i]*V[k][j];
    paint(target,data);
    const loss=order.slice(r).reduce((s,k)=>s+energy[k],0);
    host.querySelector(".b-readout").textContent="相对 Frobenius 误差 "+(100*Math.sqrt(loss/total)).toFixed(2)+"%。保存两组向量和奇异值共 "+(2*N+1)*r+" 个数，原图有 "+N*N+" 个数。";
  }
  paint(source,image);
  axis.addEventListener("input", updateAxis);
  rank.addEventListener("input", draw);
  updateAxis(); draw();
});
