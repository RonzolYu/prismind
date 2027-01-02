// 阅读状态只在当前页面内使用。
"use strict";
(() => {
  const $ = s => document.querySelector(s);
  const source = "../../../P01/site/";
  const main = $("#main"), contents = $("#contents"), outline = $("#outline"), drawer = $("#drawer");
  if (!window.P01 || !window.katex) {
    main.textContent = "未能载入本地课程。请将本页与 P01 项目保留在原目录。";
    return;
  }
  const {modules, lessons, title, books} = window.P01;
  const index = new Map(lessons.map(item => [item.id,item]));
  const sections = {theory:"理论推导", theorem:"定义与定理", examples:"例题与辨析",
                    exercises:"练习与自测", sources:"联读与延伸"};
  const escape = text => String(text).replace(/[&<>"']/g,
    s => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[s]);
  const each = (items,fn) => items.map(fn).join("");
  const number = n => String(n).padStart(2,"0");
  function math(text) {
    let html="", last=0;
    for (const match of text.matchAll(/(\$\$?)([^$]+?)\1/g)) {
      const display = match[1] === "$$";
      const rendered = katex.renderToString(match[2],{displayMode:display, strict:"ignore", trust:false});
      html += escape(text.slice(last,match.index));
      last = match.index+match[0].length;
      // 行内公式与后接标点一起换行，避免逗号、句号落在下一行开头。
      const tail = display ? "" : text.slice(last).match(/^[，。！？、；：）】」》]*/)[0];
      last += tail.length;
      html += '<span class="'+(display ? "equation" : "inlineeq")+'">'+rendered+tail+'</span>';
    }
    return html+escape(text.slice(last));
  }
  const para = text => "<p>"+math(text)+"</p>";
  const jump = id => '<a href="#'+id+'"><span>'+id+'</span> '+escape(index.get(id).title)+'</a>';
  const group = ids => '<div class="inlineLinks">'+each(ids,jump)+'</div>';
  const external = (url,label,cls="") => '<a class="'+cls+'" target="_blank" rel="noopener" href="'+
    escape(url)+'">'+label+'</a>';


  // 章首版纹只随模块变化，不作为教材图或课程数据。坐标统一在 212 × 126 的图版内。
  function engraving(id) {
    const {sin,asin,exp,PI} = Math;
    const samples = (n,f) => Array.from({length:n+1},(_,i)=>f(i/n,i)).join("");
    const stroke = (points,w=1.25) => '<path d="'+points+'" stroke-width="'+w+'"/>';
    const curve = (f,w,n=80) => stroke(samples(n,(t,i)=>
      (i?"L":"M")+f(t).map(v=>+v.toFixed(2)).join(" ")),w);
    const dot = (x,y,r=2.6) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="currentColor" stroke="none"/>';
    const axes = stroke("M8 111H207 M14 117V8",1.1);
    const plates = {
      // 递归分解，四层二叉分支。
      A() {
        function branch(x,y,d) {
          if(!d) return dot(x,y);
          const step=6*2**(d-1);
          return stroke("M"+(x-step)+" "+(y+24)+"l"+step+" -24 "+step+" 24",1.4)+
            dot(x,y,3.3)+branch(x-step,y+24,d-1)+branch(x+step,y+24,d-1);
        }
        return branch(106,14,4);
      },
      // 两个有限集间的满射，保留每个元素唯一的像。
      B() {
        const oval=x=>'<ellipse cx="'+x+'" cy="63" rx="29" ry="56"/>';
        const left=[[50,21],[39,37],[53,55],[35,68],[52,87],[41,102]];
        const right=[[165,26],[171,52],[163,76],[169,100]];
        return oval(46)+oval(167)+each(left,([x,y],i)=>{
          const [u,v]=right[[1,0,1,3,2,2][i]];
          const angle=Math.atan2(v-y,u-x)*180/PI;
          return stroke("M"+x+" "+y+"L"+u+" "+v)+dot(x,y,3.1)+
            '<path transform="translate('+u+' '+v+') rotate('+angle+')" d="M-12 -3L-4 0 -12 3"/>';
        })+each(right,([x,y])=>dot(x,y,3.2));
      },
      // [0,1] 上的幂函数列。
      C() {
        return axes+samples(7,(t,i)=>curve(x=>[14+180*x,111-98*x**[1,2,3,5,8,13,21,34][i]],1.45,120))+
          '<path stroke-dasharray="3 5" d="M14 13H194V111"/>'+dot(194,13,3.2);
      },
      // sin(πx) 的等高分层，在每条水平线与曲线的交点处分割。
      D() {
        return axes+samples(8,(t,i)=>{
          const x=14+182*asin(t)/PI, y=111-96*t;
          return stroke("M"+x+" "+y+"H"+(210-x)+(i?"M"+x+" "+y+"V"+(y+12)+"M"+(210-x)+" "+y+"V"+(y+12):""));
        })+curve(x=>[14+182*x,111-96*sin(PI*x)],2.1);
      },
      // 同均值、不同方差的正态密度，共用横纵比例。
      E() {
        return stroke("M5 111H207 M106 116V6",1)+samples(5,t=>{
          const sigma=.47+1.05*t;
          return curve(x=>[7+198*x,111-47*exp(-.5*((x-.5)*8/sigma)**2)/sigma],1.5,120);
        });
      },
      // F07 例 1 的两模态热流。横轴为空间，向右上方为时间 τ=κπ²t。
      F() {
        const surface=(x,t)=>[6+148*x+52*t,100-48*t-43*(exp(-t)*sin(PI*x)+exp(-9*t)*sin(3*PI*x))];
        return samples(8,(s,i)=>curve(x=>surface(x,s*s),i===0?2.2:1.2))+
          samples(20,x=>curve(t=>surface(x,t),.83,32));
      }
    };
    return '<svg aria-hidden="true" focusable="false" viewBox="0 0 212 126">'+plates[id]()+'</svg>';
  }

  function sidebar(l) {
    contents.innerHTML = '<h2>全书目录<small>'+lessons.length+' 课</small></h2>'+each(modules,m =>
      '<details name="volumes"'+(m.id===l.module?" open":"")+'><summary><span>'+m.id+
      '</span>'+escape(m.title)+'</summary>'+each(m.lessons,jump)+'</details>');
    const current = contents.querySelector('[href="#'+l.id+'"]');
    current.setAttribute("aria-current","page");
    const menu = contents.parentElement;
    menu.scrollTop = Math.max(0,current.offsetTop+current.offsetHeight+6-menu.clientHeight);
    outline.innerHTML = '<h2>本课导航</h2>'+each(Object.keys(sections),(id,i)=>
      '<a data-section="'+id+'" href="#'+l.id+'/'+id+'"><span>'+number(i+1)+'</span>'+sections[id]+'</a>')+
      (l.requires.length ? '<h3>先修课程</h3>'+each(l.requires,jump) : "");
  }
  function notes(l) {
    return '<div class="endnotes">'+
      each(l.related,r=>{

        const name="数谱 Sumphony "+r.id;
        const label=r.id==="E19" ? name : external("../../../../LINZHI/MathMaster/site/"+r.id+".html",
          name+"　"+escape(r.title)+" ↗");
        return '<h3>'+label+'</h3>'+para(r.connection.replaceAll("数林","数谱"));
      })+
      '<h3>后续学习</h3>'+para(l.recommendation.replaceAll("数林","数谱"))+group(l.next)+'</div>';
  }
  function render(l) {
    const position = lessons.indexOf(l), module = modules.find(m=>m.id===l.module);
    const heading = id => '<h2 id="'+id+'"><span class="number">'+number(Object.keys(sections).indexOf(id)+1)+
      '</span>'+sections[id]+'</h2>';
    const sub = (label,name) => '<h3><span class="'+(/\d/.test(label)?"number":"term")+'">'+label+'</span>'+math(name)+'</h3>';
    const pager = (id,lesson,label) => {
      const link=$("#"+id);
      link.hidden=!lesson;
      if (!lesson) return "";
      link.href="#"+lesson.id;
      link.title=lesson.id+" "+lesson.title;
      return '<a href="'+link.hash+'"><span>'+label+'　'+lesson.id+'</span><b>'+escape(lesson.title)+'</b></a>';
    };
    document.title = l.id+"　"+l.title+" · "+title+" · 数谱 Sumphony · 知谱 Prismind";
    $("#original").href=source+"index.html#"+l.id;
    $("#returnShelf").href="../../../../LINZHI/KnowledgeGrove/index.html#books/"+({"A01":"sumphony/proof/1","A02":"sumphony/proof/1","A03":"sumphony/proof/1","A04":"sumphony/proof/1","A05":"sumphony/proof/1","A06":"sumphony/proof/1","A07":"sumphony/proof/1","A08":"sumphony/proof/1","A09":"sumphony/proof/1","A10":"sumphony/proof/1","B01":"sumphony/proof/2","B02":"sumphony/proof/2","B03":"sumphony/proof/2","B04":"sumphony/proof/2","B05":"sumphony/proof/2","B06":"sumphony/proof/2","B07":"sumphony/proof/2","B08":"sumphony/proof/2","B09":"sumphony/proof/2","B10":"sumphony/proof/2","C01":"sumphony/analysis/1","C02":"sumphony/analysis/1","C03":"sumphony/analysis/1","C04":"sumphony/analysis/1","C05":"sumphony/analysis/1","C06":"sumphony/analysis/1","C07":"sumphony/analysis/1","C08":"sumphony/analysis/1","C09":"sumphony/analysis/1","C10":"sumphony/analysis/1","D01":"sumphony/analysis/2","D02":"sumphony/analysis/2","D03":"sumphony/analysis/2","D04":"sumphony/analysis/2","D05":"sumphony/analysis/2","D06":"sumphony/analysis/2","D07":"sumphony/analysis/2","D08":"sumphony/analysis/2","D09":"sumphony/analysis/2","D10":"sumphony/analysis/2","F01":"sumphony/analysis/3","F02":"sumphony/analysis/3","F03":"sumphony/analysis/3","F04":"sumphony/analysis/3","F05":"sumphony/analysis/3","F06":"sumphony/analysis/3","F07":"sumphony/analysis/3","F08":"sumphony/analysis/3","F09":"sumphony/analysis/3","F10":"sumphony/analysis/3","E01":"sumphony/probability/5","E02":"sumphony/probability/5","E03":"sumphony/probability/5","E04":"sumphony/probability/5","E05":"sumphony/probability/5","E06":"sumphony/probability/5","E07":"sumphony/probability/5","E08":"sumphony/probability/5","E09":"sumphony/probability/5","E10":"sumphony/probability/5"}[l.id]||"sumphony/P01/"+l.module);
    sidebar(l);
    main.innerHTML = '<article aria-labelledby="headline"><div class="chapter" data-module="'+l.module+'">'+
      '<div class="eyebrow"><b class="number">'+l.id+'</b><span>'+escape(module.title)+'</span></div>'+
      '<h1 id="headline">'+math(l.title)+'</h1>'+engraving(l.module)+'</div>'+
      '<p class="question">'+math(l.question)+'</p>'+
      '<details class="intro" id="intro"><summary>学习目标与先修知识</summary>'+
      '<p><b class="label">目标</b>'+math(l.goal)+'</p><p><b class="label">先修</b>'+
      math(l.prior)+'</p>'+group(l.requires)+'</details>'+
      heading("theory")+each(l.theory,para)+
      '<p class="intuition"><b>直观理解</b>'+math(l.intuition)+'</p>'+
      heading("theorem")+each(l.definitions,(d,i)=>sub("定义"+(l.definitions.length>1?" "+(i+1):""),d.name)+para(d.text))+
      '<div class="theorem">'+sub("定理",l.theorem.name)+para(l.theorem.text)+'</div>'+
      '<details class="proof" id="proof"><summary>关键证明</summary>'+each(l.proof,para)+'</details>'+
      heading("examples")+each(l.examples,(e,i)=>'<h3>例 '+(i+1)+'</h3>'+para(e.problem)+
        '<p><b class="label">解</b>'+math(e.solution)+'</p>')+
      '<p class="intuition"><b>辨析</b>'+math(l.warning)+'</p>'+
      heading("exercises")+each(l.exercises,(e,i)=>'<section class="problem">'+sub("练习 "+(i+1),e.level)+
        para(e.problem)+'<details><summary>查看解答</summary>'+para(e.solution)+'</details></section>')+
      '<fieldset class="quiz"><legend><span class="label">随堂自测</span>'+math(l.check.prompt)+'</legend>'+
      each(l.check.options,(o,i)=>'<label><input type="radio" name="answer" value="'+i+'"><span>'+math(o)+'</span></label>')+
      '<output aria-live="polite"></output></fieldset>'+
      heading("sources")+notes(l)+'</article><nav class="pager" aria-label="相邻课程">'+
      pager("previous",lessons[position-1],"上一课")+pager("next",lessons[position+1],"下一课")+'</nav>';
    $(".quiz").onchange = e => {
      const message = Number(e.target.value) === l.check.answer ? "正确。" : "再想一想。";
      $(".quiz output").innerHTML = message+math(l.check.explanation);
      fit();
    };
    fit();
    document.fonts.ready.then(fit);
  }
  // 超长数学表达式独立换行并保留局部横向滚动，避免把整页撑宽。
  function fit() {
    const formulas = [...main.querySelectorAll(".inlineeq")].filter(el=>el.clientWidth);
    const large = formulas.map(el=>{
      const line=el.closest("p,legend,h1,h2,h3,label,output") || main;
      return el.scrollWidth>line.clientWidth+2;
    });
    formulas.forEach((el,i)=>el.classList.toggle("scrollEq",large[i]));
  }
  function highlight() {
    let active = "theory";
    for (const id in sections) if ($("#"+id).getBoundingClientRect().top < 135) active=id;
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active="sources";
    for (const link of outline.querySelectorAll("[data-section]")) {
      if (link.dataset.section===active) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    }
  }
  function dismiss() {
    if(!drawer.open) return;
    drawer.close();
    restore();
  }
  function restore() {
    $(".left").append(contents);
    $(".right").append(outline);
  }
  for (const button of document.querySelectorAll("[data-nav]")) {
    button.onclick = () => {
      const panel=$("#"+button.dataset.nav);
      drawer.append(panel);
      drawer.setAttribute("aria-label",panel.getAttribute("aria-label"));
      drawer.showModal();
      drawer.scrollTop=0;
      const active=panel.querySelector("[aria-current]");
      if(active && active.getBoundingClientRect().bottom>innerHeight) active.scrollIntoView({block:"center"});
    };
  }
  drawer.onclose=restore;
  drawer.onclick=e=>{
    if(e.target.closest("a") || (e.target===drawer && e.clientX>drawer.clientWidth)) dismiss();
  };
  let current="";
  function route() {
    const [id,part]=location.hash.slice(1).split("/");
    const lesson=index.get(id) || index.get(id==="main" ? current : "F07") || index.get("F07");
    dismiss();
    if (current!==lesson.id) {
      current=lesson.id;
      render(lesson);
      main.focus({preventScroll:true});
    }
    const target=main.querySelectorAll("[id]");
    const item=[...target].find(el=>el.id===part);
    if (item) {
      if (item.matches("details")) item.open=true;
      item.scrollIntoView({block:"start"});
    } else {
      window.scrollTo(0,0);
      if (id==="main") main.focus({preventScroll:true});
    }
    highlight();
  }
  $("#book").textContent=title;
  window.addEventListener("hashchange",route);
  window.addEventListener("scroll",highlight,{passive:true});
  window.addEventListener("resize",()=>{fit();highlight()});
  main.addEventListener("toggle",()=>{fit();highlight()},true);
  document.addEventListener("click",e=>{
    if (e.target.closest("a")?.getAttribute("href")===location.hash) route();
  });
  route();
})();
