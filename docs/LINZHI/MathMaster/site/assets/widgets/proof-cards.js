// A05：切换命题的形状，再尝试取出分量或传入参数。
MM.widget("proof-cards", (host) => {
  const cards = [
    {
      symbol: "∧", title: "合取", form: "一对证明", proof: "h : P ∧ Q",
      build: "给定 hp : P 和 hq : Q，把两份证明按顺序放进 ⟨hp, hq⟩。",
      prompt: "取出哪一份？",
      choices: [
        ["取左边", "h.left : P", "左边存放的是 P 的证明。"],
        ["取右边", "h.right : Q", "右边存放的是 Q 的证明。"]
      ]
    },
    {
      symbol: "→", title: "蕴含", form: "转换证明的函数", proof: "f : P → Q",
      build: "假设拿到任意一份 P 的证明，写出由它得到 Q 的证明的方法。",
      prompt: "传入哪一份？",
      choices: [
        ["hp : P", "f hp : Q", "输入的类型对上了。把 f 用在 hp 上，就得到 Q 的证明。"],
        ["hq : Q", "输入类型不符", "这里只知道 P 和 Q 是任意命题。f 要求 P 的证明，不能拿 Q 的证明反向推回去。", true]
      ]
    },
    {
      symbol: "∀", title: "全称", form: "依赖函数", proof: "g : ∀ n : Nat, R n",
      build: "任取自然数 n，给出 R n 的证明。这里 R n 表示 n ≤ n + 1。",
      prompt: "代入哪个数？",
      choices: [
        ["代入 2", "g 2 : R 2", "这份证明的类型是 2 ≤ 2 + 1，化简后就是 2 ≤ 3。"],
        ["代入 5", "g 5 : R 5", "这份证明的类型变成 5 ≤ 5 + 1，化简后就是 5 ≤ 6。"]
      ]
    }
  ];

  host.innerHTML = `
    <div class="presets proof-kinds" role="group" aria-label="选择命题的形状">
      ${cards.map((c) => `<button type="button"><span>${c.symbol}</span>${c.title}</button>`).join("")}
    </div>
    <div class="proof-form"><small></small><code></code><p></p></div>
    <div class="proof-try">
      <b></b>
      <div role="group"><button type="button"></button><button type="button"></button></div>
    </div>
    <div class="proof-out" role="status" aria-atomic="true"><b></b><span></span></div>`;

  const kinds = [...host.querySelectorAll(".proof-kinds button")];
  const form = host.querySelector(".proof-form");
  const prompt = host.querySelector(".proof-try b");
  const actions = host.querySelector(".proof-try [role=group]");
  const buttons = [...actions.querySelectorAll("button")];
  const result = host.querySelector(".proof-out");
  let current;

  function choose(index) {
    const [, term, note, error] = current.choices[index];
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    result.classList.toggle("proof-error", Boolean(error));
    result.querySelector("b").textContent = term;
    result.querySelector("span").textContent = note;
  }

  function showCard(index) {
    current = cards[index];
    kinds.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
    form.querySelector("small").textContent = current.form;
    form.querySelector("code").textContent = current.proof;
    form.querySelector("p").textContent = current.build;
    prompt.textContent = current.prompt;
    actions.setAttribute("aria-label", current.prompt);
    buttons.forEach((b, i) => b.textContent = current.choices[i][0]);
    choose(0);
  }

  kinds.forEach((b, i) => b.addEventListener("click", () => showCard(i)));
  buttons.forEach((b, i) => b.addEventListener("click", () => choose(i)));
  showCard(0);
});
