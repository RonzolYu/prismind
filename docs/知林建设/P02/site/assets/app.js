'use strict';
const {lessons,modules,labs,sections,docs,notes}=window.P02;
const study=window.P02Study;
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const at=id=>lessons.find(l=>l.id===id);
const labBy=id=>labs.find(l=>l.slug===id);
const byModule=id=>modules.find(m=>m.id===id[0]);
const esc=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const num=x=>x===null?'—':x===0?'0':Math.abs(x)<.001?x.toExponential(4):Number(x.toPrecision(6)).toString();
const key='zhilin.p02.v1.done';
let done=new Set(), ephemeral=false;
try {done=new Set(JSON.parse(localStorage.getItem(key)||'[]').filter(at));}
catch {ephemeral=true;}
const save=id=>{try{
  const saved=new Set(JSON.parse(localStorage.getItem(key)||'[]'));
  if(done.has(id))saved.add(id);else saved.delete(id);
  localStorage.setItem(key,JSON.stringify([...saved]));
  done=new Set([...saved].filter(at))
}catch{ephemeral=true;}};
const check=id=>done.has(id)?'<span aria-label="已学完" class="tick">✓</span>':'<span class="arr">↗</span>';
const link=id=>`<a href="#${id}"><b>${id}</b> ${at(id).title}</a>`;
const cards=(ids,current='')=>ids.map(id=>`<a class="lessonlink ${current===id?'current':''}" href="#${id}"><b>${id}</b><span>${at(id).title}</span>${check(id)}</a>`).join('');
const dl=(href,label)=>`<a class="download" download href="${href}">${label} ↓</a>`;
const pageTitle=t=>document.title=t+' · 知林 P02';
const crumb=(page='课程目录',target='home')=>`<div class="crumb"><a href="#${target}">← ${page}</a><span> / </span>偏微分方程与动力系统</div>`;
const caption=['染料在环上平移半圈，峰值为何变低？','两端冷却时，短波与长波谁先消失？','能量几乎不变时，振动相位还会偏移吗？','守恒通量能保持均值，能否保持剖面？','两个频率叠加，哪一个波峰走得快？','均匀平衡稳定，纹理为何仍能长大？'];
const subjects=['问题','模型','推导','例题','参数','数值','练习','复习'];
function heatGraph(){
  const h=labBy('heat'), X=i=>34+378*h.x[i],Y=u=>162-136*u;
  const path=vals=>vals.map((u,i)=>(i?'L':'M')+X(i).toFixed(2)+' '+Y(u).toFixed(2)).join('');
  const curve=(u,c,w,op=1)=>`<path d="${path(u)}" stroke="${c}" stroke-width="${w}" opacity="${op}" fill="none"/>`;
  let between='';
  for(let j=1;j<8;j++){
    const t=j*.0625;
    between+=curve(h.x.map(x=>Math.sin(Math.PI*x)*Math.exp(-.1*Math.PI**2*t)+.4*Math.sin(3*Math.PI*x)*Math.exp(-.9*Math.PI**2*t)),'#addec0',1.2,.43);
  }
  return `<a href="#lab/heat" class="heroGraph"><div class="row"><span>热棒上的温度剖面</span><b>实验 02 ↗</b></div>
  <svg viewBox="0 0 434 190" role="img" aria-label="零温端点热棒上，初始双峰逐渐衰减为近似单峰">
  <g stroke="#c6ded0" stroke-width=".65" opacity=".28">${[0,1,2,3,4].map(j=>`<path d="M34 ${26+34*j}h378 M${34+94.5*j} 26v136"/>`).join('')}</g>
  <path d="${path(h.end.u)} L412 162 L34 162Z" fill="#b6e1bf" opacity=".11"/>
  <g fill="#c1dfce" font-size="12"><text x="12" y="30">1</text><text x="12" y="166">0</text><text x="11" y="14">u</text><text x="30" y="182">0</text><text x="211" y="182">0.5</text><text x="408" y="182">1</text><text x="422" y="166">x</text></g>
  ${between}${curve(h.start.u,'#f7cd89',2.75)}${curve(h.end.u,'#b5f7da',3)}</svg>
  <div class="legend"><span style="--series:#f7cd89">初始　t = 0</span><span style="--series:#b5f7da">终时　t = 0.5</span></div></a>`;
}
function home(){
  pageTitle(window.P02.title);
  const next=lessons.find(l=>!done.has(l.id));
  return `<section class="hero">
    <div><div class="eyebrow">P02　 /　数学与计算　 ·　离线课程</div>
    <h1>偏微分方程与动力系统</h1>
    <p>沿着一团染料、一根热棒和一条振动的弦，<br class="wide">看懂方程怎样决定运动，再用数据检验推导。</p>
    <div class="actions"><a class="primary" href="#${next?.id||'A01'}">${done.size?(next?'继续学习':'从头复习'):'开始学习'}　${next?.id||'A01'}　→</a>
    <a href="#labs">查看 6 组实验 ↗</a></div></div>${heatGraph()}</section>
    <div class="row leadrow"><div><h2>课程目录 <small>8 个模块　/　36 课</small></h2></div>
    <div class="progress"><progress max="36" value="${done.size}" aria-label="课程进度"></progress><span>已完成 <b>${done.size}</b> / 36</span></div></div>
    ${ephemeral?'<p role="status">本机存储不可用，当前学习进度仅在本次打开期间保留。</p>':''}
    <div class="guide">建议先修微积分、常微分方程与线性代数。初学按 A 至 H 顺序阅读，复习可按课号或关键词搜索。</div>
    ${study.home()}
    <div class="grid">${modules.map(m=>`<section class="module" id="mod-${m.id}"><div class="row"><div class="letter">${m.id}</div><h3>${m.title}</h3><i>${m.symbol}</i></div><p>${m.lead}</p>${cards(m.ids)}</section>`).join('')}</div>
    <section class="routes"><h2>按问题复习</h2>
    ${[['从物理量到误差表','A01','B01','B04','C04','H01'],['守恒与稳定性','A03','C03','D03','E03','F03','G04'],['从频谱到误差估计','C02','F01','G05','H02','H03','H04','H05']].map(([name,...ids])=>`<div><strong>${name}</strong>${ids.map(i=>`<a title="${at(i).title}" href="#${i}">${i}</a>`).join(' → ')}</div>`).join('')}</section>`;
}
function finish(id){return done.has(id)?'✓ 已学完 · 取消标记':'标记本课已学完';}
function teach(d){
  const i=lessons.indexOf(d),m=byModule(d.id), id=d.id;
  pageTitle(id+' '+d.title);
  const relevant=d.labs.map(k=>labBy(k));
  const count=()=>m.ids.filter(x=>done.has(x)).length;
  const back=id=>id?link(id):'<a href="#home">返回目录</a>';
  const cross=`${relevant.map(l=>`<a class="cross" href="#lab/${l.slug}"><div><span class="eyebrow">配套实验　/　${l.title}</span><strong>${caption[labs.indexOf(l)]}</strong><small>${l.method}　·　${l.focus===id?'本课基准':'关联算例，参数见实验页'}</small></div><b>↗</b></a>`).join('')}
  ${id==='F02'||id==='F03'?'<p class="actions">'+dl('data/kdv_check.json','孤子数据')+'</p>':''}`;
  const heat=id==='C04';
  const intro=heat?'把网格加密一倍，显式算法的步长应该怎么选？先猜一猜，对照两组数据，再看稳定条件。':d.lead;
  const compare=heat?'<div class="stepLinks"><a href="#C04/0">回看步长预测 ↑</a><a href="#C02/4/C04">对读 C02 中点温差 →</a></div>':'';
  return `${crumb('课程目录','home/'+m.id)}<div class="study"><aside><div class="asidebox"><div class="eyebrow">模块 ${m.id}　/　<span id="section-progress">${count()} / ${m.ids.length}</span> 课</div><h3>${m.title}</h3>${cards(m.ids,id)}<a class="back" href="#home/${m.id}">查看全部模块 ↗</a></div></aside>
  <article><div class="eyebrow">P02 ／ ${id}　·　第 ${i+1} 课　·　${m.title}</div>
  <h1>${d.title}</h1><p class="lead">${intro}</p>
  <div class="meta">先修　${d.requires.map(link).join('　')||'微积分与常微分方程基础'}</div>
  <nav class="tabs" aria-label="课内导航">${subjects.map((s,j)=>`<a class="${[0,2,6].includes(j)?'mainStep':'minorStep'}" href="#${id}/${j}">${heat&&j===0?'猜步长':s}</a>`).join('')}<button type="button" id="allParts" aria-expanded="false">全部 ▾</button></nav>
  ${d.body.map((html,j)=>`<section class="prose s${j}" id="part${j}">
  ${j===0&&heat?study.predict():''}
  <h2><span>0${j+1}</span>${sections[j]}</h2>
  ${heat&&j===2?`<p class="lead">${d.lead}</p>${compare}`:''}
  ${id==='C02'&&j===4?'<a href="#C04/6" class="returnHeat">对照 C04 显式计算 →</a>':''}
  ${j===6?study.exercises(d):html}${j===5?cross:''}${j===6?compare:''}</section>`).join('')}
  <section id="part7" class="prose"><h2><span>08</span>复习线索</h2><div class="guide">${d.tags.map(esc).join('　·　')}</div><p>${esc(d.lead)}</p><p><a href="#${id}/2">对照推导</a>　<a href="#${id}/6">回看三道选择题</a></p></section>
  <button id="finish" class="primary" aria-pressed="${done.has(id)}">${finish(id)}</button><span id="message" role="status"></span>
  <div class="pair"><div><small>上一课</small>${back(lessons[i-1]?.id)}</div><div><small>${i===35?'全课结束':'下一课'}</small>${back(lessons[i+1]?.id)}</div></div>
  </article></div>`;
}
function profiles(l,component='u'){
  const x=l.x, v=l.end[component], ref=l.end[component+'_ref'], ini=l.start[component];
  const min=Math.min(...v,...ref,...ini), max=Math.max(...v,...ref,...ini);
  const lo=min-.075*(max-min),hi=max+.075*(max-min);
  const X=i=>54+534*x[i]/l.parameters.L,Y=v=>180-154*(v-lo)/(hi-lo);
  const line=(vals,c,w,dash='')=>`<polyline fill="none" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" points="${vals.map((z,i)=>X(i).toFixed(2)+','+Y(z).toFixed(2)).join(' ')}"/>`;
  return `<figure><figcaption>${component} 的空间剖面　·　t = 0 与 ${l.parameters.T}</figcaption>
  <svg viewBox="0 0 610 213" role="img" aria-label="${l.title}的初值、末时数值解以及参考解">
  ${[0,.25,.5,.75,1].map(f=>`<path stroke="var(--line)" d="M54 ${180-154*f}h534 M${54+534*f} 26v154"/><g fill="var(--mut)" font-size="12"><text x="45" text-anchor="end" y="${184-154*f}">${(lo+f*(hi-lo)).toFixed(2)}</text><text x="${54+534*f}" text-anchor="middle" y="199">${Number((f*l.parameters.L).toFixed(2))}</text></g>`).join('')}
  ${line(ini,'#84948e',2,'6 5')}${line(v,'#0a7065',2.7)}
  ${ref.map((r,j)=>j%8?'':`<circle cx="${X(j)}" cy="${Y(r)}" r="2.65" fill="#fffaf1" stroke="#b35730" stroke-width="1.5"/>`).join('')}
  <text x="596" y="182" font-size="12">x</text></svg>
  <div class="legend"><span style="--series:#84948e">初值</span><span style="--series:#0a7065">数值解</span><span style="--series:#b35730">参考解采样</span></div></figure>`;
}

const labBrief=[
 '迎风平均保住了均值，却压低了峰值。观察误差比能否随加密逐渐接近 2。',
 '高频比低频更快消失。这里的零温边界允许热量流出，均值可以改变。',
 '末时相位的微小偏差会造成位移误差。守恒检查需搭配解析解比较。',
 '正流速保证迎风方向一致。改变黏性时，基准的初始起伏也随之改变。',
 '线性三阶方程中的两个波数以不同相速度传播。这里没有加入 KdV 的非线性项。',
 '初值播入的是第 4 模。线性增长与非线性饱和可分开核对，比较两种扩散率的对照见 G05。'
];
function listLabs(){
  pageTitle('数值实验');
  return `<section class="intro"><div class="eyebrow">P02　/　可复算数据</div><h1>数值实验</h1>
  <p>先预测剖面怎样变化，再比较解析解或独立基准。每组保留 4 级网格和最细网格的 21 个时刻。</p><div class="actions">${dl('data/convergence.csv','收敛总表 CSV')}</div></section>
  <div class="grid labs">${labs.map((l,j)=>`<a class="module" href="#lab/${l.slug}"><div class="row"><b>0${j+1}</b><h2>${l.title}</h2><strong>↗</strong></div><p>${caption[j]}</p>${profiles(l)}<div class="stat"><span>最细网格　${l.series.at(-1).n}</span><span>观测阶　${l.series.at(-1).order.toFixed(3)}</span></div></a>`).join('')}</div>
  <section class="routes"><h2>色散补充　/　非线性 KdV 核验</h2><p>把单孤子的解析剖面推进到 t = 0.5。比较 64、128、256 点结果，核查波峰位置以及质量、平方积分和 Hamilton 量。</p>
    <div><a href="#F02/5">F02　行波与峰位</a><a href="#F03/5">F03　守恒量与误差</a><a class="download" href="data/kdv_check.json" download>孤子数据 ↓</a></div></section>
  <section class="routes"><h2>数值误差　/　两项检查</h2><p>比较稳定性与精度的要求，再用网格加密结果检验误差估计。</p><div>${link('H04')}${link('H05')}</div></section>`;
}
function experiment(l){
  const final=l.series.at(-1),idx=labs.indexOf(l);
  pageTitle(l.title);
  return `${crumb('数值实验','labs')}<div class="study labpage"><aside><div class="asidebox"><div class="eyebrow">实验目录</div>${labs.map((v,j)=>`<a href="#lab/${v.slug}" class="lessonlink ${l===v?'current':''}"><b>0${j+1}</b>${v.title}</a>`).join('')}</div></aside>
  <article><div class="eyebrow">实验 0${idx+1}　 /　${l.method}</div><h1>${l.title}</h1><p class="lead">${caption[idx]}</p>
  <div class="meta">配套课文　${link(l.focus)}</div>
  <div class="fields">${[['模型',l.model],['初始条件',l.initial],['边界条件',l.boundary],['无量纲参数',Object.entries(l.parameters).map(([k,v])=>k+' = '+num(v)).join('　')]].map(([k,v])=>`<div><b>${k}</b><span>${esc(v)}</span></div>`).join('')}</div>
  ${profiles(l)}${l.slug==='reaction'?profiles(l,'v'):''}
  <p>${labBrief[idx]}</p>
  <section class="prose"><h2>四级网格对照</h2><p><strong>基准</strong>　${l.reference}</p>
  <table><thead><tr><th>N</th><th>Δx</th><th>Δt</th><th>步数</th><th>最大误差</th><th>观测阶</th></tr></thead>
  <tbody>${l.series.map(r=>`<tr>${[r.n,r.dx,r.dt,r.steps,r.error,r.order].map(v=>`<td>${num(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p class="guide">固定 t = ${l.parameters.T}，在全部网格点取绝对误差最大值。双组分取两者中较大者。观测阶为相邻粗、细网格误差比的以 2 为底的对数。</p>
  <p><strong>稳定性</strong>　${l.stability}</p><p><strong>误差来源</strong>　${l.errors}</p>
  <h2>复算数据</h2>
  <div class="actions">${dl('data/'+l.slug+'.csv','时空表 CSV') }${dl('data/'+l.slug+'.json','完整 JSON')}</div>
</section>
  <section class="routes"><h2>关联课程</h2>${cards(l.links)}</section></article></div>`;
}
function handleLesson(d){
  const id=d.id;
  study.handle(d);
  const tabs=$('.tabs'),expand=$('#allParts');
  function setOpen(open){
    tabs.classList.toggle('open',open);
    expand.setAttribute('aria-expanded',open);
    updateTabs();
  }
  expand.onclick=()=>setOpen(!tabs.classList.contains('open'));
  tabs.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setOpen(false)));
  tabs.onkeydown=e=>{if(e.key==='Escape'){setOpen(false);expand.focus();}};
  $('#finish').onclick=e=>{
    if(done.has(id)) done.delete(id); else done.add(id);
    save(id);
    e.currentTarget.textContent=finish(id);
    e.currentTarget.setAttribute('aria-pressed',done.has(id));
    $('#message').textContent=ephemeral?'仅本次打开有效':(done.has(id)?'本机已记录':'已取消标记');
    const m=byModule(id);
    $('#section-progress').textContent=m.ids.filter(i=>done.has(i)).length+' / '+m.ids.length;
    $('aside .current').lastElementChild.outerHTML=check(id);
  };
}
let activeRoute='';
function fitContent(){
  for(const box of $$('.scrollTable')){
    if(!box.clientWidth)continue;
    box.classList.remove('compact');
    if(box.clientWidth<550||box.scrollWidth>box.clientWidth+1)box.classList.add('compact');
  }
  const els=$$('.scrollMath,.scrollTable,.scrollInline');
  const overflow=els.filter(el=>el.className!=='scrollTable' && el.clientWidth && el.scrollWidth>el.clientWidth+1);
  for(const el of overflow){
    const math=el.firstElementChild;
    const size=parseFloat(getComputedStyle(math).fontSize);
    const reduced=Math.min(size,Math.max(16,size*el.clientWidth/el.scrollWidth-.2));
    if(reduced<size)math.style.fontSize=reduced+'px';
  }
  for(const el of overflow)if(el.scrollWidth>el.clientWidth+1)study.fold(el);
  for(const el of els){
    const wide=el.clientWidth>0&&el.scrollWidth>el.clientWidth+2;
    el.toggleAttribute('data-wide',wide);
    if(wide)el.tabIndex=0;else el.removeAttribute('tabindex');
  }
}
function route(){
  const [route='home',part,from]=location.hash.slice(1).split('/');
  const main=$('#content');
  if(route==='content'){main.focus();return;}
  const d=at(route),lab=route==='lab'?labBy(part):null;
  const view=lab?'lab/'+part:d?d.id:route==='labs'?route:'home';
  const fresh=activeRoute!==view;
  if(fresh){
    activeRoute=view;
    main.innerHTML=d?teach(d):lab?experiment(lab):view==='labs'?listLabs():home();
    if(d)handleLesson(d);
    $$('.prose table, .prose math[display="block"]').forEach(el=>{
      if(el.nodeName==='TABLE')study.prepareTable(el);
      const box=document.createElement('div');
      box.className=el.nodeName==='TABLE'?'scrollTable':'scrollMath';
      el.before(box);box.appendChild(el);
      const tip=document.createElement('span');tip.className='panTip';
      tip.textContent='左右滑动查看完整'+(el.nodeName==='TABLE'?'表格':'公式')+' ↔';box.after(tip);
    });
    $$('.prose math[display="inline"]').forEach(el=>{
      if(el.textContent.length<20 || el.closest('table'))return;
      const outer=document.createElement('span');outer.className='scrollInline';
      el.before(outer);outer.appendChild(el);
    });
    fitContent();
    document.fonts.ready.then(fitContent);
    $$('.problem details').forEach(el=>el.addEventListener('toggle',fitContent));
    $$('header nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+(d?'home':lab?'labs':view)?'page':'false'));
    main.focus({preventScroll:true});
  }
  let destination=null;
  if(d?.id==='C02'){
    const back=$('.returnHeat');
    back.textContent=from==='C04'?'← 返回 C04 练习与选择':'对照 C04 显式计算 →';
  }
  if(route==='home' && /^[A-H]$/.test(part))destination=document.getElementById('mod-'+part);
  if(d && /^[0-7]$/.test(part))destination=$('#part'+part);
  if(destination)destination.scrollIntoView();else window.scrollTo(0,0);
  if(destination&&fresh){
    const href=location.href;
    document.fonts.ready.then(()=>{if(location.href===href&&destination.isConnected)destination.scrollIntoView()});
  }
  updateTabs();
}
function updateTabs(){
  const bar=$('.tabs');if(!bar)return;
  const t=bar.getBoundingClientRect().bottom+28;
  let current=$$('.prose').filter(e=>e.getBoundingClientRect().top<=t).length-1;
  if(window.innerHeight+scrollY>=document.documentElement.scrollHeight-3)current=7;
  const a=$$('.tabs a')[Math.max(0,current)];
  if(!a)return;
  const expand=$('#allParts');
  expand.textContent=bar.classList.contains('open')?'收起 ▴':a.classList.contains('minorStep')?a.textContent+' ▾':'全部 ▾';
  expand.setAttribute('aria-label','八段目录，当前为'+a.textContent);
  if(a.getAttribute('aria-current')==='location')return;
  $$('.tabs a').forEach(b=>b.removeAttribute('aria-current'));a.setAttribute('aria-current','location');
  if(a.offsetLeft<bar.scrollLeft||a.offsetLeft+a.offsetWidth>bar.scrollLeft+bar.clientWidth)bar.scrollLeft=a.offsetLeft-10;
}
const plain=html=>html.replace(/<annotation[^>]*>[\s\S]*?<\/annotation>/g,'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ');
const matchIndex=lessons.map(d=>({d,main:[d.id,d.title,d.lead,...d.tags,...d.refs.flat()].join(' ').toLowerCase(),chapters:d.body.map(plain)}));
function search(){
  const q=$('#q').value.trim().toLowerCase();
  const matches=matchIndex.map(({d,main,chapters})=>{
    const idx=chapters.findIndex(t=>t.toLowerCase().includes(q));
    const top=main.includes(q);if(!top && idx<0)return null;
    const line=chapters[idx]||'';
    const start=Math.max(0,line.toLowerCase().indexOf(q)-22);
    const target=top?d.id:d.id+'/'+idx;
    return `<a href="#${target}"><b>${d.id}　${d.title}</b><small>${top?esc(d.tags.join(' · ')):esc(line.slice(start,start+90))}</small></a>`;
  }).filter(Boolean);
  $('#found').textContent=matches.length?'共 '+matches.length+' 课':'没有匹配的课文，请试试更短的词。';
  $('#results').innerHTML=matches.join('');
  $('#results').scrollTop=0;
}
const dialog=$('#finder');
function openFind(){dialog.showModal();$('#q').focus();$('#q').select();search();}
$('#find').onclick=openFind;
$('#close').onclick=()=>dialog.close();
$('#q').oninput=search;
$('#results').onclick=e=>{if(e.target.closest('a'))dialog.close();};
$('#up').onclick=()=>window.scrollTo(0,0);
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!dialog.open&&!e.ctrlKey&&!e.metaKey){e.preventDefault();openFind();}
  if(e.key==='Enter'&&document.activeElement===$('#q'))$('#results a')?.click();
});
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(a&&a.hash!==location.hash)history.replaceState({...history.state,p02Top:scrollY},'');
  if(a && a.hash===location.hash){e.preventDefault();route();}
});
window.addEventListener('hashchange',()=>{
  route();
  const top=history.state?.p02Top,href=location.href;
  if(Number.isFinite(top))document.fonts.ready.then(()=>{if(location.href===href)scrollTo(0,top)});
});
window.addEventListener('scroll',updateTabs,{passive:true});
window.addEventListener('resize',()=>{
  $$('.prose math[style]').forEach(el=>{study.unfold(el);el.style.fontSize=''});
  fitContent();updateTabs();
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
route();
