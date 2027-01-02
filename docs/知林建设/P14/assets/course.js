(() => {
"use strict";
// 课内判断、读图和章末题使用不同的键。看图、记笔记和已学标记不提交答案。
function circuitStudy({C,main,state,save,esc,figures}) {
  const bank = new Map();
  const letters = ids => ids.map(i => 'ABCDEF'[i]).join('、');
  const label = id => id.startsWith('end') ? '章末' : id.startsWith('plot') ? '读图' : '随课';
  for(const l of C.lessons){
    if(l.code==='E05' && C.sample) bank.set('plot-E05',C.sample);
    bank.set('read-'+l.code,C.checks[l.code]);
  }
  for(const [code,q] of Object.entries(C.exercises))bank.set('end-'+code,q);

  const solution = q => q.options.flatMap((o,i)=>o[1]?[i]:[]);
  const matches = (q,ids) => q.options.every((o,i)=>ids.includes(i)===o[1]);
  function record(id) {
    const raw=state.picks[id]||{}, q=bank.get(id);
    const valid=xs=>Array.isArray(xs)&&xs.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length)&&
        (solution(q).length>1||xs.length<=1) ? [...new Set(xs)].sort((a,b)=>a-b) : [];
    const first=valid(raw.first), last=valid(raw.last), draft=valid(raw.draft);
    return {first,last,draft,locked:!!(last.length&&raw.locked)};
  }
  function status(id){
    const r=record(id);
    return !r.locked ? (r.last.length?'重选中':'未答') : matches(bank.get(id),r.last)?'正确':'待订正';
  }
  const route = id => {
    const code=id.slice(-3);
    return id.startsWith('end')?'#chapter/'+code[0]+'/exercises/'+code.slice(1):
        '#lesson/'+code+(id.startsWith('plot')?'/plot':'/check');
  };
  function progress(){
    const all=[...bank.keys()], pending=all.filter(id=>status(id)!=='正确');
    const review=pending.filter(id=>record(id).last.length);
    const next=pending.find(id=>!review.includes(id));
    const text=id=>label(id)+' '+id.slice(-3)+(id.startsWith('end')?' · '+C.chapters.find(c=>c.code===id[4]).exercises.items.find(i=>i.no===id.slice(-2)).title:' · '+C.lessons.find(l=>l.code===id.slice(-3)).title);
    return `<details class="checkProgress"><summary>已答 ${all.filter(id=>record(id).last.length).length} / ${all.length}　待订正 ${review.length}</summary>
      <p>随课 ${C.lessons.length} 题 · 章末 ${Object.keys(C.exercises).length} 题${C.sample?' · 读图 1 题':''}。只需选择，进度与已学标记分开记录。</p>
      ${review.map(id=>`<a href="${route(id)}">订正　${text(id)}</a>`).join('')}
      ${next?`<a href="${route(next)}">下一题　${text(next)}</a>`:review.length?'':'<p>全部答对。回到各课或章末可重选。</p>'}</details>`;
  }
  function buttons(chapter) {
    return `<div class="questionList" aria-label="按题号跳转">${chapter.exercises.items.map(q=>{
      const id='end-'+chapter.code+q.no;
      return `<a data-index="${id}" href="${route(id)}">${q.no}　${status(id)}</a>`;
    }).join('')}</div>`;
  }
  function answers(id) {
    const q=bank.get(id), r=record(id), marked=r.locked, selected=marked?r.last:r.draft;
    const multi=solution(q).length>1, correct=matches(q,selected);
    const options=q.options.map(([title,yes,why],i)=>{
      const checked=selected.includes(i);
      const tag=checked?(yes?'选对':'误选'):(yes?(multi?'漏选':'正解'):'已排除');
      const explain=marked&&(yes||checked||correct);
      return `<div class="alternative"${explain?` data-result="${yes?'yes':'no'}"`:''}>
        <label><input type="${multi?'checkbox':'radio'}" name="answer-${id}" value="${i}"${checked?' checked':''}${marked?' disabled':''}>
        <span><b>${letters([i])}.</b> ${esc(title)}</span></label>
        ${explain?`<p class="why"><strong>${tag}</strong>　${esc(why)}</p>`:''}</div>`;
    }).join('');
    const verdict=marked?(correct?'选择正确':'再看一次　正确选项 '+letters(solution(q))):'请选择'+(multi?'所有成立项':'一项');
    const review=marked?(correct?'已答对':[
      ['误选',selected.filter(i=>!q.options[i][1])],['漏选',multi?solution(q).filter(i=>!selected.includes(i)):[]]
    ].filter(([,xs])=>xs.length).map(([name,xs])=>name+' '+letters(xs)).join('　')):'';
    return `<div class="qMeta"><span>${label(id)} · ${multi?'多选':'单选'}</span>${review?`<strong>${review}</strong>`:''}<span>${r.first.length?'初选 '+letters(r.first):''}</span></div>
      <fieldset><legend>${esc(q.prompt)}</legend>${options}</fieldset>
      <div class="submitRow"><span role="status" tabindex="-1">${verdict}</span>
      ${marked?'<button type="button" data-again>重新选择</button>':`<button type="button" data-grade ${selected.length?'':'disabled'}>提交选择</button>`}</div>`;
  }
  function box(id,source=''){
    const q=bank.get(id), r=record(id);
    return `<section class="judgment" data-id="${id}" aria-label="${label(id)}选择题">
      <div class="picks">${answers(id)}</div>
      <div class="extraFeedback">${r.locked?figures.after(id,r.last):''}</div>
      ${source?`<div class="solution"${r.locked?'':' hidden'}>
        ${q.erratum?`<p class="erratum"><b>核对说明</b>　${esc(q.erratum)}</p>`:''}
        <details><summary>${id.startsWith('end')?'看答案 · 讲义原题与详解':'回看讲义 · 原文与解读'}</summary><div>${source}</div></details></div>`:''}
    </section>`;
  }
  function chapter(c){
    const e=c.exercises;
    return buttons(c)+`<ol class="qs">${e.items.map(q=>{
      const id='end-'+c.code+q.no;
      return `<li data-no="${q.no}"><h3><b>${q.no}</b>${q.title}</h3>
        ${box(id,q.html+'<h4>讲义解答</h4>'+q.answer)}</li>`;
    }).join('')}</ol>
    <details class="extraReading"><summary>讲义原章说明与自查 · 选读</summary><div>${e.deck}${e.html}</div></details>`;
  }
  function body(l){
    let html=l.html;
    // 部分讲义用末尾的旁注代替“试一试”。原文一并收进提交后的解读。
    const inText=C.id==='P13'&&['A05','D06','E03'].includes(l.code);
    const aside=inText?'':html.match(/<aside class="twin">[\s\S]+?<\/aside>\s*$/)?.[0]||'';
    if(aside)html=html.slice(0,html.length-aside.length);
    if(C.id==='P13'&&l.code==='A04')html=figures.rc(html);
    if(C.id==='P14'&&l.code==='E05')html=figures.sampling(html,box('plot-E05'),record('plot-E05'));
    return html+box('read-'+l.code,aside+(l.question||'')+(l.hint||''));
  }
  function change(e) {
    const node=e.target.closest('.judgment');
    if(!node || !e.target.matches('.alternative input'))return;
    const id=node.dataset.id, r=record(id);
    if(r.locked)return;
    r.draft=Array.from(node.querySelectorAll('input:checked'),input=>Number(input.value));
    node.querySelector('[data-grade]').disabled=!r.draft.length;
    state.picks[id]=r; save();
  }
  function click(e){
    const trigger=e.target.closest('[data-grade],[data-again]');
    if(!trigger)return;
    const node=trigger.closest('.judgment'),id=node.dataset.id, r=record(id);
    if(trigger.hasAttribute('data-again')){
      r.locked=false; r.draft=[];
    } else {
      if(!r.draft.length||r.locked)return;
      r.last=r.draft.slice();
      if(!r.first.length)r.first=r.last.slice();
      r.locked=true;
    }
    state.picks[id]=r;save();
    node.querySelector('.picks').innerHTML=answers(id);
    node.querySelector('.extraFeedback').innerHTML=r.locked?figures.after(id,r.last):'';
    const source=node.querySelector('.solution');
    if(source){source.hidden=!r.locked;source.querySelector('details').open=false}
    const index=main.querySelector('[data-index="'+id+'"]');
    if(index)index.textContent=id.slice(-2)+'　'+status(id);
    if(id==='plot-E05')figures.reveal(r);
    if(r.locked)node.querySelector('[role=status]').focus({preventScroll:true});
    else node.querySelector('input').focus({preventScroll:true});
    const anchor=id==='plot-E05'?main.querySelector('.sampleLesson'):node;
    anchor.scrollIntoView({block:'start'});
  }
  main.addEventListener('change',change);
  main.addEventListener('click',click);
  return {body,chapter,progress};
}

// 横坐标均由物理量计算。图中的点只改变观察位置，不影响选择题。
function circuitFigures({C,main,state,save}) {
  const ranges=[[0.69,50],[2.30,10],[4.61,1],[6.91,0.1]];
  const at=(key,max,init=0)=>Number.isInteger(state.plots[key])&&state.plots[key]>=0&&state.plots[key]<=max?state.plots[key]:init;
  const fmt=n=>Number(n.toFixed(2));
  const path=(x,y,n)=>Array.from({length:n+1},(_,i)=>(i?'L':'M')+fmt(x(i/n))+' '+fmt(y(i/n))).join(' ');
  const line=(x,y,X,Y,cl='gridLine')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" class="${cl}"/>`;
  const text=(x,y,s,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
  const svg=(label,parts,height=188)=>`<svg class="signal" role="img" aria-label="${label}" viewBox="0 0 320 ${height}">${parts}</svg>`;
  const point=(x,y,r=4)=>`<circle class="cursorDot" cx="${x}" cy="${y}" r="${r}"/>`;
  const rangeText=(i,key)=>ranges[i][key]+(key?'%':'τ');

  function circuit(i){
    const residual=ranges[i][1], voltage=5*(1-residual/100), microamps=500*residual/100;
    return svg('5 V 电源经 10 kΩ 电阻给 100 nF 电容充电，电容两端电压 '+fmt3(voltage)+' V',
      `<g class="trace">
      <path d="M39 60V24H108V15H177V33H108V24M177 24H244V66M221 66H267M221 76H267M244 76V117H39V98"/>
      <circle cx="39" cy="79" r="19"/><path d="M34 72H44M39 67V77M34 86H44"/>
      <path d="M70 24H91L84 19M91 24L84 29"/>
      </g>
      <rect x="275" y="24" width="10" height="93" class="gauge"/>
      <rect x="275" y="${117-voltage*18.6}" width="10" height="${voltage*18.6}" class="fill"/>
      ${text(47,47,'5 V','start')+text(142,54,'10 kΩ')+text(142,80,'100 nF')+text(142,104,fmt3(microamps)+' μA')}
      ${text(258,53,'+')+text(258,100,'−')+text(160,145,'电容电压  '+fmt3(voltage)+' V')}`,155);
  }
  function fmt3(n){return Number(n.toFixed(3))}
  function rising(i){
    const [time,remaining]=ranges[i], x=t=>35+38*t,y=v=>146-117*v/5;
    const px=x(time),py=y(5*(1-remaining/100));
    const labels=[0,1,2,3,4,5,6,7].map(k=>line(x(k),29,x(k),146)+text(x(k),165,k)).join('');
    return svg('充电曲线，横轴时间常数倍数，纵轴电容电压（伏）',
      text(5,16,'电压 / V','start')+text(305,185,'时间 / τ','end')+labels+
      [0,2.5,5].map(v=>line(35,y(v),301,y(v))+text(29,y(v)+5,v,'end')).join('')+
      `<path class="trace" d="${path(t=>x(7*t),t=>y(5*(1-Math.exp(-7*t))),180)}"/>`+
      line(px,py,px,146,'guide')+line(35,py,px,py,'guide')+point(px,py,5)+
      text(px+(time>4?-6:8),Math.max(py+25,61),time.toFixed(2)+'τ',time>4?'end':'start'),192);
  }
  function rcReadout(i){
    return `<div class="rcVisual"><div>${circuit(i)}</div><div>${rising(i)}</div></div>
      <output aria-live="polite"><b>${ranges[i][0].toFixed(2)}τ</b>　已达 ${100-ranges[i][1]}%　还差 ${rangeText(i,1)}</output>`;
  }
  function rc(html){
    const i=at('charge',3);
    const [reading,more]=html.split('<h2>任意输入的响应</h2>');
    const duo=reading.indexOf('<div class="duo"'),table=reading.indexOf('<div class="scroll"',duo);
    const start=reading.slice(0,duo).replace(/<div class="eq">(.+?),\\qquad (.+?)<\/div>/,
       (_,a,b)=>`<div class="essentials"><div class="eq">${a}</div><div class="eq">${b}</div></div>`);
    const reference=reading.slice(duo,table);
    const after=reading.slice(reading.indexOf('</table></div>',table)+'</table></div>'.length);
    return start+`<section class="bench" id="charge">
      <h2>充到哪一步了？</h2>
      <p>10&nbsp;kΩ × 100&nbsp;nF，时间常数 <span class="unit">τ = 1&nbsp;ms</span>。电容从 0&nbsp;V 充到接近 5&nbsp;V，电流随之减小。</p>
      <div class="rcReadout">${rcReadout(i)}</div>
      <table class="chargeTable"><thead><tr><th>距终点还差</th><th>点选所需时间</th></tr></thead><tbody>
      ${ranges.map(([t,r],n)=>`<tr><th scope="row">${r}%</th><td><button data-charge="${n}" aria-pressed="${i===n}">${t.toFixed(2)}τ</button></td></tr>`).join('')}</tbody></table>
      <p class="finePrint">表中时间取近似值。电容电压按目标百分比标注。</p>
      <div class="miniNav"><a href="#lesson/A04/check">判断周期稳态 ↓</a><a href="../P14/index.html#lesson/E05/from/A04">下册 · 看采样点 ↗</a></div>
      </section><details class="originalChart"><summary>对照讲义电路与切线图</summary><div>${reference}</div></details>
      ${after}
      <details class="advanced"><summary>进阶推导 · 任意输入的响应</summary><div>${more}</div></details>`;
  }

  function periodic(first){
    const decay=Math.exp(-1), hi=5/(1+decay), lo=hi*decay;
    const x=u=>34+59*u,y=v=>145-22*v;
    function waves(initial) {
      let v=initial, d='';
      for(let k=0;k<4;k++){
        const goal=k%2?0:5, level=t=>goal+(v-goal)*Math.exp(-t);
        d+=path(t=>x(k+t),t=>y(level(t)),40);
        v=level(1);
      }
      return d;
    }
    const notes=[
      '只经历一个 τ，电压差仍剩约 36.8%。电容来不及跟到方波的 0 V 和 5 V。',
      '低电平持续一个 τ，故下限是上限的 1/e。方波对称，两者之和为 5 V。',
      '从 0 V 出发，第一段只充到约 3.16 V。下一个高电平开始前仍有余压，周期稳态的起点已经抬高。',
      '2.50 V 是一个周期的平均值。电容在交替充放电，实线并没有停在平均值线上。'
    ];
    return `<div class="periodic"><h4>首个半周期与周期稳态</h4><p>${notes[first]}</p>
      ${svg('实线为周期稳态，虚线从零起步，点线为 2.50 V 的平均值',
        text(5,16,'电压 / V','start')+text(314,184,'时间 / τ','end')+
        [0,1,2,3,4].map(k=>line(x(k),35,x(k),145)+text(x(k),163,k)).join('')+
        [0,5].map(v=>line(34,y(v),270,y(v))+text(26,y(v)+4,v,'end')).join('')+
        line(34,y(2.5),270,y(2.5),'meanLine')+
        `<path class="trace alternate" d="${waves(0)}"/><path class="trace" d="${waves(lo)}"/>`+
        [lo,2.5,hi].map(v=>text(277,y(v)+4,v.toFixed(2),'start')).join('')+
        point(x(1),y(hi))+point(x(2),y(lo))+point(x(1),y(5*(1-decay)),3),191)}
      <div class="plotKey"><span>周期稳态</span><span>从零起步</span><span>平均值</span></div>
      <p>稳态下限约为 1.34 V，上限约为 3.66 V，平均值为 2.50 V。</p>
      <button class="goBack" data-plot-return>回看充电曲线 ↑</button></div>`;
  }

  function samplingChart(r){
    const pick=at('sample',10,2), n0=pick;
    const x=n=>37+26*n, y=a=>88-a*58;
    const cosine=(hz,ms)=>Math.cos(2*Math.PI*hz*ms/1000);
    const pts=Array.from({length:11},(_,n)=>n);
    const show=r.locked, view=at('track',2);
    let lines='';
    if(show && view!==2) lines+=`<path class="trace" d="${path(t=>x(10*t),t=>y(cosine(100,10*t)),240)}"/>`;
    if(show && view!==1) lines+=`<path class="trace alternate" d="${path(t=>x(10*t),t=>y(cosine(900,10*t)),600)}"/>`;
    const chart=svg(show?'余弦曲线与每毫秒的样本对照':'0 至 10 毫秒的 11 个采样点，纵轴为归一化幅度',
      text(4,16,'幅度','start')+text(308,188,'时间 / ms','end')+
      pts.map(n=>line(x(n),30,x(n),146)+text(x(n),166,n)).join('')+
      [-1,0,1].map(a=>line(37,y(a),297,y(a))+text(27,y(a)+5,a,'end')).join('')+
      lines+line(x(n0),27,x(n0),148,'guide')+
      pts.map(n=>point(x(n),y(cosine(100,n)),n===pick?5.5:3.6)).join(''),196);
    return chart+`<div class="probe"><button data-probe="-1" aria-label="上一个采样点" ${pick===0?'disabled':''}>←</button>
      <output aria-live="polite">${pick} ms　幅度 ${cosine(100,pick).toFixed(3)}</output>
      <button data-probe="1" aria-label="下一个采样点" ${pick===10?'disabled':''}>→</button></div>`+
      (show?`<div class="tracks">${['两条叠加','实线 100 Hz','虚线 900 Hz'].map((t,i)=>`<button data-track="${i}" aria-pressed="${view===i}">${t}</button>`).join('')}</div>
      <p class="signalReason">${['补上虚线。900 Hz 在点与点之间绕得更快，仍然穿过每一个样本。','看实线。900 Hz 以 1 kHz 采样，折叠频率为 100 Hz。','两条曲线都经过全部采样点。只看这些点，无法辨别原信号。'][r.last[0]]}</p>`:'');
  }
  function sampling(html,check,r){
    const prevent=html.indexOf('<p>混叠发生后'), restore=html.indexOf('<h2>重建时');
    return `<section class="sampleLesson"><h2>01　哪些信号经过这些点？</h2>
     <div class="scopeView">${samplingChart(r)}</div>${check}
     <details class="originalChart" ${r.locked?'':'hidden'}><summary>查看插图与混叠解释</summary><div>${html.slice(0,prevent)}</div></details>
     <div class="miniNav"><a href="../P13/index.html#lesson/A04/from/E05">上册 · 看充电曲线 ↗</a><a href="#lesson/E05/check">判断折叠频率 ↓</a></div>
     </section>
     <h2>02　怎样防止混叠？</h2>${html.slice(prevent,restore).replace('<h2>带通采样</h2>','<h3 class="note">带通采样</h3>')}
     <h2>03　重建需要什么条件？</h2><p>先让频谱副本分开，再选择能保留原信号、压制其他副本的重建滤波器。</p>
     ${html.slice(restore).replace(/<h2>([^<]+)<\/h2>/,'<h3 class="note">$1</h3>')}`;
  }
  function reveal(r){
    state.plots.track=0;
    main.querySelector('.scopeView').innerHTML=samplingChart(r);
    const details=main.querySelector('.sampleLesson details.originalChart');
    details.open=false;
    details.hidden=!r.locked;
    save();
  }
  main.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-plot-return'))main.querySelector('#charge').scrollIntoView();
    if(b.hasAttribute('data-charge')){
      const i=Number(b.dataset.charge);
      state.plots.charge=i;
      main.querySelector('.rcReadout').innerHTML=rcReadout(i);
      for(const q of main.querySelectorAll('[data-charge]'))q.setAttribute('aria-pressed',q===b);
      save();
    }
    if(b.hasAttribute('data-probe')||b.hasAttribute('data-track')){
      const isProbe=b.hasAttribute('data-probe');
      if(isProbe)state.plots.sample=Math.min(10,Math.max(0,at('sample',10,2)+Number(b.dataset.probe)));
      else state.plots.track=Number(b.dataset.track);
      const r=state.picks['plot-E05']||{};
      const view=main.querySelector('.scopeView');
      view.innerHTML=samplingChart(r);
      const target=view.querySelector(isProbe?'[data-probe="'+b.dataset.probe+'"]':'[data-track="'+b.dataset.track+'"]');
      (target.disabled?view.querySelector('[data-probe]:enabled'):target).focus({preventScroll:true});
      save();
    }
  });
  const after=(id,last)=>id==='read-A04'&&C.id==='P13'?periodic(last[0]):'';
  return {rc,sampling,after,reveal};
}

(() => {
  "use strict";
  const C = window.COURSE, main = document.getElementById("main");
  if (!C || !window.katex) { main.textContent = "课程数据没有载入，请确认 data 和 assets 文件夹完整。"; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const lessons = new Map(C.lessons.map((l, i) => [l.code, Object.assign(l, {i})]));
  const chapters = new Map(C.chapters.map(c => [c.code, c]));


  // 浏览器禁用存储时仍可阅读，只是不保留进度。
  const KEY = "prismind." + C.id + ".v1";
  const state = {done:{}, notes:{}, picks:{}, plots:{}, last:""};
  const fields = ["done", "notes", "picks", "plots"];
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (old && typeof old === "object") for (const k of fields) if (old[k] && typeof old[k] === "object") state[k] = old[k];
    if (lessons.has(old?.last)) state.last = old.last;
  } catch { /* 存储内容损坏时从空白开始 */ }
  let timer, snapshot=structuredClone(state);
  function toast(text) {
    const t = document.getElementById("toast");
    t.textContent = text;
    t.classList.add("on");
    clearTimeout(timer);
    timer = setTimeout(() => t.classList.remove("on"), 2200);
  }
  function save(message) {
    try {
      // Another tab may have saved a different lesson since this one opened.
      let latest={};
      try { latest=JSON.parse(localStorage.getItem(KEY)||"{}")||{}; } catch {}
      for(const field of fields){
        const stored=latest[field]||{}, values=state[field];
        for(const key of new Set([...Object.keys(stored),...Object.keys(snapshot[field])])){
          if(JSON.stringify(values[key])!==JSON.stringify(snapshot[field][key]))continue;
          if(Object.hasOwn(stored,key))values[key]=stored[key];else delete values[key];
        }
      }
      if(state.last===snapshot.last&&lessons.has(latest.last))state.last=latest.last;
      localStorage.setItem(KEY, JSON.stringify({...latest,...state}));
      snapshot=structuredClone(state);
      if (message) toast(message);
    } catch { document.querySelector("footer span").textContent="浏览器未允许保存。关闭本页后，本次选择和笔记会丢失。"; }
  }
  const figures=circuitFigures({C,main,state,save});
  const study=circuitStudy({C,main,state,save,esc,figures});
  // 电路实验台随上册提供。有对应示例的课在节首给出入口。
  const bench=C.id==='P13'?circuitBench({C,toast,esc}):null, labBase=bench?'':'../P13/index.html';
  const labs={P13:{A03:'divider',A04:'rc',A05:'ring',B02:'bridge',C02:'amplifier',E01:'inverting',E06:'relaxation'},P14:{A04:'vote',A06:'cmos',C01:'latch',D01:'timer'}}[C.id]||{};
  const feature=C.id==='P13'?'A04':'E05', paired=C.id==='P13'?'E05':'A04';
  const switchBook=code=>{
    const [, , via, from]=location.hash.split('/');
    const back=via==='from'&&/^[A-F](?:0[1-9]|10)$/.test(from||'');
    const target=back?from:paired;
    const title=back?'回'+C.sibling[1].slice(0,2)+' '+target:C.sibling[1].slice(0,2)+' · '+(paired==='A04'?'一阶瞬态':'混叠与重建');
    return `<a class="switchBook" href="../${C.sibling[0]}/index.html#lesson/${target}/from/${code}">${title} ↗</a>`;
  };
  const row = l => `<li><a href="#lesson/${l.code}"><b>${l.sec}</b><span>${l.title}${l.ask ? `<em>${l.ask}</em>` : ""}</span>${state.done[l.code] ? '<span class="ok">已学</span>' : "<span></span>"}</a></li>`;
  const crumb = (...items) => `<div class="crumb"><a href="#home">目录</a>${items.map(x => `<span aria-hidden="true">/</span>${x}`).join("")}</div>`;


  function home() {
    const next = lessons.get(state.last) || C.lessons[0];
    const done = C.lessons.filter(l => state.done[l.code]).length;
    const heading=C.id==='P14'?'<span>数字电路</span><span>与数字信号处理</span>':C.title;
    return {tone:"Pine", title:"", html:`<section class="cover"><div><h1>${heading}</h1><p class="sub">${C.subtitle}</p><p>${C.intro}</p>
      <p class="facts">${C.facts}${done ? `，已学 ${done} 课` : ""}</p>
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头读起"}　${next.sec} ${next.title}</a><a class="featured" href="#lesson/${feature}/plot">${C.id==='P13'?'读图 · 充电曲线':'读图 · 采样点'} →</a>
      <a href="${labBase}#bench">电路实验台 →</a>
      <a href="../${C.sibling[0]}/index.html">${C.sibling[1]}</a></div>${study.progress()}</div>
      <figure><img src="${C.cover}" width="${C.coverSize[0]}" height="${C.coverSize[1]}" alt="${esc(C.coverAlt)}" style="min-width:0"></figure></section>
      ${C.chapters.map(c => `<section class="chapter" data-tone="${c.tone}"><div><h2><a href="#chapter/${c.code}">${c.title}</a></h2><p class="deck">${c.deck}</p>
        <p class="links"><a href="#chapter/${c.code}">导读</a><a href="#chapter/${c.code}/exercises">${c.exercises.items.length} 道习题</a></p></div>
        <ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol></section>`).join("")}
      <p class="facts">${C.note}</p>`};
  }

  function lesson(code) {
    const l = lessons.get(code), c = chapters.get(l.chapter), prev = C.lessons[l.i-1], next = C.lessons[l.i+1];
    if (state.last !== code) { state.last = code; save(); }
    const last = c.lessons.at(-1) === code;
    return {tone:c.tone, title:l.title, html:`${crumb(`<a href="#chapter/${c.code}">${c.title}</a>`)}
      <div class="study"><article class="read"><p class="no">${l.sec}</p><h1>${l.title}${l.ask ? `<small>${l.ask}</small>` : ""}</h1>
      <p class="lead">${l.deck}</p>
      <div class="miniNav">${code===feature?`<a href="#lesson/${code}/plot">读图 ↓</a>`:''}<a href="#lesson/${code}/check">试一试 ↓</a>${labs[code]?`<a href="${labBase}#bench/${labs[code]}">搭电路 →</a>`:''}${switchBook(code)}</div>
      ${study.body(l)}
      <div class="miniNav"><a href="#lesson/${code}">回看课文 ↑</a><a href="#chapter/${c.code}/exercises">章末题 →</a></div>
      <details class="ask"><summary>个人笔记 · 选填</summary>
        <textarea id="note" aria-label="个人笔记" data-note="${code}" placeholder="只保存在本机">${esc(state.notes[code] || "")}</textarea></details>
      <p style="margin-top:34px"><button class="mark" type="button" aria-pressed="${!!state.done[code]}" data-done="${code}">${state.done[code] ? "已学完" : "标记学完"}</button></p>
      <div class="pager">${prev ? `<a href="#lesson/${prev.code}">← ${prev.sec} ${prev.title}</a>` : `<a href="#chapter/${c.code}">← ${c.title}</a>`}${
        last ? `<a href="#chapter/${c.code}/exercises">${c.title}习题 →</a>` : `<a href="#lesson/${next.code}">${next.sec} ${next.title} →</a>`}</div></article>
      <aside class="rail"><h2>${c.title}</h2><ol>${c.lessons.map(x => lessons.get(x)).map(x => `<li><a href="#lesson/${x.code}"${x === l ? ' aria-current="page"' : ""}>${x.sec} ${x.title}</a></li>`).join("")}<li><a href="#chapter/${c.code}/exercises">习题</a></li></ol></aside></div>`};
  }

  function chapter(code) {
    const c = chapters.get(code), i = C.chapters.indexOf(c);
    return {tone:c.tone, title:c.title, html:`${crumb(`<span>${c.title}</span>`)}<article class="page">
      <div class="plate"><img src="${c.plate}" width="${c.plateSize[0]}" height="${c.plateSize[1]}" alt=""></div>
      <p class="no">0${c.no}</p><h1>${c.title}</h1><p class="deck">${c.deck}</p><div class="read">${c.html}</div>
      <h2>本章各课</h2><ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol>
      <p class="tools"><a href="#chapter/${c.code}/exercises">${c.exercises.items.length} 道习题与答案</a></p>
      <div class="pager">${i ? `<a href="#chapter/${C.chapters[i-1].code}">← ${C.chapters[i-1].title}</a>` : ""}<a href="#lesson/${c.lessons[0]}">进入本章第一课 →</a></div></article>`};
  }
  function exercises(code) {
    const c = chapters.get(code), e = c.exercises, next = C.chapters[C.chapters.indexOf(c)+1];
    return {tone:c.tone, title:c.title + "习题", html:`${crumb(`<a href="#chapter/${c.code}">${c.title}</a>`, "<span>习题</span>")}<article class="page"><h1>${c.title}　习题</h1>
      <p class="deck">点选结果或依据，提交后可查讲义原题与详解。</p><div class="read">${study.chapter(c)}</div>
      <div class="pager"><a href="#lesson/${c.lessons.at(-1)}">← ${lessons.get(c.lessons.at(-1)).title}</a>${next ? `<a href="#chapter/${next.code}">${next.title} →</a>` : '<a href="#map">全册脉络图 →</a>'}</div></article>`};
  }
  const extra = id => { const x = C.extra[id]; return {tone:"Plum", title:x.title, html:`${crumb(`<span>${x.title}</span>`)}<article class="page"><h1>${x.title}</h1><p class="deck">${x.deck}</p><div class="read">${x.html}</div></article>`}; };

  function resolve(hash) {
    const [kind, id, sub] = hash.replace(/^#/, "").split("/");
    if (kind === "lesson" && lessons.has(id)) return lesson(id);
    if (kind === "chapter" && chapters.has(id)) return sub === "exercises" ? exercises(id) : chapter(id);
    if (bench && kind === "bench") return bench.page();
    if (Object.hasOwn(C.extra, kind)) return extra(kind);
    return home();
  }
  function typeset(root) {
    // Keep the source lesson on the handout's inline links to the companion volume, too.
    const currentLesson=root.querySelector('.study [data-done]')?.dataset.done;
    if(currentLesson){
      for(const a of root.querySelectorAll('.read a[href^="../"]')){
        const dest=a.getAttribute('href');
        if(/^\.\.\/P1[34]\/index\.html#lesson\/[A-F]\d\d$/.test(dest)){
          a.setAttribute('href',dest+'/from/'+currentLesson);
          a.dataset.companion=currentLesson;
        }
      }
    }
    // Multi-part displays in the handout use a double quad between relations.
    // Wrap the two statements as units, keeping all the original math.
    for(const block of root.querySelectorAll('.eq')){
      const relations=block.textContent.split(/,\\qquad\s*/);
      if(relations.length<2)continue;
      block.className='relations';
      block.replaceChildren(...relations.map((formula,i)=>{
        const part=document.createElement('div');
        part.className='eq';
        part.textContent=formula+(i===relations.length-1?'':',');
        return part;
      }));
    }
    for(const ref of root.querySelectorAll('.ref')){
      const title=ref.querySelector('strong');
      if(title?.nextSibling?.nodeType===3)title.nextSibling.data=title.nextSibling.data.replace(/^　/,' ');
    }
    for (const table of root.querySelectorAll('.scroll table')) {
      const labels = Array.from(table.tHead.rows[0].cells);
      for(const row of table.tBodies[0].rows)for(const cell of row.cells){
        const span=document.createElement('span');
        span.className='cellTitle'; span.setAttribute('aria-hidden','true');
        span.innerHTML=labels[cell.cellIndex].innerHTML;
        const value=document.createElement('span');
        value.className='cellValue';
        value.append(...cell.childNodes);cell.replaceChildren(span,value);
      }
    }
    for (const img of root.querySelectorAll('.pic img')){
      const button=document.createElement('button');
      button.className='zoomPic';button.type='button';
      button.setAttribute('aria-label','放大查看 · '+img.alt);
      img.parentElement.removeAttribute('tabindex');img.before(button);button.append(img);
    }
    for (const el of root.querySelectorAll(".m,.eq"))
      katex.render(el.textContent, el, {displayMode:el.classList.contains("eq"), macros:{...C.macros}, throwOnError:false, strict:"ignore"});
    // 公式后的标点不落到下一行行首。
    for (const el of root.querySelectorAll(".m")) {
      const next = el.nextSibling, mark = next?.nodeType === 3 && /^[，。、；：？！）”]+/.exec(next.data)?.[0];
      if (!mark) continue;
      const end = document.createElement("span");
      end.className = "end";
      end.textContent = mark;
      const bases = el.querySelectorAll(".base");
      if (!bases.length) continue;
      bases[bases.length - 1].append(end);
      next.data = next.data.slice(mark.length);
    }
    fit();
  }
  // 可分行的公式在运算符处换行。单个长矩阵保留原式，可独立展开。
  function fit() {
    const all = [...main.querySelectorAll(".m,.eq")];
    for (const el of all) el.classList.remove("wide");
    const wide = all.filter(el => {
      const box = el.closest(".cellTitle,.cellValue,p,li,dd,dt,h1,h2,h3,figcaption,div,section");
      return box?.clientWidth && [...el.querySelectorAll(".base")].some(b => b.getBoundingClientRect().width > box.clientWidth-1);
    });
    for (const el of wide) el.classList.add("wide");
  }
  const library=document.querySelector('#library'), viewer=document.querySelector('#enlarge');
  const pane=viewer.querySelector('.viewport');
  document.addEventListener('click',e=>{
    if(!e.target.closest('#library')||e.target.closest('#library a'))library.open=false;
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&library.open){library.open=false;library.querySelector('summary').focus()}
  });
  let scale=1;
  function zoom(factor){
    const img=pane.querySelector('img');
    scale=factor===0?1:Math.min(5,Math.max(1,scale+factor*.5));
    img.style.width=scale*100+'%';
    viewer.querySelector('[data-scale="-1"]').disabled=scale<=1;
    viewer.querySelector('[data-scale="1"]').disabled=scale>=5;
  }
  viewer.addEventListener('click',e=>{
    if(e.target===viewer||e.target.matches('[data-close]'))viewer.close();
    else if(e.target.matches('[data-scale]'))zoom(Number(e.target.dataset.scale));
  });
  main.addEventListener('click',e=>{
    const img=e.target.closest('.zoomPic')?.querySelector('img');
    if(img){
      const clone=img.cloneNode(false);
      clone.loading='eager'; pane.replaceChildren(clone);viewer.showModal();
      zoom(innerWidth>=760?0:2);pane.scrollTo(0,0);
    }
    const href=e.target.closest('a')?.getAttribute('href');
    if(href&&href===location.hash)jump();
  });
  function jump(){
    const [kind,id,sub,no]=location.hash.slice(1).split('/');
    let el;
    if (kind==='lesson') {
      if(sub==='plot'||sub==='from')el=main.querySelector('#charge,.sampleLesson');
      if(sub==='check')el=main.querySelector('.judgment[data-id^="read-"]');
    }
    if(kind==='chapter'&&sub==='exercises'&&/^\d\d$/.test(no))el=main.querySelector('[data-no="'+no+'"]');
    if(el)el.scrollIntoView({block:'start'});else scrollTo(0,0);
  }
  // A linked lesson in the other volume may be opened in the same tab.
  // Remember its source only for that tab, independent of the answered flag.
  const resumeKey=KEY+'.reading-position';
  function readingAnchors(){
    return [...main.querySelectorAll('.read>*,.rcReadout,.chargeTable,.scopeView,.sampleLesson>.judgment')];
  }
  if ('scrollRestoration' in history) history.scrollRestoration='manual';
  function remember() {
    const [,id]=location.hash.split('/');
    if(!location.hash.startsWith('#lesson/')||!lessons.has(id))return;
    const open=Array.from(main.querySelectorAll('details'),d=>d.open);
    let anchor=-1, offset=Infinity;
    readingAnchors().forEach((el,i)=>{
      const rect=el.getBoundingClientRect();
      if(rect.bottom>0&&rect.top<innerHeight&&Math.abs(rect.top)<Math.abs(offset)){
        anchor=i;offset=rect.top;
      }
    });
    const link=main.querySelector('[data-companion]')?.getBoundingClientRect();
    if(link&&link.top>=0&&link.bottom<=innerHeight){anchor=-2;offset=link.top}
    try{ sessionStorage.setItem(resumeKey,JSON.stringify({id,open,y:scrollY,anchor,offset})); }catch{}
  }
  function resume(){
    let data;
    try{data=JSON.parse(sessionStorage.getItem(resumeKey));sessionStorage.removeItem(resumeKey)}catch{}
    if(!data||!location.hash.startsWith('#lesson/')||location.hash.split('/')[1]!==data.id||
        !/\/from\/|^#lesson\/[A-F]\d\d$/.test(location.hash))return false;
    main.querySelectorAll('details').forEach((d,i)=>{d.open=!!data.open[i]});
    // Navigation can wrap differently when the sibling link changes to a return link.
    // Restore relative to the visible content after metrics for the math fonts settle.
    const target=data.anchor===-2?main.querySelector('[data-companion]'):readingAnchors()[data.anchor];
    const align=()=>{
      if(target?.isConnected)scrollBy(0,target.getBoundingClientRect().top-data.offset);
      else if(!target)scrollTo(0,data.y);
    };
    fit();align();
    const hash=location.hash, guard=new AbortController();
    const cancel=()=>guard.abort();
    for(const key of ['wheel','keydown','pointerdown','touchstart']){
      addEventListener(key,cancel,{once:true,passive:true,signal:guard.signal});
    }
    document.fonts.ready.then(()=>{
      if(location.hash===hash&&!guard.signal.aborted){fit();align()}
      cancel();
    });
    return true;
  }
  let ready = false, leave = null;
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    const page = resolve(location.hash);
    leave?.(); leave = null;
    main.innerHTML = page.html;
    document.body.dataset.tone = page.tone;
    if (page.mount) document.body.dataset.page = "bench"; else delete document.body.dataset.page;
    typeset(main);
    document.title = (page.title ? page.title + " · " : "") + C.title + " · 电谱";
    const now = location.hash.replace(/^#/, "").split("/")[0] || "home";
    for (const a of document.querySelectorAll("nav a")) {
      if (a.getAttribute("href") === "#" + now) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    if(ready)main.focus({preventScroll:true});
    if(ready||!resume())jump();
    ready = true;
    if (page.mount) leave = page.mount(main);
  }
  let typing;
  main.addEventListener("input", e => {
    const k = e.target.dataset?.note;
    if (!k) return;
    if (e.target.value.trim()) state.notes[k] = e.target.value; else delete state.notes[k];
    clearTimeout(typing);
    typing = setTimeout(() => save("笔记已保存"), 700);
  });
  addEventListener("pagehide", () => { remember(); if (typing) { clearTimeout(typing); save(); } });
  addEventListener('pageshow',e=>{if(e.persisted)resume()});
  main.addEventListener("click", e => {
    const b = e.target.closest?.("[data-done]");
    if (!b) return;
    const code = b.dataset.done;
    if (state.done[code]) delete state.done[code]; else state.done[code] = 1;
    b.setAttribute("aria-pressed", !!state.done[code]);
    b.textContent = state.done[code] ? "已学完" : "标记学完";
    save(state.done[code] ? "已记下" : "已取消");
  });
  addEventListener("resize", fit);
  main.addEventListener("toggle", e=>{if(e.target.open)fit()}, true);
  addEventListener("hashchange", render);
  render();
  document.fonts.ready.then(fit);
})();

})();
