/* Synchronous in <head>. The first paint follows the saved choice, falling back to winter night. */
(() => {
  "use strict";
  const html = document.documentElement, key = "prismind.theme.v1";
  let sessionOnly = false;
  function read(){
    try { return localStorage.getItem(key)==="light" ? "light" : "dark"; }
    catch { return html.dataset.theme==="light" ? "light" : "dark"; }
  }
  function apply(mode){
    const dark = mode==="dark";
    html.dataset.theme = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if(meta) meta.content = dark ? "#101b27" : "#f7fbfc";
    document.querySelectorAll("img.brandSign").forEach(img=>{
      const path=img.getAttribute("src");
      const file=path.replace(/prismind(?:-day)?\.svg$/, dark ? "prismind.svg" : "prismind-day.svg");
      if(path!==file) img.setAttribute("src",file);
    });
    const action = dark ? "切换到浅色模式" : "切换到深色模式";
    document.querySelectorAll("[data-theme-toggle]").forEach(btn=>{
      btn.title=action;
      btn.setAttribute("aria-label",action);
      btn.dataset.mode=mode;
    });
  }
  apply(read());
  document.addEventListener("DOMContentLoaded",()=>apply(html.dataset.theme));
  document.addEventListener("click",event=>{
    const node=event.target.closest?.("[data-theme-toggle]");
    if(!node) return;
    const mode=html.dataset.theme==="dark"?"light":"dark";
    apply(mode);
    try {localStorage.setItem(key,mode);sessionOnly=false;}
    catch {sessionOnly=true;}
  });
  addEventListener("pageshow",e=>{ if(e.persisted&&!sessionOnly)apply(read()) });
  addEventListener("storage",e=>{if(e.key===key||e.key===null)apply(read())});
})();
