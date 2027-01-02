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

// 电路求解。修正节点电压法列方程，牛顿迭代处理非线性元件，二阶后向差分推进时间。
// 不依赖页面，可由 Node 单独测试。各端电流以流入元件为正。
const circuitSim = (() => {
  const VT = 0.02585, GMIN = 1e-12, RS = 0.01;
  // 运放取 10 μV 输入失调，让振荡电路能自行起振。
  const OFFSET = 1e-5;

  // 指数在大自变量处改为切线延伸，避免溢出。
  function expm(x) {
    if (x > 80) { const e = Math.exp(80); return [e * (1 + x - 80) - 1, e]; }
    const e = Math.exp(x);
    return [e - 1, e];
  }
  // 结电压每次迭代的变化受限，沿用 SPICE 的做法。
  function limit(now, old, nvt, crit) {
    if (now > crit && Math.abs(now - old) > 2 * nvt) {
      if (old > 0) {
        const a = 1 + (now - old) / nvt;
        return a > 0 ? old + nvt * Math.log(a) : crit;
      }
      return nvt * Math.log(now / nvt);
    }
    return now;
  }
  const critical = (nvt, is) => nvt * Math.log(nvt / (Math.SQRT2 * is));

  function wave(p, t) {
    if (p.wave === "square") { const x = t * p.f; return p.off + (x - Math.floor(x + 1e-9) < 0.5 - 1e-9 ? p.amp : -p.amp); }
    if (p.wave === "triangle") { const x = t * p.f + 0.25, y = x - Math.floor(x); return p.off + p.amp * (y < 0.5 ? 4 * y - 1 : 3 - 4 * y); }
    return p.off + p.amp * Math.sin(2 * Math.PI * p.f * t);
  }

  // 敏感元件的阻值。取常见型号的近似规律，供观察变化方向与门限。
  function sensor(type, p) {
    switch (type) {
      case "ldr": return p.r * (p.lux / 10) ** -0.7;
      case "ther": return p.kind === "ptc" ? p.r * Math.exp(0.04 * (p.t - 25)) : p.r * Math.exp(3950 * (1 / (p.t + 273.15) - 1 / 298.15));
      case "hyg": return p.r * 10 ** ((p.kind === "pos" ? 3.5 : -3.5) * (p.h - 0.6));
      case "soil": return 1e6 * 10 ** (-3 * p.h);
    }
  }
  const gates = {
    not: v => !v[0], and: v => v[0] && v[1], or: v => v[0] || v[1],
    nand: v => !(v[0] && v[1]), nor: v => !(v[0] || v[1]), xor: v => v[0] !== v[1]
  };
  const relays = new Set(["relay", "relay2"]);
  const logical = type => Object.hasOwn(gates, type) || type === "cmp" || type === "ic555" || relays.has(type);
  const OPEN = 1e-12, LEAK = 1e-9, CLOSED = 100;
  const switched = new Set(["switch", "button", "reed"]);
  // 只由电导组成的部分，写作 [端点, 端点, 电导]。端点 −1 表示公共地。
  function links(c, s) {
    const p = c.p;
    switch (c.type) {
      case "res": case "motor": case "buzzer": return [[0, 1, 1 / p.r]];
      case "heater": case "lamp": return [[0, 1, p.w / (p.v * p.v)]];
      case "ldr": case "ther": case "hyg": case "soil": return [[0, 1, 1 / sensor(c.type, p)]];
      case "pot": { const a = Math.min(0.999, Math.max(0.001, p.pos)); return [[0, 2, 1 / (p.r * a)], [2, 1, 1 / (p.r * (1 - a))]]; }
      case "spdt": return [[0, 1, p.on ? OPEN : CLOSED], [0, 2, p.on ? CLOSED : OPEN]];
      case "tank": return [[0, 2, p.level >= 0.8 ? 5e-5 : LEAK], [1, 2, p.level >= 0.3 ? 5e-5 : LEAK]];
      // 分压电阻 5 kΩ 三只，第 5 脚以下两只串联。第 4 脚内部上拉，悬空时不复位。
      case "ic555": return [[7, 4, 2e-4], [4, 0, 1e-4], [3, 7, 1e-5], [1, 0, LEAK], [5, 0, LEAK], [2, s.on ? 7 : 0, 1 / 15], [6, 0, s.on ? LEAK : 1 / 12]];
      case "relay": case "relay2": {
        const set = k => [[k, k + 1, s.on ? CLOSED : OPEN], [k, k + 2, s.on ? OPEN : CLOSED]];
        // 线圈的匝间损耗并联在绕组上，断电瞬间的尖峰因此有限。
        return [[0, 1, 0.01 / p.r], ...set(2), ...(c.type === "relay2" ? set(5) : [])];
      }
      case "cmp": return p.out === "oc" ? [[2, -1, s.on ? LEAK : 1 / 30]] : [[2, -1, 0.01, s.on ? p.vdd : 0]];
      default: return Object.hasOwn(gates, c.type) ? [[c.n.length - 1, -1, 0.01, s.on ? p.vdd : 0]] : null;
    }
  }

  const branchTypes = new Set(["dc", "ac", "amm", "ind", "opamp", "switch", "button", "reed", "relay", "relay2"]);
  const nonlinear = new Set(["diode", "led", "zener", "npn", "pnp", "nmos", "pmos", "opamp"]);
  // 有直流通路或储能通路的端点对，用来划分需要各自参考点的部分。
  function galvanic(part) {
    switch (part.type) {
      case "gnd": case "probe": case "volt": return [];
      case "switch": case "button": case "reed": return part.p.on ? [[0, 1]] : [];
      case "spdt": case "pot": case "npn": case "pnp": return [[0, 1], [0, 2]];
      case "nmos": case "pmos": return [[1, 2]];
      case "opamp": case "cmp": return [[2, -1]];
      case "tank": return [[0, 2], [1, 2]];
      case "ic555": return [1, 2, 3, 4, 5, 6, 7].map(k => [k, 0]);
      case "relay": return [[0, 1], [2, 3], [2, 4]];
      case "relay2": return [[0, 1], [2, 3], [2, 4], [5, 6], [5, 7]];
      default: return Object.hasOwn(gates, part.type) ? [[part.n.length - 1, -1]] : [[0, 1]];
    }
  }

  // parts 的每项为 {id, type, p, n}，n 是各端所在的节点编号。
  function build(parts, nodeCount, old) {
    const root = Array.from({length: nodeCount + 1}, (_, i) => i), EARTH = nodeCount;
    const find = x => { while (root[x] !== x) x = root[x] = root[root[x]]; return x; };
    const join = (a, b) => { root[find(a)] = find(b); };
    const grounds = parts.filter(c => c.type === "gnd");
    for (const c of grounds) join(c.n[0], EARTH);
    for (const c of parts) for (const [a, b] of galvanic(c)) join(c.n[a], b < 0 ? EARTH : c.n[b]);

    const map = new Int32Array(nodeCount).fill(-2), auto = [];
    for (const c of grounds) map[c.n[0]] = -1;
    const sources = [...parts.filter(x => x.type === "dc"), ...parts.filter(x => x.type === "ac")];
    // 没有接地时，第一个电源的负极就是集成电路的公共地。
    if (!grounds.length && sources.length) { join(sources[0].n[1], EARTH); map[sources[0].n[1]] = -1; auto.push(sources[0].id); }
    const referred = new Set([find(EARTH)]);
    for (const c of sources) {
      const g = find(c.n[1]);
      if (!referred.has(g)) { referred.add(g); map[c.n[1]] = -1; auto.push(c.id); }
    }
    for (let i = 0; i < nodeCount; i++) {
      const g = find(i);
      if (!referred.has(g)) { referred.add(g); map[i] = -1; }
    }
    let size = 0;
    for (let i = 0; i < nodeCount; i++) if (map[i] === -2) map[i] = size++;
    const voltages = size, branch = new Map();
    for (const c of parts) if (branchTypes.has(c.type) && !(switched.has(c.type) && !c.p.on)) branch.set(c.id, size++);

    const W = size + 1, A = new Float64Array(size * W);
    let x = new Float64Array(size);
    const store = new Map(), isNonlinear = parts.some(c => nonlinear.has(c.type));
    for (const c of parts) store.set(c.id, old?.store.get(c.id) || {v1: 0, v2: 0, i1: 0, i2: 0, w: 0, j: [0, 0], on: 0, in: [], peak: 0});
    if (old) {
      // 改动电路后，已有元件的节点电压和支路电流作为迭代初值。
      for (const c of parts) {
        const was = old.pins.get(c.id);
        if (was) c.n.forEach((n, k) => { if (map[n] >= 0 && was[k] !== undefined) x[map[n]] = old.volt(was[k]); });
      }
    }
    const pins = new Map(parts.map(c => [c.id, c.n]));
    const flow = new Map(parts.map(c => [c.id, c.n.map(() => 0)]));
    let t = old?.t || 0, fresh = true, error = "";

    const V = (n, y = x) => map[n] < 0 ? 0 : y[map[n]];
    const add = (r, c, g) => { if (r >= 0 && c >= 0) A[r * W + c] += g; };
    const rhs = (r, i) => { if (r >= 0) A[r * W + size] += i; };
    const earth = (a, g, e) => { a = map[a]; add(a, a, g); rhs(a, g * e); };
    const conduct = (a, b, g) => { a = map[a]; b = map[b]; add(a, a, g); add(b, b, g); add(a, b, -g); add(b, a, -g); };
    const inject = (a, b, i) => { rhs(map[a], -i); rhs(map[b], i); };
    // 支路方程  v(a) − v(b) − r·i = e
    const series = (c, r, e) => {
      const a = map[c.n[0]], b = map[c.n[1]], k = branch.get(c.id);
      add(a, k, 1); add(b, k, -1); add(k, a, 1); add(k, b, -1); add(k, k, -r); rhs(k, e);
    };
    // 差分公式的系数  dv/dt ≈ a·v + b
    const slope = (s, h, first, a, b) => first ? [1 / h, -s[a] / h] : [1.5 / h, (-2 * s[a] + 0.5 * s[b]) / h];

    function junction(s, k, v, nvt, is, track) {
      const held = limit(v, s.j[k], nvt, critical(nvt, is));
      if (Math.abs(held - v) > 1e-9) track.held = true;
      s.j[k] = held;
      const [e, d] = expm(held / nvt);
      return [is * e + GMIN * held, is * d / nvt + GMIN, held];
    }
    const diodeModel = p => { const nvt = (p.vf > 1.2 ? 2 : 1.75) * VT; return [nvt, 0.01 / expm(p.vf / nvt)[1]]; };

    function bjt(c, s, y, track) {
      const sg = c.type === "npn" ? 1 : -1, [b, cc, e] = c.n, is = 1e-14;
      const [f, gf, vf] = junction(s, 0, sg * (V(b, y) - V(e, y)), VT, is, track);
      const [r, gr, vr] = junction(s, 1, sg * (V(b, y) - V(cc, y)), VT, is, track);
      const back = 1 + 1;  // 反向电流放大系数取 1
      return {sg, ic: f - r * back, ib: f / c.p.beta + r, cf: gf, cr: -gr * back, bf: gf / c.p.beta, br: gr, vf, vr};
    }
    function mos(c, s, y, track) {
      const sg = c.type === "nmos" ? 1 : -1;
      let [g, d, q] = c.n, swap = false;
      if (sg * (V(d, y) - V(q, y)) < 0) { [d, q] = [q, d]; swap = true; }
      let vgs = sg * (V(g, y) - V(q, y)), vds = sg * (V(d, y) - V(q, y));
      const near = (now, was) => { const to = Math.max(was - 2, Math.min(was + 2, now)); if (to !== now) track.held = true; return to; };
      vgs = near(vgs, s.j[0]); vds = Math.max(0, near(vds, s.j[1])); s.j = [vgs, vds];
      const k = c.p.k, lam = 0.01, ov = vgs - c.p.vth, m = 1 + lam * vds;
      let id = 0, gm = 0, gd = 0;
      if (ov > 0 && vds < ov) { const q0 = ov * vds - vds * vds / 2; id = k * q0 * m; gm = k * vds * m; gd = k * (ov - vds) * m + k * q0 * lam; }
      else if (ov > 0) { id = k / 2 * ov * ov * m; gm = k * ov * m; gd = k / 2 * ov * ov * lam; }
      return {sg, d, q, g, swap, id: id + GMIN * vds, gm, gd: gd + GMIN, vgs, vds};
    }
    // 运放取单极点模型，增益带宽积 1 MHz，开环增益 1e5，输出限幅。
    function amp(c, s, y, h) {
      const wt = 2 * Math.PI * 1e6, w0 = wt / 1e5, gain = h * wt / (1 + h * w0);
      const u = s.w / (1 + h * w0) + gain * (V(c.n[1], y) - V(c.n[0], y) + OFFSET), top = c.p.sat;
      if (Math.abs(u) <= top) return [u, gain];
      return [Math.sign(u) * (top + 1e-6 * (Math.abs(u) - top)), 1e-6 * gain];
    }

    function stamp(h, when, first, y, track) {
      A.fill(0);
      for (const c of parts) {
        const s = store.get(c.id), n = c.n, p = c.p;
        for (const [a, b, g, e = 0] of links(c, s) || []) if (b < 0) earth(n[a], g, e); else conduct(n[a], n[b], g);
        switch (c.type) {
          case "cap": {
            const [a, b] = slope(s, h, first, "v1", "v2");
            conduct(n[0], n[1], p.c * a); inject(n[0], n[1], p.c * b);
            break;
          }
          case "ind": { const [a, b] = slope(s, h, first, "i1", "i2"); series(c, p.l * a, p.l * b); break; }
          case "dc": series(c, RS, p.v); break;
          case "ac": series(c, RS, wave(p, when)); break;
          case "relay": case "relay2": { const l = p.r * 0.002, [a, b] = slope(s, h, first, "i1", "i2"); series(c, p.r + l * a, l * b); break; }
          case "amm": case "switch": case "button": case "reed": if (branch.has(c.id)) series(c, 1e-3, 0); break;
          case "diode": case "led": {
            const [nvt, is] = diodeModel(p), [i, g, v] = junction(s, 0, V(n[0], y) - V(n[1], y), nvt, is, track);
            conduct(n[0], n[1], g); inject(n[0], n[1], i - g * v);
            break;
          }
          case "zener": {
            const v = V(n[0], y) - V(n[1], y), nvt = 1.75 * VT, is = 0.01 / expm(0.7 / nvt)[1];
            const [i, g, a] = junction(s, 0, v, nvt, is, track);
            const [k, q, b] = zenerBack(s, v, p.vz, nvt, track);
            conduct(n[0], n[1], g + q); inject(n[0], n[1], i - g * a + k - q * b);
            break;
          }
          case "npn": case "pnp": {
            const m = bjt(c, s, y, track), [b, cc, e] = n.map(k => map[k]);
            const row = (r, i, gf, gr, dir) => {
              add(r, b, dir * (gf + gr)); add(r, e, -dir * gf); add(r, cc, -dir * gr);
              rhs(r, -dir * m.sg * (i - gf * m.vf - gr * m.vr));
            };
            row(cc, m.ic, m.cf, m.cr, 1); row(b, m.ib, m.bf, m.br, 1); row(e, m.ic + m.ib, m.cf + m.bf, m.cr + m.br, -1);
            break;
          }
          case "nmos": case "pmos": {
            const m = mos(c, s, y, track), [d, q, g] = [map[m.d], map[m.q], map[m.g]];
            for (const [r, dir] of [[d, 1], [q, -1]]) {
              add(r, g, dir * m.gm); add(r, d, dir * m.gd); add(r, q, -dir * (m.gm + m.gd));
              rhs(r, -dir * m.sg * (m.id - m.gm * m.vgs - m.gd * m.vds));
            }
            break;
          }
          case "opamp": {
            const k = branch.get(c.id), [u, g] = amp(c, s, y, h), [a, b, o] = n.map(z => map[z]);
            add(o, k, 1); add(k, o, 1); add(k, b, -g); add(k, a, g);
            rhs(k, u - g * (V(n[1], y) - V(n[0], y)));
            break;
          }
        }
      }
    }
    // 反向击穿支路。限制量取 −v−Vz，返回电流、斜率和对应的端电压。
    function zenerBack(s, v, vz, nvt, track) {
      const is = 0.005 / expm(20)[1], top = 20 * nvt, raw = -v - vz + top;
      const held = limit(raw, s.j[1], nvt, critical(nvt, is));
      if (Math.abs(held - raw) > 1e-9) track.held = true;
      s.j[1] = held;
      const [e, d] = expm(held / nvt);
      return [-is * (e + 1), is * d / nvt, top - vz - held];
    }

    // 列主元消去。主元过小说明方程没有唯一解。
    function solve() {
      for (let k = 0; k < size; k++) {
        let best = k, top = Math.abs(A[k * W + k]);
        for (let r = k + 1; r < size; r++) { const v = Math.abs(A[r * W + k]); if (v > top) { top = v; best = r; } }
        if (!(top > 1e-16)) return null;
        if (best !== k) for (let c = k; c < W; c++) { const a = A[k * W + c]; A[k * W + c] = A[best * W + c]; A[best * W + c] = a; }
        const inv = 1 / A[k * W + k];
        for (let r = k + 1; r < size; r++) {
          const m = A[r * W + k] * inv;
          if (m) for (let c = k + 1; c < W; c++) A[r * W + c] -= m * A[k * W + c];
        }
      }
      const y = new Float64Array(size);
      for (let k = size - 1; k >= 0; k--) {
        let v = A[k * W + size];
        for (let c = k + 1; c < size; c++) v -= A[k * W + c] * y[c];
        y[k] = v / A[k * W + k];
        if (!Number.isFinite(y[k])) return null;
      }
      return y;
    }
    function newton(h, when, first) {
      let y = x;
      for (let n = 0; n < 80; n++) {
        const track = {held: false};
        stamp(h, when, first, y, track);
        const z = solve();
        if (!z) return null;
        if (!isNonlinear) return z;
        let close = !track.held;
        for (let k = 0; k < size && close; k++)
          if (Math.abs(z[k] - y[k]) > (k < voltages ? 1e-6 : 1e-9) + 1e-6 * Math.abs(z[k])) close = false;
        // 迭代久不收敛时缩短步幅，打破来回跳动。
        if (n > 40) for (let k = 0; k < size; k++) z[k] = (z[k] + y[k]) / 2;
        y = z;
        if (close) return y;
      }
      return null;
    }

    function commit(y, h, first) {
      x = y;
      for (const c of parts) {
        const s = store.get(c.id), n = c.n, p = c.p, i = flow.get(c.id), track = {};
        const v = n.length > 1 ? V(n[0]) - V(n[1]) : 0, two = k => { i[0] = k; i[1] = -k; };
        const net = links(c, s);
        if (net) {
          i.fill(0);
          for (const [a, b, g, e = 0] of net) { const q = g * (V(n[a]) - (b < 0 ? e : V(n[b]))); i[a] += q; if (b >= 0) i[b] -= q; }
        }
        switch (c.type) {
          case "relay": case "relay2": { const q = x[branch.get(c.id)]; i[0] += q; i[1] -= q; s.i2 = s.i1; s.i1 = q; break; }
          case "cap": { const [a, b] = slope(s, h, first, "v1", "v2"); two(p.c * (a * v + b)); s.v2 = s.v1; s.v1 = v; break; }
          case "ind": two(x[branch.get(c.id)]); s.i2 = s.i1; s.i1 = i[0]; break;
          case "dc": case "ac": case "amm": case "switch": case "button": case "reed": two(branch.has(c.id) ? x[branch.get(c.id)] : 0); break;
          case "diode": case "led": { const [nvt, is] = diodeModel(p); two(is * expm(v / nvt)[0] + GMIN * v); break; }
          case "zener": {
            const nvt = 1.75 * VT, is = 0.01 / expm(0.7 / nvt)[1];
            two(is * expm(v / nvt)[0] - 0.005 * expm((-v - p.vz) / nvt)[1]);
            break;
          }
          case "npn": case "pnp": { const m = bjt(c, s, x, track); i[0] = m.sg * m.ib; i[1] = m.sg * m.ic; i[2] = -i[0] - i[1]; s.peak = Math.max(s.peak, Math.abs(V(n[1]) - V(n[2]))); break; }
          case "nmos": case "pmos": { const m = mos(c, s, x, track), k = m.sg * m.id * (m.swap ? -1 : 1); i[0] = 0; i[1] = k; i[2] = -k; break; }
          case "opamp": s.w = V(n[2]); i[0] = i[1] = 0; i[2] = x[branch.get(c.id)]; break;
        }
      }
    }
    const coils = parts.filter(c => relays.has(c.type));
    // 收敛失败时把步长对半，最多细分十二次。
    function advance(h, first, depth) {
      const y = newton(h, t + h, first);
      // 线圈电流突变时细分步长，否则断电尖峰会被抹平。
      const sharp = y && depth < 10 && h > 1e-6 && coils.some(c => Math.abs(y[branch.get(c.id)] - store.get(c.id).i1) > 0.25 * c.p.v / c.p.r);
      if (y && !sharp) { commit(y, h, first); t += h; return true; }
      if (depth >= 12) return false;
      if (!advance(h / 2, true, depth + 1) || !advance(h / 2, true, depth + 1)) return false;
      fresh = true;
      return true;
    }
    // —— 门电路、比较器、555 与继电器 ——
    // 输出状态保存在 s.on。want 按当前各点电位给出应有的状态。
    const logic = parts.filter(c => logical(c.type));
    function want(c) {
      const s = store.get(c.id), n = c.n, p = c.p;
      if (relays.has(c.type)) {
        // 吸合电流为额定值的七成，释放电流为三成。
        const k = Math.abs(s.i1) * p.r / p.v;
        return s.on ? +(k > 0.3) : +(k > 0.7);
      }
      if (c.type === "cmp") { const d = V(n[1]) - V(n[0]); return s.on ? +(d > -1e-3) : +(d > 1e-3); }
      if (c.type === "ic555") {
        const g = V(n[0]), top = V(n[4]) - g;
        s.reset = V(n[3]) - g < 0.7 || V(n[7]) - g < 2;
        s.low = V(n[1]) - g < top / 2; s.high = V(n[5]) - g > top;
        return s.reset ? 0 : s.low ? 1 : s.high ? 0 : s.on;
      }
      const wide = p.sch ? 0.12 : 0.01;
      for (let k = 0; k < n.length - 1; k++) { const u = V(n[k]) / p.vdd; s.in[k] = s.in[k] ? u > 0.5 - wide : u > 0.5 + wide; }
      return +gates[c.type](s.in);
    }
    let calm = 0;
    // 每次只翻转一个，立即重新求解，直到全部稳定。触发器上电时因此总有确定的结果。
    function settle(h) {
      const most = calm > 0 ? 1 : 4 * logic.length + 8;
      if (calm > 0) calm--;
      for (let k = 0; k < most; k++) {
        const c = logic.find(c => want(c) !== store.get(c.id).on);
        if (!c) return;
        store.get(c.id).on ^= 1; fresh = true;
        const q = Math.max(h * 1e-6, 1e-12), y = newton(q, t, true);
        if (!y) return;
        commit(y, q, true);
      }
      // 自激的逻辑环改为每步翻转一次，避免在同一时刻反复计算。
      if (!calm) calm = 300;
    }
    const squares = parts.filter(c => c.type === "ac" && c.p.wave === "square");
    function step(h) {
      if (error) return false;
      const edge = squares.some(c => wave(c.p, t) !== wave(c.p, t + h));
      const first = fresh || edge || h !== sim.h;
      fresh = false; sim.h = h;
      if (size && !advance(h, first, 0)) { error = "这组元件的方程没有收敛"; return false; }
      if (!size) t += h;
      if (logic.length) settle(h);
      return true;
    }
    const sim = {
      step, store, pins, auto, h: 0, size,
      get t() { return t; }, get error() { return error; },
      volt: n => V(n), flow: id => flow.get(id),
      state: id => store.get(id),
      restart() { fresh = true; }
    };
    return sim;
  }
  return {build, wave, sensor, logical};
})();
if (typeof module !== "undefined") module.exports = circuitSim;

// 实验台的元件库。长度单位为一格，符号按一格 20 像素绘制，端点 0 在左侧或上方。
const benchParts = (() => {
  const two = [[-2, 0], [2, 0]];
  const lead = a => `<path d="M-40 0H${-a}M${a} 0H40"/>`;
  const arrow = (x, y, deg) => `<path class="solid" d="M5 0L-5 4.5V-4.5Z" transform="translate(${x} ${y}) rotate(${deg})"/>`;
  const R = ["r", "阻值", "Ω", 1e-3, 1e12], POS = 1e-3;
  const sine = {sine: "M-9 0C-6-11-3-11 0 0S6 11 9 0", square: "M-9 6V-6H0V6H9V-6", triangle: "M-9 0L-4.5-7L4.5 7L9 0"};
  // 发射极箭头，NPN 向外，PNP 向内。
  const transistor = y => () => `<circle cx="6" cy="0" r="22"/><path d="M-40 0H-5M20 ${-40 * y}V${-20 * y}L-5 ${-6 * y}M20 ${40 * y}V${20 * y}L-5 ${6 * y}"/><path class="bold" d="M-5-13V13"/>` +
    (y > 0 ? arrow(12, 15.5, 29) : arrow(4, -11, 151));
  const fet = y => () => `<path d="M-40 0H-9M-9-12V12M20 ${-40 * y}V${-10 * y}H-3M20 ${40 * y}V${10 * y}H-3"/><path class="bold" d="M-3-15V15"/>` +
    arrow(9, 10 * y, y > 0 ? 0 : 180);
  // 滑块字段写作 [键, 名称, 单位, 最小, 最大, 刻度]，sense 指明会随环境变化的量。
  const box = '<rect x="-20" y="-7" width="40" height="14"/>';
  const dots = (...ps) => ps.map(([x, y]) => `<circle class="solid" cx="${x}" cy="${y}" r="2.6"/>`).join("");
  const triangle = (c, g) => `<path d="M-60-20H-36M-60 20H-36M36 0H60M-36-39V39L36 0Z"/>${g(-27, -20, "−")}${g(-27, 20, "+")}${g(-6, 0, c.name)}`;
  const VDD = ["vdd", "高电平", "V", 1, 30];
  const gate = (name, mark, invert) => ({name, ref: "G", group: "集成电路", pins: [[-3, -1], [-3, 1], [3, 0]], body: [-2, -1, 2, 1], p: {vdd: 5, sch: 0}, fields: [VDD, ["sch", "输入", [[0, "普通"], [1, "施密特"]]]],
    draw: (c, g) => `<path d="M-60-20H-24M-60 20H-24M${invert ? 32 : 24} 0H60"/><rect x="-24" y="-32" width="48" height="64"/>${invert ? '<circle cx="28" r="4"/>' : ""}${g(0, c.p.sch ? -20 : -12, mark)}${c.p.sch ? '<path d="M-10 5H-2V-6H10M2-6V5H-4"/>' : ""}${g(0, 20, c.name, "", 1)}`});
  const contact = (x, g) => `<path d="M${x} 60V14M${x - 20}-60V-16M${x + 20}-60V-16"/>${dots([x, 14], [x - 20, -15], [x + 20, -15])}<path class="bold blade0" d="M${x} 14L${x - 17}-16"/><path class="bold blade1" d="M${x} 14L${x + 17}-16"/>${g(x - 29, -28, "闭", "", 1)}${g(x + 29, -28, "开", "", 1)}`;
  const coil = '<path d="M-40-60V-14M-40 60V14"/><rect x="-52" y="-14" width="24" height="28"/>';
  const list = {
    dc: {name: "直流电源", ref: "V", group: "电源", rot: 1, pins: two, p: {v: 5}, fields: [["v", "电压", "V", -1e4, 1e4]],
      draw: (c, g) => `${lead(4)}<path d="M-4-15V15"/><path class="bold" d="M4-7V7"/>${g(-14, -12, "+")}`, value: "v"},
    ac: {name: "信号源", ref: "Vs", group: "电源", rot: 1, pins: two, p: {wave: "sine", amp: 5, f: 1000, off: 0},
      fields: [["wave", "波形", [["sine", "正弦"], ["square", "方波"], ["triangle", "三角波"]]], ["amp", "幅度", "V", 0, 1e4], ["f", "频率", "Hz", POS, 1e8], ["off", "直流偏置", "V", -1e4, 1e4]],
      draw: (c, g) => `${lead(18)}<circle r="18"/>${g(0, 0, "", `<path d="${sine[c.p.wave]}"/>`)}${g(-27, -11, "+")}`, value: "f"},
    gnd: {name: "接地", ref: "GND", group: "电源", pins: [[0, 0]], body: [0, 1, 0, 1], p: {}, fields: [], draw: () => `<path d="M0 0V13M-13 13H13M-8 18H8M-3 23H3"/>`},
    res: {name: "电阻", ref: "R", group: "基本元件", pins: two, p: {r: 1000}, fields: [R], draw: () => `${lead(20)}<rect x="-20" y="-7" width="40" height="14"/>`, value: "r"},
    pot: {name: "电位器", ref: "RP", group: "基本元件", pins: [[-2, 0], [2, 0], [0, 2]], body: [-1, 0, 1, 1], p: {r: 10000, pos: 0.5}, fields: [R, ["pos", "滑片位置", "%", 0, 1, "lin"]],
      draw: () => `${lead(20)}<rect x="-20" y="-7" width="40" height="14"/><path d="M0 40V14"/>${arrow(0, 13, -90)}`, value: "r"},
    cap: {name: "电容", ref: "C", group: "基本元件", pins: two, p: {c: 1e-7}, fields: [["c", "电容量", "F", 1e-15, 10]], draw: () => `${lead(4)}<path class="bold" d="M-4-13V13M4-13V13"/>`, value: "c"},
    ind: {name: "电感", ref: "L", group: "基本元件", pins: two, p: {l: 0.01}, fields: [["l", "电感量", "H", 1e-9, 1e3]],
      draw: () => `${lead(24)}<path d="M-24 0a6 7 0 0 1 12 0a6 7 0 0 1 12 0a6 7 0 0 1 12 0a6 7 0 0 1 12 0"/>`, value: "l"},
    switch: {name: "开关", ref: "S", group: "基本元件", pins: two, p: {on: 0}, fields: [["on", "状态", [[0, "断开"], [1, "闭合"]]]],
      draw: c => `${lead(16)}<path class="bold" d="M-16 0L${c.p.on ? "16 0" : "12-15"}"/><circle class="solid" cx="-16" r="2.6"/><circle class="solid" cx="16" r="2.6"/>`},
    button: {name: "按钮", ref: "S", group: "基本元件", pins: two, p: {on: 0}, fields: [["on", "状态", [[0, "松开"], [1, "按住"]]]],
      draw: c => `${lead(13)}${dots([-13, 0], [13, 0])}<path class="bold" d="M-17 ${c.p.on ? -3 : -10}H17"/><path d="M0 ${c.p.on ? -3 : -10}V${c.p.on ? -14 : -21}M-6 ${c.p.on ? -14 : -21}H6"/>`},
    spdt: {name: "单刀双掷开关", ref: "K", group: "基本元件", pins: [[-2, 0], [2, -1], [2, 1]], body: [-1, -1, 1, 1], p: {on: 0}, fields: [["on", "接通", [[0, "触点 1"], [1, "触点 2"]]]],
      draw: (c, g) => `<path d="M-40 0H-14M40-20H14M40 20H14"/>${dots([-14, 0], [14, -20], [14, 20])}<path class="bold" d="M-14 0L12 ${c.p.on ? 18 : -18}"/>${g(26, -29, "1")}${g(26, 30, "2")}`},
    ldr: {name: "光敏电阻", ref: "Rg", group: "传感器", pins: two, sense: "lux", p: {r: 2e4, lux: 100}, fields: [["lux", "光照", "lx", 1, 1e4, "log"], ["r", "10 lx 时阻值", "Ω", 1, 1e9]],
      draw: () => `${lead(20)}${box}<path d="M-20-29L-9-14M-4-29L7-14"/>${arrow(-9, -14, 54)}${arrow(7, -14, 54)}`},
    ther: {name: "热敏电阻", ref: "Rt", group: "传感器", pins: two, sense: "t", p: {r: 1e4, t: 25, kind: "ntc"}, fields: [["t", "温度", "℃", -20, 120, "lin"], ["kind", "温度系数", [["ntc", "负"], ["ptc", "正"]]], ["r", "25 ℃ 时阻值", "Ω", 1, 1e9]],
      draw: (c, g) => `${lead(20)}${box}<path d="M-22 17H-14L14-17"/>${g(27, -15, c.p.kind === "ptc" ? "+t" : "−t")}`},
    hyg: {name: "湿敏电阻", ref: "Rh", group: "传感器", pins: two, sense: "h", p: {r: 3.1e4, h: 0.5, kind: "neg"}, fields: [["h", "相对湿度", "%", 0.1, 0.95, "lin"], ["kind", "湿度系数", [["neg", "负"], ["pos", "正"]]], ["r", "60% 时阻值", "Ω", 1, 1e9]],
      draw: (c, g) => `${lead(20)}${box}<path d="M-22 17H-14L14-17"/>${g(27, -15, c.p.kind === "pos" ? "+H" : "−H")}`},
    soil: {name: "土壤探头", ref: "Rs", group: "传感器", pins: two, sense: "h", p: {h: 0.3}, fields: [["h", "土壤湿度", "%", 0, 1, "lin"]],
      draw: () => '<path d="M-40 0H-10V17M10 17V0H40"/><path d="M-24 7H-15M-5 7H5M15 7H24M-20 14H-15M-4 14H4M15 14H20"/>'},
    reed: {name: "干簧管", ref: "KR", group: "传感器", pins: two, sense: "on", p: {on: 0}, fields: [["on", "磁铁", [[0, "远离"], [1, "靠近"]]]],
      draw: (c, g) => `${lead(25)}<rect x="-25" y="-9" width="50" height="18" rx="9"/><path class="bold" d="M-25 0H-14L5 ${c.p.on ? 0 : -4}M25 0H14L-5 ${c.p.on ? 0 : 4}"/>${c.p.on ? `<rect x="-16" y="-27" width="32" height="13"/><path d="M0-27V-14"/>${g(-8, -21, "N", "", 1)}${g(8, -21, "S", "", 1)}` : ""}`},
    tank: {name: "水箱与水位探头", ref: "T", group: "传感器", pins: [[2, -3], [0, -3], [-2, -3]], body: [-3, -2, 3, 3], sense: "level", p: {level: 0.5}, fields: [["level", "水位", "%", 0, 1, "lin"]],
      draw: (c, g) => `<rect class="water" x="-63" y="${60 - 80 * c.p.level}" width="126" height="${80 * c.p.level}"/><path d="M-64-24V60H64V-24M40-60V-20M0-60V-20M-40-60V-20"/><path class="bold" d="M40-20V-4M0-20V36M-40-20V54"/>${g(50, -34, "a")}${g(10, -34, "b")}${g(-50, -34, "c")}`},
    lamp: {name: "灯泡", ref: "H", group: "执行器件", pins: two, p: {v: 6, w: 0.5}, fields: [["v", "额定电压", "V", 0.1, 1e4], ["w", "额定功率", "W", 1e-4, 1e5]],
      draw: () => `<circle class="glow" r="27"/>${lead(15)}<circle r="15"/><path d="M-10.6-10.6L10.6 10.6M-10.6 10.6L10.6-10.6"/>`, value: "v"},
    diode: {name: "二极管", ref: "D", group: "半导体", pins: two, p: {vf: 0.7}, fields: [["vf", "10 mA 时压降", "V", 0.1, 1.2]], draw: () => `${lead(9)}<path class="solid" d="M-9-10V10L9 0Z"/><path class="bold" d="M9-11V11"/>`},
    led: {name: "发光二极管", ref: "LED", group: "半导体", pins: two, p: {vf: 1.8}, fields: [["vf", "颜色", [[1.8, "红 1.8 V"], [2, "黄 2.0 V"], [2.2, "绿 2.2 V"], [3, "蓝 3.0 V"]]]],
      draw: c => `<circle class="glow" data-led="${c.p.vf}" r="27"/>${lead(9)}<path d="M-9-10V10L9 0Z"/><path class="bold" d="M9-11V11"/><path d="M-3-13L4-23M6-11L13-21"/>${arrow(4, -23, -55)}${arrow(13, -21, -55)}`},
    zener: {name: "稳压管", ref: "DZ", group: "半导体", pins: two, p: {vz: 5.1}, fields: [["vz", "稳压值", "V", 1.5, 400]], draw: () => `${lead(9)}<path class="solid" d="M-9-10V10L9 0Z"/><path class="bold" d="M4-11H9V11H14"/>`, value: "vz"},
    relay: {name: "继电器", ref: "J", group: "执行器件", pins: [[-2, -3], [-2, 3], [2, 3], [3, -3], [1, -3]], body: [-3, -2, 3, 2], p: {v: 5, r: 125}, fields: [["v", "额定电压", "V", 1, 400], ["r", "线圈电阻", "Ω", 1, 1e6]],
      draw: (c, g) => `${coil}<path class="dash" d="M-28 0H31"/>${contact(40, g)}`},
    relay2: {name: "双触点继电器", ref: "J", group: "执行器件", pins: [[-2, -3], [-2, 3], [2, 3], [3, -3], [1, -3], [6, 3], [7, -3], [5, -3]], body: [-3, -2, 7, 2], p: {v: 5, r: 125}, fields: [["v", "额定电压", "V", 1, 400], ["r", "线圈电阻", "Ω", 1, 1e6]],
      draw: (c, g) => `${coil}<path class="dash" d="M-28 0H111"/>${contact(40, g)}${contact(120, g)}`},
    motor: {name: "直流电动机", ref: "M", group: "执行器件", pins: two, p: {v: 6, r: 60}, fields: [["v", "额定电压", "V", 0.5, 400], ["r", "等效电阻", "Ω", 0.1, 1e6]],
      draw: (c, g) => `${lead(18)}<circle r="18"/>${g(0, 0, "M")}<g class="rotor"><path d="M0-24A24 24 0 0 1 20.8-12"/>${arrow(20.8, -12, 62)}<path d="M0 24A24 24 0 0 1-20.8 12"/>${arrow(-20.8, 12, 242)}</g>`},
    buzzer: {name: "蜂鸣器", ref: "HA", group: "执行器件", pins: two, body: [-1, 0, 1, 1], p: {v: 5, r: 170}, fields: [["v", "额定电压", "V", 0.5, 400], ["r", "等效电阻", "Ω", 0.1, 1e6]],
      draw: () => '<path d="M-40 0H-8V8M8 8V0H40M-15 8H15A15 15 0 0 1-15 8Z"/><path class="sound" d="M-9 29A20 20 0 0 0 9 29M-13 35A27 27 0 0 0 13 35"/>'},
    heater: {name: "电热丝", ref: "EH", group: "执行器件", pins: two, p: {v: 12, w: 10}, fields: [["v", "额定电压", "V", 0.1, 1e4], ["w", "额定功率", "W", 1e-4, 1e5]],
      draw: () => `<rect class="glow" data-heat="1" x="-26" y="-13" width="52" height="26" rx="5"/>${lead(20)}${box}<path d="M-10-7V7M0-7V7M10-7V7"/>`},
    npn: {name: "NPN 三极管", ref: "Q", group: "半导体", pins: [[-2, 0], [1, -2], [1, 2]], body: [-1, -1, 1, 1], p: {beta: 100}, fields: [["beta", "放大系数 β", "", 1, 1e5]], draw: transistor(1)},
    pnp: {name: "PNP 三极管", ref: "Q", group: "半导体", pins: [[-2, 0], [1, 2], [1, -2]], body: [-1, -1, 1, 1], p: {beta: 100}, fields: [["beta", "放大系数 β", "", 1, 1e5]], draw: transistor(-1)},
    nmos: {name: "NMOS 管", ref: "M", group: "半导体", pins: [[-2, 0], [1, -2], [1, 2]], body: [-1, -1, 1, 1], p: {vth: 2, k: 0.002}, fields: [["vth", "开启电压", "V", 0.1, 50], ["k", "导电系数", "A/V²", 1e-7, 1e3]], draw: fet(1)},
    pmos: {name: "PMOS 管", ref: "M", group: "半导体", pins: [[-2, 0], [1, 2], [1, -2]], body: [-1, -1, 1, 1], p: {vth: 2, k: 0.002}, fields: [["vth", "开启电压（绝对值）", "V", 0.1, 50], ["k", "导电系数", "A/V²", 1e-7, 1e3]], draw: fet(-1)},
    opamp: {name: "运放", ref: "U", group: "集成电路", pins: [[-3, -1], [-3, 1], [3, 0]], body: [-2, -2, 2, 2], p: {sat: 12}, fields: [["sat", "输出限幅 ±", "V", 0.5, 1000]],
      draw: triangle},
    cmp: {name: "比较器", ref: "U", group: "集成电路", pins: [[-3, -1], [-3, 1], [3, 0]], body: [-2, -2, 2, 2], p: {out: "oc", vdd: 5}, fields: [["out", "输出", [["oc", "集电极开路"], ["pp", "直接输出"]]], ["vdd", "直接输出的高电平", "V", 1, 30]], draw: triangle},
    ic555: {name: "555 集成电路", ref: "IC", group: "集成电路", pins: [[-1, 4], [-4, 2], [4, 0], [-1, -4], [1, 4], [-4, 0], [-4, -2], [1, -4]], body: [-3, -3, 3, 3], p: {}, fields: [],
      icon: '<path d="M-24-28V-18M-8-28V-18M8-28V-18M24-28V-18M-24 28V18M-8 28V18M8 28V18M24 28V18"/><rect x="-34" y="-18" width="68" height="36"/><text class="glyph" y="5">555</text>',
      draw: (c, g) => `<path d="M-20 80V60M-80 40H-60M60 0H80M-20-80V-60M20 80V60M-80 0H-60M-80-40H-60M20-80V-60"/><rect x="-60" y="-60" width="120" height="120"/>${[[-20, 48, 1], [-49, 40, 2], [49, 0, 3], [-20, -48, 4], [20, 48, 5], [-49, 0, 6], [-49, -40, 7], [20, -48, 8]].map(([x, y, n]) => g(x, y, String(n))).join("")}${g(0, -9, "555")}${g(0, 11, c.name)}`},
    not: {name: "非门", ref: "G", group: "集成电路", pins: two, p: {vdd: 5, sch: 0}, fields: [VDD, ["sch", "输入", [[0, "普通"], [1, "施密特"]]]],
      draw: (c, g) => `<path d="M-40 0H-18M22 0H40"/><rect x="-18" y="-17" width="32" height="34"/><circle cx="18" r="4"/>${c.p.sch ? '<path d="M-11 6H-4V-6H8M0-6V6H-6"/>' : g(-2, 0, "1")}`},
    and: gate("与门", "&"), or: gate("或门", "≥1"), nand: gate("与非门", "&", 1), nor: gate("或非门", "≥1", 1), xor: gate("异或门", "=1"),
    volt: {name: "电压表", ref: "PV", group: "测量", rot: 1, pins: two, p: {}, fields: [], draw: (c, g) => `${lead(18)}<circle r="18"/>${g(0, 0, "V")}${g(-27, -11, "+")}`},
    amm: {name: "电流表", ref: "PA", group: "测量", pins: two, p: {}, fields: [], draw: (c, g) => `${lead(18)}<circle r="18"/>${g(0, 0, "A")}${g(-27, -11, "+")}`},
    probe: {name: "示波器探头", ref: "P", group: "测量", pins: [[0, 0]], body: [1, -1, 1, -1], p: {}, fields: [], draw: () => `<path d="M0 0L9-9"/><path class="solid" d="M6-12L12-6L27-21L21-27Z"/>`},
    node: {name: "接点", ref: "N", pins: [[0, 0]], p: {}, fields: [], draw: () => ""}
  };
  // 悬空也能正常工作的端点，不必提醒。
  Object.assign(list.relay, {free: [2, 3, 4]}); Object.assign(list.relay2, {free: [2, 3, 4, 5, 6, 7]});
  Object.assign(list.ic555, {free: [3, 4, 6]}); Object.assign(list.spdt, {free: [1, 2]}); Object.assign(list.tank, {free: [0, 1]});
  for (const [type, d] of Object.entries(list)) { d.type = type; d.body ||= type === "node" ? null : [-1, 0, 1, 0]; }

  const units = [[1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "μ"], [1e-9, "n"], [1e-12, "p"]];
  function format(v, unit, digits = 3) {
    if (!Number.isFinite(v)) return "—";
    if (unit === "") return String(+v.toPrecision(digits));
    const a = Math.abs(v);
    if (a < 1e-12 && !(unit === "F" && a)) return "0 " + unit;
    const [k, s] = units.find(u => a >= u[0] * 0.9995) || units.at(-1);
    return String(+(v / k).toPrecision(digits)).replace("-", "−") + " " + s + unit;
  }
  const powers = {G: 1e9, M: 1e6, k: 1e3, K: 1e3, m: 1e-3, u: 1e-6, "μ": 1e-6, "µ": 1e-6, n: 1e-9, p: 1e-12};
  // 接受 4.7k、100 nF、2.2u、1e-6 这类写法。
  function parse(text) {
    const m = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(meg)?\s*(\S?)/i.exec(String(text).replace("−", "-"));
    if (!m) return NaN;
    return Number(m[1]) * (m[2] ? 1e6 : powers[m[3]] || 1);
  }

  const ex = (title, lesson, parts, wires, scope, more) => ({title, lesson, parts, wires, scope, ...more});
  // 元件写作 [名称, 类型, x, y, 旋转, 参数]，导线写作「元件.端点-元件.端点」。
  const exam = (title, parts, wires, scope, about, more) => ({...ex(title, more?.lesson || "", parts, wires, scope, more), group: "技术选考", about});
  const OWN = "，电路为自行设计，不是原卷附图。";
  const examples = {
    divider: ex("分压与负载", "A03", [["V1", "dc", 0, 0, 1, {v: 12}], ["R1", "res", 5, -4, 1, {r: 1e3}], ["R2", "res", 5, 2, 1, {r: 2e3}], ["S1", "switch", 10, -2, 1], ["R3", "res", 10, 2, 1, {r: 2e3}], ["PV1", "volt", 15, 2, 1], ["GND1", "gnd", 0, 6, 0]],
      ["V1.0-R1.0", "R1.1-R2.0", "R1.1-S1.0", "R1.1-PV1.0", "R2.1-V1.1", "R3.1-R2.1", "PV1.1-R3.1", "V1.1-GND1.0"], ["PV1.v"]),
    rc: ex("电容充放电", "A04", [["Vs1", "ac", 0, 0, 1, {wave: "square", amp: 2.5, off: 2.5, f: 500}], ["R1", "res", 5, -2, 0, {r: 1e4}], ["C1", "cap", 10, 0, 1, {c: 1e-7}], ["GND1", "gnd", 0, 4, 0]],
      ["Vs1.0-R1.0", "R1.1-C1.0", "C1.1-Vs1.1", "Vs1.1-GND1.0"], ["Vs1.v", "C1.v", "R1.i"]),
    ring: ex("二阶电路的振铃", "A05", [["Vs1", "ac", 0, 0, 1, {wave: "square", amp: 2.5, off: 2.5, f: 500}], ["R1", "res", 5, -2, 0, {r: 47}], ["L1", "ind", 11, -2, 0, {l: 0.01}], ["C1", "cap", 16, 0, 1, {c: 1e-7}], ["GND1", "gnd", 0, 4, 0]],
      ["Vs1.0-R1.0", "R1.1-L1.0", "L1.1-C1.0", "C1.1-Vs1.1", "Vs1.1-GND1.0"], ["Vs1.v", "C1.v"], {rate: 5e-4}),
    led: ex("点亮发光二极管", "B02", [["V1", "dc", 0, 0, 1, {v: 5}], ["S1", "switch", 4, -2, 0, {on: 1}], ["R1", "res", 9, -2, 0, {r: 330}], ["LED1", "led", 13, 0, 1], ["PA1", "amm", 7, 2, 2], ["GND1", "gnd", 0, 5, 0]],
      ["V1.0-S1.0", "S1.1-R1.0", "R1.1-LED1.0", "LED1.1-PA1.0", "PA1.1-V1.1", "V1.1-GND1.0"], ["LED1.i"]),
    bridge: ex("桥式整流与滤波", "B02", [["Vs1", "ac", -3, 0, 1, {amp: 10, f: 50}], ["D1", "diode", 6, -3, 3], ["D2", "diode", 11, -3, 3], ["D3", "diode", 6, 3, 3], ["D4", "diode", 11, 3, 3], ["S1", "switch", 16, -3, 1, {on: 1}], ["C1", "cap", 16, 1, 1, {c: 1e-4}], ["R1", "res", 21, 0, 1, {r: 1e3}], ["GND1", "gnd", 16, 7, 0]],
      ["Vs1.0-D1.0", "D1.0-D3.1", "Vs1.1-D2.0", "D2.0-D4.1", "D1.1-D2.1", "D3.0-D4.0", "D2.1-S1.0", "S1.0-R1.0", "D4.0-C1.1", "C1.1-R1.1", "C1.1-GND1.0"], ["Vs1.v", "R1.v"]),
    amplifier: ex("共射放大器", "C02", [["Vs1", "ac", 0, 4, 1, {amp: 0.01, f: 1e3}], ["C1", "cap", 4, 0, 0, {c: 1e-6}], ["R1", "res", 8, -4, 1, {r: 47e3}], ["R2", "res", 8, 4, 1, {r: 1e4}], ["Q1", "npn", 13, 0, 0], ["R3", "res", 14, -5, 1, {r: 3300}], ["R4", "res", 14, 5, 1, {r: 1e3}], ["C2", "cap", 18, 5, 1, {c: 47e-6}], ["V1", "dc", 24, 0, 1, {v: 12}], ["P1", "probe", 18, -2, 0], ["GND1", "gnd", 14, 9, 0]],
      ["Vs1.0-C1.0", "C1.1-Q1.0", "R1.1-Q1.0", "R2.0-Q1.0", "R1.0-R3.0", "R3.0-V1.0", "R3.1-Q1.1", "P1.0-Q1.1", "Q1.2-R4.0", "C2.0-Q1.2", "R4.1-R2.1", "R2.1-Vs1.1", "R4.1-C2.1", "C2.1-V1.1", "R4.1-GND1.0"], ["P1.v"], {warm: 0.4}),
    inverting: ex("反相放大器", "E01", [["Vs1", "ac", -3, 2, 1, {amp: 1, f: 1e3}], ["R1", "res", 2, -1, 0, {r: 1e3}], ["R2", "res", 9, -5, 0, {r: 4700}], ["U1", "opamp", 9, 0, 0], ["GND1", "gnd", 5, 4, 0], ["GND2", "gnd", -3, 6, 0], ["P1", "probe", 15, 0, 0]],
      ["Vs1.0-R1.0", "R1.1-U1.0", "R2.0-U1.0", "R2.1-U1.2", "U1.1-GND1.0", "Vs1.1-GND2.0", "U1.2-P1.0"], ["Vs1.v", "P1.v"]),
    relaxation: ex("弛张振荡器", "E06", [["U1", "opamp", 9, 0, 0], ["R1", "res", 9, -5, 0, {r: 1e4}], ["C1", "cap", 2, 3, 1, {c: 1e-7}], ["R2", "res", 10, 5, 0, {r: 1e4}], ["R3", "res", 6, 8, 1, {r: 1e4}], ["GND1", "gnd", 2, 7, 0], ["GND2", "gnd", 6, 12, 0]],
      ["U1.2-R1.1", "R1.0-U1.0", "U1.0-C1.0", "C1.1-GND1.0", "U1.2-R2.1", "R2.0-U1.1", "R3.0-U1.1", "R3.1-GND2.0"], ["U1.v", "C1.v"]),
    cmos: ex("CMOS 反相器", "P14/A06", [["Vs1", "ac", 0, 3, 1, {wave: "square", amp: 2.5, off: 2.5, f: 1e3}], ["M1", "pmos", 8, -3, 0], ["M2", "nmos", 8, 3, 0], ["C1", "cap", 14, 3, 1, {c: 3e-8}], ["V1", "dc", 19, 0, 1, {v: 5}], ["GND1", "gnd", 9, 8, 0]],
      ["Vs1.0-M1.0", "Vs1.0-M2.0", "M1.1-M2.1", "M2.1-C1.0", "M1.2-V1.0", "M2.2-GND1.0", "M2.2-C1.1", "C1.1-V1.1", "Vs1.1-GND1.0"], ["Vs1.v", "C1.v"]),
    timer: exam("555 的内部电路", [["V1", "dc", -6, 0, 1, {v: 9}], ["R1", "res", 0, -7, 1, {r: 5e3}], ["R2", "res", 0, 0, 1, {r: 5e3}], ["R3", "res", 0, 7, 1, {r: 5e3}], ["U1", "cmp", 8, -3, 0, {out: "pp", vdd: 9}], ["U2", "cmp", 8, 4, 0, {out: "pp", vdd: 9}], ["G1", "nand", 17, -2, 0, {vdd: 9}], ["G2", "nand", 17, 5, 0, {vdd: 9}], ["R4", "res", 24, -2, 0, {r: 1e4}], ["Q1", "npn", 29, 1, 0], ["R5", "res", 30, -7, 1, {r: 1e4}], ["R6", "res", 34, -2, 0, {r: 47e3}], ["C1", "cap", 37, 4, 1, {c: 1e-5}], ["N1", "node", 37, -4, 0], ["R7", "res", 24, 5, 0, {r: 1e3}], ["LED1", "led", 26, 8, 1], ["GND1", "gnd", 0, 12, 0]],
      ["V1.0-R1.0", "R1.1-R2.0", "R2.1-R3.0", "R3.1-GND1.0", "V1.1-R3.1", "R1.1-U1.1", "R2.1-U2.0", "U1.2-G1.0", "U2.2-G2.1", "G1.2-G2.0", "G2.2-G1.1", "G1.2-R4.0", "R4.1-Q1.0", "R5.0-R1.0", "R5.1-Q1.1", "Q1.1-R6.0", "R6.1-C1.0", "C1.0-N1.0", "N1.0-U1.0", "U1.0-U2.1", "G2.2-R7.0", "R7.1-LED1.0", "LED1.1-R3.1", "Q1.2-LED1.1", "C1.1-LED1.1"], ["C1.v", "LED1.i"],
      "三只 5 kΩ 电阻分压，两个比较器分别对应 6 脚和 2 脚，两个与非门组成 RS 触发器，Q1 就是 7 脚的放电管。外接 R5、R6、C1 后成为多谐振荡器。", {rate: 1, lesson: "P14/D01"}),
    astable: exam("555 多谐振荡器", [["V1", "dc", -3, 0, 1, {v: 9}], ["R1", "res", 4, -6, 1, {r: 1e4}], ["R2", "res", 4, 0, 1, {r: 47e3}], ["C1", "cap", 4, 6, 1, {c: 1e-5}], ["IC1", "ic555", 12, 0, 0], ["C2", "cap", 13, 7, 1, {c: 1e-8}], ["R3", "res", 19, 0, 0, {r: 680}], ["LED1", "led", 22, 4, 1], ["GND1", "gnd", 11, 11, 0]],
      ["V1.0-R1.0", "R1.1-R2.0", "R2.1-C1.0", "R1.1-IC1.6", "R2.1-IC1.5", "IC1.5-IC1.1", "IC1.7-R1.0", "IC1.3-IC1.7", "IC1.4-C2.0", "IC1.2-R3.0", "R3.1-LED1.0", "IC1.0-GND1.0", "C2.1-GND1.0", "LED1.1-GND1.0", "C1.1-GND1.0", "V1.1-GND1.0"], ["C1.v", "IC1.v"],
      "电容在电源电压的三分之一与三分之二之间来回充放电。改 R1、R2 看周期和高低电平时间怎样变化。", {rate: 1, lesson: "P14/D01", chip: "IC1"}),
    corridor: exam("光控延时灯", [["V1", "dc", -4, 0, 1, {v: 9}], ["R2", "res", 2, -6, 1, {r: 1e4}], ["S1", "button", 2, 4, 1], ["R1", "res", 6, -6, 1, {r: 1e5}], ["C1", "cap", 6, 6, 1, {c: 2.2e-5}], ["IC1", "ic555", 14, 0, 0], ["R3", "res", 11, -9, 1, {r: 1e5}], ["Rg1", "ldr", 19, -6, 0, {lux: 1}], ["GND2", "gnd", 23, -5, 0], ["R4", "res", 21, 0, 0, {r: 680}], ["LED1", "led", 24, 4, 1], ["GND1", "gnd", 13, 9, 0]],
      ["V1.0-R2.0", "R2.0-R1.0", "R1.0-R3.0", "R2.1-S1.0", "S1.0-IC1.1", "R1.1-C1.0", "R1.1-IC1.5", "IC1.5-IC1.6", "R3.1-IC1.3", "R3.1-Rg1.0", "Rg1.1-GND2.0", "R3.0-IC1.7", "IC1.2-R4.0", "R4.1-LED1.0", "IC1.0-GND1.0", "LED1.1-GND1.0", "C1.1-GND1.0", "S1.1-C1.1", "V1.1-C1.1"], ["C1.v", "IC1.v"],
      "题材参照 2024 年 6 月选考的 555 光控定时模型" + OWN + "天黑时按一下 S1，灯亮约 2.4 秒。光照强时 4 脚为低电平，按下也不亮。", {rate: 1, chip: "IC1"}),
    level: exam("水位自动控制", [["V1", "dc", -8, 0, 1, {v: 6}], ["T1", "tank", 0, 0, 0, {level: 0.2}], ["R1", "res", 6, 6, 1, {r: 1e5}], ["R2", "res", 10, 6, 1, {r: 1e5}], ["IC1", "ic555", 17, 0, 0], ["R3", "res", 23, 0, 0, {r: 1e3}], ["Q1", "npn", 28, 0, 0], ["D1", "diode", 25, -7, 3], ["J1", "relay", 31, -7, 0, {v: 5, r: 125}], ["M1", "motor", 33, 1, 1], ["GND1", "gnd", 16, 10, 0]],
      ["V1.0-T1.2", "T1.1-R1.0", "R1.0-IC1.1", "T1.0-R2.0", "R2.0-IC1.5", "IC1.3-V1.0", "IC1.7-V1.0", "IC1.2-R3.0", "R3.1-Q1.0", "Q1.1-J1.1", "D1.0-J1.1", "D1.1-J1.0", "J1.0-IC1.7", "J1.3-J1.0", "J1.2-M1.0", "IC1.0-GND1.0", "R1.1-GND1.0", "R2.1-GND1.0", "V1.1-GND1.0", "Q1.2-GND1.0", "M1.1-GND1.0"], ["IC1.v", "M1.i"],
      "功能参照 2016 年 10 月选考第 17 题" + OWN + "拖动水位：低于 b 点水泵抽水，升到 a 点停止，回落到两点之间时保持原状。", {rate: 1, chip: "IC1"}),
    soil: exam("土壤湿度检测", [["V1", "dc", 0, 0, 1, {v: 5}], ["Rs1", "soil", 5, -5, 1, {h: 0.2}], ["R1", "res", 5, 4, 1, {r: 1e4}], ["R2", "res", 8, 0, 0, {r: 4700}], ["Q1", "npn", 13, 0, 0], ["R3", "res", 14, -8, 1, {r: 330}], ["LED2", "led", 14, -4, 1, {vf: 2.2}], ["R4", "res", 18, 0, 0, {r: 47e3}], ["Q2", "npn", 23, 0, 0], ["R5", "res", 24, -8, 1, {r: 1e3}], ["LED1", "led", 24, -4, 1], ["GND1", "gnd", 5, 8, 0]],
      ["V1.0-Rs1.0", "Rs1.1-R1.0", "R2.0-R1.0", "R2.1-Q1.0", "Rs1.0-R3.0", "R3.0-R5.0", "Q1.1-R4.0", "R4.1-Q2.0", "R1.1-GND1.0", "V1.1-R1.1", "Q1.2-R1.1", "Q2.2-R1.1"], ["Rs1.v"],
      "题材参照 2018 年 4 月选考第 13 题" + OWN + "土壤偏干时红灯 LED1 亮，浇水后 Q1 导通，绿灯 LED2 亮。", {rate: 1}),
    curtain: exam("窗帘自动控制", [["V1", "dc", -6, 0, 1, {v: 9}], ["Rg1", "ldr", 0, -5, 1, {lux: 100}], ["R1", "res", 0, 3, 1, {r: 4700}], ["R2", "res", 5, -8, 1, {r: 1e4}], ["R3", "res", 5, 0, 1, {r: 1e4}], ["R4", "res", 5, 8, 1, {r: 1e4}], ["U1", "cmp", 12, -3, 0], ["U2", "cmp", 12, 4, 0], ["R5", "res", 17, -8, 1, {r: 4700}], ["R6", "res", 20, 0, 0, {r: 1e4}], ["Q1", "npn", 25, 0, 0], ["D1", "diode", 22, -8, 3], ["J1", "relay2", 28, -8, 0, {v: 9, r: 360}], ["M1", "motor", 32, -2, 0, {v: 9}], ["GND1", "gnd", 5, 13, 0]],
      ["V1.0-Rg1.0", "Rg1.0-R2.0", "Rg1.1-R1.0", "R2.1-R3.0", "R3.1-R4.0", "R1.0-U1.0", "R1.0-U2.1", "R2.1-U1.1", "R3.1-U2.0", "U1.2-R5.1", "U2.2-R5.1", "R5.1-R6.0", "R5.0-R2.0", "R6.1-Q1.0", "Q1.1-J1.1", "D1.0-J1.1", "D1.1-J1.0", "J1.0-R5.0", "J1.3-J1.0", "J1.7-J1.3", "J1.2-M1.0", "J1.5-M1.1", "R4.1-GND1.0", "V1.1-R4.1", "R1.1-R4.1", "Q1.2-R4.1", "J1.4-Q1.2", "J1.6-J1.4"], ["Rg1.v", "M1.v"],
      "功能参照 2021 年 6 月选考第 17 题" + OWN + "光照在上下限之间时电动机正转开窗帘，过强或过暗时反转关窗帘。没有画自动停机部分。", {rate: 1}),
    thermostat: exam("温度上下限控制", [["V1", "dc", -4, 0, 1, {v: 6}], ["R1", "res", 2, -5, 1, {r: 4700}], ["Rt1", "ther", 2, 3, 1, {t: 40}], ["R2", "res", 10, -5, 1, {r: 1e4}], ["Rp1", "pot", 10, 2, 1, {r: 1e4, pos: 0.53}], ["Rp2", "pot", 10, 8, 1, {r: 5e3, pos: 0.47}], ["U1", "cmp", 17, -1, 0], ["R3", "res", 23, -6, 1, {r: 470}], ["VD1", "led", 23, 3, 1], ["R4", "res", 20, 8, 0, {r: 1e4}], ["VT1", "npn", 16, 8, 2, {}, 1], ["GND1", "gnd", 2, 12, 0]],
      ["V1.0-R1.0", "R1.0-R2.0", "R2.0-R3.0", "R1.1-Rt1.0", "Rt1.0-U1.1", "R2.1-Rp1.0", "R2.1-U1.0", "Rp1.1-Rp1.2", "Rp1.1-Rp2.0", "Rp2.1-Rp2.2", "VT1.1-Rp2.0", "U1.2-R3.1", "R3.1-VD1.0", "VD1.0-R4.1", "R4.0-VT1.0", "Rp2.1-GND1.0", "VT1.2-Rp2.1", "VD1.1-VT1.2", "Rt1.1-GND1.0", "V1.1-GND1.0"], ["Rt1.v", "VD1.i"],
      "功能参照 2024 年选考的温度控制实验电路" + OWN + "低于约 50 ℃ 时 VD1 亮，表示加热，高于约 60 ℃ 时熄灭。VT1 导通会改变比较器的参考电压，两个门限因此不同。", {rate: 1}),
    solar: exam("太阳能板跟光", [["V1", "dc", -6, 0, 1, {v: 9}], ["Rg1", "ldr", 0, -5, 1, {lux: 1000}], ["Rg2", "ldr", 0, 3, 1, {lux: 1000}], ["Rp1", "pot", 8, 3, 3, {r: 1e4, pos: 0.6}], ["U1", "cmp", 13, -2, 0, {}, 1], ["R1", "res", 16, -7, 1, {r: 4700}], ["R2", "res", 19, -2, 0, {r: 1e4}], ["Q1", "npn", 24, -2, 0], ["D1", "diode", 21, -9, 3], ["J1", "relay", 27, -9, 0, {v: 9, r: 360}], ["D2", "diode", 36, -9, 3], ["J2", "relay", 42, -9, 0, {v: 9, r: 360}], ["S1", "button", 40, 0, 1], ["M1", "motor", 32, -1, 0, {v: 9}], ["GND1", "gnd", 0, 10, 0]],
      ["V1.0-Rg1.0", "Rg1.1-Rg2.0", "Rg2.0-U1.1", "Rp1.1-Rg1.0", "Rp1.2-U1.0", "Rp1.0-Rg2.1", "U1.2-R1.1", "R1.1-R2.0", "R1.0-Rg1.0", "R2.1-Q1.0", "Q1.1-J1.1", "D1.0-J1.1", "D1.1-J1.0", "J1.0-R1.0", "J1.3-J1.0", "J1.2-M1.0", "D2.0-J2.1", "D2.1-J2.0", "J2.0-J1.3", "J2.1-S1.0", "J2.3-J2.0", "J2.2-M1.1", "Rg2.1-GND1.0", "V1.1-Rg2.1", "Q1.2-Rg2.1", "S1.1-Q1.2", "J1.4-S1.1", "J2.4-S1.1"], ["M1.v"],
      "功能参照 2025 年 1 月选考的太阳能板跟光电路" + OWN + "把 Rg1 的光照调得比 Rg2 强，电动机正转。按住 S1 反转复位。两组触点让电动机两端不会同时短接电源。", {rate: 1}),
    charger: exam("555 充电控制", [["V1", "dc", -2, 0, 1, {v: 9}], ["IC1", "ic555", 10, 0, 0], ["R1", "res", 17, 0, 0, {r: 220}], ["LED1", "led", 21, 0, 0], ["C1", "cap", 26, 4, 1, {c: 1e-3}], ["R2", "res", 31, 4, 1, {r: 2200}], ["GND1", "gnd", 9, 9, 0]],
      ["V1.0-IC1.3", "IC1.3-IC1.7", "IC1.2-R1.0", "LED1.1-C1.0", "C1.0-R2.0", "IC1.5-IC1.1", "C1.0-IC1.1", "IC1.0-GND1.0", "V1.1-GND1.0", "C1.1-GND1.0", "R2.1-C1.1"], ["C1.v", "LED1.i"],
      "题材参照 2021 年 1 月选考第 13 题，用 3 脚充电" + OWN + "用大电容 C1 代替电池。充到 6 V 停止，被 R2 放到 3 V 再充。", {rate: 1, chip: "IC1"}),
    nightlamp: exam("光控灯与自锁", [["V1", "dc", -4, 0, 1, {v: 9}], ["R1", "res", 2, -4, 1, {r: 22e3}], ["Rg1", "ldr", 2, 4, 1, {lux: 1}], ["Q1", "npn", 8, 0, 0], ["D1", "diode", 5, -7, 3], ["S1", "button", 9, -14, 1], ["J1", "relay2", 11, -7, 0, {v: 9, r: 360}], ["H1", "lamp", 22, -3, 1, {v: 9, w: 1}], ["GND1", "gnd", 2, 9, 0]],
      ["V1.0-R1.0", "R1.1-Rg1.0", "Rg1.0-Q1.0", "Q1.1-J1.1", "D1.0-J1.1", "D1.1-J1.0", "S1.1-J1.0", "S1.0-R1.0", "J1.3-S1.1", "J1.2-S1.0", "J1.5-S1.0", "J1.6-H1.0", "H1.1-Q1.2", "Q1.2-Rg1.1", "Rg1.1-GND1.0", "V1.1-Rg1.1"], ["H1.i"],
      "题材参照 2020 年 7 月选考第 13 题的光控灯" + OWN + "天黑时按一下 S1，继电器靠自己的触点保持吸合，灯一直亮。天亮后释放，再变暗也要重新按。", {rate: 1}),
    humidity: exam("湿度上下限控制", [["V1", "dc", -4, 0, 1, {v: 9}], ["Rh1", "hyg", 2, -6, 1, {h: 0.5}], ["R1", "res", 2, 0, 1, {r: 5100}], ["R2", "res", 2, 6, 1, {r: 72e3}], ["IC1", "ic555", 12, 0, 0], ["R3", "res", 19, 0, 0, {r: 680}], ["LED1", "led", 22, 4, 1], ["GND1", "gnd", 11, 11, 0]],
      ["V1.0-Rh1.0", "Rh1.1-R1.0", "R1.1-R2.0", "R1.0-IC1.1", "R1.1-IC1.5", "Rh1.0-IC1.3", "IC1.3-IC1.7", "IC1.2-R3.0", "R3.1-LED1.0", "IC1.0-GND1.0", "LED1.1-GND1.0", "R2.1-GND1.0", "V1.1-R2.1"], ["R2.v", "LED1.i"],
      "常见的 555 湿度控制题型。湿度低于 40% 时 LED1 亮，表示加湿，高于 60% 时停止。两个门限分别由 2 脚和 6 脚检测。", {rate: 1, chip: "IC1"}),
    latch: exam("与非门 RS 触发器", [["V1", "dc", -4, 0, 1, {v: 5}], ["R1", "res", 5, -8, 1, {r: 1e4}], ["S1", "button", 5, -1, 1], ["R2", "res", 1, -8, 1, {r: 1e4}], ["S2", "button", 1, 9, 1], ["G1", "nand", 12, -3, 0], ["G2", "nand", 12, 4, 0], ["R3", "res", 20, -3, 0, {r: 330}], ["LED1", "led", 28, 0, 1, {vf: 2.2}], ["R4", "res", 20, 4, 0, {r: 330}], ["LED2", "led", 23, 7, 1], ["GND1", "gnd", 5, 13, 0]],
      ["V1.0-R2.0", "R2.0-R1.0", "R1.1-S1.0", "S1.0-G1.0", "R2.1-S2.0", "S2.0-G2.1", "G1.2-G2.0", "G2.2-G1.1", "G1.2-R3.0", "G2.2-R4.0", "R3.1-LED1.0", "R4.1-LED2.0", "S2.1-GND1.0", "S1.1-GND1.0", "V1.1-GND1.0", "LED2.1-GND1.0", "LED1.1-LED2.1"], [],
      "低电平有效。按 S1 绿灯亮，松开后保持，按 S2 换成红灯。两个按钮不要同时按。", {rate: 1, lesson: "P14/C01"}),
    flyback: exam("继电器与续流二极管", [["V1", "dc", -7, 0, 1, {v: 5}], ["S1", "button", -1, 2, 0], ["R1", "res", 3, 2, 0, {r: 1e3}], ["Q1", "npn", 8, 2, 0], ["J1", "relay", 11, -5, 0], ["D1", "diode", 5, -8, 3], ["S2", "switch", 5, -4, 1, {on: 1}], ["LED1", "led", 13, 7, 1], ["R2", "res", 13, 1, 1, {r: 330}], ["GND1", "gnd", -7, 11, 0]],
      ["V1.0-S1.0", "R1.1-Q1.0", "Q1.1-J1.1", "S2.1-J1.1", "D1.1-J1.0", "J1.0-V1.0", "J1.3-J1.0", "J1.2-R2.0", "R2.1-LED1.0", "LED1.1-V1.1", "Q1.2-V1.1", "V1.1-GND1.0"], ["Q1.v", "J1.i"],
      "三极管断开时线圈会产生很高的反向电压，D1 给线圈电流留出通路。断开 S2，再按一下 S1 松开，下方会提示三极管承受的电压。", {rate: 0.05}),
    vote: exam("三人表决电路", [["V1", "dc", -4, 0, 1, {v: 5}], ["K1", "spdt", 4, -8, 2, {on: 1}], ["K2", "spdt", 4, -1, 2], ["K3", "spdt", 4, 6, 2], ["G1", "and", 14, -8, 0], ["G2", "and", 14, -1, 0], ["G3", "and", 14, 6, 0], ["G4", "or", 22, -4, 0], ["G5", "or", 29, 0, 0], ["R1", "res", 35, 0, 0, {r: 330}], ["LED1", "led", 38, 4, 1, {vf: 2.2}], ["GND1", "gnd", 0, 12, 0]],
      ["V1.0-K1.2", "K1.2-K2.2", "K2.2-K3.2", "V1.1-K1.1", "K1.1-K2.1", "K2.1-K3.1", "K3.1-GND1.0", "K1.0-G1.0", "K2.0-G1.1", "K1.0-G2.0", "K3.0-G2.1", "K2.0-G3.0", "K3.0-G3.1", "G1.2-G4.0", "G2.2-G4.1", "G4.2-G5.0", "G3.2-G5.1", "G5.2-R1.0", "R1.1-LED1.0", "LED1.1-GND1.0"], [],
      "点 K1、K2、K3 换挡，上挡为 1，下挡为 0。有两个以上为 1 时灯亮。", {rate: 1, lesson: "P14/A04"})
  };
  return {list, format, parse, examples};
})();
if (typeof module !== "undefined") module.exports = benchParts;

// 实验台的连线。把元件端点和导线归并成节点，并在网格上为导线寻路。
const benchWiring = (() => {
  const {list} = benchParts;
  const turn = (c, [x, y]) => {
    if (c.m) y = -y;
    for (let k = 0; k < (c.rot & 3); k++) [x, y] = [-y, x];
    return [x, y];
  };
  const pinsOf = c => list[c.type].pins.map(p => { const [x, y] = turn(c, p); return [c.x + x, c.y + y]; });
  function bodyOf(c) {
    const b = list[c.type].body;
    if (!b) return null;
    const [x, y] = turn(c, [b[0], b[1]]), [u, v] = turn(c, [b[2], b[3]]);
    return [c.x + Math.min(x, u), c.y + Math.min(y, v), c.x + Math.max(x, u), c.y + Math.max(y, v)];
  }
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

  function analyse(doc) {
    const pins = [], index = new Map(), root = [];
    const find = a => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; };
    const at = new Map();
    for (const c of doc.parts) pinsOf(c).forEach(([x, y], k) => {
      const n = pins.length, key = x + "," + y;
      pins.push({c, k, x, y, wires: 0}); root.push(n); index.set(c.id + "." + k, n);
      if (at.has(key)) root[find(n)] = find(at.get(key)); else at.set(key, n);
    });
    const wires = doc.wires.map(w => {
      const a = index.get(w.a.join(".")), b = index.get(w.b.join("."));
      pins[a].wires++; pins[b].wires++;
      root[find(a)] = find(b);
      return {w, a, b};
    });
    const number = new Map();
    pins.forEach((p, n) => { const r = find(n); if (!number.has(r)) number.set(r, number.size); p.net = number.get(r); });
    const paths = route(doc, pins, wires);
    return {pins, index, count: number.size, paths, ...trace(pins, wires, paths)};
  }

  function route(doc, pins, wires) {
    const paths = new Map();
    if (!pins.length) return paths;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pins) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    x0 -= 6; y0 -= 6; x1 += 6; y1 += 6;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, cells = w * h, cell = (x, y) => (y - y0) * w + x - x0;
    const body = new Uint8Array(cells), pinNet = new Int32Array(cells), across = new Int32Array(cells), down = new Int32Array(cells);
    for (const c of doc.parts) {
      const b = bodyOf(c);
      if (b) for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) body[cell(x, y)] = 1;
    }
    for (const p of pins) pinNet[cell(p.x, p.y)] = p.net + 1;
    const cost = new Float64Array(cells * 4), from = new Int32Array(cells * 4);
    for (const {w: wire, a, b} of wires) {
      const A = pins[a], B = pins[b], net = A.net + 1, start = cell(A.x, A.y), goal = cell(B.x, B.y);
      if (start === goal) { paths.set(wire.id, [[A.x, A.y]]); continue; }
      cost.fill(Infinity); from.fill(-1);
      const heap = [];
      const push = (f, s) => {
        let i = heap.length; heap.push([f, s]);
        while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
      };
      const pop = () => {
        const top = heap[0], last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          for (let i = 0; ;) {
            let j = 2 * i + 1;
            if (j >= heap.length) break;
            if (j + 1 < heap.length && heap[j + 1][0] < heap[j][0]) j++;
            if (heap[i][0] <= heap[j][0]) break;
            [heap[i], heap[j]] = [heap[j], heap[i]]; i = j;
          }
        }
        return top;
      };
      const far = c => 0.9 * (Math.abs(c % w + x0 - B.x) + Math.abs(Math.floor(c / w) + y0 - B.y));
      for (let d = 0; d < 4; d++) { cost[start * 4 + d] = 0; push(far(start), start * 4 + d); }
      let end = -1;
      while (heap.length) {
        const [f, s] = pop(), c = s >> 2, d = s & 3;
        if (f > cost[s] + far(c) + 1e-9) continue;
        if (c === goal) { end = s; break; }
        const cx = c % w, cy = Math.floor(c / w);
        for (let e = 0; e < 4; e++) {
          if (e === (d + 2) % 4 && c !== start) continue;
          const nx = cx + DX[e], ny = cy + DY[e];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx;
          if (n !== goal && (body[n] || (pinNet[n] && pinNet[n] !== net))) continue;
          const flat = e % 2 === 0, along = flat ? across : down, over = flat ? down : across;
          const shared = along[n] === net && along[c] === net;
          let g = cost[s] + (shared ? 0.5 : 1);
          if (e !== d && c !== start) g += 3 + ((across[c] && across[c] !== net) || (down[c] && down[c] !== net) ? 40 : 0);
          if (along[n] && along[n] !== net) g += 40;
          if (over[n] && over[n] !== net) g += 2;
          const k = n * 4 + e;
          if (g < cost[k]) { cost[k] = g; from[k] = s; push(g + far(n), k); }
        }
      }
      let pts = [];
      if (end < 0) {
        // 没有通路时画一条直角线，保持连接可见。
        for (let x = A.x; x !== B.x; x += Math.sign(B.x - A.x)) pts.push([x, A.y]);
        for (let y = A.y; y !== B.y; y += Math.sign(B.y - A.y)) pts.push([B.x, y]);
        pts.push([B.x, B.y]);
      } else {
        for (let s = end; s >= 0; s = from[s]) pts.push([(s >> 2) % w + x0, Math.floor((s >> 2) / w) + y0]);
        pts.reverse();
      }
      for (let k = 1; k < pts.length; k++) {
        const line = pts[k][1] === pts[k - 1][1] ? across : down;
        line[cell(...pts[k - 1])] = line[cell(...pts[k])] = net;
      }
      paths.set(wire.id, pts);
    }
    return paths;
  }

  // 同一节点的导线可以重叠，合并成不分叉的线段，再按线长分配电流。
  function trace(pins, wires, paths) {
    const graph = new Map(), key = (net, [x, y]) => net + "|" + x + "," + y;
    const vertex = (net, p) => { const k = key(net, p); if (!graph.has(k)) graph.set(k, {net, p, next: new Set(), pins: []}); return graph.get(k); };
    pins.forEach((p, n) => vertex(p.net, [p.x, p.y]).pins.push(n));
    for (const {w, a} of wires) {
      const pts = paths.get(w.id), net = pins[a].net;
      for (let k = 1; k < pts.length; k++) { const u = vertex(net, pts[k - 1]), v = vertex(net, pts[k]); u.next.add(v); v.next.add(u); }
    }
    const ends = [...graph.values()].filter(v => v.pins.length || v.next.size !== 2);
    ends.forEach((v, i) => v.i = i);
    const runs = [], groups = new Map(), dots = [];
    for (const v of ends) {
      const real = v.pins.filter(n => pins[n].c.type !== "node").length;
      if (v.next.size + real > 2 || v.pins.length > 1) dots.push(v.p);
      for (const first of v.next) {
        const pts = [v.p]; let prev = v, at = first;
        while (at.i === undefined) { pts.push(at.p); const n = [...at.next].find(q => q !== prev); prev = at; at = n; }
        pts.push(at.p);
        if (at.i > v.i || (at === v && first.i === undefined && key(0, first.p) < key(0, prev.p))) runs.push({a: v, b: at, pts, net: v.net});
      }
    }
    for (const r of runs) { if (!groups.has(r.net)) groups.set(r.net, []); groups.get(r.net).push(r); }
    for (const rs of groups.values()) {
      const vs = [...new Set(rs.flatMap(r => [r.a, r.b]))], n = vs.length - 1;
      vs.forEach((v, i) => v.g = i);
      const L = Array.from({length: n}, (_, i) => Array.from({length: 2 * n}, (_, j) => +(j === n + i)));
      for (const r of rs) {
        const g = 1 / (r.pts.length - 1), a = r.a.g, b = r.b.g;
        if (a === b) continue;
        if (a < n) L[a][a] += g; if (b < n) L[b][b] += g;
        if (a < n && b < n) { L[a][b] -= g; L[b][a] -= g; }
      }
      for (let k = 0; k < n; k++) {
        const d = L[k][k];
        for (let c = k; c < 2 * n; c++) L[k][c] /= d;
        for (let q = 0; q < n; q++) if (q !== k && L[q][k]) { const m = L[q][k]; for (let c = k; c < 2 * n; c++) L[q][c] -= m * L[k][c]; }
      }
      rs.ground = vs.findIndex(v => v.pins.some(n => pins[n].c.type === "gnd"));
      rs.vs = vs; rs.inv = L.map(r => r.slice(n));
    }
    // flow(元件, 端点) 为流入元件的电流，返回每段从 a 到 b 的电流。
    function currents(flow) {
      for (const rs of groups.values()) {
        const inj = rs.vs.map(v => -v.pins.reduce((s, n) => s + flow(pins[n].c, pins[n].k), 0));
        // 余下的电流经接地符号流走。
        if (rs.ground >= 0) inj[rs.ground] -= inj.reduce((s, i) => s + i, 0);
        const u = rs.inv.map(row => row.reduce((s, g, k) => s + g * inj[k], 0));
        u.push(0);
        for (const r of rs) r.i = (u[r.a.g] - u[r.b.g]) / (r.pts.length - 1);
      }
    }
    return {runs, dots, currents};
  }
  const corners = pts => pts.filter((p, k) => !k || k === pts.length - 1 || (pts[k - 1][0] !== pts[k + 1][0] && pts[k - 1][1] !== pts[k + 1][1]));
  const line = pts => corners(pts).map(([x, y], k) => (k ? "L" : "M") + x * 20 + " " + y * 20).join("");
  return {analyse, pinsOf, bodyOf, line};
})();
if (typeof module !== "undefined") module.exports = benchWiring;

// 555 内部电路图。随仿真更新各点电压、逻辑状态和功能表当前行。
const benchChip = (() => {
  const wire = (d, key = "") => `<path class="w"${key ? ` data-w="${key}"` : ""} d="${d}"/>`;
  const text = (x, y, s, anchor = "middle", more = "") => `<text x="${x}" y="${y}" text-anchor="${anchor}"${more}>${s}</text>`;
  const pin = (n, x, y, side, name) => `<circle class="pin" cx="${x}" cy="${y}" r="12"/>${text(x, y + 5, n)}${text(side < 0 ? x - 18 : x + 18, y - 3, name, side < 0 ? "end" : "start")}${text(side < 0 ? x - 18 : x + 18, y + 15, "", side < 0 ? "end" : "start", ` class="val" data-v="${n}"`)}`;
  const resistor = (x, y) => `<rect class="el" x="${x - 8}" y="${y}" width="16" height="36"/>${text(x - 14, y + 23, "5 kΩ", "end")}`;
  const comparator = (x, y, name) => `<path class="el" d="M${x} ${y - 34}V${y + 34}L${x + 62} ${y}Z"/>${text(x + 30, y + 5, name)}`;
  const nand = (x, y) => `<rect class="el" x="${x}" y="${y - 30}" width="44" height="60"/><circle class="el" cx="${x + 49}" cy="${y}" r="5"/>${text(x + 22, y + 6, "&amp;")}`;
  const dot = (x, y) => `<circle class="joint" cx="${x}" cy="${y}" r="3.5"/>`;
  const figure = `<svg viewBox="0 0 800 400" role="img" aria-label="555 内部电路，由三只电阻、两个比较器、RS 触发器、输出级和放电管组成">
    ${wire("M200 32V50M200 86V168M200 204V242M200 278V372")}${resistor(200, 50)}${resistor(200, 168)}${resistor(200, 242)}
    ${wire("M200 116H290")}${wire("M112 116H200")}${wire("M200 222H256V256H290")}${dot(200, 116)}${dot(200, 222)}
    ${wire("M112 160H256V148H290")}${wire("M112 290H290")}
    ${comparator(290, 132, "C1")}${comparator(290, 273, "C2")}
    ${text(298, 121, "+")}${text(298, 153, "−")}${text(298, 261, "−")}${text(298, 295, "+")}
    ${wire("M352 132H440", "r")}${wire("M352 273H440", "s")}
    ${nand(440, 148)}${nand(440, 257)}
    ${wire("M494 148H560", "nq")}${wire("M494 257H690", "q")}
    ${wire("M530 148V190L424 214V241H440", "nq")}${wire("M544 257V214L424 190V164H440", "q")}${dot(530, 148)}${dot(544, 257)}
    ${wire("M462 32V118", "reset")}
    <path class="el" d="M590 235V279L628 257Z"/>
    ${wire("M560 148H590", "nq")}<path class="el bold" d="M590 130V166"/><path class="el" d="M590 142L616 124M590 154L616 172"/><path class="solid" d="M616 172L604 169L609 160Z"/>
    ${wire("M616 124V104H690")}${wire("M616 172V194")}<path class="el" d="M604 194H628M609 200H623"/>
    <g class="tube" data-t><circle cx="604" cy="148" r="33"/></g>
    ${text(604, 226, "放电管", "middle", ' class="val" data-t-text')}
    ${text(394, 124, "R", "middle", ' class="low"')}${text(394, 265, "S", "middle", ' class="low"')}${text(394, 152, "", "middle", ' class="bit" data-b="r"')}${text(394, 293, "", "middle", ' class="bit" data-b="s"')}
    ${text(512, 140, "", "middle", ' class="bit" data-b="nq"')}${text(512, 249, "", "middle", ' class="bit" data-b="q"')}
    ${text(214, 216, "", "start", ' class="val" data-v="half"')}
    ${pin(8, 200, 20, 1, "电源")}${pin(4, 462, 20, 1, "复位")}${pin(5, 100, 116, -1, "控制")}${pin(6, 100, 160, -1, "阈值")}${pin(2, 100, 290, -1, "触发")}${pin(1, 200, 384, 1, "接地")}${pin(3, 702, 257, 1, "输出")}${pin(7, 702, 104, 1, "放电")}
  </svg>`;
  const rows = [["低", "任意", "任意", "低", "导通"], ["高", "任意", "低于 ⅓", "高", "截止"], ["高", "高于 ⅔", "高于 ⅓", "低", "导通"], ["高", "低于 ⅔", "高于 ⅓", "保持", "保持"]];
  const html = name => `<div class="chipHead"><h2>${name} 内部电路</h2><button type="button" data-do="chip" aria-label="收起内部电路">收起</button></div>
    <div class="chipBody"><div class="chipView" tabindex="0" role="group" aria-label="内部电路图，可左右滚动">${figure}</div>
    <div class="chipTable"><table><thead><tr><th>4 脚</th><th>6 脚</th><th>2 脚</th><th>3 脚</th><th>7 脚对地</th></tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <p>⅓、⅔ 指电源电压的分数。5 脚外接电压时，6 脚门限等于 5 脚电压，2 脚门限是它的一半。</p></div></div>`;
  // volt(n) 为第 n 脚对地电位。
  function update(root, volt, state, format) {
    const v = n => { const u = volt(n) - volt(1); return Math.abs(u) < 1e-4 ? 0 : u; }, half = v(5) / 2, on = !!state.on;
    const bit = {r: !state.high, s: !state.low, q: on, nq: !on, reset: !state.reset};
    // 4 脚复位时两个门的输出由复位端决定，2、6 脚同时有效时输出取 2 脚。
    for (const el of root.querySelectorAll("[data-w]")) el.classList.toggle("hi", bit[el.dataset.w]);
    for (const el of root.querySelectorAll("[data-b]")) el.textContent = +bit[el.dataset.b];
    for (const el of root.querySelectorAll("[data-v]")) el.textContent = el.dataset.v === "1" ? "0 V" : format(el.dataset.v === "half" ? half : v(+el.dataset.v), "V");
    root.querySelector("[data-t]").classList.toggle("hi", !on);
    root.querySelector("[data-t-text]").textContent = on ? "放电管截止" : "放电管导通";
    const row = state.reset ? 0 : state.low ? 1 : state.high ? 2 : 3;
    root.querySelectorAll("tbody tr").forEach((tr, k) => { if (k === row) tr.setAttribute("aria-current", "true"); else tr.removeAttribute("aria-current"); });
  }
  return {html, update};
})();

// 电路实验台。页面地址 #bench，示例地址 #bench/名称。
function circuitBench({C, toast, esc}) {
  const {list, format, parse, examples} = benchParts, {analyse, pinsOf, bodyOf, line} = benchWiring;
  const KEY = "prismind." + C.id + ".bench.v1", U = 20, SPAN = 5;
  const RATES = [1, ...[1, 2, 3, 4, 5, 6].flatMap(n => [5, 2, 1].map(m => Number(m + "e-" + n)))];
  const icon = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true"${extra}><path d="${d}"/></svg>`;

  // —— 电路数据 ——
  function expand(key) {
    const e = examples[key], ids = new Map();
    const parts = e.parts.map(([name, type, x, y, rot, p, m], k) => {
      ids.set(name, "c" + (k + 1));
      return {id: "c" + (k + 1), type, name, x, y, rot, m: m || 0, p: {...list[type].p, ...p}};
    });
    const pin = s => { const [n, k] = s.split("."); return [ids.get(n), Number(k)]; };
    return {v: 1, parts, wires: e.wires.map((w, k) => ({id: "w" + (k + 1), a: pin(w.split("-")[0]), b: pin(w.split("-")[1])})),
      scope: e.scope.map((s, slot) => ({id: ids.get(s.split(".")[0]), key: s.split(".")[1], slot})), rate: e.rate || "auto", chip: ids.get(e.chip) || ""};
  }
  const blank = () => ({v: 1, parts: [], wires: [], scope: [], rate: "auto", chip: ""});
  // 导入的文件和旧存档都先核对，只取认识的字段。
  function clean(raw) {
    if (!raw || !Array.isArray(raw.parts) || !Array.isArray(raw.wires) || raw.parts.length > 400 || raw.wires.length > 800) return null;
    const doc = blank(), ids = new Map(), seen = new Set();
    for (const c of raw.parts) {
      const d = Object.hasOwn(list, c?.type) && list[c.type];
      if (!d || !/^c\d{1,9}$/.test(c.id) || ids.has(c.id) || ![c.x, c.y].every(n => Number.isInteger(n) && Math.abs(n) < 500)) return null;
      const p = {...d.p};
      for (const [key, , unit, min, max] of d.fields) {
        const v = c.p?.[key];
        if (v === undefined) continue;
        if (Array.isArray(unit)) { if (unit.some(o => o[0] === v)) p[key] = v; }
        else if (Number.isFinite(v) && v >= (min ?? 0) && v <= (max ?? 1)) p[key] = v;
      }
      const part = {id: c.id, type: c.type, name: String(c.name || d.ref).slice(0, 12), x: c.x, y: c.y, rot: c.rot & 3, m: c.m ? 1 : 0, p};
      ids.set(c.id, part); doc.parts.push(part);
    }
    const good = e => Array.isArray(e) && ids.has(e[0]) && Number.isInteger(e[1]) && e[1] >= 0 && e[1] < list[ids.get(e[0]).type].pins.length;
    for (const w of raw.wires) {
      if (!/^w\d{1,9}$/.test(w?.id) || seen.has(w.id) || !good(w.a) || !good(w.b)) return null;
      seen.add(w.id); doc.wires.push({id: w.id, a: [w.a[0], w.a[1]], b: [w.b[0], w.b[1]]});
    }
    for (const s of Array.isArray(raw.scope) ? raw.scope : [])
      if (ids.has(s?.id) && /^(v|i|ube|ugs|v2|v6)$/.test(s.key) && Number.isInteger(s.slot) && s.slot >= 0 && s.slot < 4 && !doc.scope.some(t => t.slot === s.slot)) doc.scope.push({id: s.id, key: s.key, slot: s.slot});
    if (raw.rate > 0 && raw.rate <= 1) doc.rate = raw.rate;
    if (ids.get(raw.chip)?.type === "ic555") doc.chip = raw.chip;
    return doc;
  }

  // 每种元件可读的量，第四项为 1 的可以送入示波器。
  function readings(c, sim, net) {
    const n = k => sim.volt(net(c, k)), i = sim.flow(c.id) || [], d = (a, b) => n(a) - n(b);
    switch (c.type) {
      case "gnd": case "node": return [];
      case "probe": return [["v", "对地电压", "V", 1, n(0)]];
      case "volt": return [["v", "读数", "V", 1, d(0, 1)]];
      case "amm": return [["i", "读数", "A", 1, i[0]]];
      case "dc": case "ac": return [["v", "端电压", "V", 1, d(0, 1)], ["i", "输出电流", "A", 1, -i[0]], ["w", "输出功率", "W", 0, -i[0] * d(0, 1)]];
      case "npn": case "pnp": return [["v", "集射电压", "V", 1, d(1, 2)], ["ube", "基射电压", "V", 1, d(0, 2)], ["i", "集电极电流", "A", 1, i[1]], ["ib", "基极电流", "A", 0, i[0]]];
      case "nmos": case "pmos": return [["v", "漏源电压", "V", 1, d(1, 2)], ["ugs", "栅源电压", "V", 1, d(0, 2)], ["i", "漏极电流", "A", 1, i[1]]];
      case "opamp": return [["v", "输出电压", "V", 1, n(2)], ["i", "输出电流", "A", 1, -i[2]], ["d", "输入差", "V", 0, d(1, 0)]];
      case "cmp": return [["v", "输出电压", "V", 1, n(2)], ["d", "V+ 减 V−", "V", 0, d(1, 0)]];
      case "ic555": return [["v", "3 脚输出", "V", 1, d(2, 0)], ["v6", "6 脚电压", "V", 1, d(5, 0)], ["v2", "2 脚电压", "V", 1, d(1, 0)], ["i", "输出电流", "A", 1, -i[2]]];
      case "not": case "and": case "or": case "nand": case "nor": case "xor": return [["v", "输出电压", "V", 1, n(c.type === "not" ? 1 : 2)]];
      case "relay": case "relay2": return [["v", "线圈电压", "V", 1, d(0, 1)], ["i", "线圈电流", "A", 1, i[0]]];
      case "tank": return [["va", "a 端电位", "V", 0, n(0)], ["vb", "b 端电位", "V", 0, n(1)]];
      case "spdt": return [["i", "电流", "A", 1, i[0]]];
      case "pot": return [["v", "两端电压", "V", 1, d(0, 1)], ["s", "滑片对右端", "V", 0, d(2, 1)], ["i", "电流", "A", 1, i[0]]];
      default: return [["v", "电压", "V", 1, d(0, 1)], ["i", "电流", "A", 1, i[0]], ["w", "功率", "W", 0, i[0] * d(0, 1)]];
    }
  }
  const sensed = type => ["ldr", "ther", "hyg", "soil"].includes(type);
  // 滑块的位置取 0 到 1000，光照按对数刻度。
  const slide = ([, , , min, max, scale], v) => Math.round(1000 * (scale === "log" ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min)));
  const unslide = ([, , unit, min, max, scale], k) => {
    const v = scale === "log" ? min * (max / min) ** (k / 1000) : min + (max - min) * k / 1000;
    return unit === "%" ? Math.round(v * 100) / 100 : unit === "℃" ? Math.round(v * 2) / 2 : +v.toPrecision(2);
  };
  const shown = ([, , unit], v) => unit === "%" ? Math.round(v * 100) + "%" : String(v).replace("-", "−") + " " + unit;
  const envField = c => list[c.type].fields.find(f => f[0] === list[c.type].sense);
  function valueText(c) {
    if (sensed(c.type)) return format(circuitSim.sensor(c.type, c.p), "Ω", 2);
    const d = list[c.type], f = d.fields.find(f => f[0] === d.value);
    if (!f) return "";
    if (c.type === "ac") return format(c.p.amp, "V") + " " + format(c.p.f, "Hz");
    return format(c.p[f[0]], f[2]);
  }
  function symbol(c) {
    const inverse = `${c.m ? "scale(1 -1) " : ""}rotate(${-90 * c.rot})`;
    const glyph = (x, y, s, more = "", small) => `<g transform="translate(${x} ${y}) ${inverse}">${s ? `<text class="glyph${small ? " small" : ""}" y="5">${esc(s)}</text>` : ""}${more}</g>`;
    return `<g transform="rotate(${90 * c.rot})${c.m ? " scale(1 -1)" : ""}">${list[c.type].draw(c, glyph)}</g>`;
  }
  function label(c) {
    if (["gnd", "node", "opamp", "cmp", "ic555", "and", "or", "nand", "nor", "xor"].includes(c.type)) return "";
    const meter = c.type === "volt" || c.type === "amm" || c.type === "probe", value = valueText(c);
    const pin = list[c.type].pins.length, second = meter ? `<tspan class="num" data-read="${c.id}"></tspan>` : `<tspan class="num">${value}</tspan>`;
    const text = (x, y, anchor, stack) => `<text class="tag" x="${x}" y="${y}" text-anchor="${anchor}">${esc(c.name)}${meter || value ? (stack ? second.replace("<tspan", `<tspan x="${x}" dy="16"`) : "  " + second) : ""}</text>`;
    if (c.type === "probe") return text(30, -8, "start", true);
    if (pin > 3 || ["tank", "spdt"].includes(c.type)) {
      const b = bodyOf({...c, x: 0, y: 0});
      if (c.type === "tank") return text((b[0] + b[2]) * 10, b[3] * 20 + 20, "middle");
      if (c.type.startsWith("relay") && !(c.rot % 2)) return c.rot ? text(60, 5, "start") : text(-58, 5, "end");
      return text((b[0] + b[2]) * 10, b[1] * 20 - (c.type === "spdt" ? 12 : 18), "middle");
    }
    if (pin === 3 && c.type !== "pot") return c.rot === 2 ? text(-32, 5, "end") : c.rot % 2 ? text(0, c.rot === 1 ? 42 : -32, "middle") : text(32, 5, "start");
    const wide = {led: 33, ldr: 36, reed: 33, ac: 27, volt: 27, amm: 27, lamp: 27, button: 27, motor: 31, ther: 26, hyg: 26, heater: 21, not: 24}[c.type] || 18;
    if (c.rot % 2) return c.type === "pot" && (c.rot === 3) !== !!c.m ? text(-wide, -2, "end", true) : text(wide, -2, "start", true);
    return text(0, c.type === "pot" && (c.rot === 2) !== !!c.m ? 27 : -wide, "middle");
  }

  function page() {
    const frame = d => {
      const b = d.body, xs = [...d.pins.map(p => p[0]), b[0], b[2]], ys = [...d.pins.map(p => p[1]), b[1], b[3]];
      const x = Math.min(...xs) * 20 - 6, y = Math.min(...ys) * 20 - 6;
      return [x, y, Math.max(...xs) * 20 + 6 - x, Math.max(...ys) * 20 + 6 - y].join(" ");
    };
    const option = ([k, e]) => `<option value="${k}">${e.title}</option>`, all = Object.entries(examples);
    const groups = [...new Set(Object.values(list).map(d => d.group).filter(Boolean))];
    const tile = d => `<button type="button" class="tile" data-add="${d.type}"><svg viewBox="${d.type === "pot" ? "-50 -18 100 66" : d.icon ? "-44 -30 88 60" : d.pins.length > 3 || d.type === "tank" || d.group === "集成电路" && d.pins.length === 3 ? frame(d) : d.pins.length === 3 ? "-66 -43 132 86" : d.type === "gnd" ? "-44 -18 88 60" : "-44 -30 88 60"}" aria-hidden="true"><g class="sym">${
      d.icon ? d.icon : symbol({type: d.type, rot: 0, m: 0, name: ["opamp", "cmp", "ic555"].includes(d.type) ? "" : d.ref, p: d.p})}</g></svg><span>${d.name}</span></button>`;
    return {tone: "Pine", title: "电路实验台", mount, html: `<div class="lab">
      <div class="labHead"><h1>电路实验台</h1>
        <label class="pick"><span>示例</span><select data-example><option value="">选一个电路</option><optgroup label="对照课文">${all.filter(x => !x[1].group).map(option).join("")}</optgroup><optgroup label="技术选考">${all.filter(x => x[1].group).map(option).join("")}</optgroup></select></label>
        <a class="lessonLink" hidden></a></div>
      <p class="about" hidden></p>
      <div class="labBar" role="toolbar" aria-label="实验台工具">
        <button type="button" class="run" data-do="run"></button>
        <button type="button" data-do="zero" title="电容放电，时间归零">归零</button>
        <label class="pick"><span>每秒演示</span><select data-rate><option value="auto">自动</option>${RATES.map(r => `<option value="${r}">${format(r, "s")}</option>`).join("")}</select></label>
        <output class="clock"></output>
        <span class="gap"></span>
        <button type="button" data-do="undo" aria-label="撤销" title="撤销 Ctrl+Z">${icon("M9 7L4 12L9 17M4 12H15A5 5 0 0 1 15 22")}</button>
        <button type="button" data-do="redo" aria-label="重做" title="重做 Ctrl+Y">${icon("M15 7L20 12L15 17M20 12H9A5 5 0 0 0 9 22")}</button>
        <button type="button" data-do="save" title="存成文件">导出</button>
        <button type="button" data-do="open" title="打开导出的文件">导入</button><input type="file" accept=".json,application/json" hidden aria-label="导入电路文件">
        <button type="button" data-do="clear">清空</button>
      </div>
      <div class="labGrid">
        <div class="palette" aria-label="元件库">${groups.map(g => `<section><h2>${g}</h2><div>${Object.values(list).filter(d => d.group === g).map(tile).join("")}</div></section>`).join("")}</div>
        <div class="stage" tabindex="0" role="application" aria-label="电路台面。方向键移动所选元件，R 旋转，F 翻转，Delete 删除">
          <svg><defs><pattern id="labDots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="0" cy="0" r="1.1"/><circle cx="20" cy="0" r="1.1"/><circle cx="0" cy="20" r="1.1"/><circle cx="20" cy="20" r="1.1"/></pattern></defs>
            <rect class="ground" width="100%" height="100%" fill="url(#labDots)"/><g class="view"><g class="wires"></g><g class="flows"></g><g class="parts"></g><g class="marks"></g><g class="ghost"></g></g></svg>
          <div class="empty" hidden><p>把元件拖到这里</p><p>从一个端点拖到另一个端点，就接上一根线</p></div>
          <div class="zoom"><button type="button" data-do="out" aria-label="缩小">−</button><button type="button" data-do="fit">适宽</button><button type="button" data-do="in" aria-label="放大">＋</button></div>
        </div>
        <div class="sense" role="group" aria-label="环境" hidden></div>
        <aside class="inspect" aria-label="元件参数"></aside>
      </div>
      <p class="labNote" role="status"></p>
      <section class="chip" aria-label="555 内部电路" hidden></section>
      <section class="scope" aria-label="示波器"><div class="legend"></div><canvas height="0"></canvas></section></div>`};
  }

  function mount(main) {
    const $ = s => main.querySelector(s), stage = $(".stage"), svg = stage.querySelector("svg"), inspect = $(".inspect");
    const layer = Object.fromEntries(["view", "wires", "flows", "parts", "marks", "ghost"].map(k => [k, svg.querySelector("." + k)]));
    const canvas = $(".scope canvas"), legend = $(".scope .legend"), note = $(".labNote");
    const guard = new AbortController(), on = (el, type, fn, more) => el.addEventListener(type, fn, {signal: guard.signal, ...more});
    const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let doc = blank(), past = [], future = [], kept = "", source = "", pristine = "", held = null;
    const spin = new Map();
    let plan, sim, rate = 1, picked = null, running = true, view = {x: 0, y: 0, k: 1};
    let T = [], traces = new Map(), tick = 0, hover = null, lastText = 0, frame, before = 0, warned = "";

    const part = id => doc.parts.find(c => c.id === id);
    const net = (c, k) => plan.pins[plan.index.get(c.id + "." + k)].net;
    const fresh = (set, letter) => letter + (1 + set.reduce((m, o) => Math.max(m, +o.id.slice(1)), 0));
    const nameFor = type => { const r = list[type].ref; let n = 1; while (doc.parts.some(c => c.name === r + n)) n++; return r + n; };

    // —— 存取与撤销 ——
    function store() { try { localStorage.setItem(KEY, JSON.stringify({doc, source, prev: past.at(-1) ? JSON.parse(past.at(-1)) : null})); } catch { /* 不能保存时仍可使用 */ } }
    // 每次改动后调用。结构变化需要重排导线并重建方程。
    function changed() {
      const now = JSON.stringify(doc);
      if (now === kept) return;
      past.push(kept); if (past.length > 100) past.shift();
      future = []; kept = now; store(); buttons();
    }
    function replace(next, restart) {
      doc = next; if (picked && !doc.parts.concat(doc.wires).some(o => o.id === picked)) picked = null;
      if (restart) { sim = null; wipe(); }
      rebuild(); panel();
    }
    function load(next, from) {
      source = from || ""; picked = null; replace(next, true);
      // 偏置电容充电较慢的示例，先算过启动阶段再开始演示。
      const warm = examples[from]?.warm;
      if (warm) { for (let k = 0; k < 4000 && sim.step(warm / 4000); k++); wipe(); }
      pristine = JSON.stringify(doc); changed(); store(); buttons(); fit();
    }
    function travel(a, b) {
      if (!a.length) return;
      b.push(kept); kept = a.pop(); source = "";
      replace(JSON.parse(kept)); store(); buttons();
    }
    function buttons() {
      $('[data-do="undo"]').disabled = !past.length; $('[data-do="redo"]').disabled = !future.length;
      $('[data-do="clear"]').disabled = !doc.parts.length; $('[data-do="save"]').disabled = !doc.parts.length;
      const e = examples[source], a = $(".lessonLink"), about = $(".about");
      $("[data-example]").value = e && pristine === JSON.stringify(doc) ? source : "";
      about.hidden = !e?.about; about.textContent = e?.about || "";
      a.hidden = !e?.lesson;
      if (e?.lesson) {
        const [book, code] = e.lesson.includes("/") ? e.lesson.split("/") : [C.id, e.lesson];
        a.href = (book === C.id ? "" : `../${book}/index.html`) + "#lesson/" + code;
        a.textContent = "对照课文 " + (book === C.id ? "" : "下册 ") + code + (book === C.id ? "" : " ↗");
      }
    }

    // —— 仿真 ——
    function automatic() {
      const f = doc.parts.filter(c => c.type === "ac").map(c => c.p.f);
      const rs = doc.parts.flatMap(c => c.type === "res" || c.type === "pot" ? [Math.log(c.p.r)] : []);
      const r = rs.length ? Math.exp(rs.reduce((a, b) => a + b, 0) / rs.length) : 1000;
      const cs = doc.parts.filter(c => c.type === "cap").map(c => c.p.c), ls = doc.parts.filter(c => c.type === "ind").map(c => c.p.l);
      const slow = [...cs.map(c => c * r), ...ls.map(l => l / r), ...cs.flatMap(c => ls.map(l => 6 * Math.sqrt(l * c)))];
      const want = f.length ? 1 / Math.max(...f) : slow.length ? Math.max(...slow) : 1, p = 10 ** Math.floor(Math.log10(want) + 1e-9);
      return Math.min(1, Math.max(1e-8, [1, 2, 5].reduce((m, k) => k * p <= want * 1.001 ? k * p : m, p)));
    }
    function rebuild() {
      plan = analyse(doc);
      const parts = doc.parts.filter(c => c.type !== "node").map(c => ({id: c.id, type: c.type, p: c.p, n: list[c.type].pins.map((_, k) => net(c, k))}));
      sim = circuitSim.build(parts, plan.count, sim);
      for (const c of doc.parts) if (sim.state(c.id)) sim.state(c.id).peak = 0;
      const next = doc.rate === "auto" ? automatic() : doc.rate;
      if (next !== rate) { rate = next; wipe(); }
      const live = doc.scope.filter(s => part(s.id));
      if (live.length !== doc.scope.length) doc.scope = live;
      $("[data-rate]").value = String(doc.rate);
      $('[data-rate] option[value="auto"]').textContent = "自动 · " + format(automatic(), "s");
      // 先推进极短一步，暂停时读数也对应当前电路。
      if (!running && doc.parts.length) sim.step(rate * 1e-9);
      draw(); channels(); advice(); refresh();
    }
    function wipe() { T = []; traces = new Map(); }
    function advance(dt) {
      const moving = doc.parts.some(c => ["ac", "cap", "ind", "opamp"].includes(c.type) || circuitSim.logical(c.type));
      const h = moving ? rate / 3000 : rate / 60, limit = performance.now() + 12;
      let n = Math.max(1, Math.round(dt * rate / h));
      while (n-- > 0 && performance.now() < limit) {
        if (!sim.step(h)) { advice(); return; }
        if (tick++ % (moving ? 4 : 1) === 0) record();
      }
    }
    function record() {
      if (!doc.scope.length) return;
      T.push(sim.t);
      for (const s of doc.scope) {
        let y = traces.get(s.slot);
        if (!y) traces.set(s.slot, y = Array(T.length - 1).fill(NaN));
        y.push(readings(part(s.id), sim, net).find(r => r[0] === s.key)[4]);
      }
      if (T.length > 6000) { const k = Math.max(1, T.findIndex(t => t >= sim.t - SPAN * rate)); T.splice(0, k); for (const y of traces.values()) y.splice(0, k); }
    }

    // —— 提醒 ——
    function advice() {
      const out = [];
      if (sim.error) out.push(sim.error + "。检查是否有异常取值，改动后会重新计算");
      const loose = plan.pins.filter(p => p.c.type !== "node" && !p.wires && !(list[p.c.type].free || []).includes(p.k) && !plan.pins.some(q => q !== p && q.x === p.x && q.y === p.y)).map(p => p.c.name);
      const alone = [...new Set(loose)];
      if (!sim.error) for (const c of doc.parts) {
        const i = Math.abs((sim.flow(c.id) || [0])[0]);
        if ((c.type === "dc" || c.type === "ac") && i > 50) out.push(`${c.name} 被短路，按 10 mΩ 内阻计算`);
        if (c.type === "led" && sim.flow(c.id)[0] > 0.05) out.push(`${c.name} 电流 ${format(i, "A")}，实物会烧毁，请串联电阻`);
        const s = sim.state(c.id);
        if (s?.peak > 60) out.push(`${c.name} 承受过 ${format(s.peak, "V", 2)} 的反向尖峰，继电器线圈两端要并联续流二极管`);
        if (c.type.startsWith("relay") && !s.on && i * c.p.r / c.p.v > 0.2 && Math.abs(s.i1 - s.i2) < 1e-6) out.push(`${c.name} 线圈电流 ${format(i, "A")}，不足以吸合`);
        if (c.type === "cmp" && c.p.out === "oc" && s.on && Math.abs(sim.volt(net(c, 2))) < 0.2) out.push(`${c.name} 是集电极开路输出，要接上拉电阻`);
        if (["lamp", "heater"].includes(c.type) && i * i * c.p.v * c.p.v / c.p.w > 2.5 * c.p.w) out.push(`${c.name} 功率超过额定值，实物会烧毁`);
      }
      if (alone.length) out.push(`${alone.slice(0, 4).join("、")}${alone.length > 4 ? " 等" : ""}还有端点没接`);
      if (doc.parts.length && !doc.parts.some(c => c.type === "gnd") && sim.auto.length) out.push(`没有接地，以 ${part(sim.auto[0]).name} 负极为 0 V`);
      const text = out.slice(0, 3).join("　·　");
      if (text !== warned) note.textContent = warned = text;
    }

    // —— 绘制 ——
    const place = c => `translate(${c.x * U} ${c.y * U})`;
    const partSvg = c => `<g class="part" data-id="${c.id}" transform="${place(c)}"><g class="sym">${symbol(c)}</g>${label(c)}</g>`;
    function draw() {
      layer.wires.innerHTML = plan.runs.map(r => `<path d="${line(r.pts)}"/>`).join("");
      layer.flows.innerHTML = still ? "" : plan.runs.map(r => `<path d="${line(r.pts)}"/>`).join("");
      plan.runs.forEach((r, k) => { r.el = layer.flows.children[k]; r.shift = 0; });
      layer.parts.innerHTML = doc.parts.filter(c => c.type !== "node").map(partSvg).join("");
      const used = new Set(plan.dots.map(String));
      layer.marks.innerHTML = plan.dots.map(([x, y]) => `<circle class="joint" cx="${x * U}" cy="${y * U}" r="3.6"/>`).join("") +
        plan.pins.filter(p => !p.wires && !used.has(p.x + "," + p.y)).map(p => `<circle class="open" cx="${p.x * U}" cy="${p.y * U}" r="4.2"/>`).join("");
      $(".empty").hidden = !!doc.parts.length;
      outline(); buttons(); surroundings(); chip();
    }
    // 环境量放在台面下方，调节时不必先选中元件。
    function surroundings() {
      const box = $(".sense"), S = doc.parts.filter(c => list[c.type].sense), sign = S.map(c => c.id + c.name).join();
      box.hidden = !S.length;
      if (box.dataset.sign !== sign) {
        box.dataset.sign = sign;
        box.innerHTML = S.map(c => { const f = envField(c); return Array.isArray(f[2]) ? `<button type="button" data-near="${c.id}"></button>` : `<label><span>${esc(c.name)} ${f[1]}</span><input type="range" min="0" max="1000" data-sense="${c.id}"><output></output></label>`; }).join("");
      }
      for (const el of box.querySelectorAll("[data-sense]")) { const c = part(el.dataset.sense), f = envField(c); if (el !== document.activeElement || Math.abs(slide(f, c.p[f[0]]) - el.value) > 20) el.value = slide(f, c.p[f[0]]); el.nextElementSibling.textContent = shown(f, c.p[f[0]]); }
      for (const el of box.querySelectorAll("[data-near]")) { const c = part(el.dataset.near); el.textContent = c.name + (c.p.on ? " 移开磁铁" : " 靠近磁铁"); el.setAttribute("aria-pressed", !!c.p.on); }
    }
    function chip() {
      const box = $(".chip"), c = part(doc.chip);
      if (!c) doc.chip = "";
      box.hidden = !c;
      if (c && box.dataset.of !== c.id + c.name) { box.dataset.of = c.id + c.name; box.innerHTML = benchChip.html(esc(c.name)); }
    }
    function outline() {
      for (const el of layer.view.querySelectorAll(".outline")) el.remove();
      const c = part(picked), w = doc.wires.find(w => w.id === picked);
      if (c) {
        const b = bodyOf(c);
        layer.marks.insertAdjacentHTML("afterbegin", `<rect class="outline" x="${b[0] * U - 12}" y="${b[1] * U - 12}" width="${(b[2] - b[0]) * U + 24}" height="${(b[3] - b[1]) * U + 24}"/>`);
      } else if (w) layer.wires.insertAdjacentHTML("afterbegin", `<path class="outline" d="${line(plan.paths.get(w.id))}"/>`);
    }
    function refresh(dt = 0) {
      plan.currents((c, k) => c.type === "node" || c.type === "gnd" ? 0 : sim.flow(c.id)[k] || 0);
      if (!still) for (const r of plan.runs) {
        const a = Math.abs(r.i || 0), speed = a < 1e-8 ? 0 : Math.min(110, 16 * Math.log10(1 + a / 1e-6));
        r.el.style.visibility = speed ? "" : "hidden";
        r.shift = (r.shift - Math.sign(r.i) * speed * dt) % 16;
        r.el.style.strokeDashoffset = r.shift.toFixed(1);
      }
      for (const el of layer.parts.querySelectorAll(".glow")) {
        const c = part(el.closest(".part").dataset.id), i = sim.flow(c.id)[0];
        const k = c.type === "led" ? Math.max(0, i) / 0.015 : i * i * (c.p.v / c.p.w) ** 2;
        el.style.opacity = (0.85 * Math.min(1, Math.sqrt(k))).toFixed(3);
      }
      for (const el of layer.parts.querySelectorAll(".part")) {
        const c = part(el.dataset.id);
        if (c.type.startsWith("relay")) el.classList.toggle("on", !!sim.state(c.id).on);
        if (c.type === "buzzer") el.classList.toggle("on", sim.flow(c.id)[0] * c.p.r > 0.5 * c.p.v);
        if (c.type === "motor") {
          const u = sim.flow(c.id)[0] * c.p.r / c.p.v, go = Math.abs(u) > 0.1;
          el.classList.toggle("on", go);
          if (go && !still) spin.set(c.id, ((spin.get(c.id) || 0) + Math.max(-2, Math.min(2, u)) * 300 * dt) % 360);
          el.querySelector(".rotor").setAttribute("transform", `rotate(${(spin.get(c.id) || 0).toFixed(1)})${u < 0 ? " scale(-1 1)" : ""}`);
        }
      }
      const now = performance.now();
      if (dt && now - lastText < 90) return;
      lastText = now;
      for (const el of layer.parts.querySelectorAll("[data-read]")) {
        const r = readings(part(el.dataset.read), sim, net)[0];
        el.textContent = format(r[4], r[2]);
      }
      const ic = part(doc.chip);
      if (ic) benchChip.update($(".chip"), n => sim.volt(net(ic, n - 1)), sim.state(ic.id), format);
      const c = part(picked);
      if (c) for (const [key, , unit, , v] of readings(c, sim, net)) { const el = inspect.querySelector(`[data-live="${key}"]`); if (el) el.textContent = format(v, unit); }
      $(".clock").textContent = "t = " + (sim.t ? format(sim.t, "s", 4) : "0 s");
      if (dt) advice();
      numbers();
    }

    // —— 参数栏 ——
    function panel() {
      const c = part(picked), w = doc.wires.find(w => w.id === picked);
      if (w) { inspect.innerHTML = `<h2>导线</h2><div class="acts2"><button type="button" data-do="remove">删除导线</button></div>`; return; }
      if (!c) {
        const real = doc.parts.filter(c => c.type !== "node" && c.type !== "gnd");
        inspect.innerHTML = real.length ? `<h2>元件清单</h2><ul class="roster">${real.map(c => `<li><button type="button" data-pick="${c.id}"><b>${esc(c.name)}</b><span>${list[c.type].name}</span><em>${valueText(c)}</em></button></li>`).join("")}</ul>` : "";
        return;
      }
      const d = list[c.type];
      const field = f => {
        const [key, title, unit] = f;
        const v = c.p[key];
        if (f[5]) return `<label class="field slide"><span>${title}</span><input type="range" min="0" max="1000" value="${slide(f, v)}" data-slide="${key}"><output>${shown(f, v)}</output></label>`;
        if (Array.isArray(unit)) return `<fieldset class="field choice"><legend>${title}</legend>${unit.map(([x, t]) => `<button type="button" data-set="${key}" data-value="${x}" aria-pressed="${x === v}">${t}</button>`).join("")}</fieldset>`;
        return `<label class="field"><span>${title}</span><input type="text" inputmode="text" autocomplete="off" spellcheck="false" data-field="${key}" value="${format(v, unit, 6)}"></label>`;
      };
      const rows = readings(c, sim, net);
      inspect.innerHTML = `<h2>${esc(c.name)}<small>${d.name}</small></h2>${d.fields.map(field).join("")}
        ${rows.length ? `<dl class="live">${rows.map(([key, title, unit, plot, v]) => `<div><dt>${title}</dt><dd data-live="${key}">${format(v, unit)}</dd>${plot ? `<dd><button type="button" data-trace="${key}" aria-pressed="${doc.scope.some(s => s.id === c.id && s.key === key)}" aria-label="把${title}送入示波器">波形</button></dd>` : ""}</div>`).join("")}</dl>` : ""}
        ${c.type === "ic555" ? `<button type="button" class="inner" data-do="chip" aria-pressed="${doc.chip === c.id}">${doc.chip === c.id ? "收起内部电路" : "看内部电路"}</button>` : ""}
        <div class="acts2"><button type="button" data-do="turn" title="R">旋转</button>${d.pins.length > 2 ? '<button type="button" data-do="flip" title="F">翻转</button>' : ""}<button type="button" data-do="copy" title="Ctrl+D">复制</button><button type="button" data-do="remove" title="Delete">删除</button></div>`;
    }
    function pick(id) { if (picked === id) return; picked = id; outline(); panel(); }
    function setValue(c, key, v) { c.p[key] = v; rebuild(); changed(); }
    // 按住按钮只是临时动作，不写入撤销记录。
    function hold(c) {
      if (held) { held.p.on = 0; held = null; }
      if (c) { c.p.on = 1; held = c; }
      rebuild();
    }

    // —— 编辑 ——
    const hit = (a, b) => a && b && a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
    // 新位置与其他元件重叠时，移到最近的空位。
    function free(c, x, y) {
      const others = doc.parts.filter(o => o.id !== c.id && o.type !== "node").map(o => ({b: bodyOf(o), p: pinsOf(o)}));
      const inside = (b, [u, v]) => u >= b[0] && u <= b[2] && v >= b[1] && v <= b[3];
      const ok = (x, y) => {
        const t = {...c, x, y}, b = bodyOf(t), p = pinsOf(t);
        return others.every(o => !hit(b, o.b) && !p.some(q => inside(o.b, q)) && !o.p.some(q => inside(b, q)));
      };
      for (let r = 0; r < 40; r++) {
        let best = null;
        for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++)
          if (Math.max(Math.abs(i), Math.abs(j)) === r && ok(x + i, y + j) && (!best || i * i + j * j < best[0])) best = [i * i + j * j, x + i, y + j];
        if (best) return [best[1], best[2]];
      }
      return [x, y];
    }
    // 端点落在导线上时接入该导线。两端都落在同一根导线上时串入其中。
    function splice(c, paths) {
      const mine = pinsOf(c);
      for (const w of doc.wires.slice()) {
        if (w.a[0] === c.id || w.b[0] === c.id) continue;
        const pts = paths.get(w.id);
        if (!pts) continue;
        const on = mine.map(([x, y], k) => ({k, at: pts.findIndex(p => p[0] === x && p[1] === y)})).filter(o => o.at > 0 && o.at < pts.length - 1).sort((a, b) => a.at - b.at);
        if (!on.length) continue;
        doc.wires = doc.wires.filter(o => o !== w);
        link(w.a, [c.id, on[0].k]); link([c.id, on.at(-1).k], w.b);
      }
    }
    function link(a, b) {
      if (a[0] === b[0] && a[1] === b[1]) return false;
      const same = (u, v) => u[0] === v[0] && u[1] === v[1];
      if (doc.wires.some(w => (same(w.a, a) && same(w.b, b)) || (same(w.a, b) && same(w.b, a)))) return false;
      doc.wires.push({id: fresh(doc.wires, "w"), a, b});
      return true;
    }
    // 接点只剩两根线时合并，只剩一根时连同导线一起清除。
    function tidy() {
      for (let again = true; again;) {
        again = false;
        for (const n of doc.parts.filter(c => c.type === "node")) {
          const ws = doc.wires.filter(w => w.a[0] === n.id || w.b[0] === n.id);
          if (ws.length > 2) continue;
          doc.parts = doc.parts.filter(c => c !== n); doc.wires = doc.wires.filter(w => !ws.includes(w));
          if (ws.length === 2) { const [p, q] = ws.map(w => w.a[0] === n.id ? w.b : w.a); link(p, q); }
          again = true;
        }
      }
    }
    function add(type, x, y) {
      const c = {id: fresh(doc.parts, "c"), type, name: nameFor(type), x, y, rot: list[type].rot || 0, m: 0, p: {...list[type].p}};
      // 逻辑器件的高电平默认与电路中的直流电源一致。
      const supply = doc.parts.find(o => o.type === "dc");
      if ("vdd" in c.p && supply && supply.p.v >= 1 && supply.p.v <= 30) c.p.vdd = supply.p.v;
      const paths = plan.paths;
      [c.x, c.y] = free(c, x, y);
      doc.parts.push(c); splice(c, paths); source = "";
      if (type === "probe" || type === "volt" || type === "amm") trace(c, type === "amm" ? "i" : "v", true);
      if (type === "ic555" && !doc.chip) doc.chip = c.id;
      picked = c.id; rebuild(); panel(); changed();
    }
    function remove() {
      if (!picked) return;
      doc.parts = doc.parts.filter(c => c.id !== picked);
      doc.wires = doc.wires.filter(w => w.id !== picked && w.a[0] !== picked && w.b[0] !== picked);
      picked = null; source = ""; tidy(); rebuild(); panel(); changed();
    }
    function modify(fn) {
      const c = part(picked);
      if (!c) return;
      const paths = plan.paths;
      fn(c); [c.x, c.y] = free(c, c.x, c.y); splice(c, paths); source = ""; rebuild(); panel(); changed();
    }
    function copy() {
      const c = part(picked);
      if (!c) return;
      const n = {...structuredClone(c), id: fresh(doc.parts, "c"), name: nameFor(c.type)};
      [n.x, n.y] = free(n, c.x + 2, c.y + 2); doc.parts.push(n); picked = n.id; source = ""; rebuild(); panel(); changed();
    }
    function trace(c, key, quiet) {
      const old = doc.scope.find(s => s.id === c.id && s.key === key);
      if (old) { doc.scope = doc.scope.filter(s => s !== old); traces.delete(old.slot); return; }
      const slot = [0, 1, 2, 3].find(k => !doc.scope.some(s => s.slot === k));
      if (slot === undefined) { if (!quiet) toast("示波器最多同时看四路"); return; }
      doc.scope.push({id: c.id, key, slot});
    }

    // —— 视图 ——
    const move = () => {
      layer.view.setAttribute("transform", `translate(${view.x} ${view.y}) scale(${view.k})`);
      svg.querySelector("pattern").setAttribute("patternTransform", `translate(${view.x} ${view.y}) scale(${view.k})`);
      svg.querySelector(".ground").style.opacity = view.k < 0.5 ? 0 : "";
    };
    function zoom(k, px = stage.clientWidth / 2, py = stage.clientHeight / 2) {
      k = Math.min(3, Math.max(0.3, k));
      view = {k, x: px - (px - view.x) * k / view.k, y: py - (py - view.y) * k / view.k}; move();
    }
    function fit() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!doc.parts.length) { view = {k: 1, x: Math.round(w / 2), y: Math.round(h / 2)}; move(); return; }
      let b = [Infinity, Infinity, -Infinity, -Infinity];
      const grow = ([x, y]) => { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; };
      for (const c of doc.parts) { pinsOf(c).forEach(grow); const q = bodyOf(c); if (q) { grow(q); grow([q[2], q[3]]); } }
      for (const p of plan.paths.values()) p.forEach(grow);
      const k = Math.min(1.5, w / ((b[2] - b[0] + 6) * U), h / ((b[3] - b[1] + 4) * U));
      view = {k, x: w / 2 - (b[0] + b[2] + 1.6) / 2 * U * k, y: h / 2 - (b[1] + b[3]) / 2 * U * k}; move();
    }
    const local = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const world = e => { const [x, y] = local(e); return [(x - view.x) / view.k / U, (y - view.y) / view.k / U]; };
    function under([x, y], coarse) {
      let best = null, d = coarse ? 1 : 0.6;
      plan.pins.forEach(p => { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = {pin: [p.c.id, p.k], x: p.x, y: p.y}; } });
      if (best) return best;
      for (let k = doc.parts.length - 1; k >= 0; k--) {
        const c = doc.parts[k], b = bodyOf(c);
        if (b && x > b[0] - 0.6 && x < b[2] + 0.6 && y > b[1] - 0.6 && y < b[3] + 0.6) return {part: c};
      }
      d = coarse ? 0.7 : 0.4;
      for (const w of doc.wires) {
        const pts = plan.paths.get(w.id);
        for (let k = 1; k < pts.length; k++) {
          const [a, b] = [pts[k - 1], pts[k]], t = Math.max(0, Math.min(1, (x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])));
          const q = Math.hypot(a[0] + t * (b[0] - a[0]) - x, a[1] + t * (b[1] - a[1]) - y);
          if (q < d) { d = q; const near = t < 0.5 ? a : b; best = {wire: w, x: near[0], y: near[1]}; }
        }
      }
      return best;
    }
    // 连到导线中间时，在该处放一个接点。
    function tap(t) {
      if (t.pin) return t.pin;
      const exact = plan.pins.find(p => p.x === t.x && p.y === t.y && p.net === plan.pins[plan.index.get(t.wire.a.join("."))].net);
      if (exact) return [exact.c.id, exact.k];
      const n = {id: fresh(doc.parts, "c"), type: "node", name: "N", x: t.x, y: t.y, rot: 0, m: 0, p: {}};
      doc.parts.push(n); doc.wires = doc.wires.filter(w => w !== t.wire);
      link(t.wire.a, [n.id, 0]); link([n.id, 0], t.wire.b);
      return [n.id, 0];
    }
    function connect(a, b) {
      if (a.wire && b.wire && a.wire === b.wire) return;
      if (a.pin && b.pin && String(a.pin) === String(b.pin)) return;
      const first = tap(a);
      // 第一个接点可能拆开了第二端所在的导线，重新取一次。
      if (a.wire) plan = analyse(doc);
      if (b.wire && !doc.wires.includes(b.wire)) b = under([b.x, b.y]) || b;
      if (!b.pin && !b.wire) return;
      link(first, tap(b)); tidy(); source = ""; picked = null; rebuild(); panel(); changed();
    }

    // —— 指针操作 ——
    let act = null, wiring = null;
    const pointers = new Map();
    function rubber(e) {
      const to = world(e), t = under(to, e.pointerType === "touch"), good = t && (t.pin || t.wire) && !(t.x === wiring.x && t.y === wiring.y);
      const end = good ? [t.x, t.y] : to;
      layer.ghost.innerHTML = `<path class="rubber" d="M${wiring.x * U} ${wiring.y * U}L${end[0] * U} ${end[1] * U}"/><circle class="aim" cx="${wiring.x * U}" cy="${wiring.y * U}" r="7"/>${good ? `<circle class="aim" cx="${end[0] * U}" cy="${end[1] * U}" r="7"/>` : ""}`;
      return good ? t : null;
    }
    function drop() { wiring = null; layer.ghost.innerHTML = ""; }
    on(stage, "pointerdown", e => {
      if (e.target.closest(".zoom") || e.button > 1) return;
      stage.focus({preventScroll: true}); e.preventDefault();
      pointers.set(e.pointerId, local(e)); svg.setPointerCapture(e.pointerId);
      if (pointers.size === 2) {
        if (held) hold(null);
        if (act?.kind === "part" && act.moved) finishMove();
        if (act?.kind === "wire") drop();
        const [a, b] = [...pointers.values()];
        act = {kind: "pinch", d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: view.k, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]};
        return;
      }
      if (pointers.size > 2) return;
      const at = world(e), t = e.button === 1 ? null : under(at, e.pointerType === "touch"), start = [e.clientX, e.clientY];
      if (wiring) { act = {kind: "finish", start}; rubber(e); return; }
      if (t?.pin) { act = {kind: "wire", start, t}; wiring = t; rubber(e); }
      else if (t?.part) { act = {kind: "part", start, c: t.part, at, from: [t.part.x, t.part.y], paths: plan.paths, was: picked}; pick(t.part.id); if (t.part.type === "button") hold(t.part); }
      else if (t?.wire) act = {kind: "tap", start, t};
      else act = {kind: "pan", start, view: {...view}};
    });
    on(stage, "pointermove", e => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, local(e));
      if (!act) {
        if (wiring) rubber(e);
        else if (e.pointerType !== "touch") { const t = under(world(e)); stage.dataset.over = t ? t.pin ? "pin" : t.part ? "part" : "wire" : ""; tip(t); }
        return;
      }
      if (act.kind === "pinch") {
        const [a, b] = [...pointers.values()];
        if (!b) return;
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        view.x += mid[0] - act.mid[0]; view.y += mid[1] - act.mid[1]; act.mid = mid;
        zoom(act.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / act.d, ...mid);
        return;
      }
      if (!act.moved && Math.hypot(e.clientX - act.start[0], e.clientY - act.start[1]) < (e.pointerType === "touch" ? 9 : 4)) return;
      if (!act.moved && held) hold(null);
      act.moved = true;
      if (act.kind === "tap") { wiring = act.t; act.kind = "wire"; }
      if (act.kind === "wire" || act.kind === "finish") rubber(e);
      if (act.kind === "pan") { view = {k: view.k, x: act.view.x + e.clientX - act.start[0], y: act.view.y + e.clientY - act.start[1]}; move(); }
      if (act.kind === "part") {
        const p = world(e), x = Math.round(act.from[0] + p[0] - act.at[0]), y = Math.round(act.from[1] + p[1] - act.at[1]);
        if (x !== act.c.x || y !== act.c.y) { act.c.x = x; act.c.y = y; plan = analyse(doc); draw(); refresh(); }
      }
    });
    function finishMove() {
      const c = act.c;
      [c.x, c.y] = free(c, c.x, c.y);
      if (c.x !== act.from[0] || c.y !== act.from[1]) { splice(c, act.paths); source = ""; }
      rebuild(); panel(); changed();
    }
    function release(e) {
      if (!pointers.delete(e.pointerId)) return;
      if (held) { hold(null); panel(); }
      const a = act;
      if (!a) return;
      if (a.kind === "pinch") { if (!pointers.size) act = null; return; }
      if (e.type === "pointercancel") { if (a.kind === "part" && a.moved) finishMove(); act = null; drop(); return; }
      if (a.kind === "wire" || a.kind === "finish") {
        const t = rubber(e), from = wiring;
        // 轻点端点进入接线状态，再点另一端完成。
        if (a.kind === "wire" && !a.moved) { act = null; return; }
        drop();
        if (t) connect(from, t);
      } else if (a.kind === "part") {
        if (a.moved) finishMove();
        else if (["switch", "spdt", "reed"].includes(a.c.type) && (a.was === a.c.id || e.pointerType !== "touch")) { setValue(a.c, "on", a.c.p.on ? 0 : 1); panel(); }
      } else if (a.kind === "tap") pick(a.t.wire.id);
      else if (a.kind === "pan" && !a.moved) pick(null);
      act = null;
    }
    on(stage, "pointerup", release); on(stage, "pointercancel", release);
    on(stage, "pointerleave", () => { if (!act) { stage.dataset.over = ""; tip(null); } });
    on(stage, "wheel", e => { e.preventDefault(); zoom(view.k * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)), ...local(e)); }, {passive: false});
    on(stage, "contextmenu", e => { if (wiring) { e.preventDefault(); drop(); act = null; } });
    // 指向导线或端点时显示该处电位。
    function tip(t) {
      const ref = t && (t.pin || t.wire?.a);
      svg.dataset.tip = "";
      if (!ref) { layer.ghost.innerHTML = ""; return; }
      const n = plan.pins[plan.index.get(ref.join("."))].net;
      layer.ghost.innerHTML = `${t.pin ? `<circle class="aim" cx="${t.x * U}" cy="${t.y * U}" r="7"/>` : ""}<text class="tip" x="${t.x * U + 10}" y="${t.y * U - 10}">${format(sim.volt(n), "V")}</text>`;
    }

    // 元件库。拖到台面放下，或轻点放到台面中央。
    let carry = null, skip = false;
    on($(".palette"), "pointerdown", e => {
      const b = e.target.closest("[data-add]");
      if (!b || e.button) return;
      skip = false; carry = {type: b.dataset.add, b, start: [e.clientX, e.clientY], id: e.pointerId};
      if (e.pointerType !== "touch") e.preventDefault();
    });
    const over = e => { const r = stage.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
    const spot = e => { const at = world(e), c = {type: carry.type, rot: list[carry.type].rot || 0, m: 0}, b = bodyOf({...c, x: 0, y: 0}); return at.map((v, k) => Math.round(v - (b[k] + b[k + 2]) / 2)); };
    on(window, "pointermove", e => {
      if (!carry || e.pointerId !== carry.id) return;
      if (!carry.on && Math.hypot(e.clientX - carry.start[0], e.clientY - carry.start[1]) < 6) return;
      if (!carry.on) {
        carry.on = true; skip = true; carry.b.setPointerCapture?.(e.pointerId);
        carry.el = document.createElement("div"); carry.el.className = "carried"; carry.el.innerHTML = carry.b.querySelector("svg").outerHTML; main.querySelector(".lab").append(carry.el);
      }
      const inside = over(e);
      carry.el.hidden = inside; carry.el.style.transform = `translate(${e.clientX - 44}px,${e.clientY - 30}px)`;
      const [x, y] = spot(e), c = {id: "c0", type: carry.type, name: nameFor(carry.type), x, y, rot: list[carry.type].rot || 0, m: 0, p: list[carry.type].p};
      layer.ghost.innerHTML = inside ? `<g class="preview">${partSvg(c)}</g>` : "";
    });
    const put = e => {
      if (!carry || e.pointerId !== carry.id) return;
      const was = carry;
      if (was.on) { was.el.remove(); layer.ghost.innerHTML = ""; if (e.type === "pointerup" && over(e)) { const [x, y] = spot(e); add(was.type, x, y); stage.focus({preventScroll: true}); } }
      carry = null;
    };
    on(window, "pointerup", put); on(window, "pointercancel", put);

    // —— 按钮与输入 ——
    const actions = {
      run() { running = !running; state(); },
      zero() { sim = null; wipe(); rebuild(); panel(); },
      undo() { travel(past, future); }, redo() { travel(future, past); },
      clear() { load(blank()); toast("已清空，可撤销"); },
      save() {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 1)], {type: "application/json"}));
        a.download = "电路.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      },
      open() { $("input[type=file]").click(); },
      csv() {
        const head = ["时间/s"].concat(doc.scope.map(title)), rows = T.map((t, k) => [t].concat(doc.scope.map(s => traces.get(s.slot)?.[k] ?? "")).map(v => typeof v === "number" ? +v.toPrecision(7) : v).join(","));
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob(["\ufeff" + [head.join(","), ...rows].join("\n")], {type: "text/csv"}));
        a.download = "波形.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      },
      in() { zoom(view.k * 1.25); }, out() { zoom(view.k / 1.25); }, fit,
      turn() { modify(c => { c.rot = (c.rot + 1) & 3; }); }, flip() { modify(c => { c.m = c.m ? 0 : 1; }); }, copy, remove,
      chip() { const c = part(picked); doc.chip = c?.type === "ic555" && doc.chip !== c.id ? c.id : ""; chip(); panel(); refresh(); changed(); }
    };
    function state() {
      const b = $('[data-do="run"]');
      b.textContent = running ? "暂停" : "运行"; b.setAttribute("aria-pressed", running);
    }
    on(main, "click", e => {
      const b = e.target.closest("button");
      if (!b || !main.querySelector(".lab")) return;
      if (b.dataset.do) actions[b.dataset.do]();
      else if (b.dataset.add) { if (!skip) { const r = stage.getBoundingClientRect(); add(b.dataset.add, ...world({clientX: r.left + r.width / 2, clientY: r.top + r.height / 2}).map(Math.round)); } skip = false; }
      else if (b.dataset.near) { const c = part(b.dataset.near); setValue(c, "on", c.p.on ? 0 : 1); if (picked === c.id) panel(); }
      else if (b.dataset.pick) { pick(b.dataset.pick); stage.focus({preventScroll: true}); }
      else if (b.dataset.set) { const c = part(picked), key = b.dataset.set, v = list[c.type].fields.find(f => f[0] === key)[2].find(o => String(o[0]) === b.dataset.value)[0]; setValue(c, key, v); panel(); inspect.querySelector(`[data-set="${key}"][data-value="${v}"]`).focus(); }
      else if (b.dataset.trace) { const key = b.dataset.trace; trace(part(picked), key); channels(); panel(); changed(); inspect.querySelector(`[data-trace="${key}"]`).focus(); }
      else if (b.dataset.off) { const s = doc.scope.find(s => s.slot === +b.dataset.off); trace(part(s.id), s.key); channels(); panel(); changed(); }
    });
    on(inspect, "change", e => {
      const c = part(picked), key = e.target.dataset.field;
      if (e.target.dataset.slide) { changed(); return; }
      if (!key) return;
      const [, title, unit, min, max] = list[c.type].fields.find(f => f[0] === key), v = parse(e.target.value);
      if (!Number.isFinite(v) || v < min || v > max) toast(`${title}应在 ${format(min, unit)} 到 ${format(max, unit)} 之间，例如 ${format(list[c.type].p[key], unit)}`);
      else setValue(c, key, v);
      e.target.value = format(c.p[key], unit, 6);
    });
    on(inspect, "input", e => {
      const key = e.target.dataset.slide, c = part(picked);
      if (!key) return;
      const f = list[c.type].fields.find(f => f[0] === key);
      c.p[key] = unslide(f, +e.target.value); e.target.nextElementSibling.textContent = shown(f, c.p[key]); rebuild();
    });
    on($(".sense"), "input", e => {
      const c = part(e.target.dataset.sense);
      if (!c) return;
      const f = envField(c);
      c.p[f[0]] = unslide(f, +e.target.value); rebuild();
      if (picked === c.id) { const el = inspect.querySelector(`[data-slide="${f[0]}"]`); if (el) { el.value = e.target.value; el.nextElementSibling.textContent = shown(f, c.p[f[0]]); } }
    });
    on($(".sense"), "change", changed);
    on(inspect, "keydown", e => { if (e.key === "Enter" && e.target.dataset.field) e.target.dispatchEvent(new Event("change", {bubbles: true})); });
    on($("[data-rate]"), "change", e => { doc.rate = e.target.value === "auto" ? "auto" : Number(e.target.value); rebuild(); changed(); });
    on($("[data-example]"), "change", e => { if (e.target.value) { load(expand(e.target.value), e.target.value); if (!running) actions.run(); } });
    on($("input[type=file]"), "change", async e => {
      const f = e.target.files[0]; e.target.value = "";
      if (!f) return;
      let next = null;
      try { if (f.size < 2e6) next = clean(JSON.parse(await f.text())); } catch { /* 下面统一提示 */ }
      if (next) { load(next); toast("已打开，可撤销"); } else toast("这不是实验台导出的电路文件");
    });
    // 点过参数栏的按钮后，删除、旋转等快捷键仍然有效。空格、方向键只在台面上使用。
    on(document, "keydown", e => {
      const aside = e.target === document.body || e.target.closest?.(".inspect button");
      if (e.target !== stage && !(aside && /^(delete|backspace|escape|r|f|z|y|d)$/i.test(e.key))) return;
      const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), step = {arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1]}[k];
      if (ctrl && k === "z") actions[e.shiftKey ? "redo" : "undo"]();
      else if (ctrl && k === "y") actions.redo();
      else if (ctrl && k === "d") copy();
      else if (ctrl || e.altKey) return;
      else if (k === "escape") { if (wiring) { drop(); act = null; } else pick(null); }
      else if (k === "delete" || k === "backspace") remove();
      else if (k === "r") actions.turn();
      else if (k === "f") actions.flip();
      else if (k === " ") actions.run();
      else if (step && part(picked)) {
        const c = part(picked);
        // 前方被占时跳过障碍，落在同方向的下一个空位。
        for (let n = 1; n < 40; n++) { const x = c.x + step[0] * n, y = c.y + step[1] * n, f = free(c, x, y); if (f[0] === x && f[1] === y) { const paths = plan.paths; c.x = x; c.y = y; splice(c, paths); break; } }
        source = ""; rebuild(); changed();
      } else return;
      e.preventDefault();
    });

    // —— 示波器 ——
    const title = s => { const c = part(s.id), r = readings(c, sim, net).find(r => r[0] === s.key); return c.name + " " + (c.type === "probe" || c.type === "volt" || c.type === "amm" ? (s.key === "i" ? "电流" : "电压") : r[1]); };
    const unitOf = s => s.key === "i" ? "A" : "V", bounds = {};
    function channels() {
      const S = doc.scope.slice().sort((a, b) => a.slot - b.slot);
      legend.innerHTML = S.length ? S.map(s => `<span class="channel" data-slot="${s.slot}"><i></i>${esc(title(s))}<b class="num" data-now="${s.slot}"></b><button type="button" data-off="${s.slot}" aria-label="移除${esc(title(s))}">×</button></span>`).join("") + '<button type="button" class="csv" data-do="csv">波形数据 CSV</button>' : "";
      main.querySelector(".scope").hidden = !S.length;
      size();
    }
    function size() {
      const panes = new Set(doc.scope.map(unitOf)).size, w = canvas.parentElement.clientWidth, h = panes * 170 + 26, r = devicePixelRatio || 1;
      canvas.style.height = h + "px";
      if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) { canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
      paint();
    }
    // 悬停时显示该时刻的数值，否则显示当前值。
    function numbers() {
      let k = T.length - 1;
      if (hover !== null && T.length) { k = T.findIndex(t => t >= hover); if (k < 0) k = T.length - 1; }
      for (const el of legend.querySelectorAll("[data-now]")) { const s = doc.scope.find(s => s.slot === +el.dataset.now); el.textContent = T.length ? format(traces.get(s.slot)?.[k], unitOf(s)) : ""; }
    }
    function ticks(lo, hi) {
      const raw = (hi - lo) / 4 || 1, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].find(k => k * p >= raw * 0.999) * p;
      const a = Math.floor(lo / step + 1e-6), b = Math.ceil(hi / step - 1e-6);
      return Array.from({length: b - a + 1}, (_, k) => (a + k) * step);
    }
    const plot = {left: 62, right: 14};
    function paint() {
      const g = canvas.getContext("2d"), r = devicePixelRatio || 1, w = canvas.width / r, h = canvas.height / r;
      if (!doc.scope.length || !w) return;
      const css = getComputedStyle(main.querySelector(".scope")), ink = n => css.getPropertyValue(n).trim();
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
      g.font = "13px " + css.fontFamily; g.textBaseline = "middle"; g.lineJoin = "round";
      const width = SPAN * rate, t1 = Math.max(width, T.at(-1) || 0), t0 = t1 - width, X = t => plot.left + (t - t0) / width * (w - plot.left - plot.right);
      const from = Math.max(0, T.findIndex(t => t >= t0));
      ["V", "A"].filter(u => doc.scope.some(s => unitOf(s) === u)).forEach((unit, pane) => {
        const top = pane * 170 + 14, bottom = top + 142, S = doc.scope.filter(s => unitOf(s) === unit);
        let lo = 0, hi = 0;
        for (const s of S) { const y = traces.get(s.slot) || []; for (let k = from; k < y.length; k++) { if (y[k] < lo) lo = y[k]; if (y[k] > hi) hi = y[k]; } }
        if (-lo < 1e-4 * hi) lo = 0; else if (hi < -1e-4 * lo) hi = 0;
        if (hi - lo < 1e-9) hi = lo + (unit === "V" ? 1 : 1e-3);
        // 幅度小于直流分量的十分之一时，只看变化部分。
        if (S.length === 1) { let a = Infinity, b = -Infinity; const y = traces.get(S[0].slot) || []; for (let k = from; k < y.length; k++) { a = Math.min(a, y[k]); b = Math.max(b, y[k]); } if (b - a > 0.005 * Math.max(Math.abs(a), Math.abs(b)) && b - a < 0.1 * Math.max(Math.abs(a), Math.abs(b)) && T.length - from > 1000) { lo = a; hi = b; } }
        const old = bounds[unit];
        // 量程只在超出或明显偏大时更换，避免坐标跳动。
        if (!old || lo < old[0] - 1e-12 || hi > old[1] + 1e-12 || hi - lo < 0.4 * (old[1] - old[0])) { const m = (hi - lo) * 0.04, q = ticks(lo < 0 || lo > 0 ? lo - m : lo, hi > 0 || hi < 0 ? hi + m : hi); bounds[unit] = [q[0], q.at(-1)]; }
        [lo, hi] = bounds[unit];
        const Y = v => bottom - (v - lo) / (hi - lo) * (bottom - top);
        g.lineWidth = 1; g.fillStyle = ink("--soft"); g.textAlign = "right";
        for (const v of ticks(lo, hi)) {
          if (v > hi * (1 + 1e-9) + 1e-15) continue;
          g.strokeStyle = ink(Math.abs(v) < (hi - lo) * 1e-6 ? "--soft" : "--line");
          g.beginPath(); g.moveTo(plot.left, Math.round(Y(v)) + 0.5); g.lineTo(w - plot.right, Math.round(Y(v)) + 0.5); g.stroke();
          g.fillText(format(Math.abs(v) < (hi - lo) * 1e-6 ? 0 : v, unit), plot.left - 8, Y(v));
        }
        g.save(); g.beginPath(); g.rect(plot.left, top - 4, w - plot.left - plot.right, bottom - top + 8); g.clip();
        const ends = [];
        for (const s of S) {
          const y = traces.get(s.slot);
          if (!y) continue;
          g.strokeStyle = ink("--trace" + s.slot); g.lineWidth = 2; g.beginPath();
          let pen = false;
          for (let k = from; k < y.length; k++) { if (!Number.isFinite(y[k])) { pen = false; continue; } if (pen) g.lineTo(X(T[k]), Y(y[k])); else g.moveTo(X(T[k]), Y(y[k])); pen = true; }
          g.stroke(); ends.push([Y(y.at(-1)), s]);
        }
        if (hover !== null) { g.strokeStyle = ink("--ink"); g.lineWidth = 1; g.beginPath(); g.moveTo(X(hover), top); g.lineTo(X(hover), bottom); g.stroke(); }
        g.restore();
      });
      g.fillStyle = ink("--soft"); g.textAlign = "center";
      const step = rate;
      for (let t = Math.ceil(t0 / step - 1e-6) * step; t <= t1 + step * 1e-6; t += step) { const x = X(t); if (x > plot.left + 20 && x < w - 30) g.fillText(format(t, "s", 4), x, h - 10); }
      if (hover !== null) numbers();
    }
    on(canvas, "pointermove", e => {
      const r = canvas.getBoundingClientRect(), width = SPAN * rate, t1 = Math.max(width, T.at(-1) || 0), q = (e.clientX - r.left - plot.left) / (r.width - plot.left - plot.right);
      hover = q >= 0 && q <= 1 ? t1 - width + q * width : null; paint(); numbers();
    });
    on(canvas, "pointerleave", () => { hover = null; paint(); numbers(); });

    // —— 启动 ——
    function loop(now) {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - before) / 1000); before = now;
      if (!running || !doc.parts.length || dt <= 0) return;
      advance(dt); refresh(dt); if (doc.scope.length) paint();
    }
    const watch = new ResizeObserver(() => { size(); });
    watch.observe(canvas.parentElement);
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* 存档损坏时从空白开始 */ }
    const mine = clean(saved?.["doc"]), prev = clean(saved?.prev), want = location.hash.split("/")[1];
    kept = JSON.stringify(mine || blank());
    if (prev) past.push(JSON.stringify(prev));
    state();
    if (Object.hasOwn(examples, want || "")) {

      const had = mine?.parts.length && !Object.keys(examples).some(k => JSON.stringify(clean(expand(k))) === kept);
      load(expand(want), want); if (had) toast("已换成示例，撤销可找回原来的电路");
      history.replaceState(null, "", "#bench");
    } else { doc = mine || blank(); source = mine && Object.hasOwn(examples, saved?.source || "") ? saved.source : ""; rebuild(); panel(); fit(); }
    before = performance.now(); frame = requestAnimationFrame(loop);
    return () => { guard.abort(); cancelAnimationFrame(frame); watch.disconnect(); };
  }
  return {page, examples};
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
