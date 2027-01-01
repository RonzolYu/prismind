// Four independent readers. Use only book identifiers and local fragments for the return path.
;(()=>{
'use strict'
const script=document.currentScript
const books={
 shu:['数学与计算基础','LINZHI/MathMaster/site/index.html','B02.html'],
 P01:['数学分析','知林建设/P01/site/index.html','index.html#A03'],
 P02:['偏微分方程','知林建设/P02/site/index.html','index.html#C04'],
 P04:['概率统计','知林建设/P04/index.html','index.html#lesson/2']
}
const path=decodeURIComponent(location.pathname).replaceAll('\\','/')
const id=Object.keys(books).find(k=>path.includes('/'+books[k][1].replace('index.html','')))||script?.dataset.mathBook
if(!books[id]||document.getElementById('math-path'))return
const dir=books[id][1].replace('index.html',''),integrated=path.includes('/'+dir)
const root=new URL('../'.repeat(dir.split('/').length-1),location.href)
const mono=path.includes('/mono/courses/')
const host=document.createElement('div')
host.id='math-path'
host.style.cssText='display:block;position:relative;width:100%;flex:none;grid-column:1/-1'
const shadow=host.attachShadow({mode:'open'})
shadow.innerHTML=`<style>
:host{display:block;background:transparent;color:inherit}
*{box-sizing:border-box}
.box{margin:auto;max-width:1220px;font:15px/1.55 system-ui,"Microsoft YaHei",sans-serif;color:inherit;padding:0 12px;border-bottom:1px solid currentColor}
.row{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:44px}
a,button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;text-align:left;cursor:pointer;color:inherit;text-decoration:none;background:none;padding:0;border:0;font:inherit}
a:hover,button:hover{text-decoration:underline;text-underline-offset:3px}
button{white-space:nowrap}
a:focus-visible,button:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
[hidden]{display:none!important}
#label{font-weight:600;text-align:right;overflow-wrap:anywhere}
#panel{padding-bottom:8px}
#links{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#links a{border:1px solid currentColor;border-radius:5px;padding:5px;text-align:center}
#return{font-weight:bold;text-decoration:underline;text-underline-offset:4px}
@media(max-width:640px){#links{grid-template-columns:repeat(2,minmax(0,1fr))}.box{font-size:14px}#label{font-size:13px}}
</style><div class="box" role="navigation" aria-label="数谱跨册导航"><div class="row"><button id="toggle" type="button" aria-controls="panel" aria-expanded="false">数谱四册 ⌄</button><span id="label"></span></div><a id="return" hidden></a><div id="panel" hidden><div id="links"></div></div></div>`
const find=s=>shadow.querySelector(s),button=find('#toggle'),panel=find('#panel'),back=find('#return')
const key='zhilin.math.path.'+(mono?'ink.':'original.')+id
const filename=path.split('/').pop()
const validFile=f=>/^(?:index|[A-H](?:\d\d)?)\.html$/.test(f)
const params=new URLSearchParams(location.search)
const source=params.get('mathFrom')
const file=params.get('mathPage')
const fragment=params.get('mathPart')||''
const label=(book,f,hash)=>{
 let code=book==='shu'?f.replace('.html','').replace(/^index$/,''):book==='P04'?(hash.match(/^#lesson\/(\d{1,2})/)?.[1]||''):(hash.match(/^#([A-Z]\d\d)/)?.[1]||'')
 return books[book][0]+' · '+(book==='shu'?'shu':book)+(code?'/'+code.padStart(book==='P04'?2:1,'0'):'')
}
function save(){
 try{sessionStorage.setItem(key,JSON.stringify({page:filename,hash:location.hash,y:window.scrollY}))}catch{}
}
function update(){
 find('#label').textContent=label(id,filename,location.hash)
 if(!integrated){button.hidden=true;return}
 find('#links').replaceChildren()
 for(const [other,[title,dest,sample]] of Object.entries(books)){
  const link=document.createElement('a')
  link.dataset.book=other
  link.textContent=title+(id===other?' · 目录':' ↗')
  const url=new URL(dest,root)
  if(other!==id){
   const [f,hash]=sample.split('#')
   url.pathname=url.pathname.replace(/index\.html$/,f)
   if(hash)url.hash=hash
   url.searchParams.set('mathFrom',id)
   url.searchParams.set('mathPage',filename)
   url.searchParams.set('mathPart',location.hash)
  }
  link.href=url.href
  link.addEventListener('click',()=>{close();save()})
  find('#links').append(link)
 }
 if(Object.hasOwn(books,source)&&source!==id&&validFile(file)&&(!fragment||fragment.startsWith('#'))){
  const url=new URL(books[source][1],root)
  if(source==='shu')url.pathname=url.pathname.replace(/index\.html$/,file)
  url.hash=fragment
  back.href=url.href;back.textContent='← 返回 '+label(source,file,fragment);back.hidden=false
 }
}
function close(){panel.hidden=true;button.setAttribute('aria-expanded','false');button.textContent='数谱四册 ⌄'}
button.onclick=()=>{
 if(!panel.hidden){close();return}
 panel.hidden=false;button.setAttribute('aria-expanded','true');button.textContent='收起四册 ⌃'
}
shadow.addEventListener('keydown',event=>{if(event.key==='Escape'){close();button.focus()}})
const ink=document.getElementById('inkbar')
if(ink)ink.after(host);else document.body.prepend(host)
update()
window.addEventListener('hashchange',()=>{close();update()})
window.addEventListener('pagehide',save)
window.addEventListener('pageshow',event=>{
 if(!integrated||event.persisted)return
 let state
 try{state=JSON.parse(sessionStorage.getItem(key));sessionStorage.removeItem(key)}catch{}
 if(!state||source||state.page!==filename||state.hash!==location.hash||!Number.isFinite(state.y))return
 const href=location.href
 document.fonts.ready.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(href===location.href)window.scrollTo({top:state.y,behavior:'instant'})
 })))
})
})()
