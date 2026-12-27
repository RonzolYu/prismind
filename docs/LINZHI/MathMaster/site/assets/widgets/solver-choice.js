// B17：决策依据仅来自手动回答。看不到原矩阵，不把经验推荐当作误差保证。
MM.widget("solver-choice", (host) => {
  const questions = [
    ["A 已确认实对称吗？", ["对称", "非对称", "还不确定"]],
    ["能确认 A 正定吗？", ["正定", "不定", "还不确定"]],
    ["矩阵怎样存储或应用？", ["大型稀疏", "只提供 Av", "中小型稠密"]],
    ["能否保存几十个基向量？", ["内存充足", "内存很紧"]]
  ];
  let answers = [];
  const fields = questions.map(([label, choices], j) => {
    const field = document.createElement("fieldset");
    field.className = "iter-branch";
    field.innerHTML = `<legend>${label}</legend><div class="presets"></div>`;
    choices.forEach((answer, k) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = answer;
      b.addEventListener("click", () => {
        if (answers[j] !== k) answers = answers.slice(0, j);
        answers[j] = k;
        draw();
      });
      field.querySelector("div").append(b);
    });
    host.append(field);
    return field;
  });
  const result = document.createElement("div");
  result.className = "b-readout iter-result"; result.setAttribute("aria-live", "polite");
  host.append(result);
  const reset = document.createElement("button");
  reset.type = "button"; reset.className = "outline iter-restart"; reset.textContent = "重新选择";
  host.append(reset);
  function draw() {
    const [sym, pos, storage, memory] = answers;
    const structured = sym === 0, spd = structured && pos === 0;
    const ready = sym !== undefined && (!structured || pos !== undefined);
    const needMemory = !structured && storage !== undefined && storage !== 2;
    const shown = [true, structured, ready, needMemory];
    fields.forEach((field, j) => {
      field.hidden = !shown[j];
      field.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", answers[j] === k));
    });
    const pending = shown.findIndex((on, i) => on && answers[i] === undefined);
    result.replaceChildren();
    function append(tag, s) {
      const el = document.createElement(tag); el.textContent = s; result.append(el);
    }
    if (pending !== -1) {
      const tips = ["先检查 A 和 Aᵀ 是否相同。这里假定要求解的是非奇异实方阵。", "有正定的理论依据，或 Cholesky 分解成功，才选正定。对角元为正还不够。",
        "若只知道如何算 Av，便无法直接读取矩阵的全部元素来做分解。", "一般矩阵还要权衡正交化和向量存储。"];
      append("span", tips[pending]);
      return;
    }
    if (storage === 2) {
      append("b", spd ? "先试 Cholesky 分解" : structured ? "先试带主元的 LDLᵀ 分解" : "先试带部分主元的 LU 分解");
      append("span", "稠密矩阵能放进内存时，直接法常是有用的基准。若有多个右端，可以复用分解。");
    } else {
      const method = spd ? "预条件共轭梯度法（PCG）" : structured ? "MINRES" : memory ? "BiCGStab" : "重启 GMRES(m)";
      append("b", "先试 " + method);
      append("span", spd ? "正定性使共轭方向上的曲率为正，短递推只需保存少量向量。"
        : structured ? "对称但无法保证正定，利用对称 Lanczos 递推最小化残差。"
        : memory ? "少存基向量，代价是收敛曲线可能振荡。留意递推分母过小。"
        : "按可用内存选重启长度 m，比较不同 m 下的耗时和残差。");
      append("span", storage === 1 ? "只提供 Av 时，先用算子本身测试。预条件要另外提供可用的近似求解操作。"
        : structured ? "可先试正定的对角或分块预条件。CG 和 MINRES 都应保留对称结构并配合对称正定预条件器。"
        : "可比较 ILU 与块 Jacobi 的构建成本、应用成本和残差下降。");
    }
    if (sym === 2) append("span", "尚未确认对称，暂按一般矩阵处理。确认结构后可重新选择。");
    append("span", "最后代回原方程，检查 ‖b − Ax‖。如果 A 奇异或只有近似对称，请重新分析适用条件。");
  }
  reset.addEventListener("click", () => { answers = []; draw(); fields[0].querySelector("button").focus(); });
  draw();
});
