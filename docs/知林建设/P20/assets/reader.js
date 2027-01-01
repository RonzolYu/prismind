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
/* Ludotone: keep exercise state independent of demonstrations and source checks. */
window.createPlayGuide = function(ctx) {
  'use strict';
  const {D,L,E,main,state,current,render,persist}=ctx;
  const find=s=>main.querySelector(s);
  const list=s=>Array.from(main.querySelectorAll(s));
  let route='', source=null, leaf=null, temporary='';
  // Each portal click can open a fresh tab. Only write the fields changed
  // in this tab, keeping the picks map that the question controls reference.
  let snapshot=structuredClone(state);
  const maps=new Set(['notes','answers','done','marked','modes','picks']);
  function store(storage){
    const latest=JSON.parse(localStorage.getItem(storage)||'{}')||{};
    for(const [field,other] of Object.entries(latest)){
      if(maps.has(field)&&other&&typeof other==='object'){
        const records=state[field]??={};
        for(const [id,value] of Object.entries(other)){
          if(JSON.stringify(records[id])===JSON.stringify(snapshot[field]?.[id]))records[id]=value;
        }
      }else if(field!=='last'&&state[field]===snapshot[field])state[field]=other;
    }
    localStorage.setItem(storage,JSON.stringify(state));
    snapshot=structuredClone(state);
  }
  // A direct link to a demonstration or ranking needs reflow, even for a
  // reader who usually prefers the printed page. Keep that preference intact.
  function mode(l){
    if(route!==current())temporary='';
    if(temporary)return temporary;
    if(/^lesson\/[^/]+\/(?:demo|rank-)/.test(current()))return 'text';
    return state.modes?.[l.id]||'text';
  }

  function progress(){
    const host=find('.front .intro');
    if(!host||find('.play-progress'))return;
    let completed=0;
    const review=[],pending=[];
    for(const l of L){
      const rows=state.picks?.[l.id]||[];
      const questions=D.choices[l.id];
      if(questions.every((q,i)=>rows[i]?.submitted))completed++;
      if(questions.some((q,i)=>rows[i]?.submitted&&q.options.some(([,right],j)=>right!==rows[i].submitted.includes(j))))review.push(l);
      else if(questions.some((q,i)=>!rows[i]?.submitted))pending.push(l);
    }
    const links=review.map(l=>`<a href="#lesson/${l.id}/quiz">${l.id}　${E(l.title)}</a>`);
    if(pending.length)links.push(`<a href="#lesson/${pending[0].id}/quiz">下一份自测　${pending[0].id} →</a>`);
    host.insertAdjacentHTML('beforeend',`<p class="play-note">随课自测只需点选。${D.project==='P21'?'榜单沿用讲义中的日期和统计口径。':'示范和讲义中的动手练习均可跳过。'}</p>
      <details class="play-progress"><summary>已答 ${completed} / ${L.length} 课　·　待订正 ${review.length} 课</summary>
      ${links.join('')||'<p>全部自测已答对。可从笔记页回看选择。</p>'}</details>`);
  }

  main.addEventListener('click',e=>{
    if(source&&e.target.closest('.play-source button:is([data-do=plus],[data-do=minus],[data-do=fit])')){
      requestAnimationFrame(()=>find('.play-line')?.scrollIntoView({block:'center',inline:'center'}));
    }
    const a=e.target.closest('a[href^="#page/"]');
    if(!a || current().startsWith('page/') || current()==='pages' || e.ctrlKey || e.metaKey)return;
    leaf={from:current(),y:window.scrollY};
  },true);
  function extend(view){
    const changed=route!==current();
    if(changed){source=null;temporary=''}
    route=current();
    if(view.focus){
      const modes=find('.lesson .modes');
      if(D.project!=='P21'&&!find('.play-hint')){
        const note=D.project==='P19'?'看图即可自测，拿牌和录像均可跳过。':'只需点选即可自测，无需拧魔方或计时。';
        modes.insertAdjacentHTML('afterend',`<p class="play-hint">${note}</p>`);
      }
      for(const title of list('.bodytext h3')){
        if(title.textContent==='课堂讨论')title.textContent='课堂讨论 · 选读';
      }
    }
    window.folioExtension?.({...view,playNavigated:changed});
    if(view.tab==='home')progress();

    if(view.tab==='page'&&leaf){
      const label=leaf.from.startsWith('lesson/')?'回到刚才的课文':'回到刚才的内容';
      find('.leafpage .between')?.insertAdjacentHTML('beforebegin',
        `<a class="play-back" href="#${E(leaf.from)}">← ${label}</a>`);
    }else if(changed&&leaf){
      if(leaf.from===current())window.scrollTo(0,leaf.y);
      leaf=null;
    }
  }
  return {mode,extend,store};
};

;
/* P20 · Reflowed source figures, a two-route comparison and a local OLL/PLL atlas. */
(() => {
  'use strict';

  // Cells are read from above. Rows go from back to front, columns from left to right.
  // Track the same two cubies throughout, including the white sticker of the corner.
  const common = [
    ['DF', 'UBR', '绿贴朝下，白贴朝后。'],
    ['UF', 'UBR', '绿贴从底面来到顶面。'],
    ['UF', 'UBR', '左层转动没有碰到这两块。'],
    ['UF', 'UFR', '两块都在顶层，白贴朝上。']
  ];
  const routes = [
    [...common, ['UF','UFR','保持原位，等待转前层。'],
      ['FR','DFR','绿贴朝右，白贴也朝右。'],
      ['FR','DFL','棱在右前槽，方向反了。角落在左前槽，白贴朝前。']],
    [...common, ['UL','UFL','两块移到左边。转 F 时，只有这只角会跟着走。'],
      ['UL','UFR','棱仍在左边，角回到右前，白贴朝右。'],
      ['UL','UFR','角和棱都留在顶层。绿贴朝上，白贴朝右。']]
  ];
  const stage = ['短打乱结束','前面半转','左面顺转','右面逆转','只在乙路转顶层','前面顺转','底面逆转'];
  const actions = ['打乱','F2','L',"R'",'U','F',"D'"];
  const layerLabels = [
    ['顶层','UB','UL','UR','UF','UBR','UFR','UFL'],
    ['中层','FR'],
    ['底层','DF','DFL','DFR']
  ];
  const cells = {UB:1,UBR:2,UL:3,UR:5,UFL:6,UF:7,UFR:8,FR:8,DFL:6,DF:7,DFR:8};

  function diagram(edge,corner){
    const layer=([name,...slots])=>{
      const mark=i=>slots.includes(edge)&&cells[edge]===i?
        '<span class="at-edge">棱</span>':slots.includes(corner)&&cells[corner]===i?
        '<span class="at-corner">角</span>':'<span></span>';
      return `<div class="c-layer"><div>${Array.from({length:9},(_,i)=>mark(i)).join('')}</div>${name}</div>`;
    };
    return `<div class="c-layers" aria-hidden="true">${layerLabels.map(layer).join('')}</div>
      <div class="c-landings"><span>绿橙棱 <b>${edge}</b></span><span>白绿橙角 <b>${corner}</b></span></div>`;
  }

  function branches(at){
    return routes.map((seq,index)=>{
      const moves=actions.slice(1).map((op,i)=>{
        const fork=i===3,skip=fork&&!index,now=at===i+1;
        return `<span class="${fork?'c-fork ':''}${now?'c-now':at>i?'c-past':''}" ${now?'aria-current="step"':''}
          ${skip?'aria-label="此处不转"':''}>${skip?'—':op}</span>`;
      }).join('');
      const [edge,corner,note]=seq[at];
      return `<div class="c-branch"><div class="c-key">${index?'乙 · 加一步 U':'甲 · 省去 U'}</div>
        <div class="c-formula">${moves}</div>${diagram(edge,corner)}<p>${note}</p></div>`;
    }).join('');
  }

  function compare(){
    return `<section class="c-panel" id="cube-routes" aria-labelledby="c-heading">
      <h2 id="c-heading">多一步 U，首对去了哪里？</h2>
      <p class="c-grip"><b>练习握法</b>　白底、黄顶、绿前、橙右</p>
      <p class="c-start">短打乱　<code>R U' R2 U' R D F' U' R L' F2</code></p>
      <p>两路共用前三步。方框处，甲不转，乙转一次顶层。分层俯视，图下为前，图右为右。</p>
      <div class="c-steps" role="group" aria-label="比较两路在同一时刻的位置">
        ${actions.map((op,i)=>`<button data-turn="${i}">${op}</button>`).join('')}
      </div>
      <div class="c-clock"><button data-shift="-1">← 上一步</button>
        <span role="status"></span><button data-shift="1">下一步 →</button></div>
      <div class="c-paths" aria-live="polite"></div>
      <p class="c-help">U 顶、D 底、F 前、B 后、R 右、L 左。比如 UL 在顶层左边，UFR 在顶层右前角。</p>
    </section>`;
  }

  function mountCompare(box,state,persist){
    let at=routes[0][state.cubeTurn]?Number(state.cubeTurn):6;
    function draw(){
      box.querySelectorAll('[data-turn]').forEach((button,i)=>{
        button.setAttribute('aria-pressed',String(i===at));
        button.setAttribute('aria-label',actions[i]+' · '+stage[i]);
      });
      box.querySelector('[data-shift="-1"]').disabled=at===0;
      box.querySelector('[data-shift="1"]').disabled=at===6;
      box.querySelector('[role=status]').textContent=stage[at];
      box.querySelector('.c-paths').innerHTML=branches(at);
    }
    box.onclick=e=>{
      const hit=e.target.closest('button');
      if(!hit||hit.disabled)return;
      at=hit.hasAttribute('data-turn')?Number(hit.dataset.turn):at+Number(hit.dataset.shift);
      if(!routes[0][at])at=6;
      state.cubeTurn=at;
      persist();draw();
    };
    draw();
  }

  function crossFeedback(main,state){
    const extra=main.querySelector('#reading-extra');
    if(!extra)return;
    const picked=state.picks?.A01?.[0]?.submitted;
    if(!picked?.includes(2)){extra.replaceChildren();return}
    extra.innerHTML=`<section class="c-panel c-proof">
      <h2>同样完成十字，首对还差哪一步？</h2>
      <p>都从上往下看，图下为前。这里只标出目标角和棱。</p>
      <div class="c-paths">
        <div class="c-branch"><div class="c-key">方便观察 · 本例</div>${diagram('UL','UFR')}
          <p>白贴向右。两块还在顶层，可以接着配对。</p></div>
        <div class="c-branch"><div class="c-key">已归槽 · 目标示意</div>${diagram('FR','DFR')}
          <p>白贴向下，两块的绿贴朝前、橙贴朝右。若十字同时完成，这才是扩展十字。</p></div>
      </div><button type="button" class="c-jump">回看两路终点 ↑</button></section>`;
  }

  const names={cross:'四条 · 十字',dot:'零条 · 点形',line:'两条相对 · 直线',bend:'两条相邻 · 拐角',pll:'顶面全黄 · 查 PLL'};
  const sideNames=['前','右','后','左'];
  const colorCode={'黄':'y','·':'x','绿':'g','橙':'o','红':'r','蓝':'b'};
  const rows=t=>sideNames.map((_,i)=>t.slice(9+3*i,12+3*i));
  const code=row=>Array.from(row,c=>colorCode[c]).join('');
  const yellow=row=>Array.from(row,(s,i)=>s==='黄'?'左中右'[i]:'').join('')||'无黄';
  const number=q=>q.shape==='pll'?'PLL '+q.id:'OLL '+q.id;

  // Tile strings store nine top stickers followed by the four side rows in
  // front/right/back/left order. A side is always read facing it directly.
  function net(q){
    const t=q.tiles,side=rows(t);
    const order=[-1,17,16,15,-1,20,0,1,2,14,19,3,4,5,13,18,6,7,8,12,-1,9,10,11,-1];
    const label='顶面从后往前读 '+[0,3,6].map(i=>t.slice(i,i+3)).join('、')+'。'+
      side.map((s,i)=>sideNames[i]+'面 '+s).join('，');
    return `<div class="c-net" role="img" aria-label="${label.replaceAll('·','空')}">
      ${order.map(i=>i<0?'<i></i>':`<span data-color="${t[i]}">${t[i]}</span>`).join('')}
    </div>`;
  }
  function atlasCard(q,E,lookup){
    const side=rows(q.tiles);
    const note=q.shape==='pll'?`前 ${q.front}　右 ${q.right}`:`${q.corners} 个黄角朝上`;
    const line=side.map((s,i)=>`<span>${sideNames[i]}　<b>${q.shape==='pll'?s:yellow(s)}</b></span>`).join('');
    const formula=`<div class="c-alg"><code>${E(q.formula)}</code></div>`;
    return `<section class="c-case" data-case="${q.id}">
      <div class="c-case-top"><b>${number(q)}</b><a href="#page/${q.page}">索引页 ${q.page} ↗</a></div>
      <div class="c-pattern">${net(q)}<div class="c-sides">
      <span class="c-key">${q.shape==='pll'?'四侧顶排':'侧面黄贴位置'}</span>${line}</div></div>
      <p class="c-meta">${note}</p>
      ${lookup?`<details><summary>查看公式</summary>${formula}</details>`:formula}
    </section>`;
  }

  const atlasGuide='按图示方向观察，图下为前。外圈是四个侧面的顶排，每侧从正对该面时的左边读起。';
  const ollGuide='先看顶面四个边中格，中心和角先不计。图中「·」代表不用匹配的贴纸。';
  const pllGuide='图鉴用黄顶、绿前、橙右、蓝后、红左。先对准相对色块，最后再与中心核对。';
  const link=(url,title)=>`<a class="c-link" href="#${url}">${title}</a>`;
  const shortcut=()=>`<div class="c-links">${link('atlas','按黄棱筛 OLL →')+link('atlas/pll','按侧面筛 PLL →')}</div>`;

  function atlas(ctx){
    const {D,E,main,current,state,persist}=ctx;
    const all=D.explorer.atlas;
    const [,shape,...filters]=current().split('/');
    const stages=[['atlas','公式图鉴']];
    const selected=Object.hasOwn(names,shape)?shape:null;
    let list=all,buttons=[],title='第一步 · 黄棱在顶面怎样排列？';
    const here=()=>stages.at(-1)[0];
    const add=(suffix,text,n)=>buttons.push(`<a class="c-filter" href="#${here()}/${suffix}"><span>${text}</span><span>${n}</span></a>`);
    if(!selected){
      for(const key of Object.keys(names))add(key,names[key],all.filter(q=>q.shape===key).length+' 式');
    }else{
      stages.push(['atlas/'+selected,names[selected]]);
      list=all.filter(q=>q.shape===selected);
      if(selected!=='pll'){
        const counts=[...new Set(list.map(q=>q.corners))].sort();
        if(selected==='cross')counts.push(4);
        const value=filters.shift();
        if(!counts.map(String).includes(value)){
          title='第二步 · 有几个黄角朝上？';
          for(const c of counts)add(c,c+' 个黄角',c===4&&selected==='cross'?'查排列':list.filter(q=>q.corners===c).length+' 式');
        }else{
          stages.push([here()+'/'+value, value+' 个黄角']);
          list=list.filter(q=>q.corners===Number(value));
        }
      }
      if(!buttons.length && list.length){
        for(let i=0;i<4;i++){
          const row=q=>rows(q.tiles)[i];
          const options=[...new Set(list.map(row))];
          const value=filters[i];
          const match=options.find(s=>code(s)===value);
          const describe=s=>sideNames[i]+'面 · '+(selected==='pll'?s:yellow(s));
          if(!match){
            title=selected==='pll'?`正对${sideNames[i]}面，顶排三格是什么颜色？`:
              `${i?'再看':'第三步 · 查'}${sideNames[i]}面，顶排哪些位置有黄贴？`;
            for(const s of options)add(code(s),describe(s),list.filter(q=>row(q)===s).length+' 式');
            break;
          }
          stages.push([here()+'/'+value,describe(match)]);
          list=list.filter(q=>row(q)===match);
          if(list.length===1)break;
        }
        if(!buttons.length)title='比对整圈贴纸，再看公式';
      }
      if(!list.length)title='顶面已全黄，接着看排列';
    }
    const parent=stages.at(-2)?.[0]||'home';
    state.cubeAtlas=here();persist();
    const back=link(parent,selected?'← 上一层':'← 课程目录');
    const trail=stages.map(([path,text],i)=>i===stages.length-1?
      `<span aria-current="page">${text}</span>`:`<a href="#${path}">${text}</a>`).join('<span aria-hidden="true"> / </span>');
    document.title='公式图鉴 · '+D.title+' · 游谱';
    main.innerHTML=`<article class="reading c-atlas">
      <div class="c-links c-back">${back}${selected?link('atlas','重新筛选'):link('page/25','查讲义 · 第 25 页 ↗')}</div>
      <div class="idline">P20　/　OLL 57 式 · PLL 21 式</div>
      <h1>${selected?'顶层图鉴':'从贴色找公式'}</h1>
      <div class="c-crumbs" aria-label="筛选路径">${trail}</div>
      <h2 id="c-question">${title}</h2>
      <p>${selected==='pll'?pllGuide:ollGuide}</p>
      ${buttons.length?`<div class="c-filters" aria-labelledby="c-question">${buttons.join('')}</div>`:''}
      ${!list.length?`<p>顶面四棱、四角与中心均为黄色。若侧面也已对齐，可跳过 PLL。</p>${link('atlas/pll','查看 PLL 的侧面 →')}`:''}
      ${selected&&list.length?`<h2 class="c-total">${list.length} 个候选</h2><p>${atlasGuide}</p>
        <div class="c-cases">${list.map(q=>atlasCard(q,E,true)).join('')}</div>`:''}
      <div class="c-links">${link('lesson/F01','F01 · OLL 图鉴')+link('lesson/F02','F02 · PLL 图鉴')+link('home','课程目录')}</div>
    </article>`;
  }

  function plates(body){
    const group=document.createElement('div'),imgs=[...body.querySelectorAll('a.crop')];
    if(!imgs.length)return;
    group.className='c-plates';
    group.dataset.panes=String(imgs.length);
    imgs[0].before(group);
    for(const img of imgs){
      const frame=document.createElement('figure');
      const cap=document.createElement('figcaption');
      cap.textContent=img.getAttribute('aria-label');
      frame.append(img,cap);group.append(frame);
    }
  }

  function article(ctx){
    const {main,D,P,E,focus,lesson,state,persist}=ctx;
    const [start]=lesson.get(focus).pages;
    const panels=main.querySelectorAll('.passage');
    const actions=main.querySelector('.modes');
    if(!actions.nextElementSibling?.classList.contains('c-optional')){
      actions.insertAdjacentHTML('afterend',`<div class="c-optional">图解、公式与讲义里的操作均可选。自测只需点选。${['A03','F01','F02'].includes(focus)?shortcut():''}</div>`);
    }
    panels.forEach((panel,i)=>{
      const body=panel.querySelector('.bodytext');
      if(!body||body.classList.contains('c-book'))return;
      body.classList.add('c-book');
      const n=start+i;
      if(n>=25){
        const entries=D.explorer.atlas.filter(q=>q.page===n);
        const text=P[n-1].flow;
        const extra=n===28?`<details class="refs"><summary>原讲义的练法 · 可选</summary><p>${E(text.slice(-2).map(line=>line[1]).join(''))}</p></details>`:
          n===29?`<p>${E(text.at(-1)[1])}</p>`:'';
        body.innerHTML=`<p>${E(text[0][1])}</p>
          <p class="c-help">${n===25||n===29?'':atlasGuide}${n<=28?'「·」表示不用匹配的贴纸。':''}</p>
          <div class="c-cases">${entries.map(q=>atlasCard(q,E,false)).join('')}</div>${extra}`;
        return;
      }
      plates(body);
      for(const wrapper of body.querySelectorAll('.tablewrap')){
        const header=Array.from(wrapper.querySelectorAll('th'),cell=>cell.textContent);
        for(const row of wrapper.querySelectorAll('tbody tr')){
          Array.from(row.cells).forEach((cell,i)=>cell.dataset.column=header[i]);
        }
        wrapper.classList.toggle('c-wide',header.length>4);
      }
      if(focus==='A01'){
        body.querySelector('.c-plates').insertAdjacentHTML('beforebegin',compare()+
          '<h3>示意图 · 四个阶段</h3><p class="c-help">只看完成了哪些块。第一图白顶，其余三图黄顶红前。比较上方两条路线时仍用白底绿前。</p>');
        mountCompare(body.querySelector('#cube-routes'),state,persist);
      }
    });
    if(focus==='A01'){
      const quiz=main.querySelector('#exercise');
      if(!quiz.querySelector('.c-check')){
        quiz.querySelector('.pick-card').insertAdjacentHTML('beforebegin',`<div class="c-check">
          <span>白底黄顶 · 绿前橙右</span><code>甲　F2 L R' <b>−</b> F D'</code><code>乙　F2 L R' <b>U</b> F D'</code>
        </div>`);
      }
      crossFeedback(main,state);
      const jump=main.querySelector('.c-jump');
      if(jump)jump.onclick=()=>{
        if(!main.querySelector('#cube-routes'))main.querySelector('[data-do=text]').click();
        const box=main.querySelector('#cube-routes');
        const end=box.querySelector('[data-turn="6"]');
        end.click();
        end.focus({preventScroll:true});
        box.scrollIntoView({block:'start'});
      };
    }
  }

  window.folioExtension=ctx=>{
    const {tab,focus,id,main,state,D}=ctx;
    if(tab==='atlas')return atlas(ctx);
    if(focus)return article(ctx);
    if(tab==='page' && Number(id)>=25 && Number(id)<=30){
      const last=state.cubeAtlas;
      // Links on original pages leave the in-book viewer's zoom controls intact.
      const back=/^atlas(?:\/[a-z0-9]+)*$/.test(last)?last:(Number(id)<29?'atlas':'atlas/pll');
      main.querySelector('.leafpage h1').insertAdjacentHTML('afterend',
        `<div class="c-links">${link(back,'← 回看图鉴筛选')+link('page/25','OLL 索引页')+link('page/29','PLL 索引页')}</div>`);
    }
    if(tab==='home'){
      const action=main.querySelector('.sidenote a');
      if(action && action.hash==='#page/'+D.start)action.href='#atlas';
    }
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
