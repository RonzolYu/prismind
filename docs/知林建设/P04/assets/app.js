'use strict';
(() => {
const {lessons:L,questions:Q}=window.P04;
const byId=Object.fromEntries(Q.map(q=>[q.id,q])), $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const esc=x=>String(x??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
const pad=n=>String(n).padStart(2,'0'), date=t=>new Date(t).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const pct=(a,b)=>b?Math.round(a/b*100)+'%':'—', letter=i=>'ABCD'[i], sum=a=>a.filter(Boolean).length, unique=a=>[...new Set(a)];
const scoreable=Q.filter(x=>x.formal)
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
 const entry=h=>obj(h)&&known(h.id)&&bool(h.ok)&&validTime(h.time)&&str(h.input)&&h.input.length<=4000&&str(h.run)&&bool(h.exam)&&
  (h.legacy===undefined||(str(h.legacy)&&h.legacy.length<=4000));
 if(!obj(s)||s.format!=='P04/1'||!set(s.done,id)||!(s.last===0||id(s.last))||!set(s.stars,known)||!arr(s.history,entry)||
 !obj(s.notes)||!Object.entries(s.notes).every(([k,v])=>String(Number(k))===k&&id(Number(k))&&str(v)&&v.length<=4000)||
 !arr(s.runs,r=>obj(r)&&str(r.key)&&validTime(r.time)&&bool(r.exam)&&Number.isInteger(r.count)&&(r.count>0||(r.count===0&&Number.isInteger(r.extra)&&r.extra>0&&r.extra<=Q.length))&&r.count<=Q.length&&Number.isInteger(r.correct)&&r.correct>=0&&r.correct<=r.count&&Number.isFinite(r.elapsed)&&r.elapsed>=0))return false;
 let a=s.active;
 if(a===null)return true;
 if(!obj(a)||!str(a.key)||!bool(a.exam)||!validTime(a.start)||!(a.exam?validTime(a.deadline)&&a.deadline>a.start:a.deadline===0)||!set(a.ids,known)||!a.ids.length||!Number.isInteger(a.i)||a.i<0||a.i>=a.ids.length||!obj(a.inputs)||!obj(a.mark)||!set(a.shown,i=>a.ids.includes(i))||!set(a.flags,i=>a.ids.includes(i)))return false;
 if(a.version!=null&&a.version!==2)return false
 if(a.version===2&&(!obj(a.first)||!obj(a.legacy)||![a.first,a.legacy].every(v=>Object.entries(v).every(([k,t])=>a.ids.includes(k)&&str(t)&&t.length<=4000))))return false
 return (!a.exam||(!a.shown.length&&!Object.keys(a.mark).length))&&Object.entries(a.inputs).every(([i,v])=>a.ids.includes(i)&&str(v)&&v.length<=4000)&&Object.entries(a.mark).every(([i,b])=>a.ids.includes(i)&&bool(b));
}
try{let raw=localStorage.getItem(KEY);if(raw){let x=JSON.parse(raw);if(!validate(x))throw Error();S=upgrade(x)}}catch(e){if(e.name==='SecurityError')persist=false;else authError=true}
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
  dialog('确认导入',`<p>备份包含 ${data.done.length} 课完成记录、${data.history.length} 次作答与 ${data.stars.length} 道收藏。当前浏览器中的 P04 记录将被替换。</p>`,()=>{authError=false;S=upgrade(data);save();go('home');toast('已导入学习记录')},'替换并导入');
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
 let count=latest().size,ok=sum(graded().map(x=>x.ok)), next=S.last&&!S.done.includes(S.last)?S.last:L.find(l=>!S.done.includes(l.id))?.id||S.last||1;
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
 <div class="numbers">${[[count,'已练题目'],[pct(ok,graded().length),'计分正确率'],[wrong().length,'待复习']].map(([x,v])=>`<div><b>${x}</b>${v}</div>`).join('')}</div></div>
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
// 02. Compare conditional probabilities using the same population in both branches.
function fraction(top,bottom){
 return `<span class="fraction"><span>${top}</span><span>${bottom}</span></span>`
}
function law(l){
 if(l.id!==2)return formula(l.formula)
 return `<span class="bayes">P(Aᵢ | B) = ${fraction('P(Aᵢ) P(B | Aᵢ)','Σⱼ P(Aⱼ) P(B | Aⱼ)')}</span>`
}
function treeBody(rate,reverse){
 const pos=rate*100,neg=10000-pos,hit=pos*.9,falseAlarm=neg*.025,alerts=hit+falseAlarm
 return `<div class="rootCount">10,000 次请求 · 期望条数</div>
 <div class="fork"><div class="branch ${!reverse?'lit':''}"><b>异常 ${pos}</b><span>× 90%</span><strong>告警 ${hit}</strong></div>
 <div class="branch ${reverse?'lit':''}"><b>普通 ${neg}</b><span>× 2.5%</span><strong>误报 ${falseAlarm}</strong></div></div>
 <div class="ratio">${reverse?'告警中有多少异常？':'异常中有多少告警？'}
 <div class="bayes">${fraction(hit,reverse?hit+' + '+falseAlarm:pos)} = ${reverse?rate===1?'4/15 ≈ 26.67%':'60%':'90%'}</div>
 <small>${reverse?'分母是全部 '+alerts+' 条预期告警，包含误报。':'分母是 '+pos+' 条异常请求，不含普通请求。'}</small></div>`
}
function tree(){
 return `<section class="bayesTree" aria-label="对照告警与异常请求"><h2>同一批请求，分母选谁？</h2>
 <div class="switcher" role="group" aria-label="异常基率"><button data-act="base" data-val="4" aria-pressed="true">基率 4%</button><button data-act="base" data-val="1" aria-pressed="false">基率 1%</button></div>
 <div class="switcher" role="group" aria-label="查看条件"><button data-act="condition" data-val="detect" aria-pressed="false">检出率</button><button data-act="condition" data-val="posterior" aria-pressed="true">后验概率</button></div>
 <div id="treeBody" role="status">${treeBody(4,true)}</div></section>`
}
function scenario(q,selection){
 if(q.id!=='P04-02-03')return ''
 const stages=[['100','从起点出发'],['80','过第一关'],['60','过第二关']]
 return `<section id="pathTree" aria-label="一百人闯关示意"><ol class="pathSteps">${stages.map(([n,s],i)=>`<li class="${selection==='A'&&i>0||selection==='D'&&i===2?'lit':''}">${s}<strong>${n} 人</strong></li>`).join('')}</ol>
 <div class="fork"><div class="branch ${selection==='C'?'lit':''}">第三关通过<strong>${selection?'36 人':'60%'} </strong></div>
 <div class="branch ${selection==='B'?'lit':''}">第三关失败<strong>${selection?'24 人':'40%'}</strong></div></div></section>`
}
function lesson(n){
 let l=L[n-1];if(!l)return go('home');S.last=n;save()
 const resume=S.active&&!S.active.exam&&byId[S.active.ids[S.active.i]]?.lesson===n
 main.innerHTML=`${back('home','课程目录')}<div class="layout"><article class="paper pad large">
 <div class="row lessonJump"><span class="label">P04 / ${pad(n)}　${units[unit(n)]}</span>
 ${resume?'<a class="sub" href="#run">返回作答</a>':'<button class="sub" data-act="quickTrain" data-val="'+n+'">本课练习 ↓</button>'}</div>
 <h1>${l.title}</h1><p>${esc(l.lead)}</p><div class="formula">${law(l)}</div>${n===2?tree():''}
 <h2>解题方法</h2>${ol(l.method)}
 <h2>例题演算</h2><p class="stem">${esc(l.example)}</p>${ol(l.work)}
 <div class="caution"><b>易错点</b>　${esc(l.trap)}</div><h2>变式对读 · 选看</h2><p>${esc(l.ask)}</p><details><summary>展开思路与答案</summary>${esc(l.reply)}</details>
 <div class="row">${n>1?back('lesson/'+(n-1),'上一课'):'<span></span>'}<a class="link" href="#${n===24?'exam':'lesson/'+(n+1)}">${n===24?'模拟考试':'下一课'}${ic('arrow')}</a></div></article>
 <aside class="sticky"><div class="paper pad"><h3>本课练习</h3><p class="dim">9 道点选题 · 提交后看错因</p>${topics(n).map(t=>`<a class="quick" href="#practice/topic/${n}/${encodeURIComponent(t)}">${esc(t)}${ic('chev',16)}</a>`).join('')}
 <button class="primary wide" data-act="train" data-val="${n}">开始练习 ${ic('arrow')}</button><button data-act="done" data-val="${n}" class="sub wide">${ic('check')}${S.done.includes(n)?'已完成 · 撤销':'标记本课完成'}</button></div>
 <div class="paper pad"><h3>我的笔记 · 可选</h3><textarea id="notes" maxlength="4000" rows="5" placeholder="记录思路或容易忽略的条件…" aria-label="课程笔记">${esc(S.notes[n])}</textarea><small>输入时自动保存在本机</small></div></aside></div>`
 $('#notes').oninput=e=>{S.notes[n]=e.target.value;save()}
}
function select(k,label,values,hint='不限'){
 const opt=(x,t)=>`<option value="${esc(x)}" ${String(x)===String(config[k])?'selected':''}>${esc(t)}</option>`;
 return `<label>${label}<select name="${k}">${hint?opt('',hint):''}${values.map(v=>Array.isArray(v)?opt(...v):opt(v,v)).join('')}</select></label>`;
}
const types=['概念判断','单项选择','基础计算','综合应用','证明','易错辨析','考研模拟','计算机面试'];
function setup(exam,args){
 const [k,v,t]=args;
 config=k==='topic'?{lesson:v,topic:t}:k?{[k]:v}:{};
 config.count='10';config.minutes='60'
 const keys=exam?types.filter(s=>s!=='证明'):types;
 main.innerHTML=title(exam?'模拟考试':'专项练习',exam?'只抽取 181 道已复算题，交卷后统一批改。35 道待复核题只供练习。':'单选或多选。提交后看错因和推导。标注「仅练习」的 35 题不计分。')+`
 <div class="layout"><section class="paper pad large"><h2>${exam?'随机组卷':'选择练习范围'}</h2><form id="setup">
 <div class="fields">${select('unit','课程单元',units.slice(1).map((v,i)=>[i+1,v]),'全部单元')}
 ${select('lesson','课次',L.map(l=>[l.id,pad(l.id)+' '+l.title]),'全部课次')}
 ${select('topic','知识点',unique(Q.map(q=>q.topic)),'全部知识点')}
 ${select('type','题型',keys,'所有题型')}
 ${select('difficulty','难度',modes.map((s,i)=>[i+1,s]))}
 ${select('status','做题记录',[['new','未做过'],['wrong','上次答错'],['star','已收藏'],['passed','上次答对']])}
  ${select('count','题目数量',Array.from({length:exam?scoreable.length:Q.length},(_,i)=>i+1),'')}
  ${exam?select('minutes','时长（分钟）',Array.from({length:240},(_,i)=>i+1),''):select('order','出题顺序',[['random','随机不重复'],['seq','按课程顺序']],'')}
 </div>
 <label class="search full">${ic('search')}<input type="search" name="query" placeholder="按题干或题号搜索" aria-label="按题干或题号搜索"></label>
  ${exam?'<p class="dim">只从已复算题中抽取。</p>':'<label class="verify"><input type="checkbox" name="verified"> 只抽取通过 Python 复算的题目</label>'}
 <div class="row formbar"><span id="available"></span><div class="buttons"><button type="button" class="link" data-act="resetForm">重置</button><button class="primary" type="submit">${exam?'开始考试':'开始练习'}${ic('arrow')}</button></div></div></form></section>
 <aside><div class="paper pad"><h3>${exam?'考试预设':'按题型练习'}</h3>
 ${exam?[['入门小测',5,10,1],['综合模拟',10,60,0],['进阶快练',12,30,2],['挑战测试',6,45,3]].map(([v,c,m,d])=>`<button class="quick" data-act="preset" data-val="${c},${m},${d}">${v}<small>${c} 题 · ${m} 分钟</small>${ic('chev',16)}</button>`).join(''):keys.map(v=>`<a class="quick" href="#practice/type/${v}">${v}<small>${Q.filter(q=>q.type===v).length} 题</small>${ic('chev',16)}</a>`).join('')}</div>
 ${exam?`<div class="paper pad"><h3>全课诊断</h3><p class="dim">每课随机一题，优先选未做过的题。交卷后按单元查看失分点。</p><button data-act="diagnose" class="sub wide">${ic('target')}24 题 · 60 分钟</button></div><div class="paper pad"><h3>作答规则</h3><p class="dim">刷新或关闭页面仍会倒计时。到时自动收卷，未答计错。证明步骤题仅在专项练习中提供，不计分。</p></div>`:''}</aside></div><div id="preview"></div>`;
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
 const m=latest();return Q.filter(q=>(!v.verified||q.verification!=='待复核')&&(!exam||q.formal)&&(!v.unit||unit(q.lesson)===+v.unit)&&(!v.lesson||q.lesson===+v.lesson)&&(!v.topic||q.topic===v.topic)&&(!v.type||q.type===v.type)&&(!v.difficulty||q.difficulty===+v.difficulty)&&
 (!v.status||({wrong:m.get(q.id)?.ok===false,star:S.stars.includes(q.id),new:!m.has(q.id),passed:m.get(q.id)?.ok})[v.status])&&(!v.query||(q.id+q.stem).toLowerCase().includes(v.query.trim().toLowerCase())));
}
function shuffle(xs){
 let a=xs.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
}
function star(q){let on=S.stars.includes(q.id);return `<button class="icon star ${on?'saved':''}" data-act="star" data-val="${q.id}" aria-label="${on?'取消收藏':'收藏题目'}" aria-pressed="${on}">${ic('star',21,on?'currentColor':'none')}</button>`}
function desc(q){return `<span class="desc">${q.id}　${q.type} · ${modes[q.difficulty-1]} · ${esc(q.topic)}${q.verification==='待复核'?' · 待复核 · 仅练习':''}</span>`}
function catalog(qs){return qs.map(q=>`<div class="item"><div>${desc(q)}<p>${esc(q.stem)}</p></div><div class="buttons">${star(q)}<button class="sub" data-act="single" data-val="${q.id}">练习</button></div></div>`).join('')||empty('暂无匹配的题目。')}
function archive(){
 let w=wrong(), ids=folder==='wrong'?w:S.stars.slice().reverse();
 main.innerHTML=title('错题收藏','每题按最近一次结果归档，重做答对后会自动移出错题本。收藏独立保留。',`<button class="primary" data-act="retry" ${ids.length?'':'disabled'}>全部重练 ${ic('arrow')}</button>`)+`
 <div class="tabs"><button data-act="folder" data-val="wrong" class="${folder==='wrong'?'on':''}">错题本　${w.length}</button><button data-act="folder" data-val="star" class="${folder==='star'?'on':''}">我的收藏　${S.stars.length}</button></div>
 <section class="paper">${ids.length?catalog(ids.map(i=>byId[i])):empty(folder==='wrong'?'暂无待复习的错题，提交答案后会自动整理。':'点击题目旁的星标即可收藏。')}</section>`;
}
function begin(ids,minutes=0){
 if(minutes)ids=ids.filter(k=>byId[k].formal)
 if(!ids.length)return toast('没有可用的题目');
 const start=()=>{
  const now=Date.now();S.active={version:2,legacy:{},first:{},key:now+'-'+(++serial),exam:minutes>0,ids,i:0,inputs:{},mark:{},shown:[],flags:[],start:now,deadline:minutes?now+minutes*60000:0};save();go('run');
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
// Unfinished P04/1 sessions may contain a number or a proof draft.
// Keep the literal text for export. Never reinterpret a proof as option letters.
function upgrade(state){
 const a=state.active
 if(!a||a.version===2)return state
 a.version=2;a.first={};a.legacy={}
 for(const id of a.ids){
  const q=byId[id],v=a.inputs[id]
  if(!v||q.origin.mode==='choice')continue
  a.legacy[id]=v
  delete a.inputs[id]
  if(q.origin.mode==='number'){
   const x=parseNumber(v)
   const i=q.options.findIndex(t=>Math.abs(parseNumber(t)-x)<=q.tolerance+1e-12)
   if(i>=0)a.inputs[id]=letter(i)
  }
 }
 a.shown=[]
 return state
}
function validInput(q,v){
 return typeof v==='string'&&v!==''&&(q.mode==='multi'||v.length===1)&&
  v===q.options.map((_,i)=>v.includes(letter(i))?letter(i):'').join('')
}
const formal=h=>byId[h.id].formal
const graded=()=>S.history.filter(formal)
const byRun=k=>[...new Map(S.history.filter(h=>h.run===k).map(h=>[h.id,h])).values()]
function points(hs){
 const eligible=hs.filter(formal)
 const count=eligible.length,correct=sum(eligible.map(h=>h.ok)),extra=hs.length-count
 return {count,correct,extra,rate:pct(correct,count),text:(count?'计分题 '+correct+' / '+count:'无计分题')+(extra?' · 仅练习 '+extra+' 题':'')}
}
function mark(a,q,ok){
 if(Object.hasOwn(a.mark,q.id))return
 const input=a.inputs[q.id]||''
 a.mark[q.id]=ok
 a.first[q.id]??=input
 S.history.push({id:q.id,run:a.key,time:Date.now(),input,first:a.first[q.id],legacy:a.legacy?.[q.id],ok,exam:a.exam,version:2})
}
function oldAnswer(text){
 return text?'<details class="oldAnswer"><summary>旧版作答（保留原文）</summary><p>'+esc(text)+'</p></details>':''
}
function reasons(q,t){
 return q.reasons.map((why,i)=>{
  const k=letter(i),right=q.answer.includes(k),chosen=t.includes(k)
  const tag=chosen?right?'选对':'误选':right?'漏选':'排除'
  return {miss:chosen!==right,html:`<p data-reason="${k}"><b>${tag} ${k}</b>　${esc(why)}</p>`}
 })
}
function answer(q,t,first){
 const rows=reasons(q,t),wrong=rows.filter(x=>x.miss),other=rows.filter(x=>!x.miss)
 const render=xs=>xs.map(x=>x.html).join('')
 return `<div class="answer"><b>参考答案　${q.answer}</b>
 <div class="answerText">${[...q.answer].map(k=>k+'　'+esc(q.options[k.charCodeAt(0)-65])).join('<br>')}</div>
 ${first&&first!==t?'<p class="dim">首次选择 '+esc(first)+'　最近选择 '+esc(t||'未选')+'</p>':''}
 ${render(wrong)}${!wrong.length?render(other):other.length?'<details><summary>其余选项</summary>'+render(other)+'</details>':''}
 ${q.review?'<div class="caution"><b>独立核读 · 仅练习</b>　'+esc(q.review)+'</div>':''}
 <details class="solution"><summary>对照原题与完整推导</summary><p>${esc(q.origin.stem)}</p>
 <b>原解　${esc(q.origin.answer)}</b>${ol(q.steps)}<div class="caution"><b>常见错因</b>　${esc(q.pitfall)}</div></details>
 <div class="row"><small>${esc(q.source)} · ${esc(q.verification)}</small><a class="link" href="#lesson/${q.lesson}">回看第 ${pad(q.lesson)} 课 ${ic('chev',14)}</a></div></div>`
}
function controls(q,t,locked){
 const many=q.mode==='multi'
 return `<fieldset class="choices" aria-labelledby="prompt"><legend>${many?'多选 · 选全正确项':'单选'}${q.formal?'':' · 仅练习，不计分'}</legend>${q.options.map((o,i)=>{
  const k=letter(i),picked=t.includes(k),right=q.answer.includes(k)
  const tag=!locked?'':picked?(right?'选对':'误选'):right?'漏选':''
  return `<label class="${picked?'picked':''}" data-tag="${tag}"><input type="${many?'checkbox':'radio'}" name="opt" value="${k}" ${picked?'checked':''} ${locked?'disabled':''}><b>${k}</b><span>${esc(o)}${tag?'　<strong>'+tag+'</strong>':''}</span></label>`
 }).join('')}</fieldset>`
}
function showRun(){
 const a=S.active;if(!a)return go('home')
 const id=a.ids[a.i],q=byId[id],ok=a.mark[id],shown=bool(ok),t=a.inputs[id]||'',flagged=a.flags.includes(id)
 const answered=a.ids.filter(k=>a.exam?validInput(byId[k],a.inputs[k]):bool(a.mark[k])).length
 const formerly=a.legacy?.[id]
 main.innerHTML=`<div class="row runnerTitle"><h2>${a.exam?'限时测试':'专项练习'} <small>${a.i+1} / ${a.ids.length}</small></h2><div class="buttons">${a.exam?`<b class="clock">${ic('watch')}<span id="remaining"></span></b>`:back('practice','暂离练习')}</div></div>
 <div class="layout"><section class="paper pad large"><div class="row">${desc(q)}<div class="buttons">${a.exam?`<button class="link" data-act="flag">${flagged?'取消标记':'标记本题'}</button>`:''}${star(q)}</div></div>
  ${oldAnswer(formerly)}
 <p class="stem" id="prompt">${esc(q.stem)}</p>${scenario(q,shown?t:'')}${controls(q,t,shown)}
 <div class="row moves"><button class="sub" data-act="prev" ${!a.i?'disabled':''}>上一题</button>
 ${!a.exam&&!shown?`<button class="primary" data-act="grade" ${validInput(q,t)?'':'disabled'}>提交答案</button>`:''}
 ${a.i<a.ids.length-1?`<button class="${shown||a.exam?'primary':'sub'}" data-act="next">下一题</button>`:`<button class="${shown||a.exam?'primary':'sub'}" data-act="finish">${a.exam?'交卷':'结束练习'}</button>`}</div>
 ${shown?`<div id="feedback" class="${ok?'correct':'incorrect'}" tabindex="-1" role="status"><span>${ok?'回答正确':'需要复习'}</span><button class="sub" data-act="again">重新选择</button></div>${answer(q,t,a.first[id])}`:''}
 </section><aside class="paper pad sticky cardPad"><div class="row"><h3>答题卡</h3><small id="counter">${answered} / ${a.ids.length} ${a.exam?'已答':'已批改'}</small></div><div class="grid">
 ${a.ids.map((v,j)=>`<button data-act="jump" data-val="${j}" aria-label="第 ${j+1} 题 · ${v}" class="${bool(a.mark[v])?(a.mark[v]?'good':'bad'):validInput(byId[v],a.inputs[v])?'entered':''} ${a.i===j?'current':''} ${a.flags.includes(v)?'flagged':''}">${j+1}</button>`).join('')}</div>
 <small>${a.exam?'已答题会标出。未答题交卷后计错。':'只统计已提交的计分题。待复核题可练习、收藏、重试，不计入正确率。'}</small><button class="wide sub" data-act="finish">${a.exam?'提交试卷':'结束本次练习'}</button></aside></div>`
 if(!shown)for(const el of $$('[name=opt]'))el.onchange=()=>{
  if(a.exam&&Date.now()>=a.deadline)return finish(true)
  const v=$$('[name=opt]:checked').map(e=>e.value).join('')
  a.inputs[id]=v;save()
  for(const x of $$('[name=opt]'))x.parentElement.classList.toggle('picked',x.checked)
  $('.grid .current').classList.toggle('entered',validInput(q,v))
  if(a.exam)$('#counter').textContent=`${a.ids.filter(k=>validInput(byId[k],a.inputs[k])).length} / ${a.ids.length} 已答`
  else $('[data-act=grade]').disabled=!validInput(q,v)
 }
 const current=$('.grid .current'),grid=$('.grid')
 grid.scrollTop=Math.max(0,current.offsetTop-grid.offsetTop-grid.clientHeight/2)
 if(a.exam)tick()
}
function submit(){
 const a=S.active;if(!a||a.exam)return
 const q=byId[a.ids[a.i]],t=a.inputs[q.id]
 if(!validInput(q,t))return
 mark(a,q,q.answer===t)
 save();showRun()
 const result=$('#feedback')
 result.focus({preventScroll:true});result.scrollIntoView({block:'center'})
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
  if(a.exam)for(const id of a.ids)mark(a,byId[id],byId[id].answer===a.inputs[id])
  const completed=byRun(a.key),{count,correct,extra}=points(completed)
  if(completed.length)S.runs.unshift({key:a.key,exam:a.exam,count,correct,extra,elapsed:Math.max(0,Math.round(((auto?a.deadline:Date.now())-a.start)/1000)),time:Date.now()})
  S.active=null;clearInterval(timer);save();if(modal.open)modal.close();go(completed.length?'review/0':'home');
  if(auto)toast('时间已到，已自动交卷');
 };
 if(auto)return end();
 const n=a.ids.filter(id=>a.exam?!validInput(byId[id],a.inputs[id]):!bool(a.mark[id])).length;
 dialog(a.exam?'提交试卷':'结束练习',`<p>${n?`还有 ${n} 题${a.exam?'未选，交卷后计错。':'未批改，不计入成绩。'}`:'全部题目已完成。'}${a.exam?'提交后无法修改答案。':'已批改的作答将保留。'}</p>`,end,a.exam?'确认交卷':'完成');
}
function diagnostic(){
 dialog('全课诊断','<p>24 课各抽 1 道通过复算的基础或进阶题，限时 60 分钟。优先选未做过的题。交卷后按单元查看失分点，定位需要复习的课次。</p><p class="dim">每课只抽一道题，结果适合安排复习顺序，不能代表整课掌握水平。</p>',()=>{
  const m=latest();
  const ids=L.map(l=>{
   const pool=shuffle(Q.filter(q=>q.lesson===l.id&&q.difficulty<=2&&q.formal));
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
 L.map(l=>`<section class="paper pad"><a class="row" href="#lesson/${l.id}"><h3>${pad(l.id)}　${l.title}</h3>${ic('chev',16)}</a><div class="formula">${law(l)}</div><p>${esc(l.method[0])}</p><small>易错点　${esc(l.trap)}</small></section>`).join('')+'</div>';
}
function review(i){
 let r=S.runs[i];if(!r)return go('stats');
 const hs=byRun(r.key),score=points(hs)
 const summary=`${score.text}　·　${date(r.time)}　·　${Math.floor(r.elapsed/60)} 分 ${r.elapsed%60} 秒`
 main.innerHTML=back('stats','学习统计')+title(score.count?(r.exam?'考试得分 ':'练习正确率 ')+score.rate:'练习回顾',summary,`<button class="primary" data-act="redo" data-val="${i}" ${hs.every(h=>h.ok)?'disabled':''}>重练本次错题 ${ic('arrow')}</button>`)+
  (score.count?guidance(hs.filter(formal)):'')+hs.map((h,n)=>{
  const q=byId[h.id];return `<section class="paper pad review"><div class="row">${desc(q)}<div class="buttons"><b class="${h.ok?'correct':'incorrect'}">${h.ok?'正确':'待复习'}</b>${star(q)}</div></div>
  <p class="stem">${n+1}. ${esc(q.stem)}</p>
  ${q.options?`<p>${q.options.map((o,j)=>letter(j)+'. '+esc(o)).join('　')}</p>`:''}
  <div class="given">${h.version===2?'我的作答':'旧版作答'}　${esc(h.input||'未作答')}</div>
  ${oldAnswer(h.legacy)}
  <details ${!h.ok?'open':''}><summary>答案与解析</summary>${h.version===2||q.origin.mode==='choice'?answer(q,h.input,h.first):'<p>'+esc(q.origin.stem)+'</p><b>'+esc(q.origin.answer)+'</b>'+ol(q.steps)}</details></section>`
 }).join('')+back('home','课程目录');
}
function stats(){
 const m=latest(), n=graded().length, w=wrong(), total=m.size, data=[];
 for(const l of L)for(const t of topics(l.id)){
  const items=Q.filter(q=>q.lesson===l.id&&q.topic===t&&q.formal),graded=items.filter(q=>m.has(q.id)),c=graded.length,ok=sum(graded.map(q=>m.get(q.id).ok));
  data.push({lesson:l.id,topic:t,c,ok,all:items.length,rank:c?ok/c:2});
 }
 data.sort((a,b)=>a.rank-b.rank||a.lesson-b.lesson);
 main.innerHTML=title('学习统计','累计正确率按已复算题的历次提交计算。知识点只看各计分题的最近一次。35 道待复核题只记录练习，不计分。',`<a class="primary" href="#practice/status/wrong">错题重练 ${ic('arrow')}</a>`)+`
 <div class="paper pad numbers summary">${[[S.done.length+' / 24','已完成课次'],[total+' / '+Q.length,'已练题目'],[pct(sum(graded().map(h=>h.ok)),n),'累计正确率'],[w.length,'待复习题目']].map(([v,t])=>`<div><b>${v}</b>${t}</div>`).join('')}</div>
 <div class="layout"><section class="paper pad"><h2>知识点掌握度</h2>
 <p class="dim">仅统计计分题，答错的知识点排在前面。没有计分题的知识点仍可回到专项练习。</p>
 <div class="topics"><small>课次 · 知识点</small><small>已练 / 共计</small><small>掌握度</small><small>专项</small></div>
 ${data.map(d=>`<div class="topics"><span><small>${pad(d.lesson)}</small>　${esc(d.topic)}</span><span>${d.all?d.c+' / '+d.all:'仅练习'}</span><div>${d.c?pct(d.ok,d.c):'未练习'}${meter(d.ok,d.c)}</div><a class="link" href="#practice/topic/${d.lesson}/${encodeURIComponent(d.topic)}">练习</a></div>`).join('')}</section>
 <aside><div class="paper pad"><h3>下一步练什么</h3><p class="dim">${w.length?'优先重练答错的知识点，再用全课诊断检查其他课次。':'每课抽一道题，用 60 分钟找出需要复习的知识点。'}</p><button class="sub wide" data-act="diagnose">${ic('target')}全课诊断</button></div><div class="paper pad"><h3>练习与考试记录</h3>${S.runs.map((r,i)=>`<a class="quick" href="#review/${i}"><div>${r.exam?'限时测试':'专项练习'} · ${points(byRun(r.key)).text}<small>${date(r.time)}</small></div>${ic('chev',16)}</a>`).join('')||empty('完成练习或交卷后，可在这里回看答案与解析。')}</div>
 <div class="paper pad"><h3>最近作答</h3>${S.history.slice(-8).reverse().map(h=>`<button class="quick" data-act="single" data-val="${h.id}"><div>${esc(byId[h.id].topic)}<small>${h.id}</small></div><small class="${h.ok?'correct':'incorrect'}">${h.ok?'正确':'待复习'}</small></button>`).join('')||empty('暂无作答记录')}</div></aside></div>`;
}
function about(){
 dialog('课程来源与使用说明',`<p>本模块覆盖概率计算、统计推断与面试练习。理论证明可继续学习 P01。</p>
 <p>每课含一组演算、一道变式与九道独立习题。题库全部自编，考研模拟与面试题均未标为历年原题。</p>
 <p>181 题通过程序复算，计入成绩。35 道待复核题附核读说明，只供练习。课程完成度由你手动标记，练习只需单选或多选。</p>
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
 if(k==='base'||k==='condition'){
  for(const el of $$('[data-act="'+k+'"]'))el.setAttribute('aria-pressed',String(el===b))
  const val=key=>$('[data-act="'+key+'"][aria-pressed=true]').dataset.val
  $('#treeBody').innerHTML=treeBody(+val('base'),val('condition')==='posterior')
 }
 if(k==='quickTrain')begin(Q.filter(q=>q.lesson===+v).map(q=>q.id));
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
 if(k==='redo')begin(byRun(S.runs[+v].key).filter(h=>!h.ok).map(h=>h.id));
 if(!a)return;
 if(k==='grade')submit();
 if(k==='again'&&!a.exam){
  const id=a.ids[a.i]
  delete a.mark[id];delete a.inputs[id];save();showRun()
  $('#prompt').scrollIntoView({block:'start'})
 }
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
