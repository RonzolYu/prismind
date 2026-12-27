// A03：先手报数后锁定，后手只能选择另一个数。用 BigInt 避免大数加一时丢失精度。
MM.widget("quantifier-game", (host) => {
  host.innerHTML = `
    <div class="logic-tools">
      <div class="presets" role="group" aria-label="选择量词顺序">
        <button type="button">∀n ∃m</button><button type="button">∃m ∀n</button>
      </div>
      <button type="button" class="outline">重置</button>
    </div>
    <div class="logic-round"></div>
    <div class="logic-box" role="status" aria-atomic="true">
      <strong></strong><p class="logic-info"></p>
    </div>
    <form class="logic-play" novalidate>
      <label><b></b><input type="text" inputmode="numeric" autocomplete="off" placeholder="输入自然数" required></label>
      <button type="submit" class="primary">确定</button>
    </form>
    <div class="presets" role="group" aria-label="快捷填数"></div>
    <button type="button" class="primary" hidden>再来一局</button>`;
  const [modes, shortcuts] = host.querySelectorAll(".presets");
  const round = host.querySelector(".logic-round");
  const box = host.querySelector(".logic-box"), heading = box.querySelector("strong"), info = box.querySelector("p");
  const form = host.querySelector("form"), input = form.querySelector("input"), next = host.querySelector(":scope > .primary");
  const turns = ["先手", "后手"];
  const players = { n: "挑战者", m: "证明者" };
  let order, moves;
  function draw() {
    const k = moves.length;
    const key = order[k], first = moves[0];
    round.replaceChildren();
    order.forEach((variable, i) => {
      const card = document.createElement("div");
      card.className = "logic-card";
      if (i === k) card.setAttribute("aria-current", "step");
      const value = i < k ? moves[i] : "?";
      card.innerHTML = `<div class="logic-turn"><span>${i + 1}</span>${turns[i]} · ${players[variable]}</div>
        <div class="logic-math">${variable} = ${value}</div>`;
      round.append(card);
    });
    const end = k === 2;
    form.hidden = shortcuts.hidden = end;
    next.hidden = !end;
    if (end) {
      const n = moves[order.indexOf("n")], m = moves[order.indexOf("m")], win = m > n;
      box.dataset.tone = win ? "good" : "bad";
      heading.textContent = `${m} > ${n} ${win ? "成立，证明者" : "不成立，挑战者"}赢了这一局`;
      if (order[0] === "n") {
        info.textContent = (win ? "这次的 m 够大。" : "这个 m 太小，换一个数还有机会。") +
          `先看 n 再选 m，总能取 m = n + 1。这局可以取 ${n + 1n}。这条方法对每个 n 都有效。`;
      } else {
        info.textContent = (win ? "这一局赢了，可固定的 m 还得应付所有 n。" : "这个 n 已经推翻了本局选定的 m。") +
          `对任意先报的 m，挑战者都能报 n = m，让 ${m} > ${m} 失败。没有一个 m 能保证获胜。`;
      }
      next.focus();
      return;
    }
    box.dataset.tone = "";
    heading.textContent = `目标 m > n　·　轮到${players[key]}选 ${key}`;
    info.textContent = !k ? (key === "n" ? "先任报一个自然数 n，证明者看过之后再选 m。" : "先报一个固定的 m。挑战者看过之后再选 n，你不能改口。")
      : (key === "n" ? "m 已固定。选一个 n，让 m > n 不成立。" : "n 已固定。选一个 m，让 m > n 成立。");
    form.querySelector("b").textContent = `${key} =`;
    form.querySelector("button").textContent = k ? "判定本局" : `确定 ${key}`;
    input.value = "";
    input.removeAttribute("aria-invalid");
    shortcuts.replaceChildren();
    const picks = !k ? [["取 0", 0n], ["取 7", 7n], ["取 100", 100n]]
      : [[`取 ${order[0]}`, first], [`取 ${order[0]} + 1`, first + 1n]];
    if (k && first > 0n) picks.push([`取 ${order[0]} − 1`, first - 1n]);
    for (const [label, value] of picks) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        input.value = String(value);
        input.removeAttribute("aria-invalid");
        input.focus();
      });
      shortcuts.append(button);
    }
  }
  function start(index) {
    order = index ? ["m", "n"] : ["n", "m"];
    moves = [];
    [...modes.children].forEach((b, i) => b.setAttribute("aria-pressed", i === index));
    draw();
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (moves.length >= 2) return;
    const value = input.value.trim();
    if (!/^[0-9]+$/.test(value)) {
      input.setAttribute("aria-invalid", "true");
      info.textContent = "请用数字输入自然数，如 0、1、2。不要输入负号或小数点。";
      input.focus();
      return;
    }
    moves.push(BigInt(value));
    draw();
    if (moves.length === 1) input.focus();
  });
  [...modes.children].forEach((b, i) => b.addEventListener("click", () => start(i)));
  const replay = () => { start(order[0] === "m" ? 1 : 0); input.focus(); };
  host.querySelector(".outline").addEventListener("click", replay);
  next.addEventListener("click", replay);
  start(0);
});
