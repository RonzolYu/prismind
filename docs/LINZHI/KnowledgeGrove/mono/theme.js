(()=>{
  const key='prismind.theme.v1', doc=document.documentElement;
  function apply(light){
    doc.dataset.theme=light?'light':'dark';
    document.querySelector('[name="theme-color"]').content=light?'#ffffff':'#000000';
    const label=light?'切换暗色模式':'切换亮色模式';
    document.querySelectorAll('[data-theme-toggle]').forEach(btn=>{
      btn.title=label;
      btn.setAttribute('aria-label',label);
      const icon=new Image(21,21);
      icon.alt='';icon.className='ink';icon.src='mono/art/'+(light?'night':'day')+'.svg';
      btn.replaceChildren(icon);
    });
  }
  let light=false;
  try{light=localStorage.getItem(key)==='light'}catch{}
  apply(light);
  addEventListener('DOMContentLoaded',()=>apply(light));
  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-theme-toggle]'))return;
    apply(light=!light);
    try{localStorage.setItem(key,doc.dataset.theme)}catch{}
  });
  addEventListener('pageshow',()=>{try{apply(light=localStorage.getItem(key)==='light')}catch{}});
  addEventListener('storage',e=>{if(e.key===key)apply(light=e.newValue==='light')});
})();
