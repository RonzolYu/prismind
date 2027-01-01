// 公开版艺谱的附加部分：练耳房、课内练习和例图。阅读器先渲染课文，本文件再补入。
(()=>{
'use strict';
const main=document.querySelector('main'),key='prismind.ear.v1';
let store={},off=null;
try{store=JSON.parse(localStorage.getItem(key))||{}}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(store))}catch{}};
function room(sub){
 document.title='练耳房 · 艺谱 · 知谱';
 main.innerHTML='<div class="legend"><span>视唱练耳</span><a href="#map">目录</a></div><h1>练耳房</h1><p class="lead">先听，再选，最后对照谱面。视唱可以只看谱，也可以开麦核对音高。</p><div id="ear"></div>';
 return EarRoom.mount(main.querySelector('#ear'),{store,save,sub,home:'#ear',go:to=>{location.hash='ear'+(to?'/'+to:'')}});
}
function lesson(id){
 const art=window.ArtNotes?.node(id,'art/');
 if(art)(main.querySelector('section:not(.test)')||main.querySelector('.lead')).after(art);
 const box=EarRoom.lesson(id,{store,save,home:'#ear'});
 if(!box)return null;
 const title=[...main.querySelectorAll('h2')].find(h=>h.textContent==='随堂练习');
 title.before(box);
 return ()=>box.close_();
}
function show(){
 off?.();off=null;
 const ear=location.hash.match(/^#ear(?:\/([\w.]+))?$/),course=location.hash.match(/^#course\/(\w+)$/);
 if(ear)off=room(ear[1]||'');
 else if(course&&main.querySelector('.lead'))off=lesson(course[1]);
 else main.querySelector('form[role=search]')?.insertAdjacentHTML('beforebegin','<p class="hint" id="ear-entry"><a href="#ear">练耳房</a>　听音、听旋律、听和声、视唱与打拍</p>');
}
addEventListener('hashchange',show);show();
})();
