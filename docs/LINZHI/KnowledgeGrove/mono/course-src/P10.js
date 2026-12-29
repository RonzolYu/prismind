(() => {
 const mast=document.getElementById('mast');
 const brand=()=>{
   const name=mast.querySelector('.brand b');
   if(name&&name.textContent==='知林')name.textContent='家庭料理';
 };
 new MutationObserver(brand).observe(mast,{childList:true});
 brand();
})();
