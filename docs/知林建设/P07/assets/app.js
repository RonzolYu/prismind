'use strict';
(()=>{
const {lessons, modules, cases, refs, books}=window.P07;
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const get=(arr,id)=>arr.find(x=>x.id===id), lesson=id=>get(lessons,id), example=id=>get(cases,id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tags=['证据不足','单一线索','交叉支持','存在反例'];
const groups=['课堂','会议','面试','朋友交谈','跨文化交流','公开演讲','团队讨论'];
const paths={
 arrow:'M4 12h16M13 5l7 7-7 7',next:'M9 5l7 7-7 7',back:'M20 12H4m7 7-7-7 7-7',
 check:'M4 12l5 5L20 6',open:'M6 18L18 6M7 6h11v11',book:'M12 6c-3-2-6-2-10-2v15q6-1 10 1 4-2 10-1V4c-4 0-7 0-10 2v14',
 face:'M4 8V6a2 2 0 0 1 2-2h2m8 0h2a2 2 0 0 1 2 2v2m0 8v2a2 2 0 0 1-2 2h-2m-8 0H6a2 2 0 0 1-2-2v-2M9 10v1m6-1v1m-6 4q3 3 6 0',
 space:'M2 12h20M6 8l-4 4 4 4m12-8 4 4-4 4M3 4h3m12 0h3M3 20h3m12 0h3',
 wave:'M2 11v2m4-7v12m4-15v18m4-13v8m4-11v14m4-9v4',
 eye:'M2 12Q12-3 22 12 12 27 2 12zm7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 think:'M12 2a8 8 0 0 1 5 14l-1 2H8l-1-2a8 8 0 0 1 5-14ZM9 22h6m-3-4v-6m-3-3 3 3 3-3',
 chat:'M4 4h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm18 6v9h-2v3l-5-3h-5M7 9h6',
 search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0zm-2 5 6 6',note:'M5 3h14v18H5zM3 7h4m-4 5h4m-4 5h4m3-10h5m-5 4h5',
 down:'M12 3v13m-6-6 6 6 6-6M3 17v4h18v-4',plus:'M12 4v16M4 12h16',
 layers:'M12 3l10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5'
};
function icon(k,n=18){return `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`}
const a=(href,label,cls='')=>`<a href="#${href}" class="${cls}">${label}</a>`;
const act=(key,label,cls='ghost',more='')=>`<button type="button" data-do="${key}" class="${cls}" ${more}>${label}</button>`;
const ul=l=>`<ul>${l.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`;
const portable=document.documentElement.dataset.edition==='portable';
const jump=(url,label)=>portable&&url.startsWith('../')?`<strong>${esc(label)}</strong>`:`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="external">${esc(label)} ${icon('open',14)}</a>`;
const key='zhilin.p07.v1', fresh=()=>({version:1,done:[],last:'',quiz:{},notes:{},records:{}});
let s=fresh(),storage=true,toastTimer,filter='',scene='',moduleFilter='',query='';
const fields=['title','fact','context','interpret','h1','h2','unknown','verify','before','newInfo','review','after','next'];
// Existing lesson keys stay valid. Case rounds and the D02 pair use independent keys.
const questions=new Map();
for(const l of lessons){
 questions.set(l.id,l.quiz);
 l.focus?.forEach((q,n)=>questions.set(l.id+':'+n,q));
}
for(const c of cases)c.rounds.forEach((q,n)=>questions.set(c.id+':'+n,q));
function readChoice(q,value){
 if(!Array.isArray(value?.checked))return;
 const valid=arr=>q.options.flatMap((_,i)=>arr.includes(i)?[i]:[]).slice(0,q.options.length===3?1:4);
 const checked=valid(value.checked),sent=value.sent===true&&checked.length>0;
 const first=Array.isArray(value.first)?valid(value.first):sent?checked:undefined;
 return {checked,sent,first};
}
function clean(v){
 if(!v||v.version!==1||!Array.isArray(v.done)||!['quiz','notes','records'].every(k=>v[k]&&typeof v[k]==='object'&&!Array.isArray(v[k])))throw Error('格式不符');
 const u=fresh();u.done=[...new Set(v.done.filter(id=>lesson(id)))];u.last=lesson(v.last)?v.last:'';
 const str=x=>typeof x==='string'?x.slice(0,30000):'';
 for(const [code,q] of questions){
  const choice=readChoice(q,v.quiz[code]);if(choice)u.quiz[code]=choice;
 }
 for(let l of lessons){
  if(str(v.notes[l.id]))u.notes[l.id]=str(v.notes[l.id]);
 }
 for(const [id,r] of Object.entries(v.records)){
  if(!(example(id)||/^N[0-9]{10,16}$/.test(id))||!r||typeof r!=='object')continue;
  const t={};for(let k of fields)t[k]=str(r[k]);
  t.before=tags.includes(t.before)?t.before:'';t.after=tags.includes(t.after)?t.after:'';
  t.shown=r.shown===true;t.time=Number.isSafeInteger(r.time)&&r.time>0&&r.time<8e15?r.time:Date.now();
  u.records[id]=t
 }
 return u
}
try{const raw=localStorage.getItem(key);if(raw)s=clean(JSON.parse(raw));localStorage.setItem(key,JSON.stringify(s))}catch{storage=false}
const status=()=>$('#status').innerHTML=`<span class="dot ${storage?'':'warn'}"></span>${storage?'离线可用':'仅本次有效'}`;
function save(){
 try{localStorage.setItem(key,JSON.stringify(s));storage=true}catch{storage=false}
 status();$$('.saved').forEach(el=>el.textContent=storage?'已保存至本机':'仅在本页保留，请导出备份');
}
function toast(t){$('#toast').textContent=t;$('#toast').className='on';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',3000)}
const links={home:'课程学习',cases:'案例库',records:'观察记录',notes:'练习笔记',sources:'证据与来源'};
const compact=matchMedia('(max-width:880px)');
function navigation(tab){
 const short={home:'课程',cases:'案例',records:'记录'};
 const item=k=>`<a id="nav-${k}" href="#${k}" ${k===tab?'aria-current="page"':''}>${short[k]?`<span class="fullName">${links[k]}</span><span class="shortName">${short[k]}</span>`:links[k]}</a>`;
 const more=act('more','更多','moreNav',`aria-controls="nav-notes nav-sources" aria-expanded="${!short[tab]}"`);
 return Object.keys(short).map(item).join('')+more+item('notes')+item('sources');
}
const crumbs=(page,extra)=>`<div class="crumb">${a(page,icon('back',16)+links[page])}<span>/</span>${esc(extra)}</div>`;
const heading=(tag,title,sub)=>`<div class="heading"><div class="over">${tag}</div><h1>${title}</h1><p>${sub}</p></div>`;
const search=(hint,val='')=>`<label class="search">${icon('search')}<input id="search" type="search" autocomplete="off" aria-label="${hint}" value="${esc(val)}" placeholder="${hint}"></label>`;
function home(){
 const next=lesson(s.last)&&!s.done.includes(s.last)?lesson(s.last):lessons.find(l=>!s.done.includes(l.id))||lessons[0];
 return `<section class="hero"><div class="art" aria-hidden="true"><i></i><b></b><em></em><div></div></div>
 <div class="heroText"><div class="over"><span class="line"></span> 知林系列课程　/　P07</div><h1>非言语沟通与社会心理学</h1>
 <p>从看见一个动作，到问出一个好问题。<br>练习记录事实、比较解释，在对话中核实判断。</p>
 <div class="actions">${a('lesson/'+next.id,(s.done.length===24?'回顾课程':s.last||s.done.length?'继续学习':'开始学习')+'　'+next.id+icon('arrow'),'primary')}${a('cases',icon('layers')+'48 个情境案例','ghost')}</div></div>
 </section>
 <div class="pathTitle"><div><h2>学习路径</h2><span>6 个模块 · 24 课</span>${a('guide',icon('book',16)+'学习指南','text')}</div><div class="meter"><span>已完成 <strong>${s.done.length}</strong> / 24</span><progress value="${s.done.length}" max="24" aria-label="课程完成进度"></progress></div></div>
 <div class="modules">${modules.map((m,i)=>{
 const items=lessons.filter(l=>l.id[0]===m.id),num=items.filter(l=>s.done.includes(l.id)).length;
 return `<article class="module m${i}"><div class="moduleTop"><div class="tile">${icon(['eye','face','space','wave','think','chat'][i],24)}</div><div><div class="over">模块 ${m.id}</div><h3>${m.title}</h3></div><span class="count">${num}/4</span></div>
 ${items.map(l=>a('lesson/'+l.id,`<span class="lid">${l.id}</span><span>${esc(l.title)}</span>${s.done.includes(l.id)?`<b class="ok">${icon('check',15)}</b>`:icon('next',15)}`,'lessonLink')).join('')}</article>`
 }).join('')}</div>
 <div class="call"><div>${icon('think',22)}<strong>一个标记有多可靠？</strong></div>${a('sources/lab','试试基础概率实验 '+icon('arrow'),'text')}</div>`
}
function noteBox(l){
 return crumbs('notes',l.id+' · '+l.title)+`<section class="panel personal"><div class="over">个人笔记 · 自选</div><h1>${esc(l.title)}</h1>
 <label>${esc(l.reflect)}<textarea data-note="${l.id}" rows="6" maxlength="30000" placeholder="只记匿名内容，可随时离开">${esc(s.notes[l.id])}</textarea></label><small class="saved">${storage?'本机自动保存':'仅在本页保留，请导出备份'}</small>
 <div class="actions">${a('lesson/'+l.id+'/practice',icon('back')+'回到 '+l.id+' 练习','primary')}${a('notes','全部笔记','ghost')}</div></section>`
}
const letters=arr=>arr.map(i=>'ABCD'[i]).join('、');
function caseStage(id){
 const first=s.quiz[id+':0'],second=s.quiz[id+':1'];
 if(second?.sent)return '已改判';
 if(second)return second.first?'待订正':second.checked.length?'改判中':'已看后续';
 if(first?.sent)return '已初选';
 return first?.first?'待重选':first?.checked.length?'初选中':'';
}
function choiceBox(code,label,submitText,extra=''){
 const q=questions.get(code),single=q.options.length===3;
 const {checked=[],sent=false,first}=s.quiz[code]||{};
 const marks={good:'已选正确',missed:'漏选',bad:'误选'},review=[];
 const options=q.options.map((o,i)=>{
  const chosen=checked.includes(i),letter='ABCD'[i];
  const mark=sent?(o.correct?(chosen?'good':'missed'):(chosen?'bad':'')):'';
  if(mark==='missed'||mark==='bad')review.push(letter+' 项'+marks[mark]);
  return `<label class="choice ${mark}"><input type="${single?'radio':'checkbox'}" name="pick-${code}" data-option="${i}" ${chosen?'checked':''} ${sent?'disabled':''}><span><b>${letter}.</b> ${mark?`<strong class="mark">${marks[mark]}</strong>`:''}${esc(o.text)}${sent?`<small>${o.correct?'建议选取':'不宜选取'} · ${esc(o.why)}</small>`:''}</span></label>`;
 }).join('');
 const hint=q.hints?.[letters(checked)]||q.hint;
 const feedback=review.length?review.join('，')+'。':'全部选对';
 const different=first&&(!sent||first.join()!==checked.join());
 const previous=different?`<div class="prior">${first.length?'第一次提交选了 '+letters(first):'揭示前未选'}${sent?' · 本次选了 '+letters(checked):''}</div>`:'';
 const reply=q.reply?`<p class="reply">${esc(q.reply[0])}<strong>${esc(q.reply[1])}</strong>${esc(q.reply[2])}</p>`:'';
 const labelText=single?'单选':'多选';
 return `<div data-quiz="${code}" tabindex="-1">
 <div class="over">${label} · ${labelText}</div>${reply}<h3>${esc(q.question)}</h3>
 ${previous}
 ${sent?`<div class="verdict" role="status"><strong>${feedback}</strong>${review.length&&hint?`<p>${esc(hint)}</p>`:''}</div>`:''}
 <fieldset><legend class="sr">${labelText} · ${esc(q.question)}</legend>${options}</fieldset>
 <div class="actions">
 ${sent?act('retry','重新作答'):act('submit',submitText,'primary')}
 ${extra}
 <small ${code===id?'id="quizTip"':''} class="tip" role="status"></small>
 </div></div>`
}
function quiz(l){
 const target=l.focus?'focus0':'practice';
 return choiceBox(l.id,'情境判断','提交判断',s.quiz[l.id]?.sent?
  act('jump',l.focus?'对读两种重音':'换个情境再试','primary',`data-target="${target}"`):'')
}
function pair(l,n){
 return choiceBox(l.id+':'+n,'前文对读 '+(n+1)+' / 2','核对前文');
}
function focusPractice(l){
 if(!l.focus)return '';
 return `<div class="pair">${l.focus.map((_,n)=>`<div id="focus${n}">${pair(l,n)}</div>`).join('')}</div>`
}
function casePage(c){
 const l=lesson(c.lesson),next=lessons[lessons.indexOf(l)+1],sibling=c.lesson+(c.id.endsWith('a')?'b':'a');
 const before=s.quiz[c.id+':0'],after=s.quiz[c.id+':1'];
 const first=choiceBox(c.id+':0','第一轮 · 先选判断','提交初选',
  !after?act('reveal',before?.sent?'查看后续信息 '+icon('arrow'):'直接看后续',before?.sent?'primary':'ghost'):'');
 const intro=`<section class="intro"><div class="over">${c.id}　/　${c.scene}</div><h1>${esc(c.title)}</h1><p>${esc(c.story)}</p></section>`;
 const head=`<div class="spread caseHead">${crumbs('cases',c.id)}${a('lesson/'+l.id,icon('book',16)+' '+l.id+' '+esc(l.title),'text')}</div>`;
 const link=`<div class="actions">
 ${a('lesson/'+l.id+'/quiz',icon('back')+l.id+' 课内多选','ghost')}
 ${a('case/'+sibling,(sibling.endsWith('b')?'迁移':'主例')+' · '+esc(example(sibling).title),'ghost')}
 ${next?a('lesson/'+next.id,'下一课 '+next.id+icon('arrow'),'primary'):a('home','返回目录','primary')}</div>`;
 const optional=`<div class="caseFoot">${analysis(c)}${link}
 <p class="muted">案例均为虚构，练习只保存选项和查看进度。个人观察须自愿、匿名，可随时退出。录音录像需另获同意。</p>
 ${a('record/'+c.id,icon('note')+(s.records[c.id]?'查看个人观察':'个人观察笔记')+' · 可选','text')}</div>`;
 if(!after)return head+`<article class="caseFlow"><div class="opening">${intro}<section class="panel">${first}</section></div>${optional}</article>`;
 const initial=before?.first?.[0],q=c.rounds[1];
 const original=initial===undefined?'直接查看了后续，未作初选。':letters([initial])+' · '+esc(c.rounds[0].options[initial].text);
 const decision=after.sent?ul(q.options.filter(o=>o.correct).map(o=>o.text)):esc(q.cue);
 const update=after.sent?c.update.split(q.keyPhrase).map(esc).join(`<mark>${esc(q.keyPhrase)}</mark>`):esc(c.update);
 const picked=c.rounds[0].options[initial];
 const reason=after.sent&&picked?`<small><strong>${picked.correct?'初选有依据':'初选依据不足'}</strong>　${esc(picked.why)}</small>`:'';
 return head+`<article class="caseFlow">
 <div class="spread caseTitle"><h1>${esc(c.title)}</h1><span class="pill">${c.id} · ${c.scene} · ${caseStage(c.id)}</span></div>
 <details id="initial"><summary>回看故事和第一轮判断</summary><p>${esc(c.story)}</p>${first}</details>
 <section class="comparison" id="compare" tabindex="-1" aria-label="初选与后续对照">
  <div><h2>01　我的初选</h2><p>${original}</p>${reason}</div>
  <div><h2>02　新信息</h2><p>${update}</p></div>
  <div><h2>03　${after.sent?'有依据的判断':'对照时留意'}</h2>${decision}</div>
 </section>
 <section class="panel revised">${choiceBox(c.id+':1','第二轮 · 根据后续改判','提交改判',
  act('jump','回看对照','ghost','data-target="compare"')+
  (after.sent?a('lesson/'+l.id+'/practice','回本课练习 '+icon('arrow'),'primary'):''))}</section>
 ${optional}</article>`
}

function citation(r){return `<span class="refid">${r.id}</span> ${esc(r.authors)}（${r.year}） · ${r.url?jump(r.url,r.title):esc(r.title)} <i>${esc(r.journal)}</i>`}
function evidence(l){return l.evidence.map(e=>{
 const r=get(refs,e.ref);return `<div class="evidence"><div class="chips"><span class="pill">${esc(r.kind)}</span><span class="light">${esc(e.strength)}</span></div><p>${esc(e.claim)}</p><p class="limit"><strong>解释边界</strong>　${esc(e.limit)}</p><details class="citation"${compact.matches?'':' open'}><summary>${r.id} · 研究出处</summary><div class="cite">${citation(r)}</div></details></div>`
}).join('')}
function reading(l){return `<h2>来源与进一步阅读</h2><p class="muted">研究出处见上方证据栏。</p><div class="read">${jump('../../LINZHI/Zhelin/site/index.html#lesson/'+l.zhelin.id,'哲林 '+l.zhelin.id+' · '+l.zhelin.title)}<p>${esc(l.zhelin.link)}</p></div>${a('sources','查看来源审查与证据标记 '+icon('arrow'),'text')}`}
function analysis(c,show=false){return `<details ${show?'open':''}><summary>四层分析与核实建议</summary><div class="analysis"><h4>01　可观察事实</h4>${ul(c.facts)}<h4>02　合理解释</h4><p>${esc(c.interpretation)}</p><h4>03　可能假设</h4>${ul(c.hypotheses)}<h4>04　无法确认的结论</h4><p>${esc(c.unknown)}</p><div class="limit"><strong>可以这样核实</strong><br>${esc(c.verify)}</div></div></details>`}
function lessonPage(l){
 s.last=l.id;save();const index=lessons.indexOf(l),prev=lessons[index-1],next=lessons[index+1],m=get(modules,l.id[0]),c=example(l.id+'a'),other=example(l.id+'b');
 return crumbs('home','模块 '+m.id+' · '+m.title)+`<div class="study"><div>
 <section class="intro"><div class="over">${l.id}　/　第 ${index+1} 课</div><h1>${esc(l.title)}</h1><p><strong>学习目标</strong>　${esc(l.goal)}</p>
 <div class="quickLinks" role="group" aria-label="本课导航">${[['quiz','先判断'],['theory','概念'],['evidence','证据'],['practice','练习'],['reading','来源']].map(([target,t])=>act('jump',t,'',`data-target="${target}"`)).join('')}</div></section>
 <section class="panel" id="theory"><h2>核心概念</h2>${l.concepts.map(t=>{const [name,...txt]=t.split('｜');return `<p class="term"><strong>${esc(name)}</strong>${esc(txt.join('｜'))}</p>`}).join('')}<h2>理论讲解</h2>${l.theory.map(t=>`<p>${esc(t)}</p>`).join('')}</section>
 <section class="panel" id="evidence"><h2>研究证据</h2>${evidence(l)}${['A03','E02'].includes(l.id)?a('sources/lab','动手试算一次误报 '+icon('arrow'),'text'):''}</section>
 <section class="panel" id="story"><div class="over">观察案例　/　${c.scene}</div><h2>${esc(c.title)}</h2><p>${esc(c.story)}</p>${a('case/'+c.id,'先选一次，再看后续 '+icon('arrow'),'text')}${analysis(c)}<div class="limit"><strong>留意判断偏差</strong>　${esc(l.bias)}</div></section>
 <section class="panel" id="quiz">${quiz(l)}</section>
 <section class="panel" id="practice"><h2>${l.focus?'哪句前文更贴切？':'换个情境试试'}</h2><p>${esc(l.exercise)}</p>
 ${focusPractice(l)}
 <div class="actions">${a('case/'+other.id,'迁移练习 · '+esc(other.title)+icon('arrow'),'primary')}${a('lesson/'+l.id+'/notes',icon('note')+' 个人笔记 · 可选','ghost')}</div>
 <p class="muted">两轮都只需点选。可以直接查看后续，或随时前往下一课。</p></section>
 <section class="panel" id="reading">${reading(l)}</section>
 <div class="actions spread">${prev?a('lesson/'+prev.id,icon('back')+' '+prev.id+' 上一课','ghost'):a('home','课程目录','ghost')}${act('done',s.done.includes(l.id)?'取消完成标记':'标为完成 '+icon('check'),'primary')}${next?a('lesson/'+next.id,'下一课 '+next.id+' '+icon('arrow'),'ghost'):a('home','返回目录','ghost')}</div>
 </div><aside class="rail"><h3>本课导航</h3>${['概念与讲解','研究证据','案例与偏差','多选判断','练习与反思','来源与阅读'].map((t,i)=>act('jump',t,'railLink',`data-target="${['theory','evidence','story','quiz','practice','reading'][i]}"`)).join('')}<hr><strong>模块 ${m.id}</strong>${lessons.filter(x=>x.id[0]===m.id).map(x=>a('lesson/'+x.id,x.id+' '+esc(x.title),x.id===l.id?'current':'')).join('')}</aside></div>`
}

function listCards(){
 const matches=cases.filter(c=>(!scene||c.scene===scene)&&(!moduleFilter||c.lesson[0]===moduleFilter)&&[c.id,c.title,c.scene,c.story,lesson(c.lesson).title].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return `<div class="resultcount">共 ${matches.length} 个案例</div><div class="cards">${matches.map(c=>a('case/'+c.id,`<div class="spread"><span class="pill">${c.scene}</span><small>${c.id}${caseStage(c.id)?' · '+caseStage(c.id):''}${s.records[c.id]?' · 有笔记':''}</small></div><h3>${esc(c.title)}</h3><p>${esc(c.story)}</p><div class="text">进入判断 ${icon('arrow',16)}</div>`,'card')).join('')}</div>${matches.length?'':empty('没有匹配的案例。',act('clear','重置筛选'))}`
}
const empty=(t,b)=>`<div class="empty"><p>${t}</p>${b}</div>`;
function casesPage(){return heading('CASEBOOK　/　48 个原创情境','案例库','先选一次，读完后续再改判。两轮都只需点选，也可跳过初选。')+
 `<div class="filters"><div class="chips">${['',...groups].map(t=>act('scene',t||'全部','chip '+(scene===t?'selected':''),`data-val="${t}" aria-pressed="${scene===t}"`)).join('')}</div>
 <div class="actions">${search('搜索情境、课号或关键词',query)}<select id="module" aria-label="模块筛选"><option value="">全部模块</option>${modules.map(m=>`<option value="${m.id}" ${m.id===moduleFilter?'selected':''}>${m.id} · ${m.title}</option>`).join('')}</select></div></div><div id="caseList">${listCards()}</div>`}
function recordPage(id){
 const c=example(id),r=s.records[id]||{}, own=!c;
 function field(k,label,hint,rows=2){return `<label class="inputLabel">${label}<textarea data-field="${k}" rows="${rows}" maxlength="30000" placeholder="${esc(hint)}">${esc(r[k])}</textarea></label>`}
 function score(k,label){return `<fieldset class="score"><legend>${label}</legend><div class="chips">${tags.map(t=>`<label><input type="radio" name="${k}" data-field="${k}" value="${t}" ${r[k]===t?'checked':''}><span>${t}</span></label>`).join('')}</div></fieldset>`}
 return crumbs('records',own?'自拟情境':c.scene+' · '+id+' · 个人观察')+`<div class="observation"><div>
 <section class="intro"><div class="over">${own?'个人观察':esc(c.scene)+'　/　'+c.id}</div><h1>${own?'我的日常观察':esc(c.title)}</h1>${own?field('title','情境名称','给这次练习起一个匿名标题',1):`<p>${esc(c.story)}</p>${a('case/'+c.id,icon('back')+' 返回两轮判断','text')}`}</section>
 <section class="panel"><h2>观察笔记 · 可选</h2><p class="muted">只记录自己或自愿参与的互动，可随时退出。请勿填写真实姓名、联系方式或其他可识别信息。这里的内容与答题无关。</p>
 ${field('fact','可观察事实','哪句话之后，谁做了什么？看不清的地方标为未知。',3)}
 ${field('context','情境与比较条件','任务、文化、设备或个人习惯有什么影响？')}
 ${field('interpret','合理解释','这段记录能支持的最小判断是什么？')}
 ${field('h1','可能假设一','一种能解释现象的原因')}
 ${field('h2','可能假设二','还有哪种不同的原因也说得通？')}
 ${field('unknown','无法确认的结论','缺少哪些信息，哪些判断应当保留？')}
 ${field('verify','下一句怎么问','写下中性问题，以及什么结果会改变你的判断。')}
 ${score('before','初步判断的证据强度')}
 <small>请针对你写下的具体解释标记。多个同源动作仍可能只是一条线索。</small>
 </section></div>
 <div class="review ${c&&!r.shown?'unseen':''}"><section class="panel"><div class="over">核实与修订</div><h2>补充与修订 · 可选</h2>
 ${c&&!r.shown?`<p>可以先写下两个假设。揭晓后，对照后续信息，看看哪些判断要调整。</p>${act('show-note','查看后续信息 '+icon('arrow'),'primary')}`:
 `${c?`<div class="limit"><strong>案例后续</strong><br>${esc(c.update)}</div>${analysis(c)}`:''}
 ${field('newInfo','新增证据','分开记录当事人的说法和可以独立核对的结果。')}
 ${field('review','修订后的判断','哪种解释得到支持，哪种被削弱？还有什么未知？',4)}
 ${score('after','复盘后的证据强度')}
 ${field('next','下次的沟通行动','下次愿意尝试的一句话或一项调整。')}
 ${c?a('case/'+c.lesson+(id.endsWith('a')?'b':'a'),'查看本课另一案例 '+icon('arrow'),'text'):''}`}
 </section>
 <section class="panel compact"><details><summary>怎样标记证据强度？</summary>${guide()}</details><p class="saved">${storage?'输入即自动保存至本机':'仅在本页保留，请导出备份'}</p>
 <div class="actions">${a('records','查看观察记录','ghost')}${act('remove','删除本条','subtle')}</div></section></div></div>`
}
function guide(){return `<p><strong>证据不足</strong>　没有与判断直接相关的信息，或关键片段不可见。</p><p><strong>单一线索</strong>　仅一次观察或一方说法，其他解释仍可成立。</p><p><strong>交叉支持</strong>　不同渠道的独立信息指向同一项具体判断，仍须限定情境。</p><p><strong>存在反例</strong>　有新信息与解释冲突，先修订再核实。</p><small>这是针对具体主张的练习标记。反例提醒你复查，四项不能相加或换算成个人评分。</small>`}
function recordList(){
 return Object.entries(s.records).sort((a,b)=>b[1].time-a[1].time)
}
function recordsPage(){
 const rows=recordList();
 return heading('FIELD NOTES　/　'+rows.length+' 条','观察记录','个人笔记不影响作答或进度。每个案例保留一份可续写的观察，自拟情境可分别建立多条。')+
 `<div class="actions">${act('new',icon('plus')+'新建观察','primary')}${a('cases','从案例库开始','ghost')}${act('export',icon('down')+'备份','ghost')}</div><div class="stack">${rows.map(([id,r])=>{const c=example(id);return a('record/'+id,`<div class="spread"><span class="over">${c?c.scene+' / '+id:'自拟情境'}</span><small>${new Date(r.time).toLocaleString('zh-CN')}</small></div><h3>${esc(c?c.title:r.title||'未命名观察')}</h3><p>${esc((r.fact||r.review||r.interpret||'继续补充观察').slice(0,150))}</p><div class="spread"><span class="pill">${r.before||'未标记'}　→　${r.after||'待复盘'}</span>${icon('arrow')}</div>`,'card')}).join('')||empty('这里将保留你的观察、两个假设和复盘结果。',a('record/A01a','查看可选观察笔记','text'))}</div>`
}
function notesPage(){
 const ids=lessons.filter(l=>s.notes[l.id]?.trim()),q=lessons.filter(l=>s.quiz[l.id]?.sent).length,attempted=cases.filter(c=>caseStage(c.id));
 return heading('NOTEBOOK　/　学习档案','练习笔记',`已完成 ${s.done.length} 课，提交 ${q} 道随堂多选，改判 ${attempted.filter(c=>s.quiz[c.id+':1']?.sent).length} 个案例，留下 ${ids.length} 篇笔记和 ${recordList().length} 条观察。`)+
 `<section class="panel"><h2>本地保存与备份</h2><p>进度只在当前浏览器和路径下保存。移动文件、换浏览器或清理数据前请导出 JSON。备份含明文笔记，请妥善保管。避免在多个窗口同时编辑。</p>
 <div class="actions">${act('export',icon('down')+'导出全部记录','primary')}${act('import','导入 JSON','ghost')}<input type="file" id="import" accept=".json,application/json" hidden>${a('records','观察记录 '+icon('arrow'),'text')}</div></section>
 ${attempted.length?`<details><summary>回看案例判断 · ${attempted.length} 例</summary><div class="attempts">${attempted.map(c=>a('case/'+c.id,`<span>${c.id}　${esc(c.title)}</span><small>${caseStage(c.id)}</small>`,'lessonLink')).join('')}</div></details>`:''}
 <div class="pathTitle"><h2>课程笔记</h2><select id="chooseLesson" aria-label="新写或修改笔记"><option value="">选择一课写笔记</option>${lessons.map(l=>`<option value="${l.id}">${l.id} ${esc(l.title)}</option>`).join('')}</select></div>
 ${ids.map(l=>`<section class="panel"><div class="spread">${a('lesson/'+l.id,l.id+' · '+esc(l.title)+' '+icon('arrow'),'text')}${act('deleteNote','删除','subtle',`data-val="${l.id}"`)}</div><textarea maxlength="30000" data-note="${l.id}" aria-label="${l.id} 个人笔记" rows="5">${esc(s.notes[l.id])}</textarea><small class="saved">本机自动保存</small></section>`).join('')||empty('个人笔记可选。在这里选课，或从课内练习旁进入。',a('lesson/A01','前往第一课','text'))}`
}
function lab(){return `<section class="panel" id="lab"><div class="over">方法练习　/　基础概率</div><h2>被标记的片段里，有多少真的重叠发言？</h2><p>假设有 1,000 段对话。一个程序会标记疑似重叠发言的片段。假设它能找到实际重叠片段的 70%，也能正确排除 70% 没有重叠的片段。试着只改变重叠发言的占比。</p>
 <div class="lab"><label>真实重叠占比　<output id="rate"></output><input id="range" type="range" value="5" min="1" max="99" step="1"></label><div class="actions">${[1,5,25,50].map(x=>act('rate',x+'%','chip',`data-val="${x}"`)).join('')}</div><div id="math" aria-live="polite"></div></div>
 <p class="muted">所有数字均为教学假设。先数真命中和误报，再看分母。这里没有评估真实程序，也不能推算个人动机。</p>${a('lesson/A03','回到 A03 查看判断边界 '+icon('arrow'),'text')}</section>`}
function math(){
 const p=+$('#range').value,t=p*7,f=(100-p)*3,total=t+f,rate=(t/total*100).toFixed(1);
 $('#rate').textContent=p+'%';$('#math').innerHTML=`<p>实际重叠 ${p*10} 段，命中 ${t} 段。未重叠 ${1000-p*10} 段，误报 ${f} 段。</p><div class="bar"><i style="width:${rate}%"></i></div><div class="spread"><strong>命中 ${t}</strong><span>误报 ${f}</span></div><h3>标记中实际重叠的比例 ≈ ${rate}%</h3><small>${t} ÷（${t} + ${f}）＝ ${t} ÷ ${total}</small>`
}
function startGuide(){
 return crumbs('home','学习指南')+heading('P07　/　学习指南','从记录到核实','每周可选一个模块，每课约 20–30 分钟。完成标记由你决定。')+
 `<div class="sources"><div><section class="panel"><h2>点头以后，哪些事还要核实？</h2>
 <p>你指着表格说“这栏按周填”，同伴点了一下头，手还停在日期栏上。下一步要确认的是填写方法。</p>
 <div class="analysis"><h4>01　可观察事实</h4>说到“按周填”后，同伴点头一次，手停在日期栏。
 <h4>02　合理解释</h4>点头出现在说明之后，可以暂作这段互动中的回应。
 <h4>03　可能假设</h4>同伴可能想让你继续讲，也可能在核对日期示例。若是后者，给出示例后或许会指出具体的起止日。
 <h4>04　无法确认的结论</h4>点头无法确认他是否已经掌握填法，更不能代替对排期的承诺。</div>
 <div class="limit">一种问法是“拿下周这一栏做例子，你会从哪天填到哪天？”如果对方想看例子，就先示范，再换一周试填。结果只说明这次任务完成到了哪一步。</div></section>
 <section class="panel"><h2>练习边界</h2><p>用虚构案例、自我观察或同意参与的练习。对方可以退出，录音录像须另外征得同意。允许文字、手势或其他合适的交流方式，不要求持续对视，不按族群推断偏好。</p><p>只核实会影响下一步的事。无需追问每一个动作。请勿把记录用于诚信筛查、人格评判或诊断。</p></section></div>
 <div><section class="panel"><h2>怎样使用每课的两个案例</h2><p>主案例以 a 结尾。先读原话和动作，独立完成多选判断，检查每个选项的依据。</p><p>b 是换场景的迁移练习。两个案例都可以先做单选，再看后续做多选。也可以直接看后续。重选时保留第一次提交。练习无需打字、录音或找同伴，个人笔记与观察均为自选。</p>${a('case/A01a','从课堂案例开始 '+icon('arrow'),'text')}</section>
 <section class="panel"><h2>结课自查</h2><p>可以从不同模块各选一个案例，回看初选与改判。对读时留意以下四点。</p>
 ${ul(['事实能被复查，看不见、听不清之处有说明。','两个假设会让你预期不同的后续信息。','追问不预设动机，也允许选择其他方式或拒答。','能说明新证据改变了什么，以及哪些问题仍未解决。'])}
 ${a('notes','回看案例与笔记 '+icon('arrow'),'text')}</section></div></div>`
}
function sourcesPage(){
 return heading('EVIDENCE　/　方法与出处','证据与来源','案例、示范问句与练习均为教学创作。每课将研究观察与不能推出的结论分列。')+
 `<div class="sources"><div><section class="panel"><h2>读懂两种标记</h2><h3>研究对一项主张的支持</h3><p>“综合支持”用于多项研究汇总所覆盖的有限命题。“特定条件支持”指对应任务或观察样本。“间接参考”只给出背景或方法启示。实际沟通建议仍须试用与复核。</p><h3>个人观察记录的标记</h3>${guide()}</section>${lab()}</div>
 <div><section class="panel"><h2>研究索引 · ${refs.length} 项</h2><p class="muted">查看核查范围和适用条件。带 ↗ 的论文链接需联网，部分仅开放摘要。</p>${refs.map(r=>`<div class="read cite">${citation(r)}<p>${esc(r.scope)}</p><div class="chips">${lessons.filter(l=>l.evidence.some(e=>e.ref===r.id)).map(l=>a('lesson/'+l.id,l.id,'pill')).join('')||'<small>方法导读</small>'}</div></div>`).join('')}</section></div></div>`
}

let page='',id='';
function record(){
 if(!s.records[id])s.records[id]={};
 s.records[id].time=Date.now();return s.records[id]
}
function arrangeLesson(){
 if(!$('#story'))return;
 if(compact.matches)$('#theory').before($('#story'));
 else $('#quiz').before($('#story'));
}
compact.addEventListener('change',arrangeLesson);
function render(top=true){
 [page,id]=location.hash.slice(1).split('/');
 let body,tab=page,title='';
 if(page==='guide'){tab='home';title='学习指南';body=startGuide()}
 else if(page==='lesson'&&lesson(id)){
  const personal=location.hash.endsWith('/notes');
  tab=personal?'notes':'home';title=lesson(id).title;body=personal?noteBox(lesson(id)):lessonPage(lesson(id));
 }else if(page==='case'&&example(id)){
  tab='cases';title=example(id).title;body=casePage(example(id))
 }else if((page==='record'&&example(id))||(['record','case'].includes(page)&&/^N[0-9]{10,16}$/.test(id)&&s.records[id])){
  tab='records';body=recordPage(id);title=example(id)?.title||'自拟观察'
 }else if(Object.hasOwn(links,page))body=({home,cases:casesPage,records:recordsPage,notes:notesPage,sources:sourcesPage})[page]();
 else{tab=page='home';body=home()}
 document.title=(title||links[tab])+' · 非言语沟通与社会心理学 · 知林';
 $('#nav').innerHTML=navigation(tab);
 status();
 $('#main').innerHTML=(storage?'':'<p class="warning">浏览器未能保存，当前记录仅在本页有效，请及时导出。</p>')+body;
 arrangeLesson();
 if($('#range'))math();
 if(top){$('#main').focus({preventScroll:true});window.scrollTo(0,0)}
 if(page==='sources'&&id==='lab')$('#lab').scrollIntoView();
 if(page==='lesson'){
  const part=location.hash.split('/')[2];
  if(['practice','quiz','story','evidence','reading','theory'].includes(part)&&$('#'+part))focusHere($('#'+part));
  if(part==='notes')$('[data-note]')?.focus();
 }
}
function focusHere(node){
 node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView({block:'start'});
}
function selection(box){
 return Array.from(box.querySelectorAll('[data-option]:checked'),el=>+el.dataset.option);
}
function respond(box,action){
 const code=box.dataset.quiz,checked=selection(box),state=s.quiz[code];
 if(action==='submit'&&!checked.length){
  box.querySelector('.tip').textContent='请先选择选项';return
 }
 // An empty first array means the learner opened the update without choosing.
 const first=state?.first??checked;
 s.quiz[code]=action==='retry'?{first,checked:[],sent:false}:{first,checked,sent:checked.length>0};
 if(action==='reveal')s.quiz[id+':1']={checked:[],sent:false};
 save();
 if(page==='case'){
  const repeat=code.endsWith(':0')&&s.quiz[id+':1']&&action!=='reveal';
  render(false);
  if(repeat)$('#initial').open=true;
  focusHere(action==='reveal' ? $('#compare') : $('[data-quiz="'+code+'"]'));
 }else{
  const host=box.parentElement,l=lesson(id);
  host.innerHTML=code===id?quiz(l):pair(l,Number(code.split(':')[1]));
  focusHere(host.firstElementChild);
 }
}
function download(){
 const u=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));
 const el=document.createElement('a');el.href=u;el.download='知林-P07-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),8000)
}
document.addEventListener('click',e=>{
 if(e.target.closest('.skip')){e.preventDefault();$('#main').focus();return}
 if(e.target.closest('a[href^="#"]'))rememberPlace();
 const b=e.target.closest('[data-do]');if(!b)return;
 const action=b.dataset.do,val=b.dataset.val;
 if(action==='scene'){scene=val;render(false)}
 if(action==='clear'){scene=query=moduleFilter='';render(false)}
 if(action==='rate'){$('#range').value=val;math()}
 if(action==='more')b.setAttribute('aria-expanded',b.getAttribute('aria-expanded')!=='true');
 if(action==='jump'){
  const section=$('#'+b.dataset.target);
  section.tabIndex=-1;section.focus({preventScroll:true});section.scrollIntoView();
 }
 if(action==='done'){
  s.done=s.done.includes(id)?s.done.filter(i=>i!==id):[...s.done,id];save();b.innerHTML=s.done.includes(id)?'取消完成标记':'标为完成 '+icon('check');toast(s.done.includes(id)?'完成进度已更新':'已取消完成标记')
 }
 if(['submit','retry','reveal'].includes(action))respond(b.closest('[data-quiz]'),action);
 if(action==='new'){const k='N'+Date.now();s.records[k]={time:Date.now()};save();location.hash='record/'+k}
 if(action==='show-note'){record().shown=true;save();render(false);$('.review').scrollIntoView()}
 if(action==='remove'&&confirm('删除当前这条个人观察和复盘？原始案例仍可使用。')){delete s.records[id];save();location.hash='records'}
 if(action==='deleteNote'&&confirm('删除这一课的个人笔记？')){delete s.notes[val];save();render(false)}
 if(action==='export')download();
 if(action==='import')$('#import').click()
});
document.addEventListener('input',e=>{
 const t=e.target,d=t.dataset;
 if(t.id==='search'){query=t.value;$('#caseList').innerHTML=listCards()}
 if(t.id==='range')math();
 if(d.note){s.notes[d.note]=t.value;save()}
 if(d.field){record()[d.field]=t.value;save()}
 if(d.option!==undefined){
  const box=t.closest('[data-quiz]'),code=box.dataset.quiz;
  s.quiz[code]={...s.quiz[code],checked:selection(box),sent:false};
  box.querySelector('.tip').textContent='';save()
 }
});
document.addEventListener('change',async e=>{
 const t=e.target;
 if(t.id==='module'){moduleFilter=t.value;$('#caseList').innerHTML=listCards()}
 if(t.id==='chooseLesson'&&lesson(t.value))location.hash='lesson/'+t.value+'/notes';
 if(t.id==='import'&&t.files[0]){
  try{
   const data=clean(JSON.parse(await t.files[0].text()));
   if(confirm(`将恢复 ${data.done.length} 课进度、${Object.values(data.quiz).filter(q=>q.sent).length} 道已答题、${Object.keys(data.notes).length} 篇笔记、${Object.keys(data.records).length} 条观察。会替换当前记录，请确保已备份。继续吗？`)){s=data;save();render();toast('已恢复备份')}
  }catch{toast('文件格式不符，请选择 P07 导出的 JSON')}t.value=''
 }
});
// Hash navigation rebuilds main. Keep each entry's position through a reload too.
if('scrollRestoration' in history)history.scrollRestoration='manual';
const positions=new Map();
function rememberPlace(){
 history.replaceState({view:true,y:window.scrollY},'');
}
window.addEventListener('hashchange',e=>{
 const dest=history.state;
 positions.set(e.oldURL,window.scrollY);
 render();
 const y=positions.get(e.newURL)??dest?.y;
 if(dest?.view&&Number.isFinite(y))window.scrollTo(0,y);
 if(!dest?.view)history.replaceState({view:true},'');
});
if(!history.state?.view)history.replaceState({view:true},'');
render();
})();
