// Relative paths work in both the local library and the monochrome tree.
window.philosophyLinks = function (project) {
  const chapters = [
    ['zhe','孟子 · B04','有不忍之心，就一定会施救吗？','../../LINZHI/Zhelin/site/index.html#lesson/B04'],
    ['P11','康德 · A01','能想象相反的情形吗？','../P11/index.html#lesson/A01'],
    ['P12','法哲学 · A01','知道禁令，就等于认同它吗？','../P12/index.html#lesson/A01'],
    ['P16','思想史 · A01','维持整体只靠一种机制吗？','../P16/index.html#lesson/A01'],
    ['P40','神学 · A01','诗人讲的神和哲学家讲的神，对得上吗？','../P40/index.html#lesson/A01']
  ];
  return `<details class="philosophy-links">
    <summary>五册联读 · 从这条线索，能推出什么？</summary>
    ${chapters.filter(([id])=>id!==project).map(([,title,ask,url])=>
      `<a target="_blank" rel="noopener" href="${url}"><b>${title} ↗</b><span>${ask}</span></a>`).join('')}
    <small>在新标签页对照，关闭后回到本段。每册独立保存进度。</small>
  </details>`;
};

;
/* 法哲学：只给课文增加对读线索，选项和学完标记各自保存。 */
(() => {
  "use strict";
  const debates = {
    A: "城邦的命令能压过更高的义务吗？",
    B: "没有共同信仰，法律凭什么约束人？",
    C: "能先辨认法律，再评价它的好坏吗？",
    D: "遇到疑案，法官发现法还是创造法？",
    E: "乡间与法庭为何会给出不同的公道？"
  };

  // 位置与来源属于当前历史记录。同一课从目录重进时不应跳到旧对读段。
  let jump;
  function compareLink({main, lessons, code}) {
    const pair = main.querySelector(".read .twin");
    const link = pair.querySelector("a");
    const target = link.hash.split("/")[1];
    if (jump?.to === code) history.replaceState({...history.state, p12From:jump}, "");
    jump = null;
    const from = history.state?.p12From;
    const source = from?.to === code && lessons.get(from.code);
    if (source) {
      const label = `← 返回 ${source.sec} ${source.title} · 接着读`;
      const back = document.createElement("button");
      back.type = "button";
      back.className = "law-back";
      back.textContent = label;
      back.onclick = () => history.back();
      main.querySelector(".crumb").after(back);
      if (source.code !== target) {
        const again = back.cloneNode(true);
        again.onclick = back.onclick;
        pair.append(again);
      }
    }
    link.addEventListener("click", e => {
      if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (source?.code === target) {
        e.preventDefault();
        history.back();
        return;
      }
      const spot = {code, top:link.getBoundingClientRect().top};
      history.replaceState({...history.state, p12Spot:spot}, "");
      jump = {code, to:target};
    });

    const spot = history.state?.p12Spot;
    if (spot?.code === code && Number.isFinite(spot.top)) {
      // 相对于链接恢复位置，横竖屏切换后也能回到同一段。
      link.focus({preventScroll:true});
      const top = Math.min(spot.top, innerHeight - link.getBoundingClientRect().height);
      scrollBy(0, link.getBoundingClientRect().top - top);
    }
  }

  window.handoutExtension = ({C, main, state, save, lessons, esc}) => {
    for (const list of main.querySelectorAll(".chapterList")) {
      const chapter = list.closest(".chapter");
      const id = chapter.querySelector("h2 a").hash.split("/")[1];
      chapter.querySelector(".deck").textContent = debates[id];
    }

    const code = main.querySelector(".reason-card")?.dataset.key;
    if (!code) return;
    if (code === "A01") main.querySelector(".read .pair thead th").textContent = "人物";
    const {title, sides, variation} = C.choices[code].scene;
    const view = state.views[code] ||= {};
    const card = document.createElement("section");
    card.className = "law-case";
    card.setAttribute("aria-labelledby", "law-heading");
    card.innerHTML = `<span>切换视角 · 可选</span>
      <h3 id="law-heading">${esc(title)}</h3>
      <div role="group" aria-label="切换理由">${sides.map(([label]) =>
        `<button type="button" aria-controls="law-reason">${esc(label)}</button>`).join("")}</div>
      <p id="law-reason" aria-live="polite"></p>
      <details><summary>${esc(variation[0])}</summary><p>${esc(variation[1])}</p></details>`;
    const controls = [...card.querySelectorAll("button")];
    const extra = card.querySelector("details");
    function select(index) {
      controls.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
      card.querySelector("#law-reason").textContent = sides[index][1];
    }
    select(view.side === 1 ? 1 : 0);
    controls.forEach((button, i) => button.addEventListener("click", () => {
      select(i);
      view.side = i;
      save();
    }));
    extra.open = !!view.expanded;
    extra.addEventListener("toggle", () => {
      if (card.isConnected && extra.open !== !!view.expanded) {
        view.expanded = extra.open;
        save();
      }
    });
    main.querySelector(".read .twin").before(card);
    compareLink({main, lessons, code});
  };
})();

;
(() => {
  "use strict";
  const C = window.COURSE, main = document.getElementById("main");
  if (!C) { main.textContent = "课程数据没有载入，请确认 data 文件夹完整。"; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const lessons = new Map(C.lessons.map((l, i) => [l.code, Object.assign(l, {i})]));
  const chapters = new Map(C.chapters.map(c => [c.code, c]));
  const people = new Map(C.authors.people.map(p => [String(p.id), p]));

  if (!document.documentElement.hasAttribute("data-ink")) {
    const brand = document.querySelector("header .brand");
    const identity = document.createElement("div");
    identity.className = "handout-identity";
    brand.before(identity);
    identity.append(brand);
    identity.insertAdjacentHTML("beforeend", `<a class="library-return" href="../../LINZHI/KnowledgeGrove/index.html#${C.id}">回知谱 ↗</a>`);
  }

  // 浏览器禁用存储时仍可阅读，只是不保留进度。
  const KEY = "prismind." + C.id + ".v1";
  let state = {done:{}, notes:{}, last:"", picks:{}, views:{}};
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (old && typeof old === "object" && !Array.isArray(old)) {
      state = {...state, ...old};
      for (const k of ["done", "notes", "picks", "views"]) {
        if (!state[k] || typeof state[k] !== "object" || Array.isArray(state[k])) state[k] = {};
      }
      if (!lessons.has(state.last)) state.last = "";
    }
  } catch { /* 存储内容损坏时从空白开始 */ }
  let timer;
  function toast(text) {
    const t = document.getElementById("toast");
    t.textContent = text;
    t.classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(() => t.classList.remove("on"), 2200);
  }
  function save(message) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); if (message) toast(message); }
    catch { toast("浏览器不允许保存，本次内容关闭后会丢失"); }
  }

  const row = l => `<li><a href="#lesson/${l.code}"><b>${l.sec}</b><span>${l.title}<em>${l.ask}</em></span>${state.done[l.code] ? '<span class="ok">已学</span>' : "<span></span>"}</a></li>`;
  const crumb = (...items) => `<div class="crumb"><a href="#home">目录</a>${items.map(x => `<span aria-hidden="true">/</span>${x}`).join("")}</div>`;
  const map = (m, alt) => `<div class="scroll mapbox" tabindex="0" role="region" aria-label="${esc(alt)}"><div class="map"><img src="${m.img}" width="${m.width}" height="${m.height}" alt="${esc(alt)}">${
    m.spots.map(([x, y, w, h, url, text]) => `<a href="${url}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-label="${esc(text)}"></a>`).join("")}</div></div>`;

  function chapterRows(c, current) {
    const rows = `<ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol>`;
    if (!["P12", "P40"].includes(C.id)) return rows;
    const active = c.code === current;
    return `<details class="chapterList"${active ? " open" : ""}>
      <summary aria-label="${esc(c.title)}，共 ${c.lessons.length} 课">课目 · ${c.lessons.length} 课</summary>${rows}</details>`;
  }

  function home() {
    const next = lessons.get(state.last) || C.lessons[0];
    const done = C.lessons.filter(l => state.done[l.code]).length;
    return {tone:"Pine", title:"", html:`<section class="cover"><div><h1>${C.title}</h1><p class="sub">${C.subtitle}</p><p>${C.intro}</p>
      <p class="facts">${C.facts}${done ? `，已学 ${done} 课` : ""}</p>
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头读起"}　${next.sec} ${next.title}</a></div></div>
      <figure><img src="${C.cover}" width="${C.coverSize[0]}" height="${C.coverSize[1]}" alt="${esc(C.coverAlt)}" style="min-width:0"></figure></section>
      ${C.chapters.map(c => `<section class="chapter" data-tone="${c.tone}"><div><h2><a href="#chapter/${c.code}">${c.title}</a></h2><p class="deck">${c.deck}</p>
        <p class="links"><a href="#chapter/${c.code}">导读</a><a href="#chapter/${c.code}/mind">思维导图</a><a href="#chapter/${c.code}/table">对比表</a></p></div>
        ${chapterRows(c, next.chapter)}</section>`).join("")}
      <section class="chapter"><div><h2><a href="#closing">${C.closing.title}</a></h2></div><p>${C.closing.deck}</p></section>
      <p class="facts">${C.tocNote}</p>`};
  }

  // Each printed part has its own key, including the four /b continuations.
  const letters = indices => indices.map(i => String.fromCharCode(65+i)).join("、");
  function reasonContent(key) {
    const q = C.choices[key], record = state.picks[key] || {};
    const picked = record.submitted || record.draft || [], locked = !!record.submitted;
    const correct = q.options.flatMap(([,ok], i) => ok ? [i] : []);
    const multi = correct.length > 1, name = "reason-" + key.replace("/", "-");
    const wrong = picked.filter(i => !correct.includes(i)), missed = correct.filter(i => !picked.includes(i));
    const pass = !wrong.length && !missed.length;
    const verdict = pass ? "选择正确" : wrong.length ? "再看这一步" : "还缺一处依据";
    const options = q.options.map(([text, ok, why], i) => {
      const checked = picked.includes(i);
      return `<label><input type="${multi ? "checkbox" : "radio"}" name="${name}" value="${i}"
        ${checked ? "checked" : ""} ${locked ? "disabled" : ""}>
        <span><b>${letters([i])}.</b> ${esc(text)}</span></label>`;
    }).join("");
    let feedback = "";
    if (locked) {
      const points = pass || !multi ? q.options.map((_, i) => i) : wrong;
      const notes = points.map(i => {
        const [,ok,why] = q.options[i];
        const tag = ok ? "成立" : picked.includes(i) ? "误选" : "排除";
        return `<li><b>${letters([i])} · ${tag}</b>　${esc(why)}</li>`;
      });
      if (multi) for (const i of missed) {
        notes.push(`<li><b>再找证据</b>　${esc(q.missing?.[i] || q.options[i][2])}</li>`);
      }
      feedback = `<div class="reason-feedback" role="status"><strong>${verdict}</strong><ul>${notes.join("")}</ul></div>`;
    }
    return `<div class="reason-kind"><span>随课判断 · ${multi ? "多选" : "单选"}</span>
      ${record.first ? "<span>初选 " + letters(record.first) + "</span>" : ""}</div>
      <h3 id="${name}">${esc(q.prompt)}</h3>
      <div class="reason-options" role="group" aria-labelledby="${name}">${options}</div>
      ${feedback}${locked ? '<button type="button" class="reason-retry">重新选择</button>'
        : `<button type="button" class="reason-grade" ${picked.length ? "" : "disabled"}>提交选择</button>`}`;
  }
  main.addEventListener("change", e => {
    const card = e.target.closest(".reason-card");
    if (!card || !e.target.matches("input")) return;
    const record = state.picks[card.dataset.key] ||= {};
    if (record.submitted) return;
    record.draft = [...card.querySelectorAll("input:checked")].map(input => +input.value);
    card.querySelector(".reason-grade").disabled = !record.draft.length;
    save();
  });
  main.addEventListener("click", e => {
    const button = e.target.closest(".reason-grade,.reason-retry");
    if (!button) return;
    const card = button.closest(".reason-card"), key = card.dataset.key, record = state.picks[key];
    if (button.matches(".reason-retry")) {
      record.draft = [];
      delete record.submitted;
    } else {
      if (!record?.draft?.length || record.submitted) return;
      record.submitted = [...record.draft];
      record.first ||= [...record.draft];
    }
    save();
    card.innerHTML = reasonContent(key);
    card.focus({preventScroll:true});
    card.scrollIntoView({block:"start"});
  });

  function lesson(code, part) {
    const l = lessons.get(code), c = chapters.get(l.chapter), [first, second] = l.parts;
    const prev = C.lessons[l.i-1], next = C.lessons[l.i+1];
    if (state.last !== code) { state.last = code; save(); }
    const key = n => code + (n ? "/b" : "");
    const body = (p, n) => `<p class="from">选读　${p.read}</p>${p.html}
      <section class="reason-card" tabindex="-1" data-key="${key(n)}">${reasonContent(key(n))}</section>
      <details class="personal-note"><summary>个人笔记 · 可选${state.notes[key(n)] ? "　已记录" : ""}</summary>
        <p>${p.question}</p><label for="note${n}">本段笔记</label><textarea id="note${n}" data-note="${key(n)}">${esc(state.notes[key(n)] || "")}</textarea></details>`;
    return {tone:c.tone, title:l.title, focus:part === "b" ? "part-b" : "", html:`${crumb(`<a href="#chapter/${c.code}">${c.title}</a>`)}
      <div class="study philosophy"><article class="read"><p class="no">${l.sec}</p><h1>${l.title}<small>${l.ask}</small></h1>${body(first, 0)}
      ${second ? `<section class="part" id="part-b" tabindex="-1"><h2 class="go2">${second.title}</h2><p class="sub">${second.ask}</p>${body(second, 1)}</section>` : ""}
      ${code === "A01" ? window.philosophyLinks(C.id) : ""}
      <p style="margin-top:34px"><button class="mark" type="button" aria-pressed="${!!state.done[code]}" data-done="${code}">${state.done[code] ? "已学完" : "标记学完"}</button></p>
      <div class="pager">${prev ? `<a href="#lesson/${prev.code}">← ${prev.sec} ${prev.title}</a>` : `<a href="#chapter/${c.code}">← ${c.title}</a>`}${
        next ? `<a href="#lesson/${next.code}">${next.sec} ${next.title} →</a>` : `<a href="#closing">${C.closing.title} →</a>`}</div></article>
      <aside class="rail"><h2>${c.title}</h2><ol>${c.lessons.map(x => lessons.get(x)).map(x => `<li><a href="#lesson/${x.code}"${x === l ? ' aria-current="page"' : ""}>${x.sec} ${x.title}</a></li>`).join("")}</ol>
      ${l.authors.length ? `<div><h2>人物与著述</h2><p>${l.authors.map(id => people.get(String(id))).map(p => `<a href="#author/${p.id}">${p.name}</a>`).join("")}</p></div>` : ""}</aside></div>`};
  }

  function chapter(code, tab) {
    const c = chapters.get(code), i = C.chapters.indexOf(c), t = c.table;
    return {tone:c.tone, title:c.title, focus:tab || "", html:`${crumb(`<span>${c.title}</span>`)}<article class="page">
      <div class="plate"><img src="${c.plate}" width="${C.plateSize[0]}" height="${C.plateSize[1]}" alt=""></div>
      <p class="no">0${c.no}</p><h1>${c.title}</h1><p class="deck">${c.deck}</p><div class="read">${c.html}</div>
      <h2>本章各课</h2><ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol>
      <h2 id="mind" tabindex="-1">思维导图</h2>${map(c.mind, c.title + "思维导图")}<p class="facts">${c.mind.hint}</p>
      <dl class="notes">${c.mind.notes.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
      <h2 id="table" tabindex="-1">对比表　${t.title}</h2><p class="deck">${t.deck}</p>${t.html}
      <div class="ask"><h3>${t.ask}</h3><p>${t.text}</p><p class="facts">原著对读　${t.read.join("　—　")}</p></div>
      <div class="pager">${i ? `<a href="#chapter/${C.chapters[i-1].code}">← ${C.chapters[i-1].title}</a>` : ""}<a href="#lesson/${c.lessons[0]}">进入本章第一课 →</a></div></article>`};
  }

  function authors() {
    return {tone:"Plum", title:"人物与著述", html:`<article class="page"><h1>人物与著述</h1><p class="deck">${C.facts}</p>
      ${C.authors.sections.map(s => `<section data-tone="${s.tone}"><h2>${s.name}</h2><div class="people">${s.ids.map(id => people.get(String(id))).map(p => `<a href="#author/${p.id}">${p.name}<span>${p.works.length} 条</span></a>`).join("")}</div></section>`).join("")}
      <div class="read">${C.authors.guide}</div></article>`};
  }
  function author(id) {
    const p = people.get(id), list = C.authors.people, i = list.indexOf(p);
    const tone = C.authors.sections.find(s => s.ids.includes(p.id)).tone;
    const near = C.lessons.filter(l => l.authors.includes(p.id));
    return {tone, title:p.name, html:`${crumb('<a href="#authors">人物与著述</a>')}<article class="page"><h1>${p.name}${p.life ? `　<small class="facts">${p.life}</small>` : ""}</h1>
      <p class="deck">${p.intro}</p>
      <ol class="works read">${p.works.map(w => `<li><b>${w[1]}</b><em>${w[2]}</em><p>${w[3]}</p></li>`).join("")}</ol>
      ${near.length ? `<h2>相关课目</h2><ol class="rows">${near.map(row).join("")}</ol>` : ""}
      <h2>原著与研究</h2><p>${p.sources}</p>
      <div class="pager">${i ? `<a href="#author/${list[i-1].id}">← ${list[i-1].name}</a>` : ""}${list[i+1] ? `<a href="#author/${list[i+1].id}">${list[i+1].name} →</a>` : '<a href="#authors">回到人物目录 →</a>'}</div></article>`};
  }
  const terms = () => ({tone:"Plum", title:"术语对照", html:`<article class="page"><h1>术语对照</h1><p class="deck">${C.terms.deck}</p><div class="read wide">${C.terms.html}</div></article>`});
  const closing = () => ({tone:"Pine", title:C.closing.title, html:`${crumb("<span>结语</span>")}<article class="read"><h1>${C.closing.title}</h1><p class="from">${C.closing.deck}</p>${C.closing.html}
      <div class="pager"><a href="#lesson/${C.lessons.at(-1).code}">← ${C.lessons.at(-1).title}</a><a href="#atlas">全书脉络图 →</a></div></article>`});
  const atlas = () => ({tone:"Plum", title:"图谱", html:`<article class="page"><h1>全书脉络图</h1><p class="deck">点击章名、论题或节号可以跳到相应课目。</p>${map(C.atlas, "全书脉络图")}
      <h2>${C.atlas.head}</h2><ul class="cross">${C.atlas.cross.map(x => `<li>${x[0]} → ${x[1]}<span>${x[2]}</span></li>`).join("")}</ul>
      <h2>各章图表</h2><ul class="cross">${C.chapters.map(c => `<li>${c.title}　<a href="#chapter/${c.code}/mind">思维导图</a>　<a href="#chapter/${c.code}/table">对比表</a></li>`).join("")}</ul></article>`});

  function resolve(hash) {
    const [kind, id, sub] = hash.replace(/^#/, "").split("/");
    if (kind === "lesson" && lessons.has(id)) return lesson(id, sub);
    if (kind === "chapter" && chapters.has(id)) return chapter(id, sub);
    if (kind === "author" && people.has(id)) return author(id);
    if (kind === "authors") return authors();
    if (kind === "terms" && C.terms) return terms();
    if (kind === "closing") return closing();
    if (kind === "atlas") return atlas();
    return home();
  }
  let ready = false;
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    const page = resolve(location.hash);
    main.innerHTML = page.html;
    document.body.dataset.tone = page.tone;
    document.title = (page.title ? page.title + " · " : "") + C.title + " · 思谱";
    const now = location.hash.replace(/^#/, "").split("/")[0].replace(/^author$/, "authors") || "home";
    for (const a of document.querySelectorAll("nav a")) {
      const here = a.getAttribute("href") === "#" + now;
      here ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    }
    const spot = page.focus && document.getElementById(page.focus);
    if (spot) { spot.focus({preventScroll:true}); spot.scrollIntoView(); }
    else if (ready) { scrollTo(0, 0); main.focus({preventScroll:true}); }
    ready = true;
    window.handoutExtension({C,main,state,save,lessons,chapters,esc,render});
  }
  let typing;
  main.addEventListener("input", e => {
    const k = e.target.dataset?.note;
    if (!k) return;
    if (e.target.value.trim()) state.notes[k] = e.target.value; else delete state.notes[k];
    clearTimeout(typing);
    e.target.closest("details").querySelector("summary").textContent = "个人笔记 · 可选" + (state.notes[k] ? "　已记录" : "");
    typing = setTimeout(() => save("笔记已保存"), 700);
  });
  addEventListener("pagehide", () => { if (typing) { clearTimeout(typing); save(); } });
  main.addEventListener("click", e => {
    const b = e.target.closest?.("[data-done]");
    if (!b) return;
    const code = b.dataset.done;
    if (state.done[code]) delete state.done[code]; else state.done[code] = 1;
    b.setAttribute("aria-pressed", !!state.done[code]);
    b.textContent = state.done[code] ? "已学完" : "标记学完";
    save(state.done[code] ? "已记下" : "已取消");
  });
  addEventListener("hashchange", render);
  render();
})();
