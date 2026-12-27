// A02：各次出现分别关联到自己的绑定者，避免按字母误判。
MM.widget("binding", (host) => {
  host.innerHTML = `
    <div class="logic-tools">
      <div class="presets" role="group" aria-label="选择公式">
        <button type="button">同名的 x</button><button type="button">嵌套量词</button>
      </div>
      <button type="button" class="outline">重置</button>
    </div>
    <div class="logic-box">
      <div class="logic-formula logic-math" role="group" aria-label="选择变量或量词，查看绑定关系"></div>
      <p class="logic-info" aria-live="polite"></p>
    </div>
    <div class="logic-tools">
      <b>把 ∀y, x ≤ y 中的 x 换成 y</b>
      <div class="presets" role="group" aria-label="外部变量 y 的值">
        <button type="button">外面的 y = 2</button><button type="button">外面的 y = 0</button>
      </div>
    </div>
    <div class="logic-results"></div>`;
  const [mode, values] = host.querySelectorAll(".presets");
  const formula = host.querySelector(".logic-formula"), info = host.querySelector(".logic-info");
  const select = (group, index) => [...group.children].forEach((b, i) => b.setAttribute("aria-pressed", i === index));
  let outer;
  // 一个出现只属于一个绑定者。未绑定的字母不给编号。
  const token = (name, group, label, note) => ({ name, group, label, note });
  const examples = [
    [
      ["(", token("∀x", 1, "左侧全称量词", "∀x 只管括号内的 x。括号一结束，这个名字就不再归它管。"), ",",
        token("x", 1, "小于等于号前的 x", "左边的 x 受 ∀x 约束。若把量词改成 ∀z，左边的 x 也要随它改成 z。"), "≤",
        token("y", 0, "小于等于号后的 y", "y 是自由的。它虽在括号内，∀x 只绑定名为 x 的变量。"), ")"],
      ["∧", token("x", 0, "等号前的 x", "右边的 x 是自由的。代入 x = 2 时，只有这里变成 2。"), "=", "0"]
    ],
    [
      [token("∀x", 1, "外层全称量词", "外层 ∀x 管到公式末尾，但内层的同名量词在自己的作用域内接管了 x。"), ",", "(",
        token("x", 1, "等号前的 x", "这个 x 受外层 ∀x 约束，内层量词从右侧才开始。"), "=", "0"],
      ["∨", "(", token("∃x", 2, "内层存在量词", "内层 ∃x 引入了一个新名字。可以改成 ∃z，同时把紧接着的 x 改成 z。"), ",",
        token("x", 2, "小于号前的 x", "最里面的 x 受最近的 ∃x 约束。改名后是 ∃z, z < y，外层的 x 保持不变。"), "<",
        token("y", 0, "小于号后的 y", "两层量词都绑定 x，y 仍然自由。"), "))"]
    ]
  ];
  function show(index) {
    select(mode, index);
    formula.replaceChildren();
    const buttons = [];
    for (const chunk of examples[index]) {
      const part = document.createElement("span");
      part.className = "logic-part";
      formula.append(part);
      for (const item of chunk) {
        if (typeof item === "string") { part.append(item); continue; }
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = item.name;
        b.setAttribute("aria-label", item.label);
        b.classList.toggle("free", !item.group);
        buttons.push([b, item.group]);
        b.addEventListener("click", () => {
          for (const [other, group] of buttons) {
            other.setAttribute("aria-pressed", b === other);
            other.classList.toggle("matched", !!item.group && group === item.group);
          }
          info.textContent = item.note;
        });
        part.append(b);
      }
    }
    buttons[1][0].click();
  }
  const cards = ["直接替换", "先改名再替换"].map((title, i) => {
    const card = document.createElement("div");
    card.className = "logic-card";
    card.innerHTML = `<button type="button" class="outline">${title}</button>
      <div aria-live="polite"><span class="logic-math"></span><div></div></div>`;
    const math = card.querySelector(".logic-math"), why = math.nextElementSibling;
    const render = (run) => {
      card.dataset.tone = run ? (i ? "good" : "bad") : "";
      if (!run) {
        math.innerHTML = "∀y, <em>x</em> ≤ y";
        why.textContent = i ? "先给原来的量词换个名字，留出 y。" : "如果只换掉画线的 x，会发生什么？";
      } else if (!i) {
        math.innerHTML = "∀y, <em>y</em> ≤ y";
        why.textContent = `发生捕获。两个 y 都受 ∀y 约束，结果恒真，外面的 ${outer} 没有用上。`;
      } else {
        math.innerHTML = "∀z, x ≤ z　→　∀z, <em>y</em> ≤ z";
        why.textContent = outer === 2 ? "保留了自由的 y。代入 2，取 z = 0 得 2 ≤ 0，结果为假。"
          : "保留了自由的 y。代入 0，所有自然数 z 都满足 0 ≤ z，结果为真。";
      }
    };
    card.querySelector("button").addEventListener("click", () => render(true));
    host.querySelector(".logic-results").append(card);
    return (reset) => render(!reset && !!card.dataset.tone);
  });
  function assign(index, reset = false) {
    select(values, index);
    outer = index ? 0 : 2;
    cards.forEach((refresh) => refresh(reset));
  }
  const reset = () => { show(0); assign(0, true); };
  [...mode.children].forEach((b, i) => b.addEventListener("click", () => show(i)));
  [...values.children].forEach((b, i) => b.addEventListener("click", () => assign(i)));
  host.querySelector(".logic-tools > .outline").addEventListener("click", reset);
  reset();
});
