// 模拟面试。备课、规定问题、试讲、答辩一段一段走，到点只提示，练完自查并只改一处。
// 记录另存一个键，不动本课程原有的学习记录。没有录音，也不上传。
window.mockInterview = ({C, esc, lessons, cards, crumb, sample, points, mmss, render}) => {
  const M = C.mock, KEY = "prismind." + C.id + ".mock.v1", MAX = 80;
  const NAME = {prep:"备课", ask:"规定问题", teach:"试讲", defend:"答辩"}, ORDER = Object.keys(NAME);
  const USUAL = {full:{prep:20, ask:5, teach:10, defend:5}, short:{prep:5, ask:5, teach:5, defend:5}};
  const MODES = [["full", "整场", "四段连着走"], ["short", "短练", "备课、试讲各缩到 5 分钟"],
    ["prep", "只练备课", "拿到题单，在纸上写出教案"], ["ask", "只练规定问题", "两道题，来自不同章节"],
    ["teach", "只练试讲", "看题单直接开讲"], ["defend", "只练答辩", "一次答一道追问"]];
  const CHECK = {
    prep:[["写了一句学生最后要会做什么", "先写一句学生最后要会做什么"], ["备好一句关键提问和一种可能的错误", "写下一句关键提问，再写一种可能的错误"],
      ["排好操作顺序，标出哪些量相同", "排出操作顺序，标明哪些量保持相同"], ["画过一遍板书", "把板书先画一遍"], ["圈出了必须保留的检测题", "圈出一道必须保留的检测题"]],
    ask:points.map((p, i) => [p, ["让第一句话先回应题干", "把最关键的行动说清", "在结尾说出怎样验证效果"][i]]),
    teach:[["提问以后停了一下，等学生回答", "提完问题停一两秒，再接学生的回答"], ["下结论时指着板上的证据说", "说结论时用手指着对应的读数或图"],
      ["只看板书，也能看出推理过程", "按推理顺序写板书，让人只看板书也能跟上"], ["最后留了一道检测题", "给检测题留出最后一两分钟"]],
    defend:[["先直接回答了所问的事", "第一句先直接回答所问的事"], ["指向了板上的证据", "回答时指向板上的图或读数"], ["说出了怎样验证或修正", "补一句怎样验证，或者怎样修正"]]};
  const plain = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const minute = (v, d) => Number.isInteger(v) && v >= 1 && v <= 90 ? v : d;

  const trials = new Map(M.trials.map(x => [x.id, x])), sets = new Map(M.sets.map(x => [x.id, x]));
  const sound = r => r && typeof r === "object" && Number.isInteger(r.id) && Array.isArray(r.stages) && r.stages.length && r.stages.every(k => NAME[k])
    && Number.isInteger(r.at) && r.at >= 0 && r.at <= r.stages.length && Number.isInteger(r.item) && r.item >= 0
    && r.stages.every(k => minute(r.mins?.[k], 0)) && plain(r.spent) === r.spent && plain(r.ok) === r.ok && plain(r.peek) === r.peek
    && Array.isArray(r.qs) && r.qs.every(k => lessons.get(k)?.n)
    && (r.topic === null ? r.stages.join() === "ask" && r.qs.length === 2 : r.topic.kind === "trial" ? trials.has(r.topic.id) && (!r.stages.includes("ask") || r.qs.length === 2)
      : r.topic.kind === "set" ? sets.has(r.topic.id) : r.topic.kind === "own" && typeof r.topic.card === "string" && Array.isArray(r.topic.asks) && r.topic.asks.every(x => typeof x === "string") && (!r.stages.includes("ask") || r.qs.length === 2));
  const good = r => { try { return !!sound(r); } catch { return false; } };
  let db = {};
  try { db = plain(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* 从空白开始 */ }
  db = {run:good(db.run) && db.run.at < db.run.stages.length ? db.run : null, log:(Array.isArray(db.log) ? db.log : []).filter(good),
    mins:Object.fromEntries(Object.entries(USUAL).map(([m, x]) => [m, Object.fromEntries(ORDER.map(k => [k, minute(plain(plain(db.mins)[m])[k], x[k])]))])),
    own:{card:String(plain(db.own).card || ""), asks:String(plain(db.own).asks || "")}, last:plain(db.last)};
  let broken = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); broken = false; } catch { broken = true; }
    const note = document.getElementById("storage-note");
    if (note && broken) note.hidden = false;
  }

  // 选方式与题目
  const pickOne = list => list[Math.floor(Math.random() * list.length)];
  const choice = () => {
    const mode = MODES.some(m => m[0] === db.last.mode) ? db.last.mode : "full";
    let pick = String(db.last.pick || "random");
    if (!(trials.has(pick) || sets.has(pick) || pick === "own") || mode === "ask" && !sets.has(pick)) pick = "random";
    return {mode, pick, stages:mode === "full" || mode === "short" ? ORDER : [mode], mins:db.mins[mode === "short" ? "short" : "full"]};
  };
  function options() {
    const {mode, pick, stages, mins} = choice(), opt = (v, text) => `<option value="${v}"${v === pick ? " selected" : ""}>${text}</option>`;
    const total = stages.reduce((n, k) => n + mins[k], 0);
    return `<label class="field"><span>题目</span><select id="mock-pick">${opt("random", mode === "ask" ? "随机抽两题" : "随机抽一个课例")}
        <optgroup label="整套模拟题">${M.sets.map(x => opt(x.id, `模拟 ${x.id}　${x.topic}`)).join("")}</optgroup>
        ${mode === "ask" ? "" : `<optgroup label="指定课例">${M.trials.map(x => opt(x.id, x.topic)).join("")}</optgroup>${opt("own", "自带题单")}`}</select></label>
      ${pick === "own" ? `<label class="field wide"><span>题单</span><textarea id="own-card" rows="5" placeholder="把题目和要求抄在这里，只保存在当前浏览器">${esc(db.own.card)}</textarea></label>
        ${stages.includes("defend") ? `<label class="field wide"><span>讲后追问，一行一问，可以不填</span><textarea id="own-asks" rows="3">${esc(db.own.asks)}</textarea></label>` : ""}` : ""}
      <p class="plan-line">${stages.map(k => `${NAME[k]} ${mins[k]} 分`).join("　→　")}${stages.length > 1 ? `，合计 ${total} 分钟` : ""}</p>
      <details class="mins"><summary>改时长</summary><div>${stages.map(k => `<label><span>${NAME[k]}</span><input type="number" inputmode="numeric" min="1" max="90" step="1" value="${mins[k]}" data-min="${k}"> 分</label>`).join("")}
        <button type="button" data-mock="usual">恢复原时长</button></div></details>`;
  }
  const day = t => { const d = new Date(t), two = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`; };
  const modeName = r => MODES.find(m => m[0] === r.mode)?.[1] || "练习";
  const titleOf = r => !r.topic ? r.qs.map(k => "第 " + lessons.get(k).sec + " 题").join("、") : r.topic.kind === "trial" ? trials.get(r.topic.id).topic
    : r.topic.kind === "set" ? `模拟 ${r.topic.id}　${sets.get(r.topic.id).topic}` : "自带题单";
  const seconds = (r, k) => Math.round((r.spent[k] || 0) / 1000);
  const clockText = (r, k) => mmss(seconds(r, k)) + (seconds(r, k) > r.mins[k] * 60 ? "（超时）" : "");
  function setup(sub) {
    if (MODES.some(m => m[0] === sub) && db.last.mode !== sub) { db.last.mode = sub; save(); }
    const {mode} = choice(), r = db.run;
    return `<h1>模拟面试</h1><p class="deck">合上讲义，开口讲。到点只提醒，不会切断。想听回放，可以用手机录音。</p>
      ${r ? `<section class="resume"><p>还有一场没练完：${modeName(r)}，${esc(titleOf(r))}，停在${NAME[r.stages[r.at]]}。</p>
        <div class="acts"><a class="go" href="#mock/run">接着练</a><button type="button" data-mock="drop">放弃这一场</button></div></section>` : ""}
      <fieldset class="modes"><legend>练哪一段</legend>${MODES.map(([k, name, note]) => `<label><input type="radio" name="mode" value="${k}"${k === mode ? " checked" : ""}><span><b>${name}</b><small>${note}</small></span></label>`).join("")}</fieldset>
      <div id="mock-options">${options()}</div>
      <p class="finish"><button class="go" type="button" data-mock="begin">开始</button><span id="mock-say" role="status"></span></p>
      <p class="basis">时长依据 <a class="ext" href="${M.basis[2]}" target="_blank" rel="noopener">${M.basis[1]}《${M.basis[0]}》</a>。各地、各次不同，以报考地当次公告为准。</p>
      ${db.log.length ? `<section class="past"><h2>练习记录</h2><ol>${[...db.log].reverse().map(x => `<li><a href="#mock/record/${x.id}"><span>${day(x.id)}</span><b>${modeName(x)}</b><span>${esc(titleOf(x))}</span><small>${x.stages.map(k => NAME[k] + " " + clockText(x, k)).join("　")}</small></a></li>`).join("")}</ol>
        <div class="acts"><button type="button" data-mock="export">导出记录</button><button type="button" data-mock="clear">清空记录</button></div></section>` : ""}`;
  }
  function begin() {
    const {mode, pick, stages, mins} = choice(), prior = db.log.at(-1);
    if (pick === "own" && !db.own.card.trim()) {
      document.getElementById("mock-say").textContent = "请先填写题单。";
      document.getElementById("own-card").focus();
      return;
    }
    if (db.run && !confirm("上一场还没练完，开始新的一场会丢掉它。继续吗？")) return;
    let topic = null, qs = [];
    if (sets.has(pick)) topic = {kind:"set", id:pick};
    else if (pick === "own") topic = {kind:"own", card:db.own.card.trim(), asks:db.own.asks.split("\n").map(x => x.trim()).filter(Boolean)};
    else if (mode !== "ask") topic = {kind:"trial", id:trials.has(pick) ? pick : pickOne(M.trials.filter(x => x.id !== prior?.topic?.id)).id};
    if (stages.includes("ask") && topic?.kind !== "set") {
      const fresh = cards.filter(l => !prior?.qs.includes(l.code)), a = pickOne(fresh), b = pickOne(fresh.filter(l => l.chapter !== a.chapter));
      qs = [a.code, b.code];
    }
    live = null;
    db.run = {id:Math.max(Date.now(), (prior?.id || 0) + 1), mode, stages:[...stages], at:0, item:0, mins:Object.fromEntries(stages.map(k => [k, mins[k]])), topic, qs, spent:{}, peek:{}, ok:{}};
    save();
    if (location.hash === "#mock/run") render(); else location.hash = "#mock/run";
  }

  // 题目与参考材料
  const GENERAL = [M.replies[0], M.replies[2]];
  const card = r => r.topic.kind === "own" ? r.topic.card : (r.topic.kind === "set" ? sets : trials).get(r.topic.id).card;
  const asked = r => r.topic?.kind === "set" ? sets.get(r.topic.id).questions.map((ask, i) => ({ask, like:sets.get(r.topic.id).like[i]})) : r.qs.map(k => ({ask:lessons.get(k).ask, l:lessons.get(k)}));
  const follow = r => r.topic.kind === "trial" ? trials.get(r.topic.id).asks : r.topic.kind === "set" ? sets.get(r.topic.id).follow.map(q => [q, ""])
    : r.topic.asks.length ? r.topic.asks.map(q => [q, ""]) : GENERAL;
  const items = (r, k) => k === "ask" ? asked(r).map(x => x.ask) : k === "defend" ? follow(r).map(x => x[0]) : [];
  const sheet = r => `<blockquote class="ask-card sheet">${esc(card(r)).replace(/\n/g, "<br>")}</blockquote>`;
  const marks = r => r.topic.kind === "set" ? `<p>${sets.get(r.topic.id).mark}</p>` : "";
  function plan(r) {
    if (r.topic.kind === "own") return "";
    if (r.topic.kind === "set") return marks(r);
    const x = trials.get(r.topic.id);
    return `<h3>上场前</h3><p>${x.ready}</p><h3>十分钟怎么讲</h3><ol class="plan">${x.steps.map(s => `<li><small>${s.time} 分钟</small><div><b>${s.head}</b><p>${s.text}</p></div></li>`).join("")}</ol>
      <h3>板书</h3><div class="board">${x.board}</div>${x.notes.map(n => `<p>${n}</p>`).join("")}${x.tip.length ? `<h3>${x.tip[0]}</h3><p>${x.tip[1]}</p>` : ""}`;
  }
  const answer = (r, i) => { const a = follow(r)[i][1]; return a ? `<p>${a}</p>` : marks(r); };
  const similar = n => { const l = cards.find(x => x.n === n); return `<p>可以对照 <a href="#lesson/${l.code}/model">第 ${l.sec} 题　${l.title}</a>。</p>`; };
  function help(r, k) {
    if (k === "ask") { const q = asked(r)[r.item]; return q.l ? `<p>${esc(q.l.model.idea)}</p>` : ""; }
    return k === "defend" ? answer(r, r.item) : plan(r);
  }

  // 练习。开始后题目才出现，离开这一页就暂停，刷新后能接着练。
  let live = null, aim = "";
  const now = r => r.stages[r.at];
  const used = r => live ? live.base + Math.max(0, Date.now() - live.t0) : r.spent[now(r)] || 0;
  function hold() {
    if (!live) return;
    db.run.spent[now(db.run)] = used(db.run);
    clearInterval(live.id);
    live = null;
    save();
  }
  function go() {
    const r = db.run;
    live = {t0:Date.now(), base:r.spent[now(r)] || 0, saved:Date.now()};
    live.id = setInterval(() => {
      if (Date.now() - live.saved > 4000) { live.saved = Date.now(); r.spent[now(r)] = used(r); save(); }
      show();
    }, 250);
  }
  // 备课和试讲各有五个时间点，时长改了就按比例换算。
  const MARK = {prep:[0, 3, 7, 12, 16, 20], teach:[0, 1, 3, 6, 8, 10]};
  function cues(r, k) {
    const rows = k === "prep" ? M.prep : M.lesson, at = MARK[k], same = r.mins[k] === at[5], sec = n => mmss(Math.round(n / at[5] * r.mins[k] * 60));
    return `<ol class="cues">${rows.map((x, i) => `<li><small>${same ? x[0].replace(/分$/, "分钟") : sec(at[i]) + "–" + sec(at[i + 1])}</small><div><p>${x[1]}</p><p><b>${k === "prep" ? "写在纸上" : "可以这样做"}</b>　${x[2]}</p></div></li>`).join("")}</ol>`;
  }
  const LATE = {prep:"留一分钟，把必须保留的检测题圈出来。", ask:"还剩一分钟，说出怎样检验效果。", teach:"还剩一分钟，留住检验理解的那道小题。", defend:"还剩一分钟，把话说完整。"};
  function show() {
    const r = db.run, box = document.querySelector(".mock .timer");
    if (!r || !box) return;
    const k = now(r), limit = r.mins[k] * 60, s = Math.floor(used(r) / 1000), left = limit - s, begun = k in r.spent || !!live;
    box.querySelector("output").textContent = left >= 0 ? mmss(left) : "超时 " + mmss(-left);
    const words = !begun ? `限时 ${r.mins[k]} 分钟，开始后题目才出现` : !live ? "已暂停" : left <= 0 ? (k === "prep" ? "到时间了，写完这一笔就停。" : "到时间了，说完这一句就收尾。") : left <= 60 ? LATE[k] : "计时中";
    const hint = box.querySelector(".hint");
    if (hint.textContent !== words) hint.textContent = words;
    if (MARK[k]) {
      const i = MARK[k].findLastIndex(n => s >= n / MARK[k][5] * limit), lines = document.querySelectorAll(".cues li");
      lines.forEach((li, j) => li.toggleAttribute("data-now", j === Math.min(i, 4)));
    }
  }
  function running() {
    const r = db.run, k = now(r), begun = k in r.spent || !!live, list = items(r, k), more = list.length - 1 > r.item, last = r.at === r.stages.length - 1;
    const aid = begun ? help(r, k) : "";
    return `${r.stages.length > 1 ? `<ol class="stages">${r.stages.map((x, i) => `<li${i === r.at ? ' aria-current="step"' : i < r.at ? " data-past" : ""}>${NAME[x]}${i < r.at ? `<small>${mmss(seconds(r, x))}</small>` : ""}</li>`).join("")}</ol>` : ""}
      <h1>${NAME[k]}</h1>
      <div class="timer"><output aria-live="off"></output>
        <button type="button" data-mock="clock">${!begun ? "开始" + NAME[k] : live ? "暂停" : "继续"}</button>
        ${begun && !more ? `<button type="button" class="quiet" data-mock="next">${last ? "结束，回看这一场" : "结束" + NAME[k]}</button>` : ""}<span class="hint" role="status"></span></div>
      ${!begun ? "" : `${list.length ? `<section id="mock-item" tabindex="-1"><p class="no">第 ${r.item + 1} 问<span>共 ${list.length} 问</span></p><blockquote class="ask-card">${esc(list[r.item])}</blockquote>
          ${more ? '<p><button type="button" class="mark" data-mock="item">答完了，看下一问</button></p>' : ""}</section>` : ""}
        ${k === "ask" ? "" : k === "defend" ? `<details class="fold"><summary>回看题单</summary>${sheet(r)}</details>` : sheet(r)}
        ${MARK[k] ? `<h2>${k === "prep" ? "这段时间做什么" : "时间怎么分"}</h2>${cues(r, k)}` : ""}
        ${aid ? `<details class="fold peek" data-peek="${k}"><summary>${k === "ask" ? "卡住了，看一眼思路" : k === "defend" ? "卡住了，看参考回答" : r.topic.kind === "set" ? "卡住了，看要点" : "卡住了，看参考教案和板书"}</summary><div class="ref">${aid}</div></details>` : ""}`}
      <p class="finish"><button type="button" class="quiet" data-mock="drop">放弃这一场</button></p>`;
  }
  function next() {
    const r = db.run;
    hold();
    r.at++;
    r.item = 0;
    if (r.at < r.stages.length) { save(); render(); return; }
    r.ok = Object.fromEntries(groups(r).map(g => [g.key, CHECK[g.k].map(() => false)]));
    db.log.push(r);
    db.log = db.log.slice(-MAX);
    db.run = null;
    save();
    location.replace("#mock/record/" + r.id);
  }

  // 回看。先自查，再打开参考，只给一条建议。
  const groups = r => r.stages.flatMap(k => k === "ask" ? asked(r).map((q, i) => ({key:"ask" + i, k, name:"规定问题第" + "一二"[i] + "问", ask:q.ask}))
    : k === "prep" && r.stages.length > 1 ? [] : [{key:k, k, name:NAME[k]}]);
  const ticks = (r, g) => CHECK[g.k].map((_, i) => !!r.ok[g.key]?.[i]);
  function advice(r) {
    for (const g of groups(r)) { const i = ticks(r, g).indexOf(false); if (i >= 0) return `下一遍只改一处：${g.name}，${CHECK[g.k][i][1]}。`; }
    const late = r.stages.find(k => seconds(r, k) > r.mins[k] * 60);
    return late ? `各项都做到了。下一遍只改一处：把${NAME[late]}收进 ${r.mins[late]} 分钟。` : "各项都做到了，换一道题再练。";
  }
  function change(r) {
    const old = k => db.log.slice(0, db.log.indexOf(r)).findLast(x => x.stages.includes(k) && (k !== "prep" || x.ok.prep));
    const better = [], worse = [];
    for (const k of r.stages) {
      const p = old(k), mine = groups(r).filter(g => g.k === k);
      if (!p || !mine.length) continue;
      const theirs = groups(p).filter(g => g.k === k), did = (x, list, i) => list.every(g => ticks(x, g)[i]);
      CHECK[k].forEach(([text], i) => { const a = did(p, theirs, i), b = did(r, mine, i); if (a !== b) (b ? better : worse).push(NAME[k] + "：" + text); });
    }
    const list = (head, rows) => rows.length ? `<h3>${head}</h3><ul>${rows.map(x => `<li>${x}</li>`).join("")}</ul>` : "";
    return list("上次没做到，这次做到了", better) + list("上次做到了，这次没做到", worse);
  }
  function reference(r) {
    const parts = [];
    for (const k of r.stages) {
      if (k === "ask") asked(r).forEach((q, i) => parts.push([`规定问题第${"一二"[i]}问`, `<p><b>${esc(q.ask)}</b></p>` + (q.l ? `<p>${esc(q.l.model.idea)}</p>${sample(q.l.model)}` : similar(q.like))]));
      else if (k === "defend") parts.push(["讲后追问", follow(r).map(([q, a]) => `<p><b>${esc(q)}</b></p>${a ? `<p>${a}</p>` : ""}`).join("") + marks(r)]);
      else if ((k === "teach" || !r.stages.includes("teach")) && plan(r)) parts.push([r.topic.kind === "set" ? "试讲要点" : "参考教案和板书", plan(r)]);
    }
    return parts.map(([name, html]) => `<details class="fold"><summary>${name}</summary><div class="ref">${html}</div></details>`).join("") || "<p>自带题单没有参考教案，可以请同学对照题单逐项提意见。</p>";
  }
  const outcome = r => `<p class="advice">${advice(r)}</p>${change(r)}<h2>参考材料</h2>${reference(r)}`;
  function record(r) {
    const before = k => db.log.slice(0, db.log.indexOf(r)).findLast(x => x.stages.includes(k)), peeked = r.stages.filter(k => r.peek[k]);
    return `<h1>回看这一场</h1><p class="deck">${day(r.id)}　${modeName(r)}　${esc(titleOf(r))}</p>
      <div class="scroll"><table class="data times"><thead><tr><th scope="col">段</th><th scope="col">用时</th><th scope="col">时限</th><th scope="col">上次</th></tr></thead>
      <tbody>${r.stages.map(k => `<tr><th scope="row">${NAME[k]}</th><td>${clockText(r, k)}</td><td>${r.mins[k]}:00</td><td>${before(k) ? mmss(seconds(before(k), k)) : "—"}</td></tr>`).join("")}</tbody></table></div>
      ${peeked.length ? `<p>${peeked.map(k => NAME[k]).join("、")}时看过参考。</p>` : ""}
      <h2>回想一遍，做到的打勾</h2>${groups(r).map(g => { const on = ticks(r, g); return `<fieldset class="self" data-ok="${g.key}"><legend>${g.name}</legend>${g.ask ? `<p>${esc(g.ask)}</p>` : ""}
        ${CHECK[g.k].map(([text], i) => `<label><input type="checkbox" value="${i}"${on[i] ? " checked" : ""}><span>${text}</span></label>`).join("")}</fieldset>`; }).join("")}
      ${r.seen ? "" : '<p class="finish"><button type="button" class="go" data-mock="seen">勾好了，看参考</button></p>'}
      <div id="outcome" tabindex="-1">${r.seen ? outcome(r) : ""}</div>
      <div class="acts after-run"><a class="go" href="#mock">再练一场</a><button type="button" data-mock="remove">删除这条记录</button></div>`;
  }
  const recordAt = () => { const id = Number(location.hash.split("/")[2]); return db.log.find(r => r.id === id); };

  function exportLog() {
    const lines = ["模拟面试练习记录", ""];
    for (const r of db.log) {
      lines.push(`${day(r.id)}　${modeName(r)}　${titleOf(r)}`, ...r.stages.map(k => `  ${NAME[k]}　用时 ${clockText(r, k)}　时限 ${r.mins[k]} 分钟${r.peek[k] ? "　看过参考" : ""}`));
      for (const g of groups(r)) lines.push(`  ${g.name}${g.ask ? "　" + g.ask : ""}`, ...CHECK[g.k].map(([text], i) => `    ${ticks(r, g)[i] ? "做到" : "没有"}　${text}`));
      lines.push("  " + advice(r), "");
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\r\n")], {type:"text/plain;charset=utf-8"}));
    a.download = "模拟面试记录.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function view(sub) {
    const shown = aim, r = sub === "record" ? recordAt() : null;
    aim = "";
    return {tone:"Moss", title:"模拟面试", focus:shown, html:`${crumb(sub === "run" && db.run || r ? '<a href="#mock">模拟面试</a>' : "模拟面试")}<article class="page mock">${
      sub === "run" && db.run ? running() : r ? record(r) : setup(sub)}</article>`};
  }
  const act = {
    begin, next,
    usual() { const key = choice().mode === "short" ? "short" : "full"; db.mins[key] = {...USUAL[key]}; save(); redraw(); document.querySelector(".mins").open = true; document.querySelector(".mins summary").focus(); },
    clock() { if (live) hold(); else { const first = !(now(db.run) in db.run.spent); go(); db.run.spent[now(db.run)] ??= 0; save(); if (first && items(db.run, now(db.run)).length) aim = "mock-item"; }
      const at = aim; render(); if (!at) document.querySelector("[data-mock=clock]").focus(); },
    item() { db.run.item++; save(); aim = "mock-item"; render(); },
    drop() {
      const go = !!live;
      hold();
      if (confirm("放弃以后，这一场的用时不会保留。确定吗？")) { db.run = null; save(); if (location.hash === "#mock/run") location.replace("#mock"); else render(); }
      else if (go) { act.clock(); }
    },
    seen() { const r = recordAt(); r.seen = true; save(); aim = "outcome"; render(); },
    remove() { if (confirm("删除这条记录？删除后不能恢复。")) { db.log = db.log.filter(r => r !== recordAt()); save(); location.replace("#mock"); } },
    clear() { if (confirm(`清空全部 ${db.log.length} 条记录？清空后不能恢复，可以先导出。`)) { db.log = []; save(); render(); } },
    export:exportLog
  };
  const redraw = () => { document.getElementById("mock-options").innerHTML = options(); };
  function changed(t) {
    if (t.name === "mode") { db.last.mode = t.value; save(); redraw(); }
    else if (t.id === "mock-pick") { db.last.pick = t.value; save(); redraw(); document.getElementById("mock-pick").focus(); }
    else if (t.dataset.min) {
      const box = db.mins[choice().mode === "short" ? "short" : "full"], k = t.dataset.min;
      box[k] = Math.min(90, Math.max(1, Math.round(Number(t.value)) || box[k]));
      t.value = box[k];
      save();
      const {stages, mins} = choice();
      document.querySelector(".plan-line").textContent = stages.map(x => `${NAME[x]} ${mins[x]} 分`).join("　→　") + (stages.length > 1 ? `，合计 ${stages.reduce((n, x) => n + mins[x], 0)} 分钟` : "");
    } else if (t.closest("[data-ok]")) {
      const r = recordAt(), box = t.closest("[data-ok]");
      r.ok[box.dataset.ok] = [...box.querySelectorAll("input")].map(x => x.checked);
      save();
      if (r.seen) document.getElementById("outcome").innerHTML = outcome(r);
    }
  }
  document.addEventListener("click", e => { const b = e.target.closest?.("[data-mock]"); if (b) act[b.dataset.mock]?.(); });
  document.addEventListener("change", e => { if (e.target.closest?.(".mock")) changed(e.target); });
  document.addEventListener("input", e => { const k = {"own-card":"card", "own-asks":"asks"}[e.target.id]; if (k) { db.own[k] = e.target.value; save(); } });
  document.addEventListener("toggle", e => { const k = e.target.dataset?.peek; if (k && e.target.open && db.run && !db.run.peek[k]) { db.run.peek[k] = true; save(); } }, true);
  addEventListener("pagehide", hold);
  addEventListener("pageshow", e => { if (e.persisted && location.hash === "#mock/run") render(); });
  return {view, show, hold, broken:() => broken};
};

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
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头开始"}　${next.title}</a><a href="#mock">模拟面试</a><a href="#pair">抽两题，限时连答</a></div></div>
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
    if (kind === "mock") return mock.view(id);
    return home();
  }
  const mock = window.mockInterview({C, esc, lessons, cards, crumb, sample, points, mmss, render:() => render()});
  let ready = false, typing = null;
  const flush = () => { if (typing) { clearTimeout(typing); typing = null; save(); } };
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    flush();
    stopClock();
    const page = resolve(location.hash);
    main.innerHTML = `<p id="storage-note" role="status" ${memoryOnly || mock.broken() ? "" : "hidden"}>浏览器未能保存记录，刷新或离开页面后可能丢失。</p>` + page.html;
    document.body.dataset.tone = page.tone;
    document.title = (page.title ? page.title + " · " : "") + C.title + " · " + C.spectrum;
    const now = /^#(pair|mock)/.exec(location.hash)?.[1] || (/^#(home)?$/.test(location.hash) ? "home" : "");
    for (const a of document.querySelectorAll("nav a")) {
      a.getAttribute("href") === "#" + now ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    }
    if (page.focus && document.getElementById(page.focus)) jump(page.focus);
    else if (ready) { scrollTo(0, 0); main.focus({preventScroll:true}); }
    ready = true;
    mock.show();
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
    const card = e.target.closest(".quiz"), self = e.target.closest(".self[data-talk]");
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
  addEventListener("hashchange", () => { if (location.hash !== "#main") mock.hold(); render(); });
  addEventListener("pagehide", flush);
  render();
})();
