/* 知谱树：中心向左、上、右、下分出四个领域，默认展开到谱，点击后再到分册、大类和课。
   左右两侧一层一列向外排。上下两侧的谱横排，它的下级写成缩进的短列。数目和名称都取自目录数据。 */
window.KnowledgeTree=(()=>{
  'use strict';
  const P=window.PORTAL;
  if(!P)return null;
  const GROUPS=[['society','人文社会','lineage','left'],['art','语言艺术','score','up'],['science','数理科学','quantum','right'],['life','生活实践','recipes','down']];
  const schools=new Map(P.schools.map(s=>[s.id,s])),lessons=new Map(),bySchool=new Map();
  for(const l of P.lessons){
    lessons.set(l.school+'/'+l.code,l);
    if(!bySchool.has(l.school))bySchool.set(l.school,[]);
    bySchool.get(l.school).push(l);
  }
  const count=rows=>{const plan=rows.filter(l=>l.plan).length;return plan===rows.length?plan+' 篇':rows.length-plan+' 课'};
  const nodes=new Map();
  function add(parent,kind,key,name,more={}){
    const n={kind,key,name,parent,kids:[],side:parent?.side,level:parent?parent.level+1:0,...more};
    parent?.kids.push(n);nodes.set(key,n);return n;
  }
  const root=add(null,'root','root','知谱');
  let volumes=0;
  const units=(owner,list)=>list.forEach(([name,rows],i)=>{
    const unit=add(owner,'unit',owner.key+'/'+i,name.replace(/^\S+ · (?=\d\d )/,''),{note:count(rows),href:owner.href});
    for(const l of rows)add(unit,'lesson',unit.key+'/'+l.code,l.title,{note:l.code.split(' ').pop(),href:'#'+encodeURIComponent(l.school+'/'+l.code).replace(/%2F/g,'/')});
  });
  const modules=id=>{const m=new Map();for(const l of bySchool.get(id)||[])m.set(l.module,[...m.get(l.module)||[],l]);return [...m]};
  for(const [id,name,art,side] of GROUPS){
    const domain=add(root,'domain',id,name,{art,side});
    for(const [title,en,,ids,group] of P.spectra){
      if(group!==id)continue;
      const shelf=(P.volumes||[]).filter(v=>v.spectrum===en);
      const books=shelf.length?shelf.map(v=>v.units
        ?{name:v.name,href:'#'+v.id,units:v.units.map(u=>[u.name,u.rows.map(x=>lessons.get(x))])}
        :{name:schools.get(v.school).name,href:'#'+v.school,units:modules(v.school)})
        :ids.map(x=>({name:schools.get(x).name,href:'#'+x,units:modules(x)}));
      const all=books.flatMap(b=>b.units.flatMap(u=>u[1])),single=books.length===1;
      volumes+=books.length;
      const spec=add(domain,'spectrum',en,title,{en,art:'folio-'+ids[0],href:'#'+en.toLowerCase(),note:(single?'':books.length+' 册 · ')+count(all)});
      if(single)units(spec,books[0].units);
      else books.forEach((b,i)=>units(add(spec,'volume',en+'/'+i,b.name.replace(/^.谱 · /,''),{note:count(b.units.flatMap(u=>u[1])),href:b.href}),b.units));
    }
    domain.note=domain.kids.length+' 谱';
  }

  const SVG='http://www.w3.org/2000/svg',el=(tag,cls='',text='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let view,stem,field,wires,crumbs,portal,origin=null,boxes=new Map(),frame=0,path=[];
  const folded=new Set(),made=new Map();
  const isOpen=n=>n.kind==='root'||(n.kind==='domain'?!folded.has(n):path.includes(n));

  function draw(n){
    if(made.has(n))return made.get(n);
    const leaf=n.kind==='lesson',e=el(leaf?'a':'button','knot');
    e.dataset.kind=n.kind;e.dataset.key=n.key;if(n.side)e.dataset.side=n.side;
    if(leaf){e.href=portal+n.href;e.target='_blank';e.rel='noopener'}else e.type='button';
    if(n.kind==='root'){
      const img=el('img','ink');img.src='mono/art/signature.svg';img.alt='';
      e.append(img,el('strong','',n.name));e.title='收回到默认的样子';
    }else{
      if(n.art){const img=el('img','ink');img.src='mono/art/'+n.art+'.svg';img.alt='';e.append(img)}
      const words=el('span'),title=el('strong','',n.name);
      if(n.en){const small=el('em','',n.en);small.lang='en';title.append(small)}
      words.append(title,el('small','',n.note));e.append(words);
      if(!n.art)e.title=n.name;
    }
    if(!leaf)e.onclick=()=>toggle(n);
    made.set(n,e);return e;
  }
  function seen(){
    const out=[],walk=n=>{out.push(n);if(isOpen(n))n.kids.forEach(walk)};
    walk(root);return out;
  }

  // 排版：返回每个节点相对中心的位置
  function arrange(list){
    const size=new Map(list.map(n=>{const e=made.get(n);return [n,{w:e.offsetWidth,h:e.offsetHeight}]}));
    const at=new Map(),put=(n,x,y)=>at.set(n,{x,y,...size.get(n)});
    const half=view.clientWidth/2-18,small=view.dataset.small!==undefined;
    const base=size.get(root);put(root,-base.w/2,-base.h/2);
    const gap={domain:12,spectrum:small?12:16,volume:5,unit:5,lesson:4};
    const wide=(ns,key='w')=>Math.max(0,...ns.map(n=>size.get(n)[key]));
    const stack=ns=>ns.reduce((t,n)=>t+size.get(n).h+gap[n.kind],0);
    const sides={};for(const d of root.kids)sides[d.side]=d;
    let reach=0;
    for(const [side,s] of [['left',-1],['right',1]]){
      const d=sides[side],kids=isOpen(d)?d.kids:[];
      const spare=(half-base.w/2-size.get(d).w-(wide(d.kids.filter(k=>size.has(k)))||60))/2;
      const g1=Math.max(8,Math.min(92,spare)),g2=Math.max(8,Math.min(104,spare));
      const columns=[];
      const collect=(n,i)=>{(columns[i]??=[]).push(n);if(isOpen(n))n.kids.forEach(k=>collect(k,i+1))};
      collect(d,0);
      const edge=[base.w/2+g1];
      columns.forEach((c,i)=>{edge[i+1]=edge[i]+wide(c)+(i?small?34:46:g2)});
      // 一次只展开一条路径，每列只有一组同级，所以各列以上级为中心排开，已有的谱不用挪动
      const set=(n,i,y)=>{
        const {w,h}=size.get(n);
        put(n,s>0?edge[i]:-edge[i]-w,y-h/2);
        at.get(n).rest=wide(columns[i])-w;  // 同列最长的名称比它多出的一段
        if(!isOpen(n))return;
        const all=stack(n.kids);let top=y-all/2;
        for(const k of n.kids){const t=size.get(k).h+gap[k.kind];set(k,i+1,top+t/2);top+=t}
      };
      set(d,0,0);
      if(kids.length)reach=Math.max(reach,stack(kids)/2);
    }
    for(const [side,s] of [['up',-1],['down',1]]){
      const d=sides[side],{w,h}=size.get(d),inner=base.h/2+(small?24:32);
      put(d,-w/2,s>0?inner:-inner-h);
      if(!isOpen(d))continue;
      const start=Math.max(inner+h+(small?34:42),reach+(small?16:22));
      const rows=(n,depth,out)=>{if(isOpen(n))for(const k of n.kids){out.push([k,depth]);rows(k,depth+1,out)}return out};
      const pitch=wide(d.kids)+(small?10:38);
      d.kids.forEach((k,i)=>{
        const cx=(i-(d.kids.length-1)/2)*pitch,own=size.get(k),block=rows(k,0,[]);
        put(k,cx-own.w/2,s>0?start:-start-own.h);
        let y=s>0?start+own.h+14:-start-own.h-14-stack(block.map(x=>x[0]));
        for(const [n,deep] of block){put(n,cx+20+deep*24,y);y+=size.get(n).h+gap[n.kind]}
      });
    }
    return at;
  }
  // 连线随节点一起移动，所以由当前位置即时算出
  function wire(n,at){
    const p=at.get(n.parent),c=at.get(n),f=v=>v.toFixed(1),side=n.side;
    const py=p.y+p.h/2,cy=c.y+c.h/2,px=p.x+p.w/2,cx=c.x+c.w/2;
    if(side==='left'||side==='right'){
      const s=side==='left'?-1:1,x0=px+s*(p.w/2+3),x=x0+s*(p.rest||0),x1=cx-s*(c.w/2+4),m=(x+x1)/2;
      return `M${f(x0)} ${f(py)}H${f(x)}C${f(m)} ${f(py)} ${f(m)} ${f(cy)} ${f(x1)} ${f(cy)}`;
    }
    const s=side==='up'?-1:1;
    if(n.kind==='domain'||n.kind==='spectrum'){
      const y0=py+s*(p.h/2+3),y1=cy-s*(c.h/2+4),m=(y0+y1)/2;
      return `M${f(px)} ${f(y0)}C${f(px)} ${f(m)} ${f(cx)} ${f(m)} ${f(cx)} ${f(y1)}`;
    }
    const first=n.parent.kind==='spectrum',x=first?px:p.x+9,t=first?s:1,y0=py+t*(p.h/2+2),r=Math.min(7,Math.abs(cy-y0));
    return `M${f(x)} ${f(y0)}V${f(cy-t*r)}Q${f(x)} ${f(cy)} ${f(x+r)} ${f(cy)}H${f(c.x-3)}`;
  }
  function paint(list,at,fresh,t){
    for(const n of list){
      const e=made.get(n),b=at.get(n);
      e.style.transform=`translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`;
      e.style.opacity=fresh.has(n)?t:1;
    }
    wires.replaceChildren(...list.filter(n=>n.parent).map(n=>{
      const line=document.createElementNS(SVG,'path');
      line.setAttribute('d',wire(n,at));line.setAttribute('class',n.kind+(path.includes(n)?' on':''));
      if(fresh.has(n))line.setAttribute('opacity',t);
      return line;
    }));
  }
  function update(focus,still){
    const list=seen(),want=new Set(list.map(draw));
    for(const e of [...stem.querySelectorAll('.knot')])if(!want.has(e))e.remove();
    // 只移动次序不对的节点，免得当前按钮失去焦点
    let last=wires;
    for(const n of list){const e=made.get(n);if(last.nextSibling!==e)last.after(e);last=e}
    for(const n of list){const e=made.get(n);if(n.kind!=='lesson'&&n.kind!=='root')e.setAttribute('aria-expanded',String(isOpen(n)));e.toggleAttribute('data-on',path.includes(n))}
    const next=arrange(list),all=[...next.values()],pad=18,width=view.clientWidth;
    const left=Math.max(...all.map(b=>-b.x))+pad,right=Math.max(...all.map(b=>b.x+b.w))+pad;
    const top=Math.max(...all.map(b=>-b.y))+pad,bottom=Math.max(...all.map(b=>b.y+b.h))+pad;
    const w=Math.max(width,left+right),x=Math.min(Math.max(left,width/2),w-right),before=origin,old=view.scrollLeft;
    field.style.width=w+'px';field.style.height=top+bottom+'px';
    stem.style.transform=`translate(${x}px,${top}px)`;
    origin={x,y:top};
    // 展开时让中心留在原处
    view.scrollLeft=before?x-(before.x-old):x-width/2;
    if(before)window.scrollBy(0,top-before.y);
    const fresh=new Set(list.filter(n=>!boxes.has(n))),from=new Map(list.map(n=>{
      if(boxes.has(n))return [n,boxes.get(n)];
      let p=n.parent;while(p&&!boxes.has(p))p=p.parent;
      const b=p?boxes.get(p):next.get(n),e=next.get(n);
      return [n,{x:b.x+b.w/2-e.w/2,y:b.y+b.h/2-e.h/2}];
    }));
    cancelAnimationFrame(frame);
    const began=performance.now(),length=still||!before||calm.matches?0:380;
    const step=now=>{
      const t=length?Math.min(1,Math.max(0,(now-began)/length)):1,k=1-(1-t)**3,at=new Map();
      for(const n of list){const a=from.get(n),b=next.get(n);at.set(n,{...b,x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k})}
      boxes=at;paint(list,at,fresh,k);
      if(t<1)frame=requestAnimationFrame(step);
    };
    step(began);
    trail();
    if(focus&&next.has(focus))reveal([focus,...isOpen(focus)?focus.kids:[]],next,length?'smooth':'auto');
  }
  // 展开后把新露出的一层移进视野，放不下时以被点的节点为准
  function reveal(ns,at,behavior){
    const b=ns.map(n=>at.get(n)),head=b[0];
    const fit=(lo,hi,a,z,near,far)=>z-a>hi-lo?(near<lo?near-lo:far>hi?far-hi:0):a<lo?a-lo:z>hi?z-hi:0;
    const x0=Math.min(...b.map(v=>v.x))+origin.x,x1=Math.max(...b.map(v=>v.x+v.w))+origin.x,sx=view.scrollLeft;
    const dx=fit(sx+14,sx+view.clientWidth-14,x0,x1,head.x+origin.x,head.x+head.w+origin.x);
    if(dx)view.scrollTo({left:sx+dx,behavior});
    const page=field.getBoundingClientRect().top+origin.y;
    const dy=fit(crumbs.offsetHeight+10,innerHeight-16,Math.min(...b.map(v=>v.y))+page,Math.max(...b.map(v=>v.y+v.h))+page,head.y+page,head.y+head.h+page);
    if(dy)window.scrollBy({top:dy,behavior});
  }
  function trail(){
    const now=path.at(-1),moved=path.length||folded.size;
    crumbs.replaceChildren();
    if(now){
      const line=el('span');
      [now.level?path[0].parent:null,...path].filter(Boolean).forEach((n,i)=>{if(i)line.append(el('i','',' / '));line.append(el(n===now?'strong':'span','',n.name))});
      const go=el('a','','打开目录 ↗');go.href=portal+now.href;go.target='_blank';go.rel='noopener';
      crumbs.append(line,go);
    }else crumbs.append(el('span','',moved?'点领域可以重新展开。':'点一个谱，看它的分册、大类和课。'));
    if(moved){const b=el('button','','全部收起');b.type='button';b.onclick=()=>toggle(root);crumbs.append(b)}
  }
  function toggle(n){
    if(n===root){path=[];folded.clear()}
    else if(n.kind==='domain'){
      if(folded.delete(n)===false){folded.add(n);if(path[0]?.parent===n)path=[]}
    }else{
      const chain=[];for(let p=n;p.kind!=='domain';p=p.parent)chain.unshift(p);
      path=path.includes(n)?chain.slice(0,-1):chain;
    }
    const key=path.at(-1)?.key;
    try{history.replaceState(null,'','#tree'+(key?'/'+key:''))}catch{}
    update(n);
  }
  function fit(){
    const small=view.clientWidth<820;
    if(small!==(view.dataset.small!==undefined)){small?view.dataset.small='':delete view.dataset.small}
  }
  return {
    domains:root.kids.length,spectra:P.spectra.length,volumes,
    mount(box,base){
      portal=base;view=box.querySelector('.view');crumbs=box.querySelector('.crumbs');
      field=el('div','field');stem=el('div','stem');wires=document.createElementNS(SVG,'svg');
      wires.setAttribute('aria-hidden','true');stem.append(wires);field.append(stem);view.replaceChildren(field);
      let width=0;
      new ResizeObserver(()=>{
        if(!view.clientWidth||view.clientWidth===width)return;
        const first=!width;width=view.clientWidth;
        if(first)return;
        fit();origin=null;update(path.at(-1),true);
      }).observe(view);
    },
    show(key){
      const n=nodes.get(key),chain=[];
      if(n&&!['root','domain','lesson'].includes(n.kind))for(let p=n;p.kind!=='domain';p=p.parent)chain.unshift(p);
      path=chain;if(chain.length)folded.delete(chain[0].parent);
      fit();origin=null;update(path.at(-1),true);
    }
  };
})();
