(() => {
  'use strict';
  function start() {
    const root=document.documentElement;
    const sync=()=>{root.dataset.theme=root.dataset.ink};
    sync();
    addEventListener('prismink',sync);
    document.getElementById('ink-switch')?.classList.add('themeSwitch');
    const picker=document.getElementById('unit-picker');
    const rows=window.PUBLIC_COURSE.rows;
    // Each chapter starts with its own course URL. Preserve every original hash.
    const firstByModule=new Map();
    for(const row of rows){
      if(firstByModule.has(row.module))continue;
      firstByModule.set(row.module,row.hash);
      picker.add(new Option(row.module,row.hash));
    }
    picker.onchange=()=>{
      if(picker.value)location.hash=picker.value;
      picker.value='';
    };
    picker.hidden=false;
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);
  else start();
})();