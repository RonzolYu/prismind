(()=>{
'use strict';
const {name,rows,slug,hint,moved={}}=window.PUBLIC_COURSE;
const key='prismind.read.'+slug+'.v1';
const main=document.querySelector('main');
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const byId=new Map(rows.map(r=>[r.id,r]));
const link=(r,label)=>'<a href="#'+r.hash+'">'+esc(label||r.id+' '+r.title)+'</a>';
const number=()=>rows.filter(r=>record[r.id]?.done).length;
let record={};
try{record=JSON.parse(localStorage.getItem(key))||{}}catch{}
function save(){
  try{localStorage.setItem(key,JSON.stringify(record))}catch{document.getElementById('storage').textContent='浏览器未启用存储，本次笔记和进度只在此页保留。'}
}
const letters='ABCD';
function values(row,slot){
 const item=record[row.id], saved=item?.answers?.[slot];
 if(saved)return saved;
 // The previous edition stored a single option number. Keep the original order.
 if(slot==='quiz'&&Number.isInteger(item?.answer)&&row.quiz.options[item.answer]!=null){
  const pick=letters[item.answer];return {first:pick,last:pick};
 }
 return {};
}
const questions=row=>['predict','quiz','reason','extra'].filter(k=>row[k]);
function review(){
 const misses=rows.filter(r=>questions(r).some(k=>{
  const {last}=values(r,k);return last&&last!==r[k].key;
 }));
 return misses.length?'<details class="mistakes"><summary>待订正 · '+misses.length+' 课</summary>'+misses.map(r=>link(r)).join('')+'</details>':'';
}
// 迁到美谱的课仍可从这里找到，旧网址直接转到新课。
function away(){
 const list=Object.entries(moved);
 return list.length?'<section id="moved"><h2>日常形象与视觉设计</h2><p class="hint">这八课已迁入美谱，并扩充为八个分册。</p>'+list.map(([id,m])=>'<a class="away" href="'+esc(m.url)+'"><em>'+id+'</em>'+esc(m.title)+'<span>美谱</span></a>').join('')+'</section>':'';
}
function directory(){
 document.title=name+' · 知谱';
 main.innerHTML='<div class="legend">课程目录 · '+rows.length+' 课 · 已完成 '+number()+' 课</div><h1>'+name+'</h1><p class="hint">'+esc(hint)+'</p><form role="search"><input type="search" aria-label="按课号或标题查询" placeholder="搜索课号、标题或主题"><button type="reset">清空</button></form><div id="list"></div>'+away();
 const input=main.querySelector('input'),list=main.querySelector('#list');
 list.insertAdjacentHTML('beforebegin',review());
 function refresh(){
  const needle=input.value.toLowerCase().trim();let section='',body='';
  for(const r of rows){
   if(![r.id,r.title,r.module,r.lead].join(' ').toLowerCase().includes(needle))continue;
   if(r.module!==section){section=r.module;body+='<h2>'+esc(section)+'</h2>'}
   body+='<a class="lesson" href="#'+r.hash+'"><em>'+r.id+'</em>'+esc(r.title)+'<span>'+(record[r.id]?.done?'已完成':'→')+'</span></a>';
  }list.innerHTML=body||'<p>没有匹配的课程。</p>';
 }
 input.oninput=refresh;
 const form=main.querySelector('form');
 form.onsubmit=e=>{e.preventDefault();list.querySelector('a')?.click()};
 form.onreset=e=>{e.preventDefault();input.value='';refresh();input.focus()};refresh();
}
function block(text){
 if(Array.isArray(text))return '<ol>'+text.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>';
 const lines=text.trim().split('\n');
 if(lines.some(x=>x.startsWith('|')&&x.endsWith('|'))&&!lines.every(x=>x.startsWith('|')&&x.endsWith('|'))){
  const groups=[];
  for(const x of lines){
   const row=x.startsWith('|')&&x.endsWith('|');
   if(!groups.length||groups[groups.length-1].row!==row)groups.push({row,lines:[]});
   groups[groups.length-1].lines.push(x);
  }
  return groups.map(g=>block(g.lines.join('\n'))).join('');
 }
 if(lines.length>1&&lines.every(x=>x.startsWith('|')&&x.endsWith('|'))){
  const cells=lines.filter(s=>!/^[| :\-]+$/.test(s)).map((s,i)=>'<tr>'+s.slice(1,-1).split('|').map(c=>i?'<td>'+esc(c)+'</td>':'<th>'+esc(c)+'</th>').join('')+'</tr>');
  return '<div class="tablewrap"><table>'+cells.join('')+'</table></div>';
 }
 return '<p>'+esc(text)+'</p>';
}
function panel(q,slot){
 const multiple=q.key.length>1;
 const heading={predict:'先做预测',quiz:'随堂判断',reason:'选择依据',extra:'换个情境'}[slot];
 return '<section class="test" id="'+slot+'" aria-labelledby="title-'+slot+'">'+
  '<small>'+heading+' · '+(multiple?'多选，选好后提交':'单选')+'</small><h3 id="title-'+slot+'">'+esc(q.q)+'</h3>'+
  '<div class="answers">'+q.options.map((text,i)=>'<button type="button" data-option="'+i+'" data-letter="'+letters[i]+'" aria-label="'+letters[i]+'　'+esc(text)+'" aria-pressed="false">'+esc(text)+'</button>').join('')+'</div>'+
  '<div class="controls"><button type="button" class="submit" hidden>提交选择</button><button type="button" class="again" hidden>重新选择</button><small></small></div>'+
  '<div class="result" role="status"></div></section>';
}
function bind(row,slot,data,sync){
 const box=main.querySelector('#'+slot),q=row[slot],multi=q.key.length>1;
 const opts=[...box.querySelectorAll('[data-option]')],out=box.querySelector('.result');
 const submit=box.querySelector('.submit'),again=box.querySelector('.again'),info=box.querySelector('.controls small');
 const state=values(row,slot);
 function display(){
  const editing=state.draft!=null,pick=editing?state.draft:(state.last||''),graded=!editing&&!!pick;
  submit.hidden=!multi||graded;submit.disabled=!pick;again.hidden=!graded;
  info.textContent=graded&&state.first!==pick?'初选 '+state.first+'　最近 '+pick:multi&&!graded?'已选 '+pick.length+' 项':'';
  const messages=[],shown=new Set();
  opts.forEach((btn,i)=>{
   const code=letters[i],chosen=pick.includes(code),right=q.key.includes(code);
   btn.setAttribute('aria-pressed',String(chosen));
   if(graded&&chosen!==right)btn.dataset.match='no';else delete btn.dataset.match;
   if(graded&&(pick===q.key?right:chosen!==right)&&!shown.has(q.hints[i])){
    shown.add(q.hints[i]);
    messages.push('<p><b>'+(right?(chosen?'选对 ':'漏选 '):'误选 ')+code+'</b>　'+esc(q.hints[i])+'</p>');
   }
  });
  out.innerHTML=graded?'<strong>'+(pick===q.key?'回答正确':'所选 '+pick+'　·　参考答案 '+q.key)+'</strong>'+messages.join(''):'';
 }
 function persist(){
  (data.answers??={})[slot]=state;save();display();sync();
 }
 function grade(pick){
  if(!pick)return;
  state.first??=pick;state.last=pick;delete state.draft;
  if(slot==='quiz'&&!multi)data.answer=letters.indexOf(pick);
  persist();
 }
 opts.forEach((b,i)=>b.onclick=()=>{
  if(!multi)return grade(letters[i]);
  const selected=state.draft??state.last??'';
  state.draft=opts.map((_,j)=>selected.includes(letters[j])!==(j===i)?letters[j]:'').join('');
  persist();
 });
 submit.onclick=()=>{grade(state.draft);again.focus({preventScroll:true})};
 again.onclick=()=>{state.draft='';persist();opts[0].focus()};
 display();
}
function read(r){
 const idx=rows.indexOf(r),data=record[r.id]??={};
 document.title=r.id+' '+r.title+' · '+name;
 const refs=ids=>ids.map(i=>byId.get(i)).filter(Boolean).map(x=>link(x)).join(' · ');
 const answer=r.answer?'<h3>解答与核验</h3>'+block(r.answer):'';
 const interview=r.interview?'<details><summary>延伸阅读 · '+esc(r.interview[0])+'</summary>'+block(r.interview[1])+'</details>':'';
 const slots=questions(r);
 const missed=()=>slots.find(k=>values(r,k).last&&values(r,k).last!==r[k].key);
 main.innerHTML='<div class="legend"><span>'+r.id+'　'+esc(r.module)+'</span><button type="button" class="jump">去练习</button><a href="#map">目录</a></div><h1>'+esc(r.title)+'</h1><p class="lead">'+esc(r.lead)+'</p>'+
 (r.pre.length?'<p class="hint">先修课　'+refs(r.pre)+'</p>':'')+
 (r.predict?panel(r.predict,'predict'):'')+(slug==='Zhelin'?panel(r.quiz,'quiz'):'')+
 r.blocks.map(([title,v])=>'<section><h2>'+esc(title)+'</h2>'+(title==='公式与算法'?'<pre>'+esc(v)+'</pre>':block(v))+'</section>').join('')+
 (slug==='Zhelin'?'<button class="jump" type="button">回看判断</button>':'<h2>随堂练习</h2>'+slots.filter(k=>k!=='predict').map(k=>panel(r[k],k)).join(''))+
 '<details class="solution"><summary>选读 · 原课任务与思路</summary><p class="hint">以下供延伸阅读，完成选择题无需操作或提交作品。</p><p class="prompt">'+esc(r.task)+'</p>'+answer+'</details>'+interview+
 '<details class="notes"><summary>个人笔记（可选）</summary><textarea aria-label="个人笔记" maxlength="12000"></textarea></details><small id="storage">进度与笔记仅保存在当前浏览器</small>'+
 (r.related.length?'<div class="links">延伸阅读　'+refs(r.related)+'</div>':'')+
 '<div class="pager">'+(idx?link(rows[idx-1],'← 上一课'):'<a href="#map">目录</a>')+'<button type="button" id="done"></button>'+(idx<rows.length-1?link(rows[idx+1],'下一课 →'):'<a href="#map">目录</a>')+'</div>';
 const note=main.querySelector('textarea'),done=main.querySelector('#done');
 note.value=data.note||'';note.oninput=()=>{data.note=note.value;save()};
 function status(){done.textContent=data.done?'已完成 · 撤销':'标记完成';done.setAttribute('aria-pressed',String(!!data.done))}
 done.onclick=()=>{data.done=!data.done;save();status()};status();
 const sync=()=>{main.querySelector('.legend .jump').textContent=missed()?'去订正':'去练习'};
 slots.forEach(k=>bind(r,k,data,sync));sync();
 main.querySelectorAll('.jump').forEach(button=>button.onclick=()=>{
  const el=main.querySelector('#'+(missed()||slots[0]));
  el.scrollIntoView({block:'start'});el.querySelector('[data-option]').focus({preventScroll:true});
 });
}
function show(){const old=location.hash.match(/^#course\/(\w+)$/);if(old&&Object.hasOwn(moved,old[1])){location.replace(moved[old[1]].url);return}const r=rows.find(x=>location.hash==='#'+x.hash);if(r)read(r);else directory();window.scrollTo(0,0);main.focus({preventScroll:true})}
window.addEventListener('hashchange',show);show();
})();