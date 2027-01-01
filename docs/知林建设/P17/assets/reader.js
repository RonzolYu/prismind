/* Only the two geography handbooks include this script. Keep the original
   text responses in state.answers for reading and export. */
window.createWorldStudy = function (ctx) {
  'use strict';
  const {D,E,main,state,persist,lesson,current,tally}=ctx;
  const records=state.picks??={};
  const code=i=>String.fromCharCode(65+i);
  const letters=a=>a.map(code).join('、');
  const phrase=s=>E(s).replace(/一级调研员|领导分工|市政府驻区|广西壮族自治区/g,'<span class="rank-title">$&</span>');
  const missed=(q,a)=>q.options.flatMap(([,right],i)=>right&&!a.includes(i)?[i]:[]);
  const wrong=(q,a)=>a.filter(i=>!q.options[i][1]);
  const result=(q,a)=>[wrong(q,a).length?'误选 '+letters(wrong(q,a)):'',missed(q,a).length?'漏选 '+letters(missed(q,a)):''].filter(Boolean).join('，')||'选择正确';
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
        const tag=!submitted?'':checked?(right?'选对':'误选'):right?'漏选':'已排除';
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
    window.folioExtension?.({...ctx,focus:l?.id||'',tab,id,allAnswered:complete(l)});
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
  return {block,recap,summary,has,mount};
};


;
/* P17 uses the text tables in the local edition. Nothing is fetched or
   inferred from the contemporary status of an administration. */
(() => {
  'use strict';
  const kinds={seat:'首都与驻地',system:'制度要点',units:'行政区划',language:'常用语言'};
  const featured='专题';
  const rowsAt=(p,index=0)=>p.flow.filter(([kind])=>kind==='table')[index][1].slice(1);
  const colName=t=>t.replace(/\*$/,'');
  const jump=(node)=>{
    node.scrollIntoView({block:'center'});
    node.focus({preventScroll:true});
  };

  // The annex sometimes has a language in two table fragments beside
  // right-to-left text. Rejoin the Chinese suffix, never the local name.
  function spoken(row){
    const cells=row.slice(1,4).join('');
    return /[\u0590-\u06ff]/.test(cells)?cells.match(/[\p{Script=Han}、（）]+$/u)?.[0]||row[3]:row[3];
  }

  function records(P){
    const topics=new Map(),groups=new Map([[featured,[]]]),all=new Map();
    for(const n of [4,5]){
      for(const [name,system,units,num] of rowsAt(P[n-1])){
        const p=P[Number(num)-1];
        const entry={key:p.lesson,name,system,units,topic:p.n,guide:n};
        topics.set(name==='巴勒斯坦'?'巴勒斯坦国':name,entry);
        all.set(entry.key,entry);
        groups.get(featured).push(entry);
      }
    }
    // Mainland and regional topics retain their specific scopes. The
    // national annex row for China is independent of those four topics.
    for(const entry of groups.get(featured).slice(0,4)){
      const intro=P[entry.topic-1].flow[0][1].split('　');
      entry.seat=intro[0];
      entry.note=intro.slice(1).join('　');
    }
    for(const p of P.slice(66,77)){
      const area=p.title.split('国家与首都')[0];
      if(!groups.has(area))groups.set(area,[]);
      const noteParts=p.flow.slice(3).filter(([k])=>k==='p').map(([,t])=>t).join('')
        .replace(/^注/,'').split(/　|(?<=。)(?=瑙鲁|帕劳)/).map(s=>s.replace(/^\*\s*/,''));
      for(const [i,row] of rowsAt(p).entries()){
        const name=colName(row[0]);
        const item=topics.get(name)||{key:'n'+p.n+'-'+(i+1),name};
        Object.assign(item,{area,annex:p.n,annexName:name,seat:row[4],language:spoken(row),
          note:noteParts.find(t=>t.startsWith(name+'，'))?.slice(name.length+1)||''});
        if(name==='中国'){
          // Section 3 uses the national name in the example, and p.4
          // explicitly distinguishes the national and mainland scopes.
          const [system,systemNote]=rowsAt(P[2]).find(row=>row[2]===name);
          const totals=P[3].flow.find(([k,v])=>k==='p'&&v.startsWith('计数说明'))[1].split('　')[1];
          const cut=totals.indexOf('。');
          Object.assign(item,{system,systemNote,systemPage:3,guide:4,
            units:totals.slice(0,cut),unitsNote:totals.slice(cut+1)});
        }
        groups.get(area).push(item);
        all.set(item.key,item);
      }
    }
    return {groups,all};
  }

  function compare({D,P,E,main,current},db){
    const {all,groups}=db;
    const [,left,right,param,origin]=current().split('/');
    const source=all.get(origin)?.topic?origin:'';
    const resolve=k=>all.get(k?.replace(/^r/,''));
    const a=resolve(left)||all.get('H09');
    const b=resolve(right);
    const pair=[a,b&&b!==a?b:all.get(a.key==='F02'?'H09':'F02')];
    const scope=pair.map((r,i)=>r.area&&(!r.topic||[left,right][i]?.startsWith('r'))?r.area:featured);
    const display=(r,i)=>scope[i]===featured?r.name:r.annexName;
    let field=Object.hasOwn(kinds,param)?param:'seat';
    const date='2026 年 12 月增订版';
    const example=(x,y,k,t)=>`<a href="#compare/${x}/${y}/${k}${source?'/'+source:''}">${t} ↗</a>`;
    const cite=(n,t)=>`<a href="#page/${n}">${t} · 第 ${n} 页 ↗</a>`;
    document.title='国家与首都 · '+D.title;
    main.innerHTML=`<article class="reading rg-compare" aria-labelledby="rg-title">
      <div class="between rg-overline"><a href="#home">← 课程目录</a>${source?`<a href="#lesson/${source}">返回 ${source}</a>`:''}<a href="#page/66">附表说明 ↗</a></div>
      <h1 id="rg-title">国家与首都</h1>
      <p class="rg-edition">${E(D.project)} · ${E(date)} · 双地区对读</p>
      <section class="rg-pickers" aria-label="选择两个国家或地区"></section>
      <div class="rg-fields" role="group" aria-label="选择同一字段">
        ${Object.entries(kinds).map(([k,t])=>`<button data-field17="${k}" type="button">${t}</button>`).join('')}
      </div>
      <div class="rg-content" aria-live="polite" aria-atomic="true"></div>
      <section class="rg-examples"><h2>换一组对读</h2>
        ${example([...all.values()].find(r=>r.name==='中国').key,'A01','units','全国与大陆地区 · 统计范围')}
        ${example('H09','F02','seat','荷兰与南非 · 首都分工')}
        ${example('A05','C02','system','日本与德国 · 政体与分权')}
        ${example('A02','A03','units','中国香港与中国澳门 · 分区用途')}
      </section>
      <p class="fine">「专题」收录 46 个国家和地区。按洲查阅 195 国附表，分区沿用第 66 页。中国的全国数据与四个分列专题各按原表范围展示。讲义版次与原始资料发布日期分别核对。</p>
    </article>`;
    const book=main.querySelector('.rg-compare');
    const pickers=book.querySelector('.rg-pickers');
    const content=book.querySelector('.rg-content');
    const makeOptions=(rows,value,disabled)=>rows.map(([key,text])=>
      `<option value="${E(key)}"${key===value?' selected':''}${key===disabled?' disabled':''}>${E(text)}</option>`).join('');
    function controls(){
      pickers.innerHTML=pair.map((r,i)=>{
        const side=i?'乙':'甲',area=scope[i];
        return `<div class="rg-selector" data-side17="${side}">
          <label><span>${side}　范围</span><select data-scope17="${i}" aria-label="${side}的查找范围">
            ${makeOptions([...groups].map(([g,list])=>[g,g+' · '+list.length]),area)}
          </select></label>
          <label><span>国家或地区</span><select data-place17="${i}" aria-label="${side}的国家或地区">
            ${makeOptions(groups.get(area).map(x=>[x.key,display(x,i)]),r.key,pair[1-i].key)}
          </select></label>
        </div>`;
      }).join('');
    }
    function describe(r,i){
      const topicOnly=field==='system'||field==='units';
      const sourcePage=topicOnly?r[field+'Page']||r.guide:r.annex||(field==='seat'?r.topic:null);
      const prompt=r[field]||'—';
      const parts=prompt.match(/[^、]+、?/g)||[prompt];
      const label=parts.map(s=>s.length<=10?'<span>'+E(s)+'</span>':E(s)).join('');
      let note=topicOnly?r[field+'Note']:r.note;
      if(!r[field])note=topicOnly?'本册没有对应口径的专题，附表未列此项。':'195 国附表未单列这一地区的常用语言。';
      const refs=[];
      if(sourcePage)refs.push(cite(sourcePage,sourcePage===3?'导读':topicOnly?'速查':r.annex?'附表':'专题'));
      if(r.topic)refs.push(`<a href="#lesson/${r.key}">${r.key} 专题 ↗</a>`);
      return `<section class="rg-place" data-id17="${r.key}">
        <h2><span>${i?'乙':'甲'}</span>${E(display(r,i))}</h2>
        <p class="rg-value">${label}</p>
        ${note?`<p class="rg-note">${E(note)}</p>`:''}
        <div class="rg-cites">${refs.join('')}</div>
      </section>`;
    }
    function refresh(update){
      for(const el of book.querySelectorAll('[data-field17]')){
        el.setAttribute('aria-pressed',String(el.dataset.field17===field));
      }
      const hint={
        seat:'首都、政府驻地和议会驻地可能分处不同城市。',
        system:'先核对政府如何产生，再看中央与地方怎样分权。',
        units:'只比较表内列明的层级。地域分组不能与行政单位相加。',
        language:'按附表列举日常用语，次序不表示人数或法律地位。'
      };
      content.innerHTML=`<div class="rg-columns">${pair.map(describe).join('')}</div><p class="rg-tip">${hint[field]}</p>`;
      const ids=pair.map((r,i)=>(r.topic&&scope[i]!==featured?'r':'')+r.key);
      lastCompare='#compare/'+ids.join('/')+'/'+field+(source?'/'+source:'');
      if(update){
        const url=lastCompare;
        try{history.replaceState(history.state,'',url)}catch{location.hash=url}
      }
    }
    controls();
    refresh(false);
    pickers.onchange=event=>{
      const select=event.target;
      const i=Number(select.dataset.scope17??select.dataset.place17);
      if(select.hasAttribute('data-scope17')){
        scope[i]=select.value;
        const items=groups.get(scope[i]);
        if(!items.includes(pair[i]))pair[i]=items.find(r=>r!==pair[1-i]);
      }else pair[i]=all.get(select.value);
      const focusKey=select.hasAttribute('data-scope17')?'scope':'place';
      controls();refresh(true);
      pickers.querySelector(`[data-${focusKey}17="${i}"]`).focus({preventScroll:true});
    };
    book.onclick=event=>{
      const button=event.target.closest('[data-field17]');
      if(button){field=button.dataset.field17;refresh(true)}
    };
  }

  // Repeated header groups are read down the left half, then the right.
  // Only the header is repeated visually on wide screens. Each province
  // occurs exactly once in the DOM and keeps its native table row.
  function reflowTables(body,p,E){
    const nodes=[...body.querySelectorAll('.tablewrap')];
    function table(head,rows,{dual,label,id}={}){
      const headers=head.map(c=>`<th scope="col">${E(c)}</th>`).join('');
      const sizing=dual?` style="--count:${Math.ceil(rows.length/2)};--cells:${head.length}"`:'';
      const cls=dual?'rg-dual':head.length>3?'rg-list':'';
      return `<div class="tablewrap rg-grid ${cls}"${sizing}>
        <table ${id?`data-table17="${id}"`:''}>
          ${label?`<caption>${E(label)}</caption>`:''}
          <thead><tr>${headers}</tr>${dual?`<tr aria-hidden="true">${headers}</tr>`:''}</thead>
          <tbody>${rows.map(row=>`<tr>${row.map((cell,i)=>`<td data-col17="${E(head[i])}">${E(cell)||'—'}</td>`).join('')}</tr>`).join('')}</tbody>
        </table></div>`;
    }
    p.flow.filter(([k])=>k==='table').forEach(([,data],i)=>{
      const [head,...rows]=data;
      const half=head.length/2;
      const dual=half>=2&&Number.isInteger(half)&&head.slice(0,half).every((h,j)=>head[half+j]===h);
      if(dual){
        const all=[...rows.map(row=>row.slice(0,half)),...rows.map(row=>row.slice(half))].filter(r=>r.some(Boolean));
        const opts=p.n===6?{label:'22 个省',id:'province'}:{};
        nodes[i].outerHTML=table(head.slice(0,half),all,{dual,...opts});
      }else if(p.n===6&&i===1){
        nodes[i].outerHTML=table(['自治区','首府','简称'],rows.slice(0,5),{id:'region'})+
          table(['直辖市','市政府驻区','简称'],rows.slice(5),{id:'city'});
      }else nodes[i].outerHTML=table(head,rows);
    });
  }

  // A single link annotation can break across print lines. Use the complete
  // text of the source block, in print order, with each unique URL once.
  function sources(body,p,E){
    const refs=body.parentElement.querySelector('.refs');
    if(!refs)return;
    const links=[...refs.querySelectorAll('a[target="_blank"]')];
    if(!links.length)return;
    const names=[],remove=[];
    let inside=false;
    for(const line of body.children){
      if(!line.matches('p.fine')){inside=false;continue}
      if(/^资料　/.test(line.textContent)){
        names.push(line.textContent.slice(3));
        inside=true;
      }else if(inside)names[names.length-1]+=line.textContent;
      if(inside)remove.push(line);
    }
    const labels=names.flatMap(s=>s.split('•')).map(s=>s.trim()).filter(Boolean);
    if(labels.length!==links.length)return;
    for(const line of remove)line.remove();
    const panel=document.createElement('section');
    panel.className='rg-sources';
    panel.innerHTML=`<h3>资料与出处 <span>第 ${p.n} 页 · 需联网</span></h3>`;
    links.forEach((a,i)=>{
      a.innerHTML=`<span>${(i+1).toString().padStart(2,'0')}</span><span>${E(labels[i])} ↗</span>`;
      panel.append(a);
    });
    body.after(panel);
    const remaining=refs.querySelectorAll('a').length;
    if(!remaining)refs.remove();
    else refs.querySelector('summary').textContent='页内链接　'+remaining;
  }

  // Re-evaluate review rows on every submission and retry, even if the
  // rest of the article is left in place by the shared reader.
  function pinpoint({main,P,state,E}){
    const areas=rowsAt(P[5],1),record=state.picks.A01?.[0]?.submitted;
    const extra=main.querySelector('#reading-extra');
    const task=main.querySelector('.pick-card');
    extra.replaceChildren();
    for(const row of main.querySelectorAll('.rg-target')){
      row.classList.remove('rg-target');
      row.removeAttribute('tabindex');
      row.querySelector('.rg-back')?.remove();
    }
    if(!record)return;
    const targets=[
      {name:'广西壮族自治区',field:'首府',miss:0,error:1},
      {name:'北京市',field:'市政府驻区',miss:2,error:3}
    ].filter(t=>!record.includes(t.miss)||record.includes(t.error));
    if(!targets.length)return;
    const box=document.createElement('section');
    box.className='rg-redo';
    box.innerHTML='<h3>对照需要回看的行</h3>';
    extra.append(box);
    for(const {name,field} of targets){
      const [,seat]=areas.find(row=>row[0]===name);
      const row=[...main.querySelectorAll('[data-table17] tbody tr')].find(tr=>tr.cells[0].textContent===name);
      const summary=`<span>${E(name)}</span><span>${E(field)}　${E(seat)}</span>`;
      if(!row){
        box.insertAdjacentHTML('beforeend',`<p>${summary}</p>`);
        continue;
      }
      row.classList.add('rg-target');
      row.tabIndex=-1;
      const go=document.createElement('button');
      go.type='button';go.innerHTML=summary+'<span>原行 ↑</span>';
      go.onclick=()=>jump(row);
      box.append(go);
      const back=document.createElement('button');
      back.type='button';back.className='rg-back';back.textContent='回题 ↓';
      back.onclick=()=>jump(task.querySelector('[data-retry]')||task);
      row.cells[0].append(back);
    }
  }

  let index=null,lastCompare='';
  window.folioExtension=ctx=>{
    const {D,main,tab,id,P,E,lesson,focus}=ctx;
    if(tab==='compare'){
      index??=records(P);
      compare(ctx,index);
      return;
    }
    const home=main.querySelector('.front .sidenote');
    if(home&&!home.querySelector('a[href="#compare"]')){
      const source=home.querySelector('a[href="#page/'+D.start+'"]');
      source.insertAdjacentHTML('beforebegin','<a class="rg-enter" href="#compare">国家与首都　双地区对读 →</a>');
      source.textContent='195 国附表 ↗';
    }
    const backLink=main.querySelector('.leafpage > .between, .lesson > .between');
    if(backLink&&lastCompare&&!backLink.querySelector('.rg-resume')){
      backLink.insertAdjacentHTML('beforeend',`<a class="rg-resume" href="${E(lastCompare)}">返回对读 ↗</a>`);
    }
    if(tab==='home'||tab==='notebook'||tab==='pages')lastCompare='';
    if(!focus)return;
    const l=lesson.get(focus);
    const passages=main.querySelectorAll('.passage');
    for(const [i,passage] of passages.entries()){
      const p=P[l.pages[0]-1+i],body=passage.querySelector('.bodytext');
      if(body&&!body.hasAttribute('data-reflow17')){
        reflowTables(body,p,E);
        sources(body,p,E);
        body.setAttribute('data-reflow17','');
      }
    }
    if(l.pages[0]<60&&!main.querySelector('.rg-join')){
      const other=id==='A05'?'C02':id==='F02'?'H09':'A05';
      const field=id==='A01'?'units':'seat';
      passages[0].querySelector('.where').insertAdjacentHTML('beforeend',`<a class="rg-join" href="#compare/${id}/${other}/${field}/${id}">选另一地对读 ↗</a>`);
    }
    if(id==='A01')pinpoint(ctx);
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
function persist(){try{localStorage.setItem(storage,JSON.stringify(state))}catch{fail()}}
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
 <div class="sidenote"><a href="#page/${D.start}">${D.action}　↗</a><a href="#pages">整册页目　${P.length} 页</a></div>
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
