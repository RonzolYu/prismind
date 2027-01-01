'use strict';
(() => {
const {lessons,modules,books,connections,entry,title,practice} = window.P01;
const $ = (sel,root=document)=>root.querySelector(sel);
const $$ = (sel,root=document)=>[...root.querySelectorAll(sel)];
const dict = Object.fromEntries(lessons.map(l=>[l.id,l]));
const mods = Object.fromEntries(modules.map(m=>[m.id,m]));
const ids = lessons.map(l=>l.id), app = $('#app');
const key = 'zhilin.p01.study.v1';
let done = new Set(), memoryOnly=false, current='', last='', focusTab='', termState={module:'',type:'',text:''};
let attempts={}, exploration={swapped:false,active:'point',sample:0},writable=true;
const prompts=Object.fromEntries(lessons.flatMap(l=>[
  [l.id,l.check],...(practice.stages[l.id]||[]).map((q,i)=>[l.id+'-'+(i+1),q])
]));
function validAnswers(data){
  const records={};
  for(const [k,v] of Object.entries(data||{})){
    if(!Object.hasOwn(prompts,k)||!v||![v.first,v.last].every(i=>Number.isInteger(i)&&i>=0&&i<prompts[k].options.length))continue;
    records[k]={first:v.first,last:v.last,retry:v.retry===true};
  }
  return records;
}
const esc = x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mathMemo=new Map();
function fmt(text){
  if(mathMemo.has(text))return mathMemo.get(text);
  let from=0, html='';
  for(const m of text.matchAll(/(\$\$?)([^$]+?)\1/g)){
    html+=esc(text.slice(from,m.index));
    const display=m[1]==='$$';
    html+=`<span class="${display?'blockeq':'inlineeq'}">${katex.renderToString(m[2],{displayMode:display,strict:'ignore',trust:false,throwOnError:true})}</span>`;
    from=m.index+m[0].length;
  }
  html+=esc(text.slice(from));
  mathMemo.set(text,html);
  return html;
}
const link=(code,full=true)=>`<a class="course-link" href="#${code}">${code}${full?' '+fmt(dict[code].title):''}</a>`;

const mast=(glyph,body)=>`<section class="hero">${window.MOUNTAIN.replace('{{glyph}}',glyph)}<div>${body}</div></section>`;
const tag=t=>`<span class="tag">${esc(t)}</span>`;
const groupLinks=rows=>rows.map(x=>link(x)).join('　');
const detail=(name,content,cl='')=>`<details class="${cl}"><summary>${name}</summary>${content}</details>`;
const arr=(list,fn)=>list.map(fn).join('');
const next=set=>set.find(id=>!done.has(id))||set[0];
const count=set=>set.filter(id=>done.has(id)).length;
const meter=(set=ids)=>`<div class="progress"><span>${count(set)} / ${set.length} 课</span><div class="meter"><div style="width:${100*count(set)/set.length}%"></div></div></div>`;
const manage=`<button class="text-btn" data-do="manage">进度管理</button>`;
const footer=()=>`<footer><span>知林 · P01　数学分析与现代数学基础</span>${manage}</footer>`;
const wrap=(body,cl='')=>`<main id="main" tabindex="-1" class="wrap ${cl}">${body}${footer()}</main>`;
const chref=(id,text,cl='')=>`<a href="#${id}" class="${cl}">${text}</a>`;
const progressBar=(id='course-meter')=>`<div id="${id}">${meter()}</div>`;
function read(){
  try{
    const obj=JSON.parse(localStorage.getItem(key)||'{}');
    done=new Set(ids.filter(i=>Array.isArray(obj.done)&&obj.done.includes(i)));
    last=ids.includes(obj.last)?obj.last:'';
    attempts=validAnswers(obj.attempts);
    const view=obj.exploration;
    if(view&&['point','fixed'].includes(view.active)&&[0,1,2].includes(view.sample))
      exploration={swapped:!!view.swapped,active:view.active,sample:view.sample};
    writable=true;
  }catch{memoryOnly=true;writable=false}
}
function persist(changed){
  if(!writable)return;
  try{
    const prev=JSON.parse(localStorage.getItem(key)||'{}');
    const latest=validAnswers(prev.attempts);
    if(changed&&attempts[changed]){
      const record=attempts[changed];
      latest[changed]={...record,first:latest[changed]?.first??record.first};
    }
    attempts={...attempts,...latest};
    localStorage.setItem(key,JSON.stringify({...prev,done:[...done],last,attempts,exploration}));
    memoryOnly=false;
  }catch{memoryOnly=true}
}
let toastTimer;
function toast(s){
  const el=$('#toast');el.textContent=s;el.classList.add('visible');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3400);
}
function review(){
  const missed=Object.keys(prompts).filter(id=>attempts[id]&&attempts[id].last!==prompts[id].answer);
  if(!missed.length)return '';
  return `<details class="review"><summary>待订正 · ${missed.length} 题</summary>${arr(missed,key=>{
    const [code,part]=key.split('-');
    return chref(code+'/quiz-'+(part||'check'),code+' · '+fmt(dict[code].title)+'　'+(part?'练习 '+part:'随堂自测')+' →');
  })}</details>`;
}
function home(){
  const resume=last&&!done.has(last)?last:next(ids), complete=done.size===ids.length;
  const label=complete?'从头复习':(done.size||last?'继续学习 · '+resume:'从 A01 开始');
  return wrap(mast('∫',`<small>P01　/　数学自学系列　·　6 个模块　60 课</small>
    <h1>${title}</h1><p>从写出第一个严谨的证明，到读懂偏微分方程中的误差估计。</p>
    <div class="group">${chref(resume,label+'　→','primary')}${chref('entry','入口自测','outline')}</div>`)+
    `<div class="between rowtitle"><h2>学习路线</h2>${meter()}${manage}</div>
    ${review()}<div class="cards">${arr(modules,m=>{
      const n=count(m.lessons),id=next(m.lessons);
      return `<section class="card"><div class="between"><div class="eyebrow">模块 ${m.id}<span> / </span>${m.id==='F'?'研究衔接':'10 课'}</div><span class="glyph">${m.glyph}</span></div>
      <h2>${chref('catalog/'+m.id,m.title)}</h2><p>${m.intro}</p>${meter(m.lessons)}
      <div class="between actions">${chref(id,(n===10?'复习':n?'继续学习':'开始学习')+' · '+id+' →') }${chref('catalog/'+m.id,'目录','small-link')}</div></section>`;
    })}</div><section class="route-note"><div class="between"><h2>按目标选课</h2></div>
    ${arr([
      ['主线','证明到概率','A 全部 → B01–09 → C01–07 → D 全部 → E01–09'],
      ['选读','补充专题','B10 学习良序，C08–10 研究逼近，E10 进入有限状态链。'],
      ['研究衔接','方程与反问题','具备多元微分、线性代数与测度积分基础后进入 F。学习风险还需要 E 的概率工具。']
    ],([t,name,path])=>{const route=lessons.filter(l=>l.track===t).map(l=>l.id);return `<div class="route-row"><b>${name} <small>${route.length} 课</small></b><span>${path}</span>${chref(next(route),'进入 '+next(route)+' →')}</div>`})}
    </section>`,'home');
}
function heading(sub,h,desc){
  return `<div class="heading"><div class="eyebrow">${sub}</div><h1>${h}</h1><p>${desc}</p></div>`;
}
function catalog(){
  return wrap(heading('P01　/　60 课','课程目录','按课号顺读，或先查看问题，再决定从哪里开始。每课可直接跳转到所需先修课。')+
  `<nav class="chips">${arr(modules,m=>chref('catalog/'+m.id,m.id+' '+m.title))}</nav>`+
  arr(modules,m=>`<section class="unit" id="part-${m.id}"><div class="between"><h2>${m.id}　${m.title}</h2>${meter(m.lessons)}</div>
    <p>${m.goal}</p><p class="muted">${m.bridge}</p>
    <div class="sheet">${arr(m.lessons,id=>{const l=dict[id];return `<a class="lesson-row" href="#${id}"><i>${id}</i><b>${fmt(l.title)}</b><span>${done.has(id)?'✓ 已学':l.track==='主线'?'→':tag(l.track)}</span><div>${fmt(l.question)}</div></a>`})}</div></section>`),'listing');
}
const terms=lessons.flatMap(l=>[...l.definitions.map((d,i)=>({...d,type:'定义',id:l.id,part:'def-'+i})),{...l.theorem,type:'定理',id:l.id,part:'thm'}]);
function termPage(){
  return wrap(heading('索引　/　'+terms.length+' 条','定义与定理','按名称或内容查找。选中条目即可回到原课，查看证明、反例与练习。')+
   `<div class="filters"><input type="search" id="termKey" placeholder="例如　紧性、收敛、投影" aria-label="搜索定义与定理" value="${esc(termState.text)}">
   <select id="termModule" aria-label="模块"><option value="">全部模块</option>${arr(modules,m=>`<option value="${m.id}">${m.id}　${m.title}</option>`)}</select>
   <select id="termType" aria-label="类型"><option value="">全部类型</option><option>定义</option><option>定理</option></select></div><div id="results"></div>`,'listing');
}
function updateTerms(){
  const {text,module,type}=termState;
  const list=terms.filter(t=>t.id.startsWith(module)&&(!type||t.type===type)&&match(text,t.id,t.name,t.text,dict[t.id].title));
  $('#results').innerHTML=`<p class="hint" aria-live="polite">${list.length} 条结果</p><div class="term-list">${arr(list,t=>
    `<a class="term-item" href="#${t.id}/${t.part}"><div>${tag(t.type)} <b>${fmt(t.name)}</b></div><p>${fmt(t.text)}</p><small>${t.id}　${fmt(dict[t.id].title)} ↗</small></a>`)}</div>`;
}
const choiceId=index=>index==='check'?current:current+'-'+index;
function sentence(parts){
  return `<div class="quantified">${arr(parts,(s,i)=>`<span data-clause="${i}">${fmt(s)}</span>`)}</div>`;
}
function quiz(q,index){
  const stage=!!q.sentence,local=stage||index==='check';
  const label=stage?'选择判断':local?'随堂自测':Number(index)+1+' / '+entry.length;
  const clause=stage?q.sentence:local&&current==='A03'?
    [String.raw`$\forall x>0$`,String.raw`$\exists n\in\mathbb{N}_+$`,'$1/n<x$']:null;
  return `<div class="${stage?'decision':'quiz sheet'}" data-quiz="${index}" ${local?'id="quiz-'+index+'"':''}>
  <b>${label} · 单选</b>
  ${clause?sentence(clause):''}<p>${fmt(q.prompt)}</p>
  <div class="options">${arr(q.options,(a,i)=>`<button data-do="answer" data-index="${i}"><i>${'ABC'[i]}</i><span class="optionLabel">${fmt(a)}</span></button>`)}</div>
  <div class="why" aria-live="polite" hidden></div></div>`;
}
function entryPage(){
  return wrap(heading('起点判断　/　5 题','入口自测','点选答案即可。完成五题后，根据首次作答推荐起点。')+
   `<p class="hint">五道题用于选择学习起点，不影响已学进度。</p>${arr(entry,quiz)}<div id="advice" role="status"></div>`,'listing');
}
function revealAnswer(box,selected){
  const n=box.dataset.quiz, id=current?choiceId(n):'entry'+n;
  const q=current?prompts[id]:entry[+n],yes=selected===q.answer,letter='ABC'[selected];
  box.dataset.correct=String(yes);
  $$('.options button',box).forEach((b,i)=>{
    b.disabled=true;b.className=i===q.answer?'right':i===selected?'wrong':'';
    b.setAttribute('aria-pressed',String(i===selected));
  });
  const highlight=q.focus?.[selected]??[1,1,2][selected];
  $$('[data-clause]',box).forEach((el,i)=>el.classList.toggle('confused',!yes&&i===highlight));
  const why=$('.why',box);why.hidden=false;
  const specific=q.hints?.[selected]||practice.errors[id]?.[letter];
  const text=specific?`<p>${fmt(specific)}</p>`:'';
  const analysis=q.explanation?(yes?`<p>${fmt(q.explanation)}</p>`:
    detail('核对完整理由',`<p>${fmt(q.explanation)}</p>`,'reason')):'';
  const first=current?'　首次 '+'ABC'[attempts[id].first]:'';
  why.innerHTML=`<b>${yes?'答对了':'误选 '+letter} · 正确选项 ${'ABC'[q.answer]}</b><small>${first}</small>
    ${text}${analysis}
    ${current?'<button class="text-btn" data-do="retry">重新作答</button>':link(q.lesson)}`;
  if(q.sentence)box.closest('.problem').querySelector('.solution').hidden=false;
}
function restoreAnswers(){
  for(const box of $$('#practice [data-quiz]')){
    const record=attempts[choiceId(box.dataset.quiz)];
    if(record&&!record.retry)revealAnswer(box,record.last);
  }
  syncSolutions();
}
function syncSolutions(){
  const btn=$('[data-do="reveal"]');
  if(!btn)return;
  const ready=$$('.solution:not([hidden])');
  btn.disabled=!ready.length;
  const label=ready.length===3?'全部':'已答题';
  btn.textContent=ready.length?(ready.some(el=>!el.open)?'展开':'收起')+label+'解答':'作答后看解答';
}
function retry(btn){
  const box=btn.closest('[data-quiz]'), n=box.dataset.quiz, id=choiceId(n);
  attempts[id]={...attempts[id],retry:true};persist(id);
  const sol=box.closest('.problem')?.querySelector('.solution');
  if(sol){sol.open=false;sol.hidden=true}
  box.outerHTML=quiz(prompts[id],n);syncSolutions();
  const replacement=$('#quiz-'+n);
  replacement.scrollIntoView({block:'start'});$('button',replacement).focus({preventScroll:true});
}
function answer(btn){
  const box=btn.closest('[data-quiz]'),index=box.dataset.quiz,selected=+btn.dataset.index;
  if(current){
    const id=choiceId(index);
    attempts[id]={first:attempts[id]?.first??selected,last:selected,retry:false};
    persist(id);
  }
  revealAnswer(box,selected);syncSolutions();
  const panel=$('.why',box);
  if(panel.getBoundingClientRect().bottom>innerHeight)panel.scrollIntoView({block:'nearest'});
  if(!current&&$$('.quiz[data-correct]').length===entry.length){
    const misses=$$('.quiz[data-correct="false"]').map(b=>+b.dataset.quiz);
    const start=misses.length?misses[0]<2?'A01':'C01':'D01';
    $('#advice').innerHTML=`<h2>答对 ${5-misses.length} / 5 题</h2><p>${misses.length?'建议先复习 '+groupLinks(misses.map(i=>entry[i].lesson)):'若能独立给出证明，可直接学习测度论。'}</p><div class="group">${chref(start,'从 '+start+' 开始 →','primary')}<button class="outline" data-do="again">重做自测</button></div>`;
  }
}

// Read from left to right. Only the parameters already bound can be used for a witness.
const samples=[2,0.4,0.02];
function comparison(){
  const {active,swapped,sample}=exploration,x=samples[sample];
  const panel=point=>{
    const name=point?'point':'fixed',on=active===name;
    const forall=`<span class="forall ${on&&point?'known':''}">∀ x &gt; 0</span>`;
    const exists=`<button data-do="witness" data-kind="${name}" aria-pressed="${on}" aria-label="查看${point?'逐个选择':'统一选择'}中存在量词可用的参数">∃ h &gt; 0</button>`;
    return `<div class="orderCase ${on?'active':''}">
      <b>${point?'逐个选择':'统一选择'}</b>
      <div class="formulaRow">${point?forall+exists:exists+forall}<span>h &lt; x</span></div>
      <div class="caseText">${point?'先给 x，再选 h。':'先选 h，再检查每个 x。'}</div>
    </div>`;
  };
  const point=active==='point';
  return `<div class="between"><b>哪一步能用 x？</b><button class="outline" data-do="swap">${swapped?'先看逐个选择':'先看统一选择'} ⇄</button></div>
    <p class="hint">点选任一式中的 ∃，查看选 h 时已知的参数。</p>
    <div class="orderPair">${panel(!swapped)}${panel(swapped)}</div>
    <div class="sampleRow"><span>${point?'给定 x':'先定 h'}</span>${arr(samples,(v,i)=>`<button data-do="sample" data-index="${i}" aria-pressed="${i===sample}">${v}</button>`)}</div>
    <div class="caseNote" role="status">${point?
      `<b>可依赖 x。</b>给定 x = ${x}，取 h = x/2 = ${x/2}，满足 0 &lt; h &lt; x。`:
      `<b>不能依赖 x。</b>先定 h = ${x}，再取 x = ${x}，就有 h = x，严格小于不成立。`}</div>
    <div class="group"><a href="#A03/result">核对定理</a><a href="#A03/practice">试选下一步 →</a></div>`;
}
function explore(button){
  const kind=button.dataset.do,box=$('#compare');
  if(kind==='swap'||kind==='startCompare'){
    exploration.swapped=!exploration.swapped;
    exploration.active=exploration.swapped?'fixed':'point';
  }else if(kind==='witness')exploration.active=button.dataset.kind;
  else exploration.sample=+button.dataset.index;
  box.innerHTML=comparison();persist();
  const target=kind==='sample'?'[data-do=sample][aria-pressed=true]':kind==='witness'?'[data-do=witness][aria-pressed=true]':'[data-do=swap]';
  $(target,box).focus({preventScroll:true});
  if(kind==='startCompare')box.scrollIntoView({block:'start'});
}
const tabs={start:'目标与先修',theory:'概念与推导',result:'定理与证明',examples:'例题与辨误',practice:'分层练习',source:'关联与延伸'};
function side(l){
  return `<button id="shade" data-do="drawer" aria-label="收起侧栏"></button><aside>
   <div class="between"><b>课程目录</b><button class="text-btn" data-do="drawer" id="hideSide">收起 ×</button></div>
   ${progressBar('side-meter')}
   <nav id="sidenav" aria-label="各模块课程">${arr(modules,m=>`<details ${m.id===l.module?'open':''}><summary>${m.id}　${m.title}</summary>
   ${arr(m.lessons,id=>`<a href="#${id}" class="navrow" ${id===l.id?'aria-current="page"':''}><i>${id}</i><span>${fmt(dict[id].title)}</span><span class="tick" data-code="${id}">${done.has(id)?'✓':''}</span></a>`)}</details>`)}
   </nav></aside>`;
}
function mmCard(row){
  const here=decodeURI(location.pathname).replaceAll('\\','/');
  const workspace=/\/知林建设\/P01\/site\/index\.html$/i.test(here);
  return `<div class="related"><b>数林 ${row.id}　${esc(row.title)}</b><p>${fmt(row.connection)}</p>
  ${detail('查看数林原课要点',`<ul>${arr(connections[row.id].points,t=>`<li>${fmt(t)}</li>`)}</ul>${workspace?`<a target="_blank" rel="noopener" href="../../../LINZHI/MathMaster/site/${row.id}.html">打开数谱 ${row.id} ↗</a>`:'可在数林 MathMaster 中按课号查阅原课。'}`)}</div>`;
}
function lessonPage(l){
  const m=mods[l.module],i=ids.indexOf(l.id),prev=ids[i-1],following=ids[i+1];
  const fork={B09:'C01',C07:'D01'}[l.id];
  return `<div class="frame">${side(l)}<main id="main" tabindex="-1" class="reader">
   <div class="between crumbs"><button id="showSide" data-do="drawer" aria-expanded="false">☰　目录</button>
     <span>${chref('catalog/'+m.id,m.id+'　'+m.title)}　 /　 ${l.id}</span>
     <div class="group">${prev?chref(prev,'← 上一课'):''}${following?chref(following,'下一课 →'):''}</div></div>
   ${mast(m.glyph,`<small>数学分析 · P01 / ${l.id}　·　${l.track}</small><h1>${fmt(l.title)}</h1><p>${fmt(l.question)}</p>
   ${l.id==='A03'?'<button class="outline compareLaunch" data-do="startCompare" aria-controls="compare">交换量词 ⇄</button>':''}`)}
   <nav class="tabs" aria-label="本课章节">${arr(Object.entries(tabs),([k,v])=>chref(l.id+'/'+k,v))}</nav>
   <article>
   ${l.id==='A03'?`<div class="sheet" id="compare">${comparison()}</div>`:''}
   <section id="start"><h2>学习目标</h2><p>${fmt(l.goal)}</p>
   <div class="prior"><b>先修知识</b><div>${fmt(l.prior)}${l.requires.length?`<div>${groupLinks(l.requires)}</div>`:''}</div></div>
</section>
   <section id="theory"><h2>概念与推导</h2><p class="intuition">${fmt(l.intuition)}</p>
   ${arr(l.definitions,(d,i)=>`<div class="statement" id="def-${i}">${tag('定义')} <b>${fmt(d.name)}</b><p>${fmt(d.text)}</p></div>`)}
   ${arr(l.theory,x=>`<p>${fmt(x)}</p>`)}</section>
   <section id="result"><h2>定理与证明</h2><div class="sheet theorem" id="thm">
   <h3>${tag('定理')} ${fmt(l.theorem.name)}</h3><p>${fmt(l.theorem.text)}</p>
   ${detail('关键证明',arr(l.proof,(s,i)=>`<div class="step"><i>${i+1}</i><div>${fmt(s)}</div></div>`)+'<div class="qed">□</div>','proof')}</div></section>
   <section id="examples"><h2>例题与辨误</h2>
   ${arr(l.examples,(e,i)=>`<div class="example"><b>例 ${i+1}　${fmt(e.problem)}</b><p>${fmt(e.solution)}</p></div>`)}
   <div class="care"><b>易错点与反例</b><p>${fmt(l.warning)}</p></div></section>
   <section id="practice"><div class="between"><h2>分层练习</h2><button class="text-btn" data-do="reveal">展开全部解答</button></div>
   <p class="hint">${practice.stages[l.id]?'随堂自测和三道分层题都只需点选。选后可展开原题的完整解答。':'随堂自测只需点选。下方三道原题及推导可按需对照阅读。'}</p>
   ${quiz(l.check,'check')}
   ${arr(l.exercises,(e,i)=>{
     const q=practice.stages[l.id]?.[i];
     return `<div class="sheet problem">${tag(e.level)}　<b>${q?'练习':'原题'} ${i+1}</b><p>${fmt(e.problem)}</p>${q?quiz(q,i+1):''}
       <details class="solution" ${q?'hidden':''}><summary>完整解答</summary><p>${fmt(e.solution)}</p></details></div>`;
   })}</section>
   <section id="source"><h2>关联与延伸</h2>
   <h3>关联数林课程</h3>${arr(l.related,mmCard)}
   <h3>推荐后续学习</h3><p>${fmt(l.recommendation)}</p>${groupLinks(l.next)}</section>
   <div class="between bottom"><button class="primary" id="done" data-do="done"></button>
   <div class="group">${fork?chref(fork,'主线　'+fork+' →','outline'):l.id==='E09'?chref('home','主线回顾','outline'):''}
   ${following?chref(following,(fork||l.id==='E09'?'选读　':'下一课　')+following+' →','outline'):chref('home','回到学习路线 →','outline')}</div></div>
   </article>${footer()}</main></div>`;
}
function showDone(){
  if(!current)return;
  const yes=done.has(current);
  $('#done').textContent=yes?'✓ 已学完 · 取消标记':'标记为学完';
  $('#done').setAttribute('aria-pressed',String(yes));
  $('#side-meter').innerHTML=meter();
  $$('.tick').forEach(e=>e.textContent=done.has(e.dataset.code)?'✓':'');
}
const normalize=s=>s.toLowerCase().replace(/[\s$\\]/g,'');
function match(q,...texts){return normalize(texts.join(' ')).includes(normalize(q))}
function search(){
  const q=$('#query').value.trim();
  const hits=[];
  for(const l of lessons){
    const sections=[
      ['start',[l.id,l.title,l.goal,l.question,l.prior]],
      ['theory',[...l.definitions.flatMap(d=>[d.name,d.text]),l.intuition,...l.theory]],
      ['result',[l.theorem.name,l.theorem.text,...l.proof]],
      ['examples',[...l.examples.flatMap(e=>[e.problem,e.solution]),l.warning]],
      ['practice',[l.check.prompt,...l.check.options,l.check.explanation,...l.exercises.flatMap(e=>[e.problem,e.solution])]],
      ['source',[...l.related.flatMap(s=>[s.id,s.title,s.connection]),l.recommendation]]];
    if(!q)continue;
    for(const [section,parts] of sections){
      const part=parts.find(t=>match(q,t));
      if(!part)continue;
      hits.push({l,section,part:part===l.id||part===l.title?l.question:part});
      break;
    }
  }
  $('#hits').innerHTML=q?`<div class="hint">找到 ${hits.length} 课</div>${arr(hits,({l,section,part})=>
    `<a class="hit" href="#${l.id}/${section}"><b>${l.id}　${fmt(l.title)}</b>　${tag(tabs[section])}<p>${fmt(part)}</p></a>`)}`:
    `<p>试试这些关键词</p><div class="chips">${arr(['量词','上确界','一致收敛','可测','条件期望','弱导数'],s=>`<button data-do="suggest">${s}</button>`)}</div>`;
}
function openSearch(){
  if($('dialog[open]'))return;
  $('#lookup').showModal();$('#query').value='';search();$('#query').focus();
}
function showProgress(){
  $('#record').innerHTML=`<p>已完成 ${count(ids)} 课 · 自测已答 ${Object.keys(attempts).length} 题${memoryOnly?'。浏览器禁用了本地保存，请及时导出进度。':''}</p>${review()}${arr(modules,m=>`<div class="between"><small>${m.id}　${m.title}</small>${meter(m.lessons)}</div>`)}`;
}
function backup(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({project:'P01',version:1,done:[...done],last,attempts})],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='P01-progress.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
$('#import').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    if(file.size>64000)throw Error();
    const obj=JSON.parse(await file.text());
    if(obj.project!=='P01'||obj.version!==1||!Array.isArray(obj.done)||obj.done.some(id=>!ids.includes(id)))throw Error();
    const n=done.size;obj.done.forEach(id=>done.add(id));if(ids.includes(obj.last))last=obj.last;
    attempts={...validAnswers(obj.attempts),...attempts};
    persist();showProgress();
    $('#feedback').textContent=`已合并，新增 ${done.size-n} 课。`;
    if(current){showDone();restoreAnswers()}else if(['','home','catalog'].includes(location.hash.slice(1).split('/')[0]))render();
  }catch{$('#feedback').textContent='导入失败，请选择本课程导出的进度文件。'}
  e.target.value='';
});
function drawer(open){
  document.body.classList.toggle('show-side',open);
  $('#showSide')?.setAttribute('aria-expanded',String(open));
  if(open){
    $('#hideSide').focus();
    const nav=$('#sidenav');
    nav.scrollTop=$('.navrow[aria-current]').offsetTop-nav.clientHeight/2;
  }
}
function menu(open){
  document.body.classList.toggle('menu',open);
  $('.menubtn').setAttribute('aria-expanded',String(open));
}
function jump(part){
  if(!part){window.scrollTo(0,0);return}
  const dest=document.getElementById(part);
  if(dest)dest.scrollIntoView({block:'start'});
  syncTabs();
}
// Remember which proofs and answers were expanded before leaving a lesson.
// Keep this view state local to the current history entry, independent of progress.
function viewDetails(){
  return $$('#main .proof,#main .solution,#main .related details,#main .review');
}
function rememberPosition(){
  const position={hash:location.hash,y:scrollY,open:viewDetails().map(el=>el.open)};
  try{history.replaceState({...history.state,p01View:position},'')}catch{}
  return position;
}
function restorePosition(position,scroll=true){
  if(!position||position.hash!==location.hash||!Array.isArray(position.open))return;
  viewDetails().forEach((el,i)=>{el.open=!!position.open[i]&&!el.hidden});
  if(scroll&&Number.isFinite(position.y)){
    document.fonts.ready.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(position.hash===location.hash){window.scrollTo(0,position.y);syncTabs()}
    })));
  }
}
function syncTabs(){
  if(!current)return;
  const bar=$('.tabs'),limit=bar.getBoundingClientRect().bottom+42;
  const active=Object.keys(tabs).filter(k=>document.getElementById(k).getBoundingClientRect().top<=limit).pop()||'start';
  if(active===focusTab)return;
  focusTab=active;
  $$('.tabs a').forEach(a=>{
    if(a.hash.endsWith('/'+active)){
      a.setAttribute('aria-current','location');
      if(a.offsetLeft<bar.scrollLeft||a.offsetLeft+a.offsetWidth>bar.scrollLeft+bar.clientWidth)bar.scrollLeft=a.offsetLeft-8;
    }else a.removeAttribute('aria-current');
  });
}
function render(){
  drawer(false);menu(false);
  const [page,part]=location.hash.slice(1).split('/');
  const id=ids.includes(page)?page:'';
  const target=page==='catalog'&&Object.hasOwn(mods,part)?'part-'+part:id?part:'';
  if(id&&current===id){jump(target);return}
  current=id;focusTab='';
  const section=id?'catalog':page||'home';
  $$('.main-nav a').forEach(a=>a.hash==='#'+section?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(id){
    last=id;persist();app.innerHTML=lessonPage(dict[id]);showDone();restoreAnswers();
    const row=$('.navrow[aria-current]'), nav=$('#sidenav');
    nav.scrollTop=row.offsetTop-nav.clientHeight/2;
  }else if(page==='terms'){
    app.innerHTML=termPage();$('#termModule').value=termState.module;$('#termType').value=termState.type;updateTerms();
  }
  else if(page==='catalog')app.innerHTML=catalog();
  else if(page==='entry')app.innerHTML=entryPage();
  else app.innerHTML=home();
  document.title=(id?id+' '+dict[id].title:$('h1').textContent)+' · 知林 P01';
  $('#main').focus({preventScroll:true});
  jump(target);syncTabs();
  if(target)document.fonts.ready.then(()=>{if(id===current&&location.hash.endsWith('/'+part))jump(target)});
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(a&&a.getAttribute('href')?.startsWith('#')){
    if(a.hash!=='#main'&&a.hash!==location.hash)rememberPosition();
    $('dialog[open]')?.close();drawer(false);menu(false);
    if(a.hash==='#main'){e.preventDefault();$('#main').focus();return}
    if(a.hash===location.hash){e.preventDefault();render()}
    return;
  }
  const b=e.target.closest('[data-do]');
  if(b?.dataset.do!=='menu')menu(false);
  if(!b)return;
  switch(b.dataset.do){
    case 'search':openSearch();break;
    case 'close':b.closest('dialog').close();break;
    case 'suggest':$('#query').value=b.textContent;search();break;
    case 'manage':showProgress();$('#feedback').textContent='';$('#progress').showModal();break;
    case 'restore':$('#import').click();break;
    case 'backup':backup();break;
    case 'drawer':drawer(!document.body.classList.contains('show-side'));break;
    case 'menu':menu(!document.body.classList.contains('menu'));break;
    case 'answer':answer(b);break;
    case 'again':render();break;
    case 'retry':retry(b);break;
    case 'swap':case 'startCompare':case 'witness':case 'sample':explore(b);break;
    case 'done':
      if(done.has(current))done.delete(current);else done.add(current);
      persist();showDone();toast(memoryOnly?'仅保存在本次页面，离开前请导出进度。':done.has(current)?current+' 已学完，进度已保存':'已取消完成标记');break;
    case 'reveal':{
      const ready=$$('.solution:not([hidden])');
      const open=ready.some(el=>!el.open);
      ready.forEach(d=>d.open=open);
      break;
    }
  }
});
document.addEventListener('toggle',e=>{
  if(e.target.matches('details.solution')&&current)syncSolutions();
},true);
$('#query').addEventListener('input',search);
app.addEventListener('input',e=>{
  if(!e.target.closest('.filters'))return;
  termState={text:$('#termKey').value,module:$('#termModule').value,type:$('#termType').value};
  updateTerms();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){drawer(false);menu(false)}
  if(e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey)){e.preventDefault();openSearch()}
});
window.addEventListener('storage',e=>{if(e.key===key){read();if(current)showDone();else if(!location.hash||location.hash==='#home')render()}});
window.addEventListener('scroll',syncTabs,{passive:true});
window.addEventListener('hashchange',()=>{render();restorePosition(history.state?.p01View)});
window.addEventListener('pagehide',()=>{
  const state=rememberPosition();
  try{sessionStorage.setItem(key+'.folds',JSON.stringify(state))}catch{}
});
// Only long runs need an independent horizontal scrollbar on a narrow device.
let pending=0;
function fitEquations(){
  cancelAnimationFrame(pending);
  pending=requestAnimationFrame(()=>{
    const changes=[];
    for(const el of $$('.inlineeq')){
      let parent=el.parentElement;
      while(parent && getComputedStyle(parent).display==='inline')parent=parent.parentElement;
      if(!parent||!parent.clientWidth)continue;
      const style=getComputedStyle(parent);
      const available=parent.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
      const wide=$$('.base',el).some(part=>part.offsetWidth>available-3);
      if(wide!==el.classList.contains('wide'))changes.push([el,wide]);
    }
    for(const [el,wide] of changes)el.classList.toggle('wide',wide);
  });
}
const observer=new MutationObserver(fitEquations);
observer.observe(document.body,{childList:true,subtree:true});
window.addEventListener('resize',fitEquations);
document.addEventListener('toggle',fitEquations,true);
document.fonts.addEventListener('loadingdone',fitEquations);
history.scrollRestoration='manual';read();render();
try{
  const saved=JSON.parse(sessionStorage.getItem(key+'.folds'));
  sessionStorage.removeItem(key+'.folds');
  // Cross-book pixel restoration runs once in math-path.js.
  restorePosition(saved,false);
}catch{}
})();
