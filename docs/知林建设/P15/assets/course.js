(() => {
  "use strict";
  const C = window.COURSE, main = document.getElementById("main");
  if (!C) { main.textContent = "课程数据没有载入，请确认 data 文件夹完整。"; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const lessons = new Map(C.lessons.map((l, i) => [l.code, Object.assign(l, {i})]));
  const chapters = new Map(C.chapters.map(c => [c.code, c]));


  // 浏览器禁用存储时仍可阅读，只是不保留进度。
  const KEY = "prismind." + C.id + ".v1";
  const MAP_RETURN = KEY + ".return";
  const exercises = C.lessons.filter(l => l.question);
  const state = {done:{}, notes:{}, last:"", quiz:{}, grouping:"family"};
  let memoryOnly = false;
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (old && typeof old === "object" && !Array.isArray(old)) Object.assign(state, old);
  } catch { /* 从空白开始 */ }
  for (const k of ["done", "notes", "quiz"]) {
    if (!state[k] || typeof state[k] !== "object" || Array.isArray(state[k])) state[k] = {};
  }
  if (!lessons.has(state.last)) state.last = "";
  if (state.grouping !== "order") state.grouping = "family";
  // 一次往返只恢复进入地图时的课页，不给其他标签页写入选题。
  let returning = null;
  if (location.hash.startsWith("#lesson/G03")) {
    returning = history.state?.p15Return;
    try {
      returning ||= JSON.parse(sessionStorage.getItem(MAP_RETURN) || "null");
      sessionStorage.removeItem(MAP_RETURN);
    } catch { /* 仍可用当前历史条目恢复 */ }
    if (returning?.record && !state.quiz.G03) state.quiz.G03 = returning.record;
  }
  for (const l of exercises) {
    const r = state.quiz[l.code], opts = l.question.options;
    const valid = v => Array.isArray(v) && v.every(i => Number.isInteger(i) && i >= 0 && i < opts.length);
    if (r && (!valid(r.picks) || !valid(r.first) || !valid(r.last))) delete state.quiz[l.code];
  }
  function save(message) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); memoryOnly = false; }
    catch { memoryOnly = true; }
    const status = document.getElementById("note-status");
    if (status && message) status.textContent = memoryOnly ? "仅当前页可用" : message;
    const warning = document.getElementById("storage-note");
    if (warning) warning.hidden = !memoryOnly;
  }
  const row = l => `<li><a href="#lesson/${l.code}"><b>${l.sec}</b><span>${l.title}${l.ask ? `<em>${l.ask}</em>` : ""}</span>${state.done[l.code] ? '<span class="ok">已学</span>' : "<span></span>"}</a></li>`;
  const crumb = (...items) => `<div class="crumb"><a href="#home">目录</a>${items.map(x => `<span aria-hidden="true">/</span>${x}`).join("")}</div>`;

  function home(at) {
    const next = lessons.get(state.last) || C.lessons[0];
    const done = C.lessons.filter(l => state.done[l.code]).length;
    return {tone:"Pine", title:"", focus:at ? "ch" + at : "", html:`<section class="cover"><div><h1>${C.title}</h1><p class="sub">${C.subtitle}</p><p>${C.intro}</p>
      <p class="facts">${C.facts}${done ? `，已学 ${done} 课` : ""}</p>
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头读起"}　${next.sec} ${next.title}</a></div></div>
      <figure><img src="${C.cover}" width="${C.coverSize[0]}" height="${C.coverSize[1]}" alt="${esc(C.coverAlt)}" style="min-width:0"></figure></section>
      ${reviewList()}
      ${C.chapters.map(c => `<section class="chapter" data-tone="${c.tone}" id="ch${c.code}" tabindex="-1"><div><h2>${c.title}</h2><p class="deck">${c.deck}</p></div>
        <ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol></section>`).join("")}
      <section class="chapter" data-tone="Plum"><div><h2>查阅与配套资料</h2><p class="deck">${C.note}</p></div>
        <ul class="files"><li><a href="#families">语系索引</a><span>237 个多成员语系的条目数与例名</span><span></span></li>${C.files.map(([name, desc, path, size]) => `<li><a href="${encodeURI(path)}" target="_blank" rel="noopener">${name}</a><span>${desc}</span><span>${size}</span></li>`).join("")}</ul></section>`};
  }

  // A01 的两种分组使用同一批例句。每行还标出另一种标准下的类别。
  const roles = {S:"主语", V:"动词", O:"宾语"};
  function groups(examples) {
    const by = state.grouping, other = by === "family" ? "order" : "family";
    const keys = [...new Set(examples.map(e => e[by]))];
    const rows = key => examples.filter(e => e[by] === key);
    keys.sort((a, b) => rows(b).length - rows(a).length);
    return keys.map(key => `<section class="word-group" data-group="${esc(key)}">
      <h3>${esc(key)}<small>${rows(key).length} 种</small></h3>
      ${rows(key).map(e => `<div class="example" data-language="${e.lang}">
        <div class="sentence"><b>${esc(e.language)}</b><span lang="${e.lang}">${esc(e.sentence)}</span><small>${esc(e[other])}</small></div>
        <ol class="tokens">${e.tokens.map((word,i) => `<li data-role="${e.order[i]}"><span>${roles[e.order[i]]} ${e.order[i]}</span>
          <b lang="${e.lang}">${esc(word)}</b><small>${esc(e.gloss[i]).replace(/（[^）]+）$/, "<em>$&</em>")}</small></li>`).join("")}</ol>
      </div>`).join("")}</section>`).join("");
  }
  function comparison(examples) {
    return `<section class="comparison" aria-label="用同样的三个例句对照语系和语序">
      <div class="group-switch" role="group" aria-label="分组依据">
        <button data-grouping="family" aria-pressed="${state.grouping === "family"}" aria-controls="groups">按亲缘</button>
        <button data-grouping="order" aria-pressed="${state.grouping === "order"}" aria-controls="groups">按语序</button>
        <a href="art/ReadBook.svg" target="_blank" rel="noopener">插图</a>
      </div>
      <div id="groups" aria-live="polite">${groups(examples)}</div></section>`;
  }

  const letter = i => "ABCD"[i];
  const letters = ids => ids.map(letter).join("、");
  const multi = q => q.options.filter(([,good]) => good).length > 1;
  const questionLink = l => `#lesson/${l.code}/quiz`;
  const recordFor = code => state.quiz[code] || {picks:[], sent:false, first:[], last:[]};
  const correct = (l, picks) => l.question.options.every(([,good], i) => picks.includes(i) === good);

  function reviewList() {
    const attempted = exercises.filter(l => recordFor(l.code).last.length);
    const wrong = attempted.filter(l => !correct(l, recordFor(l.code).last));
    const pending = exercises.filter(l => !recordFor(l.code).last.length);
    const row = l => `<li><a href="${questionLink(l)}"><b>${l.code}</b> ${l.title}</a></li>`;
    const rest = `${pending.length ? `<h3>尚未提交</h3><ul>${pending.map(row).join("")}</ul>` : ""}
      ${attempted.length > wrong.length ? `<h3>已答对</h3><ul>${attempted.filter(l => !wrong.includes(l)).map(row).join("")}</ul>` : ""}`;
    return `<details class="review" ${wrong.length ? "open" : ""}><summary>随课选择　${attempted.length} / ${exercises.length} 已提交${wrong.length ? "　待订正 " + wrong.length : ""}</summary>
      ${wrong.length ? `<h3>回看错因</h3><ul>${wrong.map(row).join("")}</ul>` : ""}
      ${wrong.length && wrong.length < exercises.length ? `<details><summary>其他练习</summary>${rest}</details>` : rest}
      </details>`;
  }

  const mapLink = (name, family = false) =>
    `<a href="map/index.html?lesson=G03${family ? "&amp;layer=family" : ""}" data-class-map="${family ? 'family' : 'order'}">${name}</a>`;
  function quiz(l) {
    const q = l.question, code = l.code, many = multi(q);
    const {picks, sent, first} = recordFor(code);
    const wrong = [], missing = [];
    const choices = q.options.map(([text, good, reason], i) => {
      const selected = picks.includes(i);
      const status = !sent ? "" : selected ? good ? "right" : "wrong" : good ? "missed" : "";
      if (status === "wrong") wrong.push(i);
      if (status === "missed") missing.push(i);
      const name = {right:"选对", wrong:"误选", missed:many ? "漏选" : "正确项"}[status];
      return `<label class="answer ${status}"><input type="${many ? "checkbox" : "radio"}" name="pick-${code}" value="${i}" ${selected ? "checked" : ""} ${sent ? "disabled" : ""}>
        <span><b>${letter(i)}.</b> ${name ? `<strong>${name}</strong> ` : ""}${esc(text)}
          ${sent ? `<small>${esc(reason)}</small>` : ""}</span></label>`;
    }).join("");
    const feedback = [wrong.length ? "误选 " + letters(wrong) : "", missing.length ? (many ? "漏选 " : "正确项 ") + letters(missing) : ""].filter(Boolean).join("，");
    const map = code === "G03";
    const compare = map && sent && wrong.includes(1);
    const previous = first.length && (!sent || letters(first) !== letters(picks)) ? "　初选 " + letters(first) : "";
    return `<h2 id="qtitle">${q.head} · ${many ? "多选" : "单选"}<small>${previous}</small></h2>
      <div id="prompt">${q.prompt || q.text}</div>
      ${map ? `<div class="map-evidence">${mapLink("对照英语和普通话")}<small>基本语序 · 口语（母语） · 1,300 项</small></div>` : ""}
      <div class="verdict" role="status">${sent ? feedback || "全部选对" : ""}</div>
      <div class="options" role="group" aria-labelledby="qtitle prompt">${choices}</div>
      <div class="quiz-actions">
        ${sent ? '<button data-retry>重新选择</button>' : '<button data-submit>提交判断</button>'}
        ${compare ? mapLink("保留两地，改看语系", true) : ""}
      </div>
      ${sent ? `<details class="solution" open><summary>看答案 · 讲义解析</summary>${q.answer}</details>` : ""}`;
  }
  function jumpToQuiz() {
    const node = document.getElementById("quiz");
    if (!node) return;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:"start"});
  }

  function select(e) {
    if (!e.target.matches(".answer input")) return;
    const card = e.target.closest("#quiz"), code = card.dataset.code;
    const picks = [...card.querySelectorAll("input:checked")].map(input => Number(input.value));
    state.quiz[code] = {...recordFor(code), picks};
    card.querySelector(".verdict").textContent = "";
    save();
  }
  function grade(card, retry) {
    const code = card.dataset.code, l = lessons.get(code), r = recordFor(code);
    if (!retry && !r.picks.length) {
      card.querySelector(".verdict").textContent = "请先选择答案。";
      card.querySelector("input").focus();
      return;
    }
    state.quiz[code] = retry ? {...r, picks:[], sent:false} :
      {...r, sent:true, first:r.first.length ? r.first : r.picks, last:r.picks};
    save();
    card.innerHTML = quiz(l);
    jumpToQuiz();
  }

  function leaveForMap() {
    const record = recordFor("G03");
    const info = {record};
    // 历史条目可在 file: 下保留选择。禁用存储时仍能通过浏览器后退返回原题。
    try { history.replaceState({...history.state, p15Return:info}, ""); } catch {}
    try {
      sessionStorage.setItem(MAP_RETURN, JSON.stringify(info));
      sessionStorage.setItem("prismind.P15.map.from", "G03");
    } catch {}
    save();
  }
  function onReturn(e) {
    const info = e.persisted ? history.state?.p15Return : returning;
    if (!info || !location.hash.startsWith("#lesson/G03")) return;
    returning = null;
    const {p15Return, ...rest} = history.state || {};
    try { history.replaceState(rest, ""); } catch {}
    try { sessionStorage.removeItem(MAP_RETURN); } catch {}
    requestAnimationFrame(jumpToQuiz);
  }

  // 小屏可逐行读表。复用原表格和行锚点，切换后链接、焦点与资料顺序保持不变。
  function setupTables() {
    for (const table of main.querySelectorAll("table.grid")) {
      const labels = [...table.tHead.rows[0].cells].map(c => c.textContent.trim());
      for (const row of table.tBodies[0].rows) {
        for (const cell of row.cells) cell.dataset.label = labels[cell.cellIndex];
      }
      const wrap = table.parentElement;
      wrap.classList.add("table-view");
      const toggle = document.createElement("button");
      toggle.className = "table-switch";
      toggle.textContent = "切换为整表";
      toggle.onclick = () => {
        const full = wrap.classList.toggle("full");
        toggle.textContent = full ? "切换为逐行阅读" : "切换为整表";
      };
      wrap.before(toggle);
    }
  }
  function lesson(code, sub) {
    const l = lessons.get(code), c = chapters.get(l.chapter), prev = C.lessons[l.i-1], next = C.lessons[l.i+1], q = l.question;
    if (state.last !== code) { state.last = code; save(); }
    const focus = /^n\d\d$/.test(sub || "") || (q && sub === "quiz") ? sub : "";
    return {tone:c.tone, title:l.title, focus, html:`${crumb(`<a href="#chapter/${c.code}">${c.title}</a>`)}
      <div class="study"><article class="read"><p class="no">${l.sec}${l.tag ? `<span>${l.tag}</span>` : ""}</p><h1>${l.title}${l.ask ? `<small>${l.ask}</small>` : ""}</h1>
      <p class="lead">${l.lead}${q ? `　<a href="${questionLink(l)}" data-to-quiz>随课选择 ↓</a>` : ""}</p>
      ${l.examples ? comparison(l.examples) : ""}${l.html}
      ${q ? `<section id="quiz" data-code="${code}" aria-labelledby="qtitle" tabindex="-1">${quiz(l)}</section>` : ""}
      <details class="journal"><summary>个人笔记 · 可选${state.notes[code] ? "（已记录）" : ""}</summary>
        <label for="note">本课笔记</label><span id="note-status" role="status"></span>
        <textarea id="note" data-note="${code}" placeholder="只保存在当前浏览器，不计分">${esc(state.notes[code] || "")}</textarea></details>
      <section class="src"><h3>资料</h3><ul>${l.sources.map(x => `<li>${x}</li>`).join("")}</ul></section>
      <p style="margin-top:34px"><button class="mark" type="button" aria-pressed="${!!state.done[code]}" data-done="${code}">${state.done[code] ? "已学完" : "标记学完"}</button></p>
      <div class="pager">${prev ? `<a href="#lesson/${prev.code}">← ${prev.sec} ${prev.title}</a>` : '<a href="#home">← 目录</a>'}${
        next ? `<a href="#lesson/${next.code}">${next.sec} ${next.title} →</a>` : '<a href="#families">语系索引 →</a>'}</div></article>
      <aside class="rail"><h2>${c.title}</h2><ol>${c.lessons.map(x => lessons.get(x)).map(x => `<li><a href="#lesson/${x.code}"${x === l ? ' aria-current="page"' : ""}>${x.sec} ${x.title}</a></li>`).join("")}</ol></aside></div>`};
  }

  // 语系索引：讲义第 38 至 41 页合成一张表，可以筛选和排序。
  const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function families() {
    return {tone:"Plum", title:"语系索引", html:`<article class="page"><h1>多成员语系索引</h1>
      <p class="deck">237 个语系，共 7,502 条口语记录。数量是目录中的口语条目数，例名用目录原名或常用中译。另有 183 条孤立语不在表内，可在<a href="map/index.html" target="_blank" rel="noopener">交互地图</a>中筛选。</p>
      <div class="finder"><input type="search" id="find" placeholder="输入语系原名或例名" aria-label="筛选语系"><select id="sort" aria-label="排序"><option value="name">按原名</option><option value="size">按条目数</option></select><output id="hits" class="facts" style="margin:0" aria-live="polite"></output></div>
      <div class="scroll"><table class="famtable"><thead><tr><th scope="col">语系原名</th><th scope="col" class="num">条数</th><th scope="col">例名或代码</th></tr></thead><tbody id="fam"></tbody></table></div></article>`, ready() {
      const find = document.getElementById("find"), sort = document.getElementById("sort");
      const draw = () => {
        const q = fold(find.value.trim());
        const list = C.families.filter(f => !q || fold(f[0] + " " + f[2]).includes(q));
        if (sort.value === "size") list.sort((a, b) => b[1] - a[1]);
        document.getElementById("fam").innerHTML = list.map(f => `<tr><th scope="row">${esc(f[0])}</th><td class="num">${f[1].toLocaleString("en-US")}</td><td>${esc(f[2])}</td></tr>`).join("");
        document.getElementById("hits").textContent = list.length ? list.length + " 个语系" : "没有匹配的语系，换个写法试试";
      };
      find.addEventListener("input", draw);
      sort.addEventListener("change", draw);
      draw();
    }};
  }

  function resolve(hash) {
    const [kind, id, sub] = hash.replace(/^#/, "").split("/");
    if (kind === "lesson" && lessons.has(id)) return lesson(id, sub);
    if (kind === "chapter" && chapters.has(id)) return home(id);
    if (kind === "families") return families();
    return home();
  }
  let ready = false;
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    if (typing) { clearTimeout(typing); typing = null; save(); }
    const page = resolve(location.hash);
    main.innerHTML = `<p id="storage-note" role="status" ${memoryOnly ? "" : "hidden"}>浏览器未能保存记录，刷新或离开页面后可能丢失。</p>` + page.html;
    setupTables();
    const inMapLesson = location.hash.startsWith("#lesson/G03");
    for (const a of document.querySelectorAll('nav a[href^="map/"],.world a[href^="map/"]')) {
      if (inMapLesson) {
        a.href = "map/index.html?lesson=G03";
        a.dataset.classMap = "order";
        a.removeAttribute("target");
        a.removeAttribute("rel");
        if (a.closest(".world")) a.textContent = "交互地图（口语母语 · 1,300 项）";
      } else {
        a.href = "map/index.html";
        a.target = "_blank";
        a.rel = "noopener";
        delete a.dataset.classMap;
      }
    }
    page.ready?.();
    document.body.dataset.tone = page.tone;
    document.title = (page.title ? page.title + " · " : "") + C.title + " · " + C.spectrum;
    const now = /^#(families|lesson\/F02)/.exec(location.hash)?.[1] || (/^#(home)?$/.test(location.hash) ? "home" : "");
    for (const a of document.querySelectorAll("nav a")) {
      a.getAttribute("href") === "#" + now ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    }
    const spot = page.focus && document.getElementById(page.focus);
    if (spot) { spot.focus({preventScroll:true}); spot.scrollIntoView({block:page.focus[0] === "n" ? "center" : "start"}); }
    else if (ready) { scrollTo(0, 0); main.focus({preventScroll:true}); }
    ready = true;
  }
  let typing;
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
  addEventListener("pagehide", () => { if (typing) { clearTimeout(typing); save(); } });
  main.addEventListener("change", select);
  document.addEventListener("click", e => {
    const link = e.target.closest?.("[data-class-map]");
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { leaveForMap(); return; }
    const group = e.target.closest?.("[data-grouping]");
    if (group) {
      state.grouping = group.dataset.grouping;
      for (const btn of main.querySelectorAll("[data-grouping]")) btn.setAttribute("aria-pressed", btn === group);
      document.getElementById("groups").innerHTML = groups(lessons.get("A01").examples);
      save();
      return;
    }
    const btn = e.target.closest?.("[data-submit],[data-retry]");
    if (btn) { grade(btn.closest("#quiz"), btn.hasAttribute("data-retry")); return; }
    const jump = e.target.closest?.("[data-to-quiz]");
    if (jump && jump.hash === location.hash) { e.preventDefault(); jumpToQuiz(); return; }
    const b = e.target.closest?.("[data-done]");
    if (!b) return;
    const code = b.dataset.done;
    if (state.done[code]) delete state.done[code]; else state.done[code] = 1;
    b.setAttribute("aria-pressed", !!state.done[code]);
    b.textContent = state.done[code] ? "已学完" : "标记学完";
    save();
  });
  addEventListener("hashchange", render);
  addEventListener("pageshow", onReturn);
  render();
})();
