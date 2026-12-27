'use strict';
(() => {
const {lessons:L,questions:Q}=window.P04;
const byId=Object.fromEntries(Q.map(q=>[q.id,q])), $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const esc=x=>String(x??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
const pad=n=>String(n).padStart(2,'0'), date=t=>new Date(t).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—', letter=i=>'ABCD'[i], sum=a=>a.filter(Boolean).length, unique=a=>[...new Set(a)];
const textAns=q=>q.mode==='choice'?q.answer+'　'+q.options[q.answer.charCodeAt(0)-65]:q.answer;
const formula=s=>esc(s).replace(/_\{([^}]+)\}/g,'<sub>$1</sub>').replace(/_([XYDθ]+)/g,'<sub>$1</sub>').replace(/\^\(([^)]+)\)/g,'<sup>$1</sup>').replaceAll('　　','<br>');
const paths={
 book:'M3 5Q8 3 12 6Q16 3 21 5V20Q16 18 12 21Q8 18 3 20ZM12 6V21',
 arrow:'M4 12H20M14 6L20 12L14 18',chev:'M9 5L16 12L9 19',back:'M20 12H4M10 6L4 12L10 18',
 search:'M17 10.5A6.5 6.5 0 1 1 4 10.5A6.5 6.5 0 1 1 17 10.5ZM16 16L21 21',
 check:'M4 12L9 17L20 6',close:'M5 5L19 19M19 5L5 19',
 archive:'M4 9H20V20H4ZM3 4H21V9H3ZM10 13H14',
 shuffle:'M3 6H6Q8 6 10 9M14 15Q16 18 18 18H21M18 15L21 18L18 21M3 18H6C10 18 14 6 18 6H21M18 3L21 6L18 9',
 stats:'M4 19V13H7V19ZM11 19V5H14V19ZM18 19V9H21V19Z',
 watch:'M20 14A8 8 0 1 1 4 14A8 8 0 1 1 20 14M10 2H14M12 2V6M18 8L20 6M12 14L15 10',
 star:'M12 3L14.9 8.8L21.5 9.8L16.7 14.3L17.8 21L12 17.9L6.2 21L7.3 14.3L2.5 9.8L9.1 8.8Z',
 cap:'M2 9L12 4L22 9L12 14ZM6 11V16Q12 21 18 16V11M22 9V16',
 code:'M7 7L2 12L7 17M17 7L22 12L17 17M14 4L10 20',
 pen:'M4 15L16 3L21 8L9 20L3 21ZM13 6L18 11M4 15L9 20M14 20H21',
 list:'M9 6H21M9 12H21M9 18H21M3 6H4M3 12H4M3 18H4',
 target:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 12H12.1',
 download:'M3 16V21H21V16M12 3V16M7 11L12 16L17 11',
 up:'M3 16V21H21V16M12 16V3M7 8L12 3L17 8',
};
const ic=(key,size=18,fill='none')=>`<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
const main=$('#main'), modal=$('#modal'), KEY='zhilin.p04.practice.v1', modes=['基础','进阶','挑战'];
const units=['全部课程','概率基础','分布与变换','数字特征与极限','统计与应用'];
const unit=n=>n<=4?1:n<=12?2:n<=16?3:4;
const topics=l=>unique(Q.filter(q=>q.lesson===l).map(q=>q.topic));
const navs={home:'章节学习',practice:'专项练习',exam:'模拟考试',list:'错题收藏',stats:'学习统计'};
const blank=()=>({format:'P04/1',done:[],last:0,stars:[],history:[],runs:[],active:null,notes:{}});
let S=blank(), persist=true, timer, noticeTimer, filter=0, term='', folder='wrong', config={}, route='', serial=0, authError=false;
function toast(s){$('#notice').textContent=s;$('#notice').className='show';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').className='',3100)}
function warning(){ $('#alert').textContent=authError?'本地记录格式异常，已暂停覆盖。可导入有效的 P04 备份恢复。':persist?'':'浏览器未能保存本次记录。请在关闭前导出 JSON 备份。'}
function save(){
 if(!authError)try{localStorage.setItem(KEY,JSON.stringify(S));persist=true}catch{persist=false}
 warning();
}
function dialog(title,html,fn,label='确定'){
 modal.innerHTML=`<div class="row"><h2>${title}</h2><button class="icon" data-act="close" aria-label="关闭">${ic('close')}</button></div>${html}${fn?`<div class="buttons end"><button data-act="close" class="sub">取消</button><button class="primary" id="yes">${label}</button></div>`:''}`;
 if(fn)$('#yes').onclick=()=>{modal.close();fn()};
 if(!modal.open)modal.showModal();
}
const bool=b=>typeof b==='boolean', str=t=>typeof t==='string', validTime=t=>Number.isSafeInteger(t)&&t>0&&t<8640000000000000;
function validate(s){
 const arr=(x,f)=>Array.isArray(x)&&x.every(f), known=i=>str(i)&&Object.hasOwn(byId,i), id=i=>Number.isInteger(i)&&i>=1&&i<=24;
 const set=(x,f)=>arr(x,f)&&unique(x).length===x.length, obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const entry=h=>obj(h)&&known(h.id)&&bool(h.ok)&&validTime(h.time)&&str(h.input)&&h.input.length<=4000&&str(h.run)&&bool(h.exam);
 if(!obj(s)||s.format!=='P04/1'||!set(s.done,id)||!(s.last===0||id(s.last))||!set(s.stars,known)||!arr(s.history,entry)||
 !obj(s.notes)||!Object.entries(s.notes).every(([k,v])=>String(Number(k))===k&&id(Number(k))&&str(v)&&v.length<=4000)||
 !arr(s.runs,r=>obj(r)&&str(r.key)&&validTime(r.time)&&bool(r.exam)&&Number.isInteger(r.count)&&r.count>0&&r.count<=Q.length&&Number.isInteger(r.correct)&&r.correct>=0&&r.correct<=r.count&&Number.isFinite(r.elapsed)&&r.elapsed>=0))return false;
 let a=s.active;
 if(a===null)return true;
 if(!obj(a)||!str(a.key)||!bool(a.exam)||!validTime(a.start)||!(a.exam?validTime(a.deadline)&&a.deadline>a.start:a.deadline===0)||!set(a.ids,known)||!a.ids.length||!Number.isInteger(a.i)||a.i<0||a.i>=a.ids.length||!obj(a.inputs)||!obj(a.mark)||!set(a.shown,i=>a.ids.includes(i))||!set(a.flags,i=>a.ids.includes(i)))return false;
 return (!a.exam||(!a.shown.length&&!Object.keys(a.mark).length&&a.ids.every(i=>byId[i].mode!=='self')))&&Object.entries(a.inputs).every(([i,v])=>a.ids.includes(i)&&str(v)&&v.length<=4000)&&Object.entries(a.mark).every(([i,b])=>a.ids.includes(i)&&bool(b));
}
try{let raw=localStorage.getItem(KEY);if(raw){let x=JSON.parse(raw);if(!validate(x))throw Error();S=x}}catch(e){if(e.name==='SecurityError')persist=false;else authError=true}
warning();
function records(){
 dialog('学习记录',`<p>已完成 ${S.done.length} 课，累计批改 ${S.history.length} 次，收藏 ${S.stars.length} 题。</p><p>记录保存在当前浏览器中。切换浏览器、网站地址或设备前，请先导出。备份包含课程笔记、作答、组卷和进行中的进度。</p><div class="buttons"><button class="primary" data-act="export">${ic('download')}导出记录</button><button class="sub" data-act="import">${ic('up')}导入记录</button></div><p class="dim">仅接受本课程的 JSON 文件。导入后将替换当前记录，计时沿用原截止时间。</p>`);
}
$('#records').innerHTML=ic('archive')+'学习记录';
$('#records').onclick=records;
$('#file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';
 try{
  const data=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
  if(!validate(data))throw Error();
  dialog('确认导入',`<p>备份包含 ${data.done.length} 课完成记录、${data.history.length} 次作答与 ${data.stars.length} 道收藏。当前浏览器中的 P04 记录将被替换。</p>`,()=>{authError=false;S=data;save();go('home');toast('已导入学习记录')},'替换并导入');
 }catch{dialog('无法导入','<p>文件损坏、题号不存在或版本不兼容。当前记录未改变。</p>')}
};
function download(){
 let a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));
 a.href=u;a.download='P04-学习记录-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);
}
const latest=()=>new Map(S.history.map(h=>[h.id,h])), wrong=()=>[...latest().values()].filter(h=>!h.ok).reverse().map(h=>h.id);
function meter(a,b){return `<div class="meter"><b style="width:${b?100*a/b:0}%"></b></div>`}
function go(h){if(location.hash==='#'+h)render();else location.hash=h}
function title(t,info,act=''){return `<div class="row title"><div><h1>${t}</h1><p class="dim">${info}</p></div>${act}</div>`}
function back(h,t){return `<a class="link" href="#${h}">${ic('back',16)}${t}</a>`}
function plot(){
 // Sample φ at display resolution. The pointer is a native range control.
 const points=Array.from({length:301},(_,i)=>`${i/3}% ${(100-96*Math.exp(-0.5*((i-150)/50)**2)).toFixed(3)}%`);
 const edge=points.join(','),poly=`polygon(0 100%,${edge},100% 100%)`;
 return `<div class="plot"><div class="plotCap"><span>标准正态分布</span><output id="phi"></output></div><div class="axis">
 <div class="density" style="clip-path:${poly}"></div><div class="ink" style="clip-path:polygon(${edge},${points.reverse().map(s=>s.replace(/ ([\d.]+)%/,(_,v)=>' '+(+v+1.7)+'%')).join(',')})"></div>
 <div id="cut"><i></i></div><input type="range" min="-3" max="3" step="0.01" value="1" aria-label="调整标准正态分布上限 z" title="拖动或按方向键，查看标准正态左尾概率"></div>
 <div class="ticks">${[-3,-2,-1,0,1,2,3].map(v=>`<small>${v}</small>`).join('')}</div></div>`;
}
function draw(){
 const z=+$('.plot input').value, n=240,d=z/n,fn=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
 let v=fn(0)+fn(z);for(let i=1;i<n;i++)v+=(i%2?4:2)*fn(i*d);
 $('#phi').textContent=`P(Z ≤ ${z.toFixed(2)}) = ${(0.5+v*d/3).toFixed(4)}`;
 $('.axis').style.setProperty('--cut',100*(z+3)/6+'%');$('#cut').style.height=96*Math.exp(-z*z/2)+'%';
}
function home(){
 let count=latest().size,ok=sum(S.history.map(x=>x.ok)), next=S.last&&!S.done.includes(S.last)?S.last:L.find(l=>!S.done.includes(l.id))?.id||S.last||1;
 const short=[['pen','基础计算','基础计算'],['cap','考研模拟','考研模拟'],['code','计算机面试','计算机面试'],['watch','限时测试','exam']];
 main.innerHTML=`<section class="hero"><div><div class="eyebrow"><b>P04</b><span></span>数学课程</div><h1>概率统计与专项训练</h1>
 <div class="meta">${L.length} 课 <i></i> ${Q.length} 道习题 <i></i> ${unique(Q.map(q=>q.type)).length} 类题型</div>
 <div class="buttons"><a class="primary" href="#lesson/${next}">${S.last?'继续学习':'开始学习'}${ic('arrow')}</a><a class="sub" href="#exam">${ic('shuffle')}随机组卷</a></div>
 </div>${plot()}</section>
 <div class="mobileTools"><button class="sub" data-act="diagnose">${ic('target')}全课诊断</button><a class="sub" href="#guide">${ic('book')}考前速查</a></div>
 <div class="layout home"><section><div class="row dirTitle"><h2>课程目录</h2><label class="search">${ic('search',16)}<input type="search" id="find" placeholder="搜索课程或知识点" aria-label="搜索课程或知识点" value="${esc(term)}"></label></div>
 <div class="tabs">${units.map((u,i)=>`<button data-act="unit" data-val="${i}" class="${i===filter?'on':''}"><span>${u}</span><span>${['全部','概率基础','分布变换','特征与极限','统计应用'][i]}</span></button>`).join('')}</div><div class="paper" id="chapters"></div></section>
 <aside><div class="paper pad"><div class="row"><h3>学习进度</h3><a class="link" href="#stats">查看统计 ${ic('chev',14)}</a></div>
 <div class="row learnStat"><span><strong>${S.done.length}</strong> / 24 课</span><b>${pct(S.done.length,24)}</b></div>${meter(S.done.length,24)}
 <div class="numbers">${[[count,'已练题目'],[pct(ok,S.history.length),'正确率'],[wrong().length,'待复习']].map(([x,v])=>`<div><b>${x}</b>${v}</div>`).join('')}</div></div>
 <div class="paper pad"><h3>快捷训练</h3><button class="quick" data-act="diagnose"><span class="box b4">${ic('target')}</span>全课诊断<small>24 题</small>${ic('chev',16)}</button>${short.map(([icon,name,k],i)=>`<a class="quick" href="#${k==='exam'?'exam':'practice/type/'+encodeURIComponent(k)}"><span class="box b${i}">${ic(icon)}</span>${name}${ic('chev',16)}</a>`).join('')}<a class="quick" href="#guide"><span class="box">${ic('book')}</span>考前速查${ic('chev',16)}</a></div></aside></div>`;
 $('.plot input').oninput=draw;draw();
 $('#find').oninput=e=>{term=e.target.value;chapters()};chapters();
}
function chapters(){
 let m=latest();
 $('#chapters').innerHTML=L.filter(l=>(!filter||unit(l.id)===filter)&&[l.title,pad(l.id),...topics(l.id)].join(' ').toLowerCase().includes(term.trim().toLowerCase())).map(l=>{
 let n=l.id, c=Q.filter(q=>q.lesson===n&&m.has(q.id)).length,done=S.done.includes(n);
 return `<a class="chapter" href="#lesson/${n}"><span class="index">${pad(n)}</span><div><h3>${l.title}</h3><small>${esc(topics(n).join(' · '))}</small></div><span class="count">${c?c+'/9 题':'9 题'}</span><span class="dot ${done?'finished':S.last===n?'read':''}" title="${done?'已完成':S.last===n?'最近阅读':'未完成'}">${done?ic('check',13):''}</span>${ic('chev',17)}</a>`
 }).join('')||empty('没有匹配课程，请切换分类或搜索其他关键词。');
}
const empty=s=>`<p class="empty">${s}</p>`;
const ol=steps=>`<ol>${steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`;
function lesson(n){
 let l=L[n-1];if(!l)return go('home');S.last=n;save();
 main.innerHTML=`${back('home','课程目录')}<div class="layout"><article class="paper pad large"><span class="label">第 ${pad(n)} 课　/　${units[unit(n)]}</span>
 <h1>${l.title}</h1><p>${esc(l.lead)}</p><div class="formula">${formula(l.formula)}</div><h2>解题方法</h2>${ol(l.method)}
 <h2>例题演算</h2><p class="stem">${esc(l.example)}</p>${ol(l.work)}
 <div class="caution"><b>易错点</b>　${esc(l.trap)}</div><h2>变式自检</h2><p>${esc(l.ask)}</p><details><summary>展开思路与答案</summary>${esc(l.reply)}</details>
 <div class="row">${n>1?back('lesson/'+(n-1),'上一课'):'<span></span>'}<a class="link" href="#${n===24?'exam':'lesson/'+(n+1)}">${n===24?'模拟考试':'下一课'}${ic('arrow')}</a></div></article>
 <aside class="sticky"><div class="paper pad"><h3>本课练习</h3><p class="dim">9 道专项题，逐题反馈</p>${topics(n).map(t=>`<a class="quick" href="#practice/topic/${n}/${encodeURIComponent(t)}">${esc(t)}${ic('chev',16)}</a>`).join('')}
 <button class="primary wide" data-act="train" data-val="${n}">开始练习 ${ic('arrow')}</button><button data-act="done" data-val="${n}" class="sub wide">${ic('check')}${S.done.includes(n)?'已完成 · 撤销':'标记本课完成'}</button></div>
 <div class="paper pad"><h3>我的笔记</h3><textarea id="notes" maxlength="4000" rows="5" placeholder="记录思路或容易忽略的条件…" aria-label="课程笔记">${esc(S.notes[n])}</textarea><small>输入时自动保存在本机</small></div></aside></div>`;
 $('#notes').oninput=e=>{S.notes[n]=e.target.value;save()};
}
function select(k,label,values,hint='不限'){
 const opt=(x,t)=>`<option value="${esc(x)}" ${String(x)===String(config[k])?'selected':''}>${esc(t)}</option>`;
 return `<label>${label}<select name="${k}">${hint?opt('',hint):''}${values.map(v=>Array.isArray(v)?opt(...v):opt(v,v)).join('')}</select></label>`;
}
const types=['概念判断','单项选择','基础计算','综合应用','证明','易错辨析','考研模拟','计算机面试'];
function setup(exam,args){
 const [k,v,t]=args;
 config=k==='topic'?{lesson:v,topic:t}:k?{[k]:v}:{};
 const keys=exam?types.filter(s=>s!=='证明'):types;
 main.innerHTML=title(exam?'模拟考试':'专项练习',exam?'随机抽取可自动判分的题目，交卷后统一批改，每题等权。':'按知识点选题，作答后可立即查看解析。证明题对照步骤自评。')+`
 <div class="layout"><section class="paper pad large"><h2>${exam?'随机组卷':'选择练习范围'}</h2><form id="setup">
 <div class="fields">${select('unit','课程单元',units.slice(1).map((v,i)=>[i+1,v]),'全部单元')}
 ${select('lesson','课次',L.map(l=>[l.id,pad(l.id)+' '+l.title]),'全部课次')}
 ${select('topic','知识点',unique(Q.map(q=>q.topic)),'全部知识点')}
 ${select('type','题型',keys,'所有题型')}
 ${select('difficulty','难度',modes.map((s,i)=>[i+1,s]))}
 ${select('status','做题记录',[['new','未做过'],['wrong','上次答错'],['star','已收藏'],['passed','上次答对']])}
 <label>题目数量<input type="number" name="count" value="10" min="1" max="${Q.length}" required></label>
 ${exam?'<label>时长（分钟）<input type="number" name="minutes" value="60" min="1" max="240" required></label>':select('order','出题顺序',[['random','随机不重复'],['seq','按课程顺序']],'')}
 </div>
 <label class="search full">${ic('search')}<input type="search" name="query" placeholder="按题干或题号搜索" aria-label="按题干或题号搜索"></label>
 <label class="verify"><input type="checkbox" name="verified"> 只抽取通过 Python 复算的题目</label>
 <div class="row formbar"><span id="available"></span><div class="buttons"><button type="button" class="link" data-act="resetForm">重置</button><button class="primary" type="submit">${exam?'开始考试':'开始练习'}${ic('arrow')}</button></div></div></form></section>
 <aside><div class="paper pad"><h3>${exam?'考试预设':'按题型练习'}</h3>
 ${exam?[['入门小测',5,10,1],['综合模拟',10,60,0],['进阶快练',12,30,2],['挑战测试',6,45,3]].map(([v,c,m,d])=>`<button class="quick" data-act="preset" data-val="${c},${m},${d}">${v}<small>${c} 题 · ${m} 分钟</small>${ic('chev',16)}</button>`).join(''):keys.map(v=>`<a class="quick" href="#practice/type/${v}">${v}<small>${Q.filter(q=>q.type===v).length} 题</small>${ic('chev',16)}</a>`).join('')}</div>
 ${exam?`<div class="paper pad"><h3>全课诊断</h3><p class="dim">每课随机一题，优先选未做过的题。交卷后按单元查看失分点。</p><button data-act="diagnose" class="sub wide">${ic('target')}24 题 · 60 分钟</button></div><div class="paper pad"><h3>作答规则</h3><p class="dim">刷新或关闭页面仍会倒计时。到时自动收卷，未答计错。证明题在专项练习中单独自评。</p></div>`:''}</aside></div><div id="preview"></div>`;
 const f=$('#setup'),c=f.elements, pool=()=>filterQ(Object.fromEntries(new FormData(f)),exam);
 function update(e){
  if(!e||['unit','lesson'].includes(e.target.name)){
   for(let o of c.lesson.options)o.hidden=!!(o.value&&c.unit.value&&unit(+o.value)!==+c.unit.value);
   if(c.lesson.selectedOptions[0]?.hidden)c.lesson.value='';
   const ok=unique(Q.filter(q=>(!c.unit.value||unit(q.lesson)===+c.unit.value)&&(!c.lesson.value||q.lesson===+c.lesson.value)).map(q=>q.topic));
   for(let o of c.topic.options)o.hidden=!!(o.value&&!ok.includes(o.value));
   if(c.topic.selectedOptions[0]?.hidden)c.topic.value='';
  }
  let qs=pool();
  $('#available').textContent=`匹配 ${qs.length} 题 · 抽取 ${Math.max(0,Math.min(qs.length,Math.floor(+c.count.value)))} 题`;
  $('#setup [type="submit"]').disabled=!qs.length;
  $('#preview').innerHTML=!exam?`<h2>题目预览</h2><div class="paper">${catalog(qs)}</div>`:'';
 }
 f.oninput=update;update();
 f.onsubmit=e=>{e.preventDefault();let qs=pool();if(exam||c.order.value!=='seq')qs=shuffle(qs);
  begin(qs.slice(0,+c.count.value).map(q=>q.id),exam?+c.minutes.value:0)};
}
function filterQ(v,exam){
 const m=latest();return Q.filter(q=>(!v.verified||q.verification!=='待复核')&&(!exam||q.mode!=='self')&&(!v.unit||unit(q.lesson)===+v.unit)&&(!v.lesson||q.lesson===+v.lesson)&&(!v.topic||q.topic===v.topic)&&(!v.type||q.type===v.type)&&(!v.difficulty||q.difficulty===+v.difficulty)&&
 (!v.status||({wrong:m.get(q.id)?.ok===false,star:S.stars.includes(q.id),new:!m.has(q.id),passed:m.get(q.id)?.ok})[v.status])&&(!v.query||(q.id+q.stem).toLowerCase().includes(v.query.trim().toLowerCase())));
}
function shuffle(xs){
 let a=xs.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
}
function star(q){let on=S.stars.includes(q.id);return `<button class="icon star ${on?'saved':''}" data-act="star" data-val="${q.id}" aria-label="${on?'取消收藏':'收藏题目'}" aria-pressed="${on}">${ic('star',21,on?'currentColor':'none')}</button>`}
function desc(q){return `<span class="desc">${q.id}　${q.type} · ${modes[q.difficulty-1]} · ${esc(q.topic)}${q.verification==='待复核'?' · 待复核':''}</span>`}
function catalog(qs){return qs.map(q=>`<div class="item"><div>${desc(q)}<p>${esc(q.stem)}</p></div><div class="buttons">${star(q)}<button class="sub" data-act="single" data-val="${q.id}">练习</button></div></div>`).join('')||empty('暂无匹配的题目。')}
function archive(){
 let w=wrong(), ids=folder==='wrong'?w:S.stars.slice().reverse();
 main.innerHTML=title('错题收藏','每题按最近一次结果归档，重做答对后会自动移出错题本。收藏独立保留。',`<button class="primary" data-act="retry" ${ids.length?'':'disabled'}>全部重练 ${ic('arrow')}</button>`)+`
 <div class="tabs"><button data-act="folder" data-val="wrong" class="${folder==='wrong'?'on':''}">错题本　${w.length}</button><button data-act="folder" data-val="star" class="${folder==='star'?'on':''}">我的收藏　${S.stars.length}</button></div>
 <section class="paper">${ids.length?catalog(ids.map(i=>byId[i])):empty(folder==='wrong'?'暂无待复习的错题，提交答案后会自动整理。':'点击题目旁的星标即可收藏。')}</section>`;
}
function begin(ids,minutes=0){
 if(!ids.length)return toast('没有可用的题目');
 const start=()=>{
  const now=Date.now();S.active={key:now+'-'+(++serial),exam:minutes>0,ids,i:0,inputs:{},mark:{},shown:[],flags:[],start:now,deadline:minutes?now+minutes*60000:0};save();go('run');
 };
 if(S.active)return dialog('替换当前练习','<p>已批改的作答会保留，当前练习中未提交的内容将被替换。</p>',start,'开始新练习');
 start();
}
function parseNumber(raw){
 let s=raw.normalize('NFKC').trim().replace(/[−–]/g,'-').replace(/⁄/g,'/'),scale=1;
 if(s.endsWith('%')){s=s.slice(0,-1);scale=100}
 let a=s.split('/').map(t=>t.trim());
 if(a.length>2||a.some(t=>!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t)||!Number.isFinite(+t)))return NaN;
 return Number(a[0])/(a.length===2?Number(a[1]):1)/scale;
}
function grade(q,t){
 if(!t)return false;
 if(q.mode==='choice')return q.answer===t;
 let v=parseNumber(t);return Number.isFinite(v)&&Math.abs(v-q.value)<=q.tolerance+1e-12;
}
function mark(a,q,ok){
 if(Object.hasOwn(a.mark,q.id))return;
 a.mark[q.id]=ok;
 S.history.push({id:q.id,run:a.key,time:Date.now(),input:a.inputs[q.id]||'',ok,exam:a.exam});
}
function answer(q){
 return `<div class="answer"><b>参考答案　${esc(textAns(q))}</b><h3>推导过程</h3>${ol(q.steps)}
 <div class="caution"><b>常见错因</b>　${esc(q.pitfall)}</div>
 <div class="row"><small>${esc(q.source)} · ${esc(q.verification)}</small><a class="link" href="#lesson/${q.lesson}">回看第 ${pad(q.lesson)} 课 ${ic('chev',14)}</a></div></div>`;
}
function controls(q,t,locked){
 const dis=locked?'disabled':'';
 if(q.mode==='choice')return `<div class="choices">${q.options.map((o,i)=>`<label class="${t===letter(i)?'picked':''}"><input type="radio" name="opt" value="${letter(i)}" ${t===letter(i)?'checked':''} ${dis}><b>${letter(i)}</b>${esc(o)}</label>`).join('')}</div>`;
 if(q.mode==='self')return `<textarea id="response" aria-label="证明过程" rows="6" maxlength="4000" placeholder="写下证明过程，再展开解析自评" ${dis}>${esc(t)}</textarea>`;
 return `<input id="response" maxlength="100" autocomplete="off" placeholder="输入数值、分数或百分数" aria-label="数值答案" value="${esc(t)}" ${dis}><small>支持 0.25、1/4、25% 等格式。绝对误差 ≤ ${q.tolerance}。</small>`;
}
function showRun(){
 const a=S.active;if(!a)return go('home');
 const id=a.ids[a.i],q=byId[id], ok=a.mark[id], shown=bool(ok)||a.shown.includes(id), t=a.inputs[id]||'', flagged=a.flags.includes(id);
 const answered=a.ids.filter(k=>a.exam?validInput(byId[k],a.inputs[k]):bool(a.mark[k])).length;
 main.innerHTML=`<div class="row runnerTitle"><h2>${a.exam?'限时测试':'专项练习'} <small>${a.i+1} / ${a.ids.length}</small></h2><div class="buttons">${a.exam?`<b class="clock">${ic('watch')}<span id="remaining"></span></b>`:back('practice','暂离练习')}</div></div>
 <div class="layout"><section class="paper pad large"><div class="row">${desc(q)}<div class="buttons">${a.exam?`<button class="link" data-act="flag">${flagged?'取消标记':'标记本题'}</button>`:''}${star(q)}</div></div>
 <p class="stem">${esc(q.stem)}</p>${controls(q,t,shown)}
 <div class="row moves"><button class="sub" data-act="prev" ${!a.i?'disabled':''}>上一题</button>
 ${!a.exam&&!shown?`<button class="primary" data-act="grade">${q.mode==='self'?'查看证明并自评':'提交答案'}</button>`:''}
 ${a.i<a.ids.length-1?`<button class="${shown||a.exam?'primary':'sub'}" data-act="next">下一题</button>`:`<button class="${shown||a.exam?'primary':'sub'}" data-act="finish">${a.exam?'交卷':'结束练习'}</button>`}</div>
 ${shown?`<div id="feedback" class="${ok===false?'incorrect':'correct'}">${bool(ok)?(ok?'回答正确':'需要复习'):'对照推导，检查关键条件与步骤是否完整。'}</div>${answer(q)}${!bool(ok)?'<div class="buttons"><button class="sub" data-act="selfNo">还需复习</button><button class="primary" data-act="selfYes">已答对</button></div>':''}`:''}
 </section><aside class="paper pad sticky"><div class="row"><h3>答题卡</h3><small id="counter">${answered} / ${a.ids.length} ${a.exam?'已答':'已批改'}</small></div><div class="grid">
 ${a.ids.map((v,j)=>`<button data-act="jump" data-val="${j}" class="${bool(a.mark[v])?(a.mark[v]?'good':'bad'):validInput(byId[v],a.inputs[v])?'entered':''} ${a.i===j?'current':''} ${a.flags.includes(v)?'flagged':''}">${j+1}</button>`).join('')}</div>
 <small>${a.exam?'浅绿为已答，黄点为标记。未答或无效输入计错。':'绿色为正确，红色为答错。未批改的题不计入成绩。'}</small><button class="wide sub" data-act="finish">${a.exam?'提交试卷':'结束本次练习'}</button></aside></div>`;
 function update(v){
  if(a.exam&&Date.now()>=a.deadline)return finish(true);
  a.inputs[id]=v;save();
  $('.grid .current').classList.toggle('entered',validInput(q,v));
  if(a.exam)$('#counter').textContent=`${a.ids.filter(k=>validInput(byId[k],a.inputs[k])).length} / ${a.ids.length} 已答`;
 }
 if(!shown){
  if($('#response')){
   $('#response').oninput=e=>update(e.target.value);
   if(q.mode==='number')$('#response').onkeydown=e=>{if(e.key==='Enter'&&!a.exam&&!e.isComposing)submit()};
  }else $$('[name=opt]').forEach(x=>x.onchange=()=>{$$('.choices label').forEach(y=>y.classList.toggle('picked',y===x.parentElement));update(x.value)});
 }
 if(a.exam)tick();
}
function validInput(q,v){
 return !!v?.trim()&&(q.mode==='number'?Number.isFinite(parseNumber(v)):q.mode==='choice'?/^[A-D]$/.test(v):true);
}
function submit(self){
 let a=S.active;if(!a||a.exam)return;
 let q=byId[a.ids[a.i]],t=a.inputs[q.id];
 if(q.mode==='self'){
  if(bool(self))mark(a,q,self);
  else if(!a.shown.includes(q.id))a.shown.push(q.id);
 }else{
  if(!validInput(q,t))return toast(q.mode==='number'?'请填写有效数值，分母不能为零':'请先选择答案');
  mark(a,q,grade(q,t));
 }
 save();showRun();$('#feedback')?.scrollIntoView({block:'nearest'});
}
function tick(){
 let a=S.active;if(!a?.exam)return;
 let s=Math.ceil((a.deadline-Date.now())/1000);if(s<=0)return finish(true);
 if($('#remaining'))$('#remaining').textContent=pad(Math.floor(s/60))+':'+pad(s%60);
}
function finish(auto=false){
 let a=S.active;if(!a)return;
 const end=()=>{
  if(a!==S.active)return;
  if(a.exam)a.ids.forEach(id=>mark(a,byId[id],grade(byId[id],a.inputs[id])));
  const count=Object.keys(a.mark).length;
  if(count)S.runs.unshift({key:a.key,exam:a.exam,count,correct:sum(Object.values(a.mark)),elapsed:Math.max(0,Math.round(((auto?a.deadline:Date.now())-a.start)/1000)),time:Date.now()});
  S.active=null;clearInterval(timer);save();if(modal.open)modal.close();go(count?'review/0':'home');
  if(auto)toast('时间已到，已自动交卷');
 };
 if(auto)return end();
 const n=a.ids.filter(id=>a.exam?!validInput(byId[id],a.inputs[id]):!bool(a.mark[id])).length;
 dialog(a.exam?'提交试卷':'结束练习',`<p>${n?`还有 ${n} 题${a.exam?'未答或输入无效，交卷后计错。':'未批改，不计入成绩。'}`:'全部题目已完成。'}${a.exam?'提交后无法修改答案。':'已批改的作答将保留。'}</p>`,end,a.exam?'确认交卷':'完成');
}
function diagnostic(){
 dialog('全课诊断','<p>24 课各抽 1 道通过复算的基础或进阶题，限时 60 分钟。优先选未做过的题。交卷后按单元查看失分点，定位需要复习的课次。</p><p class="dim">每课只抽一道题，结果适合安排复习顺序，不能代表整课掌握水平。</p>',()=>{
  const m=latest();
  const ids=L.map(l=>{
   const pool=shuffle(Q.filter(q=>q.lesson===l.id&&q.difficulty<=2&&q.mode!=='self'&&q.verification!=='待复核'));
   return (pool.find(q=>!m.has(q.id))||pool.find(q=>!m.get(q.id)?.ok)||pool[0]).id;
  });
  begin(ids,60);
 },'开始诊断');
}
function guidance(hs){
 let groups=units.slice(1).map((u,i)=>{
  const part=hs.filter(h=>unit(byId[h.id].lesson)===i+1);if(!part.length)return '';
  const errors=part.filter(h=>!h.ok).map(h=>byId[h.id]);
  const links=unique(errors.map(q=>`<a href="#practice/topic/${q.lesson}/${encodeURIComponent(q.topic)}">${pad(q.lesson)} · ${esc(q.topic)} ${ic('chev',13)}</a>`));
  return `<div class="group"><div class="row"><b>${u}</b><span>${part.length-errors.length} / ${part.length} 题正确</span></div>${links.length?`<div class="links">${links.join('')}</div>`:meter(part.length,part.length)}</div>`;
 });
 return `<section class="paper pad diag"><h2>本次知识诊断</h2><p class="dim">按本次答题结果归纳。点击失分知识点，可进入对应的专项练习。</p>${groups.join('')}</section>`;
}
function guide(){
 main.innerHTML=back('home','课程目录')+title('考前速查','先确定观察单位和取值范围，再读公式旁的使用条件。点击课名查看方法与演算。',`<a class="primary" href="#exam">随机组卷 ${ic('arrow')}</a>`)+
 `<section class="paper pad"><h3>常用分位数</h3><p>按左累计概率查表。单侧 5% 的标准正态临界值约为 1.645，双侧 5% 取 ±1.960。若 σ 未知且为正态独立样本，均值检验使用 t 分布。</p><div class="quant">${[['左累计概率','0.90','0.95','0.975','0.995'],['标准正态','1.282','1.645','1.960','2.576'],['t(9)','1.383','1.833','2.262','3.250'],['t(19)','1.328','1.729','2.093','2.861']].map(row=>`<div>${row.map(v=>`<span>${v}</span>`).join('')}</div>`).join('')}</div></section><div class="refs">`+
 L.map(l=>`<section class="paper pad"><a class="row" href="#lesson/${l.id}"><h3>${pad(l.id)}　${l.title}</h3>${ic('chev',16)}</a><div class="formula">${formula(l.formula)}</div><p>${esc(l.method[0])}</p><small>易错点　${esc(l.trap)}</small></section>`).join('')+'</div>';
}
function review(i){
 let r=S.runs[i];if(!r)return go('stats');
 let hs=S.history.filter(h=>h.run===r.key);
 const summary=`答对 ${r.correct} / ${r.count} 题　·　${date(r.time)}　·　${Math.floor(r.elapsed/60)} 分 ${r.elapsed%60} 秒`;
 main.innerHTML=back('stats','学习统计')+title((r.exam?'考试得分 ':'练习正确率 ')+pct(r.correct,r.count),summary,`<button class="primary" data-act="redo" data-val="${i}" ${hs.every(h=>h.ok)?'disabled':''}>重练本次错题 ${ic('arrow')}</button>`)+
 guidance(hs)+hs.map((h,n)=>{
  const q=byId[h.id];return `<section class="paper pad review"><div class="row">${desc(q)}<div class="buttons"><b class="${h.ok?'correct':'incorrect'}">${h.ok?'正确':'待复习'}</b>${star(q)}</div></div>
  <p class="stem">${n+1}. ${esc(q.stem)}</p>
  ${q.options?`<p>${q.options.map((o,j)=>letter(j)+'. '+esc(o)).join('　')}</p>`:''}
  <div class="given">我的作答　${esc(h.input||(q.mode==='self'?'未写过程，已自评':'未作答'))}</div>
  <details ${!h.ok?'open':''}><summary>答案与解析</summary>${answer(q)}</details></section>`
 }).join('')+back('home','课程目录');
}
function stats(){
 const m=latest(), n=S.history.length, w=wrong(), total=m.size, data=[];
 for(const l of L)for(const t of topics(l.id)){
  const items=Q.filter(q=>q.lesson===l.id&&q.topic===t),graded=items.filter(q=>m.has(q.id)),c=graded.length,ok=sum(graded.map(q=>m.get(q.id).ok));
  data.push({lesson:l.id,topic:t,c,ok,all:items.length,rank:c?ok/c:2});
 }
 data.sort((a,b)=>a.rank-b.rank||a.lesson-b.lesson);
 main.innerHTML=title('学习统计','每道题只取最近一次批改结果计算知识点掌握度。证明题采用自评结果。',`<a class="primary" href="#practice/status/wrong">错题重练 ${ic('arrow')}</a>`)+`
 <div class="paper pad numbers summary">${[[S.done.length+' / 24','已完成课次'],[total+' / '+Q.length,'已练题目'],[pct(sum(S.history.map(h=>h.ok)),n),'累计正确率'],[w.length,'待复习题目']].map(([v,t])=>`<div><b>${v}</b>${t}</div>`).join('')}</div>
 <div class="layout"><section class="paper pad"><h2>知识点掌握度</h2>
 <p class="dim">按答对题数占已练题数的比例排序。未练习的知识点单列在后，建议先补齐覆盖再判断。</p>
 <div class="topics"><small>课次 · 知识点</small><small>已练 / 共计</small><small>掌握度</small><small>专项</small></div>
 ${data.map(d=>`<div class="topics"><span><small>${pad(d.lesson)}</small>　${esc(d.topic)}</span><span>${d.c} / ${d.all}</span><div>${d.c?pct(d.ok,d.c):'未练习'}${meter(d.ok,d.c)}</div><a class="link" href="#practice/topic/${d.lesson}/${encodeURIComponent(d.topic)}">练习</a></div>`).join('')}</section>
 <aside><div class="paper pad"><h3>下一步练什么</h3><p class="dim">${w.length?'优先重练答错的知识点，再用全课诊断检查其他课次。':'每课抽一道题，用 60 分钟找出需要复习的知识点。'}</p><button class="sub wide" data-act="diagnose">${ic('target')}全课诊断</button></div><div class="paper pad"><h3>练习与考试记录</h3>${S.runs.map((r,i)=>`<a class="quick" href="#review/${i}"><div>${r.exam?'限时测试':'专项练习'} · ${r.correct}/${r.count} 题<small>${date(r.time)}</small></div>${ic('chev',16)}</a>`).join('')||empty('完成练习或交卷后，可在这里回看答案与解析。')}</div>
 <div class="paper pad"><h3>最近作答</h3>${S.history.slice(-8).reverse().map(h=>`<button class="quick" data-act="single" data-val="${h.id}"><div>${esc(byId[h.id].topic)}<small>${h.id}</small></div><small class="${h.ok?'correct':'incorrect'}">${h.ok?'正确':'待复习'}</small></button>`).join('')||empty('暂无作答记录')}</div></aside></div>`;
}
function about(){
 dialog('课程来源与使用说明',`<p>本模块覆盖概率计算、统计推断与面试练习。理论证明可继续学习 P01。</p>
 <p>每课含一组演算、一道变式与九道独立习题。题库全部自编，考研模拟与面试题均未标为历年原题。</p>
 <p>“Python 复算通过”表示结果经程序独立对照。“待复核”表示尚需人工确认完整论证。证明题采用自评。课程完成度依照手动标记，做题统计按批改记录计算。</p>
 <p>首页曲线显示标准正态密度，可拖动分界线或用方向键读出左尾概率。本站无需联网。学习记录可从右上角导入导出。</p>`);
}
function render(){
 clearInterval(timer);if(modal.open)modal.close();
 let args;
 try{args=location.hash.slice(1).split('/').map(decodeURIComponent)}catch{args=[]}
 route=args.shift()||'home';
 if(S.active?.exam&&route!=='run'){location.replace('#run');return}
 const cur=['lesson','guide'].includes(route)?'home':route==='run'?(S.active?.exam?'exam':'practice'):route==='review'?'stats':route;
 $('nav').innerHTML=Object.entries(navs).map(([k,t])=>`<a href="#${k}" ${cur===k?'class="active" aria-current="page"':''}>${t}</a>`).join('');
 document.title=(route==='guide'?'考前速查':navs[cur]||'知林')+' · 概率统计与专项训练';
 if(route==='home')home();
 else if(route==='guide')guide();
 else if(route==='lesson')lesson(+args[0]);
 else if(route==='exam'||route==='practice')setup(route==='exam',args);
 else if(route==='list')archive();
 else if(route==='stats')stats();
 else if(route==='run'){if(S.active?.exam)timer=setInterval(tick,250);showRun()}
 else if(route==='review')review(+args[0]);
 else return go('home');
 if(S.active&&!S.active.exam&&route!=='run')main.insertAdjacentHTML('afterbegin',`<a class="resume row" href="#run">继续未完成的练习　已批改 ${Object.keys(S.active.mark).length} / ${S.active.ids.length} 题 ${ic('arrow')}</a>`);
 window.scrollTo(0,0);
}
function toggle(arr,v){const i=arr.indexOf(v);if(i<0)arr.push(v);else arr.splice(i,1)}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]'), a=S.active;
 if(a?.exam&&e.target.closest('a[href^="#"]')){e.preventDefault();toast('测试进行中，请先交卷');return}
 if(!b||b.disabled)return;
 const {act:k,val:v}=b.dataset;
 if(k==='close')modal.close();
 if(k==='about')about();
 if(k==='diagnose')diagnostic();
 if(k==='import')$('#file').click();
 if(k==='export')download();
 if(k==='unit'){
  filter=+v;$$('.tabs button').forEach(y=>y.classList.toggle('on',y===b));chapters();
 }
 if(k==='done'){toggle(S.done,+v);save();b.innerHTML=ic('check')+(S.done.includes(+v)?'已完成 · 撤销':'标记本课完成');toast(S.done.includes(+v)?'已标记完成':'已撤销完成标记')}
 if(k==='train')begin(Q.filter(q=>q.lesson===+v).map(q=>q.id));
 if(k==='star'){
  toggle(S.stars,v);save();if(route==='list')archive();else if(route==='practice'&&$('#setup').elements.status.value==='star')$('#setup').dispatchEvent(new Event('input'));else b.outerHTML=star(byId[v]);toast(S.stars.includes(v)?'已收藏':'已取消收藏');
 }
 if(k==='resetForm')go(route);
 if(k==='preset'){
  let [count,minutes,d]=v.split(',');setup(true,[]);let f=$('#setup').elements;
  f.count.value=count;f.minutes.value=minutes;f.difficulty.value=+d?d:'';f.count.dispatchEvent(new Event('input',{bubbles:true}));toast('已应用预设，可继续调整');
 }
 if(k==='folder'){folder=v;archive()}
 if(k==='single')begin([v]);
 if(k==='retry')begin(folder==='wrong'?wrong():S.stars.slice().reverse());
 if(k==='redo')begin(S.history.filter(h=>h.run===S.runs[+v].key&&!h.ok).map(h=>h.id));
 if(!a)return;
 if(k==='grade')submit();
 if(k==='selfYes'||k==='selfNo'){submit(k==='selfYes');window.scrollTo(0,0)}
 if(k==='finish')finish();
 if(k==='flag'){toggle(a.flags,a.ids[a.i]);save();showRun()}
 if(['prev','next','jump'].includes(k)){
  a.i=k==='jump'?+v:a.i+(k==='prev'?-1:1);save();showRun();window.scrollTo(0,0);
 }
});
window.addEventListener('hashchange',render);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
render();
})();
