/* 只建立内存索引。引用、语种/模块范围、知识点推荐分别保存。 */
(() => {
  "use strict";
  const P = window.PORTAL, L = window.LIBRARY;
  if (!P || !L || !window.CHAPTERS || !window.TOPICS) return;
  const fold = s => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[\s\p{P}]+/gu,"");
  const keys = q => [...new Set(q.trim().split(/\s+/).map(fold).filter(Boolean))];
  const contains = (hay, ts) => ts.every(t => hay.includes(t));
  const fields = (...parts) => parts.flat().map(fold).join("|");
  const byId = new Map();
  function add(o, type, uid) {
    Object.assign(o, {type, uid, paths:[], refs:[]});
    byId.set(uid, o);
    return o;
  }
  const schools = P.schools.map(s => add(s,"school",s.id));
  const lessons = P.lessons.map(l => {
    add(l,l.plan ? "plan":"course",l.school+"/"+l.code);
    l.s = byId.get(l.school);
    l.main = fields(l.s.legacy,l.s.spectrum,l.s.english,l.s.legacy+l.code,l.s.spectrum+l.code,l.school+l.code,l.school,l.s.short,(l.s.short||l.s.name)+l.code,l.s.name+l.code, l.code+l.title,l.title,l.s.name,l.code);
    l.full = fields(l.school==="yu"?"磨耳朵 语林听力 长音频 随听":"",l.module,l.task,l.keywords,l.summary,l.case,l.formula,l.exercise,l.extras.map(x=>x.title));
    return l;
  });
  for (const s of schools) {
    s.rows = lessons.filter(l => l.school===s.id);
    s.main = fields(s.name,s.short,s.id,s.desc,s.terms.split(" "));
  }
  const books = L.books.map(b => {
    add(b,"book",b.id);
    b.chapters = [];
    b.sids = [];
    b.main = fields(b.id,b.title,b.file,b.keywords);
    b.aliasIndex = b.aliases.map(fold);
    return b;
  });
  for (const r of L.references) {
    const b = byId.get(r.book), s = byId.get(r.school);
    const rows = s.rows.filter(l => r.scope==="language" ? l.code.startsWith(r.code+" ") :
      r.scope==="module" ? l.plan && l.code[0]===r.code : l.code===r.code);
    b.refs.push(r);
    if (!b.sids.includes(s.id)) b.sids.push(s.id);
    for (const l of rows) l.refs.push(r);
    r.rows = rows;
  }
  const chapters = window.CHAPTERS.map((c,i) => {
    add(c,"chapter","ch/"+(c.sourceIndex??i));
    c.b = byId.get(c.book);
    c.b.chapters.push(c);
    c.main = fields(c.title,c.keywords);
    return c;
  });
  for (const b of books) {
    b.formal = b.refs.some(r => r.rows.some(l => !l.plan));
    b.status = b.old ? "历史版本" : b.formal ? "已引用" : b.refs.length ? "仅研谱规划" : "待安排";
    b.extra = fields(b.category,b.subject,b.description,b.sids.map(id => byId.get(id).name),b.status);
    b.related = books.filter(other => other.current===b.id || b.current===other.id);
  }
  const topics = window.TOPICS.map(t => {
    add(t,"path","path/"+t.id);
    t.main = fields(t.title,t.keywords);
    t.full = fields(t.summary, t.steps.map(step => {
      const o = byId.get(step.book || step.school+"/"+step.code);
      step.item = o;
      o.paths.push(t);
      return o.main+"|"+step.hint;
    }));
    return t;
  });
  const works=window.ASSEMBLY.works.map(w=>{
    add(w,"work","work/"+w.id);
    w.main=fields(w.id,w.name,w.desc,w.links.map(x=>x[0]));
    return w;
  });
  const labels = {work:"建设项目",school:"学科",course:"正式课程",plan:"规划课程",book:"原始讲义",chapter:"相关章节",path:"推荐学习路径"};
  const empty = () => Object.fromEntries(Object.keys(labels).map(k=>[k,[]]));
  const languageNames = new Set(lessons.filter(l=>l.school==="yu").map(l=>fold(l.code.split(" ")[0])));
  const lessonCodes = new Set(lessons.map(l=>fold(l.code)));
  function search(query) {
    query=query.normalize("NFKC").trim().replace(/^A03[-/\s]*([A-H]\d{2})$/i,"研谱 $1")
      .replace(/^P04[-/\s]*([1-9])$/i,"P04 0$1");
    const groups = empty(), ts = keys(query);
    if (!ts.length) return groups;
    // 1.1 和 72 秒等题名数字不应解释为课号。只把独立语种名与课次合并。
    const raw = query.normalize("NFKC").trim().toLowerCase().split(/\s+/);
    const digits = raw.find(w=>/^\d{2}$/.test(w));
    const lang = ts.find(w=>languageNames.has(w));
    if (lang && digits && lessonCodes.has(lang+digits)) {
      ts.splice(ts.indexOf(lang),1);
      ts.splice(ts.indexOf(digits),1,lang+digits);
    }
    const q=ts.join(""), codes=ts.filter(t=>lessonCodes.has(t) && (lang || raw.includes(t)));
    // 完整的项目或学林编号优先，防止把 P04 的数字课号错当成其他学林的章节。
    const scoped=schools.find(s=>s.fresh && ts.includes(fold(s.id)));
    const exact=codes.length>0, codeHit=new Set(), fromSchool=new Set();
    const put = (o,score,why="") => groups[o.type].push({o,score,why});
    const via = (o,txt) => o.paths.find(t => contains(txt+"|"+t.main,ts));
    for (const w of works) if(contains(w.main,ts)) put(w,fold(w.id)===q?130:80);
    for (const l of lessons) {
      if (exact && !codes.every(t => fold(l.code)===t)) continue;
      if (scoped && l.s !== scoped) continue;
      const path = via(l,l.main);
      if (contains(l.main,ts)) {
        const direct = [l.code,l.school+l.code,(l.s.short||l.s.name)+l.code,l.s.name+l.code,l.title].some(v => fold(v)===q);
        put(l, direct?130:fold(l.title).includes(q)?115:100);
      } else if (contains(l.main+"|"+l.full,ts)) {
        const word=l.keywords?.find(k=>ts.some(t=>fold(k).includes(t)));
        const why=contains(l.main+"|"+fold(l.module),ts) ? l.module :
          word ? l.origin+" · "+word : (l.task||l.summary||l.module);
        put(l,word?88:80,why);
      } else if (path) {
        put(l,46+(fold(path.title).startsWith(q)?2:0)+(l.s.main.includes(q)?4:0),"相关路径 · "+path.title.split(" · ")[0]);
      } else continue;
      if (exact || q===fold(l.school+l.code) || q===fold((l.s.short||l.s.name)+l.code) || q===fold(l.s.name+l.code) || q===fold(l.code) || q===fold(l.title)) codeHit.add(l.uid);
      fromSchool.add(l.s.id);
    }
    for (const s of schools) {
      if (contains(s.main,ts)) put(s,fold(s.name)===q ? 130:100);
      else if (fromSchool.has(s.id)) put(s,55);
    }
    const bestChapter = new Map();
    if (!exact) for (const c of chapters) {
      if (!ts.some(t=>c.main.includes(t))) continue;
      if (!contains(c.main,ts) && !contains(c.main+"|"+c.b.main+"|"+c.b.extra,ts)) continue;
      const score = (fold(c.title)===q?125:contains(c.main,ts)?95:75) - (c.sample ? 35:0);
      put(c,score);
      if ((bestChapter.get(c.book)?.score||0)<score) bestChapter.set(c.book,{c,score});
    }
    for (const b of books) {
      const hit = b.refs.find(r => r.rows.some(l => codeHit.has(l.uid)));
      const primary = fields(b.id,b.title,b.file);
      const all = b.main+"|"+b.extra;
      let alias = b.aliasIndex.indexOf(q);
      if(alias<0) alias=b.aliasIndex.findIndex(a => contains(a+"|"+all,ts));
      const ch = bestChapter.get(b.id)?.c;
      const path = via(b,all);
      if (hit) {
        const label = hit.scope==="plan"?"规划备课":hit.scope==="language"?"语种资料":hit.scope==="module"?"模块备课":"课程引用";
        put(b,125,label+" · "+byId.get(hit.school).name+" "+hit.code+(hit.page?" · 第 "+hit.page+" 页":""));
      } else if (fold(b.id)===q || fold(b.file)===q || fold(b.title)===q) put(b,140);
      else if (alias>=0 && b.aliasIndex[alias]===q) put(b,135,"曾用名 · "+b.aliases[alias]);
      else if (contains(primary,ts)) put(b,110);
      else if (exact) continue;
      else if (contains(all,ts)) put(b,95);
      else if (alias>=0) put(b,87,"曾用名 · "+b.aliases[alias]);
      else if (ch) put(b,ch.sample?45:78,(ch.sample?"测试章节":"章节")+" · "+ch.title);
      else if (path) put(b,55+(fold(path.title).startsWith(q)?2:0),"相关路径 · "+path.title.split(" · ")[0]);
    }
    for (const p of topics) {
      if (exact && !codes.every(t=>p.steps.some(st=>fold(st.code)===t))) continue;
      if (codes.length===1 && ts.some(t=>schools.some(s=>fold(s.name)===t)) && !p.steps.some(st=>codeHit.has(st.item.uid))) continue;
      if (contains(p.main,ts)) put(p,115);
      else if (contains(p.main+"|"+p.full,ts)) put(p,75);
    }
    for (const hits of Object.values(groups)) hits.sort((a,b)=>b.score-a.score || Number(!!a.o.old)-Number(!!b.o.old));
    return groups;
  }
  window.Grove = {byId, works, schools, lessons, books, chapters, topics, labels, search, fold, empty,
    share:P.edition==="share"};
})();


function setupListening({node,button,heading,muted,link,open,changeTab,results,body,foot,sheet,byId}) {
  const {site,offline,tracks,stats}=window.LISTENING;
  const yu=byId.get("yu");
  const clips=new Map();
  for(const t of tracks) for(const chapter of t.chapters) clips.set(chapter.uid,{t,chapter});
  const action=(label,url,css)=>link(label,url,yu,css);
  const toHub=()=>{
    if(sheet.open)sheet.close();
    changeTab("listen");
  };
  function intro(){
    const item=node("div","listenIntro");
    const info=node("div");
    info.append(node("strong","","语谱 · 磨耳朵"),muted(tracks.length+" 门语言，共 "+clips.size+" 课。选择一课，练习听辨对话和课文。"));
    item.append(info,action("打开播放器 ↗",site,"go"));
    return item;
  }
  function render(){
    const hub=node("section","block");
    hub.id="listenHub";
    hub.append(intro(),heading("按语言收听",tracks.length+" 册"));
    for(const t of tracks){
      const line=node("div","languageLine");
      line.dataset.lang=t.code;
      const info=node("div","trackInfo");
      info.append(node("b","",t.language),muted(t.chapters.length+" 课"));
      const list=button("选课试听",()=>open({type:"album",title:t.language+" · 选课试听",track:t}),"minor chapters");
      const actions=node("div","trackButtons");
      actions.append(list,action("单语连听 ↗",t.site,"minor player"));
      line.append(node("span","langCode",t.code.toUpperCase()),info,actions);
      hub.append(line);
    }
    hub.append(muted("古典拉丁语、波斯语和粤语提供文字课程和练习，可在语谱中学习。"));
    results.append(hub);
    return tracks.length;
  }
  function album(o) {
    const t=o.track;
    let current=null;
    for(const ch of t.chapters){
      if(ch.unit!==current){
        current=ch.unit;
        body.append(node("h3","","第 "+current+" 单元"));
      }
      const entry=byId.get(ch.uid);
      const line=button("",()=>open(entry),"chapterLine");
      line.append(node("span","",entry.code.split(" ").pop()),node("b","",entry.title),node("small","","选课 →"));
      body.append(line);
    }
    foot.append(action("单语连听 ↗",t.site,"minor"));
  }
  function clip(o){
    const item=clips.get(o.uid);
    if(!item) return;
    const code=Number(o.code.split(" ").pop());
    foot.append(link("听这一课 ↗",item.t.site+"&lesson="+code,o,"minor"));
  }
  return {render,album,clip,intro,stop(){},toHub,available:o=>clips.has(o.uid)};
}

/* 首屏图的坐标轴、图例与计算依据见 index.html 及弹窗「公式」。 */
(() => {
  const el=id=>document.getElementById(id), f=el("time");
  if(!f) return;
  const temp=(x,t)=>Math.exp(-t)*Math.sin(Math.PI*x)+.42*Math.exp(-9*t)*Math.sin(3*Math.PI*x);
  function plot(path,t){
    const points=[];
    for(let i=0;i<=240;i++){
      points.push((i?"L":"M")+(38+2*i)+" "+(179-136*temp(i/240,t)).toFixed(2));
    }
    path.setAttribute("d",points.join(""));
  }
  const lines=Array.from({length:6},()=>{
    const p=document.createElementNS("http://www.w3.org/2000/svg","path");
    el("heatTrace").append(p);return p;
  });
  function render(){
    const t=Number(f.value),v=temp(.5,t);
    for (const [i,p] of lines.entries())plot(p,t*((i+1)/7)**1.8);
    plot(el("currentCurve"),t);
    el("reading").setAttribute("cy",179-136*v);
    el("timeValue").value=t.toFixed(2);
    f.setAttribute("aria-valuetext","时间 "+t.toFixed(2)+"，中点温差 "+v.toFixed(3));
    el("heatReadout").textContent="中点温差 "+v.toFixed(3);
  }
  plot(el("initialCurve"),0);
  f.oninput=render;render();
})();

(() => {
  "use strict";
  if (!window.Grove) return;
  const {byId, schools, lessons, books, chapters, topics, labels, search, share} = Grove;
  const $ = (sel, el=document) => el.querySelector(sel);
  const $$ = (sel, el=document) => Array.from(el.querySelectorAll(sel));
  const query=$("#query"), sheet=$("#sheet"), body=$(".sheet-contents"), foot=$(".sheet-foot");
  const results=$("#results"), cards=$("#directory"), empty=$(".empty");
  const node=(tag,cls="",text="")=>{
    const el=document.createElement(tag);
    if (cls) el.className=cls;
    if (text) el.textContent=text;
    return el;
  };
  function button(text,fn,cls="textBtn") {
    const b=node("button",cls,text);
    b.type="button";
    b.onclick=fn;
    return b;
  }
  function svg(name) {
    const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
    const use=document.createElementNS(icon.namespaceURI,"use");
    use.setAttribute("href","#"+name);
    icon.append(use);
    icon.setAttribute("aria-hidden","true");
    return icon;
  }
  const title=o=>o.title||o.name;
  const muted=t=>node("p","sub",t);
  const meta=(...args)=>args.filter(Boolean).join(" · ");
  const pages=b=>b.pages?b.pages+" 页":"页数待完善";
  const level=b=>b.difficulty ? b.difficulty+(b.sampleLevel?"（测试）":""):"待完善";
  const storage="knowledgeGrove.a10."+PORTAL.edition+".v1";
  let saved=[], recent=[], layout="grid", timer, activeTab="all", category="all", kind="all";
  let shelf="全部", limits={}, stack=[], filters={};
  function toast(msg) {
    clearTimeout(timer);
    const el=$("#notice");
    (sheet.open?sheet:document.body).append(el);
    el.hidden=false;
    el.textContent=msg;
    timer=setTimeout(()=>el.hidden=true,2000);
  }
  function restore() {
    try {
      let data=JSON.parse(localStorage.getItem(storage));
      if (!data && !share) {
        const legacy=JSON.parse(localStorage.getItem("knowledgeGrove.local.v1"));
        if (legacy) data={...legacy,recent:legacy.recent?.map(x=>x.code?x.id+"/"+x.code:x.id)};
      }
      const valid=arr=>Array.isArray(arr)?arr.filter(id=>byId.has(id)):[];
      saved=valid(data?.saved);
      recent=valid(data?.recent);
      layout=data?.layout==="list"?"list":"grid";
    } catch { /* 存储受限时保持页面内状态。 */ }
  }
  function persist(){
    try {localStorage.setItem(storage,JSON.stringify({saved,recent,layout}));}
    catch {toast("浏览器限制存储，本次记录仅在页面内有效");}
  }
  function track(o) {
    // 学科仍只保存最后一次打开的课次。资料和学习路径单独计入。
    const family=x=>x.school||x.uid;
    recent=[o.uid,...recent.filter(id=>family(byId.get(id))!==family(o))].slice(0,40);
    persist();
  }
  function bookmark(o,btn=button("",null,"mark")) {
    if (!btn.firstChild) btn.append(svg("bookmark"));
    function sync() {
      const on=saved.includes(o.uid);
      btn.setAttribute("aria-pressed",on);
      btn.title=(on?"取消收藏":"收藏")+title(o);
      btn.setAttribute("aria-label",btn.title);
    }
    sync();
    btn.onclick=()=>{
      const on=saved.includes(o.uid);
      saved=on?saved.filter(id=>id!==o.uid):[o.uid,...saved];
      toast(on?"已取消收藏":"已加入我的收藏");
      persist();
      sync();
      if (!sheet.open && activeTab==="saved") render();
    };
    return btn;
  }
  function external(el,url,o) {
    el.href=url; el.target="_blank"; el.rel="noopener";
    const record=()=>track(o);
    el.onclick=record;
    el.onauxclick=e=>{if(e.button===1)record();};
    return el;
  }
  const link=(label,url,o,cls="textBtn")=>external(node("a",cls,label),url,o);
  const spectra=PORTAL.spectra.map(([name,en,desc,ids,group])=>{
    const members=ids.map(id=>byId.get(id));
    return {type:"series",name,en,desc,members,group,primary:members[0],size:members.reduce((a,v)=>a+v.rows.length,0)};
  });
  function makeCard(item) {
    const card=$("#card").content.firstElementChild.cloneNode(true);
    card.dataset.id=item.primary.id;
    card.dataset.brand=item.en;
    const a=$(".entry",card);
    a.title=item.desc;
    const n=item.size+(item.primary.plan?" 条规划":" 课");
    $(".copy b",card).textContent=item.name;
    $(".copy i",card).textContent=item.en;
    $(".brief",card).textContent=item.desc;
    $(".amount",card).textContent=n;
    $(".print",card).append(svg("spec-"+item.primary.id));
    a.setAttribute("aria-label",item.name+" "+item.en+"，"+item.desc+"，"+n+"，查看目录");
    a.onclick=()=>open(item.members.length===1?item.primary:item);
    return card;
  }
  function series(item){
    const list=node("div","collection");
    for(const s of item.members){
      const cell=node("div","subvolume");
      const pic=svg("spec-"+s.id);
      const details=node("div","info");
      const name=s.id==="shu"?"数学与计算基础":s.name;
      details.append(button(name,()=>open(s),"volumeName"),muted(s.desc));
      const actions=node("div","actions");
      actions.append(bookmark(s),button(s.rows.length+" 课目录",()=>open(s),"minor"),link("进入学习 ↗",s.site,s,"go"));
      cell.append(pic,details,actions);
      list.append(cell);
    }
    body.append(list);
  }
  function routeTile(){
    const a=button("",toRoutes,"routeTile");
    a.append(node("strong","","沿路线学习"),node("span","","从一个问题出发"),svg("right"));
    return a;
  }
  function toRoutes(){
    if(query.value||activeTab!=="all"||category!=="all"||!$("#routes")) changeTab("all");
    try {history.replaceState(null,"","#routes")}catch{}
    const sec=$("#routes");
    sec.focus({preventScroll:true});
    sec.scrollIntoView({block:"start"});
  }
  $("#toRoutes").onclick=toRoutes;
  function badge(o,text) {
    const el=node("span","badge",text);
    if (o) el.dataset.id=o.id;
    return el;
  }
  function row({o,why=""}) {
    const line=node("div","row "+o.type);
    line.dataset.key=o.uid;
    const main=button("",()=>open(o),"primary");
    const actions=node("div","actions"), copy=node("span","info");
    function content(t,note){
      copy.append(node("strong","",t));
      if (note) copy.append(node("small","",note));
      if (why) copy.append(node("small","reason",why));
    }
    if (o.type==="path") {
      const names=[...new Set(o.steps.map(x=>x.item.s?.short||x.item.s?.name).filter(Boolean))];
      main.append(badge(null,o.steps.length+" 步"));
      content(o.title,meta(names.join(" / "),o.steps.length+" 步"));
      actions.append(button("查看路径",()=>open(o),"minor"));
    } else if (o.type==="school") {
      main.append(badge(o,o.short||o.name));
      content(o.desc,meta(o.rows.length+(o.plan?" 条规划":" 节课")));
      if(o.id==="yu") actions.append(button("磨耳朵",listen.toHub,"textBtn"));
      if (o.site) actions.append(link("进入学习 ↗",o.site,o,"minor"));
    } else {
      main.append(badge(o.s,o.s.short||o.s.name),node("span","code",o.code));
      content(o.title, o.plan?"规划 · "+o.module:o.school==="yu"?o.summary:o.s.fresh?o.summary:"");
      if (o.refs.length) {
        const text=o.school==="yu"?"语种资料":o.plan?"备课资料":"讲义";
        actions.append(button(text+" "+o.refs.length,()=>open(o),"minor"));
      }
      if(listen.available(o)) actions.append(button("听力",()=>open(o),"minor"));
      if (o.plan) actions.append(button("查看规划",()=>open(o),"go"));
      else if (o.url) actions.append(link(o.school==="yu"?"进入课程 ↗":"进入课程 ↗",o.url,o,"go"));
      else actions.append(button(share?"题录":"来源待完善",()=>open(o),"minor"));
    }
    main.append(copy);
    if (o.type!=="chapter") actions.append(bookmark(o));
    line.append(main,actions);
    return line;
  }
  function heading(label,count) {
    const h=node("h2","sectionTitle",label);
    if (count!==undefined) h.append(node("span","",String(count)));
    return h;
  }
  function group(key,hits,caption=labels[key],batch=5) {
    if (!hits.length) return;
    const section=node("section","block");
    section.dataset.kind=key;
    if (caption) section.append(heading(caption,hits.length));
    const list=node("div",key==="school"?"schoolHits":"rows");
    section.append(list);
    const more=button("",()=>{
      const n=list.children.length;
      append(20);
      list.children[n]?.querySelector("button")?.focus({preventScroll:true});
    },"more");
    function append(num) {
      const n=list.children.length, end=Math.min(n+num,hits.length);
      for (const hit of hits.slice(n,end)) list.append(row(hit));
      limits[key]=end;
      more.hidden=end>=hits.length;
      more.textContent="显示更多"+(labels[key]||"记录")+"（剩余 "+(hits.length-end)+"）";
    }
    append(limits[key]||batch);
    section.append(more);
    results.append(section);
  }
  const routeTitles={"heat":"热棒多久能冷下来？","korean-sounds":"韩语收音怎样连到下一个音节？","map-route":"最短的航线最便宜吗？","signals":"怎样从一个动作判断对方的意思？","coffee":"怎样比较两次手冲的风味？","photo-story":"三张照片能说明什么？"};
  function pathsHome() {
    const sec=node("section","explore");
    sec.id="routes";sec.tabIndex=-1;
    const title=node("div","routeHead");
    title.append(heading("精选学习路线"),button("全部路线　→",()=>changeTab("topics")));
    const deck=node("div","deck");
    const choices=Object.keys(routeTitles).map(id=>byId.get("path/"+id));
    for(const [i,p] of choices.entries()){
      const btn=button("",()=>open(p),"pick");
      const names=[...new Set(p.steps.map(x=>x.item.s?.spectrum).filter(Boolean))];
      const label=node("span","routeLabel");
      label.append(node("em","",String(i+1).padStart(2,"0")),node("small","",names.join("　×　")||"跨学科学习"));
      btn.append(label,node("b","",routeTitles[p.id]),node("span","stepsCount",p.steps.length+" 步"),svg("right"));
      btn.title=p.summary;
      deck.append(btn);
    }
    sec.append(title,deck);
    $("#highlights").append(sec);
  }
  function tabButton(label,count,on,fn){
    const btn=button(label,fn,"");
    btn.setAttribute("aria-pressed",on);
    btn.append(node("span","num",String(count)));
    return btn;
  }
  function setEmpty(h,hint,label,fn){
    empty.hidden=false;
    $("h2",empty).textContent=h;
    $("p",empty).textContent=hint;
    $("#show-all").textContent=label+" →";
    $("#show-all").onclick=fn;
  }
  function runQuery(text,type="all"){
    if(sheet.open) sheet.close();
    query.value=text;
    activeTab="all"; kind=type; limits={}; category="all";
    syncHash(); render();
    query.focus(); query.select(); window.scrollTo(0,0);
  }
  function documentLink(label,url) {
    const a=node("a","textBtn",label+" ↗");
    a.href=url; a.target="_blank"; a.rel="noopener";
    return a;
  }
  const listen=setupListening({node,button,heading,muted,link,open,changeTab,results,body,foot,sheet,byId});
  function showProjects(){
    group("school",schools.map(o=>({o})),"课程目录",schools.length);
    return schools.length;
  }
  $("#featureRoute").onclick=()=>open(byId.get("path/heat"));
  $("#featureText").onclick=()=>track(byId.get("P01/F07"));
  $("#equation").onclick=()=>open({type:"formula",title:"一根细棒的温度分布"});
  function render(){
    const searching=!!query.value.trim(), lib=activeTab==="books", overview=!searching && activeTab==="all";
    const personal=activeTab==="saved"||activeTab==="recent";
    const dashboard=activeTab==="projects"||activeTab==="listen";
    const names={all:"检索结果",listen:"磨耳朵",projects:"课程目录",topics:"学习路线",books:"讲义",saved:"我的收藏",recent:"最近访问"};
    $("#feature").hidden=!overview;
    $("#highlights").replaceChildren();
    $("#highlights").hidden=!overview;
    $(".titleLine").hidden=overview;
    const illustration={all:"yan",listen:"yin",projects:"zhi",topics:"shi",books:"yu",saved:"zhe",recent:"P03"};
    document.body.dataset.page=activeTab;
    $(".engraving use").setAttribute("href","#spec-"+illustration[activeTab]);
    $("#heading").textContent=names[activeTab];
    document.body.classList.toggle("compact",lib||personal||dashboard);
    query.placeholder=lib?"搜索数学讲义、课号":"搜索课程、讲义或课号";
    $("#reset").hidden=!query.value;
    $("#finder kbd").hidden=!!query.value;
    const selected={tab:activeTab,group:category,layout};
    for (const k in selected) $$("[data-"+k+"]").forEach(b=>b.setAttribute("aria-pressed",b.dataset[k]===selected[k]));
    $(".tools").hidden=!overview;
    $("#facets").hidden=true;
    $("#kinds").hidden=!searching||lib;
    cards.hidden=true; empty.hidden=true;
    $("#scope").hidden=!overview;
    results.replaceChildren(); cards.replaceChildren();
    let count=0;
    if (overview) {
      const list=spectra.filter(s=>category==="all"||category===s.group||category==="fresh"&&s.members.some(m=>m.fresh))
        .map(s=>category!=="fresh"?s:{...s,members:s.members.filter(m=>m.fresh),size:s.members.reduce((n,m)=>n+(m.fresh?m.rows.length:0),0)});
      cards.classList.toggle("single",layout==="list");
      cards.replaceChildren(...list.map(makeCard));
      if(category==="all"&&layout==="grid")cards.append(routeTile());
      cards.hidden=false;
      const total=list.reduce((n,s)=>n+(s.primary.plan?0:s.size),0);
      $("#scope").textContent=category==="fresh"?"新增课程 · "+total+" 课":list.length+" 谱　"+total.toLocaleString("zh-CN")+" 课";
      count=list.length;
      pathsHome();
    } else if(activeTab==="topics"){
      count=topics.length;
      group("path",Object.keys(routeTitles).map(id=>({o:byId.get("path/"+id)})),"本期精选",6);
      group("samples",topics.filter(p=>!Object.hasOwn(routeTitles,p.id)).map(o=>({o})),"更多路线",topics.length);
    } else if (dashboard) {
      count=activeTab==="listen"?listen.render():showProjects();
    } else if (personal) {
      const items=(activeTab==="saved"?saved:recent).map(id=>byId.get(id));
      count=items.length;
      group("mine",items.map(o=>({o})),activeTab==="saved"?"收藏条目":"从知谱打开过的内容",20);
      if(!count) setEmpty(activeTab==="saved"?"还没有收藏":"还没有访问记录",
        activeTab==="saved"?"点击书签，收藏学科、课程、讲义或学习路径。":"从知谱打开课程、讲义或大纲后，可在这里继续学习。","浏览学科",()=>changeTab("all"));
    } else if(lib) {
      const found=(searching?search(query.value).course:lessons.map(o=>({o}))).filter(v=>v.o.school==="P01");
      count=found.length;
      const list=node("section","block");
      list.append(heading("数学分析与现代数学基础",count+" 课"));
      for(const {o} of found){
        const line=node("div","row");
        line.append(node("span","code",o.code),link(o.title,$("#featureText").href.split("#")[0]+"#"+o.code,o,"primary"),bookmark(o));
        list.append(line);
      }
      results.append(list);
      if(!count)setEmpty("没有匹配的讲义","可以按课号、标题或关键词查找。","查看全部讲义",()=>changeTab("books"));
    } else {
      const groups=search(query.value);
      const total=Object.values(groups).reduce((n,h)=>n+h.length,0);
      const tabs=[];
      for (const key of ["all","school","course","plan","path"]) {
        const n=key==="all"?total:groups[key].length;
        const btn=tabButton(labels[key]||"全部",n,kind===key,()=>{kind=key;limits={};render();});
        btn.dataset.type=key;
        tabs.push(btn);
        if (key!=="all" && (kind==="all" || kind===key)) {
          count+=n; group(key,groups[key],labels[key],kind==="all"?5:20);
        }
      }
      $("#kinds").replaceChildren(...tabs);
      if(!count) setEmpty("没有找到匹配的内容",total?"其他类型有 "+total+" 条结果。":"试试课号、课程名或更短的关键词。多个词之间可用空格。",
        total?"查看全部类型":"清空搜索",()=>runQuery(total?query.value:""));
    }
    $("#status").textContent="显示 "+count+" 条结果";
  }
  function syncHash(){
    const hash=activeTab==="all"?(category==="fresh"?"#new":"#home"):"#"+activeTab;
    try {history.replaceState(null,"",location.pathname.split("/").pop()+hash);}
    catch { /* 部分文件浏览器不支持修改历史记录。 */ }
  }
  function changeTab(tab) {
    activeTab=tab; category=kind="all"; limits={}; filters={}; shelf="全部"; query.value="";
    syncHash(); render(); window.scrollTo(0,0);
  }

  let opener;
  function open(o,target=""){
    if (o.type==="chapter") return open(o.b,o);
    if (!stack.length) opener=document.activeElement;
    if (stack.length) {
      const state=stack.at(-1);
      state.y=body.scrollTop;
      state.expanded=$$("details",body).map(d=>d.open);
    }
    stack.push({o,target});
    if (o.uid) track(o.type==="school" && target ? byId.get(o.id+"/"+target) : o);
    drawDetail();
  }
  function subhead(t){body.append(node("h3","",t));}
  function detailLine(left,right,note) {
    const line=node("div","detailLine");
    const info=node("div","info");
    info.append(left);
    if(note) info.append(muted(note));
    line.append(info);
    if(right) line.append(right);
    return line;
  }
  function cross(o){
    if(o.bridges?.length){
      const list=node("details");
      list.open=o.bridges.length<=4;
      list.append(node("summary","","跨站关联（"+o.bridges.length+"）"));
      for(const {uid,reasons} of o.bridges) {
        const other=byId.get(uid);
        const why=reasons.map(r=>r.via+" · "+r.note).join(" / ");
        list.append(detailLine(lessonButton(other),null,why));
      }
      body.append(list);
    }
    if(!o.paths.length) return;
    subhead("相关知识点与跨学科路径");
    o.paths.forEach(p=>body.append(detailLine(button(p.title,()=>open(p)),node("small","sample",p.steps.length+" 步"))));
  }
  function lessonButton(o) {
    return button(meta(o.s.short||o.s.name,o.code,o.title,o.plan?"规划":null),()=>open(o));
  }
  function lesson(o) {
    if (o.plan) {
      body.append(muted(meta(o.module,o.minutes+" 分钟","规划阶段")),node("p","task",o.question));
      const info=node("dl","about");
      for(const [label,text] of [["学习目标",o.objectives.join(" / ")],["案例",o.case],["推导",o.formula],
           ["实践任务",o.task],["练习",o.exercise],["参考解答",o.answer],["通过标准",o.criteria]]){
        if(text) info.append(node("dt","",label),node("dd","",text));
      }
      body.append(info);
      foot.append(button("查看模块大纲",()=>open(o.s,o.code),"go"),link("研谱手册 ↗",o.s.outline+"#"+o.code,o,"minor"));
    } else {
        if (o.url) foot.append(link(o.school==="yu"?"进入课程 ↗":"进入课程 ↗",o.url,o,"go"));
      else foot.append(muted(share?"分享样例未附课程":"课程文件缺失"));
    }
    if(o.school==="yu") listen.clip(o);
    if(o.school==="P01")foot.append(link("讲义阅读",$("#featureText").href.split("#")[0]+"#"+o.code,o,"minor"));
    if (!o.plan && o.module) body.append(muted("所属单元 · "+o.module));
    if(!o.plan && o.summary) body.append(node("p","task",o.summary));
    if(o.extras.length){
      const tools=node("div","keywords");
      o.extras.forEach(x=>tools.append(link(x.title+" ↗",x.url,o,"minor")));
      body.append(tools);
    }
    if(o.requires.length){
      subhead("先修课程");
      for(const id of o.requires) body.append(detailLine(lessonButton(byId.get(id))));
    }
    if (o.keywords?.length) {
      subhead(o.origin);
      const box=node("div","keywords");
      for (const word of o.keywords) {
        if (word.length<=18) box.append(button(word,()=>runQuery(word),"minor"));
        else box.append(node("p","point",word));
      }
      body.append(box);
    }
    cross(o);
  }
  function school(s,target) {
    if(s.id==="yu") foot.append(button("磨耳朵 · 选课试听",listen.toHub,"minor"));
    if (!s.plan) {
      let last="";
      for(const l of s.rows){
        if(l.module && last!==l.module) subhead(l.module);
        last=l.module;
        body.append(row({o:l}));
      }
      if(s.site) foot.append(link("进入学习 ↗",s.site,s,"go"));
      return;
    }
    const modules=[...new Set(s.rows.map(l=>l.module))];
    for (const [i,m] of modules.entries()) {
      const d=node("details"), ol=node("ol");
      d.append(node("summary","",m));
      const lessons=s.rows.filter(l=>l.module===m);
      d.open=!target&&i===0;

      for (const l of lessons) {
        const li=node("li");
        li.append(node("code","",l.code),button(l.title,()=>open(l)),node("p","",l.task||"练习待完善"));
        if(target===l.code){li.className="selected"; d.open=true;}
        ol.append(li);
      }
      d.append(ol);
      body.append(d);
    }
    if(s.outline) foot.append(link("浏览研谱手册 ↗",s.outline,s,"go"));
  }
  function path(p) {
    body.append(node("p","task",p.summary));
    const chips=node("div","keywords");
    for(const key of p.keywords) chips.append(button(key,()=>runQuery(key),"minor"));
    body.append(chips);
    for(const [i,st] of p.steps.entries()) {
      const o=st.item, l=o.s?meta(o.s.name+" "+o.code,o.plan?"大纲":null):o.id;
      const line=detailLine(button(l+"　"+o.title,()=>open(o)),null,st.hint);
      line.prepend(node("b","step",String(i+1)));
      body.append(line);
    }
    foot.append(button("从第一步开始",()=>open(p.steps[0].item),"go"),muted("也可以点击任一步，查看课程或讲义。"));
  }
  function drawDetail(){
    const {o,target,y}=stack.at(-1);
    listen.stop();
    body.replaceChildren(); foot.replaceChildren();
    $("#back").hidden=stack.length===1;
    const paletteKey=o.primary?.id||o.s?.id||(o.type==="school"?o.id:"");
    sheet.dataset.id=["P01","P02","P04"].includes(paletteKey)?"shu":paletteKey;
    $("#sheetTitle").textContent=o.type==="school"&&o.plan?o.name+" · 课程大纲":title(o);
    $("#eyebrow").textContent={
      series:o.en+" · "+o.size+" 课",formula:"图解 · 热方程",album:"语谱 · 磨耳朵",work:meta("建设项目",o.id),school:o.rows?o.rows.length+(o.plan?" 条规划课程":" 节课"):"",
      course:meta("正式课程",o.s?.name,o.code),plan:meta("规划课程",o.s?.name,o.code),
      book:meta(o.id,o.status),path:o.steps?.length+" 步学习路线",paths:"全部学习路径"
    }[o.type];
    if(o.type==="school")$("#eyebrow").textContent=o.english+"　·　"+$("#eyebrow").textContent;
    if(o.uid) foot.append(bookmark(o));
    if(o.type==="formula"){
      body.append(muted("一维热方程，固定两端的温度。"),node("p","task","设棒长为 1，x 是棒上的位置，温差 u 以两端的温度为基准。取无量纲时间 t，使第一模态的衰减率为 1。"),
        node("p","mathLine","∂u/∂t = (1/π²) ∂²u/∂x²，　u(0,t) = u(1,t) = 0"),
        node("p","task","本图只取两个正弦模态，初值为 sin(πx) + 0.42 sin(3πx)。分离变量后得到"),
        node("p","mathLine","u(x,t) = exp(−t) sin(πx) + 0.42 exp(−9t) sin(3πx)"),
        node("p","task","对第 n 个正弦模态，空间二阶导数会乘上 −n²π²。代回热方程，系数满足 a′ = −n²a。因此第三模态的衰减率是第一模态的九倍。"),
        node("p","task","如果把某个模态的振幅降到初始值的五分之一当作目标，第一模态需要 t = ln 5 ≈ 1.61，第三模态只需 t = (ln 5)/9 ≈ 0.18。要换算为实际时间，还需知道棒长和热扩散率。"),
        muted("图中实线代表当前温度，虚线代表初始温度，浅线取中间时刻。朱点标记中点。"));
      foot.append(button("查看五课顺序",()=>open(byId.get("path/heat")),"go"));
    }
    if(o.type==="series")series(o);
    if(o.type==="album") listen.album(o);
    if(o.type==="school") school(o,target);

    if(o.type==="course"||o.type==="plan") lesson(o);
    if(o.type==="path") path(o);
    if(o.type==="paths") for(const p of topics) body.append(row({o:p}));
    if(stack.at(-1).expanded) $$("details",body).forEach((d,i)=>d.open=stack.at(-1).expanded[i]);
    if(!sheet.open) sheet.showModal();
    $(".x").focus({preventScroll:true});
    body.scrollTop=y||0;
    if(y===undefined) $(".selected",body)?.scrollIntoView({block:"center"});
  }
  $(".x").onclick=()=>sheet.close();
  $("#back").onclick=()=>{stack.pop();drawDetail();};
  sheet.onclose=()=>{
    listen.stop();
    stack=[];
    $("#notice").hidden=true;
    document.body.append($("#notice"));
    if (activeTab==="saved" || activeTab==="recent") render();
    else {

      for (const item of $$("#results .row")) {
        const btn=$(".mark",item);
        if (btn) bookmark(byId.get(item.dataset.key),btn);
      }
    }
    if (opener?.isConnected && document.activeElement!==query) opener.focus({preventScroll:true});
  };
  sheet.onclick=e=>{
    if(e.target!==sheet) return;
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) sheet.close();
  };
  for(const btn of $$("[data-tab]")) btn.onclick=()=>changeTab(btn.dataset.tab);
  for(const btn of $$("[data-group]")) btn.onclick=()=>{category=btn.dataset.group;syncHash();render();};
  for(const btn of $$("[data-layout]")) btn.onclick=()=>{layout=btn.dataset.layout;persist();render();};
  $("#global").onclick=()=>runQuery(query.value);
  $("#clearFilters").onclick=()=>{filters={};shelf="全部";limits={};render();};
  $("#reset").onclick=()=>{query.value="";kind="all";limits={};render();query.focus();};
  query.oninput=()=>{
    if(activeTab!=="books" && (activeTab!=="all"||location.hash==="#routes")){activeTab="all";syncHash();}
    kind="all"; limits={}; render();
  };
  $("#finder").onsubmit=e=>{
    e.preventDefault();
    const items=$$(".row.course,.row.plan",results);
    if(items.length===1 && (items[0].dataset.key.endsWith("/"+query.value.trim()) ||
        Grove.fold(query.value).endsWith(Grove.fold(byId.get(items[0].dataset.key).code)))) {
      ($(".go",items[0])||$(".primary",items[0])).click();
    } else if($$(".row",results).length===1) $(".primary",results).click();
    else ($(".row:not(.school) .primary",results)||$(".primary",results)||$(".entry",cards)||$("#show-all"))?.focus();
  };
  document.addEventListener("keydown",e=>{
    if(document.body.classList.contains("opening")||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||sheet.open) return;
    if(e.key==="/" && document.activeElement!==query) {
      e.preventDefault();query.focus();query.select();
    }
    if(e.key==="Escape"&&document.activeElement===query) {
      e.preventDefault(); if(query.value) $("#reset").click(); else query.blur();
    }
  });
  const bypassKey="prismind.cover.v1";
  function rememberCover(skip){
    try{localStorage.setItem(bypassKey,skip?"skip":"show")}catch{}
  }
  function showCover(refocus=false){
    document.body.classList.add("opening");
    $("#desk").inert=true;
    window.scrollTo(0,0);
    if(refocus) $("#enter").focus({preventScroll:true});
  }
  function enter(focus=false){
    document.body.classList.remove("opening");
    $("#desk").inert=false;
    if(focus){
      changeTab("all");
      $("#spectrumTop").focus({preventScroll:true});
    }
  }
  $("#enter").onclick=()=>enter(true);
  $("#viewCover").onclick=()=>{try{history.replaceState(null,"","#cover")}catch{}showCover(true)};
  $("#bypass").onchange=e=>rememberCover(e.target.checked);
  $(".logo").onclick=e=>{e.preventDefault();changeTab("all")};
  try{$("#bypass").checked=localStorage.getItem(bypassKey)==="skip"}catch{}
  document.addEventListener("keydown",e=>{
    if(!document.body.classList.contains("opening"))return;
    if(e.key==="Enter" && e.target.closest?.("[data-theme-toggle]")) return;
    if(e.key==="Escape"||e.key==="Enter"||e.key==="ArrowDown"){
      e.preventDefault();enter(true);
    }
  });
  let touchY;
  $("#cover").addEventListener("touchstart",e=>{touchY=e.touches[0].clientY},{passive:true});
  $("#cover").addEventListener("touchend",e=>{
    if(touchY-e.changedTouches[0].clientY>65&&document.documentElement.scrollHeight<=innerHeight+2)enter(true);
  });
  $("#cover").addEventListener("wheel",e=>{
    if(!e.ctrlKey&&e.deltaY>20&&document.documentElement.scrollHeight<=innerHeight+2){e.preventDefault();enter(true)}
  },{passive:false});
  function fromHash(){
    let key=location.hash.slice(1);
    try { key=decodeURIComponent(key); } catch { key=""; }
    const cover=key==="cover"||(!key&&!$("#bypass").checked);
    if(cover){render();showCover();return}
    enter();
    if(key==="routes"){toRoutes();return}
    if(["saved","recent","books","projects","listen","topics"].includes(key)) changeTab(key);
    else if(key==="library"){ render(); $("#library").focus(); }
    else if(key==="new"){changeTab("all");category="fresh";syncHash();render();}
    else if(byId.has(key)) {changeTab("all");open(byId.get(key));}
    else changeTab("all");
  }
  window.addEventListener("hashchange",fromHash);
  window.addEventListener("storage",e=>{if(e.key===storage){restore();render();}});
  window.addEventListener("pageshow",e=>{if(e.persisted){restore();render();}});
  restore();

  if(PORTAL.project){$("#project").href=PORTAL.project;$("#project").hidden=false;}
  $("#demo").hidden=$("#shared").hidden=!share;
  $("#count").textContent=spectra.length;
  $("#bookCount").textContent=books.length;
  const count=lessons.filter(l=>l.plan).length;
  $("#edition").textContent=meta("知谱 Prismind",(lessons.length-count).toLocaleString()+" 节课",count+" 条研谱规划");
  fromHash();
  $("#load-error").hidden=true;
})();

