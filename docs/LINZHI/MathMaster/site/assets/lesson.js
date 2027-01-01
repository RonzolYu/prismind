// One tap per question. The hand-marked completion flag is independent of practice.
(() => {
  const id = document.getElementById("done").dataset.lesson;
  const article = document.querySelector("article.prose");
  const b02 = id === "B02";
  if (b02) {
    // On phones let each case carry the real column labels rather than lose the final column.
    const [comparison, steps] = article.querySelectorAll(".table");
    comparison.classList.add("error-table");
    steps.classList.add("step-table");
    const headings = [...comparison.querySelectorAll("th")].map(cell => cell.textContent.trim());
    for (const row of comparison.querySelectorAll("tbody tr")) {
      [...row.cells].forEach((cell, i) => { if (i) cell.dataset.label = headings[i]; });
    }
  }
  const feedback = [
    ["1 是两对角元的积。条件数比较最长与最短半轴。", "10 只算了最长半轴。最短半轴为 0.1，还要做除法。", "最长半轴是最短半轴的 100 倍。"],
    ["16 位是双精度的有效位数，还没估计输入误差的放大。", "按量级估计，16 位减去可能损失的 10 位，约余 6 位。", "条件数很大，但这里估计的相对前向误差仍远小于 1。"],
    ["条件数只有 5。先算出相对残差至少有多大，再判断是否是问题太敏感。", "问题的放大倍数有限，应检查计算过程。", "若误差为 30%，即使放大 5 倍，相对残差也不得低于 6%。这远高于双精度舍入水平。"],
    ["把残差从右端减掉，就得到这个近似解精确满足的系统。", "相对残差与相对前向误差对应不同的量，缺少条件数不能直接划等号。", "12 位这个结论针对解的精度。问题本身若很敏感，解可能差得很远。"],
    ["第一组在第一行完全抵消，第二行只剩 0.02。", "这组离真解更近，但代回两行都产生偏差。先分别比较残差向量的长度。", "两组第一行的残差分别为 0 和 −0.02，第二行的绝对残差也不相同。"],
    ["这里两个正号会给出 (α−β)r。右端扰动移项后要取反。", "右端扰动取负号，移项后两份残差正好相加。", "只动右端也能满足方程，却要付出 ‖r‖/‖b‖。在本题的非零条件下，这个相对改动严格大于 η。"]
  ];
  const letters = "ABCDEF";
  const entry = document.getElementById("练习");
  const caption = document.createElement("p");
  caption.className = "study-hint";
  caption.textContent = b02
    ? "6 道单选 · 第 5、6 题先判断关键一步，再看完整推导。"
    : "4 道单选 · 第 5、6 题为选读例题，可直接展开对照推导。";
  if (id === "E19" || id === "E20") {
    caption.textContent = "1 道单选 · 之后可选读例题与解答。";
  }
  entry.after(caption);
  article.querySelectorAll(".question:not(:has(.checkpoint))").forEach((section) => {
    const label = document.createElement("div");
    label.className = "reading-label";
    label.textContent = "选读 · 对照例题";
    section.prepend(label);
  });
  article.querySelectorAll(".quiz, .checkpoint").forEach((quiz, n) => {
    const why = quiz.querySelector(".why");
    const holder = quiz.closest(".question") || quiz;
    const solution = holder.querySelector(":scope > details");
    const key = "mathmaster.pick." + id + "." + (n + 1);
    const correct = Number(quiz.dataset.answer) - 1;
    const check = (v) => Number.isInteger(v) && v >= 0 && v < options.length;
    holder.id = "practice-" + (n + 1);
    const prompt = document.createElement("div");
    const status = document.createElement("span");
    const retry = document.createElement("button");
    const note = document.createElement("div");
    prompt.className = "choices-message";
    status.setAttribute("role", "status");
    retry.type = "button";
    retry.className = "retry";
    retry.textContent = "再选一次";
    note.className = "reason";
    prompt.append(status, retry);
    why.before(prompt, note);
    if (b02 && n >= 4) {
      const link = document.createElement("a");
      link.href = n === 4 ? "#angle-compare" : "#error-proof";
      link.textContent = n === 4 ? "回看夹角与残差 ↑" : "回看扰动上界 ↑";
      prompt.append(link);
      const back = document.createElement("a");
      back.className = "return-quiz";
      back.href = "#" + holder.id;
      back.textContent = "回到第 " + (n + 1) + " 题 ↓";
      document.addEventListener("DOMContentLoaded", () => document.querySelector(link.hash).append(back), {once:true});
    }

    const options = [...quiz.querySelectorAll(":scope > ol > li")].map((li, i) => {
      const button = document.createElement("button");
      button.type = "button";
      const letter = document.createElement("i"), text = document.createElement("span"), mark = document.createElement("span");
      letter.textContent = letters[i];
      text.append(...li.childNodes);
      mark.className = "mark";
      button.append(letter, text, mark);
      li.append(button);
      button.addEventListener("click", () => choose(i));
      return button;
    });
    let first;
    const display = (i) => {
      const answered = check(i);
      options.forEach((b, j) => {
        const picked = i === j;
        b.setAttribute("aria-pressed", String(picked));
        if (picked) b.dataset.state = i === correct ? "good" : "bad";
        else delete b.dataset.state;
        b.querySelector(".mark").textContent = !picked ? "" : i === correct ? "正确" : "不对";
      });
      if (solution) {
        solution.hidden = !answered;
        if (!answered) solution.open = false;
      }
      prompt.hidden = why.hidden = !answered;
      note.hidden = !answered || !b02;
      note.textContent = answered && b02 ? feedback[n][i] : "";
      status.textContent = answered
        ? "初选 " + letters[first] + "　·　" + (i === correct ? "答对了" : "正确选项 " + letters[correct])
        : "";
    };
    const choose = (i) => {
      if (!check(first) && check(i)) first = i;
      display(i);
      try { localStorage.setItem(key, JSON.stringify({ first, last: i })); }
      catch { if (check(i)) status.textContent += " · 本页有效"; }
    };
    retry.addEventListener("click", () => {
      choose(null);
      options[0].focus({ preventScroll: true });
      holder.scrollIntoView({ block: "start" });
    });
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch {}
    first = check(saved?.first) ? saved.first : saved?.last;
    display(check(saved?.last) ? saved.last : null);
  });
})();

// Always-visible destinations plus the original section titles, including extra projects.
(() => {
  const bar = document.getElementById("tabs");
  const topics = bar.querySelector("#topics");
  const title = topics.querySelector("summary span");
  const links = [...topics.querySelectorAll("a")];
  const quick = [...bar.querySelectorAll(".quick a")];
  const target = a => document.getElementById(decodeURIComponent(a.hash.slice(1)));
  const heads = links.map(target);
  const lesson = document.getElementById("done").dataset.lesson;
  const labels = links.map(a => a.textContent);
  const proof = target(quick[1]), practice = target(quick[2]);
  let lastSection = -1, lastStage = -1;
  const update = () => {
    const y = bar.getBoundingClientRect().bottom + 42;
    const section = Math.max(0, heads.findLastIndex(h => h.getBoundingClientRect().top <= y));
    const stage = practice.getBoundingClientRect().top <= y ? 2 : proof.getBoundingClientRect().top <= y ? 1 : 0;
    if (lastSection !== section) {
      lastSection = section;
      title.textContent = lesson + " · " + labels[section];
      title.title = labels[section];
      links.forEach((a, i) => i === section ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current"));
    }
    if (lastStage !== stage) {
      lastStage = stage;
      quick.forEach((a, i) => i === stage ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current"));
    }
  };
  const reveal = () => {
    const selected = [...document.querySelectorAll(".proof")].find(e => "#" + e.id === location.hash);
    if (selected) selected.open = true;
    requestAnimationFrame(update);
  };
  const close = () => { topics.open = false; };
  document.addEventListener("click", event => {
    const a = event.target.closest("a");
    if (a || !topics.contains(event.target)) close();
    if (a?.hash === "#error-proof" && document.getElementById("error-proof")) {
      document.getElementById("error-proof").open = true;
    }
  });
  document.addEventListener("keydown", e => {
    if (topics.open && e.key === "Escape") {
      close();
      topics.querySelector("summary").focus();
    }
  });
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  window.addEventListener("hashchange", reveal);
  window.addEventListener("pageshow", update);
  document.addEventListener("toggle", () => requestAnimationFrame(update), true);
  reveal();
  update();
})();
