/* 练耳房界面：总览、答题、视唱、打拍。由课程页或独立页面挂载。 */
(() => {
  'use strict';
  const R = window.EarRoom, S = window.EarScore, Q = window.EarQuiz;
  const LV = ['初级', '中级', '高级'];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const GROUPS = [
    ['sing', '视唱', '看谱开口，或看谱打拍'],
    ['melody', '听旋律', '音级、音程、节奏与旋律线'],
    ['harmony', '听和声', '和弦、转位、终止与进行']
  ];
  const I = {
    play: '<path d="M7 4l13 8-13 8Z" fill="currentColor"/>', stop: '<path d="M6 6h12v12H6Z" fill="currentColor"/>', mic: '<path d="M9 4a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
    back: '<path d="M14 5l-7 7 7 7"/>', ok: '<path d="m4 12 5 5L20 6"/>', no: '<path d="M6 6l12 12M6 18 18 6"/>', next: '<path d="M10 5l7 7-7 7"/>'
  };
  const icon = (n) => `<svg class="ear-i" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
  const today = () => new Date().toLocaleDateString('sv-SE');

  function mount(host, opts = {}) {
    const store = opts.store || {}, save = opts.save || (() => {});
    const cfg = (store.set ??= {}), stat = (store.stat ??= {}), levels = (store.level ??= {}), sung = (store.sung ??= {});
    const compact = !!opts.only;
    let painters = [], closeView = null, alive = true, unlocked = false;
    host.classList.add('ear-room');
    host.classList.toggle('ear-mini', compact);
    const $ = (s) => host.querySelector(s), all = (s) => [...host.querySelectorAll(s)];
    const speed = () => cfg.speed || 1;
    const jianpu = () => cfg.view === 'num';

    function paint(sel, fn) { const el = typeof sel === 'string' ? $(sel) : sel; const p = { el, fn }; painters.push(p); draw(p); return el; }
    function draw({ el, fn }) { if (el.isConnected) el.innerHTML = fn({ width: el.clientWidth || 320, jianpu: jianpu() }); }
    let wide = 0;
    const ro = new ResizeObserver(() => { const w = host.clientWidth; if (Math.abs(w - wide) < 8) return; wide = w; painters.forEach(draw); });
    ro.observe(host);

    const scaled = (events) => events.map((e) => ({ ...e, at: e.at / speed(), dur: (e.dur || 0) / speed() }));
    function fail() { const el = $('.ear-alert'); if (el) el.textContent = '声音没有载入。请检查网络或浏览器的声音权限，再点一次播放。'; }
    /* 播放并可同步点亮谱面。 */
    async function sound(events, { btn, marks, on, end, inst } = {}) {
      unlocked = true;
      const label = btn?.querySelector('span'), text = label?.textContent;
      const show = (t) => {
        if (!marks || !on) return;
        const hit = marks.find((m) => t >= m.a / speed() && t < m.b / speed());
        on.querySelectorAll('.nt.on').forEach((n) => +n.dataset.i !== hit?.i && n.classList.remove('on'));
        if (hit) on.querySelector(`.nt[data-i="${hit.i}"]`)?.classList.add('on');
      };
      if (btn) { btn.classList.add('busy'); if (label) label.textContent = '停止'; btn.querySelector('.ear-i')?.replaceWith(frag(icon('stop'))); }
      try {
        return await R.play(scaled(events), {
          inst: inst || cfg.inst || 'piano', onTick: show,
          onEnd: (done) => {
            if (btn) { btn.classList.remove('busy'); if (label) label.textContent = text; btn.querySelector('.ear-i')?.replaceWith(frag(icon('play'))); }
            on?.querySelectorAll('.nt.on').forEach((n) => n.classList.remove('on'));
            if (alive) end?.(done);
          }
        });
      } catch { R.stop(); if (btn) { btn.classList.remove('busy'); if (label) label.textContent = text; } fail(); }
    }
    const frag = (html) => document.createRange().createContextualFragment(html);
    const toggle = (btn, run) => { btn.classList.contains('busy') ? R.stop() : run(btn); };
    const playBtn = (text, cls = '') => `<button type="button" class="ear-play ${cls}">${icon('play')}<span>${text}</span></button>`;

    function settings() {
      const seg = (name, now, list) => `<label>${name}<select data-set="${{ 音色: 'inst', 谱式: 'view', 速度: 'speed' }[name]}">${list.map(([v, t]) => `<option value="${v}"${String(v) === String(now) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
      return `<div class="ear-set">${seg('音色', cfg.inst || 'piano', Object.entries(R.NAMES))}${seg('谱式', cfg.view || 'staff', [['staff', '五线谱'], ['num', '简谱']])}${seg('速度', speed(), [[0.7, '慢'], [1, '原速'], [1.25, '快']])}</div>`;
    }
    host.addEventListener('change', (e) => {
      const k = e.target.dataset?.set; if (!k) return;
      cfg[k] = k === 'speed' ? +e.target.value : e.target.value; save(); R.stop();
      painters.forEach(draw);
    });

    function view(fn) {
      R.stop(); closeView?.(); closeView = null; painters = [];
      host.innerHTML = ''; closeView = fn() || null;
    }
    const go = (sub) => (opts.go && !compact ? opts.go(sub) : open(sub));
    function open(sub) {
      if (!sub) return view(hub);
      const [a, b] = sub.split('.');
      if (a === 'daily') return view(daily);
      if (a === 'sing') return view(() => (b === 'new' ? singNew() : EarTunes.some((t) => t.id === b) ? singTune(b) : songs()));
      if (a === 'beat') return view(beat);
      if (Object.hasOwn(Q.TYPES, a)) return view(() => drill(a));
      view(hub);
    }
    const back = (text = '练耳房') => (compact ? '' : `<button type="button" class="ear-back" data-back>${icon('back')}${text}</button>`);
    const wireBack = (to = '') => { const b = $('[data-back]'); if (b) b.onclick = () => go(to); };

    /* 总览 */
    function rate(id) {
      const s = stat[id]; if (!s) return '';
      const list = Object.values(s).flatMap((x) => x.last || []); if (!list.length) return '';
      return `近 ${list.length} 题对 ${list.filter(Boolean).length}`;
    }
    function hub() {
      const done = store.daily?.date === today();
      const card = (id, title, note, foot) => `<button type="button" class="ear-card" data-open="${id}"><b>${title}</b><span>${note}</span><small>${foot || '&nbsp;'}</small></button>`;
      host.innerHTML = `<div class="ear-daily"><div><h2>今日十题</h2><p>${done ? `今天已练，答对 ${store.daily.ok} / 10。可以再来一遍。` : '从各类听辨里抽十题，每天一组，大约六分钟。'}</p></div><button type="button" class="ear-main" data-open="daily">${done ? '再练一遍' : '开始'}</button></div>` +
        GROUPS.map(([g, title, sub]) => `<section class="ear-group"><h2>${title}<small>${sub}</small></h2><div class="ear-cards">${
          g === 'sing'
            ? card('sing', '视唱曲目', `${EarTunes.length} 条，从级进到变化音`, `${Object.keys(sung).length ? '唱过 ' + Object.keys(sung).length + ' 条' : ''}`) + card('sing.new', '随机新谱', '每次一条没见过的旋律', '') + card('beat', '看谱打拍', '跟着节拍器点按，核对快慢', rate('beat'))
            : Object.entries(Q.TYPES).filter(([, t]) => t.group === g).map(([id, t]) => card(id, t.title, t.note, rate(id))).join('')
        }</div></section>`).join('') + (opts.foot || '');
      all('[data-open]').forEach((b) => (b.onclick = () => go(b.dataset.open)));
    }

    /* 一组题 */
    function drill(id) {
      const T = Q.TYPES[id], level = compact ? levels[id] || opts.level || 1 : levels[id] || 1;
      host.innerHTML = `${back()}<div class="ear-head"><h${compact ? 3 : 2}>${T.title}</h${compact ? 3 : 2}><p>${T.note}</p></div>
        <div class="ear-levels" role="group" aria-label="难度">${T.levels.map((t, i) => `<button type="button" data-lv="${i + 1}" aria-pressed="${level === i + 1}"><b>${LV[i]}</b><small>${t}</small></button>`).join('')}</div>${settings()}<div class="ear-alert" role="alert"></div><div class="ear-stage"></div>`;
      wireBack();
      all('[data-lv]').forEach((b) => (b.onclick = () => { levels[id] = +b.dataset.lv; save(); view(() => drill(id)); }));
      return round(opts.count || 8, () => ({ id, level }), () => view(() => drill(id)));
    }
    function daily() {
      const n = +today().replaceAll('-', '');
      const order = ['degree', 'interval', 'rhythm', 'chord', 'pick', 'inversion', 'scale', 'diff', 'cadence', 'progression'];
      host.innerHTML = `${back()}<div class="ear-head"><h2>今日十题</h2><p>${today()}，难度随你在各项里的选择。</p></div>${settings()}<div class="ear-alert" role="alert"></div><div class="ear-stage"></div>`;
      wireBack();
      return round(10, (i) => ({ id: order[i], level: levels[order[i]] || 1, seed: n * 31 + i }), () => view(daily), (ok) => { store.daily = { date: today(), ok }; save(); });
    }

    function record(id, level, ok, picked, answer) {
      const s = ((stat[id] ??= {})[level] ??= { n: 0, ok: 0, last: [], mix: {} });
      s.n++; s.ok += ok ? 1 : 0; s.last = [...(s.last || []), ok ? 1 : 0].slice(-20);
      if (!ok && picked && ['degree', 'interval', 'scale', 'chord', 'inversion', 'cadence'].includes(id)) { const k = answer + '>' + picked; s.mix[k] = (s.mix[k] || 0) + 1; }
      save(); opts.onAnswer?.(id, ok);
    }
    function round(total, next, again, finish) {
      const stage = $('.ear-stage'), results = [];
      let i = 0, keys = () => {};
      const onKey = (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea,select') || document.querySelector('dialog[open]')) return; keys(e); };
      if (!compact) document.addEventListener('keydown', onKey);
      const step = () => {
        if (i >= total) return summary();
        const { id, level, seed } = next(i), T = Q.TYPES[id];
        Q.seed(seed ?? null); const q = T.make(level); Q.seed(null);
        painters = [];
        let heard = false, answered = false, main;
        const marks = results.map((r) => `<i class="${r.ok ? 'y' : 'n'}">${r.ok ? '✓' : '✗'}</i>`).join('') + '<i class="now"></i>' + '<i></i>'.repeat(total - i - 1);
        stage.innerHTML = `<div class="ear-dots" aria-label="第 ${i + 1} 题，共 ${total} 题">${marks}<span>${i + 1} / ${total}${finish ? '　' + T.title : ''}</span></div>
          <p class="ear-ask">${q.ask}</p>${q.hint ? `<p class="ear-hint">${q.hint}</p>` : ''}
          <div class="ear-row">${playBtn('播放', 'ear-main')}${(q.replay || []).map(([t], n) => `<button type="button" class="ear-play" data-re="${n}">${icon('play')}<span>${t}</span></button>`).join('')}</div>
          <div class="ear-body"></div><div class="ear-after" aria-live="polite"></div>`;
        const body = $('.ear-body'), after = $('.ear-after');
        main = $('.ear-row .ear-main');
        const ready = () => { heard = true; all('.ear-body [data-o],.ear-body [data-k],.ear-body .ear-send').forEach((b) => { if (!b.dataset.lock) b.disabled = false; }); body.classList.remove('wait'); };
        main.onclick = () => toggle(main, () => { sound(q.events(), { btn: main, end: () => {} }); ready(); });
        all('[data-re]').forEach((b) => (b.onclick = () => toggle(b, () => { sound(q.replay[+b.dataset.re][1](), { btn: b }); if (!heard) ready(); })));
        body.classList.add('wait');

        const settle = (ok, picked, detail = {}) => {
          if (answered) return; answered = true; R.stop();
          record(id, level, ok, picked, q.answer);
          results.push({ ok, id, title: T.title, q, level });
          after.innerHTML = `<div class="ear-verdict ${ok ? 'y' : 'n'}">${icon(ok ? 'ok' : 'no')}<b>${detail.title || (ok ? '听对了' : '再对照听一次')}</b></div><p class="ear-why">${q.why}</p><div class="ear-show"></div>
            <div class="ear-row">${playBtn(q.afterMain || '听正确的')}${!ok && q.compare && picked ? `<button type="button" class="ear-play" data-cmp>${icon('play')}<span>${q.compareLabel || '听你选的'}</span></button>` : ''}${detail.mine ? `<button type="button" class="ear-play" data-mine>${icon('play')}<span>听你填的</span></button>` : ''}${q.line ? `<button type="button" class="ear-play" data-line>${icon('play')}<span>${q.line[0]}</span></button>` : ''}<button type="button" class="ear-main ear-next">${i + 1 < total ? '下一题' : '看结果'}${icon('next')}</button></div>`;
          const show = paint('.ear-after .ear-show', q.score), a = $('.ear-after .ear-play');
          a.onclick = () => toggle(a, () => { const f = q.follow?.(); sound(f?.events || q.events(), { btn: a, marks: f?.marks, on: show }); });
          const c = $('[data-cmp]'); if (c) c.onclick = () => toggle(c, () => sound(q.compare(picked), { btn: c }));
          const m = $('[data-mine]'); if (m) m.onclick = () => toggle(m, () => sound(detail.mine(), { btn: m }));
          const l = $('[data-line]'); if (l) l.onclick = () => toggle(l, () => sound(q.line[1](), { btn: l, marks: q.line[1]().map((e, n) => ({ i: n, a: e.at, b: e.at + e.dur })), on: show }));
          $('.ear-next').onclick = () => { R.stop(); i++; step(); const b = $('.ear-row .ear-main'); b?.focus({ preventScroll: true }); if (i < total) { stage.scrollIntoView({ block: 'nearest' }); b.click(); } };
          $('.ear-next').focus({ preventScroll: true });
          after.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        };
        if (q.dictate) dictation(q, body, settle);
        else if (q.slots) slots(q, body, settle);
        else if (q.click) spot(q, body, settle);
        else {
          body.innerHTML = `<div class="ear-opts${q.scores ? ' scores' : ''}${q.tight ? ' tight' : ''}">${q.options.map((o, n) => `<button type="button" data-o="${n}" disabled${o.draw ? ` aria-label="第 ${n + 1} 条谱"` : ''}>${o.draw ? '<span class="sc"></span>' : o.label}</button>`).join('')}</div>`;
          q.options.forEach((o, n) => { if (o.draw) paint(body.querySelector(`[data-o="${n}"] .sc`), o.draw); });
          body.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
            if (answered) return;
            const o = q.options[+b.dataset.o], ok = o.key === q.answer;
            body.querySelectorAll('[data-o]').forEach((x) => { const y = q.options[+x.dataset.o].key === q.answer; x.disabled = true; if (y) x.classList.add('y'); else if (x === b) x.classList.add('n'); });
            settle(ok, o.key);
          }));
        }
        keys = (e) => {
          if (e.key === ' ' && !e.target.closest('button,a,summary,[role=button]')) { e.preventDefault(); main.click(); }
          else if (/^[1-9]$/.test(e.key) && !answered) { const b = body.querySelector(`[data-k="${+e.key - 1}"]`) || body.querySelector(`[data-o="${+e.key - 1}"]`); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
        };
      };
      function summary() {
        keys = () => {}; painters = [];
        const ok = results.filter((r) => r.ok).length, miss = results.filter((r) => !r.ok);
        finish?.(ok);
        const one = results[0], up = !finish && ok >= total * 0.85 && one.level < 3;
        const mixes = finish ? [] : Object.entries(stat[one.id]?.[one.level]?.mix || {}).sort((a, b) => b[1] - a[1]).slice(0, 2);
        const name = (k) => one.q.options.find((o) => o.key === k)?.label?.replace(/<small>.*?<\/small>/, '');
        stage.innerHTML = `<div class="ear-sum"><p class="ear-big">${ok}<small> / ${total}</small></p><p>${ok === total ? '全部听对。' : miss.length + ' 题需要重听。下面可以逐题对照。'}${up ? '可以试试更高一级。' : ''}</p>
          ${mixes.length ? `<p class="ear-hint">常混：${mixes.map(([k, n]) => { const [a, b] = k.split('>').map(name); return a && b ? `${a} 听成 ${b}（${n} 次）` : ''; }).filter(Boolean).join('，')}</p>` : ''}
          <div class="ear-row"><button type="button" class="ear-main" data-again>再来一组</button>${up ? `<button type="button" data-up>升到${LV[one.level]}</button>` : ''}${compact ? '' : '<button type="button" data-home>返回练耳房</button>'}</div>
          ${miss.map((r, n) => `<details class="ear-miss"><summary>${r.title}　${r.q.why.split('。')[0]}</summary><div class="ear-show" data-m="${n}"></div><div class="ear-row"><button type="button" class="ear-play" data-h="${n}">${icon('play')}<span>重听</span></button></div></details>`).join('')}</div>`;
        $('[data-again]').onclick = again;
        if (up) $('[data-up]').onclick = () => { levels[one.id] = one.level + 1; save(); again(); };
        if ($('[data-home]')) $('[data-home]').onclick = () => go('');
        all('.ear-miss').forEach((d, n) => (d.ontoggle = () => { const el = d.querySelector('.ear-show'); if (d.open && !el.innerHTML) paint(el, miss[n].q.score); }));
        all('[data-h]').forEach((b) => (b.onclick = () => toggle(b, () => { const q = miss[+b.dataset.h].q, f = q.follow?.(); sound(f?.events || q.events(), { btn: b, marks: f?.marks, on: b.closest('details').querySelector('.ear-show') }); })));
      }
      step();
      return () => document.removeEventListener('keydown', onKey);
    }

    /* 点出改动的音 */
    function spot(q, body, settle) {
      body.innerHTML = `<div class="ear-show big"></div><div class="ear-opts">${q.options.map((o, n) => `<button type="button" data-o="${n}" disabled>${o.label}</button>`).join('')}</div>`;
      const el = paint(body.querySelector('.ear-show'), q.click);
      let over = false;
      const hit = (i) => { if (over || body.classList.contains('wait')) return; over = true; const ok = i === q.answer; settle(ok, i); body.querySelector(`.nt[data-i="${i}"]`)?.classList.add(ok ? 'y' : 'n'); body.querySelector(`.nt[data-i="${q.answer}"]`)?.classList.add('y'); body.querySelectorAll('[data-o]').forEach((b) => (b.disabled = true)); };
      el.onclick = (e) => { const n = e.target.closest('[role=button]'); if (n) hit(n.dataset.i); };
      el.onkeydown = (e) => { const n = e.target.closest('[role=button]'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hit(n.dataset.i); } };
      body.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => hit(q.options[+b.dataset.o].key)));
    }
    /* 逐格填和弦 */
    function slots(q, body, settle) {
      const fill = [q.given, ...Array(q.slots - 1).fill(null)];
      let at = 1, over = false;
      const text = (k) => q.options.find((o) => o.key === k)?.label || '';
      body.innerHTML = `<div class="ear-slots">${fill.map((v, n) => `<button type="button" data-s="${n}"${n ? '' : ' disabled'} aria-label="第 ${n + 1} 个和弦"></button>`).join('')}</div><div class="ear-opts tight">${q.options.map((o, n) => `<button type="button" data-o="${n}" disabled>${o.label}</button>`).join('')}</div><div class="ear-row"><button type="button" class="ear-main ear-send" data-lock="1" disabled>核对</button></div>`;
      const sync = () => { body.querySelectorAll('[data-s]').forEach((b, n) => { b.innerHTML = text(fill[n]) || '?'; b.setAttribute('aria-pressed', String(n === at && !over)); }); body.querySelector('.ear-send').disabled = over || fill.some((v) => !v); };
      body.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { at = +b.dataset.s; sync(); }));
      body.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => { if (over) return; fill[at] = q.options[+b.dataset.o].key; const empty = fill.findIndex((v) => !v); at = empty > 0 ? empty : Math.min(at + 1, q.slots - 1); sync(); }));
      body.querySelector('.ear-send').onclick = () => {
        over = true; sync(); body.querySelectorAll('[data-o]').forEach((b) => (b.disabled = true));
        const right = fill.filter((v, n) => v === q.list[n]).length, ok = right === q.slots;
        body.querySelectorAll('[data-s]').forEach((b, n) => { b.disabled = true; b.classList.add(fill[n] === q.list[n] ? 'y' : 'n'); });
        settle(ok, fill.join(), { title: ok ? '四个都对' : `对了 ${right - 1} / 3` });
      };
      sync();
    }
    /* 听写 */
    function dictation(q, body, settle) {
      const mel = q.dictate, fill = Array(q.sung.length).fill(null); fill[0] = q.sung[0].step;
      let at = 1, over = false;
      body.innerHTML = `<div class="ear-show big"></div><div class="ear-pad">${[1, 2, 3, 4, 5, 6, 7].map((d) => `<button type="button" data-k="${d - 1}" disabled>${d}<small>${S.SOLFA[d - 1]}</small></button>`).join('')}</div>
        <div class="ear-row"><button type="button" data-oct="7">高八度</button><button type="button" data-oct="-7">低八度</button><button type="button" data-del>退一格</button><button type="button" class="ear-play" data-try>${icon('play')}<span>听我填的</span></button><button type="button" class="ear-main ear-send" data-lock="1" disabled>核对</button></div>`;
      const shown = (o) => {
        const m = S.melody(mel.key, mel.meter, mel.notes.map((n) => { if (n.rest) return n; const j = q.sung.indexOf(n), v = fill[j]; return v == null ? { ...mel.make(4, { d: n.d }), empty: true } : mel.make(v, { d: n.d }); }));
        const idx = q.sung.map((n) => n.i);
        return (o.jianpu ? S.numbers : S.staff)(m, { ...o, clickable: !over, ghost: (n) => n.empty, labels: (n) => (n.rest ? '' : n.empty ? '?' : S.degName(n)), state: (n) => { const j = idx.indexOf(n.i); return over ? (fill[j] === q.sung[j]?.step ? 'y' : 'n') : j === at ? 'cur' : ''; } });
      };
      const p = { el: body.querySelector('.ear-show'), fn: shown }; painters.push(p);
      const sync = () => { draw(p); body.querySelector('.ear-send').disabled = over || fill.some((v) => v == null); };
      p.el.onclick = (e) => { const n = e.target.closest('[role=button]'); if (!n || over) return; const j = q.sung.findIndex((x) => x.i === +n.dataset.i); if (j > 0) { at = j; sync(); } };
      body.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
        if (over || at >= fill.length) return;
        const near = fill[at - 1] ?? 0, d = +b.dataset.k;
        fill[at] = [-7, 0, 7].map((o) => d + o).filter((v) => v >= -2 && v <= 9).reduce((a, c) => (Math.abs(c - near) < Math.abs(a - near) ? c : a));
        const empty = fill.findIndex((v) => v == null); at = fill[at + 1] === undefined ? (empty > 0 ? empty : at) : at + 1; sync();
      }));
      const prev = () => (fill[at] == null ? Math.max(1, at - 1) : at);
      body.querySelectorAll('[data-oct]').forEach((b) => (b.onclick = () => { if (over) return; const j = prev(), v = fill[j] + +b.dataset.oct; if (fill[j] != null && v >= -7 && v <= 14) { fill[j] = v; sync(); } }));
      body.querySelector('[data-del]').onclick = () => { if (over) return; at = prev(); fill[at] = null; sync(); };
      const t = body.querySelector('[data-try]'); t.onclick = () => toggle(t, () => sound(q.play(fill), { btn: t }));
      body.querySelector('.ear-send').onclick = () => {
        over = true; const right = fill.filter((v, n) => v === q.sung[n].step).length, ok = right === fill.length;
        sync(); body.querySelectorAll('button').forEach((b) => (b.disabled = true));
        settle(ok, null, { title: ok ? '全部写对' : `写对 ${right} / ${fill.length} 个音`, mine: ok ? null : () => q.play(fill) });
      };
      sync();
    }

    /* 视唱 */
    function songs() {
      const names = ['级进与五度', '小跳、附点与弱起', '小调、切分与八六拍', '变化音与大跳'];
      host.innerHTML = `${back()}<div class="ear-head"><h2>视唱曲目</h2><p>先看谱默唱，再开口，最后听示范核对。音高按自己舒服的八度唱。</p></div>` + names.map((t, i) => `<section class="ear-group"><h3>${['一', '二', '三', '四'][i]}　${t}</h3><div class="ear-list">${EarTunes.filter((x) => x.level === i + 1).map((x) => `<button type="button" data-t="${x.id}"><b>${x.title}</b><span>${x.from}　1 = ${S.key(x.key).label}　${x.meter}</span><em>${sung[x.id] ? '唱过' : ''}</em></button>`).join('')}</div></section>`).join('');
      wireBack(); all('[data-t]').forEach((b) => (b.onclick = () => go('sing.' + b.dataset.t)));
    }
    function singTune(id) {
      const t = EarTunes.find((x) => x.id === id), list = EarTunes, n = list.indexOf(t);
      return singer({ id, title: t.title, from: t.from, tip: t.tip, bpm: t.bpm, mel: S.parse(t.code, S.key(t.key), t.meter), nav: [list[n - 1], list[n + 1]] });
    }
    function singNew() {
      const level = levels.sing || 1, f = Q.fresh(level);
      return singer({ title: '随机新谱', from: '现场生成', tip: '先找主音，再看首尾与最高点。', bpm: f.bpm, mel: f.mel, fresh: level });
    }
    function singer(o) {
      const { mel } = o, lastNote = mel.notes.filter((n) => !n.rest).at(-1), minor = lastNote.deg === 6;
      const H = compact ? 'h3' : 'h2';
      host.innerHTML = `${o.fresh ? back() : back('视唱曲目')}<div class="ear-head"><${H}>${o.title}</${H}><p>${esc(o.from)}　1 = ${mel.key.label}　${mel.meter}　${minor ? '小调，以 6 为主音' : '以 1 为主音'}</p></div>
        ${o.fresh ? `<div class="ear-levels" role="group" aria-label="难度">${LV.map((t, i) => `<button type="button" data-lv="${i + 1}" aria-pressed="${o.fresh === i + 1}"><b>${t}</b><small>${['级进为主', '小跳与调号', '大跳与密集节奏'][i]}</small></button>`).join('')}</div>` : ''}
        ${settings()}<div class="ear-alert" role="alert"></div><p class="ear-hint">${o.tip}</p><div class="ear-show big"></div>
        <div class="ear-row">${playBtn('给主音与主和弦')}<button type="button" class="ear-play ear-main" data-go>${icon('play')}<span>节拍器，我来唱</span></button><button type="button" class="ear-play" data-demo>${icon('play')}<span>听示范</span></button></div>
        <div class="ear-row ear-opt"><label><input type="checkbox" data-c="labels"${cfg.labels ? ' checked' : ''}> 显示唱名</label><label><input type="checkbox" data-c="drone"${cfg.drone ? ' checked' : ''}> 垫主音</label><label><input type="checkbox" data-c="mic"> 开麦核对音高</label></div>
        <p class="ear-hint" data-mic-note hidden>戴耳机更准，以免麦克风录进节拍器。声音只在本页分析，不录音，也不上传。唱低八度或高八度都算对。</p>
        <div class="ear-roll" hidden></div><div class="ear-after" aria-live="polite"></div>
        <div class="ear-row ear-foot">${o.fresh ? '<button type="button" class="ear-main" data-more>换一条</button>' : (o.nav || []).map((t, i) => (t ? `<button type="button" data-t="${t.id}">${i ? '下一条' : '上一条'}　${t.title}</button>` : '')).join('')}</div>`;
      const label = (n) => { if (!cfg.labels || n.rest) return ''; return S.SOLFA[n.deg - 1] + (n.acc > 0 ? '♯' : n.acc < 0 ? '♭' : ''); };
      let verdict = null;
      const show = paint('.ear-show', (w) => (w.jianpu ? S.numbers : S.staff)(mel, { ...w, labels: cfg.labels || verdict ? (n) => verdict?.[n.i] ?? label(n) : null }));
      const redraw = () => painters.forEach(draw);
      wireBack(o.fresh ? '' : 'sing');
      all('[data-lv]').forEach((b) => (b.onclick = () => { levels.sing = +b.dataset.lv; save(); view(singNew); }));
      all('[data-t]').forEach((b) => (b.onclick = () => go('sing.' + b.dataset.t)));
      if ($('[data-more]')) $('[data-more]').onclick = () => view(singNew);
      const tonic = (oct = 0) => S.tone(mel.key, minor ? 6 : 1, 0, minor ? oct - 1 : oct).midi;
      const [a, go1, demo] = [$('.ear-row .ear-play'), $('[data-go]'), $('[data-demo]')];
      a.onclick = () => toggle(a, () => sound([...Q.harmonize(mel.key, minor ? ['i', 'V-', 'i'] : ['I', 'V', 'I']).flatMap((c, i) => c.map((n) => ({ at: i * 0.75, dur: i === 2 ? 1.1 : 0.7, midi: n.midi, vel: 0.5 }))), { at: 2.8, dur: 1.4, midi: tonic(), vel: 0.9 }, { at: 4.4, dur: 1.2, midi: mel.notes.find((n) => !n.rest).midi, vel: 0.9 }], { btn: a }));
      demo.onclick = () => toggle(demo, () => { const s = Q.sing(mel, { bpm: o.bpm, count: true, clicks: true }); sound(s.events, { btn: demo, marks: s.marks, on: show }); });
      all('[data-c]').forEach((c) => (c.onchange = () => { if (c.dataset.c === 'mic') { $('[data-mic-note]').hidden = !c.checked; return; } cfg[c.dataset.c] = c.checked; save(); verdict = null; redraw(); }));
      let closeMic = null;
      go1.onclick = () => toggle(go1, async () => {
        const s = Q.sing(mel, { bpm: o.bpm, count: true, clicks: true }), mic = $('[data-c="mic"]').checked;
        const events = s.events.filter((e) => e.click);
        if (cfg.drone) for (let t = 0; t < s.total; t += 2.6) events.push({ at: t, dur: Math.min(2.6, s.total - t), midi: tonic(-1), vel: 0.28 });
        const track = []; verdict = null; $('.ear-after').innerHTML = ''; redraw();
        if (mic) {
          try { closeMic = await R.listen((m) => { const t = R.now(); if (t != null && m != null) track.push([t * speed(), m]); }); }
          catch { $('.ear-alert').textContent = '没有取得麦克风权限。可以不开麦，唱完再听示范核对。'; $('[data-c="mic"]').checked = false; }
        }
        const roll = $('.ear-roll'); roll.hidden = !closeMic;
        const timer = closeMic && setInterval(() => (roll.innerHTML = pianoRoll(s, track, roll.clientWidth)), 120);
        await sound(events, {
          btn: go1, marks: s.marks, on: show, end: (done) => {
            clearInterval(timer);
            if (closeMic) { closeMic(); closeMic = null; roll.innerHTML = pianoRoll(s, track, roll.clientWidth); if (done) judge(s, track); }
            else if (done) $('.ear-after').innerHTML = '<p class="ear-why">唱完了。听一遍示范，留意首音、最高音和长音有没有偏。</p>';
            if (done && o.id) { sung[o.id] = Date.now(); save(); }
          }
        });
      });
      // 逐音取中段音高的中位数，与谱面比较，八度归并。
      function judge(s, track) {
        const fold = (d) => d - 12 * Math.round(d / 12), med = (v) => v.sort((x, y) => x - y)[v.length >> 1];
        verdict = {}; let ok = 0, count = 0; const off = [];
        for (const m of s.marks) {
          if (m.n.rest) continue; count++;
          const len = m.b - m.a, v = track.filter(([t]) => t > m.a + len * 0.22 + 0.05 && t < m.b + 0.03).map(([, x]) => fold(x - m.n.midi));
          if (v.length < 3) { verdict[m.i] = '·'; continue; }
          const d = med(v); off.push(d);
          verdict[m.i] = Math.abs(d) <= 0.5 ? '✓' : d > 0 ? '↑' : '↓'; if (Math.abs(d) <= 0.5) ok++;
        }
        const mean = off.length ? med([...off]) : 0;
        $('.ear-after').innerHTML = `<div class="ear-verdict ${ok === count ? 'y' : ''}"><b>${ok} / ${count} 个音在半个半音以内</b></div><p class="ear-why">✓ 准　↑ 偏高　↓ 偏低　· 没听清。${!off.length ? '麦克风几乎没有收到声音，检查设备后再试。' : Math.abs(mean) > 0.18 ? `整体偏${mean > 0 ? '高' : '低'}约 ${Math.round(Math.abs(mean) * 100)} 音分，先重听主音。` : '整体音高稳定。'}</p>`;
        redraw();
      }
      return () => { closeMic?.(); };
    }
    function pianoRoll(s, track, width) {
      const W = Math.max(width || 320, 260), H = 150, ms = s.marks.filter((m) => !m.n.rest).map((m) => m.n.midi), lo = Math.min(...ms) - 2, hi = Math.max(...ms) + 2;
      const x = (t) => (t / s.total) * W, y = (m) => H - 6 - ((m - lo) / (hi - lo)) * (H - 12);
      const bars = s.marks.filter((m) => !m.n.rest).map((m) => `<rect x="${x(m.a).toFixed(1)}" y="${(y(m.n.midi) - 5).toFixed(1)}" width="${(x(m.b) - x(m.a) - 2).toFixed(1)}" height="10" rx="2"/>`).join('');
      const dots = track.map(([t, m]) => { const hit = s.marks.find((k) => t >= k.a && t < k.b && !k.n.rest); if (!hit) return ''; const v = m - 12 * Math.round((m - hit.n.midi) / 12); return v < lo || v > hi ? '' : `<circle cx="${x(t).toFixed(1)}" cy="${y(v).toFixed(1)}" r="1.9"/>`; }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="方条是谱面音高，圆点是唱出的音高"><g class="tg">${bars}</g><g class="vo">${dots}</g></svg><small>方条是谱面，圆点是你的声音</small>`;
    }

    /* 看谱打拍 */
    function beat() {
      const level = compact ? levels.beat || opts.level || 1 : levels.beat || 1, b = Q.beat(level), H = compact ? 'h3' : 'h2';
      host.innerHTML = `${back()}<div class="ear-head"><${H}>看谱打拍</${H}><p>预备一小节后，每个音点一下。可用空格键，也可点按下方大键。</p></div>
        <div class="ear-levels" role="group" aria-label="难度">${['四分、八分与二分', '附点、切分与休止', '十六分与八六拍'].map((t, i) => `<button type="button" data-lv="${i + 1}" aria-pressed="${level === i + 1}"><b>${LV[i]}</b><small>${t}</small></button>`).join('')}</div>${settings()}<div class="ear-alert" role="alert"></div>
        <div class="ear-show big"></div><div class="ear-row"><button type="button" class="ear-play ear-main" data-go>${icon('play')}<span>开始</span></button><button type="button" class="ear-play" data-demo>${icon('play')}<span>听示范</span></button><button type="button" data-more>换一条</button></div>
        <button type="button" class="ear-tap" aria-label="打拍">点这里打拍</button><div class="ear-after" aria-live="polite"></div>`;
      wireBack();
      let verdict = null, taps = null, s = null;
      const show = paint('.ear-show', (w) => S.staff(b.mel, { ...w, line: true, alt: '节奏谱', labels: (n) => verdict?.[n.i] || ' ' }));
      all('[data-lv]').forEach((x) => (x.onclick = () => { levels.beat = +x.dataset.lv; save(); view(beat); }));
      $('[data-more]').onclick = () => view(beat);
      const [st, demo, tap] = [$('[data-go]'), $('[data-demo]'), $('.ear-tap')];
      demo.onclick = () => toggle(demo, () => { const d = Q.sing(b.mel, { bpm: b.bpm, count: true, clicks: true }); sound(d.events, { btn: demo, marks: d.marks, on: show }); });
      const hit = () => { const t = R.now(); if (taps && t != null) { taps.push(t * speed()); tap.classList.add('on'); setTimeout(() => tap.classList.remove('on'), 90); } };
      st.onclick = () => toggle(st, () => {
        s = Q.sing(b.mel, { bpm: b.bpm, count: true, clicks: true }); taps = []; verdict = null; $('.ear-after').innerHTML = ''; draw(painters[0]);
        sound(s.events.filter((e) => e.click), { btn: st, marks: s.marks, on: show, end: (done) => { const got = taps; taps = null; if (done) judge(got); } });
        tap.focus({ preventScroll: true });
      });
      tap.onpointerdown = (e) => { e.preventDefault(); hit(); };
      const key = (e) => { if (e.key === ' ' && !e.repeat && taps) { e.preventDefault(); hit(); } };
      document.addEventListener('keydown', key);
      function judge(got) {
        const marks = s.marks.filter((m) => !m.n.rest), near = Math.min(...s.marks.map((m) => m.b - m.a)), lim = Math.min(0.13, near * 0.42) * speed(), used = new Set(), offs = [];
        got = got.filter((t) => t > s.start - 0.3);
        const pair = (bias) => marks.map((m) => { let best = -1; got.forEach((t, i) => { if (!used.has(i) && Math.abs(t - bias - m.a) < near * 0.5 + 0.02 && (best < 0 || Math.abs(t - bias - m.a) < Math.abs(got[best] - bias - m.a))) best = i; }); if (best >= 0) used.add(best); return best < 0 ? null : got[best] - m.a; });
        for (const v of pair(0)) if (v != null) offs.push(v);
        const mid = offs.length ? [...offs].sort((x, y) => x - y)[offs.length >> 1] : 0, bias = Math.max(-0.12, Math.min(0.12, mid));
        used.clear(); const res = pair(bias); let ok = 0; verdict = {};
        marks.forEach((m, i) => { const d = res[i] == null ? null : res[i] - bias; verdict[m.i] = d == null ? '漏' : Math.abs(d) <= lim ? '✓' : d < 0 ? '早' : '晚'; if (verdict[m.i] === '✓') ok++; });
        const extra = got.length - used.size;
        record('beat', level, ok === marks.length && !extra, null, '');
        $('.ear-after').innerHTML = `<div class="ear-verdict ${ok === marks.length && !extra ? 'y' : ''}"><b>${ok} / ${marks.length} 个音落准</b></div><p class="ear-why">${extra > 0 ? `多点了 ${extra} 下。` : ''}${!got.length ? '没有收到点按。' : Math.abs(bias) > 0.03 ? `整体${bias > 0 ? '偏晚' : '偏早'}约 ${Math.round(Math.abs(bias) * 1000)} 毫秒，其中可能含设备延迟，已扣除后判定。` : '整体与节拍器对齐。'}</p>`;
        draw(painters[0]);
      }
      return () => document.removeEventListener('keydown', key);
    }

    open(opts.only || opts.sub || '');
    return () => { alive = false; R.stop(); closeView?.(); ro.disconnect(); };
  }
  Object.assign(R, { mount, LESSONS: {
    A01: ['rhythm', 1], A02: ['beat', 1], A03: ['rhythm', 3], A04: ['beat', 2], A05: ['dictation', 1], A06: ['interval', 2], A07: ['scale', 2], A08: ['degree', 2], A09: ['chord', 2], A10: ['inversion', 2], A11: ['progression', 1], A12: ['cadence', 2],
    B01: ['chord', 2], B02: ['chord', 3], B03: ['inversion', 2], B04: ['cadence', 2], B05: ['progression', 2], B06: ['inversion', 3], B07: ['progression', 3], B08: ['cadence', 3], B09: ['degree', 3], B10: ['diff', 2], B11: ['pick', 2], B12: ['dictation', 2],
    C05: ['sing.s04', 1], C06: ['sing.s07', 1], C07: ['sing.s09', 1], C08: ['sing.new', 1]
  } });
  /* 课程内的折叠练习，展开后才载入。 */
  R.lesson = (id, ctx) => {
    const link = R.LESSONS[id]; if (!link) return null;
    const [only, level] = link, name = only === 'beat' ? '看谱打拍' : only.startsWith('sing') ? '视唱' : Q.TYPES[only].title;
    const box = document.createElement('details'); box.className = 'ear-lesson'; box.id = 'ear-practice';
    box.innerHTML = `<summary>练一练　${name}</summary><div></div><a class="ear-all" href="${ctx.home || '#ear'}">到练耳房做更多练习</a>`;
    let off = null;
    box.ontoggle = () => { if (box.open && !off) off = mount(box.children[1], { ...ctx, only, level, count: 5 }); else if (!box.open) R.stop(); };
    box.close_ = () => off?.();
    return box;
  };
})();
