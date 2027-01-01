/* Readers with choice exercises keep earlier written responses in
   state.answers for reading and export. */
window.createWorldStudy = function (ctx) {
  'use strict';
  const {D,E,main,state,persist,lesson,current,tally}=ctx;
  const records=state.picks??={};
  const guide=D.guide?window.createPlayGuide(ctx):null;
  const code=i=>String.fromCharCode(65+i);
  const letters=a=>a.map(code).join('、');
  const phrase=s=>guide?E(s).replace(/\d+(?:,\d{3})*(?:\.\d+)?\s?(?:万元|款|年|名|层|次|个|步|张|包|秒|页|格|拍|条|分|人|%)/g,'<span class="play-unit">$&</span>'):
    E(s).replace(/一级调研员|领导分工|市政府驻区|广西壮族自治区/g,'<span class="rank-title">$&</span>');
  const missed=(q,a)=>q.options.flatMap(([,right],i)=>right&&!a.includes(i)?[i]:[]);
  const wrong=(q,a)=>a.filter(i=>!q.options[i][1]);
  const missingLabel=q=>(guide||D.project==='P16')&&q.options.filter(o=>o[1]).length===1?'正解':'漏选';
  const result=(q,a)=>[wrong(q,a).length?'误选 '+letters(wrong(q,a)):'',missed(q,a).length?missingLabel(q)+' '+letters(missed(q,a)):''].filter(Boolean).join('，')||'选择正确';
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
        const tag=!submitted?'':checked?(right?'选对':'误选'):right?missingLabel(q):'已排除';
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
    const view={...ctx,focus:l?.id||'',tab,id,allAnswered:complete(l)};
    if(guide)guide.extend(view);
    else window.folioExtension?.(view);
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
  return {block,recap,summary,has,mount,...guide};
};


;
/* Ludotone: keep exercise state independent of demonstrations and source checks. */
window.createPlayGuide = function(ctx) {
  'use strict';
  const {D,L,E,main,state,current,render,persist}=ctx;
  const find=s=>main.querySelector(s);
  const list=s=>Array.from(main.querySelectorAll(s));
  let route='', source=null, leaf=null, temporary='';
  // Each portal click can open a fresh tab. Only write the fields changed
  // in this tab, keeping the picks map that the question controls reference.
  let snapshot=structuredClone(state);
  const maps=new Set(['notes','answers','done','marked','modes','picks']);
  function store(storage){
    const latest=JSON.parse(localStorage.getItem(storage)||'{}')||{};
    for(const [field,other] of Object.entries(latest)){
      if(maps.has(field)&&other&&typeof other==='object'){
        const records=state[field]??={};
        for(const [id,value] of Object.entries(other)){
          if(JSON.stringify(records[id])===JSON.stringify(snapshot[field]?.[id]))records[id]=value;
        }
      }else if(field!=='last'&&state[field]===snapshot[field])state[field]=other;
    }
    localStorage.setItem(storage,JSON.stringify(state));
    snapshot=structuredClone(state);
  }
  // A direct link to a demonstration or ranking needs reflow, even for a
  // reader who usually prefers the printed page. Keep that preference intact.
  function mode(l){
    if(route!==current())temporary='';
    if(temporary)return temporary;
    if(/^lesson\/[^/]+\/(?:demo|rank-)/.test(current()))return 'text';
    return state.modes?.[l.id]||'text';
  }

  function progress(){
    const host=find('.front .intro');
    if(!host||find('.play-progress'))return;
    let completed=0;
    const review=[],pending=[];
    for(const l of L){
      const rows=state.picks?.[l.id]||[];
      const questions=D.choices[l.id];
      if(questions.every((q,i)=>rows[i]?.submitted))completed++;
      if(questions.some((q,i)=>rows[i]?.submitted&&q.options.some(([,right],j)=>right!==rows[i].submitted.includes(j))))review.push(l);
      else if(questions.some((q,i)=>!rows[i]?.submitted))pending.push(l);
    }
    const links=review.map(l=>`<a href="#lesson/${l.id}/quiz">${l.id}　${E(l.title)}</a>`);
    if(pending.length)links.push(`<a href="#lesson/${pending[0].id}/quiz">下一份自测　${pending[0].id} →</a>`);
    host.insertAdjacentHTML('beforeend',`<p class="play-note">随课自测只需点选。${D.project==='P21'?'榜单沿用讲义中的日期和统计口径。':'示范和讲义中的动手练习均可跳过。'}</p>
      <details class="play-progress"><summary>已答 ${completed} / ${L.length} 课　·　待订正 ${review.length} 课</summary>
      ${links.join('')||'<p>全部自测已答对。可从笔记页回看选择。</p>'}</details>`);
  }

  main.addEventListener('click',e=>{
    if(source&&e.target.closest('.play-source button:is([data-do=plus],[data-do=minus],[data-do=fit])')){
      requestAnimationFrame(()=>find('.play-line')?.scrollIntoView({block:'center',inline:'center'}));
    }
    const a=e.target.closest('a[href^="#page/"]');
    if(!a || current().startsWith('page/') || current()==='pages' || e.ctrlKey || e.metaKey)return;
    leaf={from:current(),y:window.scrollY};
  },true);
  function extend(view){
    const changed=route!==current();
    if(changed){source=null;temporary=''}
    route=current();
    if(view.focus){
      const modes=find('.lesson .modes');
      if(D.project!=='P21'&&!find('.play-hint')){
        const note=D.project==='P19'?'看图即可自测，拿牌和录像均可跳过。':'只需点选即可自测，无需拧魔方或计时。';
        modes.insertAdjacentHTML('afterend',`<p class="play-hint">${note}</p>`);
      }
      for(const title of list('.bodytext h3')){
        if(title.textContent==='课堂讨论')title.textContent='课堂讨论 · 选读';
      }
    }
    window.folioExtension?.({...view,playNavigated:changed});
    if(view.tab==='home')progress();

    if(view.tab==='page'&&leaf){
      const label=leaf.from.startsWith('lesson/')?'回到刚才的课文':'回到刚才的内容';
      find('.leafpage .between')?.insertAdjacentHTML('beforebegin',
        `<a class="play-back" href="#${E(leaf.from)}">← ${label}</a>`);
    }else if(changed&&leaf){
      if(leaf.from===current())window.scrollTo(0,leaf.y);
      leaf=null;
    }
  }
  return {mode,extend,store};
};

;
/* Game guide. The three snapshots are read from the local handout, never fetched live. */
(() => {
  'use strict';
  const catalogue = {
    annual: {label:'年度榜', lesson:'I01'},
    apple: {label:'苹果快照', lesson:'I02'},
    theme: {label:'二游专题', lesson:'I03'}
  };
  const types = Object.keys(catalogue);
  const groupData = [
    ['annualOnly','仅年度',199.8,['光与夜之恋','无限暖暖']],
    ['common','共有',232.8,['王者荣耀','第五人格','原神']],
    ['appleOnly','仅快照',265.8,['星布谷地','逆战：未来']]
  ];
  const alias = new Map(['王者荣耀','燕云十六声','恋与深空'].map(name=>['云·'+name,name]));
  const view = {active:'',all:false};
  const address = (id,key) => '#lesson/'+id+'/rank-'+key;
  const route = r => address(catalogue[r.type].lesson,r.id);
  const $ = (root,s) => root.querySelector(s);
  let index;

  // Read both columns in rank order. Match their original y-coordinates by name,
  // not rank number (the page-reference column contains the same numbers).
  function buildIndex(P) {
    const rows = [], works = new Map();
    for (const page of P.slice(36,42)) {
      const type = page.n<=38 ? 'annual' : page.n<=40 ? 'apple' : 'theme';
      for (const [,text] of page.flow) {
        if (!/^\d+　/.test(text)) continue;
        const cells=text.split('　');
        const parts=type==='theme'?[cells]:[cells.slice(0,3),cells.slice(3)];
        for (const row of parts) {
          const rank=Number(row[0]), name=row[1], play=Number(row.at(-1));
          const title=alias.get(name)||name;
          const entry={id:type+'-'+rank,type,name,title,rank,play,page:page.n,
            y:rank};
          if (type==='theme') {
            [entry.original,entry.amount,entry.action]=row.slice(2,5);
          }
          rows.push(entry);
          if (!works.has(title)) works.set(title,{title,play,annual:[],apple:[],theme:[]});
          works.get(title)[type].push(entry);
        }
      }
    }
    rows.sort((a,b)=>types.indexOf(a.type)-types.indexOf(b.type)||a.rank-b.rank);
    const groups={annualOnly:[],common:[],appleOnly:[]};
    for (const work of works.values()) {
      const annual=work.annual.length, apple=work.apple.length;
      if (!annual&&!apple) continue; // The thematic list is a separate publication.
      groups[annual ? (apple?'common':'annualOnly') : 'appleOnly'].push(work);
    }
    for (const [id,,,examples] of groupData) {
      const sortKey=w=>examples.includes(w.title)?examples.indexOf(w.title):
        examples.length+(w.annual[0]||w.apple[0]).rank;
      groups[id].sort((a,b)=>sortKey(a)-sortKey(b));
    }
    return {rows,works,groups};
  }

  window.folioExtension = function({E,P,main,focus,tab,current,playNavigated,allAnswered}) {
    index??=buildIndex(P);
    const {rows,works,groups}=index;
    const special=current().split('/')[2]||'';
    const target=special.startsWith('rank-')?special.slice(5):'';
    const incoming=playNavigated && target;
    const lessonFor=r=>address(P[r.play-1].lesson,'play-'+r.id);
    const badge=(r,full=false)=>`<a class="rk-link" href="${route(r)}" data-rank-ref="${r.id}">${full?catalogue[r.type].label+' ':''}${alias.has(r.name)?'云端 ':''}第 ${r.rank} 名</a>`;
    const original=()=>'';
    const locator=(key,page,y)=>`data-rank-row="${key}" data-rank-page="${page}" data-rank-y="${y}"`;
    const goTo=el=>{
      if (!el) return;
      el.scrollIntoView({block:'start'});
      el.tabIndex=-1;
      el.focus({preventScroll:true});
    };

    function rails() {
      return `<nav class="rk-links" aria-label="三榜与对读">
        <a href="#rankings" ${tab==='rankings'?'aria-current="page"':''}>三榜对读</a>
        ${types.map(t=>`<a href="#lesson/${catalogue[t].lesson}" ${focus===catalogue[t].lesson?'aria-current="page"':''}>${catalogue[t].label}</a>`).join('')}
        <a href="#lesson/I04" ${focus==='I04'?'aria-current="page"':''}>合并两榜</a></nav>`;
    }
    function scope() {
      return `<div class="rk-head"><b>年度榜</b><b>苹果快照</b></div>
        <div class="rk-pair">
          <div><span>统计时间</span>2025 年全年</div><div><span>统计时间</span>2026年12月30日<br>北京时间 02:16</div>
          <div><span>渠道与来源</span>17173 刊载 [M1]<br>渠道覆盖未披露</div><div><span>渠道与来源</span>App Store [M2]<br>中国区，不含安卓</div>
          <div><span>统计单位</span>按估算流水排序<br>100 款作品</div><div><span>统计单位</span>按客户端排 100 位<br>合并后 97 款作品</div>
        </div>`;
    }
    function topicCard() {
      return `<section class="rk-note"><h2>二游专题 · 另计</h2>
        <p>《游戏日报》国区榜 [M4] 从 30 款中筛出 20 款。统计 2025 年移动端预估收入，含云游戏，不含国内安卓渠道。金额按万元取整。</p>
        <p>例如《无期迷途》原榜第 18，筛选后排第 11。这里换了范围，时间没变。</p>
        <a href="#lesson/I03/rank-theme-11">核对两个名次 →</a></section>`;
    }
    function cloudTable() {
      const paired=[...alias.values()].map(t=>works.get(t));
      return `<section class="rk-cloud"><h3>100 个位置，为什么是 97 款？</h3>
        <p>三个云客户端与常规版同时上榜。按作品合并时各少计一次，原来的榜位仍可核对。</p>
        <div class="rk-cloudrow"><span>同一作品</span><span>常规版</span><span>云客户端</span></div>
        ${paired.map(w=>`<div class="rk-cloudrow"><a href="${lessonFor(w.apple[0])}">${E(w.title)}</a>
          ${w.apple.map(r=>`<a href="${route(r)}">第 ${r.rank} 名</a>`).join('')}</div>`).join('')}
        </section>`;
    }
    function example(w) {
      return `<div class="rk-example"><strong>${E(w.title)}</strong>
        ${['annual','apple'].map(type=>`<div>${w[type].length?w[type].map(r=>badge(r)).join(''):'未入此榜'}</div>`).join('')}</div>`;
    }
    function groupPanel(root) {
      const panel=$(root,'.rk-results'),group=groupData.find(([k])=>k===view.active);
      root.querySelectorAll('[data-rank-group]').forEach(b=>{
        b.setAttribute('aria-expanded',String(b.dataset.rankGroup===view.active));
      });
      panel.hidden=!group;
      if (!group) {panel.innerHTML='';return}
      const [id,label,,examples]=group, list=groups[id];
      panel.innerHTML=`<div class="rk-group-title"><strong>${label} · ${list.length} 款</strong>
        <button type="button" data-rk-collapse>收起</button></div>
        ${list.slice(0,examples.length).map(example).join('')}
        <details class="rk-more" ${view.all?'open':''}>
          <summary>余下 ${list.length-examples.length} 款及对应名次</summary>
          ${list.slice(examples.length).map(example).join('')}
        </details>`;
      const more=$(panel,'.rk-more');
      more.ontoggle=()=>{if(more.isConnected)view.all=more.open};
    }
    function comparison() {
      return `<section class="rk-compare" aria-label="年度榜与苹果快照的统计范围">
        ${scope()}
        <p class="rk-hint">按作品去重 · 点数字核对作品和原榜名次</p>
        <div class="rk-counts">${groupData.map(([id,label,y])=>`<div ${locator(id,43,y)}>
          <button type="button" data-rank-group="${id}" aria-expanded="false" aria-controls="rk-results">
            <span>${label}</span><strong>${groups[id].length}</strong></button>
          ${tab==='lesson'?original(label):''}</div>`).join('')}</div>
        <div class="rk-results" id="rk-results" hidden></div></section>`;
    }
    function activate(root) {
      if (incoming&&groups[incoming]){view.active=incoming;view.all=false}
      groupPanel(root);
      root.onclick=e=>{
        const button=e.target.closest('[data-rank-group], [data-rk-collapse]');
        if (!button)return;
        const id=button.dataset.rankGroup, previous=view.active;
        view.active=id&&id!==previous?id:'';
        view.all=false;
        groupPanel(root);
        const selected=$(root,`[data-rank-group="${id||previous}"]`);
        selected.focus({preventScroll:true});
        if (view.active && $(root,'.rk-results').getBoundingClientRect().top>innerHeight*.58)
          $(root,'.rk-counts').scrollIntoView({block:'start'});
      };
    }
    function rankingHub(){
      document.title='三榜对读 · 游戏类型与作品导读 · 游谱';
      main.innerHTML=`<article class="reading rk-guide"><div class="between fine"><a href="#home">←　返回游戏分类</a><a href="#page/36">查讲义 · 第 36 页 ↗</a></div>
        <h1>三榜对读</h1><p class="lead">先看统计范围。年度流水、某一刻的榜位和筛选后的收入，回答的是三个问题。</p>
        ${rails()}${comparison()}
        <p>同一款作品在两份榜的位置不同，不能直接解释为涨跌。对比名次前，先核对时间、渠道和产品。</p>
        <a class="primary" href="#lesson/I04/quiz">试一题 · 合并两榜 →</a>
        ${topicCard()}${cloudTable()}
        <p class="fine">保留讲义所载榜单与时间，后续榜位可能变化。<a href="#page/46">查资料索引 ↗</a></p>
        </article>`;
      activate($(main,'.rk-compare'));
    }
    function rankList(page){
      const items=rows.filter(r=>r.page===page.n);
      const type=items[0].type;
      const subject=type==='theme';
      const range=items[0].rank+'–'+items.at(-1).rank;
      const step=subject?5:10;
      const jump=items.filter((r,i)=>i%step===0).map(r=>
        `<button data-rank-jump="${r.id}">${r.rank}–${r.rank+step-1}</button>`).join('');
      const head=type==='apple'?'2026年12月30日 02:16 · 北京时间':subject?
        '2025 年 · 移动端预估收入 · 万元':'2025 年全年 · 第三方流水估算 · 按作品';
      const half=subject?10:50, other=items[0].rank===1?half+1:1;
      const intro=subject?page.flow.filter(([k,t])=>k==='p'&&!/^名次/.test(t)&&!/^\d+　/.test(t)).slice(0,page.n===41?2:1).map(([,t])=>`<p>${E(t)}</p>`).join(''):'';
      const notes=subject?page.flow.slice(page.n===41?13:12).map(([k,t])=>{
        if (k==='small') return '<p class="fine">数据来源　《游戏日报》原榜（点点数据）。金额按万元取整。</p>';
        const tag=k==='h'||t.endsWith('？')?'h3':'p';
        return `<${tag}>${E(t.replace('试给两款游戏各加一个玩法标签，再说出你的依据。','前者侧重即时动作，后者还要考虑回合中的站位。'))}</${tag}>`;
      }).join(''):'';
      return `${intro}<section class="rk-sheet" aria-label="${catalogue[type].label}第 ${range} 名">
        <div class="rk-band">
          <div><strong>${catalogue[type].label}　${range} 名</strong>
            <button data-rank-jump="${type}-${other}">${other===1?'↑':'↓'} ${other}–${other+half-1} 名</button>
          </div>
          <span>${head}</span>
        </div>
        <nav class="rk-skip" aria-label="按名次定位">${jump}</nav>
        <ol class="rk-rows" start="${items[0].rank}">${items.map(r=>{
          const work=works.get(r.title);
          const pair=type==='apple'&&work.apple.length>1? work.apple.find(x=>x!==r):null;
          const number=`<span class="rk-number">${r.rank}</span>`;
          const side=subject?'':`data-rank-side="${(r.rank-1)%50<25?'left':'right'}"`;
          return `<li ${locator(r.id,r.page,r.y)} ${side}>${number}<div>
            <strong class="rk-name">${E(r.name)}</strong>
            ${subject?`<div class="rk-amount"><span>原榜第 ${r.original} 名</span><b>${r.amount} 万元</b></div>
              <div class="rk-trait">${E(r.action)}</div>`:''}
            ${pair?`<div><a class="rk-sibling" href="${route(pair)}">${alias.has(pair.name)?'云客户端':'常规版'}第 ${pair.rank} 名 →</a></div>`:''}
            </div><div class="rk-row-actions"><a href="${lessonFor(r)}" aria-label="${E(r.title)} · 第 ${r.play} 页玩法">玩法 ${r.play}</a>
            ${original(catalogue[type].label+'第 '+r.rank+' 名 '+r.name)}</div></li>`;
        }).join('')}</ol></section>${notes}`;
    }
    function compareExamples(page) {
      const pairs=[
        [5,6,['暗区突围','无畏契约：源能行动']],
        [7,8,['开心消消乐','梦幻花园']],
        [9,10,['梦幻西游手游','梦幻西游：再续前缘']]
      ];
      return `<p class="rk-hint">点击作品回看玩法。只凭两份榜的名次，不能判断涨跌。</p>${pairs.map(([head,body,names],i)=>
        `<section class="rk-cases" ${locator('pair-'+i,43,[319.8,449.8,579.8][i])} data-rank-height="90">
          <h3>${E(page.flow[head][1])}</h3>
          <div class="rk-pair">${names.map(name=>{
            const w=works.get(name), r=w.apple[0];
            return `<a href="${lessonFor(r)}"><b>${E(name)}</b><span>苹果第 ${r.rank} 名</span><span>玩法 ${r.play} 页 →</span></a>`;
          }).join('')}</div>
          <p>${E(page.flow[body][1].replace('第9 和第79','第 9 和第 79'))}</p>${original(page.flow[head][1])}
        </section>`).join('')}
        <h3>${E(page.flow[11][1])}</h3><p>${E(page.flow[12][1])}</p>`;
    }
    function rankingPage(body,page){
      body.classList.add('rk-guide');
      if(page.n===36){
        body.innerHTML=`${rails()}<p>${E(page.flow[0][1])}</p>
          <section>${scope()}</section>${cloudTable()}
          <p>100 款年度榜作品与 97 款快照作品中有 68 款重合。按作品比较时，各保留一次。<a href="#lesson/I04/rank-common">对照三组作品 →</a></p>
          <h3>名次差能说明上涨吗？</h3>
          <p>《三角洲行动》在年榜第 5，苹果快照第 4。渠道和时间不同，判断升降还需同一份榜单在可比时点的两次记录。</p>
          <p>下方「玩法」回到玩法专题，作品名下的榜位可返回原行。两榜及二游专题沿用讲义数据，页内索引列出作品详情和来源链接。</p>`;
      }else if(page.n===43){
        body.innerHTML=comparison()+compareExamples(page)+rails();
        activate($(body,'.rk-compare'));
      }else{
        const intro=page.n===39?rails()+cloudTable():page.n===41?rails():'';
        body.innerHTML=intro+rankList(page);
        body.onclick=e=>{
          const jump=e.target.closest('[data-rank-jump]');
          if (jump) {
            const name=jump.dataset.rankJump;
            const goal=jump.closest('.rk-band')?$(main,`[data-rank-row="${name}"]`)?.closest('.rk-sheet'):
              $(body,`[data-rank-row="${name}"]`);
            goTo(goal);
          }
        };
      }
    }

    // Short titles and their subtitles were split across the five columns in
    // the printed page. Retain the actual column membership in reflow mode.
    function primer(body,page){
      const rows=page.flow;
      if (page.n===3) {
        const h=rows[2][1].split('　');
        body.innerHTML=`<p>${E(rows[0][1])}</p><h3>${E(rows[1][1])}</h3>
          <dl class="rk-axes" aria-label="${E(h[2])}">${rows.slice(3,7).map(([,line])=>{
            const [axis,ask,example]=line.split('　');
            return `<div><dt>${E(axis)}</dt><dd><b>${E(ask)}</b>${E(example)}</dd></div>`;
          }).join('')}</dl>
          <h3>${E(rows[7][1])}</h3><p>${E(rows[8][1])}</p>
          <h3>${E(rows[9][1])}</h3><p>两人共开一辆车，一人控制方向，一人控制油门。他们还算对手吗？</p>`;
        return;
      }

      const sections=rows.flatMap((r,i)=>r[0]==='h'?[i]:[]);
      body.innerHTML=`<p>${E(rows[0][1])}</p>`+sections.map((start,n)=>{
        const names=page.examples[n];
        return `<h3>${E(rows[start][1])}</h3><p>${E(rows[start+1][1])}</p>
          <ul class="rk-names">${names.map(name=>`<li>${E(name)}</li>`).join('')}</ul>`;
      }).join('')+`<h3>${E(rows.at(-2)[1])}</h3><p>${E(rows.at(-1)[1])}</p>`;
    }

    function gameLinks(body,page) {
      const games=body.querySelectorAll('.game');
      const labels=body.querySelectorAll(':scope>p');
      for(const label of labels)if(/^(代表游戏|游戏与模式).*　/.test(label.textContent)){
        const title=document.createElement('h3');
        title.textContent=label.textContent.split('　')[1];
        label.replaceWith(title);
      }
      for (const [i,game] of games.entries()) {
        const title=$(game,'b');
        if (page.n===35) {
          const mode=['召唤师峡谷','王者峡谷','攻防回合','一对一格斗','汽车足球'][i];
          if (mode&&title.textContent.endsWith(mode)) {
            title.textContent=title.textContent.slice(0,-mode.length);
            title.insertAdjacentHTML('afterend',`<span class="rk-mode">${mode}</span>`);
          }
          continue;
        }
        const name=title.textContent.split(/年榜|苹果|二游/)[0].trim();
        const w=works.get(name);
        if (!w||w.play!==page.n) continue;
        const records=types.flatMap(k=>w[k]);
        title.textContent=w.title;
        game.dataset.playTitle=w.title;
        title.insertAdjacentHTML('afterend',`<div class="rk-badges">${records.map(r=>badge(r,true)).join('')}</div>`);
      }
    }

    function feedback(){
      const extra=$(main,'#reading-extra');
      if (!extra) return;
      const links={
        I01:['对照两款射击游戏',[['annual-5','三角洲行动 · 第 5 名'],['annual-55','暗区突围 · 第 55 名']]],
        I02:['同一款作品，两条记录',[['apple-1','常规版 · 第 1 名'],['apple-62','云客户端 · 第 62 名']]],
        I03:['专题榜的原名次和估算金额',[['theme-11','无期迷途 · 第 11 名'],['theme-1','前两项的金额']]],
        I04:['核对三组作品',[['annualOnly','仅年度 32'],['common','共有 68'],['appleOnly','仅快照 29']]]
      };
      if(!allAnswered||!links[focus]){extra.replaceChildren();return}
      const [label,items]=links[focus];
      extra.innerHTML=`<nav class="rk-feedback" aria-label="${label}"><b>${label}</b>
        ${items.map(([key,text])=>`<a href="${address(focus,key)}">${text} ↑</a>`).join('')}</nav>`;
      // A learner may submit while already on the linked row's fragment.
      extra.onclick=e=>{
        const link=e.target.closest('a');
        if (!link || link.hash!==location.hash) return;
        if (!$(main,'.bodytext')) $(main,'.modes [data-do=text]').click();
        const comp=$(main,'.rk-compare');
        if (comp&&groups[target]){
          view.active=target;
          view.all=false;
          groupPanel(comp);
        }
        if ($(main,'.bodytext')) {
          e.preventDefault();
          goTo(Array.from(main.querySelectorAll('[data-rank-row]')).find(el=>el.dataset.rankRow===target));
        }
      };
    }

    if(tab==='rankings'){rankingHub();return}
    if(tab!=='lesson'||!focus)return;
    if(focus.startsWith('I')) $(main,'.lesson h1').classList.add('rk-lesson-title');
    const bodies=Array.from(main.querySelectorAll('.passage .bodytext'));
    for (const body of bodies) {
      if (body.dataset.rkReady) continue;
      body.dataset.rkReady='1';
      const n=Number($(body.closest('.passage'),'.where a').hash.split('/')[1]);
      const page=P[n-1];
      if (n>=36&&n<=43)rankingPage(body,page);
      else if(n>=3&&n<=5)primer(body,page);
      else gameLinks(body,page);
    }
    feedback();
    if(!incoming)return;
    const row=Array.from(main.querySelectorAll('[data-rank-row]')).find(el=>el.dataset.rankRow===incoming);
    if(row) {
      row.classList.add('rk-selected');
      goTo(row);
    } else if (incoming.startsWith('play-')){
      const key=incoming.slice(5);
      const game=Array.from(main.querySelectorAll('[data-rank-ref]')).find(el=>el.dataset.rankRef===key)?.closest('.game');
      if (game) {
        game.classList.add('rk-selected');
        goTo(game);
      }
    }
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
function persist(){
 try {
   if(study?.store)study.store(storage);
   else localStorage.setItem(storage,JSON.stringify(state));
 }catch{fail()}
}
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
  <div class="sidenote"><a href="#${D.guide||'page/'+D.start}">${D.action}　↗</a><a href="#pages">整册页目　${P.length} 页</a></div>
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
