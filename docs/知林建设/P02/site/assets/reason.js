'use strict'
// Preserve the existing lesson-completion key. One small record per choice keeps
// parallel lessons independent, including when a reader is open in two tabs.
window.P02Study=(()=>{
  const bank=window.P02Choices, letters='ABC', storageKey='zhilin.p02.v1.choice.'
  const memory=new Map(), disclosure=new Map()
  let transient=false
  const read=key=>{
    try{
      const value=JSON.parse(localStorage.getItem(storageKey+key))
      if(value&&typeof value==='object'&&!transient)return value
    }catch{transient=true}
    return memory.get(key)||{}
  }
  const write=(key,value)=>{
    memory.set(key,value)
    try{localStorage.setItem(storageKey+key,JSON.stringify(value))}
    catch{transient=true}
  }
  function exercise(d,i){
    if(i)return bank[d.id].questions[i-1]
    const [ask,items,n,explain]=d.quiz
    const hints=bank[d.id].hints
    return {ask,answer:letters[n-1],options:items.map((text,j)=>[text,j+1===n?explain:hints[j+1<n?j:j-1]])}
  }
  function feedback(q,record){
    const value=record.current
    if(!letters.includes(value)||!value)return ''
    const pass=value===q.answer
    const why=q.options[letters.indexOf(value)][1]
    return `<div class="decision"><b>${pass?'回答正确':'再看选项 '+value}　·　正确选项 ${q.answer}</b><p>${esc(why)}</p>
      ${pass?'':`<p>依据　${esc(q.options[letters.indexOf(q.answer)][1])}</p>`}
      <div class="row"><small>初选 ${record.first}　·　最近 ${value}${transient?'　·　仅本次有效':''}</small><button type="button" data-again>重新选择</button></div></div>`
  }
  function quiz(d,i){
    const q=exercise(d,i),record=read(d.id+'.'+i)
    const group=i?'关键判断 '+i:'随堂单选'
    return `<div class="quiz" data-check="${i}" role="group" aria-labelledby="prompt${i}">
    <div class="eyebrow">${group}${i?'　·　单选':''}</div>
    <h3 id="prompt${i}">${esc(q.ask)}</h3>
    ${q.options.map(([text],n)=>{
      const letter=letters[n],selected=record.current===letter
      return `<button type="button" class="pick ${selected?letter===q.answer?'yes':'no':''}" ${i?'data-answer':'data-choice'}="${n+1}" data-letter="${letter}" aria-pressed="${selected}"><b>${letter}</b><span>${esc(text)}</span></button>`
    }).join('')}
    <div id="why${i||''}" class="why" aria-live="polite">${feedback(q,record)}</div></div>`
  }
  function exercises(d){
    return `<p class="guide">点选一项即可核对。原题和推导可随时展开，学完标记单独保存。</p>
      <div class="lessonScore" role="status"></div>${quiz(d,0)}${d.body[6]}`
  }
  function home(){
    const review=[]
    let answered=0,passed=0
    for(const d of lessons){
      const wrong=[]
      for(const i of [0,1,2]){
        const value=read(d.id+'.'+i).last
        if(!value)continue
        answered++
        if(value===exercise(d,i).answer)passed++
        else wrong.push(i?'判断 '+i:'随堂题')
      }
      if(wrong.length)review.push(`<a href="#${d.id}/6">${d.id}　${esc(d.title)}<small>${wrong.join('、')}</small></a>`)
    }
    if(!answered)return ''
    return `<div class="practiceRecord"><b>随课练习</b>　已答 ${answered} / ${lessons.length*3}　·　最近答对 ${passed}
    ${review.length?`<details><summary>待订正 ${answered-passed} 题</summary>${review.join('')}</details>`:'<small>暂无错题</small>'}</div>`
  }
  const heat=window.P02.labs.find(l=>l.slug==='heat')
  const [first,second]=heat.series
  const guesses=[
    ['0.00125','这只把时间步减半。网格间距的平方缩为四分之一，扩散数会升到 0.8，超过安全界。'],
    ['0.000625','猜对了。间距减半，时间步要缩为四分之一，才能保住相同的扩散数。'],
    ['0.0025','时间步保持不变时，扩散数会从 0.4 增至 1.6，显式格式容易放大高频误差。']
  ]
  function resultPanel(prediction){
    const selected=Number.isInteger(prediction)&&guesses[prediction]
    return `<div id="compare" class="compare" tabindex="-1">
       <p class="rationale">${selected?esc(guesses[prediction][1]):'直接对照实验。两组都令扩散数 r＝0.4，算到同一终时 T＝0.5。'}</p>
       <div class="gridReadings">${[first,second].map(row=>`<div><span>网格 N＝${row.n}</span><b>Δt</b><strong>${row.dt}</strong><small>h＝${row.dx}</small><small>推进 ${row.steps} 步</small></div>`).join('')}</div>
       <p>网格间距减半，步长从 <b>0.0025</b> 缩为 <b>0.000625</b>。每步计算的内点也从 39 增至 79。</p>
       <div class="stepLinks"><a href="#C04/2">核对推导 ↓</a><a href="#C04/4">对照四组误差 ↓</a><button type="button" data-reguess>再猜一次</button></div>
    </div>`
  }
  function predict(){
    const state=read('C04.predict'),n=state.value
    return `<div id="predict" role="group" aria-labelledby="guessTitle">
      <h3 id="guessTitle">先猜步长　·　单选 <small>不计分</small></h3>
      <p>热棒长 1，扩散率 κ＝0.1。保持扩散数 r＝0.4，网格从 40 段加密到 80 段。原时间步 0.0025 应调到多少？</p>
      <div class="predictions">${guesses.map(([text],i)=>`<button type="button" data-guess="${i}" aria-pressed="${i===n}">${text}</button>`).join('')}</div>
      <button type="button" data-show-comparison ${state.shown?'hidden':''}>直接看两组结果 ↓</button>
      <div class="guessResult" aria-live="polite">${state.shown?resultPanel(n):''}</div>
    </div>`
  }
  function predictControls(){
    const box=$('#predict')
    box.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      const state={shown:!b.hasAttribute('data-reguess')}
      if(b.hasAttribute('data-guess'))state.value=Number(b.dataset.guess)
      write('C04.predict',state)
      box.querySelector('[data-show-comparison]').hidden=state.shown
      $$('[data-guess]').forEach((el,j)=>el.setAttribute('aria-pressed',state.value===j))
      $('.guessResult').innerHTML=state.shown?resultPanel(state.value):''
      if(!state.shown){
        box.querySelector('[data-guess]').focus({preventScroll:true})
        box.scrollIntoView({block:'nearest'})
      }else if(b.hasAttribute('data-show-comparison'))$('#compare').focus({preventScroll:true})
      else $('#compare').scrollIntoView({block:'nearest'})
    }
  }
  function handle(d){
    function score(){
      const answered=[0,1,2].map(i=>read(d.id+'.'+i).last)
      const count=answered.filter(Boolean).length,pass=answered.filter((a,i)=>a===exercise(d,i).answer).length
      $('.lessonScore').textContent=`${d.id}　已答 ${count} / 3　·　最近答对 ${pass} 题`+(transient?'　·　仅本次有效':'')
    }
    if(d.id==='C04')predictControls()
    $$('.problem').forEach((el,i)=>{
      const details=el.querySelector('details'),title=el.querySelector('h3')
      // The original written exercise remains an optional passage, with its MathML intact.
      for(const child of [...el.children].reverse()){
        if(child!==details&&child!==title)details.querySelector('summary').after(child)
      }
      details.querySelector('summary').textContent='选读 · 原题与完整解答'
      details.insertAdjacentHTML('beforebegin',quiz(d,i+1))
      const key=d.id+'.'+i
      try{details.open=sessionStorage.getItem('zhilin.p02.proof.'+key)==='1'}
      catch{details.open=!!disclosure.get(key)}
      details.addEventListener('toggle',()=>{
        disclosure.set(key,details.open)
        try{sessionStorage.setItem('zhilin.p02.proof.'+key,details.open?'1':'0')}catch{}
      })
    })
    score()
    $$('.quiz').forEach(el=>{
      const index=Number(el.dataset.check),q=exercise(d,index),key=d.id+'.'+index
      el.onclick=e=>{
        const b=e.target.closest('button')
        if(!b)return
        const record=read(key),letter=b.dataset.letter
        record.current=letter||''
        if(letter){
          record.first=record.first||letter
          record.last=letter
        }
        write(key,record)
        el.querySelectorAll('.pick').forEach(choice=>{
          const active=choice===b
          choice.setAttribute('aria-pressed',active)
          choice.classList.toggle('yes',active&&letter===q.answer)
          choice.classList.toggle('no',active&&letter!==q.answer)
        })
        const why=el.querySelector('.why')
        why.innerHTML=feedback(q,record)
        score()
        if(letter)why.scrollIntoView({block:'nearest'})
        else{
          el.querySelector('.pick').focus({preventScroll:true})
          el.scrollIntoView({block:'start'})
        }
      }
    })
  }
  // Convert script indices in table headers to readable labels for the narrow layout.
  function tableLabel(node){
    if(node.nodeType===3)return node.textContent
    if(node.localName==='annotation')return ''
    if(node.localName==='msup')return tableLabel(node.children[0])+'^'+tableLabel(node.children[1])
    if(node.localName==='msub')return tableLabel(node.children[0])+'₍'+tableLabel(node.children[1])+'₎'
    return Array.from(node.childNodes,tableLabel).join('')
  }
  function prepareTable(table){
    const headers=Array.from(table.tHead.rows[0].cells,th=>tableLabel(th).trim())
    for(const cell of table.querySelectorAll('td')){
      cell.dataset.head=headers[cell.cellIndex]
      const inner=document.createElement('span')
      inner.className='cellValue'
      inner.append(...cell.childNodes)
      cell.append(inner)
    }
  }
  // Reflow only a top-level sum, chain of relations or comma-separated list.
  // Move entire MathML operands, preserving all symbols and the TeX annotation.
  const originalRows=new WeakMap()
  function unfold(math){
    const row=math.querySelector('semantics > mrow')
    if(row&&originalRows.has(row)){
      row.replaceChildren(...originalRows.get(row))
      originalRows.delete(row)
    }
  }
  function fold(box){
    const math=box.firstElementChild,row=math.querySelector('semantics > mrow')
    if(!row||originalRows.has(row))return
    const tokens=Array.from(row.children)
    const points=[{i:0,cost:0}]
    let depth=0
    for(let i=0;i<tokens.length;i++){
      const token=tokens[i],glyph=token.textContent
      if(token.localName!=='mo')continue
      if(['(','[','{'].includes(glyph))depth++
      else if([')',']','}'].includes(glyph))depth--
      if(depth!==0||i===0||i===tokens.length-1)continue
      if(glyph===','){
        let j=i+1
        while(tokens[j]?.localName==='mspace')j++
        if(j<tokens.length)points.push({i:j,cost:0})
      }else if(['=','≈','≤','≥','≃','+','−'].includes(glyph)&&tokens[i-1].textContent!=='='){
        points.push({i,cost:['+','−'].includes(glyph)?1.5:1})
      }
    }
    if(points.length<2)return
    points.push({i:tokens.length,cost:0})
    const rect=tokens.map(n=>n.getBoundingClientRect())
    const limit=box.clientWidth-8
    const best=[{score:0,parts:[]}]
    for(let j=1;j<points.length;j++){
      const stop=points[j].i
      let end=stop-1
      while(end>0&&tokens[end].localName==='mspace')end--
      for(let k=0;k<j;k++){
        const start=points[k].i
        if(!best[k]||end<start)continue
        const width=rect[end].right-rect[start].left
        if(width>limit)continue
        const score=best[k].score+10+points[k].cost+5*(1-width/limit)**2
        if(!best[j]||score<best[j].score)best[j]={score,parts:[...best[k].parts,[start,stop]]}
      }
    }
    const result=best[points.length-1]
    if(!result||result.parts.length<2)return
    const node=tag=>document.createElementNS(math.namespaceURI,tag)
    const table=node('mtable')
    table.classList.add('formulaRows')
    originalRows.set(row,tokens)
    for(const [start,end] of result.parts){
      const tr=node('mtr'),td=node('mtd'),group=node('mrow')
      let last=end
      while(last>start&&tokens[last-1].localName==='mspace')last--
      group.append(...tokens.slice(start,last))
      td.append(group);tr.append(td);table.append(tr)
    }
    row.replaceChildren(table)
  }
  return {home,exercises,predict,handle,prepareTable,fold,unfold}
})()
