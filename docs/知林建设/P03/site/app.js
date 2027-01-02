'use strict';
const $=s=>document.querySelector(s);
const {modules,books,lessons,related}=Course, $main=$('#main');
const lesson=id=>lessons.find(l=>l.id===id), group=k=>modules.find(m=>m[0]===k);
const inGroup=k=>lessons.filter(l=>l.id[0]===k);
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function math(s){
  return String(s).split(/(\$\$[^$]*\$\$|\$[^$]+\$)/g).map((part,i)=>{
    if(i%2===0) return esc(part);
    const n=part.startsWith('$$')?2:1;
    return katex.renderToString(part.slice(n,-n),{displayMode:n===2,throwOnError:false,strict:'ignore',trust:false});
  }).join('');
}
const STORE='lilin.p03.v1';
let state={done:{},notes:{},review:{},answers:{},last:'',runs:{},quiz:{},lastPart:{},views:{}}, memory=false;
try{
  Object.assign(state,JSON.parse(localStorage.getItem(STORE)||'{}'));
  localStorage.setItem(STORE,JSON.stringify(state));
}catch{memory=true}
function save(){
  try{localStorage.setItem(STORE,JSON.stringify(state))}
  catch{memory=true;if($('#memory-warning'))$('#memory-warning').hidden=false}
}
function download(name,text,type='application/json'){
  const url=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
}
const done=arr=>arr.filter(l=>state.done[l.id]).length;
const total=()=>done(lessons);

const progress=(n,m)=>`<progress aria-label="完成进度" value="${n}" max="${m}">${n}/${m}</progress>`;
const tag=id=>`<span class="code">${id}${state.done[id]?' ✓':''}</span>`;
function item(l,sub='',part=''){
  return `<a class="row" href="#${l.id}${part}">${tag(l.id)}<span><b>${l.title}</b>${sub?'<small>'+math(sub)+'</small>':''}</span><i>↗</i></a>`;
}
function home(){
  const next=lesson(state.last);
  const dest=next&&!state.done[next.id]?next:lessons.find(l=>!state.done[l.id])||lessons[0];
  const activity=next||total();
  return `<section class="hero">
    <div class="rings" aria-hidden="true">${Array.from({length:24},(_,i)=>'<i style="--i:'+i+'"></i>').join('')}</div>
    <div class="intro"><div class="eyebrow"><span></span>理林　/　物理学</div>
    <h1>理论物理与量子力学</h1>
    <p>从三帧照片算出加速度，到用能级反推势场。<br>每一课都可以推导、计算，再回到推导核对。</p>
    <div class="actions"><a class="btn start" href="${continueTo(dest.id)}">${total()===48?'回顾课程':activity?'继续学习':'开始学习'}　${dest.id}${readPart(dest.id)?' · '+parts[readPart(dest.id)]:''}　→</a><a class="see" href="#outline">查看全部 48 课　↗</a></div>
    </div>
    <a class="equation" href="#F05"><div>${math(String.raw`$i\hbar\,\dfrac{\partial\Psi}{\partial t}=\hat H\Psi$`)}</div><span>F05　薛定谔方程　↗</span></a>
  </section>
  <div class="section-head"><div><h2>课程地图</h2><p>点开模块看课题。每课一个实验、一道预测和两道练习，另有四道跨课题。</p></div>
  <a href="#records" class="meter"><span>学习进度　<b>${total()} / 48</b></span>${progress(total(),48)}</a></div>
  <div class="grid modules">${modules.map(([k,t,d],i)=>moduleCard(inGroup(k),k,t,d,i)).join('')}</div>
  <div class="section-head"><div><h2>补充单元</h2><p>I 刚体与非惯性系，J 原子与多体量子力学，K 测量与误差，共 18 课。单独成册，学习记录也分开保存。</p></div><a class="text-link" href="../supplement/index.html">打开补充单元　↗</a></div>
  <div class="section-head"><div><h2>按问题选课</h2><p>已学过基础微积分和线性代数，可以沿下面三条路线选读。</p></div></div>
  <div class="routes">${[
    ['守恒量能检验数值解吗？','A04 B04 B05 B06 C04'],
    ['两只钟为什么读数不同？','D01 D02 D03 E01 E05'],
    ['能谱能唯一确定势能吗？','F06 G01 G02 G06 H05 H06']
  ].map(([q,seq])=>`<div><h3>${q}</h3>${seq.split(' ').map(id=>`<a href="#${id}" title="${lesson(id).title}">${id}</a>`).join(' → ')}</div>`).join('')}</div>`;
}
function head(title,desc){
  return `<div class="page-head"><h1>${title}</h1><p>${desc}</p></div>`;
}
function outline(key='',lab=false){
  const all=!key;
  const c=group(key);
  return (all?head(lab?'计算实验':'章节索引',lab?'选择一项实验，改变输入并与默认基准比较。结果可导出 CSV。':'按课号进入正文。每个模块含六课，课号右侧的对勾表示已学完。'):
  head(key+'　'+c[1],c[2]+'　先修建议为 '+c[3]+'。'))+
  (lab?`<div class="tools"><a href="lab.js" download>计算代码 ↓</a><a href="benchmarks.json" download>48 组基准 ↓</a><a href="reproduce.py" download>Python 复核 ↓</a><a href="samples.csv" download>数值样本 ↓</a></div>`:'')+
  `<div class="tabs"><a class="${all?'selected':''}" href="#${lab?'labs':'outline'}">全部</a>${modules.map(([k,t])=>`<a class="${key===k?'selected':''}" href="#${lab?'labs/':''}${k}" title="${t}">${k}</a>`).join('')}</div>
  <div class="grid catalog ${all?'':'single'}">${modules.filter(([k])=>all||k===key).map(([k,t,d,pre])=>`<section class="box"><h2><a href="#${lab?'labs/':''}${k}">${k}　${t}</a><small>${done(inGroup(k))} / 6</small></h2>
  ${all?'<p class="muted">'+(lab?d:'先修建议　'+pre)+'</p>':''}
  ${inGroup(k).map(l=>item(l,lab?Physics.defs[l.id].title:all?'':l.question,lab?'/lab':'')).join('')}</section>`).join('')}</div>`;
}
function records(){
  const list=lessons.filter(l=>state.notes[l.id]||state.review[l.id]||state.runs[l.id]||state.done[l.id]||state.answers[l.id+'0']||state.answers[l.id+'1']||itemsFor(l.id).some((_,i)=>resultOf(l.id,i))||readPart(l.id));
  return head('学习记录','已完成 '+total()+' / 48 课。'+(memory?'当前浏览器限制了本地存储，请在离开前导出记录。':'记录保存在此浏览器与当前文件地址下。移走文件或清理缓存前，请先导出。'))+
  `<div class="tools"><button id="export">导出学习记录 ↓</button>${lesson(state.last)?'<a href="'+continueTo(state.last)+'">回到 '+state.last+' →</a>':''}</div>
  ${reviewLinks()}
  <section class="box"><h2>复习清单</h2>${list.filter(l=>state.review[l.id]).map(l=>item(l,state.notes[l.id]||l.question)).join('')||'<p>可在课程顶部点「加入复习」，把要重看的课放在这里。</p>'}</section>
  <section class="box"><h2>学习足迹</h2>${list.map(l=>item(l,[state.done[l.id]?'已学完':'学习中',readPart(l.id)?'上次读到'+parts[readPart(l.id)]:'',scoreLine(l.id),state.runs[l.id]?'保留了实验参数':'',state.notes[l.id]?'已记笔记':'',state.answers[l.id+'0']||state.answers[l.id+'1']?'有旧草稿':''].filter(Boolean).join('　'),readPart(l.id)?'/'+readPart(l.id):'')).join('')||'<p>学习后，可从这里继续。</p>'}</section>`;
}
function labPanel(l){
  const d=Physics.defs[l.id],saved=state.runs[l.id];
  return bench(l)+`<details class="fold" id="free" data-place><summary>自由实验 <small>可选 · 不改变题目预设</small></summary><p>${esc(d.note)}</p>
  <form id="calculator"><div class="fields">${d.params.map(([k,v,a,b,int],i)=>`<label>${esc(k)}<input type="number" required step="${int?'1':'any'}" min="${a}" max="${b}" value="${esc(saved?.[i]??v)}" name="p${i}"><small>${a} – ${b}${int?' · 整数':''}</small></label>`).join('')}</div>
  <div class="actions"><button class="primary" type="submit">计算</button><button type="button" id="reset">恢复默认</button><button type="button" id="retain">保留参数</button><button type="button" id="csv">导出 CSV</button></div>
  <p id="calc-state" role="status"></p></form><div id="results" aria-live="polite"></div></details>`;
}
function research(l){
  return `<details class="box fold" id="research" data-place><summary>研究延伸 <small>自选验证与下载</small></summary>
  <p>${math(l.research)}</p>
  <h3>进一步验证</h3><p>${math(l.experiment)}</p>
  <p class="muted">按上文固定参数重新计算，保留自由实验的自选参数。</p>
  <div class="tools"><button type="button" class="primary" id="investigate">运行验证</button><a href="${Inquiry.source(l.id)}" download>验证代码 ↓</a></div>
  <div id="evidence" aria-live="polite"></div>
  <div class="tools"><a href="lab.js" download>源代码 ↓</a><a href="benchmarks.json" download>基准数据 ↓</a><a href="reproduce.py" download>Python 复核 ↓</a><a href="#labs">全部实验 ↗</a></div></details>`;
}
function activateLab(l){
  const d=Physics.defs[l.id],inputs=Array.from(document.querySelectorAll('#calculator input'));
  const vals=()=>inputs.map(el=>el.valueAsNumber);
  const format=x=>x===undefined?'—':String(Number(x.toPrecision(9)));
  const base=Physics.solve(l.id);
  function update(){
    try{
      const result=Physics.solve(l.id,vals());
      $('#results').innerHTML=resultTables(['当前','默认'],[result,base]);
      return result;
    }catch(e){$('#results').innerHTML='<p class="error">'+esc(e.message)+'</p>'}
  }
  const signal=text=>$('#calc-state').textContent=text;
  $('#calculator').onsubmit=e=>{e.preventDefault();signal(update()?'已按当前参数计算':'请检查参数范围')};
  inputs.forEach(el=>el.oninput=()=>{signal('');update()});
  $('#reset').onclick=()=>{inputs.forEach((el,i)=>el.value=d.params[i][1]);delete state.runs[l.id];save();update();signal('已恢复默认参数')};
  $('#retain').onclick=()=>{if(update()){state.runs[l.id]=vals();save();signal(memory?'仅当前页面保留参数':'已保留参数，重开时自动载入')}};
  $('#csv').onclick=()=>{
    const out=update();if(!out)return;
    const keys=[...new Set([...Object.keys(out),...Object.keys(base)])];
    const rows=[['课号','类别','物理量','当前值','默认值'],...d.params.map(([name,v],i)=>[l.id,'输入',name,vals()[i],v]),...keys.map(k=>[l.id,'输出',k,out[k],base[k]])];
    download(l.id+'.csv','\uFEFF'+rows.map(row=>row.join(',')).join('\r\n'),'text/csv');
  };
  $('#investigate').onclick=()=>{
    const {pass,rows,summary}=Inquiry.run(l.id);
    const part=rows.length>10?[...rows.slice(1,6),...rows.slice(-4)]:rows.slice(1);
    const show=v=>typeof v==='number'?format(v):esc(v);
    $('#evidence').innerHTML=`
      <div class="tip ${pass?'':'warn'}"><b>${pass?'符合预期':'需要复查'}</b><p>${esc(summary)}</p></div>
      <div class="scroll"><table><thead><tr>${rows[0].map(k=>'<th>'+esc(k)+'</th>').join('')}</tr></thead>
      <tbody>${part.map((row,i)=>((i===5&&rows.length>10)?'<tr><td colspan="'+row.length+'">…</td></tr>':'')+'<tr>'+row.map(v=>'<td>'+show(v)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
      <p class="muted">共 ${rows.length-1} 行${rows.length>10?'，预览前 5 行和后 4 行':''}。长扫描只列代表点，宽表可左右滚动。</p>
      <button type="button" id="data-csv">导出验证结果表 ↓</button>`;
    $('#data-csv').onclick=()=>download(l.id+'-check.csv','\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
  };
  update();
}
const sections=[['model','模型'],['lab','实验'],['practice','练习']];
function detail(l){
  const {id}=l,k=id[0],idx=lessons.indexOf(l),prev=lessons[idx-1],next=lessons[idx+1];
  const last=readPart(id);
  return `<div class="crumb"><a href="#outline">章节索引</a>　/　<a href="#${k}">${k}　${group(k)[1]}</a>　/　${id}</div>
  <div class="reading"><aside>
  <div class="side"><h3>${k}　${group(k)[1]}</h3>${inGroup(k).map(t=>`<a class="${t===l?'here':''}" href="#${t.id}">${tag(t.id)} <span>${t.title}</span></a>`).join('')}
  <a class="all" href="#outline">全部章节 →</a></div></aside>
  <article>
  <div class="lesson-head"><div class="lesson-tools"><span>${id}　/　第 ${idx+1} 课</span><button id="review">${state.review[id]?'移出复习':'加入复习'}</button></div>
  <h1>${l.title}</h1><p>${math(l.question)}</p>
  ${last?`<a class="resume" href="${continueTo(id)}">上次读到 · ${parts[last]} →</a>`:''}</div>
  <div class="anchors" aria-label="课内跳转">${sections.map(([key,title])=>`<a href="#${id}/${key}">${title}</a>`).join('')}</div>
  <details class="box fold" id="model" data-place><summary>现象与模型 <small>假设、单位与推导</small></summary><p>${math(l.scene)}</p>
  <h3>建模假设</h3><p>${math(l.model)}</p>
  <div class="cross"><a href="#${id}/steps">推导与算例 ↓</a><a href="#${id}/refs">课间对照 ↓</a></div>
  <h3>变量、单位与量纲</h3><ul class="units">${l.units.map(u=>'<li>'+math(u)+'</li>').join('')}</ul>
  <section id="steps" data-place><h2>公式推导</h2><ol class="steps">${l.steps.map(x=>'<li>'+math(x)+'</li>').join('')}</ol>
  <div class="tip"><b>物理直觉</b><p>${math(l.intuition)}</p></div>
  <h3>典型算例</h3><p>${math(l.example)}</p>
  <div class="tip warn"><b>常见误解</b><p>${math(l.pitfall)}</p></div>
  <div class="cross"><a href="#${id}/lab">对照实验 ↓</a><a href="#${id}/refs">延伸与关联 ↓</a></div></section></details>
  <section class="box lab" id="lab" data-place>${labPanel(l)}</section>
  <section class="box" id="practice" data-place><h2>练习与解答 <small id="score">${scoreLine(id)}</small></h2>
  <p class="muted">统计本课预测与各题的最近一次提交。观察、计算和标记学完不计分。</p>
  <div class="cross"><a href="#${id}/observation">对照读数 ↑</a><a href="#${id}/steps">回看推导 ↑</a></div>
  ${itemsFor(id).slice(1).map((_,i)=>questionCard(l,i+1)).join('')}
  <div class="cross"><a href="#${id}/refs">延伸与关联 ↓</a><a href="#${id}/journal">个人笔记 ↓</a></div></section>
  ${research(l)}
  ${journal(l)}
  <section class="box" id="refs" data-place><h2>延伸与关联</h2>
  <h3>理林课间对照</h3>${bridgeRows(l)}
  ${l.links.length?'<h3>知识关联</h3>':''}
  ${l.links.map(([name,num,why])=>{
    const [title,url,task]=related[name+num];
    return `<div class="ref"><a href="${url}" target="_blank" rel="noopener"><b>${name} ${num}　${title}　↗</b></a><span>${math(why)}</span></div>`;
  }).join('')}</section>
  <div class="end"><a href="${prev?'#'+prev.id:'#outline'}">← ${prev?prev.id:'索引'}</a>
  <button id="done" class="primary">${state.done[id]?'已学完 ✓　撤销':'标记学完'}</button><a href="${next?'#'+next.id:'#records'}">${next?next.id:'记录'} →</a></div>
  <p role="status" class="muted" id="done-status"></p></article></div>`;
}
function activateLesson(l){
  const id=l.id;state.last=id;save();
  $('#review').onclick=e=>{
    state.review[id]=!state.review[id];save();e.currentTarget.textContent=state.review[id]?'移出复习':'加入复习';
  };
  $('#done').onclick=e=>{
    state.done[id]=!state.done[id];save();e.currentTarget.textContent=state.done[id]?'已学完 ✓　撤销':'标记学完';
    $('.here .code').textContent=id+(state.done[id]?' ✓':'');
    $('#done-status').textContent='学习进度　'+total()+' / 48';
  };
  $('#note').oninput=e=>{state.notes[id]=e.target.value;save()};
  wireChoices(l);
  if(state.views[id]?.seen)observe(l);
  activateLab(l);
}
let onLesson='';
function render(){
  const [key,part]=location.hash.slice(1).split('/'),l=lesson(key);
  const active=l||group(key)?'outline':['records','labs','outline'].includes(key)?key:'home';
  const label={outline:'章节索引',records:'学习记录',labs:'计算实验',home:'理论物理与量子力学'};
  document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  document.title=(l?l.id+' '+l.title:label[active])+' · 理林';
  if(!l||l.id!==onLesson){
    stopFlight();
    $main.innerHTML=l?detail(l):group(key)?outline(key):active==='outline'?outline():active==='labs'?outline(group(part)?part:'',true):active==='records'?records():home();
    $main.insertAdjacentHTML('afterbegin','<p id="memory-warning" role="status" '+(memory?'':'hidden')+'>浏览器限制存储，离开前可在学习记录导出备份。</p>');
    if(l)activateLesson(l);
    if(active==='records')$('#export').onclick=()=>download('理林-学习记录.json',JSON.stringify(state,null,2));
    onLesson=l?.id||'';
  }
  navigation(!!l);
  if(!l||!goPart(l,part)){scrollTo(0,0);$main.focus({preventScroll:true})}
}
const search=$('#search');
function hitList(){
  const q=$('#query').value.trim().toLowerCase();
  const matches=lessons.filter(l=>[l.id,l.title,l.question,Physics.defs[l.id].title,JSON.stringify(l),...itemsFor(l.id).map(x=>x.q)].join(' ').toLowerCase().includes(q));
  $('#hits').innerHTML='<p class="muted">'+(q?'找到 '+matches.length+' 课':'输入关键词，例如「守恒」「波包」「量子态」')+'</p>'+matches.map(l=>item(l,l.question)).join('');
  $('#hits').scrollTop=0;
}
function find(){
  search.showModal();$('#query').value='';hitList();$('#query').focus();
}
$('#find').onclick=find;
$('#query').oninput=hitList;
$('#query').onkeydown=e=>{if(e.key==='Enter')$('#hits a')?.click()};
$('#close').onclick=()=>search.close();
$('#hits').onclick=e=>{if(e.target.closest('a')) search.close()};
$('#top').onclick=()=>scrollTo(0,0);
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!search.open&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();find()}
});
document.querySelector('.skip').onclick=e=>{e.preventDefault();$main.focus()};
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link&&link.hash===location.hash){e.preventDefault();render()}
});
setupNavigation();
window.addEventListener('hashchange',render);
render();
