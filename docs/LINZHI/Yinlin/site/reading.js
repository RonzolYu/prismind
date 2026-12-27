(()=>{
'use strict';
const {name,rows,slug,hint}=window.PUBLIC_COURSE;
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
function directory(){
 document.title=name+' · 知谱';
 main.innerHTML='<div class="legend">课程目录 · '+rows.length+' 课 · 已完成 '+number()+' 课</div><h1>'+name+'</h1><p class="hint">'+esc(hint)+'</p><form role="search"><input type="search" aria-label="按课号或标题查询" placeholder="搜索课号、标题或主题"><button type="reset">清空</button></form><div id="list"></div>';
 const input=main.querySelector('input'),list=main.querySelector('#list');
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
function read(r){
 const idx=rows.indexOf(r),data=record[r.id]??={};
 document.title=r.id+' '+r.title+' · '+name;
 const refs=ids=>ids.map(i=>byId.get(i)).filter(Boolean).map(x=>link(x)).join(' · ');
 const answer=r.answer?'<details class="solution"><summary>参考解答与核验</summary>'+block(r.answer)+'</details>':'';
 const quiz=r.quiz?'<h2>随堂练习</h2><p>'+esc(r.quiz.q)+'</p><div class="answers">'+r.quiz.options.map((v,i)=>'<button type="button" aria-pressed="false" data-option="'+i+'">'+String.fromCharCode(65+i)+'　'+esc(v)+'</button>').join('')+'</div><div class="result" role="status"></div>':'';
 const interview=r.interview?'<h2>追问</h2><p>'+esc(r.interview[0])+'</p><details><summary>回答思路</summary>'+block(r.interview[1])+'</details>':'';
 main.innerHTML='<div class="legend"><span>'+r.id+'　'+esc(r.module)+'</span><a href="#map">目录</a></div><h1>'+esc(r.title)+'</h1><p class="lead">'+esc(r.lead)+'</p>'+
 (r.pre.length?'<p class="hint">先修课　'+refs(r.pre)+'</p>':'')+
 r.blocks.map(([title,v])=>'<section><h2>'+esc(title)+'</h2>'+(title==='公式与算法'?'<pre>'+esc(v)+'</pre>':block(v))+'</section>').join('')+
 '<h2>动手练习</h2><p class="hint">'+esc(hint)+'</p><p class="prompt">'+esc(r.task)+'</p><textarea aria-label="练习记录" placeholder="写下推导、作答或观察记录" maxlength="12000"></textarea><small id="storage">仅保存在当前浏览器</small>'+answer+quiz+interview+
 (r.related.length?'<div class="links">延伸阅读　'+refs(r.related)+'</div>':'')+
 '<div class="pager">'+(idx?link(rows[idx-1],'← 上一课'):'<a href="#map">目录</a>')+'<button type="button" id="done"></button>'+(idx<rows.length-1?link(rows[idx+1],'下一课 →'):'<a href="#map">目录</a>')+'</div>';
 const note=main.querySelector('textarea'),done=main.querySelector('#done');
 note.value=data.note||'';note.oninput=()=>{data.note=note.value;save()};
 function status(){done.textContent=data.done?'已完成 · 撤销':'标记完成';done.setAttribute('aria-pressed',String(!!data.done))}
 done.onclick=()=>{data.done=!data.done;save();status()};status();
 if(!r.quiz)return;
 const {options,correct,why}=r.quiz,buttons=[...main.querySelectorAll('[data-option]')];
 function select(x){
  buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(x===i));b.dataset.match=(x===i&&i!==correct)?'no':'yes'});
  const result=main.querySelector('.result');
  result.innerHTML='<strong>'+(x===correct?'回答正确':'参考答案　'+esc(options[correct]))+'</strong>'+block(why);
 }
 buttons.forEach((b,i)=>b.onclick=()=>{data.answer=i;save();select(i)});
 if(Number.isInteger(data.answer))select(data.answer);
}
function show(){const r=rows.find(x=>location.hash==='#'+x.hash);if(r)read(r);else directory();window.scrollTo(0,0);main.focus({preventScroll:true})}
window.addEventListener('hashchange',show);show();
})();