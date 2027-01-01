// Choice records live beside the original notes, text drafts and lab runs.
// Reading, changing a preset and retaining a run never submit an answer.
const parts={model:'模型',steps:'推导',lab:'实验',practice:'练习',refs:'关联',journal:'笔记',research:'研究延伸',free:'自由实验',observation:'观察',q0:'预测',q1:'练习一',q2:'练习二',q3:'课间对照'};
const itemTypes=['预测','练习一','练习二','课间对照'];
const itemsFor=id=>Course.choices[id].items;
const readPart=id=>Object.hasOwn(parts,state.lastPart[id])?state.lastPart[id]:'';
const continueTo=id=>'#'+id+(readPart(id)?'/'+readPart(id):'');
const byId=id=>document.getElementById(id);
function moduleCard(group,k,t,d,i){
  const theme=['经典运动','变分原理','场与介质','时空测量','引力几何','波与测量','量子模型','逆问题'][i];
  return `<details class="module c${i}" ${state.last?.[0]===k?'open':''}>
    <summary class="module-top"><div><span class="cap">${k}</span><span class="subject">${theme}</span><i aria-hidden="true"></i></div>
    <h3>${t}</h3><p>${d}</p><span class="module-label"><b>查看六课标题</b><b>收起六课标题</b><span>${done(group)} / 6 已学</span></span></summary>
    <div class="course-list">${group.map(l=>`<a href="${continueTo(l.id)}">${tag(l.id)}<span>${l.title}${readPart(l.id)?`<small>${l.id===state.last?'刚才':'上次'}读到${parts[readPart(l.id)]}</small>`:''}</span></a>`).join('')}
    <a class="text-link" href="#${k}">查看本章问题与先修 →</a></div></details>`;
}
const resultOf=(id,i)=>state.quiz[id+'/'+i];
const scored=(id,i)=>{
  const record=resultOf(id,i);
  const last=record?.sent?record.picks:record?.last;
  if(!last?.length)return null;
  return itemsFor(id)[i].options.every(([,key],j)=>key===last.includes(j));
};
function scoreLine(id){
  const marks=itemsFor(id).map((_,i)=>scored(id,i));
  const count=marks.filter(v=>v!==null).length;
  return '已提交 '+count+' / '+marks.length+(count?' 题 · 答对 '+marks.filter(Boolean).length+' 题':' 题');
}
function reviewLinks(){
  const links=[];
  for(const l of lessons)itemsFor(l.id).forEach((q,i)=>{
    if(scored(l.id,i)===false)links.push(item(l,itemTypes[i]+' · '+q.q,'/q'+i));
  });
  return `<section class="box"><h2>回看错因 <small>${links.length} 题</small></h2>
    ${links.join('')||'<p class="muted">提交后有误选或漏选的题会列在这里，订正后移出。</p>'}</section>`;
}
const choiceLetters=xs=>xs.map(j=>'ABCD'[j]).join('、');
function choiceBody(l,i){
  const q=itemsFor(l.id)[i],key=l.id+'/'+i;
  const {picks=[],sent=false,first=[],open=false}=resultOf(l.id,i)||{};
  const multi=q.options.filter(o=>o[1]).length>1;
  const missed=[],wrong=[];
  const labels=q.options.map(([text,right,why],j)=>{
    const picked=picks.includes(j);
    const mark=!sent?'':right?(picked?'right':'missed'):picked?'wrong':'';
    const flag={right:'选对',missed:multi?'漏选':'正确答案',wrong:'误选'}[mark];
    if(mark==='wrong')wrong.push(j);
    if(mark==='missed')missed.push(j);
    return `<label class="option ${mark}"><input type="${multi?'checkbox':'radio'}" name="choice-${key}" value="${j}" ${picked?'checked':''} ${sent?'disabled':''}><span>
       <b>${'ABCD'[j]}.</b> ${flag?'<strong>'+flag+'</strong> ':''}${math(text)}
       ${sent?'<small>'+math(why)+'</small>':''}</span></label>`;
  }).join('');
  const outcome=[wrong.length?'误选 '+choiceLetters(wrong):'',missed.length?(multi?'漏选 ':'正确项 ')+choiceLetters(missed):''].filter(Boolean).join('，')||'全部选对';
  const links=q.links?'<div class="cross">'+[l.id,...q.links].map(k=>`<a href="#${k}/model">${k}　${lesson(k).title} ↗</a>`).join('')+'</div>':'';
  const derivation=sent&&(i===1||i===2)?`<details class="solution" ${open?'open':''}><summary>查看解答与步骤</summary><div>${math(l.exercises[i-1][1])}</div></details>`:'';
  const demo=l.id==='A02'&&i===1&&sent?rangeEvidence(picks[0]):'';
  const prior=first.length&&(!sent||choiceLetters(first)!==choiceLetters(picks))?'初选 '+choiceLetters(first):'';
  return `<div class="prompt-tag">${itemTypes[i]} · ${multi?'多选':'单选'}${prior?'　'+prior:''}</div>
   <fieldset><legend>${math(q.q)}</legend>
   <div class="verdict ${sent&&!wrong.length&&!missed.length?'good':''}" aria-live="polite">${sent?outcome:''}</div>${labels}</fieldset>
   ${demo}${derivation}
   <div class="actions check-actions">
   ${sent?'<button data-retry>重新选择</button>':'<button class="primary" data-grade>提交'+(i?'判断':'预测')+'</button>'}
   ${i===0?'<button data-observe>'+(state.views[l.id]?.seen?'回看观察':'直接观察')+'</button>':i===1?`<a href="#${l.id}/q2">${sent&&l.id==='A02'?'看落点降低的变式':'下一题'} ↓</a>`:''}
   </div>${links}`;
}
function questionCard(l,i){
  return `<section class="exercise" id="q${i}" tabindex="-1" data-index="${i}">${choiceBody(l,i)}</section>`;
}
function wireChoices(l){
  const host=$('article');
  function change(e){
    const input=e.target;if(!input.matches('.option input'))return;
    const node=input.closest('.exercise'),i=+node.dataset.index;
    const picks=[...node.querySelectorAll('input:checked')].map(x=>+x.value);
    state.quiz[l.id+'/'+i]={...resultOf(l.id,i),picks,sent:false};
    node.querySelector('.verdict').textContent='';remember(l.id,'q'+i);save();
  }
  function grade(node,retry){
    const i=+node.dataset.index,record=resultOf(l.id,i);
    if(!retry&&!record?.picks?.length){
      node.querySelector('.verdict').textContent='请先点选答案。';
      node.querySelector('input').focus();return
    }
    state.quiz[l.id+'/'+i]={picks:retry?[]:record.picks,sent:!retry,last:record.picks,
      first:record.first?.length?record.first:record.picks,open:!retry&&(i===1||i===2)};
    if(i===0&&!retry)observe(l);
    node.innerHTML=choiceBody(l,i);
    byId('score').textContent=scoreLine(l.id);
    remember(l.id,'q'+i);save();seek(node);
  }
  host.addEventListener('change',change);
  host.addEventListener('toggle',e=>{
    if(!e.target.isConnected||!e.target.matches('.solution'))return;
    const record=resultOf(l.id,+e.target.closest('.exercise').dataset.index);
    if(record?.sent){record.open=e.target.open;save()}
  },true);
  host.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    if(button.matches('[data-grade],[data-retry]'))grade(button.closest('.exercise'),button.hasAttribute('data-retry'));
    if(button.hasAttribute('data-observe')){
      observe(l,button.dataset.observe||undefined);
      remember(l.id,'observation');save();seek(byId('observation'));
    }
  });
}

// Format only the displayed cells. Calculation, full data and CSV use the
// kernel's unrounded numbers. Keep differences visible when rounding ties.
function compactNumber(x){
  if(x===0)return '0';
  if(Math.abs(x)<.001||Math.abs(x)>=1000){
    const [mantissa,power]=x.toExponential(2).split('e');
    return mantissa+'×10<sup>'+Number(power)+'</sup>';
  }
  return x.toPrecision(3)
}
function resultTables(headers,sets){
  const keys=[...new Set(sets.flatMap(s=>Object.keys(s)))];
  const tied=sets.length===2&&keys.some(k=>sets.every(s=>k in s)&&sets[0][k]!==sets[1][k]&&compactNumber(sets[0][k])===compactNumber(sets[1][k]));
  const note=headers[0]==='30°'?'互余角同高抛射的射程相等。未舍入读数的末位差异来自浮点计算。':'三位有效数字下有读数相同，可展开核对末位差异与浮点舍入。';
  const cell=(s,k,full)=>k in s?(full?String(s[k]):compactNumber(s[k])):'—';
  function table(full){
    return `<div class="numbers"><table><thead><tr><th scope="col">观测量</th>${headers.map(t=>'<th scope="col">'+esc(t)+'</th>').join('')}</tr></thead>
     <tbody>${keys.map(k=>`<tr><th scope="row">${esc(k)}</th>${sets.map(s=>'<td>'+cell(s,k,full)+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  return table(false)+`<details class="raw"><summary>展开数据 · 未舍入读数</summary>${table(true)}</details>
    ${tied?'<p class="muted">'+note+'</p>':''}`;
}
function parameterNumber(x){
  return new Map([[Math.PI/4,'π/4'],[Math.PI/2,'π/2'],[Math.PI,'π'],[2*Math.PI,'2π']]).get(x)??String(x)
}
function settings(l,short=false){
  const d=Physics.defs[l.id],alt=Course.choices[l.id].alt;
  const changed=[],fixed=[];
  d.params.forEach(([name,v],i)=>{
    if(alt[i]===v)fixed.push(esc(name)+' = '+parameterNumber(v));
    else changed.push(`<div><span>${esc(name)}</span><b>${parameterNumber(v)} → ${parameterNumber(alt[i])}</b></div>`);
  });
  return `<div class="params">${changed.join('')}${fixed.length&&!short?'<small>保持不变　'+fixed.join('　')+'</small>':''}</div>`;
}
function bench(l){
  const launch=l.id==='A02',view=state.views[l.id];
  return `<h2>计算实验 <small>${esc(Physics.defs[l.id].title)}</small></h2>
   <div class="cross quick" ${view?.seen?'':'hidden'}><a href="#${l.id}/observation">回看对照 ↓</a><a href="#${l.id}/free">自由实验 ↓</a></div>
   ${launch?'':settings(l)}
   <div id="preview" ${view?.seen?'hidden':''}>${launch?previewPlot():''}</div>
   ${questionCard(l,0)}
   <section id="observation" tabindex="-1" data-place hidden></section>
   <div class="lab-next"><a href="#${l.id}/practice">练习与解答 ↓</a><a href="#${l.id}/research">研究延伸 ↓</a></div>`;
}
function observe(l,mode){
  const box=byId('observation'),view=state.views[l.id]||={};
  view.seen=true;byId('preview').hidden=true;box.hidden=false;
  $('#lab .quick').hidden=false;
  byId('q0').querySelector('[data-observe]').textContent='回看观察';
  const bank=Course.choices[l.id],flight=l.id==='A02';
  if(flight){
    view.mode=mode||view.mode||'both';
    if(!box.querySelector('.flight-stage')){
      box.innerHTML=`<h3>同一时钟下的两次发射</h3>${flightTools()}<div class="tip"><b>观察要点</b><p>${math(bank.watch)}</p></div>`;
      wireFlight(view);
    }
    drawFlight(view);
  }else if(!box.childElementCount){
    const base=Physics.solve(l.id),alt=Physics.solve(l.id,bank.alt);
    box.innerHTML=`<h3>两组读数</h3>${settings(l,true)}${resultTables(['默认','改变后'],[base,alt])}
      <div class="tip"><b>观察要点</b><p>${math(bank.watch)}</p></div>`;
  }
}

// The curve and moving markers use one physical clock and equal x/y scales.
// Clamping each flight separately keeps the first ball on its landing mark.
function trajectory(angle){
  const result=Physics.solve('A02',[20,angle,9.81]);
  const [duration,range,peak]=Object.values(result);
  return {angle,duration,range,peak,result};
}
const throws=[30,60].map(trajectory);
const finishTime=throws[1].duration;
function positionAt(f,time){
  const t=Math.max(0,Math.min(f.duration,time)),u=t/f.duration;
  const x=f.range*u,y=4*f.peak*u*(1-u);
  return {x,y,cx:24+x*8.6,cy:165-y*8.6,landed:u>=1};
}
function curve(f,end=1){
  const {cx,cy}=positionAt(f,f.duration*end);
  // First derivative at the origin fixes the quadratic Bezier control point.
  return `M24 165 Q${(cx+24)/2} ${165-2*f.peak*8.6*end} ${cx} ${cy}`;
}
function plot(active,preview=false){
  const all=active.length===2;
  return `<svg class="flight-stage" viewBox="0 0 360 205" role="img" aria-label="${preview?'同高抛射的两段起始轨迹':active.map(f=>f.angle+' 度，峰高 '+f.peak.toFixed(2)+' 米').join('；')+'。落点距起点约 35.31 米。'}">
    <g class="ruling">${[5,10,15].map(y=>`<path d="M24 ${165-8.6*y}H342"/>`).join('')}</g>
    <path class="axes" d="M24 17V165H346M20 22l4 -6 4 6M340 161l6 4 -6 4"/>
    <text x="6" y="188">0</text><text x="34" y="23">高 / m</text>
    ${active.map(f=>{
      const p=positionAt(f,f.duration/2),low=f.angle===30;
      const tx=preview?160:p.cx;
      return `<g class="flight-${f.angle}"><path class="orbit ${preview?'ghost':''}" d="${curve(f,preview ? 0.5 : 1)}"/>
       <text x="${tx}" y="${p.cy-12}" text-anchor="middle">${f.angle}°${preview?'':' · '+f.peak.toPrecision(3)+' m'}</text>
       ${preview?'':`<circle cx="${p.cx}" cy="${p.cy}" r="3.4"/>
       <g data-ball="${f.angle}">${low?'<circle r="5.5"/>':'<path d="M0 -7L7 0 0 7 -7 0Z"/>'}</g>`}</g>`;
    }).join('')}
    ${preview?'':`<path class="axes" d="M328.0 160v10"/><text x="329" y="190" text-anchor="end">${all?'共同落点':'落点'} 35.3 m</text>`}
    ${preview?'<text x="344" y="190" text-anchor="end">水平距离 / m</text>':''}
  </svg>`;
}
const flightModes=[['30','30°'],['60','60°'],['both','叠加']];
const presetBar=early=>`<div class="presets" aria-label="仰角预设">${flightModes.map(([key,name])=>`<button data-${early?'observe':'mode'}="${key}">${name}</button>`).join('')}</div>`;
function previewPlot(){
  return `<div class="plot-wrap">${plot(throws,true)}</div><p class="caption">虚线只画到各自的最高点。两球初速均为 20 m/s，忽略空气阻力，起落等高。</p>
  <div class="skip-forecast"><span>也可直接看</span>${presetBar(true)}</div>`;
}
function flightTools(){
  return `<p class="caption">初速 20 m/s　·　重力加速度 9.81 m/s²　·　同高起落</p>
  ${presetBar(false)}<div class="plot-wrap" id="flight"></div>
  <div class="time-line"><output id="elapsed"></output><input aria-label="飞行时刻（秒）" type="range" id="clock" min="0" max="${finishTime}" step="any"></div>
  <div class="actions player"><button id="play" class="primary">同时发射</button><button id="moment">停在 2.50 s</button><button id="rewind">回起点</button></div>
  <div id="where"></div><div id="readings"></div>`;
}
let animation=0;
function stopFlight(){
  cancelAnimationFrame(animation);animation=0;
}
function visibleThrows(mode){
  return mode==='30'?[throws[0]]:mode==='60'?[throws[1]]:throws;
}
function tickFlight(view){
  const active=visibleThrows(view.mode);
  const t=view.time;
  byId('elapsed').textContent=t.toFixed(2)+' s';
  byId('clock').value=t;
  for(const f of active){
    const p=positionAt(f,t);
    $('#flight [data-ball="'+f.angle+'"]').setAttribute('transform',`translate(${p.cx} ${p.cy})`);
    byId('at'+f.angle).textContent=p.landed?'已落地':'高 '+p.y.toFixed(2)+' m';
  }
  byId('play').textContent=animation?'暂停':t>=finishTime?'重播':t?'继续':active.length===2?'同时发射':'发射';
}
function drawFlight(view){
  stopFlight();
  const active=visibleThrows(view.mode);
  view.time=Number.isFinite(view.time)?Math.max(0,Math.min(view.time,finishTime)):0;
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===view.mode));
  byId('flight').innerHTML=plot(active);
  byId('where').innerHTML=active.map(f=>`<span class="flight-${f.angle}"><i></i>${f.angle}° <b id="at${f.angle}"></b></span>`).join('');
  byId('readings').innerHTML=resultTables(active.map(f=>f.angle+'°'),active.map(f=>f.result));
  tickFlight(view);
}
function wireFlight(view){
  function pauseAt(t){
    stopFlight();view.time=Math.max(0,Math.min(t,finishTime));tickFlight(view);save();
  }
  byId('clock').oninput=e=>pauseAt(e.target.valueAsNumber);
  byId('moment').onclick=()=>pauseAt(2.5);
  byId('rewind').onclick=()=>pauseAt(0);
  byId('play').onclick=()=>{
    if(animation)return pauseAt(view.time);
    if(view.time>=finishTime)view.time=0;
    const start=performance.now()-view.time*1000;
    function frame(now){
      const t=Math.max(0,(now-start)/1000);
      if(t>=finishTime)return pauseAt(finishTime);
      view.time=t;tickFlight(view);
      animation=requestAnimationFrame(frame)
    }
    animation=requestAnimationFrame(frame);tickFlight(view)
  };
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
    view.mode=b.dataset.mode;drawFlight(view);save()
  };
}
function rangeEvidence(choice){
  const far=trajectory(45).range,short=throws[0].range;
  const path=(angle,range)=>`<path class="range-${angle}" d="M16 114 Q${16+range*3.8} ${114-2*trajectory(angle).peak*7.6} ${16+range*7.6} 114"/>`;
  const graph=choice===3?`<svg viewBox="0 0 360 148" role="img" aria-label="30 度落在 35.31 米，45 度落在 40.77 米，仍未到 42 米。">
   <path class="axes" d="M16 114H345M335.2 104v20"/>${path(30,short)}${path(45,far)}
   <text x="173" y="24" text-anchor="middle">45° · 最远</text><text x="129" y="65">30°</text>
   <text x="282" y="137" text-anchor="end">35.31</text><text x="342" y="137" text-anchor="end">42 m</text>
   </svg>`:'';
  return `<div class="reach">${graph}<div><span>45° 最远 <b>${far.toFixed(2)} m</b></span><span>目标 <b>42 m</b></span></div>
    <p>同一初速下还差 ${(42-far).toFixed(2)} m。${choice===0?'从 30° 到 60°，水平速度从约 17.32 m/s 降到 10 m/s。':''}</p></div>`;
}

// Keep the original hash routes, including /steps and /refs.
function remember(id,part){
  if(!Object.hasOwn(parts,part))return;
  if(state.lastPart[id]!==part){state.lastPart[id]=part;save()}
  const nav=['q1','q2','q3','practice'].includes(part)?'practice':['model','steps'].includes(part)?'model':'lab';
  for(const a of document.querySelectorAll('.anchors a')){
    if(a.hash.endsWith('/'+nav)&&!['journal','refs'].includes(part))a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current')
  }
}
function seek(node){
  if(!node)return;
  for(let a=node;a;a=a.parentElement)if(a.tagName==='DETAILS')a.open=true;
  node.tabIndex=-1;node.focus({preventScroll:true});
  node.scrollIntoView({block:'start'});
}
function measureBars(){
  const head=$('header').offsetHeight,anchors=$('.anchors')?.offsetHeight||0;
  const root=document.documentElement.style;
  root.setProperty('--head',head+'px');root.setProperty('--pad',(head+anchors+12)+'px');
}
function navigation(inLesson){
  document.body.classList.toggle('inLesson',inLesson);
  const folded=inLesson&&!state.expandNav;
  document.body.classList.toggle('compact-nav',folded);
  byId('fold-nav').textContent=folded?'导航':'收起';
  byId('fold-nav').setAttribute('aria-expanded',String(!folded));
  measureBars();
}
function setupNavigation(){
  document.addEventListener('click',e=>{
    const summary=e.target.closest('.module-top');
    if(summary&&innerWidth<=840)requestAnimationFrame(()=>{
      if(summary.parentElement?.open)summary.scrollIntoView({block:'start'})
    });
  });
  byId('fold-nav').onclick=()=>{
    state.expandNav=!state.expandNav;navigation(true);save();
  };
  new ResizeObserver(measureBars).observe($('header'));
  window.addEventListener('resize',measureBars);
  let settle;
  window.addEventListener('scroll',()=>{
    clearTimeout(settle);
    if(!onLesson)return;
    const id=onLesson;
    // Ignore momentary crossings during navigation. Direct jumps save at once.
    settle=setTimeout(()=>{
      if(onLesson!==id)return;
      const top=$('header').offsetHeight+$('.anchors').offsetHeight+40;
      let focus='';
      for(const node of document.querySelectorAll('article [data-place],article .exercise')){
        const rect=node.getBoundingClientRect();
        if(!rect.height||rect.top>top)continue;
        if(rect.bottom>=top-12)focus=node.id;
      }
      if(focus)remember(id,focus);
    },180)
  },{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&onLesson==='A02'&&animation){
      stopFlight();tickFlight(state.views.A02);save()
    }
  });
  window.addEventListener('pagehide',()=>{if(onLesson)save()});
}
function goPart(l,part){
  if(!Object.hasOwn(parts,part)||!byId(part))return false;
  if(part==='observation'&&byId(part).hidden)observe(l);
  const node=byId(part);
  remember(l.id,part);seek(node);
  const y=scrollY,hash=location.hash;
  document.fonts.ready.then(()=>{
    if(node.isConnected&&hash===location.hash&&Math.abs(y-scrollY)<3)node.scrollIntoView({block:'start'})
  });
  return true
}
function journal(l){
  return `<details class="box fold" id="journal" data-place><summary>个人笔记与旧草稿 <small>可选 · 不计分</small></summary>
    ${l.exercises.map(([q],i)=>{
      const old=state.answers[l.id+i];
      return old?`<h3>旧练习 ${i+1} · 只读</h3><p>${math(q)}</p><pre class="draft">${esc(old)}</pre>`:''
    }).join('')}
    <label for="note">本课笔记</label><textarea rows="3" id="note" placeholder="仅保存在当前浏览器，可留空">${esc(state.notes[l.id]||'')}</textarea></details>`;
}
function bridgeRows(l){
  return Course.bridges.filter(([a,b])=>a===l.id||b===l.id).map(([a,b,q])=>{
    const other=lesson(a===l.id?b:a);
    return `<div class="bridge">${item(other,q)}
    <details class="fold"><summary>对读 ${a} 和 ${b} 的模型</summary>
      <div class="two-models">${[a,b].map(k=>{
        const y=lesson(k);
        return `<section><h3>${k}　${y.title}</h3><p>${math(y.model)}</p><b>容易混淆</b><p>${math(y.pitfall)}</p>
          <a class="text-link" href="#${k}/lab">看 ${k} 实验 →</a></section>`
      }).join('')}</div>
    </details></div>`
  }).join('')
}
