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
  // 分册只管目录怎样归类。课仍属于原来的课程站，课号、网址、收藏和学习记录都不变。
  const volumes = (P.volumes||[]).filter(v => v.units).map(v => {
    const {units,...info} = v;
    const s = add({...info,spectrum:v.series,english:v.spectrum,terms:""},"school",v.id);
    s.parts = units.map((u,i) => ({type:"module",s,key:String(i+1),name:u.name,title:u.name,rows:u.rows.map(id => byId.get(id))}));
    s.rows = s.parts.flatMap(u => u.rows);
    for (const l of s.rows) l.volume = s;
    s.main = fields(s.series+" · "+s.name,s.name,s.short,s.english,s.desc);
    return s;
  });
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
    t.main = fields(t.title,t.keywords,t.track||"");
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
      fromSchool.add((l.volume||l.s).id);
    }
    for (const s of [...volumes,...schools]) {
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
  window.Grove = {byId, works, schools, volumes, lessons, books, chapters, topics, labels, search, fold, empty,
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
    hub.append(muted("点开语言可按课播放。想轮换收听多门语言，请在磨耳朵里自定义列表。"));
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
  // 迁出的课沿用旧课号打开，收藏和最近访问也随之换成新课号。
  const relocate=id=>Object.hasOwn(PORTAL.moved||{},id)?PORTAL.moved[id]:id;
  function restore() {
    try {
      let data=JSON.parse(localStorage.getItem(storage));
      if (!data && !share) {
        const legacy=JSON.parse(localStorage.getItem("knowledgeGrove.local.v1"));
        if (legacy) data={...legacy,recent:legacy.recent?.map(x=>x.code?x.id+"/"+x.code:x.id)};
      }
      const valid=arr=>Array.isArray(arr)?[...new Set(arr.map(relocate))].filter(id=>byId.has(id)):[];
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
    const sites=ids.map(id=>byId.get(id));
    const shelf=(PORTAL.volumes||[]).filter(v=>v.spectrum===en).map(v=>byId.get(v.id||v.school));
    const members=shelf.length?shelf:sites;
    return {type:"series",name,en,desc,members,sites,group,primary:sites[0],size:members.reduce((a,v)=>a+(v.plan?0:v.rows.length),0)};
  });
  // Match the home navigation for direct subject links, including future spectra.
  for(const item of spectra){
    const alias=item.en.toLowerCase();
    if(!byId.has(alias))byId.set(alias,item.members.length===1?item.primary:item);
  }
  const devShelf=spectra.find(item=>item.en==="DevScore");
  function volumeCount(item){
    const plan=item.members.reduce((n,s)=>n+(s.plan?s.rows.length:0),0);
    return [item.size?item.size+" 课":"",plan?plan+" 条规划":""].filter(Boolean).join(" · ");
  }
  // 一册可能取自几个课程站，所以从册内第一课进入。
  const firstLesson=s=>s.rows[0].url?link("从第一课开始 ↗",s.rows[0].url,s.rows[0],"go"):button("查看第一课",()=>open(s.rows[0]),"go");
  function series(item){
    const list=node("div","collection");
    for(const s of item.members){
      const cell=node("div","subvolume");
      cell.dataset.school=s.id;
      const pic=svg("spec-"+(s.icon||s.id));
      const details=node("div","info");
      const name=s.plan?"研究方法与写作":s.name.replace(/^.谱 · /u,"");
      details.append(button(name,()=>open(s),"volumeName"),muted(s.plan?"从提出问题、设计研究到写作与发表。":s.desc));
      const actions=node("div","actions");
      const choose=button(modulesFor(s).length+" 个大类 · "+s.rows.length+(s.plan?" 篇":" 课"),()=>open(s),"minor");
      actions.append(bookmark(s),choose,s.plan?link("研究方法手册 ↗",s.outline,s,"go"):s.parts?firstLesson(s):link("进入学习 ↗",s.site,s,"go"));
      cell.append(pic,details,actions);
      list.append(cell);
    }
    body.append(list);
    if(item.primary.id==="yu") foot.append(link("语谱首页 ↗",item.primary.site,item.primary,"minor"),button("磨耳朵 · 选课试听",listen.toHub,"go"));
    if(window.DEBATE?.spectrum===item.en){
      subhead("推演");
      body.append(detailLine(debateLink(item.primary,"","与哲学家对话 ↗"),muted(window.DEBATE.count+" 课"),"坐到哲学家对面，或者坐到他的位子上。每次选一句话，一步步推出这一课的思想。"),
        detailLine(debateLink(item.primary,"#shen","神学 ↗"),"","教父、经院、宗教改革与近现代神学，兼及伊斯兰与犹太思想。"),
        detailLine(debateLink(item.primary,"#ma","马列毛 ↗"),"","从《资本论》到新经济政策，从农村根据地到历史决议。"));
    }
    if(item.en==="Labretto"){
      subhead("专题学习路线");
      for(const p of topics.filter(x=>x.id.startsWith("research-"))){
        body.append(detailLine(button(p.title,()=>open(p)),muted(p.steps.length+" 步"),p.summary));
      }
      const guide=byId.get("P30");
      if(guide)foot.append(link("项目条件对照 ↗",guide.site+"#compare",guide,"go"));
    }
    if(item.en==="DevScore"){
      const devPaths=topics.filter(p=>p.id.startsWith("dev-"));
      if(devPaths.length){
        subhead("专题学习路线");
        for(const p of devPaths){
          const el=button(p.title,()=>open(p));
          el.dataset.devPath=p.id;
          body.append(detailLine(el,muted(p.steps.length+" 步"),p.summary));
        }
      }
      const intro=byId.get("algorhythm/ai")||byId.get("zhi");
      if(intro)foot.append(button("码谱基础",()=>open(intro),"minor"));
      const project=byId.get("P26");
      if(project)foot.append(link("软件工程 · 交互实验 ↗",project.site+"#lab",project,"go"));
    }
  }
  // Dialogue companion. Shown only when the edition's data carries a DEBATE entry.
  function debateLink(o,hash,label){return link(label,window.DEBATE.url+hash,o,"minor debate")}
  function debated(id){return window.DEBATE?.schools.includes(id)}
  function badge(o,text) {
    const el=node("span","badge",text);
    if (o) el.dataset.id=o.home||o.id;
    return el;
  }
  function row({o,why="",inModule=false}) {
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
      if (o.id==="yu") actions.append(button("选择语言",()=>open(o),"minor"));
      else if (o.site) actions.append(link("进入学习 ↗",o.site,o,"minor"));
    } else {
      if(!inModule)main.append(badge(o.s,o.s.short||o.s.name));
      main.append(node("span","code",o.code));
      content(o.title, inModule?"":o.plan?"规划 · "+o.module:o.school==="yu"?o.module:o.s.fresh?o.summary:"");
      if (o.refs.length) {
        const text=o.school==="yu"?"语种资料":o.plan?"备课资料":"讲义";
        actions.append(button(text+" "+o.refs.length,()=>open(o),"minor"));
      }
      if(listen.available(o)) actions.append(button("听力",()=>open(o),"minor"));
      if(o.plan&&inModule&&o.s.outline)actions.append(link("进入手册 ↗",o.s.outline+"#"+o.code,o,"go"));
      else if (o.plan) actions.append(button("查看规划",()=>open(o),"go"));
      else if (o.url) actions.append(link("进入课程 ↗",o.url,o,"go"));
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
    if(key==="course"||key==="mine")hits=splitLanguages(section,hits);
    if(!hits.length){results.append(section);return}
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
  const families=[
    ['art','语言艺术','score','曲谱'],
    ['science','数理科学','quantum','量子谱'],
    ['society','人文社会','lineage','谱系'],
    ['life','生活实践','recipes','菜谱']
  ];
  let expanded=null, dismiss, lastPointer='mouse';
  function art(id){
    const img=node('img','ink');
    img.alt='';img.draggable=false;img.src='mono/art/'+id+'.svg';
    return img;
  }
  function unfold(el){
    clearTimeout(dismiss);
    if(expanded===el)return;
    if(expanded){
      expanded.classList.remove('unfold');
      $('.gate',expanded).setAttribute('aria-expanded','false');
      $('.leaves',expanded).inert=true;
    }
    expanded=el;
    if(!el)return;
    el.classList.add('unfold');
    $('.gate',el).setAttribute('aria-expanded','true');
    $('.leaves',el).inert=false;
  }
  function drawHouses(){
    unfold(null);
    for(const [id,label,image,motif] of families){
      const group=node('section','house');
      group.dataset.family=id;
      group.setAttribute('aria-label',label);
      const gate=button('',null,'gate');
      gate.type='button';gate.setAttribute('aria-expanded','false');
      gate.setAttribute('aria-label',label+' · '+motif);
      gate.setAttribute('aria-controls','under-'+id);
      gate.append(art(image),node('span','gateName',label));
      const leaves=node('div','leaves');
      leaves.id='under-'+id;leaves.inert=true;
      for(const item of spectra.filter(s=>s.group===id)){
        const b=button('',()=>open(item.members.length===1?item.primary:item),'leaf');
        b.dataset.id=item.primary.id;
        b.setAttribute('aria-label',item.name+' · '+item.desc);
        b.append(art('folio-'+item.primary.id),node('span','caption',item.name));
        b.addEventListener('focus',()=>{unfold(group)});
        leaves.append(b);
      }
      group.append(gate,leaves);
      cards.append(group);
      gate.addEventListener('pointerenter',e=>{
        if(e.pointerType==='mouse')unfold(group);
      });
      group.addEventListener('pointerenter',()=>{if(expanded===group)clearTimeout(dismiss)});
      group.addEventListener('pointerleave',e=>{
        if(e.pointerType==='mouse'&&expanded===group&&!sheet.open)
          dismiss=setTimeout(()=>{if(!sheet.open&&!group.querySelector(':focus-visible'))unfold(null)},165);
      });
      gate.addEventListener('focus',()=>{if(lastPointer==='key')unfold(group)});
      gate.onclick=e=>{
        if(e.detail===0){unfold(group);$('.leaf',group).focus();return}
        unfold(lastPointer!=='mouse'&&expanded===group?null:group);
      };
      group.addEventListener('keydown',e=>{
        const keys=['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'];
        if(!keys.includes(e.key))return;
        e.preventDefault();
        const onGate=e.target===gate;
        const siblings=onGate?$$('.gate'):$$('.leaf',group);
        const shift=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
        if(e.key==='ArrowDown'&&onGate){unfold(group);$('.leaf',group).focus();return;}
        if(e.key==='ArrowUp'&&!onGate){gate.focus();return;}
        siblings[(siblings.indexOf(e.target)+shift+siblings.length)%siblings.length].focus();
      });
    }
  }
  document.addEventListener('pointerdown',e=>{
    lastPointer=e.pointerType;
    if(!e.target.closest('.house,dialog'))unfold(null);
  },true);
  document.addEventListener('focusin',e=>{
    if(!sheet.open&&!e.target.closest('.house,dialog'))unfold(null);
  });
  document.addEventListener('keydown',e=>{
    lastPointer='key';
    if(e.key==='Escape'&&expanded&&!sheet.open){
      $('.gate',expanded).focus({preventScroll:true});unfold(null);
    }
  },true);
  const picks=Object.keys(routeTitles);
  const trail=[...picks.map(id=>byId.get('path/'+id)),...topics.filter(p=>!picks.includes(p.id))];
  let routeId=trail[0].id;
  let routeTrack='';
  const routeTracks=[...new Set(trail.map(p=>p.track).filter(Boolean))];
  const matchesTrack=p=>!routeTrack||(routeTrack==='*'?!!p.track:p.track===routeTrack);
  const routeName=p=>routeTitles[p.id]||p.title;
  function routePage(){
    const current=trail.find(p=>p.id===routeId)||trail[0];
    const select=$('#routeChoice'), menu=$('#routeList');
    const trailNo=i=>String(i+1).padStart(2,'0');
    if(!menu.children.length){
      $('#routeTotal').textContent=trail.length+' 条';
      if(routeTracks.length){
        const filters=node('div','routeFilters');
        filters.setAttribute('role','group');
        filters.setAttribute('aria-label','按主题筛选学习路线');
        for(const key of ['','*',...routeTracks]){
          const text=key==='*'?'新增 '+trail.filter(p=>p.track).length+' 条':key||'全部路线';
          const filter=button(text,()=>{
            if(routeTrack===key)return;
            routeTrack=key;
            const selected=trail.find(p=>p.id===routeId);
            if(matchesTrack(selected))routePage();
            else setRoute(trail.find(matchesTrack).id);
          },'routeFilter');
          filter.dataset.track=key;
          filters.append(filter);
        }
        select.before(filters);
      }
      for(const [i,p] of trail.entries()){
        const btn=button('',()=>setRoute(p.id),'trail');
        btn.dataset.route=p.id;
        btn.append(node('span','',trailNo(i)),node('span','',routeName(p)));
        menu.append(btn);
      }
      select.onchange=()=>setRoute(select.value);
      const pager=node('div','routePager');
      const picker=node('label','routePicker');
      select.before(pager);
      picker.append(node('span','routePosition'),select);
      const move=delta=>()=>{
        const next=select.options[select.selectedIndex+delta];
        if(next)setRoute(next.value);
      };
      pager.append(button('← 上一条',move(-1),'routePrev'),picker,button('下一条 →',move(1),'routeNext'));
    }
    if(!matchesTrack(current))routeTrack='';
    for(const b of $$('.routeFilter'))b.setAttribute('aria-pressed',String(b.dataset.track===routeTrack));
    if(select.dataset.track!==routeTrack){
      select.replaceChildren();
      select.dataset.track=routeTrack;
      for(const [i,p] of trail.entries()){
        menu.children[i].hidden=!matchesTrack(p);
        if(matchesTrack(p))select.add(new Option(trailNo(i)+'　'+routeName(p),p.id));
      }
    }
    select.value=current.id;
    $('.routePosition').textContent='选择路线　'+(select.selectedIndex+1)+' / '+select.length+' ﹀';
    $('.routePrev').disabled=select.selectedIndex<=0;
    $('.routeNext').disabled=select.selectedIndex===select.length-1;
    for(const b of $$('[data-route]',menu)) b.setAttribute('aria-current',String(b.dataset.route===current.id));
    const intro=$('#routeIntro'), steps=$('#routeSteps');
    const line=node('div','routeLabel');
    const order=trail.indexOf(current);
    const active=menu.children[order];
    if(menu.clientHeight){
      const offset=active.getBoundingClientRect().top-menu.getBoundingClientRect().top;
      if(offset<0||offset+active.offsetHeight>menu.clientHeight)menu.scrollTop+=offset-menu.clientHeight/3;
    }
    line.append(node('span','',meta((order<picks.length?'精选路线':'路线')+' '+trailNo(order),current.track||'',current.steps.length+' 步',current.quiz?'单选自测':'')),bookmark(current));
    intro.replaceChildren(line,node('h2','',routeName(current)),node('p','',current.summary));
    if(current.goal)intro.append(routeFacts(current));
    steps.replaceChildren();
    for(const [i,st] of current.steps.entries()){
      const o=st.item;
      const btn=button('',()=>open(o),'waypoint');
      const desc=node('div');
      desc.append(node('small','',o.s?meta(o.s.spectrum||o.s.name,/^P\d+$/.test(o.school)?o.school:'',o.code,o.plan?'大纲':''):'讲义 · '+o.id),
        node('strong','',o.title));
      if(st.hint)desc.append(node('span','',st.hint+(st.minutes?'　约\u00a0'+st.minutes+'\u00a0分钟':'')));
      btn.append(node('em','',trailNo(i)),desc,svg('right'));steps.append(btn);
    }
    $('#routes article > .routeCheck')?.remove();
    if(current.quiz)steps.after(routeCheck(current));
    $('#feature').hidden=current.id!=='heat';
  }
  function setRoute(id){
    if(id===routeId)return;
    routeId=id;
    syncHash();routePage();window.scrollTo(0,0);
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
  const listen=setupListening({node,button,heading,muted,link,open,changeTab,results,body,foot,sheet,byId});
  function showProjects(){
    group("school",schools.map(o=>({o})),"课程目录",schools.length);
    return schools.length;
  }
  const languageSchool=byId.get('yu');
  const languageOf=lesson=>lesson.code.split(' ')[0];
  const nativeNames={"韩语": "한국어", "法语": "Français", "德语": "Deutsch", "西班牙语": "Español", "意大利语": "Italiano", "俄语": "Русский", "古典拉丁语": "Latina", "阿拉伯语": "العربية", "波斯语": "فارسی", "粤语": "粵語", "日语": "日本語"};
  const languages=new Map();
  for(const name of Object.keys(nativeNames)){
    const rows=languageSchool.rows.filter(l=>languageOf(l)===name);
    if(!rows.length)continue;
    const track=LISTENING.tracks.find(t=>t.language===name);
    languages.set(name,{
      type:'language',s:languageSchool,name,native:nativeNames[name],rows,track,
      site:rows[0].url.split('?')[0]
    });
  }
  function localName(lang){
    const label=node('bdi','nativeName',lang.native);
    const code=lang.track?.code;
    if(code)label.lang=code==='yue'?'zh-HK':code;
    label.dir='auto';
    return label;
  }
  function languageOptions(matches){
    const grid=node('div','languageOptions');
    grid.setAttribute('role','group');
    grid.setAttribute('aria-label','选择语言');
    for(const lang of languages.values()){
      const rows=matches?lang.rows.filter(l=>matches.has(l.uid)):lang.rows;
      if(!rows.length)continue;
      const option=button('',()=>{
        const previous=stack.at(-1);
        if(previous)previous.selection=lang.name;
        open(rows.length===lang.rows.length?lang:{...lang,rows,partial:true});
      },'languageOption');
      option.dataset.language=lang.name;
      option.setAttribute('aria-label',lang.name+'，'+rows.length+' 课');
      const name=node('span','languageName');
      name.append(node('strong','',lang.name),localName(lang));
      option.append(name,node('small','',rows.length+' 课'),svg('right'));
      grid.append(option);
    }
    return grid;
  }
  // 总检索或收藏命中不同语言时，先按语种给出入口。只显示当前命中的课。
  function splitLanguages(section,hits){
    const matched=hits.filter(hit=>hit.o.school==='yu');
    if(new Set(matched.map(hit=>languageOf(hit.o))).size<2)return hits;
    const box=node('div','languageMatches');
    box.append(node('h3','','语谱 · 选择语言'),languageOptions(new Set(matched.map(hit=>hit.o.uid))));
    section.append(box);
    return hits.filter(hit=>hit.o.school!=='yu');
  }
  function languageCourseRow(l){
    const line=node('div','row course');
    line.dataset.key=l.uid;
    const main=button('',()=>open(l),'primary');
    const info=node('span','info');
    info.append(node('strong','',l.title));
    main.append(node('span','code',l.code.split(' ').pop()),info);
    const actions=node('div','actions');
    if(listen.available(l))actions.append(button('听力',()=>open(l),'minor'));
    actions.append(link('进入课程 ↗',l.url,l,'go'),bookmark(l));
    line.append(main,actions);
    return line;
  }
  function languageDirectory(lang){
    const state=stack.at(-1);
    $('#eyebrow').textContent=meta('语谱',lang.partial?'匹配 '+lang.rows.length+' 课':lang.rows.length+' 课');
    $('#sheetTitle').append(localName(lang));
    const tools=node('div','languageTools');
    const searchBox=node('input','languageSearch');
    searchBox.type='search';
    searchBox.placeholder='查找'+lang.name+'课号、标题或关键词';
    searchBox.setAttribute('aria-label',searchBox.placeholder);
    searchBox.value=state.filter||'';
    const count=node('span','languageCount');
    count.setAttribute('role','status');
    tools.append(searchBox,count);
    const list=node('div','languageCourses');
    body.append(tools,list);
    function update(){
      state.filter=searchBox.value;
      const word=Grove.fold(state.filter);
      const num=word.match(/^(?:第)?(\d{1,2})(?:课)?$/);
      const matches=lang.rows.filter(l=>!word||(num?
        Number(l.code.split(' ').pop())===Number(num[1]):
        Grove.fold([l.title,l.summary,l.module,...l.keywords].join(' ')).includes(word)));
      count.textContent=word?matches.length+' / '+lang.rows.length+' 课':'';
      list.replaceChildren();
      let last=null;
      for(const item of matches){
        if(item.module!==last){
          last=item.module;
          list.append(node('h3','',last.replace(/^.*? · /,'')));
        }
        list.append(languageCourseRow(item));
      }
      if(!matches.length)list.append(muted('本语言没有匹配的课，请换一个关键词。'));
    }
    searchBox.oninput=update;
    searchBox.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'&&searchBox.value){e.preventDefault();searchBox.value='';update()}
      if(e.key==='Enter')$('.primary',list)?.focus();
    };
    update();
    if(lang.partial)foot.append(button('全部'+lang.name+'课程',()=>open(languages.get(lang.name)),'minor'));
    if(lang.track)foot.append(link('单语连听 ↗',lang.track.site,languageSchool,'minor'));
    foot.append(link(lang.name+'课程 ↗',lang.site,languageSchool,'go'));
  }

let bookTrail=[];
  const bookHash=(trail=bookTrail)=>['#books',...trail.map(encodeURIComponent)].join('/');
  const lectureUrl=o=>(o.school==='P01'?$('#featureText').href.split('#')[0]:'read/'+o.school+'.html')+'#'+encodeURIComponent(o.code);
  const volumeName=s=>s.id==='yan'?'研究方法手册':s.id==='yu'?'十一门语言':s.name.replace(s.spectrum+' · ','');
  const shelfKey=s=>s.id.split('/').pop();
  function showBooks(){
    const spec=spectra.find(item=>item.en.toLowerCase()===bookTrail[0]);
    // 分册编号形如 sumphony/analysis，地址里只写后半。旧地址里的课程站编号照常可用。
    const book=spec&&(spec.members.find(s=>shelfKey(s)===bookTrail[1])||spec.sites?.find(s=>s.id===bookTrail[1]));
    const unit=book&&modulesFor(book).find(m=>m.key===bookTrail[2]);
    const labels=['全部子谱',spec?.name,book&&volumeName(book),unit?.name].filter(Boolean);
    bookTrail=bookTrail.slice(0,labels.length-1);
    const scope=unit?.rows||book?.rows||spec?.members.flatMap(s=>s.rows)||lessons;
    const q=query.value.trim();
    const goto=trail=>{
      bookTrail=trail;
      changeTab('books',false);
      $('#heading').focus({preventScroll:true});
    };
    const anchor=(name,trail,cls='')=>{
      const a=node('a',cls,name);
      a.href=bookHash(trail);
      a.onclick=e=>{
        if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        e.preventDefault();
        history.pushState(null,'',a.hash);
        goto(trail);
      };
      return a;
    };
    const section=node('section','bookShelf'),path=node('nav','shelfPath');
    path.setAttribute('aria-label','讲义目录');
    $('#heading').tabIndex=-1;
    query.placeholder=spec?'在当前目录中搜索课号或标题':'在全部讲义中搜索课号、标题或关键词';
    (q?labels:labels.slice(0,-1)).forEach((name,i)=>{
      if(i)path.append(node('span','divider','/'));
      path.append(anchor(name,bookTrail.slice(0,i)));
    });
    if(q)path.append(node('span','divider','/'),node('strong','','搜索结果'));
    if(path.childElementCount)section.append(path);
    results.append(section);
    const amount=rows=>rows.length.toLocaleString('zh-CN')+' 篇';
    const subtitle=spec?(book?(unit?unit.name:volumeName(book)):spec.name+' · '+spec.en):'按子谱浏览';
    document.title=(q?'查找讲义':subtitle)+' · 讲义 · 知谱';
    if(q||unit){
      const include=new Set(scope);
      const {course,plan}=q?search(q):{};
      const found=q?[...course,...plan].sort((a,b)=>b.score-a.score).map(v=>v.o).filter(v=>include.has(v)):scope;
      section.append(heading(q?'匹配的讲义':subtitle,amount(found)));
      for(const o of found){
        const row=node('div','row'),name=link(o.title,lectureUrl(o),o,'primary');
        row.dataset.key=o.uid;
        if(q)name.prepend(node('small','',meta(o.s.spectrum,volumeName(o.s),o.module)));
        row.append(node('span','code',o.school==='yu'&&!q?o.code.split(' ').pop():o.code),name,bookmark(o));
        section.append(row);
      }
      if(!found.length)setEmpty('没有匹配的讲义','试试较短的关键词，或清空搜索返回目录。','返回目录',()=>goto(bookTrail));
      return found.length;
    }
    const choices=book?modulesFor(book):spec?spec.members:spectra;
    section.append(heading(subtitle,meta(choices.length+(book?' 个大类':spec?' 册':' 个子谱'),!spec?spectra.reduce((n,item)=>n+item.members.length,0)+' 册':'',amount(scope))));
    const grid=node('div','shelfGrid'+(!spec?' spectraGrid':''));
    choices.forEach((item,i)=>{
      const key=book?item.key:spec?shelfKey(item):item.en.toLowerCase();
      const a=anchor('',[...bookTrail,key],'shelfItem');
      let name,note;
      if(!spec){
        a.append(art('folio-'+item.primary.id));
        name=item.name;
        note=meta(item.members.length+' 册',amount(item.members.flatMap(s=>s.rows)));
      }else{
        a.append(node('span','shelfCode',book&&book.id!=='yu'?key:String(i+1).padStart(2,'0')));
        name=book?item.name:volumeName(item);
        note=meta(book?'':modulesFor(item).length+' 大类',amount(item.rows));
      }
      const entry=node('span','shelfLabel'),title=node('strong','',name);
      if(!spec)title.append(node('small','',item.en));
      entry.append(title,node('span','',note));
      a.append(entry,node('span','shelfArrow','›'));
      grid.append(a);
    });
    section.append(grid);
    return choices.length;
  }

  const paneNames={all:"检索结果",books:"讲义",topics:"学习路线",listen:"磨耳朵",projects:"课程目录",saved:"我的收藏",recent:"最近访问"};
  let finder=false;
  function render(){
    const searching=!!query.value.trim(),lib=activeTab==='books',home=activeTab==='all'&&!searching;
    const routes=activeTab==='topics';
    document.body.dataset.page=home?'home':activeTab;
    $('#heading').hidden=home||routes;
    $('#heading').textContent=paneNames[activeTab];
    document.title='知谱 · '+(home?'Prismind':paneNames[activeTab]);
    for(const b of $$('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===activeTab&&(!searching||lib)));
    $('#finder').hidden=!(lib||finder||searching);
    $('#find').setAttribute('aria-expanded',String(!$('#finder').hidden));
    $('#reset').hidden=!query.value;
    $('#cancelFind').hidden=lib;
    query.placeholder=lib?'按课号、标题或关键词查找讲义':'输入课程、讲义、课号或关键词';
    $('#facets').hidden=true;$('#kinds').hidden=!searching||lib;
    $('#routes').hidden=!routes;
    empty.hidden=true;cards.hidden=!home;
    results.replaceChildren();
    if(!home)unfold(null);
    let count=0;
    if(home){
      if(!cards.children.length)drawHouses();
      count=spectra.length;
    }else if(routes){
      routePage();count=topics.length;
    }else if(activeTab==='projects'||activeTab==='listen'){
      count=activeTab==='listen'?listen.render():showProjects();
    }else if(activeTab==='saved'||activeTab==='recent'){
      const items=(activeTab==='saved'?saved:recent).map(id=>byId.get(id)).filter(Boolean);
      count=items.length;
      group('mine',items.map(o=>({o})),'',20);
      if(!count)setEmpty(activeTab==='saved'?'还没有收藏':'还没有访问记录',
        activeTab==='saved'?'点书签，可收藏课程、讲义和学习路线。':'打开过的学科、课程和讲义会出现在这里。','浏览学科',()=>changeTab('all'));
    }else if(lib){
      count=showBooks();
    }else{
      const groups=search(query.value),total=Object.values(groups).reduce((n,h)=>n+h.length,0);
      const tabs=[];
      for(const key of ['all','school','course','plan','path']){
        const n=key==='all'?total:groups[key].length;
        if(!n&&key!=='all'&&key!==kind)continue;
        const b=tabButton(labels[key]||'全部',n,kind===key,()=>{kind=key;limits={};render()});
        b.dataset.type=key;tabs.push(b);
        if(key!=='all'&&(kind==='all'||kind===key)){count+=n;group(key,groups[key],labels[key],kind==='all'?5:20);}
      }
      $('#kinds').replaceChildren(...tabs);
      if(!count)setEmpty('没有找到匹配的内容',total?'试试搜索其他类型。':'请检查课号，或尝试更短的关键词。',total?'查看全部类型':'清空搜索',()=>runQuery(total?query.value:''));
    }
    $('#status').textContent=home?families.length+' 个领域，'+spectra.length+' 谱':'显示 '+count+' 条结果';
  }
  function syncHash(push=false){
    const hash=activeTab==='all'?'#home':activeTab==='books'?bookHash():activeTab==='topics'?'#routes/'+encodeURIComponent(routeId):'#'+activeTab;
    if(location.hash===hash)return;
    try{history[push?'pushState':'replaceState'](null,'',hash)}catch{}
  }
  function changeTab(tab,push=true){
    if(tab==='books'&&push)bookTrail=[];
    activeTab=tab;category=kind='all';limits={};filters={};shelf='全部';query.value='';finder=false;
    unfold(null);syncHash(push);render();window.scrollTo(0,0);
  }
  function runQuery(value,type='all'){
    if(sheet.open)sheet.close();
    query.value=value;activeTab='all';kind=type;limits={};finder=true;
    syncHash();render();query.focus();query.select();window.scrollTo(0,0);
  }
  let opener;
  function open(o,target=""){
    if (o.type==="chapter") return open(o.b,o);
    // 语谱以语言为分册。旧的“选择语言”地址打开分册目录，整门语言打开所在分册。
    const books=spectra.find(s=>s.primary.id==="yu");
    if (o.id==="yu"&&books.members.length>1) o=books;
    if (o.type==="language"&&!o.partial) o=books.members.find(v=>v.language===o.name)||o;
    if (!stack.length) opener=document.activeElement;
    if (stack.length) {
      const state=stack.at(-1);
      state.y=body.scrollTop;
      state.expanded=$$("details",body).map(d=>d.open);
      if(state.o.type==="series"&&o.type==="school")state.bookId=o.id;
      if(state.o.type==="module"&&state.o.rows.includes(o))state.lessonId=o.uid;
    }
    // A reference from a book can point at one particular lesson inside a category.
    const selected=o.type==="school"&&target&&o.id!=="yu"&&byId.get(o.parts?target:o.id+"/"+target);
    const unit=selected&&modulesFor(o).find(u=>u.rows.includes(selected));
    if(unit){
      if(stack.at(-2)?.o===unit&&stack.at(-1).o===selected){
        stack.pop();
      }else{
        stack.push({o,moduleKey:unit.key},{o:unit,target,lessonId:selected.uid});
      }
      track(selected);
    }else{
      stack.push({o,target});
      if(o.uid)track(o);
    }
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
      const question=node("p","task",o.question);
      question.style.textWrap="balance";
      body.append(muted(meta(o.module,o.minutes+" 分钟","规划阶段")),question);
      const info=node("dl","about");
      for(const [label,text] of [["案例",o.case],["选择题",o.task]]){
        const desc=node("dd","",text);
        desc.style.textWrap="balance";
        if(o.code==="C06" && label==="案例"){
          desc.replaceChildren(...text.split(/(?<=，)/).map(part=>{
            const count=node("span","",part);
            count.style.whiteSpace="nowrap";
            return count;
          }));
        }
        info.append(node("dt","",label),desc);
      }
      const reference=node("details"), notes=node("dl","about");
      for(const [label,text] of [["学习目标",o.objectives.join(" / ")],["推导",o.formula],
           ["追问",o.exercise],["参考解答",o.answer],["通过标准",o.criteria]]){
        if(text) notes.append(node("dt","",label),node("dd","",text));
      }
      reference.append(node("summary","","查阅推导、解答与通过标准"),notes);
      body.append(info,muted("打开下方「研谱手册」即可点选作答，查看每项理由。"),reference);
      foot.append(button("查看模块大纲",()=>open(o.s,o.code),"go"),link("研谱手册 ↗",o.s.outline+"#"+o.code,o,"minor"));
    } else {
      
      if (o.url) foot.append(link("进入课程 ↗",o.url,o,"go"));
      else foot.append(muted(share?"分享样例未附课程":"课程文件缺失"));
    }
    const played=debated(o.school)?o.school+"/"+o.code:window.DEBATE?.also[o.school+"/"+o.code];
    if(played) foot.append(debateLink(o,"#"+played,"推演 ↗"));
    if(o.school==="yu") listen.clip(o);
    foot.append(link("讲义阅读",lectureUrl(o),o,"minor"));
    if (!o.plan && o.module) body.append(muted("所属单元 · "+o.module));
    if (o.volume) body.append(button("所在分册 · "+o.volume.name,()=>open(o.volume,o.uid)));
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
        if (word.length<=18) box.append(button(word,()=>runQuery(o.school==="yu"?languageOf(o)+" "+word:word),"minor"));
        else box.append(node("p","point",word));
      }
      body.append(box);
    }
    cross(o);
  }
  function school(s,target) {
    const units=modulesFor(s);
    const measure=s.plan?" 篇":" 课";
    $("#eyebrow").textContent=meta(s.spectrum||s.name,units.length+" 个大类",s.rows.length+measure);
    const name=s.plan?"研究方法与写作":s.name.replace(/^.谱 · /u,"");
    $("#sheetTitle").textContent=name===s.spectrum?"选择大类":name;
    if(stack.at(-2)?.o.type==="series")$("#back").textContent="← 选择分册";
    const grid=node("div","moduleOptions");
    grid.setAttribute("role","group");
    grid.setAttribute("aria-label","选择大类");
    for(const unit of units){
      const option=button("",()=>{
        stack.at(-1).moduleKey=unit.key;
        open(unit);
      },"moduleOption");
      option.dataset.module=unit.key;
      option.setAttribute("aria-label",meta(unit.title,unit.rows.length+measure));
      option.append(node("span","moduleCode",unit.key));
      option.append(node("strong","",unit.name),node("small","",unit.rows.length+measure),svg("right"));
      grid.append(option);
    }
    body.append(grid);
    if(s.language){
      const whole={type:"module",s,key:"all",name:"全部课时",title:"全部课时",rows:s.rows,parts:units};
      body.append(button("在"+s.rows.length+" 课中查找　→",()=>open(whole),"minor wholeBook"));
      foot.append(...languageLinks(s));
    }
    const shelves=s.parts?[]:[...new Set(s.rows.map(l=>l.volume).filter(Boolean))];
    if(shelves.length){
      subhead("按主题分册");
      const list=node("div","keywords");
      for(const v of shelves)list.append(button(v.name,()=>open(v),"minor"));
      body.append(muted("这里是原课程站的目录。这些课已按主题编入下面的分册，课号和学习记录不变。"),list);
    }
    if(debated(s.id)) foot.append(debateLink(s,"#"+s.id,"推演 ↗"));
    if(s.id==="P27"){
      const paths=node("div","keywords");
      for(const route of topics.filter(r=>r.id.startsWith("world-") && r.steps.some(v=>v.school==="P27"))){
        const jump=button(route.title,()=>open(route),"minor");
        jump.dataset.studyRoute=route.id;
        paths.append(jump);
      }
      if(paths.childNodes.length){subhead("专题学习路线");body.append(paths)}
    }
    if(devShelf && (s.id==="zhi"||s.id==="algorhythm/ai")){
      const jump=button("程谱 · 软件开发与工程实践　→",()=>open(devShelf),"minor");
      jump.dataset.devscore="open";
      body.append(detailLine(jump,null,"操作系统、前端、后端和软件工程，共 "+devShelf.size+" 讲。"));
    }
    if(s.id==="yi"){
      const ear=link("练耳房　→",s.site+"#ear",s,"minor");
      ear.dataset.ear="open";
      body.append(detailLine(ear,null,"听音、听旋律、听和声、视唱与打拍，可开麦核对音高。"));
    }
    if(devShelf && devShelf.members.includes(s) && stack.at(-2)?.o?.en!=="DevScore")
      body.append(button("查看程谱四册与学习路线",()=>open(devShelf),"minor"));
    if (!s.plan) {
      if(s.site) foot.append(link("进入学习 ↗",s.site,s,"go"));
      else if(s.parts && !s.language) foot.append(firstLesson(s));
    }else if(s.outline) foot.append(link("浏览研谱手册 ↗",s.outline,s,"go"));
  }
  function languageLinks(s){
    const track=window.LISTENING.tracks.find(t=>t.language===s.language);
    const home=byId.get("yu"), book=s.rows[0].url?.split(/[?#]/)[0];
    return [track&&link("单语连听 ↗",track.site,home,"minor"),book&&link(s.name+"课本 ↗",book,home,"go")].filter(Boolean);
  }
  // Published replacements may have a different subtitle inside the same lettered unit.
  const moduleCache=new Map();
  function modulesFor(s){
    if(s.parts)return s.parts;
    if(moduleCache.has(s))return moduleCache.get(s);
    const groups=new Map();
    for(const lesson of s.rows){
      const lang=s.id==="yu";
      const key=lang?lesson.code.split(" ")[0]:
        lesson.code.match(/^[A-Z]+(?=\d)/)?.[0]||lesson.module.match(/^\d+/)?.[0]||lesson.module;
      if(!groups.has(key)){
        const name=lang?key:lesson.module.replace(/^([A-Z]+|\d+)\s+/u,"");
        groups.set(key,{type:"module",s,key,name,title:lang?name:key+"　"+name,rows:[]});
      }
      groups.get(key).rows.push(lesson);
    }
    const units=Array.from(groups.values());
    moduleCache.set(s,units);
    return units;
  }
  function moduleDirectory(unit,target){
    const {s,rows}=unit,state=stack.at(-1);
    const measure=s.plan?" 篇":" 课";
    $("#back").textContent="← 选择大类";
    $("#eyebrow").textContent=meta(s.plan?"研究方法与写作":s.name,rows.length+measure);
    const tools=node("div","moduleTools");
    const searchBox=node("input","moduleSearch");
    searchBox.type="search";
    searchBox.placeholder="查找课号、标题或关键词";
    searchBox.setAttribute("aria-label","在当前大类中"+searchBox.placeholder);
    searchBox.value=state.filter||"";
    const count=node("span","moduleCount");
    count.setAttribute("role","status");
    tools.append(searchBox,count);
    const list=node("div","moduleCourses");
    body.append(tools,list);

    function update(){
      state.filter=searchBox.value;
      const words=state.filter.split(/\s+/u).map(Grove.fold).filter(Boolean);
      const number=words.length===1&&words[0].match(/^(?:第)?(\d+)(?:课|讲|篇)?$/u);
      const matches=rows.filter(l=>number?Number(l.code.match(/\d+$/)?.[0])===Number(number[1]):
        words.every(w=>l.main.includes(w)||l.full.includes(w)));
      count.textContent=words.length?matches.length+" / "+rows.length+measure:rows.length+measure;
      list.replaceChildren();
      let part;
      for(const l of matches){
        const now=unit.parts?.find(u=>u.rows.includes(l));
        if(now&&now!==part){part=now;list.append(node("h3","",now.key+"　"+now.name))}
        const line=row({o:l,inModule:true});
        if(l.code===target||l.uid===target)line.classList.add("selected");
        list.append(line);
      }
      if(!matches.length){
        const clear=button("清除筛选",()=>{searchBox.value="";update();searchBox.focus()},"minor");
        list.append(muted("这个大类中没有匹配项。"),clear);
      }
    }
    searchBox.addEventListener("input",update);
    update();
    if(s.plan&&s.outline)foot.append(link("研谱手册 ↗",s.outline+"#"+rows[0].code,s,"go"));
    else{
      if(s.language)foot.append(...languageLinks(s));
      const home=s.language?null:s.parts?(rows.every(l=>l.s===rows[0].s)?rows[0].s:null):s;
      if(home?.site)foot.append(link("进入学习 ↗",home.site,home,"go"));
    }
  }
  const routeResponses=new Map();
  function routeFacts(p){
    const box=node("dl","routeFacts");
    for(const [name,text] of [["目标",p.goal],["适用场景",p.scene],["预计时间",p.minutes&&"约 "+p.minutes+" 分钟，可以分几次完成"]])
      if(text)box.append(node("dt","",name),node("dd","",text));
    return box;
  }
  function routeCheck(p){
    const q=p.quiz;
    const card=node("section","routeCheck");
    card.setAttribute("aria-label","路线自测");
    const title=node("h3","",q.question);
    const choices=node("div","routeAnswers");
    const feedback=node("p","routeFeedback");
    feedback.setAttribute("role","status");
    const actions=node("div","routeActions");
    const letters=["A","B","C"];
    const options=q.choices.map((label,i)=>{
      const answer=button("",()=>{
        routeResponses.set(p.id,i);
        display();
        feedback.focus({preventScroll:true});
        feedback.scrollIntoView({block:"nearest"});
      },"routeAnswer");
      answer.append(node("span","",letters[i]),node("span","",label));
      return answer;
    });
    choices.append(...options);
    feedback.tabIndex=-1;
    function display(){
      const index=routeResponses.get(p.id);
      const answered=index!==undefined;
      const pass=index===q.correct;
      options.forEach((b,i)=>{
        b.disabled=answered;
        b.setAttribute("aria-pressed",String(i===index));
      });
      actions.replaceChildren();
      feedback.hidden=actions.hidden=!answered;
      if(!answered){
        feedback.textContent="";
        delete feedback.dataset.result;
        return;
      }
      feedback.dataset.result=pass?"right":"wrong";
      feedback.replaceChildren(node("strong","",pass?"答对了。":"再想一想。"),document.createTextNode(q.why));
      const item=p.steps[q.review-1].item;
      actions.append(button("回看第 "+q.review+" 步 · "+item.title,()=>open(item),"routeReview"),
        button(pass?"重新作答":"再试一次",()=>{
          routeResponses.delete(p.id);
          display();
          options[0].focus();
        },"routeRetry"));
    }
    card.append(node("p","routeCheckLabel","路线自测　·　单选"),title,choices,feedback,actions);
    display();
    return card;
  }
  function path(p) {
    body.append(node("p","task",p.summary));
    if(p.goal)body.append(routeFacts(p));
    const chips=node("div","keywords");
    for(const key of p.keywords) chips.append(button(key,()=>runQuery(key),"minor"));
    body.append(chips);
    for(const [i,st] of p.steps.entries()) {
      const o=st.item, l=o.s?meta(o.s.name+" "+o.code,o.plan?"大纲":null):o.id;
      const line=detailLine(button(l+"　"+o.title,()=>open(o)),null,(st.hint||"")+(st.minutes?"　约\u00a0"+st.minutes+"\u00a0分钟":""));
      line.prepend(node("b","step",String(i+1)));
      body.append(line);
    }
    if(p.quiz)body.append(routeCheck(p));
    foot.append(button("从第一步开始",()=>open(p.steps[0].item),"go"),muted("可任选一步进入课程。路线提示仅供探索，不计分。"));
  }
  function drawDetail(){
    const {o,target,y}=stack.at(-1);
    listen.stop();
    body.replaceChildren(); foot.replaceChildren();
    $("#back").textContent="← 返回";
    $("#back").hidden=stack.length===1;
    const paletteKey=o.home||o.s?.home||o.primary?.id||o.s?.id||(o.type==="school"?o.id:"");
    sheet.dataset.id=["P28","P29","P30"].includes(paletteKey)?"yan":["P23","P24","P25","P26"].includes(paletteKey)?"P23":["P01","P02","P04","P47"].includes(paletteKey)?"shu":["P11","P12","P16","P40"].includes(paletteKey)?"zhe":["P17","P18","P27"].includes(paletteKey)?"shi":["P20","P21"].includes(paletteKey)?"P19":/^P3[2-9]$/.test(paletteKey)?"P32":/^P4[1-5]$/.test(paletteKey)?"P41":/^P5[2-5]$/.test(paletteKey)?"P03":paletteKey==="P46"?"zhi":paletteKey==="P14"?"P13":paletteKey==="P15"?"yin":paletteKey;
    $("#sheetTitle").textContent=o.type==="school"&&o.plan?o.name+" · 课程大纲":title(o);
    $("#eyebrow").textContent={
      series:o.type==="series"?o.en+" · "+volumeCount(o):"",formula:"图解 · 热方程",album:"语谱 · 磨耳朵",work:meta("建设项目",o.id),school:o.rows?o.rows.length+(o.plan?" 条规划课程":" 节课"):"",
      course:meta("正式课程",o.s?.name,o.code),plan:meta("规划课程",o.s?.name,o.code),module:o.s?.name,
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
        muted("图中实线代表当前温度，虚线代表初始温度，浅线取中间时刻。圆点标记中点。"));
      foot.append(button("查看五课顺序",()=>open(byId.get("path/heat")),"go"));
    }
    if(o.type==="tips"){
      body.append(node("p","task","移到领域图标上或轻触一次，再点下方的谱。多册的谱先选分册。选定大类后可按课号、标题或关键词筛选课时。语谱按语言选择。"));
      for(const [key,name,image,motif] of families){
        body.append(detailLine(node("b","",name+" · "+motif),null,spectra.filter(s=>s.group===key).map(s=>s.name).join("、")));
      }
      subhead("快捷键");
      body.append(node("p","task","按 / 搜索。用 Tab 或方向键选择图标，按回车进入。按 Esc 退出弹窗或收起图标。"));
      subhead("本机记录");
      body.append(node("p","task","点书签可收藏条目。最近访问会按学科记录上次打开的课。收藏和外观偏好保存在当前浏览器中。"));
      const guide=node("a","minor","完整说明 ↗");
      guide.href="guide.html"; foot.append(guide);
      foot.append(button("重看开屏",()=>{sheet.close();$("#viewCover").click()},"go"));
    }
    if(o.type==="series")series(o);
    if(o.type==="album") listen.album(o);
    if(o.type==="language") languageDirectory(o);
    if(o.type==="school") school(o,target);
    if(o.type==="module") moduleDirectory(o,target);

    if(o.type==="course"||o.type==="plan") lesson(o);
    if(o.type==="path") path(o);
    if(o.type==="paths") for(const p of topics) body.append(row({o:p}));
    if(stack.at(-1).expanded) $$("details",body).forEach((d,i)=>d.open=stack.at(-1).expanded[i]);
    if(!sheet.open) sheet.showModal();
    $(".x").focus({preventScroll:true});
    body.scrollTop=y||0;
    const selected=stack.at(-1).selection;
    if(selected)$$(".languageOption",body).find(b=>b.dataset.language===selected)?.focus({preventScroll:true});
    const {moduleKey,bookId,lessonId}=stack.at(-1);
    const restored=moduleKey?$$(".moduleOption",body).find(b=>b.dataset.module===moduleKey):
      bookId?$$(".subvolume",body).find(b=>b.dataset.school===bookId)?.querySelector(".volumeName"):
      lessonId?$$(".row",body).find(b=>b.dataset.key===lessonId)?.querySelector(".primary"):null;
    restored?.focus({preventScroll:true});
    if(y===undefined) $(".selected",body)?.scrollIntoView({block:"center"});
  }
  $(".x").onclick=()=>sheet.close();
  $("#back").onclick=()=>{stack.pop();drawDetail();};
  sheet.onclose=()=>{
    if(sheet.open)return;
    listen.stop();
    stack=[];
    $("#notice").hidden=true;
    document.body.append($("#notice"));
    if (activeTab==="saved" || activeTab==="recent" || activeTab==="topics") render();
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
  for(const b of $$('[data-tab]'))b.onclick=()=>changeTab(b.dataset.tab);
  $('#featureText').onclick=()=>track(byId.get('P01/F07'));
  $('#equation').onclick=()=>open({type:'formula',title:'一根细棒的温度分布'});
  $('#global').onclick=()=>runQuery(query.value);
  $('#clearFilters').onclick=()=>{filters={};shelf='全部';limits={};render()};
  $('#reset').onclick=()=>{query.value='';kind='all';limits={};render();query.focus()};
  const toggleSearch=()=>{
    if(activeTab==='books'){query.focus();query.select();window.scrollTo(0,0);return}
    if(finder){finder=false;query.value='';render();$('#find').focus();return}
    finder=true;render();query.focus();query.select();window.scrollTo(0,0);
  };
  $('#find').onclick=$('#cancelFind').onclick=toggleSearch;
  query.oninput=()=>{
    if(activeTab!=='books'&&activeTab!=='all'){activeTab='all';syncHash(true)}
    kind='all';limits={};render();
  };
  $('#finder').onsubmit=e=>{
    e.preventDefault();
    const items=$$('.row.course,.row.plan',results);
    if(items.length===1&&Grove.fold(query.value).endsWith(Grove.fold(byId.get(items[0].dataset.key).code))){
      ($('.go',items[0])||$('.primary',items[0])).click();
    }else if($$('.row',results).length===1)$('.primary',results)?.click();
    else ($('.row:not(.school) .primary',results)||$('.primary',results)||$('.gate',cards))?.focus();
  };
  const bypassKey='prismind.mono.skip';
  const cover=$('#cover'),desk=$('#desk');
  function showCover(){
    document.body.classList.add('opening');
    desk.inert=true;cover.inert=false;
    window.scrollTo(0,0);
    document.title='知谱 · Prismind';
  }
  function enter(home=false){
    document.body.classList.remove('opening');
    desk.inert=false;cover.inert=true;
    if(home){changeTab('all',false);$('#directory').focus({preventScroll:true});}
  }
  $('#enter').onclick=()=>enter(true);
  $('#viewCover').onclick=()=>{history.pushState(null,'','#cover');showCover()};
  $('#bypass').onchange=e=>{try{localStorage.setItem(bypassKey,e.target.checked?'yes':'no')}catch{}};
  try{$('#bypass').checked=localStorage.getItem(bypassKey)==='yes'}catch{}
  $('.logo').onclick=e=>{e.preventDefault();changeTab('all')};
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||sheet.open)return;
    if(!cover.inert){
      if(e.target.closest?.('button,input')&&e.key==='Enter')return;
      if(['Escape','Enter','ArrowDown'].includes(e.key)){e.preventDefault();enter(true)}
    }else if(e.key==='/'&&document.activeElement!==query){
      e.preventDefault();
      if(!finder)toggleSearch();else {query.focus();query.select()}
    }else if(e.key==='Escape'&&!$('#finder').hidden){
      if(query.value)$('#reset').click();else if(finder)toggleSearch();else query.blur();
    }
  });
  let fromY;
  cover.addEventListener('touchstart',e=>{fromY=e.touches[0].clientY},{passive:true});
  cover.addEventListener('touchend',e=>{if(fromY-e.changedTouches[0].clientY>65)enter(true)},{passive:true});
  cover.addEventListener('wheel',e=>{if(!e.ctrlKey&&e.deltaY>22){e.preventDefault();enter(true)}},{passive:false});
  function fromHash(){
    if(sheet.open){stack=[];sheet.close()}
    let key='';
    try{key=decodeURIComponent(location.hash.slice(1))}catch{}
    // 旧课号和旧目录改到美谱，地址栏同步换成新地址。
    const now=key.startsWith('books/artmony/yi/G')?'books/beautone':relocate(key);
    if(now!==key){key=now;history.replaceState(null,'','#'+key)}
    if(key==='cover'||(!key&&!$('#bypass').checked)){showCover();return}
    enter();
    if(key==='routes'||key.startsWith('routes/')||key==='topics'){
      const id=key.split('/')[1];
      routeTrack=id==='new'?'*':'';
      const next=id==='new'?trail.find(p=>p.track):trail.find(p=>p.id===id);
      routeId=(next||trail[0]).id;
      changeTab('topics',false);
    }else if(key==='books'||key.startsWith('books/')){
      bookTrail=key.split('/').slice(1);
      changeTab('books',false);
    }else if(['saved','recent','listen','projects'].includes(key))changeTab(key,false);
    else if(key==='new')changeTab('projects',false);
    else {changeTab('all',false);if(byId.has(key))open(byId.get(key))}
  }
  $('#tips').onclick=()=>open({type:'tips',title:'使用知谱'});
  window.addEventListener('hashchange',fromHash);
  window.addEventListener('storage',e=>{if(e.key===storage){restore();render()}});
  window.addEventListener('pageshow',e=>{if(e.persisted){restore();render()}});
  restore();
  $('#edition').textContent=spectra.length+' 谱　·　'+lessons.filter(l=>!l.plan).length.toLocaleString('zh-CN')+' 课';
  $('#load-error').hidden=true;
  fromHash();
})();
