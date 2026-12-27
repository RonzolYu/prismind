// B07：把同一列 [3,4,12] 送到第一坐标轴上。竖线是 0，左右表示负值和正值。
MM.widget("qr-zero", (host) => {
  const x = [3,4,12], v = [16,4,12];
  const dot = (a,b) => a.reduce((s,t,i) => s+t*b[i],0);
  const h = x.map((t,i) => t - 2*dot(x,v)/dot(v,v)*v[i]);
  function rotate(a,k) {
    const y = a.slice(), r = Math.hypot(a[0],a[k]), c = a[0]/r, s = a[k]/r;
    y[0] = c*a[0]+s*a[k];
    y[k] = -s*a[0]+c*a[k];
    return y;
  }
  const g = rotate(x,1), g2 = rotate(g,2);
  const frames = [
    [x,x,"同一列","同一列","两边的列长都是 13。目标是把下面两项变为 0。"],
    [x,x,"构造 v = (16, 4, 12)","选第 1、2 行","左边一次处理整列。右边先用 3 和 4，取 c = 3/5，s = 4/5。"],
    [h,g,"反射一次","旋转一次","左边同时消掉两项。右边得到 5、0、12，下一次可以跳过已经为 0 的第二行。"],
    [h,g,"反射完成","选第 1、3 行","用 5 和 12 得到 c = 5/13，s = 12/13。只更新第一和第三行。"],
    [h,g2,"结果为 −13 e₁","结果为 13 e₁","两种方法都把这一列送到了第一坐标轴。首项符号不同，长度和下方两个零完全相同。"],
  ];
  const panel = (name) => `<div class="qz-panel"><b>${name}</b><div></div>
    ${'<div class="qz-row"><span><i></i></span><output></output></div>'.repeat(3)}<small></small></div>`;
  host.innerHTML = `<div class="qz-pair">${panel("Householder 反射")}${panel("Givens 旋转")}</div><div class="b-readout"></div>`;
  const panels = host.querySelectorAll(".qz-panel");
  function render(i) {
    const f = frames[i];
    panels.forEach((p,k) => {
      p.querySelector("div").textContent = f[k+2];
      p.querySelectorAll(".qz-row").forEach((row,d) => {
        const n = Math.round(f[k][d]), bar = row.querySelector("i");
        const active = k ? (i===1 || i===2) && d!==2 || i>=3 && d!==1 : i===1 || i===2;
        row.classList.toggle("qz-on", active);
        bar.style.width = Math.abs(n)*48/13 + "%";
        bar.style.left = (50+Math.min(0,n)*48/13) + "%";
        row.querySelector("output").textContent = MM.number(n);
      });
      p.querySelector("small").textContent = `长度 ${MM.number(Math.hypot(...f[k]))} · 下方还剩 ${f[k].slice(1).filter((v)=>Math.abs(v)>1e-10).length} 个非零项`;
    });
    host.querySelector(".b-readout").textContent = f[4];
  }
  MM.steps(host,{ count: frames.length, render, label:"正交消元" });
});
