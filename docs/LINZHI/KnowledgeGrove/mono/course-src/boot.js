(() => {
  'use strict';
  const key='prismind.theme.v1', html=document.documentElement;
  function preference() {
    try { return localStorage.getItem(key)==='light'?'light':'dark' }
    catch { return html.dataset.ink || 'dark' }
  }
  function apply(theme) {
    const light=theme==='light';
    html.dataset.ink=light?'light':'dark';
    if(html.matches('[data-school="yan"],[data-school="article"]')) html.dataset.theme=html.dataset.ink;
    const meta=document.querySelector('meta[name="theme-color"]');
    if(meta)meta.content=light?'#ffffff':'#000000';
    const button=document.getElementById('ink-switch');
    if(button){
      button.title=light?'切换暗色模式':'切换亮色模式';
      button.setAttribute('aria-label',button.title);
    }
    dispatchEvent(new CustomEvent('prismink',{detail:html.dataset.ink}));
  }
  function set(theme){
    apply(theme);
    try {localStorage.setItem(key,html.dataset.ink)}catch{}
  }
  function toggle(){set(html.dataset.ink==='dark'?'light':'dark')}
  window.PrismInk={set,toggle};
  apply(preference());
  addEventListener('DOMContentLoaded',()=>{
    document.getElementById('ink-switch').addEventListener('click',e=>{e.stopPropagation();toggle()});
    apply(html.dataset.ink);
  });
  addEventListener('storage',e=>{if(e.key===key||e.key===null) apply(preference())});
  addEventListener('pageshow',()=>{if(html.dataset.ink!==preference())apply(preference())});
})();
/* Keep data keys and backup names untouched when a legacy page changes its title. */
(() => {
 const k=document.documentElement.dataset.school;
 const title=document.querySelector('title');
 if(!['zhi','P07','P10','shu'].includes(k)||!title)return;
 const rename=()=>{
   const text=title.textContent.replace('智林 Zhilin','码谱 Algorhythm').replace('知林 P10','食谱').replace(' · 知林',' · 心谱').replace(' · 数林',' · 数谱');
   if(title.textContent!==text)title.textContent=text;
 };
 new MutationObserver(rename).observe(title,{childList:true});
 rename();
})();
