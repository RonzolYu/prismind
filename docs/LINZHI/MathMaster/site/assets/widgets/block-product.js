// B03：两种遍历顺序都做 64 次乘加。用 8 个标量槽模拟 A、B 共用的 LRU 缓存。
MM.widget("block-product", (host) => {
  const A = [1,2,3,4, 2,1,2,1, 3,1,1,2, 1,2,1,3];
  const B = [1,2,1,2, 2,1,3,1, 1,3,2,1, 2,1,1,3];
  function trace(block) {
    const steps = [], cache = [], C = Array(16).fill(0);
    let loads = 0;
    function read(key) {
      const i = cache.indexOf(key);
      if (i < 0) loads++;
      else cache.splice(i, 1);
      cache.unshift(key);
      cache.length = Math.min(8, cache.length);
    }
    for (let I = 0; I < 4; I += block)
      for (let J = 0; J < 4; J += block)
        for (let K = 0; K < 4; K += block)
          for (let i = I; i < I + block; i++)
            for (let j = J; j < J + block; j++)
              for (let k = K; k < K + block; k++) {
                const a = i * 4 + k, b = k * 4 + j, c = i * 4 + j;
                read(a); read(16 + b);
                C[c] += A[a] * B[b];
                steps.push({ a, b, c, C: C.slice(), loads, at: [i+1,j+1,k+1] });
              }
    return steps;
  }
  const traces = [trace(4), trace(2)];
  const board = (name) => `<section class="bp-panel"><div><b>${name}</b><span></span></div>
    <div class="bp-mats">${["A","B","C"].map((id) => `<div>${id}<div class="bp-mat">${"<span></span>".repeat(16)}</div></div>`).join("")}</div>
    <small></small></section>`;
  host.innerHTML = `<div class="presets"><button type="button" aria-pressed="true">每步 8 次乘加</button><button type="button" aria-pressed="false">逐次看</button></div>
    ${board("三重循环")}${board("2 × 2 分块")}<div class="b-readout"></div>`;
  const panels = host.querySelectorAll(".bp-panel"), buttons = host.querySelectorAll("button");
  const note = host.querySelector(".b-readout");
  let stride = 8;
  function render(frame) {
    const n = (frame + 1) * stride;
    panels.forEach((panel, p) => {
      const t = traces[p], last = t[n - 1], part = t.slice(n - stride, n);
      panel.querySelector("div > span").textContent = `累计调入 ${last.loads} 次`;
      panel.querySelectorAll(".bp-mat").forEach((mat, k) => {
        const key = ["a","b","c"][k], values = [A, B, last.C][k];
        [...mat.children].forEach((cell, i) => {
          cell.textContent = values[i];
          cell.className = last[key] === i ? "bp-now" : part.some((s) => s[key] === i) ? "bp-hit" : "";
        });
      });
      const { a, b, c, C, at } = last;
      panel.querySelector("small").textContent = `(i, j, k) = (${at.join(", ")})　${C[c] - A[a]*B[b]} + ${A[a]} × ${B[b]} = ${C[c]}`;
    });
    note.textContent = n === 64
      ? `两份 C 完全相同。这个缓存模型下，普通循环调入 ${traces[0][63].loads} 次，分块调入 ${traces[1][63].loads} 次。`
      : `各完成 ${n} / 64 次乘加。底色表示这一步访问过的格子，带边框的三格对应最后一次乘加。`;
  }
  const player = MM.steps(host, { count: 8, render, label: "乘法访存" });
  buttons.forEach((button, i) => button.addEventListener("click", () => {
    stride = i ? 1 : 8;
    buttons.forEach((b) => b.setAttribute("aria-pressed", b === button));
    player.reset(64 / stride);
  }));
});
