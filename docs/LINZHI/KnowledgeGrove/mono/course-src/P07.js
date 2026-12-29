(() => {
 const main=document.getElementById('main');
 const label=()=>{
   const node=main.querySelector('.heroText .over');
   if(!node)return;
   for(const n of node.childNodes) if(n.nodeType===3&&n.data.includes('知林系列课程')) n.data=n.data.replace('知林系列课程','非言语沟通');
 };
 new MutationObserver(label).observe(main,{childList:true});
 label();
})();
