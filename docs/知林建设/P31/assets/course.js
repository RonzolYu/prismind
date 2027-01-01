(() => {
  "use strict";
  const C = window.COURSE, main = document.getElementById("main");
  if (!C) { main.textContent = "课程数据没有载入，请确认 data 文件夹完整。"; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const lessons = new Map(C.lessons.map((l, i) => [l.code, Object.assign(l, {i})]));
  const chapters = new Map(C.chapters.map(c => [c.code, c]));


  // 每道题的编号是 课号.题名。换题练习单独算一道。
  const tasks = new Map();
  for (const l of C.lessons) for (const t of l.turn ? [...l.tasks, l.turn] : l.tasks) tasks.set(l.code + "." + t.id, {...t, l});
  const cards = C.lessons.filter(l => l.n);

  // 浏览器禁用存储时仍可练习，只是不保留记录。
  const KEY = "prismind." + C.id + ".v1";
  const state = {done:{}, notes:{}, quiz:{}, talk:{}, pair:[], last:""};
  let memoryOnly = false;
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (old && typeof old === "object" && !Array.isArray(old)) Object.assign(state, old);
  } catch { /* 从空白开始 */ }
  for (const k of ["done", "notes", "quiz", "talk"]) {
    if (!state[k] || typeof state[k] !== "object" || Array.isArray(state[k])) state[k] = {};
  }
  if (!lessons.has(state.last)) state.last = "";
  for (const [key, r] of Object.entries(state.quiz)) {
    const t = tasks.get(key), ok = v => Array.isArray(v) && v.every(i => Number.isInteger(i) && i >= 0 && i < t.options.length);
    if (!t || !r || !ok(r.picks) || !ok(r.first) || !ok(r.last)) delete state.quiz[key];
  }
  for (const [code, r] of Object.entries(state.talk)) {
    if (!lessons.has(code) || !r || !Array.isArray(r.ok) || r.ok.length !== 3) delete state.talk[code];
  }
  const validPair = p => Array.isArray(p) && p.length === 2 && p.every(k => lessons.get(k)?.n) && lessons.get(p[0]).chapter !== lessons.get(p[1]).chapter;
  if (!validPair(state.pair)) state.pair = [];
  function save(message) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); memoryOnly = false; }
    catch { memoryOnly = true; }
    const status = document.getElementById("note-status");
    if (status && message) status.textContent = memoryOnly ? "仅当前页可用" : message;
    const warning = document.getElementById("storage-note");
    if (warning) warning.hidden = !memoryOnly;
  }

  const letter = i => "ABCD"[i];
  const letters = ids => ids.map(letter).join("、");
  const blank = {picks:[], sent:false, first:[], last:[]};
  const record = key => state.quiz[key] || blank;
  const right = (t, picks) => t.options.every(([, good], i) => picks.includes(i) === !!good);
  const keysOf = l => [...l.tasks, ...(l.turn ? [l.turn] : [])].map(t => l.code + "." + t.id);
  function standing(l) {
    const keys = keysOf(l), sent = keys.filter(k => record(k).last.length);
    if (sent.some(k => !right(tasks.get(k), record(k).last))) return "待订正";
    return sent.length === keys.length ? "已答对" : sent.length ? `${sent.length} / ${keys.length}` : "";
  }
  const row = l => `<li><a href="#lesson/${l.code}"><b>${l.n ? l.sec : "·"}</b><span>${l.title}${l.tag ? `<em>${l.tag}</em>` : ""}</span><span class="ok">${state.done[l.code] ? "已学" : standing(l)}</span></a></li>`;
  const crumb = (...items) => `<div class="crumb"><a href="#home">目录</a>${items.map(x => `<span aria-hidden="true">/</span>${x}`).join("")}</div>`;

  function reviewList() {
    const wrong = [...tasks].filter(([k, t]) => record(k).last.length && !right(t, record(k).last));
    const sent = [...tasks.keys()].filter(k => record(k).last.length).length;
    if (!sent) return "";
    return `<details class="review" ${wrong.length ? "open" : ""}><summary>点选练习　${sent} / ${tasks.size} 已提交${wrong.length ? `　待订正 ${wrong.length}` : ""}</summary>
      ${wrong.length ? `<ul>${wrong.map(([k, t]) => `<li><a href="#lesson/${k.replace(".", "/")}"><b>${t.l.sec}</b> ${t.l.title}<small>${t.head}</small></a></li>`).join("")}</ul>` : "<p>提交过的题都答对了。</p>"}</details>`;
  }

  function home(at) {
    const next = lessons.get(state.last) || C.lessons[0];
    const done = C.lessons.filter(l => state.done[l.code]).length;
    return {tone:"Moss", title:"", focus:at ? "ch" + at : "", html:`<section class="cover"><div><h1>${C.title}</h1><p class="sub">${C.subtitle}</p><p>${C.intro}</p>
      <p class="facts">${C.facts}${done ? `，已学 ${done} 课` : ""}</p>
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头开始"}　${next.title}</a><a href="#pair">抽两题，限时连答</a></div></div>
      <figure><img src="${C.cover}" width="${C.coverSize[0]}" height="${C.coverSize[1]}" alt="${esc(C.coverAlt)}"></figure></section>
      ${reviewList()}
      ${C.chapters.map(c => `<section class="chapter" data-tone="${c.tone}" id="ch${c.code}" tabindex="-1"><div><h2>${c.title}</h2><p class="deck">${c.deck}</p></div>
        <ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol></section>`).join("")}`};
  }

  const grid = rows => `<div class="scroll"><table class="data"><thead><tr>${rows[0].map(x => `<th scope="col">${x}</th>`).join("")}</tr></thead>
    <tbody>${rows.slice(1).map(r => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  function quiz(key) {
    const t = tasks.get(key), {picks, sent, first} = record(key), wrong = [], missing = [];
    const name = key.replace(".", "-");
    const choices = t.options.map(([text, good, reason], i) => {
      const on = picks.includes(i), status = !sent ? "" : on ? good ? "right" : "wrong" : good ? "missed" : "";
      if (status === "wrong") wrong.push(i);
      if (status === "missed") missing.push(i);
      const word = {right:"选对", wrong:"误选", missed:t.many ? "漏选" : "正确项"}[status];
      return `<label class="answer ${status}"><input type="${t.many ? "checkbox" : "radio"}" name="${name}" value="${i}" ${on ? "checked" : ""} ${sent ? "disabled" : ""}>
        <span><b>${letter(i)}.</b> ${word ? `<strong>${word}</strong> ` : ""}${esc(text)}${sent ? `<small>${esc(reason)}</small>` : ""}</span></label>`;
    }).join("");
    const result = [wrong.length ? "误选 " + letters(wrong) : "", missing.length ? (t.many ? "漏选 " : "正确项 ") + letters(missing) : ""].filter(Boolean).join("，");
    const before = first.length && (!sent || letters(first) !== letters(picks)) ? "初选 " + letters(first) : "";
    return `<h2 id="${name}-t">${t.head}<small>${t.many ? "多选" : "单选"}${before ? "　" + before : ""}</small></h2>
      <p id="${name}-p" class="prompt">${esc(t.prompt)}</p>${t.table ? grid(t.table) : ""}
      <div class="options" role="group" aria-labelledby="${name}-t ${name}-p">${choices}</div>
      <div class="verdict" role="status">${sent ? result || (t.many ? "全部选对" : "选对了") : ""}</div>
      <div class="quiz-actions">${sent ? "<button type=\"button\" data-retry>重新选择</button>" : "<button type=\"button\" data-submit>提交判断</button>"}</div>`;
  }
  const quizCard = key => `<section class="quiz" id="${key.split(".")[1]}" data-key="${key}" aria-labelledby="${key.replace(".", "-")}-t" tabindex="-1">${quiz(key)}</section>`;

  // 示例按开口、展开、检验标出作用，色条长度与字数成比例。
  function sample(m) {
    return `<div class="beat" aria-hidden="true">${m.parts.map(([role, , text]) => `<span data-role="${role}" style="flex:${text.length}">${role}</span>`).join("")}</div>
      <ol class="script">${m.parts.map(([role, note, text]) => `<li data-role="${role}"><div><b>${role}</b><small>${note}</small></div><p>${esc(text)}</p></li>`).join("")}</ol>`;
  }

  // 计时器。离开页面即停，用时只记在本机。
  let clock = null;
  const mmss = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  const stopClock = () => { clearInterval(clock?.id); clock = null; };
  function advice(s, both) {
    if (both) return s < 210 ? "先答第一题，停一下，再答第二题。" : s <= 300 ? "可以收尾了。" : "已超过 5 分钟。";
    return s < 90 ? "把第一句话、怎么做、怎样检验都说出来。" : s <= 110 ? "可以收尾了。" : "已超过 110 秒。";
  }
  const timer = (both, label) => `<div class="timer" data-both="${both ? 1 : ""}"><output aria-live="off">0:00</output>
    <button type="button" data-clock>${label}</button><span class="hint" role="status">${both ? "两题合计约 5 分钟" : "自练约 90 至 110 秒"}</span></div>`;
  const points = ["第一句话回应了题干", "最关键的行动说清了", "结尾有能验证效果的做法"];
  function selfCheck(code) {
    const r = state.talk[code] || {ok:[false, false, false]};
    return `<fieldset class="self" data-talk="${code}"><legend>回想刚才的回答，做到的打勾${r.time ? `<small>上次 ${mmss(r.time)}</small>` : ""}</legend>
      ${points.map((p, i) => `<label><input type="checkbox" value="${i}" ${r.ok[i] ? "checked" : ""}><span>${p}</span></label>`).join("")}</fieldset>`;
  }
  const missingPoint = code => (state.talk[code]?.ok || []).indexOf(false);

  function lesson(code, sub) {
    const l = lessons.get(code), c = chapters.get(l.chapter), prev = C.lessons[l.i - 1], next = C.lessons[l.i + 1], m = l.model;
    if (state.last !== code) { state.last = code; save(); }
    const keys = l.tasks.map(t => code + "." + t.id);
    const answered = keys.every(k => record(k).sent);
    const focus = ["first", "second", "check", "turn", "model", "speak"].includes(sub) ? sub : "";
    return {tone:c.tone, title:l.title, focus, html:`${crumb(`<a href="#chapter/${c.code}">${c.title}</a>`)}
      <div class="study"><article class="read"><p class="no">${l.n ? "第 " + l.sec + " 题" : l.sec}${l.tag ? `<span>要你${l.tag}</span>` : ""}</p><h1>${l.title}</h1>
      ${l.ask ? `<blockquote class="ask-card">${esc(l.ask)}</blockquote>` : ""}
      <p class="lead">${m ? '<a href="#lesson/' + code + '/model" data-jump="model">直接看示例 ↓</a>　' : ""}</p>
      ${l.html || ""}${keys.map(quizCard).join("")}
      ${m ? `<details class="model" id="model" tabindex="-1" ${answered ? "open" : ""}><summary>讲义示例</summary>
        <h3>思路</h3><p>${esc(m.idea)}</p><h3>关键词</h3><p>${m.words.map(esc).join("、")}</p><h3>口述示例</h3>${sample(m)}</details>` : ""}
      ${l.after ? `<div class="after" ${answered ? "" : "hidden"}>${l.after}</div>` : ""}
      ${l.turn ? quizCard(code + ".turn") : ""}
      ${m ? `<section class="speak" id="speak" tabindex="-1"><h2>合上示例，用自己的话再答一次</h2>${timer(false, "开始计时")}<div class="self-slot">${state.talk[code] ? selfCheck(code) : ""}</div></section>` : ""}
      <details class="journal"><summary>个人笔记 · 可选${state.notes[code] ? "（已记录）" : ""}</summary>
        <label for="note">本课笔记</label><span id="note-status" role="status"></span>
        <textarea id="note" data-note="${code}" placeholder="只保存在当前浏览器，不计分">${esc(state.notes[code] || "")}</textarea></details>
      ${l.sources.length ? `<section class="src"><h3>资料</h3><ul>${l.sources.map(([t, by, url]) => `<li><a class="ext" href="${url}" target="_blank" rel="noopener">${t}</a><small>${by}</small></li>`).join("")}</ul></section>` : ""}
      <p class="finish"><button class="mark" type="button" aria-pressed="${!!state.done[code]}" data-done="${code}">${state.done[code] ? "已学完" : "标记学完"}</button></p>
      <div class="pager">${prev ? `<a href="#lesson/${prev.code}">← ${prev.title}</a>` : '<a href="#home">← 目录</a>'}${
        next ? `<a href="#lesson/${next.code}">${next.title} →</a>` : '<a href="#pair">抽两题 →</a>'}</div></article>
      <aside class="rail"><h2>${c.title}</h2><ol>${c.lessons.map(x => lessons.get(x)).map(x => `<li><a href="#lesson/${x.code}"${x === l ? ' aria-current="page"' : ""}>${x.n ? x.sec + " " : ""}${x.title}</a></li>`).join("")}</ol></aside></div>`};
  }

  // 从不同章节各抽一题。讲完以后才给出三项自查和示例入口。
  const pick = list => list[Math.floor(Math.random() * list.length)];
  function draw() {
    const fresh = cards.filter(l => !state.pair.includes(l.code));
    const a = pick(fresh), b = pick(fresh.filter(l => l.chapter !== a.chapter));
    state.pair = [a.code, b.code];
    save();
  }
  function advise() {
    const box = document.getElementById("redo");
    if (!box) return;
    const at = state.pair.map(missingPoint).findIndex(i => i >= 0);
    box.innerHTML = at < 0 ? "两题的三项都做到了，换两题再练。" :
      `下一遍只改一处：第 ${lessons.get(state.pair[at]).sec} 题，${["让第一句话先回应题干", "把最关键的行动说清", "在结尾说出怎样验证效果"][missingPoint(state.pair[at])]}。`;
  }
  function pair() {
    if (!state.pair.length) draw();
    return {tone:"Moss", title:"抽两题", focus:"", html:`${crumb("抽两题")}<article class="page duo"><h1>抽两题，连着答</h1>
      <p class="deck">两题来自不同章节。合上讲义，开口讲，想听回放可以用手机录音。</p>
      <div class="two">${state.pair.map((k, i) => { const l = lessons.get(k); return `<section data-tone="${chapters.get(l.chapter).tone}"><p class="no">第${"一二"[i]}题<span>${chapters.get(l.chapter).title}</span></p>
        <blockquote class="ask-card">${esc(l.ask)}</blockquote><div class="self-slot" data-code="${k}"></div></section>`; }).join("")}</div>
      ${timer(true, "开始计时")}<p id="redo" role="status"></p>
      <p class="finish"><button class="mark" type="button" data-draw>换两题</button></p></article>`};
  }
  const review = k => `${selfCheck(k)}<p><a href="#lesson/${k}/model">看第 ${lessons.get(k).sec} 题的示例</a></p>`;

  function tick(btn) {
    const box = btn.closest(".timer"), both = !!box.dataset.both, out = box.querySelector("output"), hint = box.querySelector(".hint");
    if (!clock) {
      const start = Date.now();
      let said = "";
      const step = () => {
        const s = Math.floor((Date.now() - start) / 1000), words = advice(s, both);
        out.textContent = mmss(s);
        if (words !== said) hint.textContent = said = words;
      };
      clock = {start, id:setInterval(step, 250)};
      step();
      btn.textContent = "讲完了";
      return;
    }
    const spent = Math.max(1, Math.round((Date.now() - clock.start) / 1000));
    stopClock();
    out.textContent = mmss(spent);
    btn.textContent = "再讲一遍";
    hint.textContent = "用时 " + mmss(spent);
    const codes = both ? state.pair : [document.querySelector("[data-note]").dataset.note];
    for (const k of codes) state.talk[k] = {ok:[false, false, false], time:both ? 0 : spent};
    save();
    if (both) {
      for (const slot of main.querySelectorAll(".self-slot")) slot.innerHTML = review(slot.dataset.code);
      document.getElementById("redo").textContent = "勾完以后，这里会给出下一遍要改的一处。";
    } else main.querySelector(".self-slot").innerHTML = selfCheck(codes[0]);
    main.querySelector(".self input").focus();
  }

  function jump(id) {
    const node = document.getElementById(id);
    if (!node) return;
    if (node.tagName === "DETAILS") node.open = true;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:"start"});
  }
  function grade(card, retry) {
    const key = card.dataset.key, r = record(key), [code] = key.split("."), l = lessons.get(code);
    if (!retry && !r.picks.length) {
      card.querySelector(".verdict").textContent = "请先选择答案。";
      card.querySelector("input").focus();
      return;
    }
    state.quiz[key] = retry ? {...r, picks:[], sent:false} : {...r, sent:true, first:r.first.length ? r.first : r.picks, last:r.picks};
    save();
    card.innerHTML = quiz(key);
    if (l.tasks.every(t => record(code + "." + t.id).sent)) {
      const model = document.getElementById("model"), after = main.querySelector(".after");
      if (model) model.open = true;
      if (after) after.hidden = false;
    }
    jump(card.id);
  }

  function resolve(hash) {
    const [kind, id, sub] = hash.replace(/^#/, "").split("/");
    if (kind === "lesson" && lessons.has(id)) return lesson(id, sub);
    if (kind === "chapter" && chapters.has(id)) return home(id);
    if (kind === "pair") return pair();
    return home();
  }
  let ready = false, typing = null;
  const flush = () => { if (typing) { clearTimeout(typing); typing = null; save(); } };
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    flush();
    stopClock();
    const page = resolve(location.hash);
    main.innerHTML = `<p id="storage-note" role="status" ${memoryOnly ? "" : "hidden"}>浏览器未能保存记录，刷新或离开页面后可能丢失。</p>` + page.html;
    document.body.dataset.tone = page.tone;
    document.title = (page.title ? page.title + " · " : "") + C.title + " · " + C.spectrum;
    const now = /^#pair/.test(location.hash) ? "pair" : /^#(home)?$/.test(location.hash) ? "home" : "";
    for (const a of document.querySelectorAll("nav a")) {
      a.getAttribute("href") === "#" + now ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    }
    if (page.focus && document.getElementById(page.focus)) jump(page.focus);
    else if (ready) { scrollTo(0, 0); main.focus({preventScroll:true}); }
    ready = true;
  }

  main.addEventListener("input", e => {
    const k = e.target.dataset?.note;
    if (!k) return;
    if (e.target.value.trim()) state.notes[k] = e.target.value; else delete state.notes[k];
    clearTimeout(typing);
    typing = setTimeout(() => {
      typing = null;
      save("笔记已保存");
      main.querySelector(".journal summary").textContent = "个人笔记 · 可选" + (state.notes[k] ? "（已记录）" : "");
    }, 700);
  });
  main.addEventListener("change", e => {
    const card = e.target.closest(".quiz"), self = e.target.closest(".self");
    if (card) {
      const key = card.dataset.key;
      state.quiz[key] = {...record(key), picks:[...card.querySelectorAll("input:checked")].map(x => Number(x.value))};
      card.querySelector(".verdict").textContent = "";
      save();
    } else if (self) {
      const r = state.talk[self.dataset.talk] ||= {ok:[false, false, false]};
      r.ok = [...self.querySelectorAll("input")].map(x => x.checked);
      save();
      if (location.hash.startsWith("#pair")) advise();
    }
  });
  document.addEventListener("click", e => {
    const at = s => e.target.closest?.(s);
    const answer = at("[data-submit],[data-retry]"), link = at("[data-jump]"), time = at("[data-clock]"), mark = at("[data-done]");
    if (answer) grade(answer.closest(".quiz"), answer.hasAttribute("data-retry"));
    else if (link) { e.preventDefault(); jump(link.dataset.jump); }
    else if (time) tick(time);
    else if (at("[data-draw]")) { draw(); render(); }
    else if (mark) {
      const code = mark.dataset.done;
      if (state.done[code]) delete state.done[code]; else state.done[code] = 1;
      mark.setAttribute("aria-pressed", !!state.done[code]);
      mark.textContent = state.done[code] ? "已学完" : "标记学完";
      save();
    }
  });
  addEventListener("hashchange", render);
  addEventListener("pagehide", flush);
  render();
})();
