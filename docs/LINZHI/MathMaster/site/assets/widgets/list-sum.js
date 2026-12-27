// A09：按 listSum 的两个方程展开，再从空列表开始逐层返回。
MM.widget("list-sum", (host) => {
  const items = [2, 4, 6];
  const calls = Array.from({ length: items.length + 1 }, (_, d) => `listSum [${items.slice(d).join(",")}]`);
  const sums = [0];
  for (let d = items.length - 1; d >= 0; --d) sums.unshift(items[d] + sums[0]);
  const captions = [
    "先看第一项 2。尾部 [4,6] 的和还未知，暂时不能做这次加法。",
    "留下 2，转去求 [4,6] 的和。现在的首项是 4，尾部只剩 [6]。",
    "留下 4，转去求 [6] 的和。取出 6 后，尾部就是空列表。",
    "走到空列表，三个加法都在等右边的数。这次直接用第一条方程。",
    "空列表的和是 0。把 0 填进离它最近的空格，先算 6 + 0。",
    "得到 [6] 的和 6。把它交回上一层，接着算 4 + 6。",
    "得到 [4,6] 的和 10。只剩最外面一层，接着算 2 + 10。",
    "得到原列表的和 12。每次调用都有了结果，所有加法都已完成。",
  ];
  host.innerHTML = `
    <div class="sum-trace">
      <div class="sum-top"><b></b><small></small></div>
      <div class="sum-expression"></div>
      <div class="sum-calls">
        ${calls.map((call) => `
          <div class="sum-row">
            <span class="sum-call">${call}</span>
            <span class="sum-op"></span>
            <span class="sum-tag"></span>
          </div>`).join("")}
      </div>
      <p class="sum-caption" aria-live="polite"></p>
    </div>`;
  const title = host.querySelector(".sum-top b"), pending = host.querySelector(".sum-top small");
  const expression = host.querySelector(".sum-expression"), rows = host.querySelectorAll(".sum-row");
  const caption = host.querySelector(".sum-caption");

  function render(step) {
    const expanding = step < calls.length;
    const depth = expanding ? step : captions.length - 1 - step;
    title.textContent = expanding ? "↓ 逐层展开" : depth ? "↑ 逐层返回" : "求和完成";
    pending.textContent = `待算的加法 · ${depth} 次`;
    // 外层括号始终包住其右侧尚未求得的尾和，避免误读成从左往右累加。
    let term = `<strong>${expanding ? calls[depth] : sums[depth]}</strong>`;
    for (let d = depth - 1; d >= 0; --d) {
      term = `${items[d]} + ${d === depth - 1 ? term : "(" + term + ")"}`;
    }
    expression.innerHTML = `<span>${term}</span>`;
    rows.forEach((row, d) => {
      let state, op, tag;
      if (d < depth) {
        state = "waiting"; op = `${items[d]} + □`; tag = "等尾和";
      } else if (d > depth) {
        state = expanding ? "later" : "done";
        op = expanding ? "—" : sums[d]; tag = expanding ? "未展开" : "已返回";
      } else if (expanding) {
        state = "now";
        op = d < items.length ? `首项 ${items[d]}` : "空列表";
        tag = d < items.length ? "拆分" : "到达基例";
      } else {
        state = "now";
        op = d < items.length ? `${items[d]} + ${sums[d + 1]} = ${sums[d]}` : "0";
        tag = d ? "返回" : "完成";
      }
      row.dataset.state = state;
      row.querySelector(".sum-op").textContent = op;
      row.querySelector(".sum-tag").textContent = tag;
    });
    caption.textContent = captions[step];
  }
  MM.steps(host, { count: captions.length, render, label: "列表求和" });
});
