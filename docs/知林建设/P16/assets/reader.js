/* Readers with choice exercises keep earlier written responses in
   state.answers for reading and export. */
window.createWorldStudy = function (ctx) {
  'use strict';
  const {D,E,main,state,persist,lesson,current,tally}=ctx;
  const records=state.picks??={};
  const guide=D.guide?window.createPlayGuide(ctx):null;
  const code=i=>String.fromCharCode(65+i);
  const letters=a=>a.map(code).join('、');
  const phrase=s=>guide?E(s).replace(/\d+(?:,\d{3})*(?:\.\d+)?\s?(?:万元|款|年|名|层|次|个|步|张|包|秒|页|格|拍|条|分|人|%)/g,'<span class="play-unit">$&</span>'):
    E(s).replace(/一级调研员|领导分工|市政府驻区|广西壮族自治区/g,'<span class="rank-title">$&</span>');
  const missed=(q,a)=>q.options.flatMap(([,right],i)=>right&&!a.includes(i)?[i]:[]);
  const wrong=(q,a)=>a.filter(i=>!q.options[i][1]);
  const missingLabel=q=>(guide||D.project==='P16')&&q.options.filter(o=>o[1]).length===1?'正解':'漏选';
  const result=(q,a)=>[wrong(q,a).length?'误选 '+letters(wrong(q,a)):'',missed(q,a).length?missingLabel(q)+' '+letters(missed(q,a)):''].filter(Boolean).join('，')||'选择正确';
  const empty=()=>({draft:[],submitted:null,first:null});
  const get=(l,i)=>records[l.id]?.[i]||empty();
  const has=l=>D.choices[l.id].some((q,i)=>get(l,i).first||get(l,i).draft.length);
  const complete=l=>!!l&&D.choices[l.id].every((q,i)=>get(l,i).submitted);
  const save=(l,i,data)=>{
    (records[l.id]??=[])[i]=data;
    persist();
  };
  function summary(l){
    return D.choices[l.id].flatMap((q,i)=>{
      const {draft,submitted,first}=get(l,i);
      if(!first&&!draft.length)return [];
      return [q.prompt,...(first?['初选 '+letters(first)]:[]),submitted?
        '本次 '+letters(submitted)+'　'+result(q,submitted):draft.length?'待提交 '+letters(draft):'待重选'];
    });
  }
  function recap(l){
    return has(l)?`<a class="pick-recap" href="#lesson/${l.id}/quiz">回到自测　↗</a><p>${summary(l).map(E).join('<br>')}</p>`:'';
  }
  function card(l,i){
    const qs=D.choices[l.id],q=qs[i],{draft,submitted,first}=get(l,i);
    const multi=q.options.filter(a=>a[1]).length>1,name='pick-'+l.id+'-'+i;
    const verdict=submitted?result(q,submitted):'';
    const showAll=verdict==='选择正确';
    return `<section class="pick-card" data-qi="${i}" aria-labelledby="${name}" tabindex="-1">
      <div class="pick-top"><span>${multi?'多选':'单选'}　${i+1} / ${qs.length}</span>${first?'<span>初选 '+letters(first)+'</span>':''}</div>
      <h2 id="${name}">${phrase(q.prompt)}</h2>
      <div class="pick-set" role="group" aria-labelledby="${name}">${q.options.map(([text,right,why],j)=>{
        const checked=draft.includes(j);
        const tag=!submitted?'':checked?(right?'选对':'误选'):right?missingLabel(q):'已排除';
        const explain=submitted&&(showAll||checked||right);
        return `<div class="pick-item${submitted&&(checked!==right)?' review':''}">
          <label><input type="${multi?'checkbox':'radio'}" name="${name}" value="${j}" ${checked?'checked':''} ${submitted?'disabled':''}>
          <span><b>${code(j)}.</b> ${phrase(text)}</span></label>
          ${explain?`<div class="pick-why"><b>${tag}</b>　${phrase(why)}</div>`:''}</div>`;
      }).join('')}</div>
      <div class="pick-actions">${submitted?
        `<strong role="status">${verdict}</strong><button data-retry="${i}">重新选择</button>`:
        `<button class="primary" data-grade="${i}" ${draft.length?'':'disabled'}>提交选择</button><span class="fine">${multi?'可选多项':'只选一项'}</span>`}</div>
    </section>`;
  }
  function block(l){
    const reveal=complete(l);
    return `<section class="study" id="exercise" tabindex="-1" aria-label="随课自测">
      <div class="pick-top"><span class="idline">随课自测　/　${l.id}</span><a href="#lesson/${l.id}" data-read>回看课文 ↑</a></div>
      ${D.choices[l.id].map((q,i)=>card(l,i)).join('')}
      <div id="reading-extra"></div>
      <details class="solution" ${reveal?'open':'hidden'}><summary>本课解读</summary><p>${E(l.answer)}</p></details>
      <details class="pick-notes"><summary>个人笔记 · 可选${state.notes[l.id]?'　已记录':''}</summary>
      ${state.answers[l.id]?'<p class="fine">旧版回答 · '+E(l.question)+'</p><p>'+E(state.answers[l.id])+'</p>':''}
      <label class="memo">本课笔记<textarea data-field="notes" rows="3">${E(state.notes[l.id])}</textarea></label></details>
      <div class="between"><button data-do="done" aria-pressed="${!!state.done[l.id]}" class="primary">${state.done[l.id]?'已学完　✓':'标记学完'}</button><span class="fine" id="saved" aria-live="polite">${tally()} / ${ctx.L.length} 课</span></div>
    </section>`;
  }
  function extend(){
    const [tab,id]=current().split('/');
    const l=tab==='lesson'?lesson.get(id):null;
    const view={...ctx,focus:l?.id||'',tab,id,allAnswered:complete(l)};
    if(guide)guide.extend(view);
    else window.folioExtension?.(view);
  }
  function mount(reset){
    extend();
    const block=main.querySelector('#exercise');
    if(!block)return;
    const l=lesson.get(current().split('/')[1]);
    const openQuiz=reset&&current().split('/')[2]==='quiz';
    if(openQuiz){
      block.scrollIntoView({block:'start'});
      block.focus({preventScroll:true});
    }
    block.querySelector('[data-read]').onclick=e=>{
      if(e.currentTarget.hash===location.hash){e.preventDefault();main.querySelector('.modes').scrollIntoView()}
    };
    block.onchange=e=>{
      const parent=e.target.closest('.pick-card');
      if(!parent||!e.target.matches('input'))return;
      const i=+parent.dataset.qi,old=get(l,i);
      if(old.submitted)return;
      const draft=[...parent.querySelectorAll('input:checked')].map(el=>+el.value);
      save(l,i,{...old,draft});
      parent.querySelector('[data-grade]').disabled=!draft.length;
    };
    block.onclick=e=>{
      const button=e.target.closest('[data-grade],[data-retry]');
      if(!button)return;
      const item=button.closest('.pick-card'),i=+item.dataset.qi;
      const {draft,first}=get(l,i),retry=button.hasAttribute('data-retry');
      if(!retry&&!draft.length)return;
      save(l,i,retry?{...empty(),first}:{draft,submitted:draft.slice(),first:first||draft.slice()});
      item.outerHTML=card(l,i);
      const key=block.querySelector('.solution');
      key.hidden=!complete(l);
      key.open=!key.hidden;
      extend();
      const changed=block.querySelector('[data-qi="'+i+'"]');
      changed.focus({preventScroll:true});
      (i?changed:block).scrollIntoView({block:'start'});
    };
  }
  return {block,recap,summary,has,mount,...guide};
};


;
// Relative paths work in both the local library and the monochrome tree.
window.philosophyLinks = function (project) {
  const chapters = [
    ['zhe','孟子 · B04','有不忍之心，就一定会施救吗？','../../LINZHI/Zhelin/site/index.html#lesson/B04'],
    ['P11','康德 · A01','能想象相反的情形吗？','../P11/index.html#lesson/A01'],
    ['P12','法哲学 · A01','知道禁令，就等于认同它吗？','../P12/index.html#lesson/A01'],
    ['P16','思想史 · A01','维持整体只靠一种机制吗？','../P16/index.html#lesson/A01'],
    ['P40','神学 · A01','诗人讲的神和哲学家讲的神，对得上吗？','../P40/index.html#lesson/A01']
  ];
  return `<details class="philosophy-links">
    <summary>五册联读 · 从这条线索，能推出什么？</summary>
    ${chapters.filter(([id])=>id!==project).map(([,title,ask,url])=>
      `<a target="_blank" rel="noopener" href="${url}"><b>${title} ↗</b><span>${ask}</span></a>`).join('')}
    <small>在新标签页对照，关闭后回到本段。每册独立保存进度。</small>
  </details>`;
};

;
(() => {
  'use strict';
  function river(body) {
    if (!body || body.querySelector('.river')) return;
    const [before,after]=body.querySelectorAll('a.crop');
    if (!before || !after) return;
    const figure=document.createElement('figure');
    figure.className='river';
    figure.innerHTML=`<div class="river-sequence">
      <div><b>起初</b></div><div><b>片刻后</b></div></div>
      <figcaption>河石留在原处。沿水流箭头看，标记的水已从石头左边流到右边。</figcaption>
      <div class="river-controls" role="group" aria-label="在两幅图上标出位置">
        <button type="button" data-spot="water" aria-pressed="false">追踪水团</button>
        <button type="button" data-spot="rock" aria-pressed="false">对齐河石</button>
      </div><div class="river-caption" aria-live="polite"></div>`;
    before.before(figure);
    [before,after].forEach((diagram,i)=>figure.querySelector('.river-sequence').children[i].append(diagram));
    const hints={
      water:'同一团水先在上游，后到下游。把水拦住，即使保住了原来的水，也可能只剩一潭静水。',
      rock:'用河石作参照。两幅图中的石头都在河道中央，前后流过它的水却已经换了。'
    };
    figure.querySelector('.river-controls').onclick=e=>{
      const button=e.target.closest('[data-spot]');
      if(!button)return;
      const selected=figure.dataset.highlight===button.dataset.spot?'':button.dataset.spot;
      figure.dataset.highlight=selected;
      for(const el of figure.querySelectorAll('button'))el.setAttribute('aria-pressed',String(selected===el.dataset.spot));
      figure.querySelector('.river-caption').textContent=hints[selected]||'';
    };
  }
  function addPlate(crop) {
    const plate=document.createElement('figure'), caption=document.createElement('figcaption');
    caption.textContent=crop.getAttribute('aria-label');
    plate.className='source-plate';
    crop.before(plate);
    plate.innerHTML=`<div class="plate-window"></div>
      <div class="plate-tools" role="group" aria-label="看图">
        <button type="button" class="plate-zoom" aria-expanded="false">放大标注</button>
        <button type="button" class="plate-left" hidden>向左</button>
        <button type="button" class="plate-right" hidden>向右</button>
      </div>`;
    const view=plate.querySelector('.plate-window'),[zoom,left,right]=plate.querySelectorAll('button');
    view.append(crop);
    plate.append(caption);
    const sync=()=>{
      left.disabled=view.scrollLeft<=1;
      right.disabled=view.scrollLeft+view.clientWidth>=view.scrollWidth-1;
    };
    zoom.onclick=()=>{
      const large=plate.classList.toggle('enlarged');
      left.hidden=right.hidden=!large;
      zoom.setAttribute('aria-expanded',String(large));
      zoom.textContent=large?'看全图':'放大标注';
      view.scrollLeft=0;
      sync();
    };
    left.onclick=()=>{view.scrollLeft-=view.clientWidth*.82;sync()};
    right.onclick=()=>{view.scrollLeft+=view.clientWidth*.82;sync()};
    view.onscroll=sync;
  }
  // Pair each lesson with the section named in the printed "对读" link.
  // Keep both the comparison and the original prompt inside the current page.
  function addParallel(ctx) {
    const {main,focus,P,lesson,E}=ctx;
    const body=main.querySelector('.passage .bodytext');
    if(!body||body.querySelector('.parallel-passage'))return;
    const p=P[lesson.get(focus).pages[0]-1];
    const ref=p.links.find(a=>typeof a[0]==='number'&&a[1].startsWith('对读'));
    if(!ref)return;
    const other=P[ref[0]-1],l=lesson.get(other.lesson);
    const title=[...body.children].find(n=>n.textContent===ref[1]);
    if(!l||!title)return;
    const note=title.nextElementSibling, thought=note.nextElementSibling;
    const area=document.createElement('section');
    area.className='parallel-passage';
    area.innerHTML=`<h3>${E(ref[1])}</h3><p>${E(note.textContent)}</p>
      <details><summary>对照两课的开篇</summary>
        <div class="parallel-columns">${[p,other].map(page=>`<div>
          <b>${E(page.lesson)} · ${E(lesson.get(page.lesson).title)}</b>
          <p class="parallel-source">${E(page.flow[0][1])}</p>
          <p>${E(page.flow[1][1])}</p>
          <a href="#page/${page.n}">核对索引页 · ${page.n}</a>
        </div>`).join('')}</div>
        <a class="continue-pair" href="#lesson/${l.id}">读 ${l.id} 全课 →</a>
      </details>`;
    title.replaceWith(area);
    note.remove();
    if(thought?.textContent==='再想一步'&&thought.nextElementSibling){
      const prompt=thought.nextElementSibling;
      area.insertAdjacentHTML('beforeend',`<details><summary>再想一步 · 选读</summary><p>${E(prompt.textContent)}</p></details>`);
      prompt.remove();thought.remove();
    }
  }
  // Support checking a figure or reading the linked lesson without losing
  // the paragraph. The transient return path belongs only to this open tab.
  let trip=null;
  function restorePosition({main,focus,current}) {
    const route=current(), key=route.split('/').slice(0,2).join('/');
    if(trip&&trip.target===key&&!main.querySelector('.return-passage')){
      const point=main.querySelector('.lesson > h1, .leafpage > h1');
      if(point)point.insertAdjacentHTML('afterend',`<a class="return-passage" href="#lesson/${trip.from}">← 回到 ${trip.from} 的${trip.type==='river'?'河道图':trip.type==='source-plate'?'插图':'对读段'}</a>`);
    }else if(trip&&focus===trip.from){
      const {type,top,spot,offset}=trip;
      trip=null;
      const node=main.querySelector('.'+type);
      if(node){
        if(type==='parallel-passage')node.querySelector('details').open=true;
        if(spot)node.querySelector('[data-spot="'+spot+'"]')?.click();
        if(offset!=null){
          node.querySelector('.plate-zoom').click();
          node.querySelector('.plate-window').scrollLeft=offset;
        }
        node.setAttribute('tabindex','-1');
        node.focus({preventScroll:true});
        scrollBy(0,node.getBoundingClientRect().top-top);
      }
    }else if(trip&&trip.target!==key)trip=null;
    if(!focus||main.dataset.passageReady)return;
    main.dataset.passageReady='yes';
    main.addEventListener('click',e=>{
      if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
      const a=e.target.closest('a'), section=a?.closest('.river,.source-plate,.parallel-passage');
      if(!section||!a.hash)return;
      trip={from:current().split('/')[1],type:section.classList[0],top:section.getBoundingClientRect().top,
        target:a.hash.slice(1),spot:section.dataset.highlight,offset:section.querySelector('.enlarged .plate-window')?.scrollLeft};
    });
  }
  window.folioExtension=ctx=>{
    const {main,focus,tab,id,D}=ctx;
    if(focus==='A01'||(tab==='page'&&id==='5'))river(main.querySelector('.bodytext'));
    for(const crop of main.querySelectorAll('.bodytext > a.crop'))addPlate(crop);
    const exercise=main.querySelector('#exercise');
    if(focus)addParallel(ctx);
    if(focus==='A01'&&exercise&&!main.querySelector('.philosophy-links'))
      exercise.insertAdjacentHTML('afterend',window.philosophyLinks(D.project));
    restorePosition(ctx);
  };
})();

;
(() => {
'use strict';
const D=window.FOLIO, $=sel=>document.querySelector(sel), root=document.documentElement, main=$('#content');
const L=D.lessons,P=D.pages,lesson=new Map(L.map(l=>[l.id,l])), storage='prismind.'+D.project+'.v1',mono=root.hasAttribute('data-ink');
const E=t=>String(t??'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[x]));
const N=n=>String(n).padStart(2,'0');
const lab=(n,a)=>n===a?String(n):n+'–'+a,topic=l=>'<a class="unit-link" href="#lesson/'+l.id+'">'+l.id+'　'+E(l.title)+'</a>';
const blank={last:'',done:{},marked:{},notes:{},answers:{},mode:'text',theme:'dark'};
let state=structuredClone(blank),focus='',zoom=1;
function fail(){ $('#local').textContent='浏览器未允许本地保存，请导出笔记。' }
try {state={...state,...JSON.parse(localStorage.getItem(storage)||'{}')};} catch {fail()}
function persist(){
 try {
   if(study?.store)study.store(storage);
   else localStorage.setItem(storage,JSON.stringify(state));
 }catch{fail()}
}
const current=()=>location.hash.slice(1)||'home', tally=()=>L.filter(l=>state.done[l.id]).length;
const study=D.choices?window.createWorldStudy({D,E,L,P,main,state,persist,lesson,render,current,tally}):null;
const home='../../LINZHI/KnowledgeGrove/index.html';
function theme(){root.dataset.paper=state.theme;$('#tone').textContent=state.theme==='dark'?'亮色':'暗色'}
theme();
$('#tone').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';theme();persist()};
$('#source').textContent=D.spectrum+'　/　'+D.project+' · '+P.length+' 页';
function navRow(l){
 return `<a class="lessonrow" href="#lesson/${l.id}" ${l.id===focus?'aria-current="page"':''}><span>${l.id}</span><b>${E(l.title)}</b><small>${state.marked[l.id]?'◇ ':''}${state.done[l.id]?'已学':lab(...l.pages)+' 页'}</small></a>`
}
function outline(first) {
 return D.modules.map(m=>`<details class="module" ${m.lessons.includes(first)?'open':''}>
 <summary><span>${m.id}</span><b>${E(m.title)}</b><small>${m.lessons.filter(k=>state.done[k]).length} / ${m.lessons.length}</small></summary>
 ${m.lessons.map(i=>navRow(lesson.get(i))).join('')}</details>`).join('')
}
function front(){
 let l=lesson.get(state.last)||L[0],start=state.last?'继续学习':'开始学习';
 return `<div class="front"><section class="intro"><div class="idline">${D.project}　 /　${D.english}　 /　${L.length} 课</div>
 <h1>${E(D.title)}</h1><p class="lead">${E(D.desc)}</p>
 <div class="measures"><div class="between fine">已学 ${tally()} / ${L.length} 课 <span>${D.modules.length} 个单元</span></div><progress value="${tally()}" max="${L.length}"></progress></div>
 <a class="primary" href="#lesson/${l.id}">${start}　${l.id}　→</a>
  <div class="sidenote"><a href="#${D.guide||'page/'+D.start}">${D.action}　↗</a><a href="#pages">整册页目　${P.length} 页</a></div>
 </section><section><div class="between chapterhead"><h2>课程目录</h2><button data-do="all">全部展开</button></div>${outline(l.id)}</section></div>`
}
function allpages(){
 return `<div class="reading"><div class="idline">${D.project}　 /　阅读索引</div><h1>全册页目</h1><p class="lead">${D.extra}。</p>`+
 D.sections.map(([n,title],i)=>`<details class="module" ${i===0?'open':''}><summary><span>${N(n)}</span><b>${E(title)}</b><small>${(D.sections[i+1]?.[0]||P.length+1)-n} 页</small></summary>`+
 P.slice(n-1,(D.sections[i+1]?.[0]||P.length+1)-1).map(p=>`<a class="lessonrow" href="#page/${p.n}"><span>${N(p.n)}</span><b>${E(p.title)}</b><small>${p.lesson||'查阅'}</small></a>`).join('')+'</details>').join('')+'</div>'
}
// Public diagrams are composed from labels and exercise data, not page crops.
function crop(p,_,label) {
  const link=(art)=>`<a href="#page/${p.n}" class="crop study-diagram" aria-label="${E(label||p.title)}">${art}</a>`;
  if(D.project==='P19')return focus?link(''):'';
  if(!label)return '';
  if(D.project==='P16'){
    if(p.n===5){
      const x=label.startsWith('起初')?44:162;
      return link(`<svg viewBox="0 0 211 80" aria-hidden="true" fill="none" stroke="#444">
        <path d="M0 10Q50 20 105 9T211 10 M0 70Q50 60 105 70T211 70 M4 30H65 M55 26L65 30L55 34 M143 30H205 M195 26L205 30L195 34"/>
        <path d="M85 36L95 24L122 23L129 37L107 41Z" fill="#666"/>
        <ellipse cx="${x}" cy="42" rx="16" ry="6" fill="#222"/>
        <path d="M0 53 Q86 56 106 48T211 56"/></svg>`);
    }
    const labels={
      9:['火光　 →　 器物　 →　 影子','囚徒面向洞壁，只看见影子'],
      17:['看房屋　　屋顶 ⇄ 地基','看航行　　上游 → 下游'],
      40:['必要劳动 6 小时　 ＋　 剩余劳动 6 小时　　 100%','必要劳动 4 小时　 ＋　 剩余劳动 8 小时　　 200%'],
      46:['塔夫利达省部分县　　 农户占比　　 播种面积占比','少地户　　 　　  　　 约 2/5　　 　　 约 1/8','富裕户　　 　　  　　 约 1/5　　 　　 超过一半'],
      58:['实践 → 感性认识 → 理性认识 → 回到实践','检验判断，提出新问题']
    }[p.n];
    if(labels)return link(`<svg viewBox="0 0 480 ${30+labels.length*32}" aria-hidden="true">
      ${labels.map((s,i)=>`<text text-anchor="middle" x="240" y="${34+i*32}" fill="#222" font-size="16">${s}</text>`).join('')}</svg>`);
  }
  if(D.project==='P20'){
    if(p.n===3){
      const stage=['Cross','F2L','OLL','PLL'].findIndex(key=>label.startsWith(key));
      const face=(transform,base,kind)=>{
        const marks=Array.from({length:9},(_,i)=>{
          const x=i%3,y=Math.floor(i/3);
          const done=kind==='top'?(stage===0?(x===1||y===1):stage>=2):
            stage===0?y===0&&x===1:y>0||stage===3;
          return `<rect x="${x*20}" y="${y*20}" width="20" height="20" fill="${done?base:'#bbb'}" stroke="#222"/>`;
        });
        return `<g transform="${transform}">${marks.join('')}</g>`;
      };
      return link(`<svg viewBox="0 0 140 140" aria-hidden="true">
        ${face('matrix(1 -.5 1 .5 10 40)',stage===0?'white':'#ffda26','top')}
        ${face('matrix(1 .5 0 1 10 40)','#c84c4a','left')}
        ${face('matrix(1 -.5 0 1 70 70)','#538e57','right')}</svg>`);
    }
    const id=({'小鱼 1-1':'27','小鱼 1-2':'26','三棱 1-1 · Ua':'Ua','三棱 1-2 · Ub':'Ub',
               '定向示例 · Sune':'27'})[label];
    const q=D.explorer.atlas.find(item=>item.id===id);
    if(q){
      const palette={'黄':'#ffdf57','红':'#d95548','橙':'#f19042','绿':'#42a375','蓝':'#4487b2','·':'#ddd'};
      const order=[-1,17,16,15,-1,20,0,1,2,14,19,3,4,5,13,18,6,7,8,12,-1,9,10,11,-1];
      return link(`<svg viewBox="0 0 110 110" aria-hidden="true">${order.map((v,i)=>v<0?'':`<rect x="${6+i%5*20}" y="${6+Math.floor(i/5)*20}" width="18" height="18" fill="${palette[q.tiles[v]]}" stroke="#333" rx="2"/>`).join('')}</svg>`);
    }
    return `<p class="public-step">${E(label)}</p>`;
  }
  return `<h3>${E(label)}</h3>`;
}

function flow(p){
 let html='',refs=[],seen=new Set();
 for(const [kind,value,title,text] of p.flow){
  if(kind==='table'){
    const [head,...rows]=value;
    const caption=D.project==='P18'&&p.n===3&&head[0]==='公开称谓'
      ? '<caption class="duty-source">盐城市教育局领导分工（2026 年 1 月）[C12]</caption>' : '';
    html+=`<div class="tablewrap" tabindex="0"><table>${caption}<thead><tr>${head.map(c=>'<th scope="col">'+E(c)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+E(c)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
  }else if(kind==='fig')html+=crop(p,value,title);
  else if(kind==='item')html+='<div class="game"><div><b>'+E(title)+'</b><p>'+E(text)+'</p></div></div>';
  else if(kind==='h'||/^(课堂讨论|再想一步|对读 |延伸阅读|读图|例题与练习)$/.test(value))html+='<h3>'+E(value)+'</h3>';
  else html+='<p'+(kind==='small'?' class="fine"':'')+'>'+E(value)+'</p>'
 }
 for(const [h,t] of p.links){
  if(seen.has(h))continue;seen.add(h);
  if(typeof h==='number')refs.push(`<a href="#page/${h}">第 ${h} 页 · ${E(P[h-1].title)}</a>`);
  else refs.push(`<a href="${E(h)}" rel="noopener noreferrer" target="_blank">${E(t||new URL(h).hostname)} ↗</a>`)
 }
 return `<div class="bodytext">${html}</div>`+(refs.length?' <details class="refs"><summary>页内引文与链接　'+refs.length+'</summary>'+refs.join('')+'</details>':'')
}
function bar(pos,arr,href,name){
 const a=arr[pos-1],b=arr[pos+1];
 return `<div class="turns">${a?'<a href="'+href(a)+'">←　上一'+name+'</a>':'<a href="#home">课程目录</a>'}<small>${pos+1} / ${arr.length}</small>${b?'<a href="'+href(b)+'">下一'+name+'　→</a>':'<a href="#home">返回课程</a>'}</div>`
}
function page(p){
 return `<article class="reading leafpage"><div class="between"><a href="#pages">←　全册页目</a>${p.lesson?topic(lesson.get(p.lesson)):''}</div><h1>${E(p.title)}</h1>${bar(p.n-1,P,a=>'#page/'+a.n,'页')}${flow(p).replace('<details class="refs"','<details class="refs" open')}
 ${bar(p.n-1,P,a=>'#page/'+a.n,'页')}</article>`
}
function notes(l){
 if(study)return study.block(l);
 return `<section class="study" id="exercise"><div class="idline">课后思考　 /　${l.id}</div><h2>${E(l.question)}</h2>

 <details class="solution"><summary>查看参考思路</summary><p>${E(l.answer)}</p></details>
 <label class="memo">本课笔记<textarea data-field="notes" rows="3" placeholder="记录疑问、练习结果或下次要核对的地方。">${E(state.notes[l.id])}</textarea></label>
 <div class="between"><button data-do="done" aria-pressed="${!!state.done[l.id]}" class="primary">${state.done[l.id]?'已学完　✓':'标记学完'}</button><span class="fine" id="saved" aria-live="polite">${tally()} / ${L.length} 课</span></div></section>`
}
function session(l){
 const [a,b]=l.pages;

 const links=D.links.filter(r=>r[0]===l.id);
 const title=D.project==='P18' ? E(l.title).replace('一级调研员','<span class="rank-title">一级调研员</span>') : E(l.title);
 const paged=P.slice(a-1,b).map(p=>`<section class="passage"><div class="where"><a href="#page/${p.n}">${D.project}　/　第 ${p.n} 页</a>${a!==b?' · '+E(p.title):''}</div>${flow(p)}</section>`).join('');
 const bridges=links.map(([,school,code,title,t])=>`<a class="bridge" href="${home}#${({数林:'shu',世林:'shi',哲林:'zhe',智林:'zhi',语林:'yu',艺林:'yi',音林:'yin'})[school]||school}/${encodeURIComponent(code)}"><span>${E(school.replace('林','谱'))}　${E(code)}　${E(title)} ↗</span><p>${E(t)}</p></a>`).join('');
 return `<div class="split"><aside><a class="fine" href="#home">←　返回课程目录</a>${outline(l.id)}</aside>
 <article class="lesson"><div class="between"><span class="idline">${D.project}　 /　${E(l.unit)}　 /　${l.id}</span><button data-do="mark" aria-pressed="${!!state.marked[l.id]}">${state.marked[l.id]?'◆ 已收藏':'◇ 收藏'}</button></div>
 <h1>${title}</h1><p class="lead">${E(l.summary)}</p><div class="keys">${l.keywords.map(t=>`<button data-term="${E(t)}">${E(t)}</button>`).join('')}</div>
 <div class="modes"><button data-do="practice">自测与笔记 ↓</button></div>
 ${paged}<p class="fine smallprint">${['P17','P18','P21'].includes(D.project)?'机构、区划与榜单数据沿用原稿的时间与统计口径。':''}</p>
 ${notes(l)}${bridges?'<h2>联读</h2>'+bridges:''}${bar(L.indexOf(l),L,x=>'#lesson/'+x.id,'课')}</article></div>`
}


function notebook(){
 const saved=L.filter(l=>['notes','answers','done','marked'].some(k=>state[k][l.id])||study?.has(l));
 return `<div class="reading"><div class="idline">${D.project}　 /　${tally()} 课已学</div><div class="between"><h1>学习笔记</h1><button data-do="export" ${saved.length?'':'disabled'}>导出文字</button></div>
 ${saved.map(l=>`<section class="entry">${navRow(l)}${study?.recap(l)||''}${state.answers[l.id]?'<small>'+(study?'旧版回答':'我的回答')+'</small><p>'+E(state.answers[l.id])+'</p>':''}${state.notes[l.id]?'<small>笔记</small><p>'+E(state.notes[l.id])+'</p>':''}</section>`).join('')||'<p>收藏的课程、已学标记、作答和笔记会出现在这里。</p><a class="primary" href="#home">返回课程</a>'}</div>`
}
function download(){
 const lines=[D.title+'　学习记录'];
 for(const l of L){
   if(!['notes','answers','done','marked'].some(k=>state[k][l.id])&&!study?.has(l))continue;
   lines.push('',l.id+' '+l.title+(state.done[l.id]?'　已学':'')+(state.marked[l.id]?'　已收藏':''),D.project+' 第 '+lab(...l.pages)+' 页');
   if(state.answers[l.id])lines.push(l.question,state.answers[l.id]);
   if(study?.has(l))lines.push(...study.summary(l));
   if(state.notes[l.id])lines.push('笔记',state.notes[l.id]);
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));a.download=D.title+'-学习记录.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
const norm=x=>x.toLocaleLowerCase().normalize('NFKC').replace(/\s+/g,'');
const index=P.map(p=>{
 const l=lesson.get(p.lesson),body=p.flow.flatMap(([,v,t,b])=>[v,t,b]).flat(3).join(' ');
 return {p,body,flat:norm(body),meta:norm(p.title+(l?l.id+l.title+l.keywords.join(' ')+l.question+l.summary+(D.choices?.[l.id]?.map(q=>q.prompt).join(' ')||''):''))}
});
function excerpt(body,at,size){
 // Search ignores spacing and normalises ligatures. Keep the original typography in excerpts.
 let low=0,high=body.length;
 while(low<high){
  const mid=(low+high+1)>>1;
  if(norm(body.slice(0,mid)).length<=at)low=mid;else high=mid-1;
 }
 const start=Math.max(0,low-16),end=low+Math.max(52,size+16);
 return (start?'…':'')+body.slice(start,end)+(end<body.length?'…':'');
}
function filter(){
 const key=norm($('#term').value),o=[];
 for(const {p,body,flat,meta} of index){
   const n=flat.indexOf(key),head=meta.includes(key);
   if(!key||(!head&&n<0))continue;
   const l=lesson.get(p.lesson);
   const brief=n<0&&l?l.summary:excerpt(body,Math.max(0,n),key.length);
   o.push(`<div class="result"><b>${E(p.title)}</b><p>${E(brief)}</p><div>${l?'<a href="#lesson/'+l.id+'">进入 '+l.id+' →</a>':''}<a href="#page/${p.n}">阅读第 ${p.n} 页 ↗</a></div></div>`)
 }
 $('#matches').textContent=key?'匹配 '+o.length+' 页':'共 '+P.length+' 页，可搜索正文、图例、作品名和附录。';
 $('#hits').innerHTML=o.join('');$('#hits').scrollTop=0;
}
function search(t=''){
 $('#term').value=t;filter();$('#find').showModal();$('#term').focus();$('#term').select()
}
$('#seek').onclick=()=>search();$('#term').oninput=filter;
$('#hits').onclick=e=>{if(e.target.closest('a'))$('#find').close()};
function render(reset=true){
 const [tab,id]=current().split('/');
 const l=tab==='lesson'?lesson.get(id):null,p=tab==='page'?P[Number(id)-1]:null;
 if(reset)zoom=1;
 focus=l?.id||'';
 if(l){state.last=l.id;persist()}
 document.title=(l?l.title+' · ':p?'第 '+p.n+' 页 · ':'')+D.title+' · '+D.spectrum;
 main.innerHTML=l?session(l):p?page(p):tab==='pages'?allpages():tab==='notebook'?notebook():front();
 for(const a of document.querySelectorAll('.topline nav a')){
    if(a.hash==='#'+(l?'home':p?'pages':tab))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 }
 if(reset){window.scrollTo(0,0);main.focus({preventScroll:true})}
 const list=$('.split aside'),active=$('.split aside [aria-current]');
 if(list&&active)list.scrollTop=active.offsetTop-list.clientHeight*.37;
 study?.mount(reset);
}
main.oninput=e=>{
 const k=e.target.dataset.field;if(!k||!focus)return;
 state[k][focus]=e.target.value;persist();$('#saved').textContent='已记录'
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.term){search(b.dataset.term);return}
 const op=b.dataset.do;
 if(op==='close')$('#find').close();
 if(op==='all'){
   const open=b.textContent==='全部展开';
   for(const d of document.querySelectorAll('details.module'))d.open=open;
   b.textContent=open?'收起全部':'全部展开'
 }
 if(op==='done'||op==='mark'){
   const k=op==='done'?'done':'marked';state[k][focus]=!state[k][focus];persist();
   b.setAttribute('aria-pressed',String(state[k][focus]));
   b.textContent=op==='done'?(state.done[focus]?'已学完　✓':'标记学完'):(state.marked[focus]?'◆ 已收藏':'◇ 收藏');
   $('#saved').textContent=tally()+' / '+L.length+' 课';
   const panel=$('aside'),old=panel.scrollTop;
   panel.innerHTML='<a class="fine" href="#home">←　返回课程目录</a>'+outline(focus);panel.scrollTop=old;
 }
 if(op==='practice'){
   if(study&&current().split('/')[2]!=='quiz')location.hash='lesson/'+focus+'/quiz';
   else $('#exercise').scrollIntoView({block:'start'});
 }
 if(op==='export')download()
});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!$('#find').open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('textarea,input,select')){
   e.preventDefault();search()
 }
});
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus()};
window.addEventListener('hashchange',()=>render());
render();
})();
