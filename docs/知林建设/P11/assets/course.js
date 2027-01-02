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
/* 康德讲义。对读中的两种情境可以自由切换，不写入答题或学完记录。 */
(() => {
  "use strict";
  // 每一组以实际课号或续页号为键，沿用讲义的选读、节题和对读链接。
  const cases = {
    A01: ["一百塔勒够付款吗？",
      ["账上设想", "一份预算写着“一百塔勒”。数额和币种都很清楚，单凭这份预算却付不了书钱。"],
      ["钱袋中实有", "钱袋里有一百塔勒，可以拿去付款。数额的概念没有变化，改变的是我的财产。"]],
    A02: ["铜线都导电吗？",
      ["看样本", "这批铜线逐根测试过，在相同条件下都导电。报告可以记录每次测量。"],
      ["推广到全部", "若改称“凡铜线在这些条件下都导电”，就把结论伸向了未测的样本。这一步还需要理由。"]],
    A03: ["台球碰撞以后呢？",
      ["第一次看", "只盯着第一只球，推不出第二只球碰撞后怎样运动。还得观察。"],
      ["第一百次看", "我已会预期另一只球滚开。多出来的是期待，眼前仍只见接触和运动。"]],
    A04: ["朋友为何收走香烟？",
      ["朋友作主", "朋友只凭自己的意愿收走了烟。即使结果对我有利，这个决定仍出自他。"],
      ["事先相约", "我事先决定戒烟，请他在我动摇时保管香烟。他此刻拒绝归还，可能是在帮我守住自己的约定。"]],
    B01: ["怎样看雪的颜色？",
      ["摘下镜片", "摘掉有色镜片，雪景的色调变了。这是可以撤换的观察条件。"],
      ["撤掉空间", "若要撤掉空间再看雪，连雪在何处都无从呈现。空间和个人佩戴的镜片在这一点上不同。"]],
    B02: ["三角形还能告诉我什么？",
      ["数边", "把“三角形”这个概念说清，三条边便已包含在内。"],
      ["求内角和", "按本节采用的欧氏几何例子，还要作辅助线等构造。康德会把这看成借助直观扩充知识。"]],
    "B02/b": ["交换照片的顺序",
      ["屋顶与地基", "先给你看屋顶，后给你看地基。调换两张照片，房屋依然可以保持原状。"],
      ["上游与下游", "取同一条船一次顺流行驶的两张照片。即使倒放，船在这段行程里经过两处的先后仍有区别。"]],
    B03: ["能去掉哪些条件？",
      ["换掉介质", "把筷子从水中取出，弯折的外观改变。比较两种观察条件，有助于检验错觉。"],
      ["撤去一切条件", "若连人的直观形式与范畴也撤去，就没有另一幅可供核对的图景。不能由此断定什么都没有。"]],
    "B03/b": ["要追问到哪里？",
      ["继续追问", "发现一个原因后再追问它的条件。寻求完整联系的目标能引导研究继续下去。"],
      ["断定起点", "从“我还想追问”直接推出“整个世界必有第一刻”，就把并未作为整体给予的世界当成了经验对象。"]],
    B04: ["店主为何不欺生？",
      ["顾惜口碑", "顾客可能回头，所以按实结账。行为合乎义务，动机仍取决于生意。"],
      ["无人会知", "即使骗过路人肯定能多赚、也无人发现，店主仍因应当诚实而按实结账。这里的理由来自义务。"]],
    "B04/b": ["工匠得到了加薪",
      ["先商议", "屋主提出加薪，说明新的工期和风险，工匠再决定接不接受。工匠仍掌握决定权。"],
      ["事后告知", "屋主加薪，也擅自延长工期，事后才告知。收入提高不能补上缺少的同意。"]],
    B05: ["欣赏同一座宫殿",
      ["比较造价", "说它造价太高，评价的是财物如何使用。即使这项批评有道理，仍没说它美不美。"],
      ["只看形式", "先把造价和占有的愿望放在一旁，留心形状带来的愉快。这才切近本节讨论的审美判断。"]],
    "B05/b": ["缺了一部分会怎样？",
      ["钟表缺齿", "齿轮配合得再好，也造不出替换件。修理的力量来自钟表之外。"],
      ["树木落叶", "枝干能再长出叶子，叶子又滋养枝干。部分之间有相互产生和维持的关系。"]],
    C01: ["一堵墙算障碍吗？",
      ["驻足观看", "我只想看墙上的壁画。这堵墙此刻承载了我想看的东西。"],
      ["试图穿过", "我要径直穿过去，墙才成了阻力。目标一变，限制就显了出来，墙也没有任我改变。"]],
    C02: ["统一从哪里开始？",
      ["从根源说", "谢林从同一种创造力说明自然何以能产生精神，把主客的统一放在根源处。"],
      ["从过程说", "黑格尔还要求展示对立怎样出现，片面的认识怎样暴露局限，统一怎样一步步达到。"]],
    C03: ["旁观者能看见什么？",
      ["看别人举手", "我能描述手臂移动的轨迹，也可以追究肌肉怎样收缩。对象在时空中呈现。"],
      ["我自己举手", "除了看到手臂，我还从内在体验到自己的意愿。另一条线索由此出现，能否推广到万物还要论证。"]],
    C04: ["同一次地震怎么研究？",
      ["寻找规律", "把这次地震与别处的地震放在一起，比较哪些条件反复出现。研究指向共同的联系。"],
      ["重建历史", "追踪这次地震如何改变一座城市。史家还须说明，为什么在无数往事中选出这一件。"]],
    C05: ["谁来判断规则公平？",
      ["隐去身份", "设想自己可能处在任何位置，再选制度。罗尔斯要排除的是利用个人优势定制规则的诱因。"],
      ["让当事人发言", "让受影响的人讨论能否接受规则的后果。哈贝马斯追问，思想实验中被设想的人是否真有机会提出异议。"]]
  };

  function shapeTables(main) {
    for (const table of main.querySelectorAll(".read .pair")) {
      const names = [...table.querySelectorAll("tbody th")];
      if (names.some(th => th.textContent.length > 5)) table.classList.add("kant-long");
      // 修屋案例每一行都有两个短句。只在逗号后换行，保留原文和表头语义。
      for (const th of names) {
        if (!th.textContent.includes("，")) continue;
        const clauses = th.textContent.split(/(?<=，)/u);
        th.replaceChildren(...clauses.map(text => {
          const span = document.createElement("span");
          span.textContent = text;
          return span;
        }));
      }
    }
  }

  const place = node => {
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "start" });
  };
  const action = (text, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = fn;
    return b;
  };
  function visit(main, source, target) {
    main.querySelector(".kant-jump")?.remove();
    const back = action("↩ 返回刚才的对读", () => {
      back.remove();
      place(source);
    });
    back.className = "kant-back kant-jump";
    target.before(back);
    place(back);
  }

  function addCase(main, twin, key, reading, card, saved) {
    const [title, ...alternatives] = cases[key];
    const details = document.createElement("details");
    details.className = "kant-case";
    const summary = document.createElement("summary");
    summary.textContent = "换个条件 · " + title;
    const pair = document.createElement("div");
    pair.className = "kant-sides";
    pair.setAttribute("role", "group");
    pair.setAttribute("aria-label", title);
    const story = document.createElement("p");
    story.setAttribute("aria-live", "polite");
    function compare(which) {
      details.dataset.side = String(which);
      [...pair.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === which)));
      story.textContent = alternatives[which][1];
    }
    alternatives.forEach(([name], i) => pair.append(action(name, () => compare(i))));
    const jumps = document.createElement("div");
    jumps.className = "kant-jumps";
    jumps.append(action("回看选读", () => visit(main, summary, reading)),
      action("定位本题", () => visit(main, summary, card)));
    details.append(summary, pair, story, jumps);
    compare(saved?.side === "1" ? 1 : 0);
    details.open = !!saved?.open;
    twin.append(details);
    return details;
  }

  // 将对读的来处附在这一条浏览历史上。多次交叉跳转时，各步都能退回上次看的例子。
  let arrival;
  function remember(data) {
    try { history.replaceState({ ...history.state, kant: data }, ""); }
    catch { /* 文件沙箱禁止更改历史记录时，原有链接与浏览器返回仍可用。 */ }
  }
  window.handoutExtension = ({ C, main, lessons }) => {
    const [tab, code, part] = location.hash.slice(1).split("/");
    const here = location.hash;
    const incoming = arrival;
    arrival = null;
    if (tab !== "lesson" || !lessons.has(code) || C.id !== "P11") return;
    const article = main.querySelector(".read");
    if (!article || article.querySelector(".kant-case")) return;
    shapeTables(main);
    const lead = article.querySelector('.reason-card[data-key="A01"]');
    if (lead) article.querySelector(".pair").closest(".scroll").after(lead);

    const saved = history.state?.kant?.hash === here ? history.state.kant : {};
    if (incoming?.hash === here) {
      saved.from = incoming.from;
      saved.hash = here;
      remember(saved);
    }
    const views = [...article.querySelectorAll(".twin")];
    const readings = [...article.querySelectorAll(".from")];
    const notes = [...article.querySelectorAll("details.personal-note")];
    const targetPart = part === "b" && readings.length > 1 ? 1 : 0;
    if (saved.from) {
      const back = action("↩ 返回 " + saved.from, () => history.back());
      back.className = "kant-back kant-previous";
      readings[targetPart].before(back);
    }
    const panels = views.map((twin, i) => {
      const key = code + (i ? "/b" : "");
      const card = article.querySelector(`.reason-card[data-key="${key}"]`);
      const lesson = lessons.get(code);
      const link = twin.querySelector('a[href^="#lesson/"]');
      const panel = addCase(main, twin, key, readings[i], card, saved.panels?.[i]);
      if (notes[i] && saved.panels?.[i]?.note) notes[i].open = true;
      link.addEventListener("click", e => {
        if (e.defaultPrevented || e.button || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
        arrival = { hash: link.hash, from: lesson.sec + " " + lesson.parts[i].title };
        remember({
          hash: here, from: saved.from, at: i, y: link.getBoundingClientRect().top,
          panels: panels.map((el, j) => ({ open: el.open, side: el.dataset.side, note: notes[j]?.open }))
        });
      });
      return panel;
    });
    const oldLink = views[saved.at]?.querySelector('a[href^="#lesson/"]');
    if (oldLink && Number.isFinite(saved.y)) {
      requestAnimationFrame(() => {
        if (!oldLink.isConnected) return;
        oldLink.focus({ preventScroll: true });
        scrollBy(0, oldLink.getBoundingClientRect().top - saved.y);
      });
    }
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
