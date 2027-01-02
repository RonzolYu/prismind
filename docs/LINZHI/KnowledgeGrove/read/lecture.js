"use strict";
(() => {
  const $ = selector=>document.querySelector(selector);
  const book=JSON.parse($('#volume').textContent);
  const {lessons}=book;
  const main=$('#main'), contents=$('#contents'), outline=$('#outline'), drawer=$('#drawer');
  const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const code=id=>'#'+encodeURIComponent(id);
  const num=n=>String(n+1).padStart(2,'0');
  const each=(rows,fn)=>rows.map(fn).join('');
  const groups=new Map();
  for(const l of lessons){
    if(!groups.has(l.module))groups.set(l.module,[]);
    groups.get(l.module).push(l);
  }
  const dollars=['P02','P03'].includes(book.id);
  function math(el){
    if(!window.katex)return;
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(!node.parentElement.closest('pre,code')&&(/\\[([]/.test(node.data)||dollars&&node.data.includes('$')))nodes.push(node);
    }
    const delimiter=dollars?/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]|(\$\$?)([^$]+?)\3/g:/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
    for(const node of nodes){
      let cursor=0;
      const next=document.createDocumentFragment();
      for(const match of node.data.matchAll(delimiter)){
        const formula=match[1]??match[2]??match[4];
        const display=match[2]!=null||match[3]==='$$';
        const box=document.createElement('span');
        box.className=display?'equation':'inlineeq';
        katex.render(formula,box,{displayMode:display,macros:{...book.macros},strict:'ignore',trust:false,throwOnError:false});
        next.append(node.data.slice(cursor,match.index),box);
        cursor=match.index+match[0].length;
      }
      if(cursor){
        next.append(node.data.slice(cursor));
        node.replaceWith(next);
      }
    }
  }
  function index(l){
    const language=book.id==='yu';
    const chapter=([id,rows],i)=>'<details name="volumes"'+(id===l.module?' open':'')+'><summary><span>'+
      esc(language?num(i):id)+'</span>'+esc(rows[0].group)+'</summary>'+
      each(rows,item=>'<a href="'+code(item.id)+'"'+(item===l?' aria-current="page"':'')+'><span>'+
        esc(language?item.id.split(' ').pop():item.id)+'</span> '+esc(item.title)+'</a>')+'</details>';
    contents.innerHTML='<h2>全书目录<small>'+lessons.length+' 篇</small></h2>'+each([...groups],chapter);
    outline.innerHTML='<h2>本课导航</h2>'+each(l.sections,([title],i)=>
      '<a data-section="s'+i+'" href="'+code(l.id)+'/s'+i+'"><span>'+num(i)+'</span><div>'+esc(title)+'</div></a>');
    const personal=document.createElement('p');
    personal.className='shelfLinks';
    personal.innerHTML='<a href="../index.html#saved">我的收藏</a><a href="../index.html#recent">最近访问</a>';
    outline.append(personal);
    math(outline);
    lookup();
    const active=contents.querySelector('[aria-current]'),rail=contents.parentElement;
    rail.scrollTop=Math.max(0,active.offsetTop+active.offsetHeight+6-rail.clientHeight);
  }
  // 本册查找。匹配课号、标题和正文，清空后回到全书目录。
  let word='';
  const fold=text=>String(text).toLowerCase().replace(/\s+/g,'');
  const plain=l=>l.text??=fold([l.id,l.title,l.group,l.lead,...l.sections.flat()].join(' ').replace(/<[^>]+>/g,''));
  function lookup(){
    const box=document.createElement('input');
    box.type='search';
    box.className='lookup';
    box.value=word;
    box.placeholder='查找课号、标题或正文';
    box.setAttribute('aria-label','在'+book.title+'中查找');
    const hits=document.createElement('div');
    hits.className='hits';
    hits.setAttribute('role','status');
    const groups=[...contents.querySelectorAll('details')];
    function update(){
      word=box.value;
      const key=fold(word);
      for(const el of groups)el.hidden=!!key;
      hits.hidden=!key;
      if(!key){hits.replaceChildren();return}
      const found=lessons.filter(l=>plain(l).includes(key)).sort((a,b)=>fold(b.id+b.title).includes(key)-fold(a.id+a.title).includes(key));
      hits.innerHTML='<p>'+(found.length?found.length+' 篇提到“'+esc(word.trim())+'”':'没有匹配的讲义，换个短一点的词试试')+'</p>'+
        each(found.slice(0,40),l=>'<a href="'+code(l.id)+'"><span>'+esc(l.id.split(' ').pop())+'</span> '+esc(l.title)+'</a>');
    }
    box.oninput=update;
    box.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Enter')hits.querySelector('a')?.click();
      if(e.key==='Escape'&&box.value){e.preventDefault();box.value='';update()}
    };
    contents.querySelector('h2').after(box,hits);
    update();
  }
  // 收藏和最近访问与总谱共用一份本机记录。
  const storage='knowledgeGrove.a10.prismind.v1';
  function shelf(){
    try{
      const data=JSON.parse(localStorage.getItem(storage))||{};
      const list=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'):[];
      return {...data,saved:list(data.saved),recent:list(data.recent)};
    }catch{return {saved:[],recent:[]}}
  }
  function keep(data){
    try{localStorage.setItem(storage,JSON.stringify(data));return true}catch{return false}
  }
  function bookmark(l){
    const uid=book.id+'/'+l.id,mark=document.createElement('button');
    mark.type='button';
    mark.className='keep';
    const show=()=>{
      const on=shelf().saved.includes(uid);
      mark.setAttribute('aria-pressed',String(on));
      mark.textContent=on?'已收藏':'收藏';
    };
    mark.onclick=()=>{
      const data=shelf(),on=data.saved.includes(uid);
      data.saved=on?data.saved.filter(x=>x!==uid):[uid,...data.saved];
      if(keep(data))show();else mark.textContent='浏览器未启用存储';
    };
    show();
    main.querySelector('.eyebrow').append(mark);
    const data=shelf();
    data.recent=[uid,...data.recent.filter(x=>x.split('/')[0]!==book.id)].slice(0,40);
    keep(data);
  }
  function pager(id,item,label){
    const turn=$('#'+id);
    turn.hidden=!item;
    if(!item){turn.removeAttribute('href');return ''}
    turn.href=code(item.id);
    turn.title=item.id+' '+item.title;
    return '<a href="'+turn.hash+'"><span>'+label+'　'+esc(item.id)+'</span><b>'+esc(item.title)+'</b></a>';
  }
  function render(l){
    document.title=l.id+'　'+l.title+' · '+book.title+' · '+book.series+' · 知谱 Prismind';
    $('#original').href=l.url;
    $('#returnShelf').href='../index.html#books/'+(l.shelf?l.shelf.split('/'):[book.slug,book.id,l.module]).map(encodeURIComponent).join('/');
    index(l);
    const position=lessons.indexOf(l);
    const eyebrow=book.id==='yu'?'语言学习':l.group;
    main.innerHTML='<article aria-labelledby="headline"><div class="chapter" data-module="'+esc(l.module)+'">'+
      '<div class="eyebrow"><b class="number">'+esc(l.id)+'</b><span>'+esc(eyebrow)+'</span></div>'+
      '<h1 id="headline">'+esc(l.title)+'</h1><img class="plate" src="../mono/art/folio-'+book.art+'.svg" alt=""></div>'+
      (l.lead?'<p class="question">'+esc(l.lead)+'</p>':'')+
      each(l.sections,([title,html],i)=>'<h2 id="s'+i+'"><span class="number">'+num(i)+'</span><span>'+esc(title)+'</span></h2>'+html)+
      '</article><nav class="pager" aria-label="相邻课程">'+pager('previous',lessons[position-1],'上一篇')+
        pager('next',lessons[position+1],'下一篇')+'</nav>';
    bookmark(l);
    for(const a of main.querySelectorAll('a[href^="https://"]')){a.target='_blank';a.rel='noopener'}
    math(main);
    for(const table of main.querySelectorAll('table')){
      const viewport=document.createElement('div');
      viewport.className='tableScroll';
      viewport.tabIndex=0;
      table.replaceWith(viewport);
      viewport.append(table);
    }
    fit();
  }
  function fit(){
    const list=[...main.querySelectorAll('.inlineeq')];
    const overflow=list.map(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2);
    list.forEach((el,i)=>el.classList.toggle('scrollEq',!!overflow[i]));
  }
  function highlight(){
    const headings=main.querySelectorAll('h2[id]');
    let id=headings[0].id;
    for(const h of headings)if(h.getBoundingClientRect().top<135)id=h.id;
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)id=headings[headings.length-1].id;
    for(const a of outline.querySelectorAll('a')){
      if(a.dataset.section===id)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  function restore(){
    $('.left').append(contents);
    $('.right').append(outline);
  }
  function dismiss(){
    if(drawer.open){drawer.close();restore()}
  }
  for(const button of document.querySelectorAll('[data-nav]')){
    button.onclick=()=>{
      const panel=$('#'+button.dataset.nav);
      drawer.append(panel);
      drawer.setAttribute('aria-label',panel.getAttribute('aria-label'));
      drawer.showModal();
      drawer.scrollTop=0;
      panel.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
    };
  }
  drawer.onclose=()=>{if(!drawer.open)restore()};
  drawer.onclick=e=>{if(e.target.closest('a')||(e.target===drawer&&e.clientX>drawer.clientWidth))dismiss()};
  let current;
  function route(){
    let [id,section]=location.hash.slice(1).split('/');
    try{id=decodeURIComponent(id)}catch{}
    // 已迁到别册的旧讲义地址。
    if(Object.hasOwn(book.moved||{},id)){location.replace(book.moved[id]);return}
    const l=(id==='main'?current:lessons.find(item=>item.id===id))||lessons[0];
    dismiss();
    if(l!==current){
      current=l;
      render(l);
      main.focus({preventScroll:true});
    }
    const anchor=/^s\d+$/.test(section)&&document.getElementById(section);
    if(anchor)anchor.scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
    highlight();
  }
  $('#book').textContent=book.title;
  window.addEventListener('hashchange',route);
  window.addEventListener('scroll',highlight,{passive:true});
  window.addEventListener('resize',()=>{fit();highlight()});
  main.addEventListener('toggle',()=>{fit();highlight()},true);
  document.addEventListener('click',e=>{if(e.target.closest('a')?.getAttribute('href')===location.hash)route()});
  route();
  document.fonts.ready.then(fit);
})();
