/* 推演：一课一棵剧情树。选对前进，选错听反驳并退回，歧路多走一步再收回。 */
(() => {
  'use strict';
  const T = window.TREES, CAST = window.CAST, main = document.getElementById('main'), KEY = 'prismind.tuiyan.v1';
  const SITES = { zhe: '../../LINZHI/Zhelin/site/index.html', P11: '../P11/index.html', P12: '../P12/index.html', P16: '../P16/index.html', P40: '../P40/index.html', P80: '../P80/index.html' };
  // 专册没有自己的课文；同一主题在别册里的课，列在专册目录末尾。
  const ALSO = { shen: [['中西哲学与逻辑里的相关课', /^zhe\/(D0[78]|F0[1-8]|G08)$/], ['神学讲义里的同一批人物', /^P40\/(A0[389]|B04|C0[14578]|D0[18]|E08|F0[124679])$/]], ma: [['哲学思想演进史里的马克思、列宁与毛泽东', /^P16\/([CDE]\d\d)$/], ['别册里的相关课', /^(zhe\/(C11|E06)|P12\/B09)$/]] };
  const siteOf = l => { const [b, c] = (l.link || (SITES[l.book] ? l.uid : '')).split('/'); return b ? SITES[b] + '#lesson/' + c : ''; };
  const order = Object.keys(T).flatMap(b => T[b].lessons.map(l => b + '/' + l.id));
  const find = id => { const [b, c] = id.split('/'); const l = T[b]?.lessons.find(x => x.id === c); return l && { ...l, book: b, uid: id }; };
  let store = { done: {} };
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && typeof v.done === 'object' && v.done) store = v; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const face = name => { const c = CAST[name] || CAST['你']; return `<img class="face" src="assets/faces/${c.blank ? 'blank.svg' : c.id + '.webp'}" width="400" height="500" alt="" decoding="async">`; };
  const maskOf = l => l.foe ? (CAST[l.foe] ? l.foe : l.mask) : l.who;
  const toggle = '<button type="button" data-ink-toggle>明暗</button>';
  const disclaimer = '对话依课文与通行学说编写，用来练习推理，不是史实记录，也不是原话。';
  let game = null;

  // ---------- 目录 ----------
  function home(view) {
    game = null;
    const book = T[view] ? view : 'zhe', isPeople = view === 'people', isSource = view === 'sources', aside = isPeople || isSource;
    const tabs = Object.entries(T).map(([k, b]) => `<a href="#${k}"${!aside && k === book ? ' aria-current="page"' : ''}>${b.name}<small>${b.lessons.filter(l => store.done[k + '/' + l.id]).length}/${b.lessons.length}</small></a>`).join('')
      + `<a href="#people"${isPeople ? ' aria-current="page"' : ''}>人物</a>`;
    const next = order.find(id => !store.done[id]);
    main.innerHTML = `<div class="wrap"><div class="bar"><div><span>思谱 · 哲学与逻辑</span></div><div>${next ? `<a href="#${next}">${Object.keys(store.done).length ? '接着推' : '从第一课开始'} →</a>` : ''}${toggle}</div></div>
      <header class="intro"><div><h1>推演</h1><p>同哲学家说话，或者坐到他的位子上替他作答。每次选一句，一路推出这一课的思想。说错了会听到反驳，然后退回来再想。</p></div><div class="pair" aria-hidden="true">${face('苏格拉底')}${face('你')}</div></header>
      <nav class="tabs" aria-label="分册">${tabs}</nav>${isSource ? sources() : isPeople ? people() : units(book) + also(book)}<p class="note">${disclaimer}古代人物没有可靠的写真，用的是后世通行的造像。没有可用图像的人与无名的对手，借别的旧画代替。进度只存在本机浏览器。　<a href="#sources">图像出处</a></p></div>`;
    document.title = (isSource ? '图像出处' : isPeople ? '人物' : T[book].name) + ' · 推演';
  }
  const row = (l, far) => `<li><a href="#${l.uid}"><i>${l.id}</i>${face(l.who)}<span><b>${esc(l.title)}</b><small>${far ? T[l.book].name + ' · ' : ''}${role(l)}</small></span><em>${store.done[l.uid] ? '已推出' : ''}</em></a></li>`;
  function units(k) {
    const groups = new Map();
    for (const l of T[k].lessons.map(x => find(k + '/' + x.id))) { const u = l.id[0]; if (!groups.has(u)) groups.set(u, { name: l.unit.replace(/^[A-Z]\s*/u, ''), rows: [] }); groups.get(u).rows.push(l); }
    return [...groups].map(([u, g]) => `<section class="unit"><h2>${u}　${esc(g.name)}</h2><ol>${g.rows.map(l => row(l)).join('')}</ol></section>`).join('');
  }
  // 专册之外的相关课
  const also = k => (ALSO[k] || []).map(([name, rule]) => `<section class="unit"><h2>${name}</h2><ol>${order.filter(id => rule.test(id)).map(id => row(find(id), true)).join('')}</ol></section>`).join('');
  // 署名与相同方式共享的许可须附许可全文的链接。
  const deed = lic => { const m = lic.match(/^CC (BY(?:-SA)?) ([\d.]+)(?: (de))?$/); return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/${m[3] ? m[3] + '/' : ''}` : lic === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : ''; };
  const licence = lic => deed(lic) ? `<a href="${deed(lic)}" target="_blank" rel="noopener noreferrer">${esc(lic)}</a>` : esc(lic);
  const credit = c => c.blank ? '没有可确认授权的图像，用示意轮廓代替' : `${esc(c.work)}${c.by ? '，' + esc(c.by) : ''}${c.date ? '，' + esc(c.date) : ''}。${licence(c.lic)}`;
  const sources = () => `<div class="sources"><p>各图取自所列原件，改成了黑白白底：去掉背景，减轻颗粒与纹理，统一明暗与取景，没有重画面容。原件与授权见所附页面，须注明作者或相同方式共享的，改后的图照原件授权使用。标“代像”的，是没有可用的本人图像，借用旧画。</p><ol>${Object.entries(CAST).map(([n, c]) => `<li><b>${esc(n)}</b><span>${c.stand && !c.blank ? '代像：' : ''}${credit(c)}${c.page ? ` <a href="${esc(c.page)}" target="_blank" rel="noopener noreferrer">原件 ↗</a>` : ''}</span></li>`).join('')}</ol></div>`;
  const role = l => l.foe ? `你是${esc(l.who)}，对面是${esc(l.foe)}` : `与${esc(l.who)}对谈`;
  function people() {
    const who = new Map([['你', order.map(find)]]);
    for (const id of order) { const l = find(id); for (const n of [l.who, CAST[l.foe] && l.foe]) if (n) { if (!who.has(n)) who.set(n, []); who.get(n).push(l); } }
    return `<div class="people">${[...who].map(([n, ls]) => `<button type="button" data-person="${esc(n)}" aria-expanded="false">${face(n)}<span>${esc(n)}</span><small>${n === '你' ? '每一课' : ls.length + ' 课'}</small></button>`).join('')}</div>`;
  }
  function showPerson(btn) {
    const open = btn.getAttribute('aria-expanded') === 'true', grid = btn.parentElement;
    grid.querySelector('.works')?.remove();
    grid.querySelectorAll('[aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (open) return;
    btn.setAttribute('aria-expanded', 'true');
    const n = btn.dataset.person, box = document.createElement('div');
    if (n === '你') { location.hash = '#' + (order.find(id => !store.done[id]) || order[0]); return; }
    box.className = 'works';
    box.innerHTML = order.map(find).filter(l => l.who === n || l.foe === n).map(l => `<a href="#${l.uid}"><i>${l.id}</i>${esc(l.title)}<small>${T[l.book].name}</small></a>`).join('') + `<p>${CAST[n].stand && !CAST[n].blank ? '代像：' : ''}${credit(CAST[n])}</p>`;
    const cells = [...grid.querySelectorAll('button')], top = btn.offsetTop;
    (cells.filter(b => b.offsetTop === top).at(-1)).after(box);
  }

  // ---------- 推演 ----------
  function start(l) { game = { l, at: 0, sub: null, lead: l.scene, mood: '', tried: l.nodes.map(() => new Set()), subTried: {}, passed: [], log: [], slips: 0, max: 0, end: false }; draw(); }
  function choose(i) {
    const g = game; if (!g || g.end) return;
    const node = g.l.nodes[g.at], list = g.sub === null ? node.o : node.o[g.sub].o, o = list[i];
    if (!o) return;
    g.log.push({ q: g.sub === null ? node.q : g.lead, a: o.t, ok: o.k === 'go' || o.k === 'also' });
    if (g.sub !== null) {
      const back = g.sub; (g.subTried[g.at + '.' + back] ||= new Set()).add(i);
      g.lead = o.r; g.mood = o.k === 'go' ? 'yes' : 'no'; g.back = o.k === 'go' ? '收回这条路' : '这条路走不通'; g.sub = null;
      if (o.k !== 'go') g.slips++;
    } else if (o.k === 'go' || o.k === 'also') {
      g.passed[g.at] = i; g.lead = o.r; g.mood = 'yes'; g.back = ''; g.at++;
      g.max = Math.max(g.max, g.at);
      if (g.at === g.l.nodes.length) finish();
    } else {
      g.tried[g.at].add(i); g.slips++; g.mood = 'no'; g.lead = o.r; g.back = '';
      if (o.k === 'stray') g.sub = i; else g.back = '退回来再想';
    }
    draw(true);
  }
  function finish() {
    const g = game; g.end = true;
    const old = store.done[g.l.uid]; store.done[g.l.uid] = { slips: old ? Math.min(old.slips, g.slips) : g.slips }; save();
  }
  function jump(n) { const g = game; if (n > g.max || n >= g.l.nodes.length) return; g.at = n; g.sub = null; g.end = false; g.mood = ''; g.back = ''; g.lead = n ? g.l.nodes[n - 1].o[g.passed[n - 1]].r : g.l.scene; draw(true); }
  const undo = () => { const g = game; if (!g) return; if (g.sub !== null) { g.sub = null; g.lead = '你把刚才那句话收了回来。'; g.mood = ''; g.back = ''; draw(true); } else if (g.at > 0) jump(g.at - 1); };

  function tree(g) {
    const n = g.l.nodes.length, W = innerWidth > 820 ? 1000 : 420, gap = W / (n + 1), y = 32; let s = '';
    for (let i = 0; i < n; i++) {
      const x = gap * (i + .5), here = i === g.at && !g.end, seen = i <= g.max;
      s += `<path d="M${x} ${y}H${x + gap}" stroke="var(${i < g.max ? '--fg' : '--line'})" stroke-width="1.5"/>`;
      let k = 0;
      g.l.nodes[i].o.forEach((o, j) => {
        if (o.k === 'go' || o.k === 'also') return;
        const up = k++ % 2 ? 1 : -1, off = k > 2 ? 2 : 1, hit = g.tried[i].has(j), on = here && g.sub === j;
        const c = `var(${hit ? '--soft' : '--line'})`, ex = x + 20 + off * 16, ey = y + up * 20;
        s += `<path d="M${x} ${y}Q${x + 12} ${ey} ${ex} ${ey}" stroke="${c}" fill="none" stroke-width="1.5"/>` + (hit ? (on ? `<circle cx="${ex}" cy="${ey}" r="6" fill="var(--fg)"/>` : `<path d="M${ex - 4} ${ey - 4}l8 8m0 -8l-8 8" stroke="${c}" stroke-width="1.5"/>`) : '');
        if (hit && o.k === 'stray') s += `<path d="M${ex + 7} ${ey}h16" stroke="${c}" stroke-dasharray="3 4" stroke-width="1.5"/>`;
      });
      const cur = here && g.sub === null;
      s += `<circle cx="${x}" cy="${y}" r="${cur ? 8 : 6}" fill="var(${cur || i < g.at || g.end ? '--fg' : '--bg'})" stroke="var(${seen ? '--fg' : '--faint'})" stroke-width="1.5"${seen ? ` data-go="${i}"` : ''}><title>第 ${i + 1} 步</title></circle>`;
    }
    const X = gap * (n + .5);
    s += `<path d="M${X - 8} ${y}l8 -9l8 9l-8 9Z" fill="var(${g.end ? '--fg' : '--bg'})" stroke="var(${g.end ? '--fg' : '--faint'})" stroke-width="1.5"/>`;
    return `<svg class="tree" viewBox="0 0 ${W} 64" role="img" aria-label="剧情树：共 ${n} 步，${g.end ? '已推到结论' : '现在第 ' + (g.at + 1) + ' 步'}，走过 ${g.tried.reduce((a, t) => a + t.size, 0)} 条岔路">${s}</svg>`;
  }
  function draw(focus) {
    const g = game, l = g.l, i = order.indexOf(l.uid), next = order[i + 1];
    const them = maskOf(l), themName = l.foe || l.who;
    const site = siteOf(l);
    let talk;
    if (g.end) {
      const s = g.slips;
      talk = `<div class="talk end" tabindex="-1"><p class="lead">${esc(g.lead)}</p><section><h2>你推出了</h2><p class="thesis">${esc(l.thesis)}</p></section><section><h2>还可以追问</h2><p class="doubt">${esc(l.doubt)}</p></section>
        <div class="acts">${next ? `<a href="#${next}">下一课 · ${esc(find(next).title)}</a>` : ''}${site ? `<a href="${site}">${l.link ? '相关课文' : '回到课文'}</a>` : ''}<button type="button" data-act="again">再推一遍</button></div>
        <details class="log"><summary>回看这场对话 · ${s ? '绕了 ' + s + ' 次弯路' : '一路没有走偏'}</summary>${g.log.map(r => `<p>${esc(r.q)}</p><p class="mine${r.ok ? '' : ' off'}">${esc(r.a)}</p>`).join('')}</details></div>`;
    } else {
      const node = l.nodes[g.at], sub = g.sub !== null, list = sub ? node.o[g.sub].o : node.o;
      const tried = sub ? g.subTried[g.at + '.' + g.sub] : g.tried[g.at];
      const step = `第 ${g.at + 1} 步，共 ${l.nodes.length} 步` + (sub ? ' · 岔路上' : g.back ? ' · ' + g.back : '');
      talk = `<div class="talk${g.mood === 'no' ? ' back' : ''}" tabindex="-1"><p class="step">${step}</p>
        ${sub ? `<p class="ask dim">${esc(node.q)}</p><p class="ask">${esc(g.lead)}</p>` : `<p class="lead">${esc(g.lead)}</p><h2 class="ask">${esc(node.q)}</h2>`}
        <ol class="options">${list.map((o, k) => `<li><button type="button" data-pick="${k}"${tried?.has(k) ? ' class="tried" aria-label="试过：' + esc(o.t) + '"' : ''}><i>${k + 1}</i><span>${esc(o.t)}</span></button></li>`).join('')}</ol></div>`;
    }
    main.innerHTML = `<div class="play wrap"><div class="bar"><div><a href="#${l.book}">← 推演</a><span class="title">${l.id}　${esc(l.title)}</span></div><div>${site ? `<a href="${site}">${l.link ? '相关课文' : '课文'}</a>` : ''}<button type="button" data-act="again">重来</button>${toggle}</div></div>
      <h1 class="skip">${esc(l.title)}</h1>
      <div class="stage"><figure class="them ${focus ? g.mood : ''}">${face(them)}<figcaption>${esc(themName)}</figcaption></figure>${talk}
      <figure class="me">${face(l.foe ? l.who : '你')}<figcaption>${l.foe ? '你<small>此刻是' + esc(l.who) + '</small>' : '你'}</figcaption></figure></div>
      <div class="foot">${tree(g)}<p>${disclaimer}${g.end ? '点树上的圆点，可以回到那一步。' : '可按数字键选择，按 ← 退一步。'}</p></div></div>`;
    document.title = l.title + ' · 推演';
    if (focus) { const t = main.querySelector('.talk'); t.focus({ preventScroll: true }); if (innerWidth <= 820) scrollTo({ top: 0 }); }
  }

  main.addEventListener('click', e => {
    const b = e.target.closest('[data-pick],[data-go],[data-act],[data-person]'); if (!b) return;
    if (b.dataset.pick) choose(+b.dataset.pick);
    else if (b.dataset.go) jump(+b.dataset.go);
    else if (b.dataset.act === 'again') start(game.l);
    else if (b.dataset.person) showPerson(b);
  });
  addEventListener('keydown', e => {
    if (!game || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (/^[1-9]$/.test(e.key) && !game.end) { e.preventDefault(); choose(+e.key - 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); undo(); }
  });
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'main') { main.focus(); return; }
    const l = h.includes('/') && find(h);
    if (l) start(l); else home(h);
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();
  window.Tuiyan = { order, find, choose, state: () => game };
})();
