// B04：展示当前消元矩阵。乘子另列，避免把 L 中的数混入增长因子。
MM.widget("lu-pivot", (host) => {
  host.innerHTML = `<div class="b-controls">
    <label><input type="checkbox" checked> 部分主元</label>
    <label>首项 ε <input type="range" min="1" max="5" value="3" aria-label="首项的负十进制指数"><output></output></label>
    </div>
    <div class="lu-view"><div class="lu-array">${"<span></span>".repeat(9)}</div>
    <div class="lu-stat"><small>截至当前的增长因子</small><strong></strong><span></span></div></div>
    <div class="b-readout"></div>`;
  const [on, exponent] = host.querySelectorAll("input");
  const epsilon = host.querySelector("output"), cells = host.querySelectorAll(".lu-array span");
  const rho = host.querySelector("strong"), perm = host.querySelector(".lu-stat span"), note = host.querySelector(".b-readout");
  const fmt = (v) => MM.number(v, 5);
  function render(step) {
    const e = 10 ** -Number(exponent.value), U = [[e,1,0],[1,1,1],[0,1,1]], rows = [1,2,3];
    epsilon.textContent = fmt(e);
    let max = 1, text = "起点。第一列候选为 ε、1、0。试着预测哪一行会移到最上面。";
    for (let s = 1; s <= step; s++) {
      const k = Math.floor((s - 1) / 2);
      if (s % 2) {
        let p = k;
        if (on.checked) for (let i = k + 1; i < 3; i++) if (Math.abs(U[i][k]) > Math.abs(U[p][k])) p = i;
        [U[k], U[p]] = [U[p], U[k]];
        [rows[k], rows[p]] = [rows[p], rows[k]];
        text = (p === k ? "保留当前行" : `交换当前第 ${k+1}、${p+1} 行`) + `，第 ${k+1} 列主元为 ${fmt(U[k][k])}。`;
      } else {
        const multipliers = [];
        for (let i = k + 1; i < 3; i++) {
          const l = U[i][k] / U[k][k];
          multipliers.push(fmt(l));
          U[i][k] = 0;
          for (let j = k + 1; j < 3; j++) U[i][j] -= l * U[k][j];
        }
        max = Math.max(max, ...U.flat().map(Math.abs));
        text = `消去第 ${k+1} 列下方元素，乘子为 ${multipliers.join("、")}。` + (step === 4 ? "已得到 U，切换部分主元可直接比较。" : "");
      }
    }
    const col = Math.floor(step / 2);
    U.flat().forEach((v, i) => {
      const cell = cells[i];
      cell.textContent = fmt(v);
      cell.className = Math.abs(v) > 1.01 ? "lu-large" : i === 4*col ? "lu-pivot" : "";
    });
    rho.textContent = fmt(max);
    perm.textContent = "原行号顺序 " + rows.join(" → ");
    note.textContent = text;
  }
  let current = 0;
  MM.steps(host, { count: 5, label: "部分主元消元", render: (i) => { current = i; render(i); } });
  on.addEventListener("change", () => render(current));
  exponent.addEventListener("input", () => render(current));
});
