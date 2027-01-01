/* Only the two geography handbooks include this script. Keep the original
   text responses in state.answers for reading and export. */
window.createWorldStudy = function (ctx) {
  'use strict';
  const {D,E,main,state,persist,lesson,current,tally}=ctx;
  const records=state.picks??={};
  const code=i=>String.fromCharCode(65+i);
  const letters=a=>a.map(code).join('、');
  const phrase=s=>E(s).replace(/一级调研员|领导分工|市政府驻区|广西壮族自治区/g,'<span class="rank-title">$&</span>');
  const missed=(q,a)=>q.options.flatMap(([,right],i)=>right&&!a.includes(i)?[i]:[]);
  const wrong=(q,a)=>a.filter(i=>!q.options[i][1]);
  const result=(q,a)=>[wrong(q,a).length?'误选 '+letters(wrong(q,a)):'',missed(q,a).length?'漏选 '+letters(missed(q,a)):''].filter(Boolean).join('，')||'选择正确';
  const empty=()=>({draft:[],submitted:null,first:null});
  const get=(l,i)=>records[l.id]?.[i]||empty();
  const has=l=>D.choices[l.id].some((q,i)=>get(l,i).first||get(l,i).draft.length);
  const complete=l=>!!l&&D.choices[l.id].every((q,i)=>get(l,i).submitted);
  const save=(l,i,data)=>{
    (records[l.id]??=[])[i]=data;
    persist();
  };
  function summary(l){
    return D.choices[l.id].flatMap((q,i)=>{
      const {draft,submitted,first}=get(l,i);
      if(!first&&!draft.length)return [];
      return [q.prompt,...(first?['初选 '+letters(first)]:[]),submitted?
        '本次 '+letters(submitted)+'　'+result(q,submitted):draft.length?'待提交 '+letters(draft):'待重选'];
    });
  }
  function recap(l){
    return has(l)?`<a class="pick-recap" href="#lesson/${l.id}/quiz">回到自测　↗</a><p>${summary(l).map(E).join('<br>')}</p>`:'';
  }
  function card(l,i){
    const qs=D.choices[l.id],q=qs[i],{draft,submitted,first}=get(l,i);
    const multi=q.options.filter(a=>a[1]).length>1,name='pick-'+l.id+'-'+i;
    const verdict=submitted?result(q,submitted):'';
    const showAll=verdict==='选择正确';
    return `<section class="pick-card" data-qi="${i}" aria-labelledby="${name}" tabindex="-1">
      <div class="pick-top"><span>${multi?'多选':'单选'}　${i+1} / ${qs.length}</span>${first?'<span>初选 '+letters(first)+'</span>':''}</div>
      <h2 id="${name}">${phrase(q.prompt)}</h2>
      <div class="pick-set" role="group" aria-labelledby="${name}">${q.options.map(([text,right,why],j)=>{
        const checked=draft.includes(j);
        const tag=!submitted?'':checked?(right?'选对':'误选'):right?'漏选':'已排除';
        const explain=submitted&&(showAll||checked||right);
        return `<div class="pick-item${submitted&&(checked!==right)?' review':''}">
          <label><input type="${multi?'checkbox':'radio'}" name="${name}" value="${j}" ${checked?'checked':''} ${submitted?'disabled':''}>
          <span><b>${code(j)}.</b> ${phrase(text)}</span></label>
          ${explain?`<div class="pick-why"><b>${tag}</b>　${phrase(why)}</div>`:''}</div>`;
      }).join('')}</div>
      <div class="pick-actions">${submitted?
        `<strong role="status">${verdict}</strong><button data-retry="${i}">重新选择</button>`:
        `<button class="primary" data-grade="${i}" ${draft.length?'':'disabled'}>提交选择</button><span class="fine">${multi?'可选多项':'只选一项'}</span>`}</div>
    </section>`;
  }
  function block(l){
    const reveal=complete(l);
    return `<section class="study" id="exercise" tabindex="-1" aria-label="随课自测">
      <div class="pick-top"><span class="idline">随课自测　/　${l.id}</span><a href="#lesson/${l.id}" data-read>回看课文 ↑</a></div>
      ${D.choices[l.id].map((q,i)=>card(l,i)).join('')}
      <div id="reading-extra"></div>
      <details class="solution" ${reveal?'open':'hidden'}><summary>本课解读</summary><p>${E(l.answer)}</p></details>
      <details class="pick-notes"><summary>个人笔记 · 可选${state.notes[l.id]?'　已记录':''}</summary>
      ${state.answers[l.id]?'<p class="fine">旧版回答 · '+E(l.question)+'</p><p>'+E(state.answers[l.id])+'</p>':''}
      <label class="memo">本课笔记<textarea data-field="notes" rows="3">${E(state.notes[l.id])}</textarea></label></details>
      <div class="between"><button data-do="done" aria-pressed="${!!state.done[l.id]}" class="primary">${state.done[l.id]?'已学完　✓':'标记学完'}</button><span class="fine" id="saved" aria-live="polite">${tally()} / ${ctx.L.length} 课</span></div>
    </section>`;
  }
  function extend(){
    const [tab,id]=current().split('/');
    const l=tab==='lesson'?lesson.get(id):null;
    window.folioExtension?.({...ctx,focus:l?.id||'',tab,id,allAnswered:complete(l)});
  }
  function mount(reset){
    extend();
    const block=main.querySelector('#exercise');
    if(!block)return;
    const l=lesson.get(current().split('/')[1]);
    const openQuiz=reset&&current().split('/')[2]==='quiz';
    if(openQuiz){
      block.scrollIntoView({block:'start'});
      block.focus({preventScroll:true});
    }
    block.querySelector('[data-read]').onclick=e=>{
      if(e.currentTarget.hash===location.hash){e.preventDefault();main.querySelector('.modes').scrollIntoView()}
    };
    block.onchange=e=>{
      const parent=e.target.closest('.pick-card');
      if(!parent||!e.target.matches('input'))return;
      const i=+parent.dataset.qi,old=get(l,i);
      if(old.submitted)return;
      const draft=[...parent.querySelectorAll('input:checked')].map(el=>+el.value);
      save(l,i,{...old,draft});
      parent.querySelector('[data-grade]').disabled=!draft.length;
    };
    block.onclick=e=>{
      const button=e.target.closest('[data-grade],[data-retry]');
      if(!button)return;
      const item=button.closest('.pick-card'),i=+item.dataset.qi;
      const {draft,first}=get(l,i),retry=button.hasAttribute('data-retry');
      if(!retry&&!draft.length)return;
      save(l,i,retry?{...empty(),first}:{draft,submitted:draft.slice(),first:first||draft.slice()});
      item.outerHTML=card(l,i);
      const key=block.querySelector('.solution');
      key.hidden=!complete(l);
      key.open=!key.hidden;
      extend();
      const changed=block.querySelector('[data-qi="'+i+'"]');
      changed.focus({preventScroll:true});
      (i?changed:block).scrollIntoView({block:'start'});
    };
  }
  return {block,recap,summary,has,mount};
};


;
/* 世谱 P18. Each pair identifies the block in that lesson's original page.flow,
   followed by the rows to quote when it is a table. Source codes point into
   the printed index, pp. 37–43. No network lookup or new learner record. */
(() => {
  'use strict';
  const excerpts = {
    A01: [['同一人的称谓', 0], ['文件另列的分工', 2], 'C12 A04'],
    A02: [['名片可见', 0], ['规格与个人级别', 1, 2, 5], 'A12 A13'],
    A03: [['个人级别区间', 1, 7, 8], ['最低对应职级', 5], 'A05 A04'],
    A04: [['三类名称', 1, 7], ['同一数字', 5], 'A06 A05'],
    A05: [['职级与职务', 1, 1, 2], ['级别与调档', 1, 3, 4], 'A04 A05 A07'],
    A06: [['补贴与差旅', 1, 2, 5], ['工作与授权', 0], 'A04 A05'],
    B01: [['代码与组织', 1, 4, 5], ['选举与派出', 3], 'A12 A10 C05'],
    B02: [['广州与深圳', 5], ['同类城市的市长', 1, 2], 'C01 C02'],
    B03: [['两个市教育局', 1, 5, 6], ['县教育局', 1, 8], 'C07 C08 C10'],
    C01: [['全国代表大会', 1, 1], ['中央全会', 1, 3, 5], 'B01 B02 B08'],
    C02: [['运转与业务', 1, 1, 2], ['承办与派出', 1, 3, 4], 'B03 B18'],
    C03: [['财经领域', 1, 3], ['科技与审计领域', 1, 6, 8], 'B17 B18'],
    C04: [['副书记的两种情形', 2, 4, 5], ['酝酿与决策', 4], 'B04'],
    C05: [['机关党委', 1, 4], ['盐城案例的原称谓', 4], 'B07 C12'],
    D01: [['两种会议', 2], ['列席与成员资格', 3], 'A11 B19'],
    D02: [['人社部门', 1, 13], ['公务员与编制', 3], 'B17 B19'],
    D03: [['卫生健康部门', 1, 9], ['医疗服务、支付与准入', 3], 'B19 B20 F10'],
    D04: [['单列的特设机构', 0], ['改革后的调整', 2, 3], 'B18 B19 E17'],
    D05: [['管理部门', 1, 6, 7], ['加挂牌子', 2], 'B20 B19'],
    D06: [['两家研究机构', 0], ['总局下设机构', 5, 1, 2, 3], 'B19 F04'],
    D07: [['统一领导与业务关系', 5, 1, 2], ['派出与授权', 5, 3], 'C10 C15'],
    E01: [['合署与加挂', 1, 1, 3], ['归口管理', 1, 4], 'B08 B17'],
    E02: [['选举与任命', 1, 2], ['决定代理', 1, 3], 'A10 B04'],
    E03: [['公示时点', 0], ['现任与拟议事项', 1, 3], 'C13 A04'],
    F01: [['税务总局的副职', 3], ['医保局与内设司', 4], 'F02 F10'],
    F02: [['汇编的用途', 0], ['领导名录的括注', 4], 'C16 D01'],
    F03: [['委员会与办公室', 0], ['分工与级别', 5], 'B16 D07'],
    F04: [['两种名称', 1, 1], ['两份汇编', 3, 4], 'B16 C16 C17'],
    G01: [['表内计数', 0], ['任命中的兼任', 3], 'B19 D10'],
    G02: [['人民银行行长', 3], ['审计长与国资委主任', 5], 'A11 B19'],
    G03: [['两署的副职', 3], ['信访局的领导关系', 5], 'F16 B18 C16'],
    G04: [['国家局对照表', 1, 15], ['专门规定', 3], 'B20 G11'],
    G05: [['学术称号', 6], ['聘任与岗位', 4, 1, 2], 'A09 B19'],
    G06: [['级别括注', 5], ['保留待遇', 1, 4], 'D16 D13']
  };

  // The twelve longer tables offer two rows at a time, without losing the original.
  const initialRows = {
    A03:[7,8], A04:[7,11], B02:[2,3], F01:[1,2], F02:[4,2], F03:[7,12],
    F04:[1,5], G01:[1,2], G02:[13,14], G03:[1,11], G04:[15,12], G05:[1,3]
  };
  // Phrase boundaries keep titles and rank names intact on narrow phones.
  const titleEndings = {
    A01:'还会是一级调研员', A02:'要拆成哪六个问题', A03:'与个人级别', A04:'怎样横向对照',
    A05:'晋级和调档', A06:'会改变哪些待遇', B01:'与实际政府层次', B02:'职务层次为什么可能不同',
    B03:'怎样查机构规格', C01:'产生方式与职责', C02:'四种类型', C03:'委员会的日常工作',
    C04:'谁主持什么工作', C05:'机关党委怎样区分', D01:'与所属机构', D02:'职责分工（一）',
    D03:'职责分工（二）', D04:'与直属机构', D05:'分别由谁管理', D06:'和派出机构',
    D07:'怎样分工', E01:'和归口管理', E02:'到依法任职', E03:'拟任和兼任',
    F01:'正职与一般副职', F02:'正副职', F03:'两个工委的正副职', F04:'两块牌子怎样对读',
    G01:'前十三个组成部门', G02:'与国资委', G03:'两种常见规格', G04:'专门兼任安排',
    G05:'七家直属事业单位', G06:'保留待遇怎样区分'
  };
  function splitHeading({main,focus,E}) {
    const heading=main.querySelector('.lesson h1');
    const end=titleEndings[focus],title=heading?.textContent;
    if (!heading || heading.hasAttribute('data-wrapped') || !end || !title.endsWith(end)) return;
    const text=E(end).replace('一级调研员','<span class="rank-title">一级调研员</span>');
    heading.innerHTML='<span>'+E(title.slice(0,-end.length))+'</span><span>'+text+'</span>';
    heading.dataset.wrapped='';
  }
  let backTo = null;
  const views = new Map();
  const narrow = matchMedia('(max-width:650px)');
  // A rotation follows the available width until the reader chooses a view.
  narrow.onchange=()=>document.querySelector('.p18-align')?.dispatchEvent(new Event('p18-width'));
  let references;
  function getSources(P) {
    if (!references) {
      references = new Map();
      for (const p of P.slice(36,43)) {
        for (const [url, label] of p.links) {
          if (typeof url !== 'string' || !/^https?:\/\//.test(url)) continue;
          const match = label.match(/^([A-G]\d{2})\s+(.+)/);
          if (match) references.set(match[1], {page:p.n, title:match[2], url});
        }
      }
    }
    return references;
  }

  function citation(E, code, ref) {
    return `<li><span><strong>[${code}]</strong> ${E(ref.title)}</span>
      <div><a href="#page/${ref.page}" data-p18-link="${code}">索引第 ${ref.page} 页</a>
      <a href="${E(ref.url)}" target="_blank" rel="noopener noreferrer">联网看原文 ↗</a></div></li>`;
  }

  function extract(E, [heading, index, ...rows], page) {
    const [kind, block] = page.flow[index];
    let parts;
    if (kind === 'table') {
      parts = rows.map(i => `<dl>${block[i].map((text,c) =>
        `<dt>${E(block[0][c].replace('（名称可点击）',''))}</dt><dd>${E(text)}</dd>`
      ).join('')}</dl>`);
    } else {
      parts = [index,...rows].map(i => `<p>${E(page.flow[i][1])}</p>`);
    }
    return `<section class="p18-quote"><h3>${E(heading)}</h3>${parts.join('')}</section>`;
  }

  function reveal({E, P, main, focus, lesson, allAnswered}, page) {
    const node = main.querySelector('#reading-extra');
    if (!allAnswered) {
      node.replaceChildren();
      return;
    }
    if (node.firstElementChild) return;
    const [left, right, codes] = excerpts[focus];
    const index = getSources(P);
    const refs = codes.split(' ').map(k=>citation(E,k,index.get(k))).join('');
    const first = focus === 'A01';
    const period = {
      A01:'盐城市教育局 · 2026 年 1 月 [C12]',
      C05:'盐城分工案例 · 2026 年 1 月 [C12]',
      D04:'按讲义所列 2023 年改革前后对读 [B18]',
      E03:'任前公示 · 2024 年 9 月 22 日 [C13]',
      G01:'兼任实例 · 2023 年 3 月 [D10]',
      G06:'两份历史材料 · 2013 年 4 月 [D16] 与 2019 年 [D13]'
    }[focus];
    node.innerHTML = `<details class="p18-proof" open>
      <summary>资料摘录<span>讲义第 ${page.n} 页</span></summary>
      ${period ? `<p class="p18-date">${period}</p>` : ''}
      ${first ? `<div class="p18-filter" role="group" aria-label="比较材料范围">
        <button type="button" data-period="both" aria-pressed="true">有同期分工</button>
        <button type="button" data-period="bio" aria-pressed="false">仅有简介</button>
      </div>` : ''}
      <div class="p18-pair">${extract(E,left,page)}${extract(E,right,page)}</div>
      <div class="p18-origin"><strong>查资料编号</strong><ul>${refs}</ul></div>
      <p class="fine">手册据 2026 年 12 月可查资料编写。核对其他年份的情况，请查当时的文件。</p>
    </details>`;
    if (!first) return;
    // Comparison is optional. It does not touch either answer, the first pick or completion.
    const pair = node.querySelector('.p18-pair');
    const intro=pair.firstElementChild;
    const fullIntro=intro.innerHTML;
    const bio=lesson.get(focus).question.match(/“([^”]+)”/)?.[1];
    const box = pair.lastElementChild;
    const original = box.innerHTML;
    box.setAttribute('aria-live','polite');
    for (const b of node.querySelectorAll('[data-period]')) {
      b.onclick = () => {
        for (const option of node.querySelectorAll('[data-period]'))
          option.setAttribute('aria-pressed', String(option===b));
        intro.innerHTML = b.dataset.period === 'bio' && bio ?
          '<h3>仅看简介</h3><p>'+E(bio)+'</p>' : fullIntro;
        box.innerHTML = b.dataset.period === 'both' ? original :
          '<h3>分管范围 · 待核</h3><p>—　缺少同期分工</p><p>简介只有职务和职级。谁分管监督与审计处，应留空。不能拿另一个时期的名单补上。</p>';
      };
    }
  }

  function alignRows({E, main, focus}, page) {
    const preset = initialRows[focus];
    if (!preset) return;
    const wrap = main.querySelector('.passage .tablewrap');
    if (!wrap || wrap.dataset.paired) return;
    const rows = page.flow.find(([kind])=>kind==='table')[1];
    const view = views.get(focus) || {pair:preset.slice(), active:null};
    views.set(focus,view);
    wrap.dataset.paired='1';
    wrap.id = 'p18-table';
    const panel = document.createElement('section');
    panel.className = 'p18-align';
    panel.setAttribute('aria-label','按同一字段比较原表中的两行');
    wrap.before(panel);
    const choices = rows.slice(1).map((row,i) =>
      `<option value="${i+1}">${E(row[0])}</option>`).join('');
    panel.innerHTML = `<div class="p18-filter" role="group" aria-label="表格显示方式">
        <button type="button" data-table="pair" aria-controls="p18-fields">两行对读</button>
        <button type="button" data-table="whole" aria-controls="p18-table">完整表格</button>
        <span class="fine">共 ${rows.length-1} 行</span>
      </div>
      <div id="p18-fields">
        <div class="p18-select">${['甲','乙'].map(tag=>`<label>${tag}<select aria-label="${tag}行">${choices}</select></label>`).join('')}</div>
        <div class="p18-grid" aria-live="polite"></div>
      </div>`;
    const fields = panel.querySelector('#p18-fields');
    const selects = [...panel.querySelectorAll('select')];
    const toggles = panel.querySelectorAll('[data-table]');
    function paint() {
      const active = view.active ?? narrow.matches;
      for (const b of toggles)
        b.setAttribute('aria-pressed',String((b.dataset.table==='pair')===active));
      for (const [i,el] of selects.entries()) el.value=String(view.pair[i]);
      fields.hidden = !active;
      wrap.hidden = active;
      fields.querySelector('.p18-grid').innerHTML = rows[0].map((label,col)=>
        `<div class="p18-field"><strong>${E(label)}</strong>
          ${view.pair.map((key,i)=>`<div><span>${i?'乙':'甲'}</span>${E(rows[key][col])}</div>`).join('')}
        </div>`).join('');
    }
    toggles.forEach(b=>b.onclick=()=>{
      view.active = b.dataset.table==='pair';
      paint();
    });
    selects.forEach((el,i)=>el.onchange=()=>{
      const selected = Number(el.value);
      view.active=true;
      // A duplicate choice swaps the rows instead of comparing a row with itself.
      if (selected===view.pair[1-i]) view.pair.reverse();
      else view.pair[i]=selected;
      paint();
    });
    panel.addEventListener('p18-width',paint);
    paint();
  }

  function restoreIndex(ctx) {
    const {main,tab,id,current} = ctx;
    const origin = backTo;
    if (!origin) return;
    if (tab==='page' && origin.page===current()) {
      const head = main.querySelector('.leafpage .between');
      if (!head) return;
      const jump = document.createElement('a');
      jump.href = '#'+origin.route;
      jump.className = 'p18-return';
      jump.textContent = '← 返回 '+origin.lesson+(origin.source==='caption'?' 首表':' 自测');
      head.prepend(jump);
      const code=origin.source==='caption' ? 'C12' : origin.source;
      const record=getSources(ctx.P).get(code);
      if (record) {
        const note=document.createElement('div');
        note.className='p18-match';
        const label=document.createElement('strong');
        label.textContent='['+code+'] '+record.title;
        const site=document.createElement('a');
        site.href=record.url;
        site.target='_blank';
        site.rel='noopener noreferrer';
        site.textContent='联网看原文 ↗';
        note.append(label,site);
        head.after(note);
        for (const hot of main.querySelectorAll('.paper .hot')) {
          if (hot.getAttribute('href')===record.url) hot.classList.add('p18-highlight');
        }
      }
      return;
    }
    backTo = null;
    if (id!==origin.lesson || current()!==origin.route) return;
    // Mount may first focus the beginning of the quiz. Return to its actual link.
    requestAnimationFrame(()=>{
      if (current()!==origin.route) return;
      const link=main.querySelector('[data-p18-link="'+origin.source+'"]');
      if (!link) return;
      if (origin.bio) main.querySelector('[data-period="bio"]')?.click();
      link.scrollIntoView({block:'center'});
      link.focus({preventScroll:true});
    });
  }

  function initPage(ctx, page) {
    const {main,focus,P}=ctx;
    const body = main.querySelector('.bodytext');
    if (!body || body.dataset.p18) return;
    body.dataset.p18 = focus;
    // Match link labels by the destinations printed in the book's own index.
    const index = getSources(P);
    const byURL = new Map(Array.from(index, ([code,ref])=>[ref.url, '['+code+'] '+ref.title]));
    for (const link of main.querySelectorAll('.passage .refs a[target="_blank"]')) {
      const title = byURL.get(link.getAttribute('href'));
      if (title) link.textContent=title+' ↗';
    }
    for (const table of body.querySelectorAll('table'))
      table.dataset.columns=table.tHead.rows[0].cells.length;
    if (focus==='A01') {
      const caption = body.querySelector('.duty-source');
      if (caption) {
        caption.innerHTML=ctx.E(caption.textContent).replace(/（.*$/,t=>'<span>'+t+'</span>')+
          '<a data-p18-link="caption" href="#page/'+index.get('C12').page+'">查索引 ↗</a>';
        for (const cell of caption.closest('table').querySelectorAll('tbody td')) {
          const split=cell.textContent.match(/^(市委教育|市教育局|行政|综合管理类)(工委书记|党委书记|局长|领导职务|职级)$/);
          if (split) cell.innerHTML='<span>'+split[1]+'</span><span>'+split[2]+'</span>';
        }
      }
    }
    alignRows(ctx,page);
  }

  window.folioExtension = ctx => {
    const {D,main,tab,focus,P,lesson,current}=ctx;
    if (D.project!=='P18') return;
    if (tab==='lesson' && focus && excerpts[focus]) {
      const page=P[lesson.get(focus).pages[0]-1];
      splitHeading(ctx);
      initPage(ctx,page);
      reveal(ctx,page);
      for (const link of main.querySelectorAll('[data-p18-link]')) {
        link.onclick=e=>{
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button!==0) return;
          backTo={route:current(),page:link.hash.slice(1),lesson:focus,source:link.dataset.p18Link,
            bio:main.querySelector('[data-period="bio"]')?.getAttribute('aria-pressed')==='true'};
        };
      }
    }
    restoreIndex(ctx);
  };
})();

;
(() => {
'use strict';
const D=window.FOLIO, $=sel=>document.querySelector(sel), root=document.documentElement, main=$('#content');
const L=D.lessons,P=D.pages,lesson=new Map(L.map(l=>[l.id,l])), storage='prismind.'+D.project+'.v1',mono=root.hasAttribute('data-ink');
const E=t=>String(t??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
const N=n=>String(n).padStart(2,'0');
const lab=(n,a)=>n===a?String(n):n+'–'+a,topic=l=>'<a class="unit-link" href="#lesson/'+l.id+'">'+l.id+'　'+E(l.title)+'</a>';
const blank={last:'',done:{},marked:{},notes:{},answers:{},mode:'text',theme:'dark'};
let state=structuredClone(blank),focus='',zoom=1;
function fail(){ $('#local').textContent='浏览器未允许本地保存，请导出笔记。' }
try {state={...state,...JSON.parse(localStorage.getItem(storage)||'{}')};} catch {fail()}
function persist(){try{localStorage.setItem(storage,JSON.stringify(state))}catch{fail()}}
const current=()=>location.hash.slice(1)||'home', tally=()=>L.filter(l=>state.done[l.id]).length;
const study=D.choices?window.createWorldStudy({D,E,L,P,main,state,persist,lesson,render,current,tally}):null;
const home='../../LINZHI/KnowledgeGrove/index.html';
function theme(){root.dataset.paper=state.theme;$('#tone').textContent=state.theme==='dark'?'亮色':'暗色'}
theme();
$('#tone').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';theme();persist()};
$('#source').textContent=D.spectrum+'　/　'+D.project+' · '+P.length+' 页';
function navRow(l){
 return `<a class="lessonrow" href="#lesson/${l.id}" ${l.id===focus?'aria-current="page"':''}><span>${l.id}</span><b>${E(l.title)}</b><small>${state.marked[l.id]?'◇ ':''}${state.done[l.id]?'已学':lab(...l.pages)+' 页'}</small></a>`
}
function outline(first) {
 return D.modules.map(m=>`<details class="module" ${m.lessons.includes(first)?'open':''}>
 <summary><span>${m.id}</span><b>${E(m.title)}</b><small>${m.lessons.filter(k=>state.done[k]).length} / ${m.lessons.length}</small></summary>
 ${m.lessons.map(i=>navRow(lesson.get(i))).join('')}</details>`).join('')
}
function front(){
 let l=lesson.get(state.last)||L[0],start=state.last?'继续学习':'开始学习';
 return `<div class="front"><section class="intro"><div class="idline">${D.project}　 /　${D.english}　 /　${L.length} 课</div>
 <h1>${E(D.title)}</h1><p class="lead">${E(D.desc)}</p>
 <div class="measures"><div class="between fine">已学 ${tally()} / ${L.length} 课 <span>${D.modules.length} 个单元</span></div><progress value="${tally()}" max="${L.length}"></progress></div>
 <a class="primary" href="#lesson/${l.id}">${start}　${l.id}　→</a>
 <div class="sidenote"><a href="#page/${D.start}">${D.action}　↗</a><a href="#pages">整册页目　${P.length} 页</a></div>
 </section><section><div class="between chapterhead"><h2>课程目录</h2><button data-do="all">全部展开</button></div>${outline(l.id)}</section></div>`
}
function allpages(){
 return `<div class="reading"><div class="idline">${D.project}　 /　阅读索引</div><h1>全册页目</h1><p class="lead">${D.extra}。</p>`+
 D.sections.map(([n,title],i)=>`<details class="module" ${i===0?'open':''}><summary><span>${N(n)}</span><b>${E(title)}</b><small>${(D.sections[i+1]?.[0]||P.length+1)-n} 页</small></summary>`+
 P.slice(n-1,(D.sections[i+1]?.[0]||P.length+1)-1).map(p=>`<a class="lessonrow" href="#page/${p.n}"><span>${N(p.n)}</span><b>${E(p.title)}</b><small>${p.lesson||'查阅'}</small></a>`).join('')+'</details>').join('')+'</div>'
}
// Public diagrams are composed from labels and exercise data, not page crops.
function crop(p,_,label) {
  const link=(art)=>`<a href="#page/${p.n}" class="crop study-diagram" aria-label="${E(label||p.title)}">${art}</a>`;
  if(D.project==='P19')return focus?link(''):'';
  if(!label)return '';
  if(D.project==='P16'){
    if(p.n===5){
      const x=label.startsWith('起初')?44:162;
      return link(`<svg viewBox="0 0 211 80" aria-hidden="true" fill="none" stroke="#444">
        <path d="M0 10Q50 20 105 9T211 10 M0 70Q50 60 105 70T211 70 M4 30H65 M55 26L65 30L55 34 M143 30H205 M195 26L205 30L195 34"/>
        <path d="M85 36L95 24L122 23L129 37L107 41Z" fill="#666"/>
        <ellipse cx="${x}" cy="42" rx="16" ry="6" fill="#222"/>
        <path d="M0 53 Q86 56 106 48T211 56"/></svg>`);
    }
    const labels={
      9:['火光　 →　 器物　 →　 影子','囚徒面向洞壁，只看见影子'],
      17:['看房屋　　屋顶 ⇄ 地基','看航行　　上游 → 下游'],
      40:['必要劳动 6 小时　 ＋　 剩余劳动 6 小时　　 100%','必要劳动 4 小时　 ＋　 剩余劳动 8 小时　　 200%'],
      46:['塔夫利达省部分县　　 农户占比　　 播种面积占比','少地户　　 　　  　　 约 2/5　　 　　 约 1/8','富裕户　　 　　  　　 约 1/5　　 　　 超过一半'],
      58:['实践 → 感性认识 → 理性认识 → 回到实践','检验判断，提出新问题']
    }[p.n];
    if(labels)return link(`<svg viewBox="0 0 480 ${30+labels.length*32}" aria-hidden="true">
      ${labels.map((s,i)=>`<text text-anchor="middle" x="240" y="${34+i*32}" fill="#222" font-size="16">${s}</text>`).join('')}</svg>`);
  }
  if(D.project==='P20'){
    if(p.n===3){
      const stage=['Cross','F2L','OLL','PLL'].findIndex(key=>label.startsWith(key));
      const face=(transform,base,kind)=>{
        const marks=Array.from({length:9},(_,i)=>{
          const x=i%3,y=Math.floor(i/3);
          const done=kind==='top'?(stage===0?(x===1||y===1):stage>=2):
            stage===0?y===0&&x===1:y>0||stage===3;
          return `<rect x="${x*20}" y="${y*20}" width="20" height="20" fill="${done?base:'#bbb'}" stroke="#222"/>`;
        });
        return `<g transform="${transform}">${marks.join('')}</g>`;
      };
      return link(`<svg viewBox="0 0 140 140" aria-hidden="true">
        ${face('matrix(1 -.5 1 .5 10 40)',stage===0?'white':'#ffda26','top')}
        ${face('matrix(1 .5 0 1 10 40)','#c84c4a','left')}
        ${face('matrix(1 -.5 0 1 70 70)','#538e57','right')}</svg>`);
    }
    const id=({'小鱼 1-1':'27','小鱼 1-2':'26','三棱 1-1 · Ua':'Ua','三棱 1-2 · Ub':'Ub',
               '定向示例 · Sune':'27'})[label];
    const q=D.explorer.atlas.find(item=>item.id===id);
    if(q){
      const palette={'黄':'#ffdf57','红':'#d95548','橙':'#f19042','绿':'#42a375','蓝':'#4487b2','·':'#ddd'};
      const order=[-1,17,16,15,-1,20,0,1,2,14,19,3,4,5,13,18,6,7,8,12,-1,9,10,11,-1];
      return link(`<svg viewBox="0 0 110 110" aria-hidden="true">${order.map((v,i)=>v<0?'':`<rect x="${6+i%5*20}" y="${6+Math.floor(i/5)*20}" width="18" height="18" fill="${palette[q.tiles[v]]}" stroke="#333" rx="2"/>`).join('')}</svg>`);
    }
    return `<p class="public-step">${E(label)}</p>`;
  }
  return `<h3>${E(label)}</h3>`;
}

function flow(p){
 let html='',refs=[],seen=new Set();
 for(const [kind,value,title,text] of p.flow){
  if(kind==='table'){
    const [head,...rows]=value;
    const caption=D.project==='P18'&&p.n===3&&head[0]==='公开称谓'
      ? '<caption class="duty-source">盐城市教育局领导分工（2026 年 1 月）[C12]</caption>' : '';
    html+=`<div class="tablewrap" tabindex="0"><table>${caption}<thead><tr>${head.map(c=>'<th scope="col">'+E(c)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+E(c)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
  }else if(kind==='fig')html+=crop(p,value,title);
  else if(kind==='item')html+='<div class="game"><div><b>'+E(title)+'</b><p>'+E(text)+'</p></div></div>';
  else if(kind==='h'||/^(课堂讨论|再想一步|对读 |延伸阅读|读图|例题与练习)$/.test(value))html+='<h3>'+E(value)+'</h3>';
  else html+='<p'+(kind==='small'?' class="fine"':'')+'>'+E(value)+'</p>'
 }
 for(const [h,t] of p.links){
  if(seen.has(h))continue;seen.add(h);
  if(typeof h==='number')refs.push(`<a href="#page/${h}">第 ${h} 页 · ${E(P[h-1].title)}</a>`);
  else refs.push(`<a href="${E(h)}" rel="noopener noreferrer" target="_blank">${E(t||new URL(h).hostname)} ↗</a>`)
 }
 return `<div class="bodytext">${html}</div>`+(refs.length?' <details class="refs"><summary>页内引文与链接　'+refs.length+'</summary>'+refs.join('')+'</details>':'')
}
function bar(pos,arr,href,name){
 const a=arr[pos-1],b=arr[pos+1];
 return `<div class="turns">${a?'<a href="'+href(a)+'">←　上一'+name+'</a>':'<a href="#home">课程目录</a>'}<small>${pos+1} / ${arr.length}</small>${b?'<a href="'+href(b)+'">下一'+name+'　→</a>':'<a href="#home">返回课程</a>'}</div>`
}
function page(p){
 return `<article class="reading leafpage"><div class="between"><a href="#pages">←　全册页目</a>${p.lesson?topic(lesson.get(p.lesson)):''}</div><h1>${E(p.title)}</h1>${bar(p.n-1,P,a=>'#page/'+a.n,'页')}${flow(p).replace('<details class="refs"','<details class="refs" open')}
 ${bar(p.n-1,P,a=>'#page/'+a.n,'页')}</article>`
}
function notes(l){
 if(study)return study.block(l);
 return `<section class="study" id="exercise"><div class="idline">课后思考　 /　${l.id}</div><h2>${E(l.question)}</h2>

 <details class="solution"><summary>查看参考思路</summary><p>${E(l.answer)}</p></details>
 <label class="memo">本课笔记<textarea data-field="notes" rows="3" placeholder="记录疑问、练习结果或下次要核对的地方。">${E(state.notes[l.id])}</textarea></label>
 <div class="between"><button data-do="done" aria-pressed="${!!state.done[l.id]}" class="primary">${state.done[l.id]?'已学完　✓':'标记学完'}</button><span class="fine" id="saved" aria-live="polite">${tally()} / ${L.length} 课</span></div></section>`
}
function session(l){
 const [a,b]=l.pages;


 const links=D.links.filter(r=>r[0]===l.id);
 const title=D.project==='P18' ? E(l.title).replace('一级调研员','<span class="rank-title">一级调研员</span>') : E(l.title);
 const paged=P.slice(a-1,b).map(p=>`<section class="passage"><div class="where"><a href="#page/${p.n}">${D.project}　/　第 ${p.n} 页</a>${a!==b?' · '+E(p.title):''}</div>${flow(p)}</section>`).join('');
 const bridges=links.map(([,school,code,title,t])=>`<a class="bridge" href="${home}#${({数林:'shu',世林:'shi',哲林:'zhe',智林:'zhi',语林:'yu',艺林:'yi',音林:'yin'})[school]||school}/${encodeURIComponent(code)}"><span>${E(school.replace('林','谱'))}　${E(code)}　${E(title)} ↗</span><p>${E(t)}</p></a>`).join('');
 return `<div class="split"><aside><a class="fine" href="#home">←　返回课程目录</a>${outline(l.id)}</aside>
 <article class="lesson"><div class="between"><span class="idline">${D.project}　 /　${E(l.unit)}　 /　${l.id}</span><button data-do="mark" aria-pressed="${!!state.marked[l.id]}">${state.marked[l.id]?'◆ 已收藏':'◇ 收藏'}</button></div>
 <h1>${title}</h1><p class="lead">${E(l.summary)}</p><div class="keys">${l.keywords.map(t=>`<button data-term="${E(t)}">${E(t)}</button>`).join('')}</div>
 <div class="modes"><button data-do="practice">自测与笔记 ↓</button></div>
 ${paged}<p class="fine smallprint">${['P17','P18','P21'].includes(D.project)?'机构、区划与榜单数据沿用原稿的时间与统计口径。':''}</p>
 ${notes(l)}${bridges?'<h2>联读</h2>'+bridges:''}${bar(L.indexOf(l),L,x=>'#lesson/'+x.id,'课')}</article></div>`
}


function notebook(){
 const saved=L.filter(l=>['notes','answers','done','marked'].some(k=>state[k][l.id])||study?.has(l));
 return `<div class="reading"><div class="idline">${D.project}　 /　${tally()} 课已学</div><div class="between"><h1>学习笔记</h1><button data-do="export" ${saved.length?'':'disabled'}>导出文字</button></div>
 ${saved.map(l=>`<section class="entry">${navRow(l)}${study?.recap(l)||''}${state.answers[l.id]?'<small>'+(study?'旧版回答':'我的回答')+'</small><p>'+E(state.answers[l.id])+'</p>':''}${state.notes[l.id]?'<small>笔记</small><p>'+E(state.notes[l.id])+'</p>':''}</section>`).join('')||'<p>收藏的课程、已学标记、作答和笔记会出现在这里。</p><a class="primary" href="#home">返回课程</a>'}</div>`
}
function download(){
 const lines=[D.title+'　学习记录'];
 for(const l of L){
   if(!['notes','answers','done','marked'].some(k=>state[k][l.id])&&!study?.has(l))continue;
   lines.push('',l.id+' '+l.title+(state.done[l.id]?'　已学':'')+(state.marked[l.id]?'　已收藏':''),D.project+' 第 '+lab(...l.pages)+' 页');
   if(state.answers[l.id])lines.push(l.question,state.answers[l.id]);
   if(study?.has(l))lines.push(...study.summary(l));
   if(state.notes[l.id])lines.push('笔记',state.notes[l.id]);
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));a.download=D.title+'-学习记录.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
const norm=x=>x.toLocaleLowerCase().normalize('NFKC').replace(/\s+/g,'');
const index=P.map(p=>{
 const l=lesson.get(p.lesson),body=p.flow.flatMap(([,v,t,b])=>[v,t,b]).flat(3).join(' ');
 return {p,body,flat:norm(body),meta:norm(p.title+(l?l.id+l.title+l.keywords.join(' ')+l.question+l.summary+(D.choices?.[l.id]?.map(q=>q.prompt).join(' ')||''):''))}
});
function excerpt(body,at,size){
 // Search ignores spacing and normalises ligatures. Keep the original typography in excerpts.
 let low=0,high=body.length;
 while(low<high){
  const mid=(low+high+1)>>1;
  if(norm(body.slice(0,mid)).length<=at)low=mid;else high=mid-1;
 }
 const start=Math.max(0,low-16),end=low+Math.max(52,size+16);
 return (start?'…':'')+body.slice(start,end)+(end<body.length?'…':'');
}
function filter(){
 const key=norm($('#term').value),o=[];
 for(const {p,body,flat,meta} of index){
   const n=flat.indexOf(key),head=meta.includes(key);
   if(!key||(!head&&n<0))continue;
   const l=lesson.get(p.lesson);
   const brief=n<0&&l?l.summary:excerpt(body,Math.max(0,n),key.length);
   o.push(`<div class="result"><b>${E(p.title)}</b><p>${E(brief)}</p><div>${l?'<a href="#lesson/'+l.id+'">进入 '+l.id+' →</a>':''}<a href="#page/${p.n}">阅读第 ${p.n} 页 ↗</a></div></div>`)
 }
 $('#matches').textContent=key?'匹配 '+o.length+' 页':'共 '+P.length+' 页，可搜索正文、图例、作品名和附录。';
 $('#hits').innerHTML=o.join('');$('#hits').scrollTop=0;
}
function search(t=''){
 $('#term').value=t;filter();$('#find').showModal();$('#term').focus();$('#term').select()
}
$('#seek').onclick=()=>search();$('#term').oninput=filter;
$('#hits').onclick=e=>{if(e.target.closest('a'))$('#find').close()};
function render(reset=true){
 const [tab,id]=current().split('/');
 const l=tab==='lesson'?lesson.get(id):null,p=tab==='page'?P[Number(id)-1]:null;
 if(reset)zoom=1;
 focus=l?.id||'';
 if(l){state.last=l.id;persist()}
 document.title=(l?l.title+' · ':p?'第 '+p.n+' 页 · ':'')+D.title+' · '+D.spectrum;
 main.innerHTML=l?session(l):p?page(p):tab==='pages'?allpages():tab==='notebook'?notebook():front();
 for(const a of document.querySelectorAll('.topline nav a')){
    if(a.hash==='#'+(l?'home':p?'pages':tab))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 }
 if(reset){window.scrollTo(0,0);main.focus({preventScroll:true})}
 const list=$('.split aside'),active=$('.split aside [aria-current]');
 if(list&&active)list.scrollTop=active.offsetTop-list.clientHeight*.37;
 study?.mount(reset);
}
main.oninput=e=>{
 const k=e.target.dataset.field;if(!k||!focus)return;
 state[k][focus]=e.target.value;persist();$('#saved').textContent='已记录'
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.term){search(b.dataset.term);return}
 const op=b.dataset.do;
 if(op==='close')$('#find').close();
 if(op==='all'){
   const open=b.textContent==='全部展开';
   for(const d of document.querySelectorAll('details.module'))d.open=open;
   b.textContent=open?'收起全部':'全部展开'
 }
 if(op==='done'||op==='mark'){
   const k=op==='done'?'done':'marked';state[k][focus]=!state[k][focus];persist();
   b.setAttribute('aria-pressed',String(state[k][focus]));
   b.textContent=op==='done'?(state.done[focus]?'已学完　✓':'标记学完'):(state.marked[focus]?'◆ 已收藏':'◇ 收藏');
   $('#saved').textContent=tally()+' / '+L.length+' 课';
   const panel=$('aside'),old=panel.scrollTop;
   panel.innerHTML='<a class="fine" href="#home">←　返回课程目录</a>'+outline(focus);panel.scrollTop=old;
 }
 if(op==='practice'){
   if(study&&current().split('/')[2]!=='quiz')location.hash='lesson/'+focus+'/quiz';
   else $('#exercise').scrollIntoView({block:'start'});
 }
 if(op==='export')download()
});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!$('#find').open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('textarea,input,select')){
   e.preventDefault();search()
 }
});
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus()};
window.addEventListener('hashchange',()=>render());
render();
})();
