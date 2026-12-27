// A12：由配套 Lean 文件中各条策略前后的状态整理而成。此处只回放，不解释输入。
MM.widget("proof-steps", (host) => {
  const props = ["P Q R : Prop", "hPQ : P → Q", "hQR : Q → R"];
  const givenP = [...props, "hP : P"];
  const assume = ["intro hP", givenP, ["R"], "把 P 的证明取名 hP。目标由 P → R 变为 R。"];
  // 每一帧列出已执行的最后一行、共享上下文、按顺序排列的剩余目标和解释。
  const cases = [
    {
      name: "合取交换",
      frames: [
        ["by", ["P Q : Prop"], ["P ∧ Q → Q ∧ P"], "P、Q 是任意命题。最外层是箭头，先假设前件 P ∧ Q。"],
        ["intro h", ["P Q : Prop", "h : P ∧ Q"], ["Q ∧ P"], "上下文多了 h。现在要构造一个新合取，注意 Q 排在前面。"],
        ["constructor", ["P Q : Prop", "h : P ∧ Q"], ["Q", "P"], "两个分支共用左边的假设。先交出 Q 的证明，再交出 P 的证明。"],
        ["· exact h.2", ["P Q : Prop", "h : P ∧ Q"], ["P"], "h 的右分量证明了 Q。第一个目标关闭，第二个目标 P 成为当前目标。"],
        ["· exact h.1", [], [], "h 的左分量证明了 P。两份证明按新顺序合在一起，得到 Q ∧ P。"]
      ]
    },
    {
      name: "蕴含传递 · 顺推",
      frames: [
        ["by", props, ["P → R"], "已有从 P 到 Q、从 Q 到 R 的两条蕴含。试着从 P 出发，依次用上它们。"],
        assume,
        ["have hQ : Q := hPQ hP", [...givenP, "hQ : Q"], ["R"], "把 hP 交给 hPQ，得到 hQ。上下文增加了一条事实，当前目标仍然是 R。"],
        ["exact hQR hQ", [], [], "hQR 接受 Q 的证明并返回 R 的证明。目标已经达到。"]
      ]
    },
    {
      name: "蕴含传递 · 倒推",
      frames: [
        ["by", props, ["P → R"], "同样的命题，换一个方向思考。引入前件后，从要证的 R 往回找。"],
        assume,
        ["apply hQR", givenP, ["Q"], "hQR 的结论正好是 R。要用它，只差一份 Q 的证明，目标就变成 Q。"],
        ["apply hPQ", givenP, ["P"], "为了得到 Q，又可以用 hPQ。现在只缺 P，上下文里有没有它？"],
        ["exact hP", [], [], "hP 恰好满足最后的要求。两次 apply 合起来构造出 hQR (hPQ hP)。"]
      ]
    }
  ];
  host.innerHTML = `
    <div class="presets" role="group" aria-label="选择证明方法"></div>
    <div class="proof-replay">
      <div class="proof-line"><span>预设演示</span><strong></strong></div>
      <div class="proof-state">
        <div><b>局部上下文</b><div></div></div>
        <div><b>待证目标</b><div></div></div>
      </div>
      <p aria-live="polite" aria-atomic="true"></p>
    </div>`;
  const menu = host.querySelector(".presets");
  const line = host.querySelector(".proof-line strong");
  const [context, goals] = host.querySelectorAll(".proof-state > div > div");
  const note = host.querySelector(".proof-replay p");
  let active = 0;
  function showRows(parent, rows, previous, isGoal) {
    parent.replaceChildren();
    if (!rows.length) {
      parent.textContent = isGoal ? "✓ 全部目标已关闭" : "当前没有待证分支";
      return;
    }
    rows.forEach((row, i) => {
      const entry = document.createElement("div");
      const value = document.createElement("span");
      value.textContent = isGoal ? "⊢ " + row : row;
      entry.append(value);
      const label = isGoal ? (i ? "待办" : "当前") : previous && !previous.includes(row) ? "新增" : "";
      if (label) {
        const tag = document.createElement("small");
        tag.textContent = label;
        entry.append(tag);
        if (!i || !isGoal) entry.className = "proof-highlight";
      }
      parent.append(entry);
    });
  }
  function render(i) {
    const frames = cases[active].frames;
    const [command, available, pending, why] = frames[i];
    line.textContent = command;
    showRows(context, available, frames[i - 1]?.[1], false);
    showRows(goals, pending, null, true);
    note.textContent = why;
    [...menu.children].forEach((b, index) => b.setAttribute("aria-pressed", index === active));
  }
  cases.forEach(({ name, frames }, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name;
    button.addEventListener("click", () => {
      active = index;
      player.reset(frames.length);
    });
    menu.append(button);
  });
  const player = MM.steps(host, { count: cases[0].frames.length, render, label: "证明过程" });
});
