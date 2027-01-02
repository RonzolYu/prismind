/* 工坊页：入口取自同一份目录数据，课程和路线仍在原页面打开。 */
(()=>{
  'use strict';
  const P=window.PORTAL,T=window.TOPICS;
  if(!P||!T)return;
  const $=s=>document.querySelector(s);
  const node=(tag,cls='',text='')=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
  const published=P.edition==='prismind';
  const winter=!published&&new URLSearchParams(location.search).get('from')==='winter';
  if(winter)document.documentElement.dataset.edition='winter';
  const portal=published?'index.html':winter?'冬季版.html':'黑白版.html';
  // 目录数据已换成黑白版课程副本的地址，冬季版用户仍回原课程站。
  const original=url=>winter?url.replace(/^mono\/courses\//,'../../'):url;
  const schools=new Map(P.schools.map(s=>[s.id,s]));
  const site=(id,hash='')=>{
    const home=original(schools.get(id).site).split('#')[0];
    return hash.startsWith('#')||!hash?home+hash:home.replace(/[^/]*$/,hash);
  };
  const anchor=(text,url,cls='')=>{
    const a=node('a',cls,text);a.href=url;
    if(!url.startsWith('#')){a.target='_blank';a.rel='noopener'}
    return a;
  };
  for(const a of document.querySelectorAll('[data-portal]'))a.href=portal+a.dataset.portal;

  // 分册可以收别的课程站的课，联读按课现在所在的谱归类。
  const shelf=new Map();
  for(const [name,en,,ids] of P.spectra)for(const id of ids)shelf.set(id,{name,en});
  const byName=new Map(P.spectra.map(([name,en])=>[en,{name,en}]));
  const place=new Map();
  for(const v of P.volumes||[])for(const u of v.units||[])for(const id of u.rows)place.set(id,{...byName.get(v.spectrum),volume:v.short});
  const lessons=new Map(P.lessons.map(l=>{
    const uid=l.school+'/'+l.code;
    return [uid,{uid,title:l.title,code:l.code,...(place.get(uid)||{...shelf.get(l.school),volume:''})}];
  }));
  const links=[],met=new Set();
  for(const l of P.lessons)for(const b of l.bridges||[]){
    const a=l.school+'/'+l.code,key=[a,b.uid].sort().join('|');
    if(met.has(key)||!lessons.has(b.uid))continue;
    met.add(key);
    links.push({a:lessons.get(a),b:lessons.get(b.uid),note:[...new Set(b.reasons.map(r=>r.note))].join('　')});
  }

  const tracks=[...new Set(T.map(t=>t.track).filter(Boolean))];
  const spoken=window.LISTENING.tracks;
  const Tree=window.KnowledgeTree;
  const tools=[
    {id:'tree',name:'知谱树',art:'shop-tree',url:'#tree',amount:Tree.domains+' 个领域，'+Tree.spectra+' 谱，'+Tree.volumes+' 册',
      desc:'从中心走向全部学科，可以一层层点到每一课。',chips:[]},
    {id:'routes',name:'学习路线',art:'shop-routes',url:portal+'#routes',amount:T.length+' 条',
      desc:'从一个问题出发，按顺序走过几门课。新路线末尾有一道自测题。',
      chips:tracks.map(t=>[t,portal+'#routes/'+T.find(x=>x.track===t).id])},
    {id:'links',name:'跨课联读',art:'shop-links',url:'#links',amount:links.length+' 对',
      desc:'同一个问题，两门课怎样讲。每一对都写明相关的理由。',
      chips:['Sumphony','Reasonance','Linguaria'].filter(en=>links.some(x=>x.a.en===en||x.b.en===en)).map(en=>[byName.get(en).name,'#links/'+en])},
    {id:'listening',name:'磨耳朵',art:'shop-listen',url:portal+'#listen',amount:spoken.length+' 门语言，'+spoken.reduce((n,t)=>n+t.chapters.length,0)+' 课',
      desc:'听各门语言的对话与课文，可以连听，也可以自编多语列表。',chips:spoken.map(t=>[t.language,original(t.site)])},
    {id:'algorithms',name:'算法演示台',art:'book-P46',school:'P46',hash:'#bench',
      desc:'看排序、树、图和动态规划一步步怎样走，可以换成自己的数据。',chips:[['力扣题单','#problems']]},
    {id:'ear',name:'练耳房',art:'shop-ear',school:'yi',hash:'#ear',
      desc:'听音、听旋律、听和声，也练视唱与打拍，可以开麦核对音高。',chips:[]},
    {id:'circuit',name:'电路实验台',art:'folio-P13',school:'P13',hash:'#bench',
      desc:'拖动元件连成电路，看电压、电流和波形怎样变化。',chips:[['公式速查','#lookup']]},
    {id:'interview',name:'模拟面试',art:'folio-P31',school:'P31',hash:'#mock',
      desc:'教师资格面试从抽题练到答辩：备课、两道规定问题、试讲、追问，练完只改一处。',chips:[['单练试讲','#mock/teach'],['抽两题','#pair']]},
    window.DEBATE&&{id:'dialogue',name:'哲学对话',art:'folio-zhe',url:original(window.DEBATE.url),amount:window.DEBATE.count+' 课',
      desc:'坐到哲学家对面，或者坐到他的位子上。每次选一句话，一步步推出这一课的思想。',
      chips:[['神学',original(window.DEBATE.url)+'#shen'],['马列毛',original(window.DEBATE.url)+'#ma']]}
  ].filter(t=>t&&(!t.school||schools.has(t.school)));
  for(const t of tools){
    const card=node('article','tool');
    card.dataset.tool=t.id;
    const img=node('img','ink');img.alt='';img.src='mono/art/'+t.art+'.svg';
    const info=node('div'),title=node('h2');
    title.append(anchor(t.name,t.url||site(t.school,t.hash)));
    info.append(title,node('p','',t.desc));
    if(t.amount)info.append(node('div','amount',t.amount));
    if(t.chips.length){
      const row=node('div','chips');
      for(const [text,to] of t.chips)row.append(anchor(text,t.school?site(t.school,to):to));
      info.append(row);
    }
    card.append(img,info);
    $('#tools').append(card);
  }
  const benches=[
    ['P02','反应扩散实验','#lab/reaction','调参数，看斑点和条纹怎样长出来。'],
    ['P03','抛体实验','#A02/lab','改初速与角度，比较轨迹。'],
    ['P03','陀螺、氢原子与直线拟合','../supplement/index.html#demos','改变转速、量子数和误差，看进动曲线、电子分布与拟合残差。'],
    ['P52','场线、漂移与电磁波','#demos','改变电荷、磁场、入射角和负载，看场线、轨迹、反射与驻波。'],
    ['P53','分子、等温线与伊辛模型','#demos','改变温度、体积和化学势，看速率分布、两相共存、自旋排列和占据数。'],
    ['P54','透镜、衍射与波片','#demos','移动透镜和物体，改变缝数、孔径与波片，看成像、衍射图样和偏振椭圆。'],
    ['P55','衍射、声子与能带','#demos','换晶体结构，改变质量比、势垒和温度，看衍射峰、晶格振动、能带与载流子浓度。'],
    ['P04','模拟考试','#exam','限时做一套概率统计题。'],
    ['P23','时间片实验','#lab','比较几种调度策略，看进程怎样轮流占用处理器。'],
    ['P24','网格实验','#lab','调整布局，看网页怎样排列。'],
    ['P25','并发写入','#lab','两个窗口同时写入，会丢掉谁的？'],
    ['P26','延迟实验','#lab','看少数慢请求怎样拉高 P95。'],
    ['P15','世界语言地图','map/index.html','按语系和地区查语言的分布。'],
    ['P22','互动年表','#map','对照不同地区同一时期的事件。'],
    ['P80','全景光谱','#map','按几项维度比较政治流派。'],
    ['P30','项目对照','#compare','并排比较科研项目的申报条件。'],
    ['P31','抽两题','#pair','随机抽两道面试题，限时连答。'],
    ['P20','公式图鉴','#atlas','查魔方的 OLL 与 PLL 公式。'],
    ['P33','转头看光影','#lesson/B01','转动头像、换光源，看面部明暗。'],
    ['P37','换背景看颜色','#lesson/A02','同一块颜色放在不同背景上。'],
    ['P47','曲面、向量与若尔当块','#bench','移动平面、向量和坐标轴，看截线、线性相关与反复作用的结果。'],
    ['zhi','三个词的注意力','#F04/lab','改一个词的值，看输出变了而权重没有变。'],
    ['zhi','上下文与键值缓存','#F12/lab','改上下文长度，看缓存省下多少重复计算。'],
    ['zhi','梯度下降的步长','#D06/lab','调步长，看损失是下降、来回摆动还是发散。'],
    ['zhi','决策阈值','#D09/lab','移动阈值，看误报和漏报怎样此消彼长。'],
    ['zhi','全部实验','#labs','从操作系统到科学机器学习，按课挑一个动手改参数。'],
    ['shi','从选票到席位','#politics/election','同样的选票换一种分配规则，看席位怎样变。'],
    ['shi','选区怎样划','#politics/district','选票不动，只改分界线，看多数落到谁手里。'],
    ['shi','谁能组阁','#politics/coalition','改各党席位和过半门槛，看哪些联盟能成立。'],
    ['shi','同一对港口，两种投影','#data/projection','移动两个港口，比较图上直线与球面最短路。'],
    ['shi','绕航的成本','#data/route','改运费、天数和时间成本，看哪条航线更便宜。'],
    ['shi','辛普森悖论','#data/simpson','改两组人数，看分组与合计的结论怎样相反。'],
    ['shi','新证据怎样改变概率','#data/bayes','换先验和证据强度，看判断该调整多少。'],
    ['shi','历史年份与地图','#map/EA','拖动年份，看同一年各地发生了什么。'],
    ['shi','新闻工作台','#news/port','把时间停在当天，看当时能得出什么结论。'],
    ['P07','四十八个情境','#cases','先作判断，读完后续再判断一次。'],
    ['yin','两个声音的相位与叠加','#E03/lab','改相位差，看两列波相加还是相消。'],
    ['yin','谐波与音色','#E04/lab','逐个加上谐波，听音高不变时音色怎样变。'],
    ['yin','共振与驻波','#E05/lab','改管长和两端开闭，看共振频率怎样移动。'],
    ['yin','语音分段与共振峰','#E08/lab','在声谱图上选一段元音，读两个共振峰。'],
    ['yin','滤波与均衡','#E13/lab','切掉高频或低频，听哪些音先变模糊。'],
    ['P32','第一眼落在哪里','#lesson/A01/lab','一次只改一样，看视线先去哪里。'],
    ['P34','局部遮盖和全脸覆盖','#lesson/B01/lab','换遮盖方式和光线，比较底色的痕迹。'],
    ['P35','镜头机位','#lesson/B03/lab','改镜头高低和远近，看脸与肩的比例。'],
    ['P36','点选衣橱','#lesson/C02/lab','用同一件外套配三个场合。'],
    ['P38','换一副眼镜','#lesson/C03/lab','换框形、粗细和帽子，看脸上的重点。'],
    ['P39','香气时间线与香轮','#lesson/D01/lab','拨动时间，看前、中、后调怎样接替。'],
    ['P41','上半身的肌肉','#lesson/B02/lab','点一块肌肉，看它在哪里、带动什么动作。'],
    ['P41','皮节','#lesson/A06/lab','点一节神经，看它照看哪一条皮肤。'],
    ['P42','器官在这里，疼在那里','#lesson/A03/lab','点一个器官，看牵涉痛常出现的位置。'],
    ['P42','什么时候不能等','#lesson/C01/lab','按部位和急缓查需要就医的信号。'],
    ['P43','调整一个餐盘','#lesson/C01/lab','比较三种搭配，看少了哪一类食物。'],
    ['P43','读一张营养标签','#lesson/C02/lab','点标签上的每一项，看它说明什么。'],
    ['P44','漏服一次以后','#lesson/A04/lab','比较按时、漏服和加倍，看血药浓度曲线。'],
    ['P44','感冒药里的重复成分','#lesson/C02/lab','一样样加上去，看哪种成分重复了。'],
    ['P10','找菜与份量换算','#recipes','按手头食材找菜，改人数后照步骤计时。'],
    ['P10','风味室','#flavor','并排比较两杯，把闻到的和尝到的分开说。']
  ];
  // 动手实验按领域分组，组内按总谱顺序。#labs 看全部，#labs/society 只看一组。
  const fold=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu,'');
  const FEW=9,order=new Map(P.spectra.map(([name],i)=>[name,i]));
  // 公开站的码谱、世谱、声谱是阅读版，实验单独放在 lab 页。
  const labSite=(id,hash)=>published&&/^(zhi|shi|yin)$/.test(id)?site(id,'lab/index.html'+hash):site(id,hash);
  const groups=[['science','科学'],['society','社会'],['art','艺术'],['life','生活']].map(([id,name])=>({id,name,rows:[],open:false}));
  for(const [id,name,hash,note] of benches){
    if(!schools.has(id))continue;
    const spec=shelf.get(id).name,a=anchor('',labSite(id,hash),'bench');
    a.append(node('small','',spec),node('strong','',name),node('span','',note));
    if(spec==='医谱')a.append(node('em','','学习用图，不能代替就诊'));
    groups.find(g=>g.id===P.spectra[order.get(spec)][4]).rows.push({a,at:order.get(spec),text:fold(spec+name+note)});
  }
  for(const g of groups){
    g.rows.sort((x,y)=>x.at-y.at);
    g.box=node('section','benchGroup');g.box.dataset.group=g.id;
    const head=node('h3','',g.name),grid=node('div','benchGrid'),more=node('button','','');
    head.id='labs-'+g.id;g.box.setAttribute('aria-labelledby',head.id);
    grid.append(...g.rows.map(r=>r.a));more.type='button';g.more=more;
    more.onclick=()=>{g.open=true;labs();g.rows[FEW].a.focus()};
    g.box.append(head,grid,more);$('#benches').append(g.box);
  }
  const choice=(text,n,on,to)=>{
    const b=node('button','',text);b.type='button';b.setAttribute('aria-pressed',String(on));
    b.append(node('small','',String(n)));
    b.onclick=()=>{location.hash=to};
    return b;
  };
  let group='';
  const benchCount=groups.reduce((n,g)=>n+g.rows.length,0);
  function labs(){
    const words=$('#labQuery').value.split(/\s+/u).map(fold).filter(Boolean);
    let found=0;
    for(const g of groups){
      const all=g.open||group===g.id||words.length>0;
      let n=0;
      for(const r of g.rows){
        const hit=(!group||group===g.id)&&words.every(w=>r.text.includes(w));
        r.a.hidden=!hit||!all&&n>=FEW;
        if(hit)n++;
      }
      found+=n;g.box.hidden=!n;
      g.more.hidden=all||n<=FEW;
      g.more.textContent='展开其余 '+(n-FEW)+' 个';
    }
    $('#labCount').textContent=found?(words.length||group?'找到 '+found+' 个实验':''):'没有匹配的实验，请换一个词或分组。';
    $('#labGroups').replaceChildren(choice('全部',benchCount,!group,'labs'),...groups.map(g=>choice(g.name,g.rows.length,group===g.id,'labs/'+g.id)));
  }
  $('#labQuery').oninput=labs;

  // 跨课联读：#links、#links/谱、#links/谱/对读的谱
  let first='',second='',shown=30;
  const touch=(x,en)=>x.a.en===en||x.b.en===en;
  const facing=(x,en)=>x.a.en===en?x.b:x.a;
  const lessonLink=l=>{
    const a=anchor('',portal+'#'+encodeURIComponent(l.uid).replace(/%2F/g,'/'));
    a.append(node('small','',[l.name,l.volume,l.code].filter(Boolean).join(' · ')),node('strong','',l.title));
    return a;
  };
  function reading(){
    const mine=first?links.filter(x=>touch(x,first)):links;
    const row=[choice('全部',links.length,!first,'links')];
    for(const {name,en} of byName.values()){
      const n=links.filter(x=>touch(x,en)).length;
      if(n)row.push(choice(name,n,en===first,'links/'+en));
    }
    $('#first').replaceChildren(...row);
    const others=new Map();
    if(first)for(const x of mine){const en=facing(x,first).en;others.set(en,(others.get(en)||0)+1)}
    $('#second').replaceChildren(...first?[choice('不限',mine.length,!second,'links/'+first),
      ...[...others].sort((a,b)=>b[1]-a[1]).map(([en,n])=>choice(en===first?'谱内':byName.get(en).name,n,en===second,'links/'+first+'/'+en))]:[]);
    list();
  }
  function list(){
    const words=$('#linkQuery').value.split(/\s+/u).map(fold).filter(Boolean);
    const hits=links.filter(x=>(!first||touch(x,first))&&(!second||facing(x,first).en===second)&&
      words.every(w=>fold([x.a.name,x.a.volume,x.a.code,x.a.title,x.b.name,x.b.volume,x.b.code,x.b.title,x.note].join(' ')).includes(w)));
    $('#pairCount').textContent=hits.length?hits.length+' 对联读':'没有匹配的联读，请换一个关键词或谱。';
    $('#pairs').replaceChildren(...hits.slice(0,shown).map(x=>{
      const [l,r]=first&&x.a.en!==first?[x.b,x.a]:[x.a,x.b];
      const box=node('article','pair');
      box.append(lessonLink(l),node('i','','⇄'),lessonLink(r),node('p','',x.note));
      return box;
    }));
    const more=$('#morePairs');
    more.hidden=hits.length<=shown;
    more.textContent='再看 '+Math.min(30,hits.length-shown)+' 对';
  }
  $('#pairTotal').textContent=links.length+' 对';
  $('#linkQuery').oninput=()=>{shown=30;list()};
  $('#morePairs').onclick=()=>{shown+=30;list()};
  Tree.mount($('#grove'),portal);
  $('#treeTotal').textContent=Tree.domains+' 个领域，'+Tree.spectra+' 谱';
  const views={tree:['知谱树','#treeTitle'],links:['跨课联读','#readingTitle']};
  let current='';
  function go(){
    const [page,...rest]=decodeURIComponent(location.hash.slice(1)).split('/'),[a='',b='']=rest;
    const view=views[page],was=current;
    current=view?page:'';
    $('#front').hidden=!!view;$('#grove').hidden=page!=='tree';$('#reading').hidden=page!=='links';
    document.title=(view?view[0]+' · ':'')+'工坊 · 知谱 Prismind';
    const bench=page==='more'||page==='labs',next=page==='labs'&&groups.some(g=>g.id===a)?a:'';
    const again=page==='labs'&&document.activeElement?.closest('#labGroups');
    if(!view){group=next;labs()}
    for(const x of document.querySelectorAll('nav a'))x.toggleAttribute('aria-current',view?x.hash==='#'+page:x.hash===(bench?'#labs':'#tools'));
    if(view){
      if(page==='links'){first=byName.has(a)?a:'';second=first&&byName.has(b)?b:'';shown=30;reading()}
      if(was!==page){window.scrollTo(0,0);$(view[1]).focus({preventScroll:true})}
      if(page==='tree')Tree.show(rest.join('/'));
    }else if(again){
      $('#labGroups [aria-pressed=true]').focus({preventScroll:true});
    }else if(bench||was){
      const target=$(bench?'#more':'#tools');
      if(bench)target.scrollIntoView();else window.scrollTo(0,0);
      target.focus({preventScroll:true});
    }
  }
  $('#edition').textContent='工坊　·　'+tools.length+' 项功能，'+benchCount+' 个实验';
  $('#load-error').hidden=true;
  addEventListener('hashchange',go);
  go();
})();
