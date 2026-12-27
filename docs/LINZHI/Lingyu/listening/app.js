'use strict';
(()=>{
const $=id=>document.getElementById(id), text=(id,t)=>$(id).textContent=t;
const icons={
  play:'<path fill="currentColor" stroke="none" d="M6 3.8q0-1.6 1.5-.8l13 8.1q1.3.9 0 1.8l-13 8.1Q6 21.9 6 20.2Z"/>',
  pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  next:'<path fill="currentColor" stroke="none" d="M4 4v16l12-8Z"/><path stroke-width="2.8" d="M18 5v14"/>',
  prev:'<path fill="currentColor" stroke="none" d="M20 4v16L8 12Z"/><path stroke-width="2.8" d="M6 5v14"/>',
  shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 4-3h3l-3-3m3 3-3 3',
  sequence:'M3 5h18M3 12h10M3 19h12m-1-4 4 4-4 4',
  mix:'M3 7h17l-4-4m4 4-4 4M21 17H4l4-4m-4 4 4 4',
  all:'M4 11V9q0-3 3-3h13l-3-3m3 3-3 3m3 4v2q0 3-3 3H4l3-3m-3 3 3 3',
  one:'M4 11V9q0-3 3-3h13l-3-3m3 3-3 3m3 4v2q0 3-3 3H4l3-3m-3 3 3 3M10.5 11l1.5-1v4',
  off:'M4 11V9q0-3 3-3h13l-3-3m3 3-3 3m0 9H4l3-3m-3 3 3 3M21 14v7',
  bookmark:'M6 3h12v18l-6-4-6 4Z',
  book:'M12 6q-4-3-10-2v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',
  speed:'M3 18a10 10 0 1 1 18 0M12 14l5-6M4 18h16',
  work:'M3 7h18v13H3zm5 0V4h8v3M3 11q9 4 18 0m-9 2v2',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  moon:'M20.8 14a9 9 0 0 1-10.9-11 9.2 9.2 0 1 0 10.9 11Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  tea:'M3 9h14v4a7 7 0 0 1-7 7 7 7 0 0 1-7-7zm14 1h2a3 3 0 0 1 0 6h-2M6 3v2m5-2v2M3 21h15',
  chat:'M4 4h13v10H8l-4 3zm16 5h1v12l-4-4h-6',
  close:'M5 5l14 14M5 19 19 5',
  edit:'M14 5l4 4m-5-3 4-4 4 4-13 13-5 1 1-5Z',
  tune:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h4m4 0h10M6 4h4v4H6zm8 6h4v4h-4zm-7 6h4v4H7z',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  timer:'M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 9v5l3 2M9 2h6M19 7l2-2',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  external:'M13 4h7v7m0-7L9 15M9 4H4v16h16v-5',
  headphones:'M3 14v-2a9 9 0 0 1 18 0v2M3 14h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z',
  waves:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
  check:'M4 13l5 5L20 6'
};
const svg=key=>'<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
  (icons[key].startsWith('<')?icons[key]:'<path d="'+icons[key]+'"/>')+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=svg(el.dataset.icon));
const safe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const pad=n=>String(n).padStart(2,'0');
function clock(n){n=Math.max(0,Math.round(n));return Math.floor(n/60)+':'+pad(n%60);}
function length(n){
  n=Math.round(n);
  return n<60?n+' 秒':n<3600?Math.floor(n/60)+' 分'+(n%60?' '+n%60+' 秒':''):Math.floor(n/3600)+' 小时 '+Math.floor(n%3600/60)+' 分';
}
let toastTimeout;
function notice(msg){
  clearTimeout(toastTimeout);
  text('toast',msg);$('toast').hidden=false;
  toastTimeout=setTimeout(()=>$('toast').hidden=true,4600);
}
const languages=window.LINGYU_LISTEN.languages;
const {Player,makeQueue,randomSeed,indexCatalog}=window.LingyuPlayer;
const all=indexCatalog(languages);
if(!all.length){text('coverage','暂无可用的课程录音。');return;}
const byCode=Object.fromEntries(languages.map(l=>[l.code,l]));
const types={both:'对话和课文',dialogue:'只听对话',passage:'只听课文'};
const orderNames={sequence:'顺序',mix:'语言轮换',shuffle:'随机'};
const loopNames={all:'列表循环',one:'单段循环',off:'播完停止'};
const unitIds=code=>byCode[code].units.map(u=>u.id);
const defaultUnits=(codes,units)=>Object.fromEntries(codes.filter(c=>byCode[c]).map(c=>[c,units||unitIds(c)]));
const speeds=Array.from($('speed').options,o=>Number(o.value));
const presets=window.LINGYU_PRESETS.map(({codes,units,...p})=>({
  ...p,units:defaultUnits(codes||languages.map(l=>l.code),units),
  sub:p.preset==='around'?languages.length+' 门语言 · 随机':p.sub,loop:'all',seed:randomSeed()
})).filter(p=>Object.keys(p.units).length);
if(languages.length<11)for(const p of presets)if(p.preset!=='around'){
  p.sub=Object.keys(p.units).map(c=>byCode[c].name).join('、')+' · '+types[p.kind];
}
const clone=x=>JSON.parse(JSON.stringify(x));
function valid(c){
  return !!(c&&c.units&&Object.keys(c.units).length&&Object.entries(c.units).every(([k,v])=>byCode[k]&&Array.isArray(v)&&v.length&&v.every(u=>unitIds(k).includes(u)))&&
    Object.hasOwn(types,c.kind)&&Object.hasOwn(orderNames,c.order)&&Object.hasOwn(loopNames,c.loop)&&speeds.includes(c.rate)&&
    (c.timer==='end'||Number.isInteger(c.timer)&&c.timer>=0&&c.timer<=720)&&typeof c.name==='string');
}
const scope='prismind.listen.v1';
let memoryOnly=false;
function get(k,fallback){
  if(!memoryOnly)try{return JSON.parse(localStorage.getItem(scope+'.'+k))??fallback;}catch{}
  return fallback;
}
function put(k,v){
  if(memoryOnly)return;
  try{localStorage.setItem(scope+'.'+k,JSON.stringify(v));}
  catch{memoryOnly=true;showPersistence();notice('本机无法持久保存，列表仅在当前页保留。');}
}
function showPersistence(){
  text('persistence',memoryOnly?'本次会话有效，离开页面后不保留。':'列表与续听位置保存在本机浏览器。');
}
const cached=get('current',{}), prefs=get('prefs',{});
let saved=get('lists',[]);saved=Array.isArray(saved)?saved.filter(valid):[];
let settings, startedTimer=false, lastWrite=0, lastTrack='',lastLine=-1,queueKey='',currentRow;
let showOriginal=prefs.words!==false,showZh=prefs.zh!==false;
const player=new Player($('audio'),update,notice);
function remember(force=true){
  if(!settings||!player.entry)return;
  if(!force&&Date.now()-lastWrite<2500)return;
  lastWrite=Date.now();
  put('current',{config:settings,id:player.ended?player.queue[0].id:player.entry.id,
    line:player.ended?0:player.line,offset:player.ended?0:player.offset});
}
function setPrefs(){
  document.body.classList.toggle('dark',!!prefs.dark);
  $('night').innerHTML=svg(prefs.dark?'sun':'moon');
  $('night').title=prefs.dark?'日间模式':'夜间模式';
  $('night').setAttribute('aria-pressed',!!prefs.dark);
  $('words').hidden=!showOriginal;
  $('lyrics').setAttribute('aria-expanded',showOriginal);
  $('translation').setAttribute('aria-pressed',showZh);
  $('words').classList.toggle('noZh',!showZh);
  text('translation',showZh?'隐藏译文':'显示译文');
  put('prefs',{dark:prefs.dark,words:showOriginal,zh:showZh});
}
$('night').onclick=()=>{prefs.dark=!prefs.dark;setPrefs();};
$('translation').onclick=()=>{showZh=!showZh;setPrefs();};
$('lyrics').onclick=()=>{showOriginal=!showOriginal;setPrefs();follow();};
$('picks').innerHTML=presets.map((p,i)=>`<button data-pick="${i}" class="pick ${p.preset}"><span>${svg(p.icon)}</span><div><strong>${p.name}</strong><small>${p.sub}</small></div></button>`).join('');
$('picks').onclick=e=>{
  const b=e.target.closest('[data-pick]');if(!b)return;
  const p=presets[b.dataset.pick];
  if(settings.preset===p.preset && player.active){notice('正在收听这个套餐。');return;}
  load({...p,seed:randomSeed()},{},true);
};
function markPreset(){
  document.querySelectorAll('.pick').forEach(b=>b.setAttribute('aria-pressed',presets[b.dataset.pick].preset===settings.preset));
  text('collection',settings.name);
}
function load(c,resume={},start=false){
  if(!valid(c))return;
  const q=makeQueue(all,c);if(!q.length)return;
  player.pause();
  settings=clone(c);startedTimer=false;player.loop=c.loop;
  player.rate=c.rate;player.audio.defaultPlaybackRate=c.rate;
  player.deadline=0;player.stopAfter=false;clearTimeout(player.alarm);
  $('filter').value='';lastTrack='';queueKey='';
  markPreset();
  player.setQueue(q,{id:resume.id,line:resume.line,offset:resume.offset,play:start});
  update('state');
  $('picks').querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
}
function changeOrder(order){
  const {id}=player.entry;
  settings.order=order;
  if(order==='shuffle'){settings.seed=randomSeed();settings.first=id;}
  else delete settings.first;
  const q=makeQueue(all,settings);
  player.queue=q;player.index=q.findIndex(t=>t.id===id);
  $('filter').value='';queueKey='';update('queue');
  notice(order==='shuffle'?'从当前段开始随机播放，段内句序不变。':order==='mix'?'按段落在所选语言之间轮换。':'按语言、单元和课号顺序播放。');
}
function showTimer(){
  const v=settings.timer;
  let display=player.deadline?clock(Math.ceil((player.deadline-Date.now())/1000)):v==='end'?'本段播完停':v?v+' 分钟':'定时关闭';
  text('remaining',display);
  $('timer').classList.toggle('on',!!v);
  $('timer').setAttribute('aria-label','定时关闭，'+display);
}
function setTimer(t){
  settings.timer=t;startedTimer=false;
  if(player.active&&t){startedTimer=true;player.setTimer(t);}
  else {clearTimeout(player.alarm);player.deadline=0;player.stopAfter=false;}
  showTimer();remember();
}
function drawQueue(){
  const filter=$('filter').value.trim().toLowerCase();
  const result=player.queue.map((t,i)=>({t,i})).filter(({t})=>
    !filter||[t.language,t.code,t.label,t.unitTitle,t.title,'第'+t.unit+'单元','第'+pad(t.lesson)+'课'].join(' ').toLowerCase().includes(filter));
  $('tracks').innerHTML=result.map(({t,i})=>`<div role="listitem"><button data-ix="${i}" class="track"><span class="rank">${pad(i+1)}</span><span class="wave">${svg('waves')}</span>
    <span class="trackName"><strong>${safe(t.title)}</strong><small>${t.language}　·　第 ${t.unit} 单元　·　${pad(t.lesson)} 课</small></span>
    <span class="kind ${t.kind}">${t.label}</span><time>${clock(t.duration)}</time></button></div>`).join('')||'<p class="empty">列表里没有匹配的段落。试试其他课名，或编辑列表。</p>';
  currentRow=null;focusTrack(!filter);
}
function scrollIn(box,item){
  if(!item||!box.clientHeight)return;
  const pos=item.getBoundingClientRect(),frame=box.getBoundingClientRect();
  if(pos.bottom>frame.bottom+1||pos.top<frame.top-1)box.scrollTop+=pos.top-frame.top-(frame.height-pos.height)/2;
}
function focusTrack(scroll=true){
  currentRow?.removeAttribute('aria-current');
  currentRow=$('tracks').querySelector('[data-ix="'+player.index+'"]');
  currentRow?.setAttribute('aria-current','true');
  if(scroll)scrollIn($('tracks'),currentRow);
  text('counter',(player.index+1)+' / '+player.queue.length+' 段');
}
function follow(){
  $('script').querySelector('[aria-current]')?.removeAttribute('aria-current');
  const b=$('script').querySelector('[data-line="'+player.line+'"]');
  b?.setAttribute('aria-current','true');
  text('sentence',(player.line+1)+' / '+player.entry.lines.length+' 句');
  scrollIn($('script'),b);
}
function drawText(t){
  $('script').innerHTML=t.lines.map((l,i)=>`<button type="button" data-line="${i}"><span>${safe(l.speaker)||pad(i+1)}</span><div><b lang="${t.code}" dir="auto">${safe(l.text)}</b><small>${safe(l.zh)}</small></div></button>`).join('');
}
function showProgress(){
  const sec=player.position,total=player.entry.duration;
  if(document.activeElement!==$('seek')||!$('seek').matches(':active'))$('seek').value=sec;
  $('seek').style.setProperty('--progress',Math.min(100,sec/total*100)+'%');
  text('elapsed',clock(sec));
  $('seek').setAttribute('aria-valuetext',clock(sec)+' / '+clock(total));
}
function update(type){
  const t=player.entry;
  if(!settings||!t)return;
  if(type==='progress'){showProgress();remember(false);return;}
  if(type==='timer'){
    if(startedTimer&&!player.deadline&&!player.stopAfter){startedTimer=false;settings.timer=0;}
    showTimer();remember();return;
  }
  if(player.active && !startedTimer && settings.timer){
    startedTimer=true;player.setTimer(settings.timer);
  }
  if(type==='queue'||lastTrack!==t.id){
    const key=player.queue.length+'-'+settings.order+'-'+settings.seed+'-'+player.queue[0].id;
    if(key!==queueKey){queueKey=key;drawQueue();}
    else focusTrack(!$('filter').value);
    if(lastTrack!==t.id){
      lastTrack=t.id;lastLine=-1;
      text('title',t.title);
      text('details',t.language+'　·　第 '+t.unit+' 单元　·　第 '+pad(t.lesson)+' 课　/　'+t.label);
      text('duration',clock(t.duration));$('seek').max=t.duration;
      document.title=t.title+' · 语林磨耳朵';
      drawText(t);
      if('mediaSession' in navigator && 'MediaMetadata' in window)try{
        navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.language+' · '+t.label,album:'语林 · '+settings.name});
      }catch{}
    }
  }
  if(lastLine!==player.line){lastLine=player.line;follow();}
  const playing=player.active;
  text('status',playing?'正在播放':player.ended?'已听完':player.position>0?'已暂停':'准备播放');
  $('play').innerHTML=svg(playing?'pause':'play');
  $('play').setAttribute('aria-label',playing?'暂停':'播放');
  $('play').title=playing?'暂停':'播放';
  if('mediaSession' in navigator)navigator.mediaSession.playbackState=playing?'playing':'paused';
  for(const [id,v,label] of [['order',settings.order,orderNames[settings.order]],['loop',player.loop,loopNames[player.loop]]]){
    $(id).innerHTML=svg(v)+'<span>'+label+'</span>';
    $(id).setAttribute('aria-label',(id==='order'?'播放顺序':'循环方式')+'，'+label);
  }
  $('speed').selectedIndex=speeds.indexOf(player.rate);
  const sums=player.queue.reduce((n,v)=>n+v.duration,0);
  text('summary',Object.keys(settings.units).length+' 门语言 · '+Object.values(settings.units).reduce((n,v)=>n+v.length,0)+' 个单元 · 一轮约 '+length(sums/player.rate));
  showTimer();showProgress();remember();
}

const modal=$('modal'),panel=$('panel'),fields=$('fields'),actions=$('formActions');
function open(title,body='',foot='',wide=false){
  text('modalTitle',title);fields.innerHTML=body;actions.innerHTML=foot;
  actions.hidden=!foot;modal.classList.toggle('wide',wide);
  panel.onsubmit=e=>e.preventDefault();fields.onclick=null;fields.oninput=null;actions.onclick=null;
  if(!modal.open)modal.showModal();
  fields.scrollTop=0;
}
$('close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal&&e.clientX>=0){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}};
function choices(title,values,selected,apply,hint=''){
  open(title,'<div class="options">'+Object.entries(values).map(([key,name])=>
    `<button type="button" data-value="${key}" aria-pressed="${key===selected}">${name}${key===selected?svg('check'):''}</button>`).join('')+'</div><p class="hint">'+hint+'</p>');
  fields.onclick=e=>{const b=e.target.closest('[data-value]');if(!b)return;modal.close();apply(b.dataset.value);};
}
$('order').onclick=()=>choices('播放顺序',orderNames,settings.order,changeOrder,'顺序播放按语言、单元和课号排列。轮换时每段换一种语言。随机只打乱段落，保留每段的原始句序。再次点随机可重新洗牌。');
$('loop').onclick=()=>choices('循环方式',loopNames,settings.loop,v=>{player.loop=settings.loop=v;update('state');},'单段循环会反复播放当前整段对话或课文。定时关闭优先于循环。');
$('timer').onclick=()=>{
  const opts={0:'不用定时',15:'15 分钟',30:'30 分钟',45:'45 分钟',60:'60 分钟',90:'90 分钟',end:'本段播完停'};
  choices('定时关闭',opts,String(settings.timer),v=>setTimer(v==='end'?v:+v),'开始播放后按实际时间倒计时，暂停期间仍会计时。换列表后使用新列表的定时设置。');
  fields.insertAdjacentHTML('beforeend','<label class="inputLine">自定时长 <input type="number" step="1" min="1" max="720" required id="minutes" placeholder="1–720"> 分钟 <button class="primary">确定</button></label>');
  panel.onsubmit=e=>{e.preventDefault();setTimer(+$('minutes').value);modal.close();};
};
$('speed').onchange=e=>{settings.rate=+e.target.value;player.setRate(settings.rate);};
$('tracks').onclick=e=>{const b=e.target.closest('[data-ix]');if(b)player.jump(+b.dataset.ix,0,0,true);};
$('script').onclick=e=>{const b=e.target.closest('[data-line]');if(b)player.jump(player.index,+b.dataset.line,0,true);};
$('play').onclick=()=>player.active?player.pause():player.play();
$('prev').onclick=()=>player.step(-1);
$('next').onclick=()=>player.step(1);
$('filter').oninput=drawQueue;
$('locate').onclick=()=>{$('filter').value='';drawQueue();};
$('seek').oninput=e=>text('elapsed',clock(+e.target.value));
$('seek').onchange=e=>player.seek(+e.target.value);
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&!modal.open&&!['BUTTON','INPUT','SELECT','A','TEXTAREA'].includes(e.target.tagName)){
    e.preventDefault();$('play').click();
  }
});
function counts(c){
  const q=makeQueue(all,c);
  return q.length+' 段 · 一轮约 '+length(q.reduce((n,t)=>n+t.duration,0)/c.rate);
}
function choiceRow(id,values,selected){
  return '<div class="chips" id="'+id+'">'+Object.entries(values).map(([key,name])=>
    `<button type="button" data-select="${key}" aria-pressed="${selected===key}">${name}</button>`).join('')+'</div>';
}
function create(c,editId=null){
  const draft=clone(c);
  let focus=Object.keys(draft.units)[0];
  const html=`<div class="subhead row"><h3>语言 <small>可多选</small></h3><button type="button" id="allLang">全选语言</button><button type="button" id="clearLang">清空</button></div>
  <div class="chips" id="langs"></div>
  <div class="subhead row"><h3>单元 <small>可为各语言分别选择</small></h3></div>
  <div id="unitBox"></div>
  <div class="two">
    <div><h3>收听内容</h3>${choiceRow('kind',types,draft.kind)}</div>
    <div><h3>播放顺序</h3>${choiceRow('ordering',orderNames,draft.order)}</div>
  </div>
  <div class="extras">
    <label>语速<select id="draftRate">${speeds.map(v=>`<option ${v===draft.rate?'selected':''} value="${v}">${v}×</option>`).join('')}</select></label>
    <label>循环<select id="draftLoop">${Object.entries(loopNames).map(([v,n])=>`<option ${v===draft.loop?'selected':''} value="${v}">${n}</option>`).join('')}</select></label>
    <label>定时<select id="draftTimer">${[...new Set([0,15,30,45,60,90,'end',draft.timer])].map(v=>`<option ${v===draft.timer?'selected':''} value="${v}">${v==='end'?'本段结束':v?v+' 分钟':'关闭'}</option>`).join('')}</select></label>
  </div>
  <label class="nameField">列表名称<input type="text" maxlength="32" id="draftName" autocomplete="off" value="${safe(editId?draft.name:'')}" placeholder="可选，填入名称即可保存到我的列表"></label>`;
  open(editId?'编辑已保存列表':'自定义播放列表',html,`<div id="totals"></div><button type="submit" class="primary" id="apply">应用列表</button>`,true);
  function totals(){
    draft.rate=+$('draftRate').value;draft.loop=$('draftLoop').value;draft.timer=$('draftTimer').value==='end'?'end':+$('draftTimer').value;
    const empty=Object.keys(draft.units).filter(code=>!draft.units[code].length);
    const has=Object.keys(draft.units).length>0&&!empty.length;
    $('apply').disabled=!has;
    text('totals',!has?(empty.length?'请为'+byCode[empty[0]].name+'选择单元':'请先选择语言'):counts(draft));
    text('apply',$('draftName').value.trim()?'保存并应用':'应用列表');
  }
  function unitChoices(){
    const codes=Object.keys(draft.units);
    if(!codes.includes(focus))focus=codes[0];
    const tabs=codes.map(code=>`<button type="button" data-tab="${code}" aria-pressed="${code===focus}">${byCode[code].name} · ${draft.units[code].length}</button>`).join('');
    $('unitBox').innerHTML=!focus?'<p class="empty">选中语言后，在这里选单元。</p>':
      `<div class="tabs">${tabs}</div><div class="unitActions row">
      <button type="button" id="everyUnit">全选单元</button><button type="button" id="noneUnit">清空单元</button>
      ${codes.length>1?'<button type="button" id="sync">同步单元序号到其他语言</button>':''}</div>
      <div class="units">${byCode[focus].units.map(u=>`<button type="button" data-unit="${u.id}" aria-pressed="${draft.units[focus].includes(u.id)}"><b>${pad(u.id)}</b><span>${safe(u.title)}</span></button>`).join('')}</div>`;
    totals();
  }
  function langs(){
    $('langs').innerHTML=languages.map(l=>`<button type="button" data-lang="${l.code}" aria-pressed="${!!draft.units[l.code]}">${l.name}</button>`).join('');
    unitChoices();
  }
  langs();
  fields.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const {lang,tab,unit,select}=b.dataset;
    if(lang){
      if(draft.units[lang]){delete draft.units[lang];}
      else {focus=lang;draft.units[lang]=[1];}
      langs();
    }else if(b.id==='allLang'){draft.units=defaultUnits(languages.map(l=>l.code));langs();}
    else if(b.id==='clearLang'){draft.units={};langs();}
    else if(tab){focus=tab;unitChoices();}
    else if(unit){
      const list=draft.units[focus],n=+unit;
      draft.units[focus]=list.includes(n)?list.filter(v=>v!==n):[...list,n].sort((a,b)=>a-b);
      b.setAttribute('aria-pressed',draft.units[focus].includes(n));
      const label=fields.querySelector('[data-tab="'+focus+'"]');
      label.textContent=byCode[focus].name+' · '+draft.units[focus].length;
      totals();
    }else if(b.id==='everyUnit'){draft.units[focus]=unitIds(focus);unitChoices();}
    else if(b.id==='noneUnit'){draft.units[focus]=[];unitChoices();}
    else if(b.id==='sync'){
      for(const code in draft.units)draft.units[code]=[...draft.units[focus]];
      unitChoices();
    }else if(select){
      draft[b.parentNode.id==='kind'?'kind':'order']=select;
      Array.from(b.parentNode.children).forEach(el=>el.setAttribute('aria-pressed',el===b));totals();
    }
  };
  fields.oninput=totals;
  panel.onsubmit=e=>{
    e.preventDefault();totals();if($('apply').disabled)return;
    const name=$('draftName').value.trim();
    const selected={name:name||'自定义列表',units:draft.units,kind:draft.kind,order:draft.order,loop:draft.loop,rate:draft.rate,timer:draft.timer,seed:randomSeed()};
    if(name)saveList(selected,editId);
    modal.close();load(selected);
    notice(name?(memoryOnly?'已应用，列表仅在本次会话中保存。':'已保存并应用，点播放开始收听。'):'已应用列表，点播放开始收听。');
  };
}
$('custom').onclick=()=>create({...settings,units:{[player.entry.code]:[player.entry.unit]},kind:'both',order:'sequence',timer:0,loop:'all',rate:1});
$('edit').onclick=()=>create(settings);
function saveList(c,id){
  const item={...clone(c),savedId:id||Date.now().toString(36)};
  delete item.preset;
  saved=saved.filter(s=>s.savedId!==item.savedId);
  saved.unshift(item);
  put('lists',saved);return item;
}
$('save').onclick=()=>{
  open('保存到我的列表','<label class="nameField">列表名称<input id="newName" required maxlength="32" autocomplete="off" value="'+safe(settings.name)+'"></label><p class="hint">'+counts(settings)+'。保存所选单元、内容、播放顺序、语速、定时与循环设置。</p>',
    '<button type="submit" class="primary">另存为新列表</button>');
  $('newName').select();
  panel.onsubmit=e=>{
    e.preventDefault();const name=$('newName').value.trim();if(!name)return;
    settings=saveList({...settings,name});markPreset();remember();
    modal.close();notice(memoryOnly?'已在本次会话中保存。':'已保存到我的列表。');
  };
};
function library(){
  open('我的列表',saved.length?saved.map((s,i)=>`<div class="savedItem">
    <button type="button" data-open="${i}"><strong>${safe(s.name)}</strong><small>${Object.keys(s.units).map(code=>byCode[code].name).join('、')} · ${types[s.kind]} · ${orderNames[s.order]}</small><small>${counts(s)}</small></button>
    <div class="row"><button type="button" data-change="${i}">编辑</button><button type="button" data-remove="${i}">删除</button></div></div>`).join(''):'<p class="empty">还没有保存的列表。选好套餐后可直接保存，也可以自选语言和单元。</p>',
    '<button type="button" id="newList" class="primary">新建列表</button>');
  $('newList').onclick=()=>$('custom').click();
  fields.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if('open' in d){modal.close();load(saved[d.open],{},true);}
    else if('change' in d){const s=saved[d.change];create(s,s.savedId);}
    else if('remove' in d){
      if(!b.hasAttribute('data-sure')){b.setAttribute('data-sure','');b.textContent='确认删除';return;}
      saved.splice(+d.remove,1);put('lists',saved);library();
    }
  };
}
$('library').onclick=library;
$('about').onclick=()=>open('播放与后台收听说明',`<p>点击套餐会直接播放。自定义时先选语言，再点语言标签分别选单元。可以在编辑列表中改变选择。语音取自语林各课的合成录音，中文译文只显示在原文面板。</p>
  <p>点列表切换整段，点原文从该句重听。按空格可以暂停或继续。点击顺序或循环按钮切换模式。</p>
  <p>定时从开始播放时算起，暂停时照常倒计时。切换套餐会按新设置重新计时。关闭页面即停止播放，续听时会按保存的定时长度重新开始。</p>
  <p>支持的设备可用耳机或系统媒体控件。部分手机锁屏后会限制浏览器自动切换音频，长时间收听时请先测试锁屏效果。在线播放需要网络连接。</p><p>${safe($('persistence').textContent)} 磨耳朵不改变各语言的课程完成度。</p>`);
setInterval(()=>{if(player.deadline){player.expired();showTimer();}},1000);
window.addEventListener('pagehide',()=>{remember();player.pause();});
document.addEventListener('visibilitychange',()=>{player.expired();remember();});
text('coverage',languages.length+' 门语言　·　'+all.length+' 段对话与课文');
showPersistence();setPrefs();
const params=new URLSearchParams(location.search),lang=params.get('lang'),unit=+params.get('unit');

if(languages.some(l=>l.code===lang)){
  const n=+params.get('lesson');
  const row=all.find(x=>x.code===lang&&x.lesson===n);
  const ids=unitIds(lang);
  if(row){
    load({name:byCode[lang].name+' 第 '+n+' 课',units:{[lang]:[row.unit]},lesson:n,kind:'both',order:'sequence',loop:'off',rate:1,timer:0,seed:randomSeed()});
  }else
  load({name:byCode[lang].name+'随听',units:{[lang]:ids.includes(unit)?[unit]:ids},kind:'both',order:'sequence',loop:'all',rate:1,timer:0,seed:randomSeed()});
}else if(valid(cached.config)){
  load(cached.config,cached);
}else load(presets[0]);
})();
