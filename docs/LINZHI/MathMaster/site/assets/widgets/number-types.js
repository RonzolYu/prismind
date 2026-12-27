// A08：两个非负小整数，分别按 Lean 4.19.0 的四种数值类型计算。
MM.widget("number-types", (host) => {
  const examples = [[7, "/", 2], [2, "-", 5], [1, "/", 3], [1, "/", 0]];
  const symbols = { "+": "+", "-": "−", "*": "×", "/": "÷" };
  const types = ["Nat", "Int", "Std.Internal.Rat", "Float"];
  const names = ["自然数", "整数", "有理数", "浮点数"];

  host.innerHTML = `
    <div class="presets" role="group" aria-label="示例算式">
      ${examples.map(([a, op, b]) => `<button type="button">${a} ${symbols[op]} ${b}</button>`).join("")}
    </div>
    <div class="number-inputs">
      <input type="number" min="0" max="99" step="1" value="7" required aria-label="左边的数，0 到 99 的整数">
      <select aria-label="运算">
        <option value="/">÷</option><option value="-">−</option>
        <option value="+">+</option><option value="*">×</option>
      </select>
      <input type="number" min="0" max="99" step="1" value="2" required aria-label="右边的数，0 到 99 的整数">
      <small>输入 0 到 99 的整数</small>
    </div>
    <div role="status" aria-atomic="true">
      <dl class="number-results">
        ${types.map((t, i) => `<div><dt>${t.split(".").pop()} <small>${names[i]}</small></dt><dd></dd></div>`).join("")}
      </dl>
      <p class="number-reason"></p>
    </div>
    <details>
      <summary>在 Lean 中复算</summary>
      <pre><code></code></pre>
    </details>`;
  const [left, right] = host.querySelectorAll("input");
  const operator = host.querySelector("select");
  const buttons = host.querySelectorAll(".presets button");
  const results = host.querySelector(".number-results"), cells = results.querySelectorAll("dd");
  const reason = host.querySelector(".number-reason");
  const details = host.querySelector("details"), code = details.querySelector("code");

  function compare(a, op, b) {
    if (op !== "/") {
      const value = op === "+" ? a + b : op === "-" ? a - b : a * b;
      const note = value < 0
        ? `自然数里，${a} − ${b} 在 0 截断。其余三种类型都能表示负数 ${value}。`
        : "这里得到一个非负小整数，四种类型都能精确表示它。试试让左边的数减去一个更大的数。";
      return [[Math.max(0, value), value, value, value.toFixed(6)], note];
    }
    if (b === 0) {
      const special = a === 0 ? "NaN" : "inf";
      const label = a === 0 ? "非数值" : "正无穷";
      return [[0, 0, 0, special], `除数是 0。这里前三种类型约定返回 0，Float 得到 ${special}（${label}）。数学上不能用这个结果约分或消去因子 0。`];
    }
    // 非负整数的整数商相同。约分后，分母是 2 的幂时，小分数才有有限二进制展开。
    let x = a, y = b;
    while (y) [x, y] = [y, x % y];
    const num = a / x, den = b / x, q = Math.floor(a / b);
    const fraction = den === 1 ? String(num) : `${num}/${den}`;
    let note;
    if (den === 1) note = `${a} 恰好等于 ${b} × ${q}，没有余数，四种结果表示同一个数。`;
    else {
      const approx = (den & (den - 1)) === 0
        ? "分母是 2 的幂，Float 能精确表示这个数。"
        : "分母含有奇数因子（大于 1），Float 只能存下近似值。";
      note = `${a} = ${b} × ${q} + ${a % b}。Nat 和 Int 取商 ${q}，Rat 保留分数 ${fraction}。${approx}`;
    }
    return [[q, q, fraction, (a / b).toFixed(6)], note];
  }

  function draw() {
    const a = left.valueAsNumber, b = right.valueAsNumber, op = operator.value;
    const valid = left.validity.valid && right.validity.valid;
    buttons.forEach((button, i) => {
      const [x, sign, y] = examples[i];
      button.setAttribute("aria-pressed", valid && a === x && op === sign && b === y);
    });
    results.hidden = details.hidden = !valid;
    if (!valid) {
      reason.textContent = "请在两边各填一个 0 到 99 的整数。";
      return;
    }
    const [values, note] = compare(a, op, b);
    cells.forEach((cell, i) => { cell.textContent = values[i]; });
    reason.textContent = note;
    code.textContent = "import Std\n\n" + types.map((t) => `#eval (${a} : ${t}) ${op} ${b}`).join("\n");
  }

  buttons.forEach((button, i) => button.addEventListener("click", () => {
    [left.value, operator.value, right.value] = examples[i];
    draw();
  }));
  [left, right, operator].forEach((el) => el.addEventListener("input", draw));
  draw();
});
