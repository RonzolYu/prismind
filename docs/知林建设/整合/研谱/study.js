(() => {
'use strict';
const byId=id=>document.getElementById(id);
const small=matchMedia('(max-width:830px)');
const entries=window.LABRETTO.flatMap(m=>m.cards.map(c=>({...c,unit:m.id+'　'+m.name})));
const survey=window.LABRETTO_SURVEY;
const nav=byId('chapters'),directory=byId('directory'),search=byId('find');
const stages=survey.map(s=>s.code[0]);
const study=byId('lesson');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// Keep the numbers and operation together even in narrow feedback lines.
const prose=s=>esc(s).replace(/\d+(?:\.\d+)?%? [÷＋×＝] \d+(?:\.\d+)?%?/g,'<span class="math">$&</span>');
const letter=i=>String.fromCharCode(65+i);
const letters=a=>a.map(letter).join('、');
const keys=q=>q.options.flatMap(([,ok],i)=>ok?[i]:[]);
const same=(a,b)=>!!a && !!b && a.join()===b.join();
const stepId=i=>'survey/'+stages[i];
const parts=c=>[{prompt:c.task,options:c.options,missing:c.missing},...(c.followups||[])];
const storage='prismind.yan.manual.v1';
const warn=()=>byId('storage-alert').textContent='浏览器未能保存记录，本页关闭前仍可练习。';
function read(){
  try {
    const data=JSON.parse(localStorage.getItem(storage));
    if(data && typeof data.records==='object' && data.records)return data;
  } catch {warn()}
  return {records:{}};
}
const saved=read(),records=saved.records;
// A portal link can open another handbook tab. Merge just this question's change.
function save(changed){
  try {
    const latest=read();
    if(changed)latest.records[changed]=records[changed];
    Object.assign(records,latest.records);
    if(stage>=0)latest.stage=saved.stage;
    localStorage.setItem(storage,JSON.stringify(latest));
  } catch {warn()}
}
// Keep the return address and current subquestion local to this reader tab.
let origin,slotIndex=0;
try {
  origin=sessionStorage.getItem(storage+'.from');
  slotIndex=Number(sessionStorage.getItem(storage+'.part'));
} catch {warn()}
function remember(from,slot){
  origin=from;
  slotIndex=slot;
  try {
    if(origin)sessionStorage.setItem(storage+'.from',origin);
    sessionStorage.setItem(storage+'.part',String(slot));
  } catch {warn()}
}
let item,stage,part,question,key,record,reference,revealed,viewIndex;
const partKey=(c,i)=>c.code+'/'+i;
function status(q,k){
  const r=records[k];
  if(!r?.last)return r?.draft?.length?'已选':'未答';
  return same(r.last,keys(q))?(same(r.first,r.last)?'答对':'已订正'):'待订正';
}
const done=c=>parts(c).every((_,i)=>records[partKey(c,i)]?.last);
const complete=q=>records['survey/'+q.code[0]]?.last;
function countsForPage(){
  if(stage>=0)return question.display==='counts'?item.counts:null;
  return question.counts||item.counts;
}
function switcher(name,labels,active,label){
  return `<div class="switches" role="group" aria-label="${label}">${labels.map((s,i)=>
    `<button type="button" data-${name}="${i}" aria-pressed="${active===i}">${s}</button>`).join('')}</div>`;
}

// The last 40 (or 20) marks always represent people without a reply.
function countPanel(mode=0){
  const {invited:n,replied:r,agreed:a}=countsForPage(), unknown=n-r;
  const wrong=revealed && !same(record.last,keys(question));
  const mark=wrong && stage<0 && part===0;
  const ring=mark && !record.last.includes(2);
  const show=reference||revealed;
  const rows=[['受邀',n],['回复',r],['其中赞同',a]].map(([s,v],i)=>
    `<span>${s} <strong class="${ring && i<2?'ring':''}">${v} 人</strong></span>`).join('');
  const lower=100*a/n, upper=100*(a+unknown)/n;
  const note=[`未回复的 ${unknown} 人，态度未知。`,
    `假设这 ${unknown} 人都不赞同<br>${a} ÷ ${n} ＝ ${lower}%`,
    `假设这 ${unknown} 人都赞同<br>(${a} ＋ ${unknown}) ÷ ${n} ＝ ${upper}%`][mode];
  const marks=['支持','其余','未知'];
  const legend=['已赞同 '+a,'其余回复 '+(r-a),['未回复 ','假设不赞同 ','假设赞同 '][mode]+unknown];
  const dots=Array.from({length:n},(_,i)=>`<i class="dot ${marks[i<a?0:i<r?1:2]}"></i>`).join('');
  return `<div class="survey-counts mode-${mode} ${mark&&!ring?'highlight':''}">
    <div class="example counts" id="case">${rows}</div>
    <div class="grid100" role="img" aria-label="每格一人，${legend.join('，')}">${dots}</div>
    <div class="legend">${legend.map((s,i)=>`<div><i class="dot ${marks[i]}"></i>${s}</div>`).join('')}</div></div>
    ${show?`<div class="assume"><strong>未回复者的态度</strong>
    ${switcher('assume',['实际记录','全不赞同','全赞同'],mode,'切换未回复者假设')}
    <p role="status">${note}</p>
    <div class="bounds">回复者中赞同 ${a} ÷ ${r} ＝ ${100*a/r}%<br>
    全部受邀者中至少 ${lower}%，至多 ${upper}%。<br>
    <strong>${a>n/2?'连下界也已过半。':'仍不能确定过半。'}</strong></div></div>`:''}`;
}

// Both comparisons use the same four cells, with successes followed by attempts.
const groups=[[ [9,10],[24,40] ],[ [32,40],[5,10] ]];
function comparison(mode){
  const values=groups.map(([x,y])=>[[x[0]+y[0],x[1]+y[1]],x,y]);
  const rate=([a,b])=>100*a/b;
  function bars(label,row){
    return `<section><strong>${label}</strong>${values.map((v,i)=>{
      const p=mode===3?null:mode===2?(rate(v[1])+rate(v[2]))/2:rate(v[row]);
      return `<div class="barline"><span>${['旧版','新版'][i]}</span>
        ${p==null?'<span class="no-data">未记录</span>':`<div class="bar" aria-hidden="true"><i style="width:${p}%"></i></div>`}
        <span>${p==null?'—':(mode===2?'':v[row].join('/')+'　')+p+'%'}</span></div>`;
    }).join('')}</section>`;
  }
  return `${switcher('view',['版本合计','按熟悉度','各占一半','按设备'],mode,'切换同一批记录的比较方式')}
    <div class="chart" aria-live="polite">${[
      bars('全部读者',0), bars('熟手',1)+bars('新手',2),
      bars('假设两版的熟手和新手各占一半',0),bars('手机',0)+bars('电脑',0)
    ][mode]}<p>${['成功人数 / 试用人数　·　限时成功率','每层分别比较成功人数 / 试用人数。',
      '按同一比例重算。将每版的熟手成功率与新手成功率相加，再除以 2。','— 表示未记录设备，无法计算。'][mode]}</p></div>`;
}
function previous(){
  if(stage<=0)return '';
  const n=stage-1,q=survey[n],k=stepId(n),r=records[k];
  const line=r?.last?`初选 ${letters(r.first)} · ${status(q,k)}`:'尚未提交';
  const picked=r?.last?.map(i=>letter(i)+'　'+esc(q.options[i][0])).join('<br>');
  return `<details class="previous"><summary>上一步 · ${stages[n]} ${q.tab}　${line}</summary>
    ${picked?`<p>${esc(q.prompt)}</p><p>${picked}</p>`:''}<a href="#${k}">回看「${q.title}」</a></details>`;
}
function source(){
  return `<details id="solution" class="answer" ${reference?'open':''}><summary>查阅原课解读与参考解答</summary>
    <p class="goal" id="goal">学习目标　${esc(item.goal)}</p>
    ${part===2?`<p class="criteria">原例　${esc(item.case)}</p>`:''}
    <p id="formula">${prose(item.formula)}</p>
    <p id="exercise"><strong>再想一步　</strong>${esc(item.exercise)}</p>
    <p id="answer">${esc(item.answer)}</p>
    <p class="criteria"><strong>通过标准　</strong><span id="criteria">${esc(item.criteria)}</span></p>
    </details>`;
}
function evidence(){
  const counts=countsForPage();
  const pair=question.pair?.map(([label,text])=>`<section><strong>${esc(label)}</strong><p>${esc(text)}</p></section>`).join('');
  return `${stage>=0?`<p class="scene" id="question">${esc(question.scene)}</p>`:
    `<p class="question" id="question">${part===2?'换一组回执，结论会改变吗？':esc(item.question)}</p>`}
    ${counts?`<div id="sample">${countPanel(revealed && ((part===1 && record.last.includes(1)) || (stage>=0&&!same(record.last,keys(question))))?1:0)}</div>`:
    pair?`<div id="case" class="pair">${pair}</div>`:
    stage>=0?`<div id="case" class="compare">${comparison(viewIndex)}</div>`:
    `<p id="case" class="example">${esc(item.case)}</p>`}`;
}
function reasons(){
  const correct=keys(question),picked=record.last||[];
  const right=same(correct,picked);
  const rows=question.options.map(([,ok,why],i)=>{
    const hit=picked.includes(i);
    if(!reference&&!right&&!hit&&(!ok||correct.length===1))return '';
    const missed=!reference&&!hit&&ok;
    const tag=reference||right?(ok?'正确':'排除'):missed?'漏选':ok?'选对':'误选';
    return `<li><strong>${letter(i)} · ${tag}</strong>　${prose(missed?question.missing[i]:why)}</li>`;
  }).join('');
  const headline=reference?'参考选择 '+letters(correct):right?'答对了 · '+letters(correct):
    (correct.length>1&&!picked.some(i=>!correct.includes(i))?'还有漏选':'再核对一次');
  const summary=stage>=0?`<p>${esc(question.takeaway)}</p>`:'';
  return `<h3>${headline}</h3><ul>${rows}</ul>${summary}
    ${countsForPage()?'<a href="#sample" id="see-sample">回到百人图，切换两端假设 ↑</a>':''}`;
}
function quiz(){
  const multi=keys(question).length>1;
  const locked=reference||revealed;
  const choices=question.options.map(([text,ok],i)=>{
    const selected=!reference && record.draft.includes(i);
    return `<label><input name="choice" value="${i}" type="${multi?'checkbox':'radio'}"
      ${selected?'checked':''} ${locked?'disabled':''}><b>${letter(i)}</b><span>${prose(text)}</span></label>`;
  }).join('');
  const forward=stage>=0?(stage<7?`<a href="#${stepId(stage+1)}">下一步 · ${survey[stage+1].tab} →</a>`:
    '<button data-recap>回看八步</button>'):(item.followups&&part<2?`<button data-part="${part+1}">下一问 →</button>`:'');
  return `<h2 id="task"><small>${multi?'多选':'单选'}</small>${esc(question.prompt)}</h2>
    <div id="choices" role="group" aria-labelledby="task">${choices}</div>
    ${reference?'':`<div class="actions"><button class="primary" id="grade" ${locked||!record.draft.length?'disabled':''}>
    ${revealed?'已提交':same(record.draft,record.last)?'查看反馈':'提交判断'}</button>
    <span id="trace">${record.first?`初选 ${letters(record.first)} · ${status(question,key)}`:multi?'可选多项，选全再提交':'选一项后提交'}</span></div>`}
    <div id="feedback" tabindex="-1" role="status" ${revealed?`data-result="${same(record.last,keys(question))?'right':'wrong'}"`:''}>${locked?reasons():''}</div>
    ${locked?`<div class="actions">${reference?'<button data-mode="0">回到练习</button>':'<button id="retry">再试一次</button>'}${forward}</div>`:''}`;
}

const anchors=new Map();
for(const unit of window.LABRETTO){
  const section=document.createElement('details'), heading=document.createElement('summary');
  heading.textContent=unit.id+'　'+unit.name;section.append(heading);
  for(const card of unit.cards){
    const link=document.createElement('a'),number=document.createElement('span');
    number.className='num';number.textContent=card.code;link.href='#'+card.code;
    link.append(number,document.createTextNode(card.title));section.append(link);
    anchors.set(card.code,link);
    link.addEventListener('click',()=>{if(link.hash===location.hash) show(true)});
  }
  nav.append(section);
}
function filter(){
  const key=search.value.trim().toLowerCase(),active=item.code;
  let count=0;
  for(const c of entries){
    const link=anchors.get(c.code);
    const match=[c.code,c.title,c.unit,c.question,...c.keywords].join(' ').toLowerCase().includes(key);
    if(match) count++;
    link.hidden=!match;
    link.style.display=match?'':'none';
    if(c.code===active)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  for(const section of nav.children){
    section.hidden=!section.querySelector('a:not([hidden])');
    section.open=key!==''||section.contains(anchors.get(active));
  }
  byId('empty').hidden=count!==0;
  byId('counter').textContent=count+' / '+entries.length;
}
let locateOnOpen=false;
function locateCurrent(){
  if(!locateOnOpen||!directory.open||search.value.trim())return;
  const link=anchors.get(item.code);
  if(!link.getClientRects().length)return;
  nav.scrollTop+=link.getBoundingClientRect().top-nav.getBoundingClientRect().top-(nav.clientHeight-link.offsetHeight)/2;
  locateOnOpen=false;
}
directory.addEventListener('toggle',locateCurrent);
function toolbar(){
  const back=entries.some(c=>c.code===origin)?origin:item.code;
  const next=Math.max(0,stages.indexOf(saved.stage));
  const path=stage>=0?`<a href="#${back}">退出串读 · 回 ${back}</a>`:
    `<a id="enter" href="#${stepId(next)}">${next?'继续调查 · '+stages[next]:'跟着同一份调查走'} →</a>`;
  byId('path').innerHTML=switcher('mode',['练习','查阅'],Number(reference),'阅读方式')+path;
  if(stage>=0)return `<details id="itinerary"><summary>图书馆的两版目录 · 八步调查</summary>
    <div class="stations">${survey.map((s,i)=>`<a href="#${stepId(i)}" ${stage===i?'aria-current="step"':''}>${stages[i]} ${s.tab}</a>`).join('')}</div>
    <a href="#${item.code}">查阅对应篇目 · ${item.code} ${item.title} ↗</a></details>${previous()}`;
  if(item.followups)return switcher('part',parts(item).map((q,i)=>
    (i+1)+' '+['范围','判断','换样'][i]+(status(q,partKey(item,i))==='待订正'?' · 改':records[partKey(item,i)]?.last?' ✓':'')),part,'取样三问');
  return '';
}
function ledger(){
  const progress=stage>=0?`调查已答 ${survey.filter(complete).length} / 8 步`:
    `手册已练 ${entries.filter(done).length} / ${entries.length} 篇`;
  const remain=entries.find(c=>!done(c));
  const list=stage>=0?survey.map((s,i)=>{
    const k=stepId(i),r=records[k];
    return `<li><a href="#${k}">${stages[i]} ${s.tab} · ${s.title}</a>
      <div>${r?.last?'初选 '+letters(r.first)+' → 最近 '+letters(r.last)+' · ':''}${status(s,k)}</div>
      ${r?.last?esc(s.takeaway):''}</li>`;
  }).join(''):window.LABRETTO.map(u=>{
    const wrong=u.cards.flatMap(c=>parts(c).flatMap((q,i)=>status(q,partKey(c,i))==='待订正'?
      [`<a href="#${c.code}" data-review="${i}">${c.code}${c.followups?' 第'+(i+1)+'问':''}</a>`]:[]));
    return `<li>${u.id} ${esc(u.name)}　${u.cards.filter(done).length} / ${u.cards.length}
      ${wrong.length?' · 待订正 '+wrong.join(' '):''}</li>`;
  }).join('');
  const first=remain?parts(remain).findIndex((_,i)=>!records[partKey(remain,i)]?.last):0;
  const jump=stage>=0?'<a href="#survey/A">回到第一步</a>':
    remain?`<a href="#${remain.code}" data-review="${first}">从首篇未完成处继续 · ${remain.code}</a>`:'';
  byId('ledger').innerHTML=`<details id="recap"><summary>${progress}　·　${stage>=0?'回看判断':'查看进度'}</summary>
    <ul>${list}</ul>${jump}<p>只统计提交过的题。C06 三问都提交后计一篇。查阅不计入进度。</p></details>`;
}
function render(){
  question=stage>=0?survey[stage]:parts(item)[part];
  key=stage>=0?stepId(stage):partKey(item,part);
  record=records[key]||{draft:[]};
  const heading=stage>=0?question.title:item.title;
  document.title=(stage>=0?'调查 '+stages[stage]:item.code)+'　'+heading+' · 研谱 Labretto';
  byId('unit').textContent=stage>=0?stages[stage]+'　'+question.tab+' · 调查串读':item.unit;
  byId('position').textContent=stage>=0?'第 '+(stage+1)+' / 8 步':item.code+'　·　第 '+(entries.indexOf(item)+1)+' / '+entries.length+' 篇';
  study.innerHTML=`${toolbar()}<h1 id="title">${esc(heading)}</h1>${evidence()}${quiz()}${stage<0?source():''}`;
  ledger();
}
function show(move){
  const hash=location.hash.slice(1);
  stage=stages.findIndex((_,i)=>stepId(i)===hash);
  item=entries.find(c=>c.code===(stage>=0?survey[stage].code:hash))||entries[0];
  part=stage<0&&item.followups&&[1,2].includes(slotIndex)?slotIndex:0;
  viewIndex=survey[stage]?.display==='weights'?2:0;
  if(stage>=0){saved.stage=stages[stage];save()}
  reference=revealed=false;
  render();
  for(const dir of [-1,1]){
    const i=(stage>=0?stage:entries.indexOf(item))+dir;
    const target=stage>=0?survey[i]:entries[i],a=byId(dir===-1?'prev':'next');
    a.hidden=!target;
    if(target){
      a.href='#'+(stage>=0?stepId(i):target.code);
      a.textContent=dir===-1?'← '+target.title:target.title+' →';
    }
  }
  if(move)search.value='';
  filter();
  if(small.matches)directory.open=false;
  locateOnOpen=true;
  locateCurrent();
  if(move){byId('reading').focus({preventScroll:true});window.scrollTo(0,0)}
}
function reveal(id){
  const block=byId(id);
  block.scrollIntoView({block:'start'});
  block.focus({preventScroll:true});
}
function commit(){
  records[key]=record;
  save(key);
}
study.addEventListener('change',e=>{
  if(!e.target.matches('#choices input')||reference||revealed)return;
  record.draft=Array.from(study.querySelectorAll('input:checked'),el=>Number(el.value));
  commit();
  const submit=byId('grade');
  submit.disabled=!record.draft.length;
  submit.textContent=same(record.draft,record.last)?'查看反馈':'提交判断';
});
byId('reading').addEventListener('click',e=>{
  const hit=e.target.closest('button,a');
  if(!hit)return;
  const {part:slot,mode,assume,view,recap,review}=hit.dataset;
  if(review!=null&&hit.hash==='#C06')remember(origin,Number(review));
  if(hit.id==='enter'){
    remember(item.code,slotIndex);
  }else if(hit.id==='see-sample'){
    e.preventDefault();
    reveal('sample');
    study.querySelector('[data-assume][aria-pressed=true]').focus({preventScroll:true});
  }else if(hit.id==='grade' && record.draft.length && !revealed && !reference){
    record.first??=record.draft.slice();
    record.last=record.draft.slice();
    commit();
    revealed=true;
    render();
    reveal('feedback');
  }else if(hit.id==='retry'){
    record.draft=[];
    commit();
    revealed=false;
    render();
    reveal('task');
    study.querySelector('input').focus({preventScroll:true});
  }else if(mode!=null||slot!=null){
    if(slot!=null){
      part=Number(slot);
      remember(origin,part);
    }
    reference=mode==='1';
    revealed=false;
    render();
    reveal('reading');
    const pressed=byId('reading').querySelector(mode!=null?'[data-mode][aria-pressed=true]':'[data-part][aria-pressed=true]');
    pressed.focus({preventScroll:true});
  }else if(assume!=null||view!=null){
    if(assume!=null)byId('sample').innerHTML=countPanel(Number(assume));
    else {
      viewIndex=Number(view);
      byId('case').innerHTML=comparison(viewIndex);
    }
    study.querySelector(assume!=null?'[data-assume][aria-pressed=true]':'[data-view][aria-pressed=true]').focus({preventScroll:true});
  }else if(recap!=null){
    byId('recap').open=true;
    reveal('recap');
  }else if(hit.hash===location.hash && hit.hash){
    e.preventDefault();
    show(true);
  }
});
search.addEventListener('input',()=>{
  filter();
  if(search.value.trim())nav.scrollTop=0;
  else{locateOnOpen=true;locateCurrent()}
});
document.querySelector('.skip').addEventListener('click',event=>{
  event.preventDefault();
  byId('reading').focus();
});
addEventListener('hashchange',()=>show(true));
small.addEventListener('change',()=>{directory.open=!small.matches;locateOnOpen=true;locateCurrent()});
show(false);
})();
