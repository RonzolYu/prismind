// 每一页都用：学习进度与窄屏目录
(() => {
  const KEY = "mathmaster.done";
  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(v) ? [...new Set(v.filter(i => typeof i === "string" && /^[A-H]\d{2}$/.test(i)))] : [];
    } catch { return []; }
  };
  const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };
  const button = document.getElementById("done");

  function show(done = read()) {
    document.querySelectorAll("[data-count]").forEach((e) => {
      const total = Number(e.textContent.match(/\/ (\d+)/)[1]);
      const n = done.filter(i => i[0] === e.dataset.count && +i.slice(1) > 0 && +i.slice(1) <= total).length;
      e.textContent = `${n} / ${total} 课`;
      document.querySelector(`[data-bar="${e.dataset.count}"]`).style.width = `${(100 * n) / total}%`;
    });
    document.querySelectorAll("a[data-lessons]").forEach((a) => {
      const lessons = a.dataset.lessons.split(" ");
      const next = lessons.find(id => !done.includes(id));
      a.href = (next || lessons[0][0]) + ".html";
      a.textContent = !next ? "复习本类" : lessons.some(id => done.includes(id)) ? "继续学习 · " + next : "开始学习";
    });
    document.querySelectorAll("a[data-id]").forEach((a) => {
      const is = done.includes(a.dataset.id);
      a.querySelector(".tick").toggleAttribute("hidden", !is);
      a.title = is ? "已学完" : "";
    });
    if (button) {
      const is = done.includes(button.dataset.lesson);
      button.setAttribute("aria-pressed", is);
      button.className = is ? "outline" : "primary";
      button.textContent = is ? "已学完，点此取消" : "标记为学完";
    }
  }
  button?.addEventListener("click", () => {
    const id = button.dataset.lesson, old = read();
    const next = old.includes(id) ? old.filter((i) => i !== id) : [...old, id];
    if (write(next)) show(next);
    else button.textContent = "浏览器不允许保存进度";
  });
  show();
  addEventListener("pageshow", (e) => { if (e.persisted) show(); });
  addEventListener("storage", () => show());

  const open = document.getElementById("open"), close = document.getElementById("close");
  if (open) {
    const toggle = (on) => {
      document.body.classList.toggle("open", on);
      open.setAttribute("aria-expanded", on);
      (on ? close : open).focus();
    };
    open.addEventListener("click", () => toggle(true));
    close.addEventListener("click", () => toggle(false));
    document.getElementById("shade").addEventListener("click", () => toggle(false));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("open")) toggle(false); });
  }
  // 目录较长时，让当前这一课露出来
  const nav = document.getElementById("nav"), here = nav?.querySelector(".here");
  if (here) nav.scrollTop = here.offsetTop - nav.offsetTop - nav.clientHeight / 2;
})();
