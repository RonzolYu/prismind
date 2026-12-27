// A14：一次展示两个 rw 的匹配和替换，再看一个归纳步如何反复使用。
MM.widget("rewrite", (host) => {
  host.innerHTML = `
    <div class="presets rw-choices" role="group" aria-label="选择演示">
      <button type="button" aria-pressed="true">等式重写</button>
      <button type="button" aria-pressed="false">自然数归纳</button>
    </div>
    <div class="rw-board">
      <div class="rw-track"></div>
      <div class="rw-stage" role="status" aria-atomic="true">
        <div class="rw-action"><b></b><span></span></div>
        <div class="rw-expression"></div>
        <p></p>
      </div>
    </div>`;
  const choices = [...host.querySelectorAll(".rw-choices button")];
  const track = host.querySelector(".rw-track");
  const title = host.querySelector(".rw-action b");
  const line = host.querySelector(".rw-action span");
  const expr = host.querySelector(".rw-expression");
  const note = host.querySelector(".rw-stage p");

  // 嵌入标记的都是本课固定公式。命中和替换分别用下划线和实底表示。
  const hit = (x) => `<span class="rw-hit">${x}</span>`;
  const put = (x) => `<span class="rw-put">${x}</span>`;
  const twice = (x) => `${x} + ${x} = c + c`;
  const rewrite = [
    ["读目标", "rw [hab, ← hcb]", twice("a"), "已知 hab : a = b 和 hcb : c = b。想把左边的两个 a 都变成 c。"],
    ["匹配 a", "rw [hab]", twice(hit("a")), "从左到右读 hab。左式的两处 a 同时命中，右式没有 a。"],
    ["换成 b", "a → b", twice(put("b")), "一次重写替换两处。两边还不相同，接下来要把 b 换成 c。"],
    ["匹配 b", "rw [← hcb]", twice(hit("b")), "hcb 写的是 c = b。用反向箭头，从右向左读这条等式，找出两处 b。"],
    ["换成 c", "b → c", twice(put("c")), "替换后两边都是 c + c。这个画面展示 rw 收尾前的相同两边。"],
    ["证明完成", "自反性", put("c + c = c + c"), "rw 在重写后尝试用自反性结束证明。本题不需要再写一行 rfl。"]
  ];
  const induction = [
    ["起点", "P(0)", "0 + 0 = 0", "把 P(n) 记作 0 + n = n。先用 rfl 证出 P(0)，这是链条的第一环。"],
    ["任取 k", "ih : 0 + k = k", "0 + S(k) = S(k)", "S(k) 表示 k 的后继。只假设 P(k)，目标是 P(S(k))。"],
    ["展开加法", "rfl", "S(" + hit("0 + k") + ") = S(k)", "按第二个参数展开加法，后继里面出现了 0 + k，正好匹配归纳假设。"],
    ["用归纳假设", "rw [ih]", "S(" + put("k") + ") = S(k)", "把 0 + k 换成 k，两边相同。任意 k 都可以这样从 P(k) 走到 P(k + 1)。"],
    ...[1, 2, 3].map((n) => [
      "用一次归纳步", `k = ${n - 1}`, `P(${n - 1}) → ${put("P(" + n + ")")}`,
      `已有 0 + ${n - 1} = ${n - 1}，代入上面的通用步骤，得到 0 + ${n} = ${n}。`
    ]),
    ["覆盖所有自然数", "归纳原理", put("∀ n, 0 + n = n"), "前几步演示归纳步怎样重复使用。证明覆盖任意 n，依据是起点和对任意 k 都成立的归纳步。"]
  ];
  const cases = [rewrite, induction];
  let mode = 0;

  function render(i) {
    const [heading, rule, expression, text] = cases[mode][i];
    title.textContent = heading;
    line.textContent = rule;
    expr.innerHTML = expression;
    note.textContent = text;
    if (mode === 0) {
      const active = [0, 0, 1, 1, 2, 2][i];
      track.innerHTML = ["a", "b", "c"].map((x, k) => {
        const arrow = k ? `<span class="rw-link"><small>${k === 1 ? "hab" : "← hcb"}</small>→</span>` : "";
        return arrow + `<span class="rw-node" data-state="${k < active ? "done" : k === active ? "now" : "next"}">${x}</span>`;
      }).join("");
    } else {
      const active = Math.max(0, i - 3);
      track.innerHTML = ["P(0)", "P(1)", "P(2)", "P(3)", "…"].map((x, k) =>
        (k ? '<span class="rw-link">→</span>' : "") +
        `<span class="rw-node" data-state="${k < active ? "done" : k === active ? "now" : "next"}">${x}</span>`
      ).join("");
    }
  }

  const player = MM.steps(host, { count: rewrite.length, render, label: "等式重写与归纳" });
  choices.forEach((button, index) => button.addEventListener("click", () => {
    mode = index;
    choices.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    player.reset(cases[mode].length);
  }));
});
