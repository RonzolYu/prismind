// 课时页：选择题与小节跳转条
document.querySelectorAll(".quiz").forEach((quiz) => {
  const why = quiz.querySelector(".why");
  why.hidden = true;
  quiz.querySelectorAll("ol > li").forEach((li, i) => {
    const button = document.createElement("button");
    button.type = "button";
    const letter = document.createElement("i"), text = document.createElement("span"), mark = document.createElement("span");
    letter.textContent = "ABCDEF"[i];
    text.append(...li.childNodes);
    mark.className = "mark";
    mark.setAttribute("role", "status");
    button.append(letter, text, mark);
    li.append(button);
    button.addEventListener("click", () => {
      const right = i + 1 === Number(quiz.dataset.answer);
      button.dataset.state = right ? "good" : "bad";
      mark.textContent = right ? "正确" : "不对";
      why.hidden = false;
    });
  });
});

(() => {
  const bar = document.getElementById("tabs"), links = [...bar.querySelectorAll("a")];
  const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let last = -2;
  const update = () => {
    const line = bar.getBoundingClientRect().bottom + 60;
    let now = heads.findLastIndex((h) => h.getBoundingClientRect().top < line);
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) now = heads.length - 1;
    if (now === last) return;
    last = now;
    links.forEach((a, i) => (i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    if (now >= 0) bar.scrollTo({ left: links[now].offsetLeft - bar.offsetLeft - 20 });
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
})();
