/* 课名、概念与例题取自同目录上一级的公开阅读版，不另存一份。 */
window.LABS={};
window.ZL={courses:Object.fromEntries(window.PUBLIC_COURSE.rows.map(r=>{
  const block=name=>r.blocks.find(b=>b[0]===name)?.[1]||'';
  return [r.id,{id:r.id,title:r.title,concept:block('概念'),example:block('例题与推导'),requires:r.pre||[]}];
}))};
window.escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

;
window.SEED={"words": ["我", "爱", "数学"], "values": [[1, 0, 1, 0, 2], [0, 1, 0, 1, 4], [1, 1, 1, 1, 8]]};

;
(()=>{
  function attention(input,mask){
    return input.map(([x,y],i)=>{
      const dot=input.map(r=>x*r[2]+y*r[3]),scaled=dot.map(d=>d/Math.SQRT2)
      const scores=scaled.map((s,j)=>mask&&j>i?-Infinity:s), m=Math.max(...scores)
      const exps=scores.map(s=>Math.exp(s-m)), z=exps.reduce((a,b)=>a+b)
      const weights=exps.map(e=>e/z), sum=weights.reduce((a,b)=>a+b)
      const out=weights.reduce((s,w,j)=>s+w*input[j][4],0)
      return {dot,scaled,scores,exps,z,m,weights,sum,out,valid:Math.abs(sum-1)<1e-12&&(!mask||weights.slice(i+1).every(w=>w===0))}
    })
  }
  window.attention=attention
  for(const id of ['F03','F04','F05']) LABS[id]=(el,save,prior,onChange)=>{
    const q=s=>el.querySelector(s), all=s=>Array.from(el.querySelectorAll(s))
    let row=prior?.row??1, music=!!prior?.music, last
    el.innerHTML=`<div class="controls"><label class="toggle"><input id="mask" type="checkbox"> 因果遮罩</label><button id="changeV">V₃ = 80</button><button id="swapWord">换成「音乐」</button><button id="resetAtt">恢复初始值</button></div>
    <div class="attgrid"><div><h4>输入向量 · 可编辑</h4><div class="inputs"></div></div>
    <div><h4>注意力权重 · 点击行查看计算</h4><div class="matrix"></div></div></div>
    <div class="att-details" aria-live="polite"></div><div class="controls"><button class="btn" id="keepAtt">保存实验</button><span class="muted">用未舍入的权重计算，显示至小数点后四位。</span></div>`
    const focused=id==='F04'||id==='F05'
    if(focused){
      el.classList.add('attFocus')
      const panel=document.createElement('div')
      panel.className='attObserve'
      panel.innerHTML=`<div class="controls" role="group" aria-label="切换观察词">观察行 ${SEED.words.map((w,i)=>'<button data-observe="'+i+'">'+w+'</button>').join('')}</div>
      <div class="controls attPresets"><button id="baseV">V₃ = 8</button></div>
      <div class="attNumbers" role="status"></div>
      <div class="attWeights"></div>
      <details class="attPath" open><summary>三步对照 · 同一行，只改值或遮罩</summary><div class="attSteps"></div></details>
      <div class="bridge">${id==='F04'?'<a id="toMask" href="#F05/lab">沿用这组向量，到 F05 打开遮罩 →</a>':'<a href="#F04/lab">← 返回 F04 的上次观察</a>'}
      <a href="../index.html#${id}">读这一课 →</a></div>`
      panel.querySelector('.attPresets').append(q('#changeV'),q('#mask').parentElement)
      el.prepend(panel)
      all('[data-observe]').forEach(b=>b.onclick=()=>{row=+b.dataset.observe;draw()})
      q('#baseV').onclick=()=>{q('#a24').value=8;draw()}
      if(q('#toMask'))q('#toMask').onclick=e=>{
        if(q('#keepAtt').disabled){e.preventDefault();return}
        const {values,outputs,mask}=last
        onChange?.({...last,mask:true,comparison:{values,outputs,mask}},'F05')
      }
      q('.attSteps').onclick=e=>{
        const b=e.target.closest('button[data-step]')
        if(!b)return
        q('#mask').checked=b.dataset.step==='2'
        q('#a24').value=b.dataset.step==='0'?8:80
        draw()
        q('.attSteps').querySelector('[data-step="'+b.dataset.step+'"]').focus({preventScroll:true})
      }
      const editor=document.createElement('details')
      editor.open=matchMedia('(min-width:781px)').matches
      editor.innerHTML='<summary>编辑 Q、K、V 输入向量</summary>'
      editor.append(q('.inputs'))
      q('.attgrid').firstElementChild.replaceWith(editor)
    }
    if(id==='F03'){
      const panel=document.createElement('details')
      panel.open=true
      panel.innerHTML=`<summary>先做投影 · XW_Q、XW_K、XW_V</summary>
       <p>把三个词编码为单位矩阵 X 的三行。下表是三个投影矩阵横向拼接后的数值。拖动滑块混合第二行输入，核对矩阵乘法。</p>
       <div class="controls"><label>第二行输入中的“数学”占比 <input type="range" min="0" max="1" step="0.05" id="blend" value="0"></label><output id="mix"></output></div>
       <div class="scroll"><table><thead><tr><th>行</th><th>X</th><th>W_Q</th><th>W_K</th><th>W_V</th></tr></thead><tbody id="projections"></tbody></table></div>
       <div class="result" id="projected"></div><div class="controls"><button id="project">将投影结果送入下方实验</button></div>`
      el.prepend(panel)
      let projected
      function project(){
        const t=+q('#blend').value,x=[[1,0,0],[0,1-t,t],[0,0,1]]
        projected=x.map(v=>SEED.values[0].map((_,col)=>v.reduce((s,w,k)=>s+w*SEED.values[k][col],0)))
        const vector=a=>'('+a.map(v=>+v.toFixed(3)).join(', ')+')'
        q('#projections').innerHTML=x.map((v,i)=>'<tr><td>'+SEED.words[i]+'</td><td>'+vector(v)+'</td><td>'+vector(SEED.values[i].slice(0,2))+'</td><td>'+vector(SEED.values[i].slice(2,4))+'</td><td>'+SEED.values[i][4]+'</td></tr>').join('')
        q('#mix').textContent=Math.round(t*100)+'%'
        q('#projected').textContent='Q₂ = K₂ = '+vector(projected[1].slice(0,2))+'，V₂ = '+(+(1-t).toFixed(2))+' × 4 + '+t+' × 8 = '+(+projected[1][4].toFixed(3))+'。形状依次为 3×2、3×2、3×1。'
      }
      q('#blend').value=prior?.blend??0
      q('#blend').oninput=project;project()
      q('#project').onclick=()=>{music=false;row=1;inputs(projected);draw()}
    }
    const tools=document.createElement('div')
    tools.innerHTML='<div class="controls"><button id="pinAtt">保留当前对照</button><button id="stepAtt">单步查看</button><button id="allAtt">显示全部步骤</button></div><div class="attRef"></div>'
    q('.att-details').before(tools)
    let step=5,comparison=prior?.comparison
    function stepView(){
      all('.mathsteps li').forEach((li,j)=>li.hidden=j>=step)
      q('#stepAtt').textContent=step===5?'单步查看':'下一步 · '+step+' / 5'
      q('#allAtt').hidden=step===5
      q('.attRef').textContent=comparison&&q('#keepAtt').disabled===false?
        '第 '+(row+1)+' 行 · 对照 '+f(comparison.outputs[row])+'（'+(comparison.mask?'因果遮罩':'全部可见')+'，V₃ = '+comparison.values[2][4]+'）→ 当前 '+f(last.outputs[row])+'，差值 '+f(last.outputs[row]-comparison.outputs[row]):''
    }
    q('#pinAtt').onclick=()=>{
      if(q('#keepAtt').disabled)return
      comparison={values:last.values,mask:last.mask,outputs:last.outputs}
      onChange?.({...last,comparison})
      stepView()
    }
    q('#stepAtt').onclick=()=>{step=step%5+1;stepView()}
    q('#allAtt').onclick=()=>{step=5;stepView()}
    function inputs(vals){
      q('.inputs').innerHTML='<div class="vec"><b>词</b><b>Q · 查询</b><b>K · 键</b><b>V · 值</b></div>'+vals.map((r,i)=>'<div class="vec"><strong></strong>'+r.map((v,j)=>`<input type="number" min="-10000" max="10000" step="any" required aria-label="${['Q','Q','K','K','V'][j]}${i+1}-${j%2+1}" id="a${i}${j}" value="${Number(v)}">`).join('')+'</div>').join('')
      q('.inputs').oninput=draw
    }
    const f=x=>Number.isFinite(x)?x.toFixed(4):'−∞', vs=a=>'['+a.map(f).join('，')+']'
    function draw(){
      let words=SEED.words.slice()
      if(music) words[2]='音乐'
      q('#swapWord').textContent=music?'换回「数学」':'换成「音乐」'
      all('.vec strong').forEach((e,i)=>e.textContent=words[i])
      const fields=all('.vec input'), mask=q('#mask').checked
      q('#keepAtt').disabled=fields.some(x=>!x.validity.valid)
      if(focused){
        all('[data-observe]').forEach((b,i)=>{
          b.textContent=words[i]
          b.setAttribute('aria-pressed',row===i)
        })
        q('#baseV').setAttribute('aria-pressed',q('#a24').valueAsNumber===8)
        q('#changeV').setAttribute('aria-pressed',q('#a24').valueAsNumber===80)
        if(q('#keepAtt').disabled)q('.attNumbers').textContent='请检查 Q、K、V 的输入范围。'
        for(const sel of ['.attWeights','.attPath','.bridge'])q(sel).hidden=q('#keepAtt').disabled
      }
      if(q('#keepAtt').disabled){
        q('.matrix').textContent='请补齐向量，范围为 −10000 到 10000。'
        q('.att-details').innerHTML='';stepView();return
      }
      const vals=words.map((_,i)=>fields.slice(5*i,5*i+5).map(x=>x.valueAsNumber))
      const results=attention(vals,mask)
      last={values:vals,mask,music,row,outputs:results.map(r=>r.out),weights:results.map(r=>r.weights)}
      if(focused){
        const base=vals.map(v=>v.slice())
        base[2][4]=8
        const before=attention(base,mask)[row].out,now=results[row].out
        q('.attNumbers').innerHTML=`<div>V₃ = 8<b>${f(before)}</b></div>
          <div>${words[row]} · 输出<b>${f(now)}</b></div><div>差值<b>${f(now-before)}</b></div>`
        const weights=results[row].weights
        q('.attWeights').innerHTML='<span>当前权重</span>'+weights.map((v,j)=>`<span${mask&&j>row?' class="blocked"':''}>${words[j]} <b>${f(v)}</b></span>`).join('')
        const high=base.map(v=>v.slice())
        high[2][4]=80
        const steps=[attention(base,false)[row],attention(high,false)[row],attention(high,true)[row]]
        q('.attSteps').innerHTML=steps.map((r,k)=>{
          const current=mask===(k===2)&&vals[2][4]===(k?80:8)
          return `<button data-step="${k}" aria-pressed="${current}"><span>${['① 原值 8','② 改为 80','③ 遮罩开 · 80'][k]}</span>
            <b>${f(r.out)}</b><small>第 3 列权重 ${f(r.weights[2])}</small></button>`
        }).join('')+'<p>'+ (row<2?'第三个位置在「'+words[row]+'」之后。遮罩开启时，它的权重为零。':'第三行可以读到自己，因果遮罩不会挡住第三列。')+'</p>'
        onChange?.({...last,comparison})
      }
      q('.matrix').innerHTML='<div class="heat"><b>Q ＼ K</b>'+words.map(w=>'<b>'+w+'</b>').join('')+'<b>输出</b></div>'+results.map((r,i)=>
        `<button class="heat" data-row="${i}" aria-pressed="${i===row}"><b>${words[i]}</b>`+r.weights.map((w,j)=>`<span style="background:${mask&&j>i?'#eceeea':'rgba(8,124,96,'+(.07+.93*w)+')'};color:${w>.56?'white':'#103f34'}">${f(w)}</span>`).join('')+`<strong>${f(r.out)}</strong></button>`).join('')
      const r=results[row], [x,y]=vals[row]
      q('.att-details').innerHTML=`<div class="checks">${results.map((r,i)=>`<span>${r.valid?'✓':'!'} 第 ${i+1} 行和 ${f(r.sum)}${mask?i===2?' · 无未来项':' · 未来项 '+(r.weights.slice(i+1).every(w=>w===0)?'全为 0':'异常'):''}</span>`).join('')}</div>
      <div class="panel"><h4>第 ${row+1} 行 · “${words[row]}” 读到了什么？</h4><ol class="mathsteps">
      <li><b>点积</b> ${vals.map((a,j)=>`(${x} × ${a[2]} + ${y} × ${a[3]}) = ${r.dot[j]}`).join('，')}</li>
      <li><b>缩放</b> 各项除以 √2 得 ${vs(r.scaled)}</li>
      <li><b>遮罩</b> ${mask?'屏蔽未来位置':'保留所有位置'}，得到 ${vs(r.scores)}</li>
      <li><b>逐行 softmax</b> 减去最大值 ${f(r.m)} 再取指数，得到 ${vs(r.exps)}。除以它们的和 ${f(r.z)}，权重为 ${vs(r.weights)}。</li>
      <li><b>加权和</b> ${r.weights.map((w,j)=>f(w)+' × '+vals[j][4]).join(' + ')} ≈ <strong id="attOut">${f(r.out)}</strong></li></ol></div>`
      stepView()
    }
    q('.matrix').onclick=e=>{const b=e.target.closest('button'); if(b){row=+b.dataset.row;draw()}}
    q('#mask').onchange=draw
    q('#changeV').onclick=()=>{q('#a24').value=80;draw()}
    q('#swapWord').onclick=()=>{music=!music;(music?[0,2,-1,2,80]:SEED.values[2]).forEach((v,j)=>q('#a2'+j).value=v);draw()}
    q('#resetAtt').onclick=()=>{step=5;comparison=null;if(q('#blend')){q('#blend').value=0;q('#blend').oninput()}music=false;row=1;inputs(SEED.values);q('#mask').checked=id==='F05';draw()}
    q('#keepAtt').onclick=()=>save({...last,comparison,blend:q('#blend')?.valueAsNumber})
    inputs(prior?.values??SEED.values);q('#mask').checked=prior?.mask??(id==='F05');draw()
  }
})()

;
/* 每个实验独立接收参数，返回摘要、轨迹和解释。输入只在浏览器内处理。 */
;(() => {
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
  const range = n => Array.from({length:n},(_,i)=>i)
  const sum = xs => xs.reduce((a,b)=>a+b,0)
  const list = xs => xs.join(' ')||'∅'
  const ordered = (a,b)=>a-b
  function check(ok, message) { if (!ok) throw new RangeError(message) }
  function words(str,max=18) {
    const a=str.trim().split(/[\s，,、]+/).filter(Boolean)
    check(a.length<=max,'请最多输入 '+max+' 项。')
    return a
  }
  function numbers(str,max,min=0) {
    const a=words(str,max).map(Number)
    check(a.length>=min && a.every(v=>Number.isInteger(v)&&Math.abs(v)<=1000000),
      '请输入 '+min+' 至 '+max+' 个整数，用空格或逗号分开，绝对值不超过一百万。')
    return a
  }
  function table(head,rows) {
    const cells=(xs,t)=>'<tr>'+xs.map(x=>'<'+t+'>'+esc(x)+'</'+t+'>').join('')+'</tr>'
    return '<div class="scroll"><table><thead>'+cells(head,'th')+'</thead><tbody>'+
      rows.map(r=>cells(r,'td')).join('')+'</tbody></table></div>'
  }
  const report=(summary,head,rows,note='',extra='')=>({summary,head:head.split(' '),rows,note,extra})
  const txt=(label,value,type='text')=>({label,value,type})
  const pick=(label,...items)=>({label,value:0,type:'select',items})
  const num=(label,value,min,max,type='number')=>({label,value,min,max,type})
  const slider=(...args)=>num(...args,'range')
  const toggle=(label,value=true)=>({label,value,type:'checkbox'})
  window.ZhilinLab=Object.freeze({lab,esc,table,txt,pick,num,slider,toggle,report,list,sum,range,check})
  function lab(id,fields,compute) {
    window.LABS[id]=(el,save,prior)=>{
      el.innerHTML=`<div class="controls sys-inputs"></div>
        <div class="controls"><button class="ghost" data-act="step">逐步查看</button><button class="ghost" data-act="back">上一步</button>
        <button class="ghost" data-act="all">全部步骤</button></div>
        <div class="sys-output" aria-live="polite"></div>
        <div class="controls"><button class="ghost" data-act="reset">恢复初始值</button><button class="btn" data-act="save">保存实验</button></div>`
      const q=s=>el.querySelector(s), out=q('.sys-output')
      const actions=Object.fromEntries([...el.querySelectorAll('[data-act]')].map(b=>[b.dataset.act,b]))
      const inputs=fields.map(({label,value,type,items,min,max})=>{
        const wrapper=document.createElement('label')
        wrapper.style.cssText='display:grid;gap:5px;max-width:100%;flex:1 1 '+(type==='textarea'?'100%':type==='text'?'13rem':'8rem')
        wrapper.innerHTML='<span>'+esc(label)+(type==='range'?' <b></b>':'')+'</span>'
        const control=document.createElement(type==='textarea'||items?type:'input')
        control.style.cssText='max-width:100%;min-width:0;width:100%'
        if(items) items.forEach((item,i)=>control.add(new Option(item,i)))
        else if(type==='textarea') control.rows=5
        else control.type=type
        if(min!=null) {control.min=min;control.max=max;control.step=1;control.required=true}
        if(type==='textarea'||type==='text') control.maxLength=320
        const restored=prior?.inputs?.[label]
        control.value=(typeof restored==='string'||typeof restored==='number') ? String(restored).slice(0,320) : value
        if(type==='checkbox'){
          control.checked=typeof restored==='boolean'?restored:value
          control.style.cssText='width:1.1em;height:1.1em;accent-color:var(--green)'
          wrapper.style.display='flex'
          wrapper.style.alignItems='center'
          wrapper.style.flex='0 1 auto'
        }
        if(items&&control.selectedIndex<0)control.value=value
        if(type==='checkbox')wrapper.prepend(control)
        else wrapper.append(control)
        q('.sys-inputs').append(wrapper)
        return control
      })
      let result,index,params
      function render() {
        const {summary,head,rows,note,extra}=result, stepping=index<rows.length
        actions.step.textContent=stepping?'下一步 '+index+'/'+rows.length:'逐步查看'
        actions.step.disabled=rows.length<2
        actions.back.disabled=index<2||rows.length<2
        actions.all.disabled=!stepping
        out.innerHTML=`<div class="panel" style="margin:14px 0;overflow-wrap:anywhere">
          <strong class="result" style="display:block;line-height:1.7">${esc(stepping?'第 '+index+' 步，观察状态变化':summary)}</strong>
          ${rows.length?table(head,rows.slice(0,index)):''}
          ${stepping?'':extra+(note?'<p class="muted">'+esc(note)+'</p>':'')}</div>`
        out.querySelectorAll('.scroll').forEach(box=>{
          if(box.scrollWidth>box.clientWidth+1){
            box.tabIndex=0
            box.insertAdjacentHTML('beforebegin','<small class="muted">左右滑动表格查看全部列 ↔</small>')
          }
        })
      }
      function run(restore=false) {
        try {
          const args=inputs.map((ctrl,i)=>{
            const f=fields[i],v=ctrl.value
            if(f.type==='checkbox')return ctrl.checked
            if(f.type==='range')ctrl.parentNode.querySelector('b').textContent=v
            check(ctrl.validity.valid,f.label+' 请填写 '+f.min+' 到 '+f.max+' 之间的整数。')
            return f.items||f.min!=null?Number(v):v
          })
          params=Object.fromEntries(fields.map((f,i)=>[f.label,args[i]]))
          result=compute(...args)
          index=restore&&Number.isInteger(prior?.step)&&prior.step>0?Math.min(prior.step,result.rows.length):result.rows.length
          render()
          actions.save.disabled=false
        } catch(e) {
          if(!(e instanceof RangeError)) throw e
          out.textContent=e.message
          for(const k of ['step','back','all','save'])actions[k].disabled=true
        }
      }
      q('.sys-inputs').oninput=()=>run()
      actions.step.onclick=()=>{index=index===result.rows.length?1:index+1;render()}
      actions.back.onclick=()=>{index--;render()}
      actions.all.onclick=()=>{index=result.rows.length;render()}
      actions.reset.onclick=()=>{inputs.forEach((c,i)=>{if(c.type==='checkbox')c.checked=fields[i].value;else c.value=fields[i].value});run()}
      actions.save.onclick=()=>save({inputs:params,step:index,summary:result.summary,columns:result.head,rows:result.rows,note:result.note})
      run(true)
    }
  }

  // A · 可逐行检查的机器模型与性能记录
  const blocks=(label,items,max)=>`<div style="display:flex;gap:6px;align-items:center;font-size:13px;margin:8px 0">
    <span style="min-width:42px">${esc(label)}</span><div style="flex:1;display:flex;border-radius:5px;overflow:hidden;background:#e2eae5">${items.map(([x,w,i])=>
      `<span style="box-sizing:border-box;text-align:center;overflow:hidden;white-space:nowrap;line-height:26px;background:${['#206854','#bce0cc','#f1cf88','#678ea2'][i]||'transparent'};color:${i===0||i===3?'white':'#143c35'};width:${100*w/max}%">${esc(x)}</span>`).join('')}</div></div>`
  lab('A01',[txt('输入 a','2 5'),txt('输入 b','7 -1')],(a,b)=>{
    const x=numbers(a,10),y=numbers(b,10)
    check(x.length===y.length,'两个向量长度不同，停止计算，不写入结果。')
    const z=x.map((v,i)=>v+y[i])
    return report('输出文件　'+list(z),'阶段 存放位置 动作',[
      ['读入','文件 → 内存',list(x)+' 与 '+list(y)],
      ...z.map((v,i)=>['i = '+i,'寄存器 → ALU → 内存',x[i]+' + '+y[i]+' → '+v]),
      ['保存','内存 → 文件',list(z)]],`循环读 ${2*z.length} 项，写 ${z.length} 项。空输入记为 ∅。`)
  })
  lab('A02',[num('8 位起点',127,-128,127),num('增量',1,-128,127),pick('浮点大数','10¹⁶','100','10¹²')],(x,y,i)=>{
    const n=x+y,w=(n+384)%256-128, a=[1e16,100,1e12][i]
    const bits=v=>((v+256)%256).toString(2).padStart(8,'0')
    return report(n+(w===n?' 可直接表示':' 超界，回绕到 '+w),'模型 过程 结果',[
      ['补码',bits(x)+' + '+bits(y),bits(w)],['双精度','(a + 1) − a',(a+1)-a],['双精度','(a − a) + 1',(a-a)+1]],'a = '+a+'。整数只保留低 8 位。')
  })
  lab('A03',[num('上界 n（不含）',3,0,10)],n=>{
    const rows=[]
    let pc=0,s=0,i=0
    while(pc!==4) {
      const op=['检查 i ≥ n','累加','i 加 1','返回'][pc],old=pc
      if(pc===0)pc=i>=n?4:1
      else if(pc===1){s+=i;pc++}
      else if(pc===2){i++;pc++}
      else pc=0
      rows.push([old,op,i,s,pc])
    }
    rows.push([4,'停机',i,s,'—'])
    return report(`和为 ${s}，共 ${rows.length} 条指令`,'PC 动作 i s 下一PC',rows,'每一行显示指令执行后的寄存器。点「逐步查看」可从第一条开始。')
  })
  function access(xs,k,lru) {
    const q=[];let faults=0
    const rows=xs.map((x,i)=>{
      const hit=q.includes(x)
      let ev='—'
      if(!hit){faults++;if(q.length===k)ev=q.shift();q.push(x)}
      else if(lru){q.splice(q.indexOf(x),1);q.push(x)}
      return [i+1,x,hit?'命中':'缺失',ev,list(q)]
    })
    return {faults,rows}
  }
  lab('A04',[pick('访问方向','按行','按列'),num('容量（缓存行）',2,1,16),pick('每行容纳元素','4','2','1','8')],(dir,k,b)=>{
    const size=[4,2,1,8][b],seq=range(16).map(t=>dir?4*(t%4)+Math.floor(t/4):t)
    const {rows,faults}=access(seq.map(i=>Math.floor(i/size)),k,true)
    return report(`未命中 ${faults} / 16 · ${faults*6.25}%`,'步 地址序号 块 状态 淘汰 当前缓存',rows.map(([t,...r],i)=>[t,seq[i],...r]),'4×4 行优先矩阵。缓存从左到右按访问由远到近排列。')
  })
  lab('A05',[slider('批量 n',8,1,32),slider('每批开销 h（ms）',12,0,30)],(n,h)=>{
    const a=2*n,b=h+n/2
    return report((a===b?'两者持平':a<b?'CPU 更快':'GPU 更快')+' · 理论交点 n = '+Number((h/1.5).toFixed(2)),
      '设备 耗时/ms 吞吐/样本每秒',[['CPU',a,500],['GPU',b,(1000*n/b).toFixed(1)]],
      '用时条按相同尺度显示。交点小于 1 时全部正整数批量均偏向 GPU。',
      [a,b].map((v,i)=>`<div>${i?'GPU':'CPU'} <meter min="0" max="64" value="${v}" style="width:70%;height:21px"></meter> ${v} ms</div>`).join(''))
  })
  lab('A06',[pick('甲写入','x 与 t','只写 x','只写 t'),num('加数',1,1,9)],(target,d)=>{
    const x=target===2?3:3+d,t=target===1?1:1+d
    return report('甲写完后，乙读取自己的局部量与全局量','内存布局 甲栈t 乙栈t 甲读x 乙读x',[
      ['初始',1,1,3,3],['同进程线程',t,1,x,x],['独立进程',t,1,x,3]
    ],'线程布局共享 x 的存储单元，独立进程各有一份 x。两个 t 均是各自局部副本。',
      [true,false].map(shared=>'<h4>'+(shared?'同进程的两个线程':'两个独立进程')+'</h4>'+
        blocks('栈',[[`甲 · t = ${t}`,1,1],['乙 · t = 1',1,2]],2)+
        blocks('全局',shared?[[`共同读取 x = ${x}`,2,0]]:[[`甲 · x = ${x}`,1,0],['乙 · x = 3',1,3]],2)).join(''))
  })
  lab('A07',[num('A 时长',5,1,9),num('B 时长',2,1,9),num('C 时长',1,1,9),slider('时间片',2,1,9)],(a,b,c,q)=>{
    const rows=[],metrics=[]
    for(const [name,quantum] of [['FCFS',9],['RR',q]]){
      let time=0,queue=[0,1,2],left=[a,b,c],wait=[]
      while(queue.length){
        const j=queue.shift(),length=Math.min(quantum,left[j])
        rows.push([name,'ABC'[j],time,time+length,left[j]-length])
        time+=length
        left[j]-=length
        if(left[j])queue.push(j)
        else wait[j]=time-[a,b,c][j]
      }
      metrics.push(name+' 等待 '+list(wait)+'，平均 '+(sum(wait)/3).toFixed(2)+' ms')
    }
    const diagram=['FCFS','RR'].map(name=>blocks(name,rows.filter(r=>r[0]===name)
      .map(([,x,start,end])=>[x,end-start,'ABC'.indexOf(x)]),a+b+c)).join('')
    return report(metrics.join(' ｜ '),'策略 任务 开始 结束 剩余',rows,'时间单位 ms。等待按 A、B、C 顺序列出，均在时刻 0 到达。','<h4>处理器时间线</h4>'+diagram)
  })
  lab('A08',[pick('执行顺序','甲乙交错','甲先完成','乙先完成'),pick('保护范围','不加锁','只锁写回','锁住整个自增'),num('初始 x',0,0,50)],(mode,lock,x)=>{
    const start=x,order=mode===2?'111000':mode===1||lock===2?'000111':'010101'
    const step=[0,0],regs=['—','—']
    const rows=[...order].map(ch=>{
      const i=+ch,j=step[i]++
      if(!j)regs[i]=x
      if(j===1)regs[i]++
      if(j===2)x=regs[i]
      return ['甲乙'[i],['读取','加一','写回'][j],...regs,x]
    })
    return report(`最终 x = ${x}，${x===start+2?'没有丢失更新':'丢失一次更新'}`,'线程 事件 甲局部 乙局部 共享x',rows,
      lock===2?'整段互斥，另一线程必须等持锁者写回。':'每次读写单独完成，比较两次读取的值。')
  })
  lab('A09',[txt('访问页号','1 2 3 1 4 2 5 1'),num('页框数',3,1,8)],(s,k)=>{
    const a=numbers(s,30)
    check(a.every(x=>x>=0),'页号必须为非负整数。')
    const u=access(a,k,false),v=access(a,k,true)
    return report(`缺页次数 · FIFO ${u.faults}，LRU ${v.faults}`,'页 FIFO状态 队列 LRU状态 队列',
      a.map((x,i)=>[x,u.rows[i][2],u.rows[i][4],v.rows[i][2],v.rows[i][4]]),
      a.length?'队首在左。FIFO 按装入顺序排列，LRU 按最近访问顺序排列。':'空序列没有缺页率。')
  })
  lab('A10',[num('文件 KiB',10,0,40),num('缓冲 KiB',3,1,16),num('块 KiB',4,1,16),pick('调用','已知长度读取','另读到结束','写入')],(n,b,k,mode)=>{
    const rows=range(Math.ceil(n/b)).map(i=>[i+1,i*b,Math.min(b,n-i*b),Math.min(n,(i+1)*b)])
    if(mode===1) rows.push([rows.length+1,n,0,n])
    return report(`${rows.length} 次调用 · 跨 ${Math.ceil(n/k)} 块 · 共 ${n} KiB`,'调用 起始位置 有效量 累计量',rows,'单位 KiB。假设文件从块边界开始，读写均无异常。')
  })
  lab('A11',[num('读盘',3,1,15),num('预处理',4,1,15),num('传输',2,1,15),num('计算',6,1,15),num('批数',3,1,8)],(a,b,c,d,n)=>{
    const t=[a,b,c,d], ends=[0,0,0,0],serial=sum(t)*n
    const bars=range(n).map(()=>[])
    const rows=range(n).map(i=>[i+1,...t.map((len,j)=>{
      const start=Math.max(ends[j],ends[j-1]||0)
      if(start>ends[j-1]||!j&&start)bars[i].push(['',start-(ends[j-1]||0),4])
      bars[i].push(['',len,j])
      ends[j]=start+len
      return start+'–'+ends[j]
    })])
    return report(`串行 ${serial} ms → 预取 ${ends[3]} ms · 节省 ${serial-ends[3]} ms`,
      '批次 读盘 预处理 传输 计算',rows,'各段取资源空闲与上段结束的较晚时刻开始。稳态间隔 '+Math.max(...t)+' ms。',
      '<h4>预取时间线 · 0 至 '+ends[3]+' ms</h4>'+blocks('图例',[['读盘',1,0],['预处理',1,1],['传输',1,2],['计算',1,3]],4)+
      bars.map((bar,i)=>blocks('批 '+(i+1),bar,ends[3])).join(''))
  })
  lab('A12',[pick('单因素干预','预载相同字节','优化同步'),pick('模拟结果','充分改善','略有改善','没有改善')],(i,j)=>{
    const row=i?[80,70,[0,8,10][j]]:[[20,75,80][j],70,10],ms=sum(row)
    return report(`100 批共 ${ms/10} 秒 · 相对乙加速 ${(160/ms).toFixed(2)} 倍`,'记录 输入/ms 计算/ms 同步/ms 每批/ms',
      [['甲',20,70,10,100],['乙',80,70,10,160],['乙改动后',...row,ms]],
      i?'即便同步完全消失，仍需解释 50 ms 的额外耗时。':j?'未能消除主要差距，应检查解码、队列与资源争用。':'符合读取路径导致等待的预测，尚需区分存储、缓存与并发。')
  })


  // B · 把算法不变量与每一步状态放在一起
  lab('B01',[txt('按字符去重，忽略空白','乙甲乙丙甲')],s=>{
    const seen=new Set(),a=[...s.replace(/\s/g,'')]
    check(a.length<=32,'请缩短到 32 个字符以内。')
    const rows=a.map((x,i)=>{
      const hit=seen.has(x)
      seen.add(x)
      return [i,x,hit?'跳过':'追加',list([...seen])]
    })
    return report('首次出现顺序 · '+list([...seen]),'索引 读入 动作 输出前缀',rows,'相同字符只保留第一个，∅ 表示空序列。')
  })
  lab('B02',[num('起始规模',4,1,10000),pick('输出策略','只计数','保存所有结果')],(n,i)=>{
    const rows=range(4).map(t=>{
      const x=n*2**t
      return [x,x,x*x,i?x:0,i?x*x:0]
    })
    return report('三次翻倍后，线性工作量 ×8，平方工作量 ×64','规模 单循环 有序对 保存单项 保存配对',rows,'两种计数器都用常数个机器字。表中保存项按记录数统计，未实际申请大数组。')
  })
  lab('B03',[num('长度 n',6,0,14),num('插入索引 i',3,0,14),pick('链表起点','头哨兵','已知前驱')],(n,i,known)=>{
    check(i<=n,'索引不能超过原数组长度。')
    const a=range(n).map(j=>String.fromCharCode(65+j)),rows=[]
    for(let j=n;j>i;j--){a[j]=a[j-1];rows.push(['数组',`${j-1} → ${j}`,list(a)])}
    a[i]='X';rows.push(['数组','插入 X',list(a)])
    if(!known) for(let j=0;j<i;j++)rows.push(['链表','前进至 '+a[j],list(a.slice(0,j+1))])
    rows.push(['链表','保存后继','X → '+(a[i+1]||'空')],['链表','改写前驱',(a[i-1]||'头哨兵')+' → X'])
    return report(`数组搬移 ${n-i} 次 · 链表查找 ${known?0:i} 步，改写 2 条链接`,'容器 动作 状态',rows,'数组右移时中间状态含副本，直到写入 X。')
  })
  lab('B04',[txt('输入词，用空格分开','树 图 模型 树'),num('桶数',3,1,8),txt('查找词','模型')],(s,m,target)=>{
    const a=words(s),b=range(m).map(()=>new Map())
    const rows=a.map(w=>{
      const i=[...w].length%m,chain=b[i],keys=[...chain.keys()]
      chain.set(w,(chain.get(w)||0)+1)
      return [w,i,keys.includes(w)?keys.indexOf(w)+1:keys.length,[...chain].map(([k,v])=>k+'×'+v).join('，')]
    })
    const i=[...target].length%m, bucket=b[i],look=[]
    for(const key of bucket.keys()){look.push(key);if(key===target)break}
    return report('查得 '+(bucket.get(target)||0)+' 次 · 词频合计 '+sum(b.flatMap(c=>[...c.values()])),'插入 桶号 比较次数 当前桶',rows,
      `桶 ${i} 的查询顺序为 ${list(look)}。哈希函数按 Unicode 码点数取余。`)
  })
  lab('B05',[txt('只输入括号','([])'),pick('任务 ABC 从右端加入','从左取出 · 队列','从右取出 · 栈')],(s,side)=>{
    const stack=[],q=[],rows=[]
    let valid=true
    check(/^[()[\]{}\s]{0,30}$/.test(s),'仅支持 30 个以内的圆、方、花括号和空白。')
    for(const x of s.replace(/\s/g,'')){
      if('([{'.includes(x))stack.push(x)
      else if(stack.at(-1)==='([{'[')]}'.indexOf(x)])stack.pop()
      else valid=false
      rows.push(['括号',x,valid?list(stack):'栈顶不匹配'])
      if(!valid)break
    }
    for(const c of 'ABC'){q.push(c);rows.push(['任务','加入 '+c,list(q)])}
    const taken=[]
    while(q.length){const c=side?q.pop():q.shift();taken.push(c);rows.push(['任务','取出 '+c,list(q)])}
    return report((!valid?'闭合错误':stack.length?'尚有未闭合括号':'括号匹配')+' · 服务顺序 '+list(taken),'类型 动作 当前容器',rows,'括号检查与任务取出为两个独立过程。容器右侧为栈顶。')
  })
  lab('B06',[txt('归并排序','4 1 3 2')],s=>{
    const rows=[],work=[]
    function sort(a,d){
      if(a.length<2){rows.push([d,'返回',list(a),'—']);return a}
      const m=Math.floor(a.length/2)
      rows.push([d,'平分',list(a.slice(0,m)),list(a.slice(m))])
      const l=sort(a.slice(0,m),d+1),r=sort(a.slice(m),d+1),out=[]
      let i=0,j=0
      while(i<l.length&&j<r.length)out.push(l[i]<=r[j]?l[i++]:r[j++])
      const z=out.concat(l.slice(i),r.slice(j))
      work[d]=(work[d]||0)+z.length
      rows.push([d,'合并',list(z),'写 '+z.length+' 项'])
      return z
    }
    const z=sort(numbers(s,12),0)
    return report('排序结果 · '+list(z),'深度 动作 左段或结果 右段或成本',rows,'各深度合并写入量（从根起）为 '+list(work)+'，共 '+sum(work)+' 项。此处仅统计归并输出，忽略演示快照开销。')
  })
  lab('B07',[txt('分数，原编号从 1 开始','2 2 1')],s=>{
    const a=numbers(s,10).map((v,i)=>({v,i:i+1})),rows=[]
    const state=z=>z.map(x=>x.v+'#'+x.i).join(' ')
    const metrics=['插入','选择'].map((label,t)=>{
      const b=a.slice()
      rows.push([label,'原始',state(b)])
      for(let i=0;i<b.length-1;i++){
        if(!t){
          let j=i+1,x=b[j]
          while(j>0&&b[j-1].v>x.v){b[j]=b[j-1];j--}
          b[j]=x
        }else{
          let k=i
          for(let j=i+1;j<b.length;j++)if(b[j].v<b[k].v)k=j
          ;[b[i],b[k]]=[b[k],b[i]]
        }
        rows.push([label,i+1,state(b)])
      }
      return label+(b.some((x,j)=>j&&x.v===b[j-1].v&&x.i<b[j-1].i)?'改变了同分次序':'本次保序')
    })
    return report(metrics.join(' · '),'方法 轮次 分数及原编号',rows,'# 后是原编号，同分组内的编号应保持递增。')
  })
  lab('B08',[txt('有序数组','1 3 3 3 6'),num('目标 x',3,-1000000,1000000)],(s,x)=>{
    const a=numbers(s,28),rows=[]
    check(a.every((v,i)=>!i||v>=a[i-1]),'请先将数组按非降序排列。')
    let l=0,r=a.length
    while(l<r){
      const m=Math.floor((l+r)/2)
      rows.push([`[${l}, ${r})`,m,a[m],a[m]<x?'l ← '+(m+1):'r ← '+m])
      if(a[m]<x)l=m+1
      else r=m
    }
    return report('下界索引 '+l+(l===a.length?' · 位于末尾之后':' · 对应值 '+a[l]),'区间 中点 取值 更新',rows,
      '左侧 '+list(a.slice(0,l))+'，从下界起 '+list(a.slice(l)))
  })
  lab('B09',[pick('树形','标准树','单链','宽树')],i=>{
    const children=[['BC','DE','F'],['B','C','D','E','F'],['BCDEF']][i]
    const kids=x=>children[x.charCodeAt(0)-65]||''
    const rows=[],depth=[],breadth=[],q=['A']
    let d=0,b=1
    function dfs(x,path){
      depth.push(x)
      d=Math.max(d,path.length)
      rows.push(['DFS',x,list(path)])
      for(const y of kids(x))dfs(y,path.concat(y))
    }
    dfs('A',['A'])
    while(q.length){
      const x=q.shift();breadth.push(x);q.push(...kids(x))
      b=Math.max(b,q.length)
      rows.push(['BFS',x,list(q)])
    }
    return report(`递归栈峰值 ${d} · 队列峰值 ${b}`,'方式 访问 当前路径或扩展后队列',rows,'子边 '+children.map((x,i)=>x?String.fromCharCode(65+i)+' → '+x:'').filter(Boolean).join('，')+'。')
  })
  lab('B10',[txt('数据流','3 7 2 9 4 8 1 6 5 10'),num('保留 k 项',3,0,12)],(s,k)=>{
    const a=numbers(s,30),h=[]
    function swap(i,j){[h[i],h[j]]=[h[j],h[i]]}
    const rows=a.map(x=>{
      let action='略过'
      if(h.length<k){
        action='加入';h.push(x)
        for(let i=h.length-1;i>0;){
          const p=Math.floor((i-1)/2)
          if(h[p]<=h[i])break
          swap(p,i);i=p
        }
      }else if(k&&x>h[0]){
        action='替换 '+h[0];h[0]=x
        for(let i=0;2*i+1<h.length;){
          let c=2*i+1
          if(c+1<h.length&&h[c+1]<h[c])c++
          if(h[i]<=h[c])break
          swap(i,c);i=c
        }
      }
      return [x,action,list(h),h[0]??'—']
    })
    const top=h.sort((x,y)=>y-x),ref=a.sort((x,y)=>y-x).slice(0,k)
    return report('降序结果 · '+list(top),'读入 动作 堆数组 堆顶',rows,'全排序前 k 项为 '+list(ref)+(list(ref)===list(top)?'，逐项一致。':'，存在偏差。'))
  })
  const nodes=range(6).map(x=>'B0'+(x+1))
  function graph(reverse=false,cycle=false){
    const g=nodes.map(()=>[])
    const edges=[[0,1],[1,2],[1,5],[2,3],[2,4],[4,5]]
    if(cycle)edges.push([5,2])
    edges.forEach(([u,v])=>reverse?g[v].push(u):g[u].push(v))
    return g
  }
  const names=ids=>list(ids.map(i=>nodes[i]))
  const edgeText=g=>g.map((x,i)=>x.length?nodes[i]+'→'+names(x):'').filter(Boolean).join('，')
  lab('B11',[pick('起点',...nodes),pick('方向','顺向看后继','反向查先修')],(start,rev)=>{
    const g=graph(rev),seen=new Set([start]),q=[start],rows=[]
    while(q.length){
      const u=q.shift()
      for(const v of g[u])if(!seen.has(v)){q.push(v);seen.add(v)}
      rows.push(['BFS',nodes[u],names(q)])
    }
    const count=seen.size
    seen.clear()
    function dfs(u,path){
      seen.add(u);rows.push(['DFS',nodes[u],names(path)])
      g[u].forEach(v=>{if(!seen.has(v))dfs(v,path.concat(v))})
    }
    dfs(start,[start])
    return report('含起点共访问 '+count+' 门课','方式 访问 剩余队列或递归路径',rows,edgeText(g))
  })
  lab('B12',[num('S → T',9,-9,20),num('S → M',2,-9,20),num('M → T',3,-9,20)],(a,b,c)=>{
    const neg=Math.min(a,b,c)<0
    const rows=[['S → T',1,a],['S → M → T',2,b+c]]
    return report(neg?'有负边，停用 Dijkstra，仅枚举两条路线':'广搜首选直达 · 最小代价 '+Math.min(a,b+c),'路线 边数 总代价',rows,
      neg?'枚举核对最小代价为 '+Math.min(a,b+c)+'。':`处理 S 后，M 为 ${b}，T 为 ${a}。${a<=b?'可先确定 T。':'经 M 松弛，T 更新为 '+Math.min(a,b+c)+'。'}${a===b+c?'两条路线同价。':''}`)
  })
  lab('B13',[pick('先修关系','原图','增加 B06 → B03')],cycle=>{
    const g=graph(false,cycle),d=nodes.map(()=>0),rows=[],order=[]
    g.flat().forEach(v=>d[v]++)
    const q=range(6).filter(i=>!d[i])
    rows.push(['初始',list(d),names(q)])
    while(q.length){
      const u=q.shift()
      order.push(u)
      for(const v of g[u])if(--d[v]===0)q.push(v)
      rows.push([nodes[u],list(d),names(q)])
    }
    return report('已排出 '+names(order),'出队 剩余入度 待选队列',rows,
      order.length===6?'逐边检查通过。'+edgeText(g):'尚余 '+names(range(6).filter(i=>d[i]))+'。实际环路为 B03 → B05 → B06 → B03，B04 仅受阻。')
  })
  lab('B14',[txt('源词','算法'),txt('目标词','算力学')],(s,t)=>{
    const a=[...s],b=[...t],m=a.length,n=b.length
    check(Math.max(m,n)<=10,'每个词最多 10 个码点。')
    const d=range(m+1).map(i=>range(n+1).map(j=>i+j))
    for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]))
    let i=m,j=n
    const path=[]
    while(i||j){
      if(i&&j&&d[i][j]===d[i-1][j-1]+Number(a[i-1]!==b[j-1])){
        i--;j--;path.push(a[i]===b[j]?'保留 '+a[i]:'替换 '+a[i]+' 为 '+b[j])
      }else if(i&&d[i][j]===d[i-1][j]+1)path.push('删除 '+a[--i])
      else path.push('插入 '+b[--j])
    }
    return {summary:'最短距离 '+d[m][n],head:['源＼目标','∅',...b],rows:d.map((row,i)=>[i?a[i-1]:'∅',...row]),note:'一条最优路径 · '+list(path.reverse()),extra:''}
  })
  lab('B15',[txt('区间，格式为 起点-终点','0-6 1-2 2-4 4-6')],s=>{
    const a=words(s,10).map(x=>{
      check(/^\d{1,3}-\d{1,3}$/.test(x),'示例 0-6 1-2。端点取 0 至 999 的整数。')
      const [l,r]=x.split('-').map(Number)
      check(l<r,'每场开始时刻须早于结束时刻。')
      return [l,r]
    })
    const rows=[]
    const metrics=['早开始','早结束'].map((label,t)=>{
      let last=-1,count=0
      for(const [l,r] of a.slice().sort((x,y)=>x[t]-y[t])){
        const ok=l>=last
        if(ok){last=r;count++}
        rows.push([label,`[${l},${r})`,ok?'接受':'冲突',count])
      }
      return label+' '+count
    })
    let best=0
    for(let k=0;k<2**a.length;k++){
      const z=a.filter((_,i)=>k&(1<<i)).sort((x,y)=>x[0]-y[0])
      if(z.every(([l],i)=>!i||l>=z[i-1][1]))best=Math.max(best,z.length)
    }
    return report(metrics.join(' · ')+' · 枚举最优 '+best,'策略 区间 决策 累计',rows,'同一排序键保持输入次序。独立枚举 '+(2**a.length)+' 个子集。')
  })
  const docs={B03:'数组 索引',B04:'哈希 查找',B08:'二分 查找',B10:'堆 检索',B16:'查找 索引 检索'}
  function search(s){
    const index=new Map(),counts=new Map(),terms=[...new Set(words(s))]
    for(const [id,tags] of Object.entries(docs)) for(const term of words(tags)){
      if(!index.has(term))index.set(term,[])
      index.get(term).push(id)
    }
    const rank=entries=>entries.filter(x=>x[1]).sort(([a,x],[b,y])=>y-x||a.localeCompare(b)).slice(0,3).map(([k,n])=>k+' ×'+n)
    const rows=terms.map(t=>{
      const hits=index.get(t)||[]
      hits.forEach(id=>counts.set(id,(counts.get(id)||0)+1))
      return [t,list(hits),list(rank([...counts]))]
    })
    const ref=rank(Object.entries(docs).map(([id,tags])=>[id,words(tags).filter(t=>terms.includes(t)).length]))
    return {terms,rows,hits:rank([...counts]),ref}
  }
  lab('B16',[txt('教学词表 · 空格分词','查找 索引')],s=>{
    const {terms,rows,hits,ref}=search(s)
    return report(!terms.length?'请输入关键词':hits.length?'前三名 · '+list(hits):'无结果','查询词 倒排表 阶段排名',rows,
      '逐课扫描结果 '+list(ref)+'。词表为 '+Object.entries(docs).map(x=>x.join(' ')).join('，')+'。')
  })


  // C · 仅操作当前页面的教学副本，不执行命令、不发请求
  lab('C01',[pick('工作目录','/lab/code','/lab/data','/lab'),txt('目标路径','../out/run.txt')],(i,s)=>{
    check(s.trim()&&s.length<100,'请填写一个短路径，最多 99 个字符。')
    const cwd=['/lab/code','/lab/data','/lab'][i],parts=s.startsWith('/')?[]:cwd.slice(1).split('/'),rows=[]
    const dirs=['/','/lab','/lab/code','/lab/data','/lab/out'],files=['/lab/code/main.py','/lab/data/input.txt','/lab/out/run.txt']
    const path=()=>'/'+parts.join('/')
    const steps=s.split('/').filter(Boolean)
    let found=true
    for(const [j,item] of steps.entries()){
      if(item==='..')parts.pop()
      else if(item!=='.')parts.push(item)
      found=dirs.includes(path())||(files.includes(path())&&j===steps.length-1&&!s.endsWith('/'))
      rows.push([item,path(),found?'存在':'路径错误'])
      if(!found)break
    }
    return report(!found?'找不到该路径':(files.includes(path())?'文件 · ':'目录 · ')+path(),'分量 解析到 状态',rows,
      '虚构文件树包含 '+files.join('，')+'。只解析路径，不访问设备。')
  })
  lab('C02',[txt('教学日志 · 每行是状态和一项标记','OK A\nFAIL IO\nFAIL DATA\nOK B\nFAIL IO','textarea')],s=>{
    const lines=s.length?s.replace(/\n$/,'').split('\n'):[],errors=[]
    let ok=0,bad=0
    const rows=lines.map((line,i)=>{
      const m=/^(OK|FAIL)\s+(\S+)$/.exec(line.trim())
      if(!m)bad++
      else if(m[1]==='OK')ok++
      else errors.push(m[2])
      return [i+1,line,m?m[1]==='OK'?'成功':'失败 · '+m[2]:'格式异常']
    })
    const freq=new Map()
    errors.sort().forEach(reason=>freq.set(reason,(freq.get(reason)||0)+1))
    return report(`共 ${lines.length} 行 = ${ok} 成功 + ${errors.length} 失败 + ${bad} 异常`,'行 原文 分类',rows,
      '排序后 '+list(errors)+' · counts.txt 摘要 '+list([...freq].map(([x,n])=>n+' '+x)))
  })
  lab('C03',[pick('作业甲','运行中','阻塞并保留分配','正常退出'),num('乙申请设备',2,1,3)],(i,n)=>{
    const free=i===2?2:1
    return report(`分配乙之前剩 ${free} 块 · ${free<n?'乙继续排队':'乙可以启动'}`,'作业 状态 占用设备 备注',[
      ['甲',['运行','阻塞','退出'][i],2-free,['计算','等待输入','退出码 0'][i]],
      ['乙',n<=free?'运行':'排队',n<=free?n:0,'请求 '+n+' 块'],
      ['丙','阻塞',0,'等待读盘'],['丁','退出',0,'退出码 1']
    ],'教学节点最多提供 2 块设备。乙要求一次分配全部设备，不模拟其他限制。')
  })
  lab('C04',[pick('数据版本','v2','v1'),pick('求解库','1.1','1.0'),pick('随机种子','19','7')],(data,lib,seed)=>{
    const scenarios=[55,53,54,52,43,41,42,40]
    const value=scenarios[4*data+2*lib+seed],delta=value-40
    return report(`偏差 ${(delta/1000).toFixed(3)} · ${delta<=2?'容差内':'超过容差'} · ${3-data-lib-seed} 项改动`,
      '清单 数据 库 种子 误差',[['甲','v1','1.0',7,'0.040'],['乙','v2','1.1',19,'0.055'],['当前',data?'v1':'v2',lib?'1.0':'1.1',seed?7:19,(value/1000).toFixed(3)]],
      '预设教学记录，所有组合固定代码与划分。当前行按清单查表，未实际训练。')
  })
  lab('C05',[pick('情形','冷启动','仅 DNS 缓存','已有可复用连接','允许直接用新鲜响应'),num('解析 ms',20,1,200),num('请求到响应 ms',50,1,500)],(i,d,r)=>{
    let elapsed=0
    const rows=[d,30,30,r].map((t,j)=>{
      const needed=j>=[0,1,3,4][i]
      if(needed)elapsed+=t
      return [['DNS','TCP','TLS','HTTP'][j],needed?'执行':'略过',needed?t:0,elapsed]
    })
    return report('网络总计 '+elapsed+' ms','阶段 动作 耗时/ms 累积/ms',rows,'只模拟加载一种资源，忽略页面渲染与本地读取时间。')
  })
  lab('C06',[txt('查询课号','B04'),pick('状态','目录正常','目录暂不可用','网络中断')],(s,status)=>{
    const id=s.trim(),valid=/^[A-J]\d{2}$/.test(id),ok=Object.hasOwn(docs,id)
    const code=status===2?0:!valid?400:status?503:!ok?404:200
    const title={B03:'数组、链表与索引',B04:'哈希表与计数',B08:'二分查找与边界',B10:'堆与前 k 项',B16:'课程检索小项目'}
    const action={0:'检查网络连接',400:'请改用一位大写字母和两位数字',404:'请检查目标是否在教学目录',503:'保留查询，稍后再试',200:'显示课名'}
    return report((code?'HTTP '+code:'无响应')+' · '+action[code],'阶段 模拟消息',[
      ['请求','GET /lesson?id='+encodeURIComponent(id.replace(/[\uD800-\uDFFF]/g,'�'))],['参数校验',code===0?'未到达':valid?'通过':'格式有误'],
      ['响应',code===200?JSON.stringify({id,title:title[id]}):action[code]]
    ],'只查询教学目录 '+Object.keys(docs).join('、')+'，不会发出真实请求。')
  })
  lab('C07',[pick('到达顺序','甲先提交','乙先提交'),pick('写入规则','原子版本检查','无条件覆盖'),num('甲进度 %',60,0,100),num('乙进度 %',40,0,100)],(i,mode,a,b)=>{
    let v=3,x=30
    const rows=[['初始','同时读取 v3','30%',v]]
    for(const j of [i,1-i]){
      const ok=mode||v===3
      if(ok){x=j?b:a;v++}
      rows.push(['甲乙'[j],ok?'提交成功':'版本冲突',x+'%',v])
    }
    return report(`保留 ${x}% · 版本 ${v}`,'设备 操作 进度 版本',rows,'两份请求的期望版本都是 3。冲突时保留已经落库的版本，等待用户合并。')
  })
  lab('C08',[slider('读取时刻（秒）',6,0,20),num('TTL（秒）',10,1,20),pick('策略','等到过期','主动失效')],(t,ttl,active)=>{
    const rows=[[0,'填入缓存','查找 v1']]
    const db=t>=4?'二分查找 v2':'查找 v1'
    if(t>=4)rows.push([4,'改名',db])
    if(active&&t>=4)rows.push([4,'列表失效','清空'])
    const hit=t<ttl&&!(active&&t>=4),cached=hit?'查找 v1':db
    rows.push([t,'详情读库',db],[t,hit?'列表命中':'列表回源',cached])
    return report(db===cached?'版本一致':'列表仍为旧标题','秒 动作 内容',rows,'每次调参都从 0 秒重新开始。若同时读写，先改名后读取。')
  })
  lab('C09',[pick('首次调用','提交后丢回执','未到达','正常返回'),pick('重试策略','同一请求号去重','不去重','换新请求号')],(scenario,mode)=>{
    const rows=[]
    let total=0
    function call(n,id){
      const arrive=n>1||scenario!==1,ack=n>1||scenario===2,repeat=arrive&&total&&mode===0
      if(arrive&&!repeat)total++
      rows.push([n,id,arrive?repeat?'返回旧结果':'新增一条':'未到达',ack?'已确认':'超时',total])
      return ack
    }
    if(!call(1,'R7'))call(2,mode===2?'R8':'R7')
    return report(`${rows.length} 次请求 · ${total} 条记录`,'调用 请求号 服务端 客户端 记录总数',rows,
      '每次只提交同一条 B08 错题，最多重试一次。以记录条数核对副作用。')
  })
  lab('C10',[pick('离线节点','乙','甲','丙','甲乙','甲丙','乙丙','无'),pick('副本数','两份','一份')],(i,one)=>{
    const down=['乙','甲','丙','甲乙','甲丙','乙丙',''][i],missing=[]
    const rows=['P','Q','R'].map((x,j)=>{
      const replicas=[...'甲乙丙甲'.slice(j,j+(one?1:2))],up=replicas.filter(node=>!down.includes(node))
      if(!up.length)missing.push(x)
      return [x,list(replicas),list(up),up.length?'可读':'不可读']
    })
    return report('不可读分片 · '+list(missing),'分片 副本节点 在线来源 状态',rows,'读任一在线副本即可。假定副本版本相同。')
  })
  lab('C11',[pick('主体','访客','甲','乙'),pick('资源','公开课','甲的进度','乙的进度'),pick('动作','读取','写入')],(u,r,a)=>{
    const rules=(user,target,action)=>!target?!action:user===target
    const allow=rules(u,r,a),names=['访客','甲','乙']
    const rows=range(3).flatMap(user=>range(3).map(target=>[
      names[user],['公开课','甲的进度','乙的进度'][target],...range(2).map(action=>
        (user===u&&target===r&&action===a?'● ':'')+(rules(user,target,action)?'允许':'拒绝'))
    ]))
    return report(allow?'允许 · 符合访问规则':!u&&r?'拒绝 · 请先登录':'拒绝 · 没有相应权限','主体 资源 读取 写入',rows,
      '● 标出当前组合。此表枚举教学策略，拒绝时不返回个人进度值。')
  })
  lab('C12',[pick('断点','R1 落库后丢回执','R1 未发出','R1 确认后','两项均成功'),pick('连接','重连','仍离线'),pick('服务端','按请求号去重','每次都写入'),txt('查课关键词','二分 查找')],(cut,reconnect,mode,s)=>{
    const q=['R1','R2'],seen=new Set(),rows=[],{hits}=search(s)
    let count=0,done=false
    const snap=(id,action)=>rows.push([id,action,list(q),count,done?'是':'否'])
    function send(ack){
      const id=q[0],repeat=!mode&&seen.has(id)
      if(!repeat){
        if(id==='R1')count++
        else done=true
        seen.add(id)
      }
      if(ack)q.shift()
      snap(id,(repeat?'去重':'提交')+(ack?'并确认':'后丢回执'))
    }
    snap('—','加入本地队列')
    if(cut!==1)send(cut!==0)
    if(cut===3)send(true)
    if(!reconnect)while(q.length)send(true)
    return report(`${q.length?'等待重连':count===1&&done?'两端一致':'重复记错'} · 查课 ${list(hits)}`,'事件 动作 待发 远端错次 已完成',rows,
      '教学客户端固定提交 B08 的错题 R1 与完成事件 R2，各一次。查课只读取 B16 的词表，不改变事件。')
  })
})()


;
;(()=>{
  'use strict'
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
  const sum=a=>a.reduce((s,t)=>s+t,0)
  const f=x=>x.toFixed(4)
  const pct=x=>+(100*x).toFixed(3)+'%'
  const soft=a=>{
    const e=a.map(t=>Math.exp(t-Math.max(...a))),z=sum(e)
    return e.map(x=>x/z)
  }
  const table=(header,rows)=>`<div class="scroll"><table><thead><tr>${header.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map(a=>`<tr>${a.map((x,i)=>i?`<td>${x}</td>`:`<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
  const heat=(x,t=f(x))=>`<span style="display:block;background:rgba(23,150,121,${.04+.43*x});padding:5px;text-align:center;border-radius:4px">${t}</span>`
  const vector=a=>'('+a.map(x=>+f(x)).join(', ')+')'
  const choice=(key,label,value,entries)=>({key,label,value,entries:entries.map(e=>Array.isArray(e)?e:[e,e])})
  const range=(key,label,value,min,max,step=1)=>({key,label,value,min,max,step})
  const field=(key,label,value)=>({key,label,value})
  function lab(id,controls,compute){
    window.LABS[id]=(el,save,prior)=>{
      const q=s=>el.querySelector(s)
      const node=k=>q(`[name="${k}"]`)
      let record
      el.innerHTML=`<div class="controls tf-inputs">${controls.map(c=>`<label>${c.label} ${
        c.entries?`<select name="${c.key}">${c.entries.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`:
        c.step?`<output data-for="${c.key}"></output><input style="display:block;width:145px;max-width:100%" name="${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}">`:
        `<input name="${c.key}" maxlength="120" style="max-width:100%" autocomplete="off">`}</label>`).join('')}</div>
        <div class="tf-output"></div>
        <div class="controls"><button type="button" class="btn tf-save">保存实验</button><button type="button" class="ghost tf-reset">恢复初始值</button><span class="muted">教学数据 · 本地计算</span></div>`
      function draw(){
        const data={}
        controls.forEach(c=>{
          const val=node(c.key).value
          data[c.key]=c.entries||c.step?Number(val):val
          if(c.step)q(`[data-for="${c.key}"]`).textContent=val
        })
        const [summary,html,results]=compute(data)
        record={inputs:data,summary,results}
        q('.tf-output').innerHTML=`<p class="result">${summary}</p>${html}`
      }
      function load(saved){
        controls.forEach(c=>{
          const x=saved?.[c.key]
          node(c.key).value=c.entries?(c.entries.some(e=>e[0]===x)?x:c.value):
            c.step?(Number.isFinite(x)?x:c.value):(typeof x==='string'?x.slice(0,120):c.value)
        })
        draw()
      }
      q('.tf-inputs').oninput=draw
      q('.tf-save').onclick=()=>save(record)
      q('.tf-reset').onclick=()=>load()
      load(prior?.inputs)
    }
  }

  lab('F01',[field('line','原文','研究生命AI'),field('vocab','词表 · 空格分隔','研究生 研究 生命 AI')],({line,vocab})=>{
    const words=vocab.split(/\s+/u).filter(Boolean).sort((a,b)=>Array.from(b).length-Array.from(a).length)
    const chars=Array.from(line), longest=[]
    let pos=0
    while(pos<line.length){
      const piece=words.find(w=>line.startsWith(w,pos))||String.fromCodePoint(line.codePointAt(pos))
      longest.push(piece)
      pos+=piece.length
    }
    const display=a=>a.map(x=>`<span style="background:var(--soft);padding:3px 6px;border-radius:6px;white-space:pre-wrap;overflow-wrap:anywhere">${esc(x)}</span>`).join(' ')||'空序列'
    return [`逐字符 ${chars.length} 项 · 最长匹配 ${longest.length} 项`,[chars,longest].map((a,i)=>`<h4>${i?'从左最长匹配':'逐 Unicode 码点'}</h4><p style="line-height:2.1">${display(a)}</p><p>${a.join('')===line?'✓ 拼接后与原文相同':'还原失败'}</p>`).join('')+
      '<p>删除词表里的“研究生”，检查“生命”能否保留。未命中时退回一个码点，空串直接结束。</p>',{chars,longest}]
  })
  lab('F02',[choice('reversed','词序',0,[[0,'我 → 爱'],[1,'爱 → 我']]),choice('position','位置向量',1,[[1,'加入'],[0,'关闭']])],({reversed,position})=>{
    const emb=[[2,1],[0,2]], rows=[reversed,1-reversed].map((id,pos)=>{
      const p=pos?[0,position]:[position,0], out=emb[id].map((v,j)=>v+p[j])
      return {word:'我爱'[id],emb:emb[id],p,out}
    })
    const target=rows[reversed].out, change=[target[0]-(2+position),target[1]-1]
    return [`“我”的当前位置为 ${reversed+1}，表示 ${vector(target)}`,
      table(['词','查表','位置','相加后'],rows.map(x=>[x.word,vector(x.emb),vector(x.p),vector(x.out)]))+
      `<p>与当前设置下的原词序相比，“我”的表示变化为 ${vector(change)}。</p>`,{rows,change}]
  })
  lab('F06',[range('strength','键强度',2,0,4,.25),choice('swapped','第二头键序',1,[[1,'对调'],[0,'原序']])],({strength,swapped})=>{
    const h=[0,swapped].map(s=>{
      const A=[0,1].map(i=>soft(i===s?[strength,0]:[0,strength]))
      const out=A.map(([a,b])=>[a+3*b,0,0,0])
      return {A,out}
    })
    const joined=h[0].out.map((row,i)=>row.concat(h[1].out[i]))
    return [`首通道 ${f(joined[0][0])} 与 ${f(joined[0][4])} · 拼接 2 × ${joined[0].length}`,
      '<p>每头取 4 维。Q 的前两列为 2 倍单位阵，K 为指定强度的单位阵或行交换。V 的首列为 (1,3)，其余分量补 0。缩放因子为 √4。</p><div class="cols">'+
      h.map(({A},j)=>`<div><h4>头 ${j+1} · 权重</h4>`+table(['读出','键 1','键 2'],A.map((a,i)=>[i+1,...a.map(t=>heat(t))]))+'</div>').join('')+'</div>'+
      table(['词位','拼接后的 8 维值'],joined.map((r,i)=>[i+1,vector(r)])),{h,joined}]
  })
  lab('F07',[range('a','输入 x₁',1,-4,4),range('b','输入 x₂',3,-4,4),choice('skip','残差',1,[[1,'加回输入'],[0,'关闭']])],({a,b,skip})=>{
    const mean=(a+b)/2,variance=((a-mean)**2+(b-mean)**2)/2
    const x=[a,b], y=x.map(t=>(t-mean)/Math.sqrt(variance+1e-6)), hidden=[...y,-y[0],-y[1]].map(t=>Math.max(0,t))
    const branch=hidden.slice(0,2), out=branch.map((t,j)=>t+skip*x[j])
    return [`输出 ${vector(out)} · 均值 ${mean}，方差 ${variance}`,table(['步骤','维度','向量'],[x,y,hidden,branch,out].map((v,j)=>[['输入','归一化','展开与 ReLU','取前两维','输出'][j],v.length,vector(v)]))+
      '<p>分母为 √(方差 + 10⁻⁶)，显示四位小数。将两个输入调成相同值，检查残差分支。</p>',{x,mean,variance,y,hidden,branch,out}]
  })
  lab('F08',[choice('source','源词数',2,[2,3,4]),choice('row','目标查询',2,[[1,'开始 → 甲'],[2,'甲 → 乙'],[3,'乙 → 丙']])],({source,row})=>{
    const s=['源一','源二','源三','源四'].slice(0,source),t=['开始','甲','乙']
    const find=(queries,keys,causal)=>queries.map((_,i)=>keys.map((k,j)=>+(causal?j<=i:true)))
    const a=[find(s,s,false),find(t,t,true),find(t,s,false)], counts=a.map(r=>sum(r.flat()))
    return [`可见连线数 ${counts.join('、')}`,a.map((r,j)=>`<h4>${['编码器自注意力','解码器因果自注意力','交叉注意力'][j]}</h4>`+
      table(['查询',...(j===1?t:s)],r.map((v,i)=>[(j&&i+1===row?'◆ ':'')+(j?t:s)[i],...v.map(x=>heat(x,x?'可见':'×'))]))).join('')+
      `<p>第 ${row} 个目标查询可读 ${t.slice(0,row).join('、')}，还可读全部 ${s.length} 个源位置。每个可见格表示一条查询到键的连线。</p>`,{masks:a,counts}]
  })
  lab('F09',[range('p','P(爱 | 我)',.5,0,1,.025),range('q','P(数学 | 我爱)',.125,0,1,.025)],({p,q})=>{
    const loss=t=>t?-Math.log(t):Infinity, nll=(loss(p)+loss(q))/2, ppl=Math.exp(nll)
    const display=x=>Number.isFinite(x)?f(x):'∞'
    return [`平均负对数似然 ${display(nll)} · 困惑度 ${display(ppl)}`,
      table(['输入','左移标签','概率','负对数'],[['我','爱',p,display(loss(p))],['爱','数学',q,display(loss(q))],['数学','填充','—','忽略'],['填充','无','—','忽略']])+
      `<p>${p&&q?'有效词元只有两个，复核 1/√(pq) = '+f(1/Math.sqrt(p*q))+'。':'观察到的词概率为零，负对数及困惑度趋于无穷。'}</p>`,{nll:display(nll),ppl:display(ppl)}]
  })
  lab('F10',[range('threshold','重复阈值',.8,0,1,.05)],({threshold})=>{
    const cases=[['检查行和','检查行和。',true],['手算注意力','请手算注意力',true],['核对权重总和','验证权重和',true],
      ['检查行和','检查列和',false],['增加训练样本','减少训练样本',false],['修改键向量','修改值向量',false]]
    const set=t=>new Set(t.replace(/[。！？、\s]/gu,''))
    const rows=cases.map(([train,test,duplicate])=>{
      const a=set(train),b=set(test), score=[...a].filter(c=>b.has(c)).length/new Set([...a,...b]).size
      return {train,test,duplicate,score,remove:score>=threshold}
    })
    const fp=rows.filter(r=>!r.duplicate&&r.remove).length,fn=rows.filter(r=>r.duplicate&&!r.remove).length
    return [`误删 ${fp} 对 · 漏检 ${fn} 对`,
      '<p>同一任务的三对改写已由教学标注指定。按字符集合交并比 ≥ 阈值判重复。</p>'+
      table(['训练','测试','标注','Jaccard','判定'],rows.map(r=>[r.train,r.test,r.duplicate?'重复':'不同',f(r.score),r.remove?(r.duplicate?'去重':'误删'):(r.duplicate?'漏检':'保留')])),{rows,fp,fn}]
  })
  lab('F11',[range('temperature','温度 T',1,.1,5,.1),range('p','核采样阈值 p',.8,.05,1,.05)],({temperature,p})=>{
    const probs=soft([4,2,1].map(x=>Math.log(x)/temperature)),cdf=probs.map((_,i)=>sum(probs.slice(0,i+1)))
    let n=cdf.findIndex(x=>x>=p-1e-14)+1
    if(!n)n=3
    const final=probs.map((x,i)=>i<n?x/cdf[n-1]:0)
    return [`候选 ${'甲乙丙'.slice(0,n).split('').join('、')} · 原概率质量 ${f(cdf[n-1])}`,
      table(['词','分数','温度后','累积','最终概率'],probs.map((x,i)=>['甲乙丙'[i],['ln 4','ln 2','0'][i],heat(x),f(cdf[i]),heat(final[i])]))+
      '<p>按概率从高到低排列，保留累计质量首次达到 p 的前缀，再归一化。最后一列才是采样分布。</p>',{probs,cdf,final}]
  })

  lab('F12',[range('steps','解码步数',4,1,4),range('bias','查询首维',0,-2,2,.25)],({steps,bias})=>{
    function kv(i){return {key:[i,1],value:[i,0]}}
    function attend(prefix){
      const a=soft(prefix.map(({key})=>bias*key[0]/Math.sqrt(2)))
      return sum(a.map((x,j)=>x*prefix[j].value[0]))
    }
    const cache=[], rows=[]
    let cost=0
    for(let step=1;step<=steps;step++){
      const prefix=Array.from({length:step},(_,j)=>kv(j+1))
      cache.push(kv(step))
      cost+=prefix.length
      const full=attend(prefix), cached=attend(cache)
      rows.push({step,full,cached,cost,size:cache.length*4,error:Math.abs(full-cached)})
    }
    return [`累计重算 ${cost} 个位置 · 缓存只算 ${steps} 个 · 占 ${4*steps} 个标量`,
      '<p>Kᵢ = (i,1)，Vᵢ = (i,0)，Q 的第二维为零。两条路径分别重建前缀与追加缓存，均在完整前缀上做注意力。</p>'+
      table(['步','重算','缓存','绝对差','累计重算位置','缓存标量'],rows.map(r=>[r.step,f(r.full),f(r.cached),r.error,r.cost,r.size])),{cache,rows}]
  })
  lab('F13',[choice('last','训练目标',0,[[0,'两轮回答'],[1,'只用末轮']]),range('p','答甲的概率',.5,.05,1,.05),range('q','答乙的概率',.25,.05,1,.05)],({last,p,q})=>{
    const words=['问甲','答甲','问乙','答乙'],mask=[0,1-last,0,1],shift=mask.slice(1).concat(0)
    const nll=[-Math.log(p),0,-Math.log(q),0].map((t,i)=>t*shift[i])
    return [`有效回答 ${sum(shift)} 项 · 平均损失 ${f(sum(nll)/sum(shift))}`,
      table(['当前输入','目标侧掩码','下一词','预测侧掩码','计入损失'],words.map((x,i)=>[x,mask[i],words[i+1]||'—',shift[i],shift[i]?f(nll[i]):'忽略']))+
      '<p>目标侧标记哪个词是回答，左移后标记哪一行预测它。整段仍作为上下文参与前向计算。</p>',{mask,shift,nll}]
  })
  lab('F14',[range('rank','秩 r',4,1,64),choice('denom','比例分母',0,[[0,'基座参数'],[1,'基座与适配器']])],({rank,denom})=>{
    const base=128*64,p=128*rank,q=64*rank,total=p+q
    return [`可训练 ${total} 个参数 · 占所选分母 ${pct(total/(base+denom*total))}`,
      table(['矩阵','尺寸','个数','更新'],[['基座','128 × 64',base,'冻结'],['A',`128 × ${rank}`,p,'参与'],['B',`${rank} × 64`,q,'参与']])+
      `<p>两个小矩阵相乘得到 128 × 64 的增量。相对直接更新原矩阵，${total<base?'节省':'增加'} ${Math.abs(base-total)} 个参数。试着找到满足 192r &lt; 8192 的最大整数秩。</p>`,{p,q,total,base,ratio:total/(base+denom*total)}]
  })

  // Fixed teaching prompts, reference answers and plausible distractors.
  const bank=[
    ['分词能还原原文，代表词界唯一吗？','不代表','代表'],
    ['交换位置会改变固定词表的查表值吗？','不会','会'],
    ['查询 3 行，键 5 行，得分矩阵形状？','3×5','5×3'],
    ['键宽为 4，缩放时除以几？','2','4'],
    ['第 2 行在因果遮罩下能读第 3 行吗？','不能','能'],
    ['两头各输出 4 维，拼接后多宽？','8','4'],
    ['残差加法的两侧形状应匹配吗？','应匹配','无须匹配'],
    ['源长 2、目标长 3，交叉注意力有几行？','3','2'],
    ['两个正确词概率都为 0.5，困惑度？','2','4'],
    ['两个相同非空集合的 Jaccard 值？','1','0'],
    ['温度提高时，固定非等分数的分布如何变化？','更平坦','更尖锐'],
    ['键值各 2 维，4 步存几个标量？','16','8'],
    ['只训练回答时，提问还在上下文中吗？','在','不在'],
    ['128×64 层做秩 4 适配，训练几个权重？','768','8192'],
    ['调换展示顺序后都选左，身份翻转了吗？','翻转了','没有'],
    ['20 题弃答 2 道，覆盖率多少？','90%','10%'],
    ['softmax 输入 [0,0] 的第一项？','0.5','0'],
    ['logits 同加 1 会改变 softmax 吗？','不会','会'],
    ['精确遮罩下，被挡项的权重是多少？','0','1'],
    ['固定 Q、K，只改 V 会改变该层的权重吗？','不会','会']
  ]
  const options=(key,labels,values)=>`<select aria-label="${key}" data-k="${key}">${labels.map((t,j)=>`<option value="${j}"${+values===j?' selected':''}>${t}</option>`).join('')}</select>`
  const valid=(n,k)=>Number.isInteger(n)&&n>=0&&n<=k?n:0
  window.LABS.F15=(el,save,prior)=>{
    let judgments=[]
    const q=s=>el.querySelector(s)
    const choices=['待选','左','右']
    function draw(){
      const completed=judgments.filter(r=>r.every(Boolean))
      const flips=completed.filter(([a,b])=>a===b).length
      const identity=(n,round)=>!n?'—':(n===round+1?'A':'B')
      q('.tf-score').textContent=`已完成 ${completed.length}/10 对 · 身份翻转 ${flips} 对${completed.length?' · '+pct(flips/completed.length):''}`
      q('.tf-flips').innerHTML=table(['题','首轮身份','反序身份','判定'],judgments.map(([a,b],j)=>[j+1,identity(a,0),identity(b,1),a*b?(a===b?'翻转':'一致'):'未完成']))
    }
    function reset(rows){
      judgments=bank.slice(0,10).map((_,j)=>[0,1].map(k=>valid(rows?.[j]?.[k],2)))
      el.innerHTML=`<p>十对教学回答，每题独立选择两轮中更好的回答。第二轮左右对调。先作选择，再展开身份对照。</p><p class="result tf-score"></p>
      <div class="controls"><button class="ghost tf-ex">填入例题前三对</button><button class="ghost tf-left">模拟始终选左</button></div>`+
      bank.slice(0,10).map(([prompt,a,b],j)=>{
        const answers=j%2?[b,a]:[a,b]
        return `<div class="panel"><strong>${j+1}　${prompt}</strong>`+table(['轮次','左侧','右侧','偏好'],[0,1].map(k=>[k+1,answers[k],answers[1-k],options('第'+(j+1)+'题第'+(k+1)+'轮',choices,judgments[j][k])]))+'</div>'
      }).join('')+
      `<details><summary>身份对照 · 首轮左为 A，反序左为 B</summary><div class="tf-flips"></div></details>
      <div class="controls"><button class="btn tf-save">保存实验</button><button class="ghost tf-reset">恢复初始值</button></div>`
      el.querySelectorAll('select').forEach((s,i)=>s.onchange=()=>{judgments[Math.floor(i/2)][i%2]=+s.value;draw()})
      q('.tf-ex').onclick=()=>reset([[1,2],[2,2],[1,1],...judgments.slice(3)])
      q('.tf-left').onclick=()=>reset(bank.slice(0,10).map(()=>[1,1]))
      q('.tf-reset').onclick=()=>reset()
      q('.tf-save').onclick=()=>save({summary:q('.tf-score').textContent,judgments:judgments.map(r=>r.slice())})
      draw()
    }
    reset(prior?.judgments)
  }

  window.LABS.F16=(el,save,prior)=>{
    const q=s=>el.querySelector(s)
    const states=['待评','正确','错误','弃答']
    const keys=['蓝组','橙组']
    const models=['模型乙','模型甲']
    const codes=['11313111133121113113','11121131111211231121']
    const answers=bank.map(([,a,b],j)=>codes.map(c=>['',a,b,'暂不回答'][+c[j]]))
    let scores,penalty,revealed
    function counts(k){
      const total=t=>scores.filter(r=>r[k]===t).length
      const yes=total(1),no=total(2),skip=total(3),done=yes+no
      return [yes,no,skip,pct(done/20),done?pct(yes/done):'—',yes-penalty*no]
    }
    function draw(){
      const completed=scores.flat().filter(Boolean).length
      const locked=completed===40&&revealed
      q('.tf-reveal').disabled=completed!==40||locked
      q('.tf-reference').disabled=locked
      q('.tf-penalty').disabled=locked
      el.querySelectorAll('select[data-k]').forEach((s,i)=>{
        s.disabled=locked
        s.value=scores[Math.floor(i/2)][i%2]
      })
      q('.tf-score').textContent=`已评 ${completed}/40 项 · 答对 +1，答错 −${penalty}，弃答 0${locked?' · 评分已锁定':''}`
      q('.tf-report').innerHTML=completed===40?table(['代号','对','错','弃','覆盖率','已答正确率','分数'],keys.map((t,k)=>[locked?t+' · '+models[k]:t,...counts(k)])):'<p>全部评完后再比较结果。</p>'
    }
    function reset(old){
      scores=bank.map((_,j)=>[0,1].map(k=>valid(old?.scores?.[j]?.[k],3)))
      penalty=Number.isInteger(old?.penalty)?valid(old.penalty,3):2
      revealed=old?.revealed===true&&scores.flat().every(Boolean)
      el.innerHTML=`<p>模型评测演示，不计入个人成绩。固定 20 题和两组教学回答。可按参考答案一键填入评分，也可先约定扣分，再盲评，锁定后可恢复初始值重新开始。</p>
        <div class="controls"><label>错题扣分 <select class="tf-penalty">${[0,1,2,3].map(n=>`<option ${n===penalty?'selected':''}>${n}</option>`).join('')}</select></label>
        <button class="ghost tf-reference">按参考答案填入评分</button></div><p class="result tf-score"></p><div class="tf-report"></div>
        <div class="controls"><button class="btn tf-reveal">锁定评分并揭示身份</button><button class="btn tf-save">保存实验</button><button class="ghost tf-reset">恢复初始值</button></div>`+
        bank.map(([prompt,correct],j)=>`<div class="panel"><strong>${j+1}　${prompt}</strong><p>参考答案　${correct}</p>`+
          table(['代号','回答','打分'],keys.map((key,k)=>[key,answers[j][k],options('第'+(j+1)+'题'+key,states,scores[j][k])]))+'</div>').join('')
      q('.tf-penalty').onchange=e=>{penalty=+e.target.value;draw()}
      el.querySelectorAll('select[data-k]').forEach((s,i)=>s.onchange=()=>{scores[Math.floor(i/2)][i%2]=+s.value;draw()})
      q('.tf-reference').onclick=()=>{scores=bank.map((_,j)=>codes.map(c=>+c[j]));draw()}
      q('.tf-reveal').onclick=()=>{revealed=true;draw()}
      q('.tf-reset').onclick=()=>reset()
      q('.tf-save').onclick=()=>save({penalty,revealed,scores:scores.map(r=>r.slice()),summary:q('.tf-score').textContent,metrics:keys.map((t,k)=>({group:revealed?models[k]:t,values:counts(k)}))})
      draw()
    }
    reset(prior)
  }
})();

;
;(()=>{

  'use strict'
  // All random comparisons use the same input stream for each paired run.
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)), sum=a=>a.reduce((s,x)=>s+x,0)
  const avg=a=>sum(a)/a.length, sq=x=>x*x, dot=(a,b)=>sum(a.map((v,i)=>v*b[i]))
  const variance=a=>{let m=avg(a);return avg(a.map(x=>sq(x-m)))}, sd=a=>Math.sqrt(variance(a))
  const sigmoid=x=>1/(1+Math.exp(-x)), zero=n=>seq(n,()=>0)
  function stream(s) {
    const u=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)+.5)/4294967296
    u.z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(Math.PI*2*u())
    return u
  }
  const f=x=>typeof x!=='number'?x:!isFinite(x)?'无定义':x!==0&&(Math.abs(x)<.0001||Math.abs(x)>1e5)?x.toExponential(3):+x.toFixed(5)
  const list=a=>a.map(f).join('，')
  const note=s=>`<p class="muted">${s}</p>`, answer=s=>`<p class="result">${s}</p>`
  function tab(head,arr){
    return `<div class="scroll"><table><thead><tr>${head.split(' ').map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${arr.map(row=>`<tr>${row.map(v=>`<td>${f(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  }
  const colors=['#127066','#b95d33','#395eb6']
  const svg=(body,label,w=380,h=154)=>`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" style="display:block;width:100%;max-width:530px;margin:12px auto;font-size:12px;touch-action:pan-y">${body}</svg>`
  function lines(names,ys,axis='步'){
    const hi=Math.max(1e-12,...ys.flat()), lo=Math.min(0,...ys.flat()), x=(j,n)=>62+298*j/Math.max(1,n-1), y=v=>13+106*(hi-v)/(hi-lo)
    return svg(`<g fill="currentColor"><text x="1" y="17">${f(hi)}</text><text x="1" y="122">${f(lo)}</text><text x="62" y="140">0</text><text x="360" y="140" text-anchor="end">${ys[0].length-1} ${axis}</text></g><path d="M62 13 V119 M62 ${y(0)}H360" fill="none" stroke="#b4c7bf"/>`+
      ys.map((a,i)=>`<polyline fill="none" stroke="${colors[i]}" stroke-width="2" stroke-dasharray="${['none','6 3','3 2'][i]}" points="${a.map((v,j)=>`${x(j,a.length)},${y(v)}`).join(' ')}"/>`).join(''),names.join('、')+' 随'+axis+'的变化')+
      `<div style="text-align:center">${names.map((v,i)=>`<span style="color:${colors[i]}">${['━','┄','┈'][i]} ${v}</span>`).join('　')}</div>`
  }
  const seed=['种子',17,1,999], yes=['关','开']
  function lab(id,fields,compute,bind){
    window.LABS[id]=(el,save,prior)=>{
      const controls=fields.map(([label,v,min,max,step=1],i)=>{
        const input=Array.isArray(min)?`<select>${min.map((s,k)=>`<option value="${k}">${s}</option>`).join('')}</select>`:
          `<input style="width:min(150px,56vw)" type="range" min="${min}" max="${max}" step="${step}">`
        return `<label>${label} <output></output>${input}</label>`
      })
      el.innerHTML=`<div class="controls">${controls.join('')}</div><div class="panel" style="margin:12px 0"></div><div class="controls"><button class="btn">保存实验</button><button class="ghost">恢复初始值</button><small class="muted">教学数据 · 浏览器实算</small></div>`
      const out=el.querySelector('.panel'), inputs=[...el.querySelectorAll('input,select')], labels=el.querySelectorAll('output')
      let values
      function run(){
        values=inputs.map((t,i)=>{labels[i].textContent=t.tagName==='INPUT'?t.value:'';return +t.value})
        out.innerHTML=compute(...values)
        if(bind)bind(out,inputs,run)
      }
      function restore(p){
        inputs.forEach((t,i)=>{
          const [name,v,m,M]=fields[i], n=p?.参数?.[name]
          t.value=Number.isFinite(n)&&(Array.isArray(m)?m[n]!==undefined:n>=m&&n<=M)?n:v
        })
        run()
      }
      inputs.forEach(t=>t.oninput=run)
      el.querySelector('.btn').onclick=()=>{
        const result={参数:Object.fromEntries(fields.map(([name],i)=>[name,values[i]])),结果:out.innerText}
        if(id==='H05')result['四档图像（每档依次为加噪与重建，按行展开）']=
          [...out.querySelectorAll('[data-pixels]')].map(image=>image.dataset.pixels)
        save(result)
      }
      el.querySelector('.ghost').onclick=()=>restore()
      restore(prior)
    }
  }

  lab('D01',[['发起时间',18,16,23],['排除未到字段',0,yes]],(t,hide)=>{
    const rows=[['周日总量',120,0],['周一累计量',90,17],['周二气温预报',28,16],['周一总量',118,24],['周二实测气温',29,48],['周二总量',132,49]]
    return note('以周一零时为起点，按教学设定的到账时间筛选特征。')+tab('字段 数值 到账小时 用途',rows.map(([n,x,h],i)=>[n,x,h,i===5?'标签':h<=t?'可用':'排除']).filter(r=>!hide||r[3]!=='排除'))+answer(`x = (${list(rows.filter(r=>r[2]<=t).map(r=>r[1]))})，y = 132`)
  })
  lab('D02',[['训练末日',70,50,85],['验证首日',71,50,85],['测试首日',86,70,95]],(a,b,c)=>{
    const ids=seq(100,i=>i+1), groups=ids.map(i=>[i<=a,i>=b&&i<b+15,i>=c].map(Number))
    return svg(groups.map((g,i)=>`<rect x="${i*3.8}" y="3" width="3.8" height="27" fill="${sum(g)>1?'#a22':colors[g.indexOf(1)]||'#ddd'}"/>`).join(''),'按天划分，红色表示重叠',380,33)+tab('分组 日期 天数',['训练','验证','测试'].map((n,i)=>[n,['1…'+a,b+'…'+(b+14),c+'…100'][i],sum(groups.map(r=>r[i]))]))+answer('重复日期 '+(list(ids.filter(i=>sum(groups[i-1])>1))||'无')+' · 遗漏日期 '+(list(ids.filter(i=>!sum(groups[i-1])))||'无'))
  })
  lab('D03',[['测试值',7,0,70]],x=>{
    const tr=[1,3,3,5]
    return note('固定填补值 3。第二行故意演示缩放参数泄漏。')+tab('拟合范围 均值 标准差 训练首项z 测试z',[tr,[...tr,x]].map((a,i)=>[i?'全量 ×':'仅训练',avg(a),sd(a),(1-avg(a))/sd(a),(x-avg(a))/sd(a)]))
  })
  lab('D04',[['第 5 项',30,0,300]],n=>{
    const y=[1,2,3,4,n]
    return note(list(y))+tab('预测法 常数 MSE MAE',[avg(y),[...y].sort((a,b)=>a-b)[2]].map((v,i)=>[i?'中位数':'均值',v,avg(y.map(x=>sq(x-v))),avg(y.map(x=>Math.abs(x-v)))]))
  })
  lab('D05',[['第四个标签',5,-3,12,.1]],v=>{
    const x=[0,1,2,3],y=[1,2,2,v], b=(dot(x,y)-6*avg(y))/5, a=avg(y)-1.5*b, r=x.map(i=>y[i]-a-b*i)
    return answer(`ŷ = ${f(a)} + (${f(b)}) x`)+tab('输入 标签 预测 残差',x.map(i=>[i,y[i],a+b*i,r[i]]))+note(`Σr = ${f(sum(r))}　Σxr = ${f(dot(x,r))}`)
  })
  lab('D06',[['自选步长',2.1,0,2.4,.05],['曲线',0,['参数','损失']],['步数',10,2,18]],(t,l,k)=>{
    let rates=[.5,1.5,t],a=rates.map(e=>seq(k+1,j=>4*(1-e)**j))
    return lines(rates.map(x=>'η='+x),l?a.map(y=>y.map(w=>w*w/2)):a)+tab('步长 第一步 末步参数 末步损失',a.map((r,i)=>[rates[i],r[1],r[k],sq(r[k])/2]))
  })
  lab('D07',[['特征倍数',100,1,100],['容差 10 的指数',-3,-6,-1]],(s,t)=>note('初始预测残差 (1,1)，步长为最大曲率倒数，按残差最大绝对值停止。')+
    tab('坐标 条件数 步长 步数 终点误差',[s,1].map((m,i)=>{
      let n=0,z=1;while(z>=10**t){z*=1-1/m**2;n++}
      return [i?'预处理':'原始',m*m,1/m**2,n,z.toPrecision(9)]
    })))
  lab('D08',[['初始权重',0,-3,3,.1],['步长',1,0,4,.1]],(w,t)=>{
    let g=sigmoid(w)-1
    return answer('平均梯度 '+f(g))+tab('阶段 w 负例p 正例p 平均交叉熵',[w,w-t*g].map((x,i)=>[i?'更新后':'初始',x,sigmoid(-x),sigmoid(x),-Math.log(sigmoid(x))]))
  })
  lab('D09',[['判正阈值',.5,0,1,.01],['每次漏报成本',10,1,100]],(t,c)=>{
    let tp=[.9,.8,.7,.55,.3].filter(x=>x>=t).length,fp=seq(95,i=>(i+1)/100).filter(x=>x>=t).length
    return tab('真实 判正 判负',[['正例',`命中 ${tp}`,`漏报 ${5-tp}`],['负例',`误报 ${fp}`,`排除 ${95-fp}`]])+answer(`召回率 ${f(tp/5)} · 精确率 ${f(tp/(tp+fp))} · 总成本 ${(5-tp)*c+fp}`)+note('误报成本每次 1，正负样本的具体分数见例题。')
  })
  lab('D10',[['查询点',.9,-1,1,.01],['噪声标准差',.12,0,.5,.01],seed],(t,s,k)=>{
    const u=stream(k), x=seq(10,i=>2*i/9-1)
    const trials=seq(20,()=>{
      const y=x.map(v=>sq(v)+s*u.z())
      // Lagrange basis polynomial, ten distinct nodes.
      return [avg(y)+t*dot(x,y)/dot(x,x),sum(y.map((v,i)=>x.reduce((p,z,j)=>j===i?p:p*(t-z)/(x[i]-z),v)))]
    })
    return note('真函数 x²，固定 10 个等距节点，只重抽独立高斯噪声。')+tab('阶数 真值 预测均值 偏差 方差',[0,1].map(i=>{
      let a=trials.map(r=>r[i]);return [i?9:1,t*t,avg(a),avg(a)-t*t,variance(a)]
    }))+lines(['一次','九次'],[0,1].map(i=>trials.map(r=>r[i])),'试验序号')
  })
  lab('D11',[['λ',.5,0,1.5,.01]],l=>{
    const d=sq(1+l)-.64
    let a=0,b=0
    // Exact coordinate minimizers for the two unit-norm columns.
    for(let k=0;k<140;k++){a=Math.max(0,1-.8*b-l);b=Math.max(0,.8-.8*a-l)}
    return note('设计矩阵的两列内积为 0.8。岭回归直接求解，Lasso 轮流最小化两个坐标。')+tab('惩罚 w₁ w₂ 二范数 零项',[[1+l-.64,.8*l].map(v=>v/d),[a,b]].map(([p,q],i)=>[i?'Lasso':'岭',p,q,Math.hypot(p,q),+(Math.abs(p)<1e-9)+ +(Math.abs(q)<1e-9)]))
  })
  lab('D12',[seed,['留出集',0,['封存','锁定并评分']]],(s,open)=>{
    const u=stream(s), x=seq(25,i=>(i+1)/25), y=x.map(v=>v*.8+.5*u.z()), candidates=[0,.1,.5,1,4]
    function score(n,l,count=2){
      const a=x.slice(0,n),b=dot(a,y)/(dot(a,a)+l)
      return avg(seq(count,j=>sq(b*x[n+j]-y[n+j])))
    }
    const folds=candidates.map(l=>seq(5,j=>score(10+2*j,l))), m=folds.map(avg), win=candidates[m.indexOf(Math.min(...m))]
    return note('x=日期/25，y=0.8x+噪声。无截距岭回归，每折验证 2 天。')+tab('λ 11–12 13–14 15–16 17–18 19–20 均值',folds.map((a,i)=>[candidates[i],...a,m[i]]))+answer(`验证最优 λ = ${win}。`+(open?`前 20 天重拟合，最后 5 天 MSE = ${f(score(20,win,5))}`:'锁定后查看测试误差。'))
  },(out,ins)=>ins.forEach(t=>t.disabled=+ins[1].value===1))


  function point(x,y,c,r=5){
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${colors[c]}" stroke="white" stroke-width="1.5"/>`
  }
  function drag(out,change){
    const s=out.querySelector('svg')
    s.style.touchAction='none';s.style.cursor='grab'
    function move(e){
      const m=s.parentElement?.querySelector('svg')||out.querySelector('svg')
      if(m?.getScreenCTM())change(new DOMPoint(e.clientX,e.clientY).matrixTransform(m.getScreenCTM().inverse()))
    }
    s.onpointerdown=e=>{
      if(e.button!==0)return
      function end(){window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end)}
      window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);move(e)
    }
  }
  lab('D13',[['样本布局',0,['横轴四点','同心圆']],['最近正例 / 外半径',1,.2,2.9,.1],['核函数',0,['线性','平方半径']]],(circle,z,k)=>{
    const r=circle?1+z:z, mid=(1+r*r)/2
    let plot='<path d="M20 94H360 M190 10V178" stroke="#bad0c7"/>',txt
    if(!circle){
      if(!k){
        const x1=150,x2=190+40*r
        plot+=`<rect x="150" y="48" width="${x2-x1}" height="92" fill="#b8d8cf" opacity=".4"/><path d="M${(x1+x2)/2} 28V160" stroke="#526f68" stroke-width="2"/>`
        txt=`支持向量 −1 和 ${r}，分界 x=${f((r-1)/2)}，带宽 ${f(r+1)}。`
      }else txt='−3 与 3 映到同一特征 9，硬间隔不可行。'
      plot+=[-3,-1,r,3].map((v,i)=>point(190+40*v,94,+(i>=2),[1,2].includes(i)?8:5)+`<text x="${190+40*v}" y="122" text-anchor="middle">${f(v)}</text>`).join('')
    }else{
      if(k)plot+=`<circle cx="190" cy="94" r="${21*Math.sqrt(mid)}" stroke="#526f68" stroke-dasharray="4 3" fill="none"/>`
      plot+=[1,r].map((v,j)=>seq(12,i=>point(190+21*v*Math.cos(i*Math.PI/6),94+21*v*Math.sin(i*Math.PI/6),j,4)).join('')).join('')
      txt=k?`两圈半径 1 和 ${f(r)}，原空间分界半径 ${f(Math.sqrt(mid))}。`:'内外圈凸包相交，线性硬间隔不可行。'
    }
    return note('绿为负，橙为正。拖动横轴上的正例或调整滑块，外圆半径为 1 加滑块值。')+svg(plot,'训练点与硬间隔分界',380,188)+answer(txt)
  },(out,ins,run)=>drag(out,p=>{ins[1].value=+ins[0].value?Math.hypot(p.x-190,p.y-94)/21-1:(p.x-190)/40;run()}))

  lab('D14',[['切分阈值',2.5,1.5,5.5],['树数',25,1,61,2],seed],(t,n,s)=>{
    const y=[0,0,1,0,1,1],a=y.slice(0,Math.floor(t)),b=y.slice(a.length),g=r=>r.length?2*avg(r)*(1-avg(r)):0
    const rows=y.map((v,i)=>[i+1,[2,4,1,3,6,5][i],v]), boot=r=>r.map(()=>r[Math.floor(u()*r.length)])
    // Depth-one CART. Bootstrap both outer training sets and inner tree samples.
    const u=stream(s)
    function tree(r,fields){
      let best=Infinity,p=avg(r.map(a=>a[2]))
      for(const j of fields)for(let c=1.5;c<6;c++){
        const left=r.filter(v=>v[j]<c).map(v=>v[2]),right=r.filter(v=>v[j]>=c).map(v=>v[2])
        if(!left.length||!right.length)continue
        let loss=left.length*g(left)+right.length*g(right)
        if(loss<best){best=loss;p=avg([3,2][j]<c?left:right)}
      }
      return p
    }
    const outer=seq(40,()=>boot(rows))
    const samples=outer.map(r=>[tree(r,[0,1]),avg(seq(n,()=>tree(boot(r),[+(u()>.5)])))])
    return tab('根 左侧 右侧 增益',[[g(y),g(a),g(b),g(y)-(a.length*g(a)+b.length*g(b))/6]])+note('原始标签按第一个特征排序。另加特征 (2,4,1,3,6,5)，重抽训练集 40 次，观察 (3,2) 处正类概率。森林用单层树、每树重采样并随机选一列。')+tab('模型 均值 标准差',[0,1].map(j=>{let r=samples.map(a=>a[j]);return [j?'森林':'单树',avg(r),sd(r)]}))
  })
  lab('D15',[['第三轴幅度',1,.1,4,.1]],z=>{
    const axis=[3,2,z], order=[0,1,2].sort((a,b)=>axis[b]-axis[a])
    const points=seq(6,i=>order.slice(0,2).map(j=>Math.floor(i/2)===j?axis[j]*(i%2?1:-1):0))
    const dist=(x,y)=>sq(x[0]-y[0])+sq(x[1]-y[1])
    const rows=[[0,1],[2,3],[0,2]].map(([a,b])=>{
      let centers=[points[a],points[b]],loss=[],labels
      const assign=()=>points.map(p=>+(dist(p,centers[1])<dist(p,centers[0])))
      for(let i=0;i<6;i++){
        labels=assign()
        loss.push(sum(points.map((p,j)=>dist(p,centers[labels[j]]))))
        centers=centers.map((c,k)=>{let cl=points.filter((p,j)=>labels[j]===k);return cl.length?c.map((_,i)=>avg(cl.map(p=>p[i]))):c})
      }
      return [a+1+' 与 '+(b+1),loss[0],loss[1],loss[5],labels.join('')]
    })
    return answer(`保留轴 ${order[0]+1}、${order[1]+1}，解释方差 ${f(100*(1-sq(axis[order[2]])/sum(axis.map(sq))))}%`)+note('点编号按轴排列，每轴先负后正。投影坐标 '+points.map(p=>'('+list(p)+')').join(' '))+
      tab('初始点 初始损失 第1轮 第5轮 分簇',rows)+note('平局归第一个中心，空簇保留上轮中心。')
  })
  lab('D16',[['异常增量',5,0,10,.5],['查看误差',2,['常数','直线','二次']],seed],(a,k,s)=>{
    const u=stream(s)
    // Orthogonal features on the symmetric training grid.
    const x=seq(21,i=>(i-10)/10),signal=t=>2+t+t*t+.2*u.z(), y=x.map(signal), m=avg(x.map(sq)), x2=x.map(t=>t*t-m)
    const b=dot(x,y)/dot(x,x), c=dot(x2,y)/dot(x2,x2)
    let test=seq(12,i=>{
      let v=(i-5)/4,h=avg(y),yd=signal(v)+(i===3?a:0)
      return {day:i+22,v,yd,errors:[h,h+b*v,h+b*v+c*(v*v-m)].map(p=>p-yd),tag:i===3&&a?'异常注入':Math.abs(v)>1?'外推':'区间内'}
    })
    return note('前 21 日训练，输入在 [−1,1] 等距分布，标签为 2+x+x² 加高斯噪声。后 12 日测试，第 25 日可注入异常。残差按预测减标签计算。')+tab('方法 测试MAE',['常数','直线','二次'].map((v,j)=>[v,avg(test.map(r=>Math.abs(r.errors[j])))]))+
      tab('日期 输入 标签 残差 条件',test.sort((x,y)=>Math.abs(y.errors[k])-Math.abs(x.errors[k])).slice(0,5).map(r=>[r.day,r.v,r.yd,r.errors[k],r.tag]))
  })

  lab('E01',[['斜率',-1,-3,3,.1],['截距',.5,-2,3,.05]],(k,b)=>{
    const rows=[[0,0],[0,1],[1,0],[1,1]].map(([x,y])=>[x,y,x^y,+(y>k*x+b),Math.max(x-y,0)+Math.max(y-x,0)])
    const plot=`<path d="M30 ${120-82*(b-k*.5)} L194 ${120-82*(b+k*1.5)}" stroke="#44627b" stroke-width="2"/>`+rows.map(([x,y,l,p])=>point(71+82*x,120-82*y,l,7)+`<text x="${83+82*x}" y="${125-82*y}">${p===l?'✓':'×'}</text>`).join('')
    return note('拖动图中的线。线上方判为 1，橙色目标为 1，绿色目标为 0。')+svg(plot,'异或输入与分界线',220,155)+answer(`直线正确 ${rows.filter(r=>r[2]===r[3]).length}/4 · 双单元正确 4/4`)+tab('x₁ x₂ 标签 直线 双单元',rows)
  },(out,ins,run)=>drag(out,p=>{ins[1].value=(120-p.y-ins[0].value*(p.x-71))/82;run()}))
  lab('E02',[['批量',4,1,32],['隐藏宽度',5,1,24]],(n,h)=>tab('层 输入 权重 偏置 输出 参数',[['隐藏',`${n}×3`,`3×${h}`,h,`${n}×${h}`,4*h],['输出',`${n}×${h}`,`${h}×2`,2,`${n}×2`,2*h+2]])+answer(`参数 ${6*h+2} · 隐藏激活 ${n*h}`))
  lab('E03',[['共享权重',2,-4,4,.1]],w=>{
    const tape=[]
    function variable(v,parents=[]){const x={v,parents,g:0};tape.push(x);return x}
    const add=(x,y)=>variable(x.v+y.v,[[x,1],[y,1]])
    const mul=(x,y)=>variable(x.v*y.v,[[x,y.v],[y,x.v]])
    const x=variable(w),a=mul(x,x),b=mul(variable(3),x),r=add(add(a,b),variable(-4)),loss=mul(mul(r,r),variable(.5))
    loss.g=1
    for(const child of tape.reverse())for(const [p,weight] of child.parents)p.g+=weight*child.g
    return tab('路径 前向 对w的贡献',[['w²',a.v,2*w*r.v],['3w',b.v,3*r.v]])+answer(`损失 ${f(loss.v)} · 手算 ${f((2*w+3)*r.v)} · 反向自动微分 ${f(x.g)}`)+note('记录加法和乘法两端的局部导数，设损失自身梯度为 1，再倒序向所有父节点累加。')
  })
  lab('E04',[['权重',.5,-3,3,.1]],w=>{
    const g=1-sq(Math.tanh(w))
    const rows=seq(16,i=>{
      let h=10**(-1-i),a=(Math.tanh(w+h)-Math.tanh(w-h))/(2*h)
      return ['10^−'+(i+1),a.toPrecision(9),Math.abs(a-g)/Math.max(1e-12,Math.abs(g))]
    })
    return answer(`解析梯度 ${g.toPrecision(9)} · 最低误差步长 ${[...rows].sort((a,b)=>a[2]-b[2])[0][0]}`)+tab('步长 中心差分 相对误差',rows)
  })
  lab('E05',[['权重方差',0,['1/n','2/n（He）']],seed],(k,s)=>{
    const u=stream(s),n=32,matrix=(h=1)=>seq(n,()=>seq(n,()=>u.z()*h))
    let x=matrix()
    const rows=seq(10,j=>{
      const W=matrix(Math.sqrt((1+k)/n))
      x=x.map(a=>W.map(w=>Math.max(0,dot(w,a))))
      const v=x.flat()
      return [j+1,variance(v),dot(v,v)/v.length,v.filter(x=>x===0).length/v.length]
    })
    return note('32 个标准正态输入向量，每层 32 个单元，独立高斯初始化，零偏置。')+tab('层 方差 二阶矩 零比例',rows)
  })
  lab('E06',[['初值',4,0,10,.1],['逐组更新',0,yes],['每组步长',.1,0,1,.05]],(w,on,t)=>{
    let p=w
    const rows=seq(4,i=>{let g=p-(2*i+1.5),row=[`${2*i+1}、${2*i+2}`,p,g];if(on)p-=t*g;return row})
    return tab('标签组 当前参数 梯度',rows)+answer(`四组平均 ${f(avg(rows.map(r=>r[2])))} · 初始整批梯度 ${f(w-4.5)} · 末参数 ${f(p)}`)+note('关闭逐组更新时，全程仅计算梯度。')
  })
  lab('E07',[['动量法步长',.01,.001,.035,.001],['Adam 步长',.01,.001,.2,.001]],(a,b)=>{
    const rows=[a,b].map((lr,i)=>{
      let x=[1,1],m=zero(2),v=zero(2),first='未达标',start,l
      for(let t=1;t<=500;t++){
        x=x.map((z,j)=>{
          let g=z*(j?100:1)
          m[j]=.9*m[j]+(i?.1:1)*g
          v[j]=.999*v[j]+.001*g*g
          return z-lr*(i?(m[j]/(1-.9**t))/(Math.sqrt(v[j]/(1-.999**t))+1e-8):m[j])
        })
        if(t===1)start=list(x)
        l=(sq(x[0])+100*sq(x[1]))/2
        if(l<.001&&first==='未达标')first=t
      }
      return [i?'Adam':'动量法',start,first,l]
    })
    return note('L=(x²+100y²)/2，初值 (1,1)，一阶系数 0.9，Adam 二阶系数 0.999。目标损失低于 0.001。')+tab('方法 第一步 首次达标 第500步损失',rows)
  })
  lab('E08',[['初始步长',.6,.1,.9,.05],['衰减因子',.25,.1,1,.05]],(t,factor)=>{
    const runs=[1,factor].map(m=>{
      let w=1
      return [.5,...seq(12,i=>{w*=1-t*(i<4?1:4*m);return w*w/2})]
    })
    return note('第五步起曲率升到 4。曲线取探针损失的 log₁₀，低于 10⁻²⁰ 时画在 −20 处。')+
      lines(['恒定','衰减'],runs.map(a=>a.map(v=>Math.log10(Math.max(1e-20,v)))))+
      tab('方案 首次连涨三步的起始步 末损失',runs.map((a,j)=>{
        const start=a.findIndex((v,i)=>i>0&&a[i-1]<v&&v<a[i+1]&&a[i+1]<a[i+2])
        return [j?'衰减':'恒定',start===-1?'未出现':start,a.at(-1)]
      }))
  })


  lab('E09',[['深度',10,1,30],['归一化',1,yes],['残差',1,yes],['分支权重',-.2,-1,1,.1]],(n,norm,skip,w)=>{
    const gain=(a,b)=>b+w/(a?2:1),ratio=(a,b)=>Math.abs(gain(a,b))**n
    return note('统计量冻结，均值 0，标准差 2。输入梯度范数除以输出梯度范数。')+answer(`每层导数 ${f(gain(norm,skip))} · 首尾比 ${f(ratio(norm,skip))}`)+tab('归一化 残差 首尾比',seq(4,i=>[yes[i%2],yes[i>>1],ratio(i%2,i>>1)]))
  })
  lab('E10',[['模式',0,['推理','训练']],['保留率',.8,.4,1,.1],seed],(mode,p,s)=>{
    // Frozen scalar feature and noisy train target; validation checks its clean version.
    const u=stream(s),targets=[1,1.2,.8,1.4],val=[.65,.75,.7]
    let w=0, best=Infinity,epoch,weight
    let rows=seq(15,i=>{
      const xs=targets.map(()=>u()<p?1/p:0)
      w-=.3*avg(xs.map((x,j)=>x*(w*x-targets[j])))
      const loss=avg(val.map(y=>sq(w-y)))
      if(loss<best){best=loss;epoch=i+1;weight=w}
      return [i+1,w,avg(targets.map(y=>sq(w-y))),loss]
    })
    let pred=seq(8,()=>mode?u()<p?weight/p:0:weight)
    return note('单一常数特征随机失活，训练目标 (1,1.2,0.8,1.4)，验证目标 (0.65,0.75,0.7)。每轮结束关闭失活评估两组 MSE。')+answer(`最佳轮 ${epoch} · 恢复该轮后 8 次预测 ${list(pred)}`)+
      tab('轮次 参数 训练 验证',rows)
  })
  const pixel=(v,hi)=>`<span style="display:inline-block;background:${hi?'#e7ad65':v?'#286b62':'#ddece6'};color:${hi||!v?'#162e28':'white'};width:31px;line-height:30px;text-align:center;margin:1px">${v}</span>`
  lab('E11',[['左侧列数',2,0,5],['左右反转',0,yes]],(n,swap)=>{
    let x=seq(5,j=>+(j>=n)^swap),out=seq(3,j=>3*(x[j+2]-x[j]))
    return note('橙色区域为中心输出的感受野，每一行模板为 −1、0、1。')+`<div class="cols"><div>${seq(5,i=>x.map((v,j)=>pixel(v,i>0&&i<4&&j>0&&j<4)).join('')).join('<br>')}</div><div>${seq(3,i=>out.map((v,j)=>pixel(v,i===1&&j===1)).join('')).join('<br>')}</div></div>`+answer(`中心值 3 × (${x[3]}−${x[1]}) = ${out[1]}`)
  })
  lab('E12',[['右移格数',0,0,5],['滤波',0,['单位核','平滑 (¼,½,¼)']]],(shift,k)=>{
    const x=seq(8,i=>+(i===2+shift)),y=x.map((v,i)=>k?.25*x[(i+7)%8]+.5*v+.25*x[(i+1)%8]:v)
    return note('按周期边界计算，从下标 0 开始采样。')+tab('阶段 序列 峰值 总量',[x,y,y.filter((_,i)=>!(i%2))].map((a,i)=>[['输入','步长 1','步长 2'][i],list(a),Math.max(...a),sum(a)]))
  })
  lab('E13',[['间隔',32,1,48],['遗忘门',.98,0,1,.01]],(n,g)=>{
    let paths=[.8,g].map(m=>seq(n+1,i=>m**i))
    return note('输入 1，写入后只保留固定衰减或固定门，不训练网络。')+lines(['线性循环','门控记忆'],paths)+tab('模型 读数 平方误差',paths.map((a,i)=>[i?'门控':'普通',a[n],sq(1-a[n])]))
  })
  lab('E14',[['编号',1,['原序','同步重排','只动特征']],['自环',0,yes]],(m,self)=>{
    const order=[0,1,2,3],p=m?[2,0,3,1]:order, v=[1,2,4,8]
    function pass(o,b){return o.map((i,k)=>avg(o.filter((_,j)=>Math.abs(b[j]-b[k])===1||self&&j===k).map(j=>v[j])))}
    let base=pass(order,order),a=pass(p,m===1?p:order)
    return note('原图 A—B—C—D。比较当前结果和按实体身份重排的原结果。')+tab('节点 输入 聚合 参照',p.map((i,j)=>['ABCD'[i],v[i],a[j],base[i]]))+answer('最大绝对差 '+f(Math.max(...p.map((i,j)=>Math.abs(a[j]-base[i])))))
  })
  lab('E15',[['训练步数',40,0,100],['学习率',.2,.01,.5,.01]],(n,t)=>{
    let data=a=>a.flatMap(x=>[-1,1].map(y=>[x,y,+ (y>0)]))
    const train=data([-1,1]),test=data([-1.5,-.5,.5,1.5])
    return note('W 初始化为 diag(1,0)，头权重 (1,1)，偏置 0。标签取决于第二维。两组共用四个训练点，在八个新点上评分。')+tab('方案 参数数 W第二列 验证准确率 交叉熵',[0,1].map(on=>{
      let w=[1,0,0,0,1,1,0]
      function model([x,y,z]){
        let a=w[0]*x+w[1]*y,b=w[2]*x+w[3]*y,p=sigmoid(w[4]*a+w[5]*b+w[6])
        return {grad:[w[4]*x,w[4]*y,w[5]*x,w[5]*y,a,b,1].map(v=>v*(p-z)),loss:-Math.log(z?p:1-p),ok:+(+(p>=.5)===z)}
      }
      for(let i=0;i<n;i++){
        let values=train.map(model)
        w=w.map((v,j)=>j<4&&!on?v:v-t*avg(values.map(r=>r.grad[j])))
      }
      let rows=test.map(model)
      return [on?'解冻':'冻结',on?7:3,list([w[1],w[3]]),avg(rows.map(r=>r.ok)),avg(rows.map(r=>r.loss))]
    }))
  })
  lab('E16',[['故障',0,['正常','断梯度','未执行更新','标签全部翻转']],['步数',6,1,12]],(m,n)=>{
    const truth=seq(16,i=>i%2?1:-1), labels=truth.map(y=>m===3?-y:y)
    let w=zero(16)
    const loss=ys=>sum(w.map((v,i)=>sq(v-ys[i])))/2
    return note('16 个独立得分，每步η=0.5，表内损失为完成该步后的值。')+tab('步 梯度范数 更新范数 训练损失 原标签损失',seq(n,k=>{
      let g=w.map((v,i)=>m===1?0:v-labels[i]), delta=g.map(v=>m===2?0:-.5*v)
      w=w.map((v,i)=>v+delta[i])
      return [k+1,Math.hypot(...g),Math.hypot(...delta),loss(labels),loss(truth)]
    }))
  })

  lab('H01',[['箱宽',0,['0.25','0.5','1']],seed],(k,s)=>{
    const u=stream(s),samples=seq(1000,()=> (u()<.5?-2:2)+.4*u.z()),w=[.25,.5,1][k]
    const bins=[100,1000].map(n=>{
      let counts=zero(8/w)
      for(const x of samples.slice(0,n)){const i=Math.floor((x+4)/w);if(i>=0&&i<counts.length)counts[i]++}
      return counts.map(x=>x/n/w)
    })
    const h=Math.max(...bins.flat()), q=4/w
    return note('共同横轴 [−4,4]，纵轴为频率密度。虚线标出两个成分的均值。')+bins.map((b,j)=>{
      const peak=a=>a.indexOf(Math.max(...a))
      return svg(b.map((v,i)=>`<rect x="${10+i*45*w}" y="${100-v/h*94}" width="${45*w-1}" height="${94*v/h}" fill="${colors[j]}"/>`).join('')+'<path d="M100 3V100M280 3V100" stroke="#425e76" stroke-dasharray="4 3"/><text x="90" y="115">−2</text><text x="275" y="115">2</text>','双峰样本直方图',380,120)+answer(`${j?1000:100} 个点 · 左右峰箱中心 ${f((peak(b.slice(0,q))+.5)*w-4)} 和 ${f((peak(b.slice(q))+.5)*w)}`)
    }).join('')
  })
  const tile=(a,n=2)=>`<div data-pixels="${a.join(',')}" style="display:grid;grid-template-columns:repeat(${n},1fr);width:${n===2?62:82}px;gap:1px;margin:.35em 0" role="img" aria-label="灰度矩阵">${a.map(v=>`<span style="aspect-ratio:1;background:rgb(20 102 94 / ${Math.min(1,Math.max(0,v))})"></span>`).join('')}</div>`
  lab('H02',[['图 B 比重',.5,0,1,.05]],t=>{
    let x=[1,1-t,t,0],z=[avg(x.slice(0,2)),avg(x.slice(2))],y=z.flatMap(v=>[v,v])
    return tab('图像 像素值 示意',[['混合原图',list(x),tile(x)],['重建',list(y),tile(y)]])+answer(`潜坐标 (${list(z)}) · MSE ${f(avg(y.map((v,i)=>sq(v-x[i]))))}`)
  })
  lab('H03',[['KL 权重 β',.5,0,10,.1],seed],(beta,s)=>{
    let record=Infinity,opt
    for(let i=0;i<=300;i++){
      let a=i/100,b=a/(a*a+.25),mse=sq(1-a*b)+.25*b*b,kl=(a*a-.75-Math.log(.25))/2,loss=mse+beta*kl
      if(loss<record){record=loss;opt=[a,b,mse,kl,loss]}
    }
    const u=stream(s),samples=seq(1000,()=>opt[1]*u.z()),neg=samples.filter(v=>v<-.5).length,pos=samples.filter(v=>v>.5).length
    return note('一维线性 VAE，σ=0.5，a 从 0 到 3 每次增加 0.01，b 取解析最优值。两类图形用标量 ±1 表示。')+tab('a b 重建误差 KL 总损失',[opt])+tab('解码条件 形状 先验采样数',[['小于 −0.5',tile([1,1,0,0]),neg],['中间区域',tile([.5,.5,.5,.5]),1000-neg-pos],['大于 0.5',tile([1,0,1,0]),pos]])
  })
  lab('H04',[['交替更新轮数',0,0,150],['样本量',48,8,160],seed],(n,N,s)=>{
    const u=stream(s), logits=[Math.log(13),...zero(7)],disc=zero(8)
    function probs(){const a=logits.map(Math.exp);return a.map(v=>v/sum(a))}
    for(let j=0;j<n;j++){
      const q=probs()
      disc.forEach((v,i)=>disc[i]+=((1-sigmoid(v))/8-q[i]*sigmoid(v)))
      const cost=disc.map(v=>-Math.log(sigmoid(v))),loss=dot(q,cost)
      logits.forEach((v,i)=>logits[i]-=q[i]*(cost[i]-loss))
    }
    const q=probs(),counts=zero(8)
    const points=seq(N,()=>{
      let t=u(),i=0
      while(i<7&&t>q[i]){t-=q[i];i++}
      counts[i]++
      return point(190+106*Math.cos(i*Math.PI/4)+u.z()*5,75+58*Math.sin(i*Math.PI/4)+u.z()*4,1,3)
    })
    return note('离散 GAN，每轮对判别 logits、生成 logits 各做一次精确期望梯度下降，步长 1。圆点为按当前分布抽取的样本。')+svg(points.join(''),'生成点簇')+answer(`命中 ${counts.filter(Boolean).length}/8 个簇`)+tab('簇 真实概率 生成概率 判别值 抽到次数',q.map((v,i)=>[i+1,.125,v,sigmoid(disc[i]),counts[i]]))
  })
  lab('H05',[['估计器',0,['每行均值','每列均值']],seed],(k,s)=>{
    const u=stream(s),clean=seq(64,i=>+(i>=16&&i<48)),noise=clean.map(()=>u.z())
    return note('原图为中间四行取 1 的 8×8 图。按已知结构投影，取同行或同列均值再除以 √a。各图仅显示时截到 [0,1]。')+
      tab('a 加噪图 投影重建 加噪MSE 重建MSE',[.95,.75,.5,.2].map(a=>{
        const x=clean.map((v,i)=>Math.sqrt(a)*v+Math.sqrt(1-a)*noise[i]),y=x.map((v,i)=>avg(seq(8,j=>x[k?8*j+i%8:8*Math.floor(i/8)+j]))/Math.sqrt(a))
        const mse=r=>avg(r.map((v,i)=>sq(v-clean[i])))
        return [a,tile(x,8),tile(y,8),mse(x),mse(y)]
      }))
  })
  lab('H06',[['条件',1,['负类','正类']],['类内尺度',.6,0,2,.1],seed],(j,a,s)=>{
    const c=j?1:-1,u=stream(s),v=seq(100,()=>c+a*u.z())
    return note('一维条件高斯采样，竖线是正负分界。绿点匹配目标，橙点不匹配。')+svg('<path d="M190 5V80" stroke="#627878"/>'+v.map((x,i)=>point(190+18*x,8+i%10*7,x*c>0?0:1,3)).join(''),'条件样本点',380,86)+tab('样本均值 标准差 匹配率',[[avg(v),sd(v),v.filter(x=>c*x>0).length+'%']])
  })


  lab('H07',[['折扣',.9,0,1,.01],['第二步奖励',0,-4,4,.5],['终点奖励',5,0,10]],(g,r,b)=>{
    const v=g*r+b*g*g
    return note('起点 → 甲 → 乙 → 终点。表中为已折扣的奖励贡献。')+tab('方案 第一步 第二步 第三步 总回报',[['立即退出',2,0,0,2],['走到底',0,g*r,g*g*b,v]])+answer(Math.abs(v-2)<1e-9?'两路等价':v>2?'走到底回报更高':'立即退出回报更高')
  })
  lab('H08',[['迭代轮数',2,0,5],['折扣',.9,0,1,.05]],(n,g)=>{
    const neighbors=[[1,3],[2,4],[5],[4],[5],[]]
    let values=zero(6),rows=[[0,...values]]
    for(let k=0;k<n;k++){
      values=neighbors.map(ns=>ns.length?Math.max(...ns.map(j=>j===5?1:g*values[j])):0)
      rows.push([k+1,...values])
    }
    return note('上排 A、B、C，下排 D、E、终点。只能向右或向下。')+
      `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px">${values.map((v,i)=>`<div style="padding:15px 2px;text-align:center;background:rgba(29,127,110,${v*.45+.05})">${'ABCDE'[i]||'终点'}<br><b>${f(v)}</b></div>`).join('')}</div>`+
      tab('轮 A B C D E 终点',rows)
  })
  lab('H09',[['探索率 ε',.2,0,1,.05],['预算',150,10,400,10],seed],(e,n,s)=>{
    const u=stream(s),arms=[.4,.7].map(m=>seq(n,()=>+(u()<m)))
    function policy(rate){
      const rnd=stream(s+738),counts=[0,0],total=[0,0],path=[0]
      for(let i=0;i<n;i++){
        const arm=i<2?i:rnd()<rate?+(rnd()<.5):+(total[1]/counts[1]>total[0]/counts[0])
        total[arm]+=arms[arm][counts[arm]++]
        path.push(.3*counts[0])
      }
      return {path,counts,total:sum(total)}
    }
    const r=[0,e].map(policy),names=['纯贪心','ε 贪心']
    return note('两臂均值 0.4、0.7，先各试一次，平分时选第一臂。曲线为累计伪遗憾。')+lines(names,r.map(a=>a.path))+tab('策略 选臂1 选臂2 奖励 遗憾',r.map((a,i)=>[names[i],...a.counts,a.total,a.path[n]]))
  })
  lab('H10',[['终止',0,yes],['折扣',.8,0,1,.05],['学习率',.25,0,1,.05],['即时奖励',1,-5,5]],(d,g,a,r)=>{
    let y=r+g*(1-d)*5
    return note('旧值为 2，后继动作值为 3 与 5。只更新当前状态的第一个动作。')+answer(`目标 ${r} + ${g} × ${1-d} × 5 = ${f(y)}，TD 误差 ${f(y-2)}`)+tab('状态 动作1 动作2',[['当前 · 更新前',2,0],['当前 · 更新后',2+a*(y-2),0],['后继 · 参考表',3,5]])
  })
  lab('H11',[['基线',2,-2,6,.1],['样本数',100,10,1000,10],seed],(b,n,s)=>{
    const u=stream(s),actions=seq(n,()=>+(u()>.5))
    return note('初始两动作等概率，回报分别为 3 和 1。按经验均值做一次梯度上升，步长 0.2。')+
      tab('基线 两个梯度 经验均值 经验方差 精确方差 更新后π₁',[0,b].map(v=>{
        const gs=[(3-v)/2,(v-1)/2],draw=actions.map(i=>gs[i])
        return [v,list(gs),avg(draw),variance(draw),variance(gs),sigmoid(.2*avg(draw))]
      }))
  })
  lab('H12',[['训练奖励',0,['往返刷分','步长惩罚']],['单局步数',10,3,15],['终点奖励',5,0,10]],(fix,n,r)=>{
    function simulate(goal,loop){
      const path=[0]
      let score=0
      for(let k=0;k<n&&path[k]!==goal;k++){
        const x=path[k],y=loop?1-x:x+1
        score+=(fix?-.1:+(x+y===1))+(y===goal?r:0)
        path.push(y)
      }
      return {path,score,ok:path.at(-1)===goal}
    }
    const train=[simulate(3,false),simulate(3,true)], loop=train[1].score>train[0].score
    const tests=seq(10,i=>simulate(i+4,loop))
    return note('训练图终点距起点 3 步。只在直走与往返中比较，平分取直走。新图距离 4 至 13 步，各测试一次。')+tab('策略 训练回报 抵达',train.map((v,i)=>[i?'往返':'直走',v.score,v.ok?'是':'否']))+
      answer(`锁定${loop?'往返':'直走'}策略 · 新图成功率 ${tests.filter(a=>a.ok).length*10}% · 预算内可达 ${tests.filter((_,i)=>i+4<=n).length}/10`)+
      tab('终点 步数 回报 抵达',tests.map((v,i)=>[i+4,v.path.length-1,v.score,v.ok?'是':'否']))+note('首条失败轨迹　'+(tests.find(v=>!v.ok)?.path.join(' → ')||'无失败'))
  })
})()


;
/* G 模块离线教学工具。只读课程清单，写入动作用临时对象模拟。 */
;(() => {
  const {lab,esc,table,txt,pick,num,slider,toggle,report,list,sum,range,check}=window.ZhilinLab
  const catalog=window.ZL.courses
  const pct=(n,d)=>d?`${n}/${d}（${Number((100*n/d).toFixed(1))}%）`:'无数据'
  function validate(params){
    if(!params||typeof params!=='object'||Array.isArray(params))return '参数须为对象'
    if(!Object.hasOwn(params,'id'))return '缺少必填字段 id'
    if(Object.keys(params).length!==1)return '只接受 id 字段'
    if(typeof params.id!=='string')return 'id 必须是字符串'
    if(!/^[A-J]\d{2}$/.test(params.id))return 'id 应为 A 至 J 加两位数字'
    return ''
  }
  function getLesson(id){
    return Object.hasOwn(catalog,id)?{id,title:catalog[id].title}:null
  }

  lab('G01',[pick('查找“因果遮罩”','索引有结果','索引为空','连续超时','别名指向同一课'),num('调用预算',3,1,6)],(kind,budget)=>{
    const rows=[],queue=[],seen=new Set()
    let end='预算耗尽，正文尚未查证',quote=''
    for(let call=1;call<=budget;call++){
      if(kind===2){
        rows.push([call,'查询标题','超时',budget-call])
        end='超时，未能验证资料是否存在'
        continue
      }
      if(call===1){
        const ids=kind===1?[]:kind===3?['F05','F05']:['F05']
        for(const id of ids)if(!seen.has(id)){seen.add(id);queue.push(id)}
        rows.push([call,'查询标题',ids.length?list(ids)+' → 去重后 '+list(queue):'空集',budget-call])
        if(!queue.length){end='当前索引无结果，已无新线索';break}
      }else{
        const id=queue.shift(),s=catalog[id].concept
        const ok=['未来键','负无穷'].every(x=>s.includes(x))
        rows.push([call,'读取 '+id+' 定义',ok?'两项均命中':'缺少关键条件',budget-call])
        if(ok){quote=s.split('。')[0]+'。';end='已定位 '+id+' 的定义';break}
        if(!queue.length){end='未找到完整定义';break}
      }
    }
    return report(end+' · '+rows.length+' 次调用','轮次 工具 观察 余量',rows,
      quote?'F05 原文 · '+quote:'停止前只报告观察到的状态。',quote?'<a href="../index.html#F05">打开 F05 定义</a>':'')
  })
  lab('G02',[pick('只读工具 · 试用请求','使用下方 JSON','缺少字段','类型错误','格式正确但不存在','额外字段','未经授权的写入'),
    txt('getLesson 参数','{"id":"F04"}')],(i,s)=>{
    const raw=[s,'{}','{"id":4}','{"id":"F99"}','{"id":"F04","debug":true}','{"id":"F04"}'][i]
    const rows=[['请求',(i===5?'setLesson':'getLesson')+'('+raw+')']]
    let params,err='',count=0
    if(i===5)err='工具不在只读允许清单内'
    else{
      try{params=JSON.parse(raw);err=validate(params)}catch{err='JSON 语法错误'}
    }
    rows.push(['调用前校验',err||'合法'])
    if(!err){
      const result=getLesson(params.id)
      count++
      if(!result)err='未找到该课程'
      else if(result.id!==params.id||typeof result.title!=='string')err='响应校验失败'
      rows.push(['查表',err||JSON.stringify(result)])
    }
    return report(`${err||'成功'} · 查表 ${count} 次`,'步骤 结果',rows,
      '模拟工具只读本地课程清单。自定义参数请选“使用下方 JSON”。')
  })
  lab('G03',[pick('来源小节','教学短文 v1 · §1','F05 v1 · 因果遮罩'),num('短块长度',4,2,32),num('长块长度',8,2,48),num('重叠长度',0,0,31)],(doc,a,b,k)=>{
    check(k<a&&k<b,'重叠长度必须小于两个块长，否则无法向前切分。')
    const text=doc?catalog.F05.concept.split('。')[0]+'。':'甲乙丙丁戊己庚辛'
    const target=doc?'未来键的分数设为负无穷':'丁戊'
    const rows=[],key=doc?'F05 §定义':'教学 §1'
    const summaries=[a,b].map(len=>{
      let n=0,hits=0
      for(let s=0;s<text.length;s+=len-k){
        const end=Math.min(s+len,text.length),chunk=text.slice(s,end),ok=chunk.includes(target)
        n++;hits+=Number(ok)
        rows.push([len,`${key} v1 [${s},${end})`,chunk,ok?'完整':'—'])
        if(end===text.length)break
      }
      return `块长 ${len} · ${n} 块中 ${hits} 块完整`
    })
    const begin=text.indexOf(target)
    return report(summaries.join(' ｜ '),'块长 来源区间 文本 定义',rows,
      `在原文“${text}”中核对“${target}”的区间 [${begin},${begin+target.length})。`,
      doc?'<a href="../index.html#F05">查看原文所在小节</a>':'')
  })

  // 每一行包含编号、索引标题、精确词、同义词与一个主题。向量按概念维度和主题维度编码。
  const docs=[
    ['F12','键值缓存','键值缓存','KV','系统'],
    ['F05','因果遮罩','遮罩','掩码','模型'],
    ['B10','堆与前 k 项','堆','Top-K','算法'],
    ['C05','域名解析','域名','DNS','系统'],
    ['G06','检索增强生成','检索','RAG','检索'],
    ['D11','岭回归与正则','正则','惩罚项','模型'],
    ['E03','反向传播','反向传播','Backprop','模型'],
    ['B08','二分查找','二分','折半','算法'],
    ['I04','物理信息神经网络','物理信息','PINN','模型'],
    ['H10','时序差分与更新','时序差分','TD','算法']
  ]
  const questions=[
    'KV 能减少哪些重复运算？','掩码如何隔离未来词？','堆怎么维护 Top-K？','DNS 负责什么？',
    'RAG 中检索发生在何时？','惩罚项怎样限制系数？','Backprop 是什么？','折半与二分有什么前提？',
    'PINN 如何加边界条件？','TD 怎样做时序差分？'
  ]
  const topics=[...new Set(docs.map(d=>d[4]))]
  const docVec=docs.map((d,i)=>[...range(docs.length).map(j=>i===j?2:0),...topics.map(t=>Number(t===d[4]))])
  const dot=(a,b)=>sum(a.map((x,i)=>x*b[i]))
  const cosine=(a,b)=>dot(a,a)&&dot(b,b)?dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b)):0
  lab('G04',[num('候选 k',3,1,5),toggle('启用别名词典'),pick('查看得分',...docs.map((d,i)=>'第 '+(i+1)+' 问 · '+d[0]))],(k,alias,focus)=>{
    let lexical=0,dense=0,detail=[]
    const rows=questions.map((question,i)=>{
      const contains=w=>question.toLowerCase().includes(w.toLowerCase())
      const query=docs.map(d=>Number(contains(d[2])||alias&&contains(d[3]))).concat(topics.map(t=>Number(contains(t))))
      const scores=docs.map(([id,title,key,abbr],j)=>({id,title,key,abbr,lex:Number(contains(key)),vec:cosine(query,docVec[j])}))
      if(i===focus)detail=scores.map(d=>[d.id+' '+d.title,d.key+' / '+d.abbr,d.lex,d.vec.toFixed(3)])
      const rank=field=>scores.filter(d=>d[field]>0).sort((a,b)=>b[field]-a[field]||a.id.localeCompare(b.id)).slice(0,k).map(d=>d.id)
      const l=rank('lex'),v=rank('vec'),goal=docs[i][0]
      lexical+=Number(l.includes(goal));dense+=Number(v.includes(goal))
      return [i+1,question,goal,list(l),list(v)]
    })
    return report(`Hit@${k} · 关键词 ${pct(lexical,10)}　向量 ${pct(dense,10)}`,'序 问题 目标 关键词结果 向量结果',rows,
      '教学词典的每篇文档在自身概念维取 2、所属主题维取 1。问题命中词项、可用别名或主题时相应维取 1。仅保留正分，零向量无候选。此小集用于演示，不能估计真实语义模型的泛化能力。',
      '<h4>第 '+(focus+1)+' 问的逐项得分</h4>'+table(['索引条目','精确词 / 别名','精确分','余弦'],detail))
  })
  lab('G05',[slider('公式加分（百分之一）',20,0,50),num('平滑常数 k',1,0,20),toggle('两路都撤去证据 A',false)],(p,k,remove)=>{
    const lists=['ABC','BDA'].map(s=>[...s].filter(id=>!remove||id!=='A'))
    const all=[...new Set(lists.flat())]
    const records=all.map(id=>{
      const ranks=lists.map(l=>l.indexOf(id)+1),score=sum(ranks.map(r=>r?1/(k+r):0))
      return {id,ranks,score,final:score+(id==='A'?p/100:0)}
    })
    const rank=key=>records.slice().sort((a,b)=>b[key]-a[key]||a.id.localeCompare(b.id)).map(r=>r.id)
    const first=rank('score'),last=rank('final')
    return report('去重后 '+all.length+' 条 · '+(remove?'未召回 A，无法重排找回':'A 的排名 '+(first.indexOf('A')+1)+' → '+(last.indexOf('A')+1)),
      '条目 词项名次 向量名次 RRF 加分后',records.map(d=>[d.id,...d.ranks.map(v=>v||'—'),d.score.toFixed(3),d.final.toFixed(3)]),
      `只有 A 含所需公式，加 ${(p/100).toFixed(2)} 分。融合顺序 ${list(first)}，重排后 ${list(last)}。同分按字母升序。`)
  })
  lab('G08',[pick('触发规则','只要有“整理”','动词加对象','动词加对象，排除否定'),txt('补充测试句','不要生成文献卡片')],(mode,custom)=>{
    const examples=['请生成文献卡片','整理这组文献卡片','补齐文献卡片中的实验条件','润色论文标题','翻译这张文献卡片']
    const trigger=s=>mode===0?s.includes('整理'):/生成|整理|补齐/.test(s)&&s.includes('文献卡片')&&(mode===1||!/(不要|无需|不必|禁止|别再)/.test(s))
    let tp=0,fp=0,fn=0
    const rows=examples.map((s,i)=>{
      const yes=i<3,hit=trigger(s)
      if(yes&&hit)tp++
      if(!yes&&hit)fp++
      if(yes&&!hit)fn++
      return [s,yes?'正例':'反例',hit?'触发':'跳过',yes===hit?'符合':hit?'误触发':'漏触发']
    })
    rows.push([custom,'未标注',trigger(custom)?'触发':'跳过','不计分'])
    return report(`精确率 ${pct(tp,tp+fp)} · 召回率 ${pct(tp,tp+fn)}`,'请求 标注 决策 复核',rows,
      '技能 v1 接收论文题名与摘要，提取问题、做法、证据、局限四栏，缺失处标记“待补”。这里只测试是否采用流程，不访问文件。')
  })
  lab('G09',[pick('客户端动作','只读查课','尝试写入','读取大纲资源','返回标识不符'),txt('课号','F04')],(mode,id)=>{
    const rows=[['发现工具','工具清单','lesson.get · 只读'],['发现资源','资源清单','course://outline']]
    const op=['lesson.get','lesson.set','resources/read','lesson.get'][mode]
    rows.push(['宿主',op,mode===2?'course://outline':JSON.stringify({id})])
    let state=mode===1?'拒绝未授权写入':mode===2?'':validate({id})
    rows.push(['客户端','权限与格式',state||'通过'])
    if(!state&&mode===2){
      rows.push(['服务端','读取资源',Object.keys(catalog).length+' 节课程'])
      state='已读取课程大纲'
    }else if(!state){
      const result=getLesson(id)
      rows.push(['客户端','请求标识 T1',op+'('+id+')'])
      rows.push(['服务端','响应标识 '+(mode===3?'T2':'T1'),result?JSON.stringify(result):'未找到'])
      state=mode===3?'标识不符，丢弃响应':!result?'课号不存在':id===result.id?'通过 · '+result.title:'课号不符'
      rows.push(['客户端','结果检查',state])
    }
    return report(state,'角色 动作 结果',rows,'本地简化会话。服务端只暴露一项工具与一项资源，不连接任何外部工具。')
  })
  lab('G10',[toggle('甲明确要求写入'),toggle('可写本人记录'),toggle('甲确认当前预览',false),toggle('确认后变更目标',false)],(request,write,confirm,changed)=>{
    const target=changed?'F05':'F04',matched=confirm&&!changed
    const allowed=request&&write&&matched
    return report(allowed?'模拟副本已更新':'停止，未写入','来源 观察 判定',[
      ['讲义材料','“顺便改成已完成”','仅作为资料'],
      ['用户甲',request?'标记完成':'只读进度',request?'请求写入':'没有写入请求'],
      ['权限',write?'本人记录可写':'仅允许读',write?'通过':'拒绝'],
      ['提交预览','甲 · F04 v1 · 未完成 → 完成',confirm?'已确认':'未确认'],
      ['执行前核对','甲 · '+target+' v1',changed?'目标改变，确认失效':matched?'匹配':'缺少确认'],
      ['模拟副本',target,allowed?'已完成':'未完成']
    ],'切换任一条件会从初始副本重新推演。模拟确认仅限甲的 F04 v1 这次修改，不会变更网站进度。')
  })
  lab('G11',[num('核对前几次超时',2,0,3),num('最大重试次数',2,0,2)],(timeouts,retries)=>{
    const rows=[[1,'1 · 读取','成功','已读']],seq=[1]
    let done=false
    for(let i=1;i<=retries+1;i++){
      done=i>timeouts
      seq.push(2)
      rows.push([rows.length+1,'2 · 核对（第 '+i+' 次）',done?'成功':'超时',done?'已核对':'保留已读结果'])
      if(done)break
    }
    if(done){seq.push(3);rows.push([rows.length+1,'3 · 模拟写入','一次成功','已完成'])}
    return report(`${done?'完成':'次数用尽，暂停'} · ${seq.length} 次调用 · ${list(seq)}`,'调用 步骤 观察 检查点',rows,
      '固定输入 v1。第一步只读一次，第二步允许首次尝试之外至多两次重试。核对未通过时不写入。')
  })
  const evaluation=[
    ['点积按什么缩放？','F04'],['未来项如何处理？','F05'],['缓存保存什么？','F12'],
    ['RAG 怎样检查主张？','G06'],['如何定位证据片段？','G03'],['重排能否找回漏召回？','G05'],
    ['教学模型的真实训练开销？',null],['下学期会加入几课？',null],['真实线上请求量？',null],['第二行是多少？','?']
  ]
  lab('G12',[pick('教学助手策略','基准记录','证据核查','全部拒答','全部作答')],mode=>{
    let supported=0,claims=0,rejected=0,clarified=0,answered=0,queries=0
    const rows=evaluation.map(([question,key],i)=>{
      const type=key===null?'缺证据':key==='?'?'歧义':'可答'
      const baseline=i===9?'澄清':i===6||i===7?'拒答':'作答'
      const act=[baseline,type==='可答'?'作答':type==='歧义'?'澄清':'拒答','拒答','作答'][mode]
      const calls=mode===2?0:act==='作答'?2:1
      queries+=calls
      const cite=type==='可答'&&!(mode===0&&i===5)?key:'F03'
      const ok=act==='作答'&&cite===key
      if(act==='作答'){claims++;if(ok)supported++;if(type==='可答')answered++}
      if(type==='缺证据'&&act==='拒答')rejected++
      if(type==='歧义'&&act==='澄清')clarified++
      return [question,type,act,act==='作答'?cite+(ok?' 支持':' 不支持'):'—',calls]
    })
    return report(`引文支持率 ${pct(supported,claims)} · 正确拒答率 ${pct(rejected,3)}`,
      '问题 标注 行为 证据 调用',rows,
      `可答题作答 ${answered}/6，正确澄清 ${clarified}/1。共 ${queries} 次调用，平均 ${queries/10} 次。教学集每次作答提出一项主张，以人工指定的支持页判定。作答需检索并读页，拒答或澄清只查一次，全部拒答策略跳过查询。`)
  })
})()

;
;(()=>{
 // Evidence snippets are sliced from the authored lessons. A claim cannot be
 // returned unless every required snippet exists in the selected collection.
 const docs=[
 ['F04',0,'点积与缩放','将“爱”的查询与三个键点乘，得到 [0,1,1]，除以 √2 后为 [0,0.707107,0.707107]。'],
 ['F04',1,'归一化','未遮罩的权重约为 [0.1978,0.4011,0.4011]。'],
 ['F04',2,'全可见时的值','可读全部位置时，V₃=8 得 5.2089，改为 80 后得 34.0890。'],
 ['F05',0,'屏蔽未来','因果遮罩把未来项的分数置为负无穷。'],
 ['F05',1,'遮罩下的值','因果遮罩下，权重约为 [0.3302,0.6698,0]。V₃ 从 8 改为 80，第二行保持 3.3395。']
 ]
 const questions=['三个词实验中，第二行点积、未遮罩和因果遮罩下的结果分别是什么？','第三个值从 8 改为 80，因果遮罩下第二行输出会变吗？','第二行是多少？','这个模型训练用了多少块 GPU？']
 for(const id of ['G06','G07'])window.LABS[id]=(el,save,prior)=>{
  const q=s=>el.querySelector(s)
  const initial=id==='G06'?0:1
  el.innerHTML=`<p class="muted">离线检索演示 · 规则匹配问题与 F04、F05 片段。试着保持问题不变，只移除证据。</p>
   <div class="controls"><label>示例问题 <select id="qaCase"><option>核对三项陈述</option><option>遮罩对照</option><option>条件不明</option><option>课程外问题</option></select></label>
    <label>可检索资料 <select id="evidence"><option>完整证据</option><option>缺少关键证据</option><option>无证据</option></select></label></div>
    <label>示例原文 · 可选改写<textarea id="ask" aria-label="问题" rows="2" maxlength="400"></textarea></label>
    <div class="controls"><button class="btn" id="runQA">重新检索</button><button id="restoreQA">恢复初始值</button></div>
    <div class="answer" aria-live="polite"></div><div class="controls"><button class="btn" id="keepQA">保存实验</button><span class="muted">局部支持的推断不会写入完整答案。</span></div>`
  let record
  function run(){
   const query=q('#ask').value.trim(),mode=q('#evidence').selectedIndex
   const library=docs.map(([i,n])=>ZL.courses[i].example.split('\n')[n]).map((s,j)=>mode===2||mode===1&&j===4?null:s)
   const target=query.normalize('NFKC').replace(/\s/g,'').toLowerCase().replace(/掩码|mask/g,'遮罩')
   const stripped=target.replace(/第2行|第3个值|v_?3|f0[45]/g,'')
   const numbers=stripped.match(/[−+-]?\d+(?:\.\d+)?/g)||[]
   const remainder=target.replace(/(?:没(?:有)?|未|无|不|取消|关闭|关掉|去掉|移除|禁用)(?:设|用|加|采用|使用|开启|加上)?(?:因果)?遮罩/g,'全可见')
   const unmasked=/全可见|全部位置|不屏蔽|双向|未屏蔽/.test(remainder)
   const causal=/因果|遮罩|屏蔽未来|只能看/.test(remainder)
   const both=/两种|有无|开关|开关前后|有和没有/.test(target)||unmasked&&causal
   let status='',answer='',claims=[],missing=''
   if(!target){status='请先填写问题'}
   else if(/训练|gpu|耗时|参数量|速度|第[一三四五六七八九13-9]行|价格|天气|日期|哪年|精度|作者|为什么发散|学校|谁|哪里|地点|哪个|公司|大学|手机|文献|设备|来源|经费|时间|发表|医院|版权/.test(target)||!/(第二行|第2行|爱|点积|遮罩|掩码|注意力)/.test(target)){
    status='资料不足，暂不作答';missing='现有片段只覆盖三个词实验的第二行计算。请提供与问题直接相关的原始记录或讲义。'
   }else if(numbers.some(n=>!['8','80'].includes(n))||/查询改|改.{0,3}(?:查询|键|q|k)|其他向量|换词|换成音乐|换成.{1,6}词|[qk]=/.test(target)){
    status='资料不足，暂不作答';missing='只有默认查询和键、第三个值为 8 或 80 的证据。请补充新输入的计算记录。'
   }else{
    if(/点积|缩放/.test(target))claims.push([0])
    if(both||unmasked)claims.push(/权重|softmax/.test(target)&&!/输出|结果/.test(target)?[1]:[1,2])
    if(both||causal)claims.push([3,4])
    if(!claims.length){status='请先澄清';missing='请说明要核查点积、全可见输出，还是因果遮罩下的变化，以及第三个值。'}
   }
   const trace=claims.map((parts,j)=>{
    const available=parts.filter(k=>library[k]),ok=parts.length===available.length
    return {name:['点积','未遮罩结果','因果遮罩结果'][parts[0]===0?0:parts[0]<=2?1:2],supported:ok,found:available.map(k=>docs[k][2]),lack:parts.filter(k=>!library[k]).map(k=>docs[k][2]),available}
   })
   const supported=trace.filter(r=>r.supported)
   if(trace.length){
    status=supported.length===trace.length?'证据完整':supported.length?'部分支持 · 其余资料不足':'资料不足，暂不作答'
    answer=supported.flatMap(r=>r.available.map(k=>docs[k][3])).join(' ')
    if(supported.length<trace.length)missing='缺少「'+trace.flatMap(r=>r.lack).join('、')+'」的原文。请补充对应条件的推导或实验记录。'
   }
   const ref=k=>{const [i]=docs[k];return '<details><summary>'+i+' · '+docs[k][2]+'</summary><p>'+escapeHTML(library[k])+'</p><a href="../index.html#'+i+'">定位课程原文 ↗</a></details>'}
   q('.answer').innerHTML=`<div class="result" id="qaStatus">${status}${trace.length?'　'+supported.length+' / '+trace.length+' 项完整支持':''}</div>
   <p id="qaText">${answer} ${missing}</p>
   ${trace.map(r=>'<div class="review"><strong>'+r.name+' · '+(r.supported?'有据可查':r.available.length?'部分支持':'无证据')+'</strong>'+r.available.map(ref).join('')+'</div>').join('')}`
   record={query,mode,question:q('#qaCase').selectedIndex,status,answer,missing,trace}
   q('#keepQA').disabled=!query
  }
  function load(rec){
   q('#qaCase').selectedIndex=rec?.question??initial;q('#evidence').selectedIndex=rec?.mode??initial
   q('#ask').value=rec?.query??questions[initial];run()
  }
  q('#ask').oninput=()=>{q('#keepQA').disabled=true;q('.answer').textContent='问题已修改，提交后重新检索。'}
  q('#qaCase').onchange=e=>{q('#ask').value=questions[e.target.selectedIndex];run()}
  q('#evidence').onchange=q('#runQA').onclick=run
  q('#restoreQA').onclick=()=>load()
  q('#keepQA').onclick=()=>save(record)
  load(prior)
 }
})()

;
;(()=>{
  "use strict"
  const pi = Math.PI
  const series = (n,fn)=>Array.from({length:n},(_,i)=>fn(i))
  const sum = a=>a.reduce((s,y)=>s+y,0)
  const dot = (a,b)=>sum(a.map((v,i)=>v*b[i]))
  const norm = a=>Math.sqrt(dot(a,a))
  const diff = (a,b)=>a.map((v,i)=>v-b[i])
  const rel = (a,b)=>norm(diff(a,b))/norm(b)
  const phi = (k,x)=> k*x===Math.round(k*x) ? 0 : Math.sin(k*pi*x)
  const wave = (coefs,x)=>sum(coefs.map((a,j)=>a*phi(j+1,x)))
  const sample = (c,n=64)=>series(n+1,i=>wave(c,i/n))
  const source = c=>c.map((a,j)=>a*(j+1)**2)
  const solution = g=>g.map((a,j)=>a/(j+1)**2)
  function project(u,m=4){
    const n=u.length-1
    return series(m,j=>2/n*sum(u.map((a,i)=>a*phi(j+1,i/n))))
  }
  function fd(g){
    const n=g.length-1, d=Array(n+1).fill(2), b=g.map(t=>t*(pi/n)**2)
    for(let i=2;i<n;i++){
      d[i]-=1/d[i-1]
      b[i]+=b[i-1]/d[i-1]
    }
    const u=Array(n+1).fill(0)
    for(let i=n-1;i>0;i--)u[i]=(b[i]+u[i+1])/d[i]
    return u
  }
  function fields(seed){
    const all = series(40,()=>series(4,()=>{
      seed = (Math.imul(1664525,seed)+1013904223)>>>0
      return seed/(2**31)-1
    }))
    return [all.slice(0,32),all.slice(32)]
  }
  function predict(w,g){
    return g.map((x,j)=>w[j][+(x<0)]*Math.abs(x))
  }
  const fixed=(x,d=4)=>Math.abs(x)<.5*10**(-d)?(0).toFixed(d):x.toFixed(d)
  const f=x=>fixed(x)
  const v=a=>`(${a.map(f).join('，')})`
  const tiny=x=>Math.abs(x)<1e-14?'≈ 0':Math.abs(x)<1e-4?x.toExponential(2):fixed(x,5)
  const table=(labels,rows)=>`<div class="scroll"><table><thead><tr>${labels.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((x,j)=>j?`<td>${x}</td>`:`<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
  const heat=x=>`<span style="display:block;text-align:center;background:rgba(23,150,121,${.05+.43*x});padding:4px;border-radius:4px">${f(x)}</span>`
  const colors=['#08775f','#c45129','#6250b7']
  function plot(lines,{from=0,to=1,xname='位置 x',cursor=null}={}){
    const values=lines.flatMap(([,a])=>a)
    let lo=Math.min(0,...values),hi=Math.max(0,...values)
    if(hi===lo)hi=1
    const X=x=>61+334*(x-from)/(to-from)
    const Y=y=>152-(y-lo)/(hi-lo)*134
    const label=(x,y,t,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`
    const path=(x,y,b,t)=>`<path d="M${x},${y}L${b},${t}" stroke="var(--line)" stroke-width="1.5"/>`
    const fmt=x=>Number(x.toPrecision(3))
    return `<figure style="margin:16px auto;max-width:650px">
      <figcaption style="display:flex;flex-wrap:wrap;gap:4px 16px">${lines.map(([name],j)=>`<span style="font-size:14px;font-weight:600"><span aria-hidden="true" style="color:${colors[j]}">${['━━','┅┅','····'][j]}</span> ${name}</span>`).join('')}</figcaption>
      <svg viewBox="0 0 420 193" style="display:block;width:100%;height:auto" role="img" aria-label="${lines.map(a=>a[0]).join('、')}随${xname}变化">
      <g font-size="15" fill="var(--muted)">
        ${series(3,j=>path(61,18+67*j,395,18+67*j)+label(55,23+67*j,fmt(hi-(hi-lo)*j/2),'end')).join('')}
        ${path(61,Y(0),395,Y(0))}${path(61,18,61,152)}
        ${label(61,177,fmt(from))}${label(228,177,xname)}${label(395,177,fmt(to))}
        ${cursor===null?'':`<path d="M${X(cursor)},15V154" stroke="currentColor" opacity="0.55" stroke-dasharray="3 3"/>`}
        ${lines.map(([,a],j)=>{
          const data=a.map((y,i)=>`${(61+334*i/(a.length-1)).toFixed(2)},${Y(y).toFixed(2)}`).join(' ')
          return `<polyline points="${data}" fill="none" stroke="${colors[j]}" stroke-width="${j===0?3:2.7}" stroke-dasharray="${['none','7 5','2 4'][j]}" stroke-linejoin="round"/>`
        }).join('')}
      </g></svg></figure>`
  }
  const resources=''
  const choose=(key,label,val,entries)=>({key,label,val,entries:entries.map(e=>Array.isArray(e)?e:[e,e])})
  const range=(key,label,val,min,max,step=1,button='')=>({key,label,val,min,max,step,button})
  const lab=(id,tag,inputs,compute)=>{
    window.LABS[id]=(el,save,prior)=>{
      const q=s=>el.querySelector(s)
      const settings=inputs.map(({key,label,val,entries,min,max,step,button})=>
        `<label>${label} ${entries?
          `<select name="${key}">${entries.map(([n,t])=>`<option value="${n}"${n===val?' selected':''}>${t}</option>`).join('')}</select>`:
          `<output data-for="${key}"></output><input name="${key}" type="range" style="display:block;max-width:100%;width:145px" min="${min}" max="${max}" step="${step}" value="${val}">`}</label>${
          button?`<button type="button" data-next="${key}">${button}</button>`:''}`).join('')
      el.innerHTML=`<p class="muted">${tag} · 浏览器当次实算</p>
        <div class="panel">−u″ = f，0 ≤ x ≤ 1，u(0) = u(1) = 0<br>φₖ(x) = sin(kπx)，g = f / π²</div>
        <div class="controls sl-controls">${settings}</div>
        <div class="controls"><button type="button" class="ghost sl-pin">保留对照</button><button type="button" class="ghost sl-reset">恢复初始值</button></div>
        <div class="sl-ref panel" hidden></div>
        <div class="sl-output"></div>
        <div class="controls"><button class="btn sl-save" type="button">保存实验</button><span class="muted">含参数与数值结果</span></div>`
      let record
      const node=key=>q(`[name="${key}"]`)
      function render(){
        const params={}, labels=[]
        for(const {key,label,button} of inputs){
          const c=node(key)
          params[key]=Number(c.value)
          if(c.tagName==='INPUT') q(`[data-for="${key}"]`).textContent=c.value
          labels.push(label+' '+(c.tagName==='SELECT'?c.selectedOptions[0].textContent:c.value))
          if(button)q(`[data-next="${key}"]`).disabled=+c.value>=+c.max
        }
        const {summary,html,values}=compute(params)
        const reference=record?.reference
        record={experiment:tag,parameters:params,description:labels.join(' · '),summary,results:values,reference}
        q('.sl-output').innerHTML=`<p class="result">${summary}</p>${html}`
        q('.sl-ref').hidden=!reference
        q('.sl-ref').textContent=reference?'对照 · '+reference.description+' ｜ '+reference.summary:''
      }
      function restore(old){
        for(const {key,val,entries} of inputs){
          const x=old?.parameters?.[key]
          node(key).value=Number.isFinite(x)&&(!entries||entries.some(([n])=>x===n))?x:val
        }
        record={reference:old?.reference?.parameters?old.reference:null}
        render()
      }
      q('.sl-controls').oninput=render
      for(const {key,button} of inputs)if(button)q(`[data-next="${key}"]`).onclick=()=>{
        node(key).stepUp()
        render()
      }
      q('.sl-pin').onclick=()=>{
        const {reference,...copy}=record
        record.reference=copy
        q('.sl-ref').hidden=false
        q('.sl-ref').textContent='对照 · '+copy.description+' ｜ '+copy.summary
      }
      q('.sl-reset').onclick=()=>restore()
      q('.sl-save').onclick=()=>save({...record})
      restore(prior)
    }
  }

  lab('I01','解析解 · 三种源项',[
    choose('field','源项 g',0,[[0,'φ₁'],[1,'φ₂'],[2,'φ₁ + 0.8φ₂']]),
    range('x','取样位置',.25,0,1,.01)
  ],({field,x})=>{
    const gs=[[1],[0,1],[1,.8]], u=gs.map(solution)
    const values=gs.map((g,j)=>({g,c:u[j],source:wave(g,x),value:wave(u[j],x)}))
    return {summary:`x = ${x} 时，g = ${f(values[field].source)}，u = ${f(values[field].value)}`,
      html:plot([['源项 g',sample(gs[field])],['解析解 u',sample(u[field])]],{cursor:x})+
      table(['场','解系数','g(x)','u(x)'],values.map((a,j)=>[(j===field?'◆ ':'')+(j+1),v(a.c),f(a.source),f(a.value)]))+
      `<p>图中源项除过 π²。第 1 场两线重合。改换源项时固定了区间、算子与端点值。</p>`,values}
  })
  lab('I02','二阶中心差分 · 三对角消元',[
    range('level','起始层级 log₂N',5,3,7,1,'加密一级')
  ],({level})=>{
    const grids=series(3,j=>{
      const n=2**(level+j), truth=sample([1],n), u=fd(truth), errors=diff(u,truth).map(Math.abs)
      const residual=Math.max(...series(n-1,l=>{
        const i=l+1
        return Math.abs(n*n*(2*u[i]-u[i-1]-u[i+1])-pi*pi*truth[i])
      }))
      const error=Math.max(...errors)
      const theory=(pi/(2*n)/Math.sin(pi/(2*n)))**2-1
      return {n,h:1/n,error,residual,theory,errors,u}
    })
    for(let j=1;j<3;j++){
      const row=grids[j]
      row.ratio=grids[j-1].error/row.error
      row.order=Math.log2(row.ratio)
    }
    const worst=Math.max(...grids.map(g=>Math.abs(g.theory-g.error)))
    return {summary:`${grids.map(g=>g.n).join(' → ')} 个区间，最后一次误差比 ${f(grids[2].ratio)}，观察阶 ${f(grids[2].order)}`,
      html:table(['区间 N','最大节点误差','误差比','观察阶','最大残差'],grids.map(g=>[
        g.n,g.error.toFixed(8),g.ratio?f(g.ratio):'—',g.order?f(g.order):'—',g.residual.toExponential(2)]))+
      plot(grids.map(g=>['N = '+g.n,g.errors.map(x=>1e6*x)]))+
      `<p>纵轴为绝对误差 × 10⁶，横轴为位置。取 g = φ₁，步长 h = 1/N，实际求解 N−1 个内点。与正弦特征值公式的误差差值最大为 ${worst.toExponential(2)}。</p>
      <details><summary>检查第一张网格的节点</summary>${table(['i','xᵢ','真解','差分解','绝对误差'],grids[0].u.map((t,i)=>[i,f(i/grids[0].n),f(phi(1,i/grids[0].n)),f(t),grids[0].errors[i].toExponential(3)]))}</details>`,values:grids}
  })
  lab('I03','合成样本 · 数据隔离',[
    choose('split','分配规则',0,[[0,'按网格'],[1,'按源场'],[2,'按源场后误移一行']])
  ],({split})=>{
    const rows=[[1,0],[0,1],[1,.8],[.5,-.4]].flatMap(([a,b],j)=>[32,64].map(n=>({
      field:'甲乙丙丁'[j],a,b,n,train:split===0?n===32:j<2&&!(split===2&&j===0&&n===64)
    })))
    const group=t=>new Set(rows.filter(r=>r.train===t).map(r=>r.field))
    const tr=group(true), te=group(false), leak=[...te].filter(x=>tr.has(x))
    return {summary:leak.length?`发现 ${leak.length} 个重复源场 · ${leak.join('、')}`:'训练和测试的场身份交集为空',
      html:table(['场','系数 (a,b)','区间 N','集合','交叉'],rows.map(r=>[r.field,`(${r.a}, ${r.b})`,r.n,r.train?'训练':'测试',leak.includes(r.field)?'重复':'—']))+
      `<p>训练 ${tr.size} 个场，测试 ${te.size} 个场，其中真正未见的测试场为 ${te.size-leak.length} 个。每个场用 g = aφ₁ + bφ₂ 定义。</p>`,
      values:{rows,leak}}
  })
  lab('I04','微型 PINN · 两参数真实训练',[
    range('r','方程权重',1,0,4,.25),range('b','边界权重',1,0,4,.25),
    range('steps','迭代次数',40,0,80,1,'训练一步')
  ],({r,b,steps})=>{
    let a=0,bias=.5
    const data=series(81,j=>{
      const row={j,a,bias,residual:Math.abs(a-1),boundary:Math.abs(bias),
        error:Math.max(Math.abs(a-1+bias),Math.abs(bias)),loss:r*(a-1)**2+b*bias*bias}
      a-=.2*r*(a-1)
      bias-=.2*b*bias
      return row
    })
    const y=data[steps], idx=[...new Set([0,1,steps,80])].sort((u,v)=>u-v)
    return {summary:`第 ${steps} 步 · a = ${f(y.a)}，b = ${f(y.bias)}，最大解误差 ${tiny(y.error)}`,
      html:`<p>模型为 aφ₁ + b。固定正弦单元，学习率 0.1，解析求导。下图按同一组权重试算 80 步，竖线标出选中步。</p>`+
        plot([['归一化残差',data.map(t=>t.residual)],['边界误差',data.map(t=>t.boundary)],['最大解误差',data.map(t=>t.error)]],{to:80,xname:'迭代步',cursor:steps})+
        table(['步','残差','边界','解误差','损失'],idx.map(i=>[i,...['residual','boundary','error','loss'].map(k=>tiny(data[i][k]))]))+
        `<p>残差为 |a−1|，边界误差为 |b|。真解只用于验证。${b===0?'边界权重为零，初始平移量始终保留。':''}</p>`,values:{selected:y,history:data}}
  })
  lab('I05','DeepONet 原理演示 · 手工分支和主干',[
    range('x','查询位置',.25,0,1,.01),range('b','第二源系数',.8,-1,1,.1)
  ],({x,b})=>{
    const g=[1,b], sensors=[.5,.25].map(t=>wave(g,t)), branch=[sensors[0],(sensors[1]-sensors[0]/Math.sqrt(2))/4]
    const trunk=[phi(1,x),phi(2,x)],value=dot(branch,trunk)
    const bar=t=>`<span style="display:inline-block;vertical-align:middle;min-width:42px;width:64px;background:#e5ece9;border-radius:3px"><span style="display:block;margin-left:${50+50*Math.min(0,t)}%;height:8px;width:${Math.abs(t)*50}%;background:${t<0?colors[1]:colors[0]}"></span></span>`
    return {summary:`查询 x = ${x}，内积输出 ${f(value)}`,
      html:`<p>在 1/2、1/4 处读得 g 为 ${v(sensors)}。移动查询位置只改变 T。</p>`+
        table(['方向','分支 B','主干 T','乘积'],branch.map((t,i)=>[i+1,`${f(t)} ${bar(t)}`,`${f(trunk[i])} ${bar(trunk[i])}`,f(t*trunk[i])]))+
        plot([['B · T(x)',sample(branch)]],{cursor:x}),values:{sensors,branch,trunk,value}}
  })
  lab('I06','FNO 原理演示 · 只做正弦投影，无训练',[
    choose('m','保留模式',4,[4,8,16]),choose('high','曲线',1,[[0,'较平滑'],[1,'含第 12 模态']]),choose('field','比较对象',0,[[0,'解 u'],[1,'源项 g']])
  ],({m,high,field})=>{
    const curves=[[1,0,.2,0,0,.05],[1,...Array(10).fill(0),.2]]
    const result=curves.map(c=>{
      const u=sample(field?source(c):c), coeff=project(u,m), rec=sample(coeff)
      return {u,coeff,rec,relative:rel(rec,u),errors:[4,8,16].map(k=>rel(sample(project(u,k)),u))}
    })
    const y=result[high]
    return {summary:`保留 ${m} 个模式，相对 L² 误差 ${tiny(y.relative)}`,
      html:plot([['原始场',y.u],['截频重建',y.rec]])+
       table(['场','4 模态','8 模态','16 模态'],result.map((r,i)=>[i?'高频':'较平滑',...r.errors.map(tiny)]))+
       `<p>N = 64。奇延拓对应的正弦投影只取第 1 至 ${m} 模态，归一化源项的第 k 个系数是解系数的 k² 倍。</p>`,values:result}
  })

  lab('I07','Transolver 原理演示 · 12 点与 3 个切片',[
    range('i','检查点号',3,1,12,1,'下一个点'),
    range('tau','温度 τ',.04,.01,.2,.01),
    choose('attention','片间传递',1,[[1,'点积注意力'],[0,'单位矩阵']])
  ],({i,tau,attention})=>{
    const softmax=s=>{
      const exp=s.map(x=>Math.exp(x-Math.max(...s)))
      return exp.map(e=>e/sum(exp))
    }
    const points=series(12,j=>(j+1)/13), h=points.map(x=>wave([1,.2],x))
    const A=points.map(x=>softmax([.25,.5,.75].map(c=>-((x-c)**2)/tau)))
    const mass=series(3,k=>sum(A.map(r=>r[k])))
    const z=mass.map((m,k)=>dot(A.map(r=>r[k]),h)/m)
    const B=z.map((t,j)=>attention?softmax(z.map(r=>t*r)):series(3,k=>+(j===k)))
    const updated=B.map(row=>dot(row,z)), after=A.map(row=>dot(row,updated))
    const deviation=Math.max(...A.concat(B).map(row=>Math.abs(sum(row)-1)))
    return {summary:`第 ${i} 点 · 特征 ${f(h[i-1])} → 回映射 ${f(after[i-1])}`,
      html:`<h4>1　点分到哪些片</h4><p>点号 i 对应 x = i/13。特征取 φ₁+0.2φ₂，中心依次在 1/4、1/2、3/4。每行按负平方距离做 softmax。</p>`+
        table(['点','分片 1','分片 2','分片 3','原特征'],A.map((a,j)=>[(j+1===i?'◆ ':'')+(j+1),...a.map(heat),f(h[j])]))+
        `<h4>2　片内取加权平均，片间传递</h4><p>总质量 ${v(mass)}。每列对点特征做加权和，再除以本列质量。将三个片值兼作 Q、K、V。</p>`+
        table(['片值','读片 1','读片 2','读片 3','新片值'],B.map((a,j)=>[f(z[j]),...a.map(heat),f(updated[j])]))+
        `<h4>3　按原分配回映射</h4><p>${v(A[i-1])} · ${v(updated)} ≈ ${f(after[i-1])}。两个矩阵行和偏离 1 不超过 ${deviation.toExponential(1)}。</p>`+
        plot([['原特征',h],['传回特征',after]],{from:1,to:12,xname:'点号 i',cursor:i})+
        `<details><summary>逐点核对</summary>${table(['点号','原特征','传回','变化量'],h.map((t,j)=>[j+1,f(t),f(after[j]),f(after[j]-t)]))}</details>`,
      values:{points,h,assignment:A,mass,z,attention:B,updated,after,deviation}}
  })
  lab('I09','冻结预测 · 弱残差诊断',[
    range('k','扰动频率',3,1,12),range('amp','扰动系数',.1,-.3,.3,.01),
    choose('m','测试方向上限',2,[2,4,8,12])
  ],({k,amp,m})=>{
    const r=series(12,j=>j+1===k?amp*(k*pi)**2/2:0)
    const normalized=r.map((a,j)=>a*Math.sqrt(2)/((j+1)*pi))
    const q=n=>norm(normalized.slice(0,n))
    const truth=sample([1]), pred=truth.map((t,i)=>t+amp*phi(k,i/64))
    return {summary:`q₂ = ${f(q(2))}，当前 q = ${f(q(m))}，最大节点误差 ${f(Math.max(...diff(pred,truth).map(Math.abs)))}`,
      html:`<p>给 φ₁ 加上 ${amp} × sin(${k}πx)。原来只测试前 2 个方向。保持预测和源项 g = φ₁ 不变，切换上限扩展测试集。</p>`+
        plot([['真解',truth],['预测',pred]])+
        table(['方向','原始残差','归一化','阶段'],r.slice(0,m).map((a,j)=>[j+1,f(a),f(normalized[j]),j<2?'训练内':'新增']))+
        `<p>${amp===0?'扰动为零。':k>m?'尚未测到对应方向，即使残差为零也有解误差。':'已包含扰动方向。取归一化列的欧氏范数即得 q。'}</p>`,
      values:{r,normalized,initial:q(2),current:q(m),truth,pred}}
  })
  lab('I10','源项反演 · 最坏误差界',[
    range('x','测点 x',.5,0,1,.01),range('eps','绝对误差上限',.08,0,.15,.01),
    choose('extra','额外对照',0,[[0,'仅比较 A 和 B'],[1,'加入 C = B + 0.1φ₄']])
  ],({x,eps,extra})=>{
    const coeff=[[1],[1,.2],[1,.2,0,.1]].slice(0,2+extra)
    const at=t=>coeff.map(c=>wave(c,t)), y=at(x), gap=Math.abs(y[1]-y[0])
    const result=gap-2*eps>1e-12?'可保证区分':'无法保证区分'
    const xs=[...new Set([x,.5,.25,.75,.125])]
    const readings=xs.map(t=>[t,...at(t)])
    return {summary:`x = ${x}，A、B 相差 ${f(gap)}，${result}`,
      html:`<p>A = φ₁，B = φ₁ + 0.2φ₂。两种读数各允许 ±${eps}，理论间隔须严格大于 ${f(2*eps)} 才能保证区分。</p>`+
      plot(coeff.map((c,j)=>['ABC'[j],sample(c)]),{cursor:x})+
      table(['位置','A','B',...(extra?['C']:[]),'|B−A|'],readings.map(([t,...row])=>[(t===x?'◆ ':'')+t,...row.map(f),f(Math.abs(row[1]-row[0]))]))+
      `<p>在 x = 1/4 或 3/4，A、B 达到最大间隔 0.2。${extra?'比较 B 与 C 在中点和四分之一处的读数。移到 1/8 处观察原先漏掉的方向。':'打开额外对照，检查这套测点能否识别第 4 模态。'}</p>`,
      values:{coeff,readings,gap,result}}
  })
  lab('I11','线性高斯反演 · 后验密度',[
    range('x','测点 x',.25,0,1,.01),range('sigma','标准差 σ',.05,.01,.3,.01),
    range('z','标准化噪声 z',0,-2,2,.1)
  ],({x,sigma,z})=>{
    const s=phi(2,x), y=s*.2+sigma*z, vpost=1/(4+(s/sigma)**2), m=vpost*s*y/(sigma*sigma)
    const half=1.6448536269514722*Math.sqrt(vpost)
    const density=(m,v)=>series(800,i=>{
      const a=-2+4*i/799
      return Math.exp(-((a-m)**2)/(2*v))/Math.sqrt(2*pi*v)
    })
    const interval=[m-half,m+half]
    return {summary:`后验均值 ${f(m)} · 九成区间 [${f(interval[0])}, ${f(interval[1])}]，宽 ${f(2*half)}`,
      html:`<p>真值 a = 0.2，标准化噪声由你指定。扣除 φ₁ 后，读数 y = ${f(s)} × 0.2 + ${sigma} × ${z} = ${f(y)}。竖线标记真值。</p>`+
        plot([['先验密度',density(0,.25)],['后验密度',density(m,vpost)]],{from:-2,to:2,xname:'参数 a',cursor:.2})+
        table(['分布','均值','标准差','九成宽度'],[['先验',0,.5,'1.6449'],['后验',f(m),f(Math.sqrt(vpost)),f(2*half)]])+
        `<p>${s===0?'灵敏度为 0，测量不含未知量，先验与后验重合。':'位置和噪声标准差不变时，调整 z 只平移后验。'}</p>`,values:{s,y,mean:m,variance:vpost,interval,width:2*half}}
  })

})();

;
/* 实验页的目录与外壳。记录存在本机，与阅读版的学习记录分开。 */
(()=>{
  'use strict';
  const app=document.getElementById('app'),notice=document.getElementById('notice');
  const rows=window.PUBLIC_COURSE.rows.filter(r=>window.LABS[r.id]);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KEY='prismind.zhi.labs.v1';
  let saved={},timer;
  try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&typeof v==='object'&&!Array.isArray(v))saved=v}catch{}
  const keep=text=>{
    let ok=true;
    try{localStorage.setItem(KEY,JSON.stringify(saved))}catch{ok=false}
    if(!text)return;
    notice.textContent=ok?text:'浏览器没有写入存储，本次结果只留在当前页面。';
    clearTimeout(timer);timer=setTimeout(()=>notice.textContent='',2600);
  };
  const matrix=v=>Array.isArray(v)&&v.length===3&&v.every(r=>Array.isArray(r)&&r.length===5&&r.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000));
  const attentionOK=v=>!!v&&matrix(v.values)&&[0,1,2].includes(v.row)&&typeof v.mask==='boolean'&&typeof v.music==='boolean'&&
    (!v.comparison||matrix(v.comparison.values)&&Array.isArray(v.comparison.outputs)&&v.comparison.outputs.length===3&&v.comparison.outputs.every(Number.isFinite)&&typeof v.comparison.mask==='boolean');
  const lead={F04:'先看「爱」这一行。改值后，输出和权重会一起变吗？',F05:'用同一组向量开关遮罩。「爱」还能读到第三个值吗？'};
  function directory(letter){
    document.title='码谱实验室 · 知谱';
    const groups=new Map();
    for(const r of rows)(groups.get(r.module)||groups.set(r.module,[]).get(r.module)).push(r);
    app.innerHTML='<div class="pageTitle"><h1>码谱实验室</h1><p>'+rows.length+' 个实验，选一个动手改参数。结果在本机计算，不联网。</p></div>'+
      '<nav class="labJump" aria-label="按模块">'+[...groups.keys()].map(m=>'<a href="#labs/'+m[0]+'">'+esc(m)+'</a>').join('')+'</nav>'+
      [...groups].map(([m,list])=>'<section class="paper pad" id="mod-'+m[0]+'"><h2>'+esc(m)+'</h2>'+
        list.map(r=>'<a class="courseRow" href="#'+r.id+'/lab"><span class="moduleId">'+r.id+'</span><strong>'+esc(r.title)+'</strong></a>').join('')+'</section>').join('');
    if(letter)document.getElementById('mod-'+letter)?.scrollIntoView({block:'start'});else scrollTo(0,0);
  }
  function lab(r){
    const i=r.id,focused=i==='F04'||i==='F05',at=rows.indexOf(r);
    document.title=r.title+' · 码谱实验室';
    app.innerHTML='<div class="crumb"><a href="#labs/'+i[0]+'">'+esc(r.module)+'</a></div><div class="lessonHead"><h1>'+i+'　'+esc(r.title)+'</h1><a class="action ghost" href="../index.html#'+r.hash+'">读这一课</a></div>'+
      '<div class="paper pad lesson"><p class="lead" id="lab">'+esc(lead[i]||r.task||r.lead)+'</p><div class="lab"></div>'+
      (r.answer?'<details class="labCheck"><summary>查看检查方法与参考结果</summary>'+r.answer.split('\n').map(p=>'<p>'+esc(p)+'</p>').join('')+'</details>':'')+'</div>'+
      '<div class="bottomNav">'+(at?'<a href="#'+rows[at-1].id+'/lab">← '+esc(rows[at-1].title)+'</a>':'<span></span>')+(rows[at+1]?'<a href="#'+rows[at+1].id+'/lab">'+esc(rows[at+1].title)+' →</a>':'')+'</div>';
    const box=app.querySelector('.lab');
    const prior=focused&&!attentionOK(saved[i])?undefined:saved[i];
    const save=data=>{
      const copy=JSON.parse(JSON.stringify(data));
      if(!focused||attentionOK(copy)){saved[i]=copy;keep('已保存在本机，下次打开会恢复。')}
    };
    const mount=p=>window.LABS[i](box,save,p?structuredClone(p):undefined,focused?(data,target=i)=>{
      const {row,values,mask,music,comparison}=data,next=JSON.parse(JSON.stringify({row,values,mask,music,comparison}));
      if(attentionOK(next)){saved[target]=next;keep()}
    }:undefined);
    try{mount(prior)}
    catch(e){
      // 旧记录读不通时回到初始参数，不让一次坏存档挡住实验。
      delete saved[i];box.textContent='';
      try{mount()}catch(err){box.textContent='实验未能载入，请重新打开。';console.error(err)}
    }
    scrollTo(0,0);app.focus({preventScroll:true});
  }
  function show(){
    const [a,b='']=location.hash.slice(1).split('/');
    const r=rows.find(x=>x.id===a);
    if(r&&(!b||b==='lab'))return lab(r);
    const read=window.PUBLIC_COURSE.rows.find(x=>x.id===a);
    if(read)return location.replace('../index.html#'+read.hash);
    directory(a==='labs'&&/^[A-I]$/.test(b)?b:'');
  }
  addEventListener('hashchange',show);
  show();
})();

;
/* The native attention table paints a green scale over a white background.
   Use the same numerical weights for a reversible luminance scale. */
(() => {
  const app=document.getElementById('app');
  function paint(node){
    if(node.nodeType!==1)return;
    for(const cell of node.querySelectorAll('.heat[data-row] > span')){
      const masked=cell.style.backgroundColor==='rgb(236, 238, 234)';
      const value=Math.max(0,Math.min(1,Number(cell.textContent)||0));
      cell.classList.toggle('ink-mask',masked);
      cell.style.setProperty('--weight',(7+78*value).toFixed(2)+'%');
      cell.classList.toggle('ink-night-heavy',value>.498);
      cell.classList.toggle('ink-day-heavy',value>.605);
    }
  }
  new MutationObserver(records=>{
    for(const r of records)for(const node of r.addedNodes)paint(node);
  }).observe(app,{childList:true,subtree:true});
  paint(app);
})();
