/* 实验共用的小工具。课名取自公开阅读版，地点与年份为精简数据。 */
(()=>{
  'use strict';
  const $=(s,r=document)=>r.querySelector(s);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths={
    search:'M21 21l-5-5 M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0',close:'M5 5l14 14M5 19L19 5',arrow:'M3 12h17m-6-6 6 6-6 6',
    layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',zoom:'M4 12h16M12 4v16',minus:'M4 12h16',expand:'M4 9V4h5M15 4h5v5M4 15v5h5M20 15v5h-5',
    target:'M2 12h5m10 0h5M12 2v5m0 10v5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',pin:'M19 10q0 5-7 12Q5 15 5 10a7 7 0 0 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    down:'M6 9l6 6 6-6',play:'M7 4l13 8-13 8z',pause:'M8 5v14M16 5v14',list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5'
  };
  const icon=(n,s=18)=>`<svg class="icon" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]||''}"/></svg>`;
  const KEY='prismind.shi.labs.v1',isMap=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const stamp=t=>typeof t==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t);
  // 坏掉的部分单独丢弃，其余记录照常恢复。
  function restore(v){
    const s={};
    if(!isMap(v))return s;
    const m=v.map;
    if(isMap(m)&&[m.x,m.y,m.z,m.year].every(Number.isFinite)&&m.z>=1&&m.z<=14&&m.year>=1648&&m.year<=2026&&isMap(m.layers))s.map=m;
    if(isMap(v.politics))s.politics=v.politics;
    const p=v.press;
    if(isMap(p)&&['clips','snapshots','predictions'].every(k=>Array.isArray(p[k]))&&['cut','drafts','frozen'].every(k=>isMap(p[k]))&&
      Object.values(p.cut).every(stamp)&&p.clips.every(c=>isMap(c)&&stamp(c.pub)&&/^N\d+$/.test(c.id)&&typeof c.title==='string'&&typeof c.body==='string'&&typeof c.source==='string')&&
      Object.values(p.drafts).every(d=>isMap(d)&&Array.isArray(d.claims)&&Array.isArray(d.explanations)&&typeof d.body==='string')&&
      p.snapshots.every(r=>isMap(r)&&stamp(r.cut)&&isMap(r.draft)&&Array.isArray(r.draft.claims)&&Array.isArray(r.draft.explanations)&&Array.isArray(r.visible))&&
      p.predictions.every(r=>isMap(r)&&Array.isArray(r.p)&&r.p.length===3&&r.p.every(Number.isFinite)&&typeof r.stamp==='string'))s.press=p;
    return s;
  }
  let state={},tid;
  try{state=restore(JSON.parse(localStorage.getItem(KEY)))}catch{}
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(state));$('#warning').hidden=true;return true}
    catch{$('#warning').textContent='浏览器存储不可用或已满，当前记录只留在这个页面里。';$('#warning').hidden=false;return false}
  }
  function toast(msg){$('#toast').textContent=msg;clearTimeout(tid);tid=setTimeout(()=>$('#toast').textContent='',2400)}
  function download(name,text,type='text/plain'){
    const a=document.createElement('a');a.download=name;
    a.href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  function modal(title,html){
    const d=$('#dialog');
    d.innerHTML=`<div class="row between"><h2>${esc(title)}</h2><button class="plain" aria-label="关闭">${icon('close',22)}</button></div>${html}`;
    $('button',d).onclick=()=>d.close();
    if(!d.open)d.showModal();
    d.scrollTop=0;
  }
  const rows=Object.fromEntries(window.PUBLIC_COURSE.rows.map(r=>[r.id,r]));
  const lessonUrl=id=>'../index.html#'+rows[id].hash;
  const lesson=id=>`<a href="${lessonUrl(id)}">${id} ${esc(rows[id].title)}</a>`;
  const link=(url,label,cls='')=>`<a ${cls?`class="${cls}"`:''} href="${esc(url)}" ${/^https?:/.test(url)?'target="_blank" rel="noopener"':''}>${label}</a>`;
  let land;
  function landImage(){
    if(land)return land;
    land=document.createElement('canvas');land.width=2880;land.height=1440;land.naturalWidth=2880;
    const c=land.getContext('2d'),k=land.width/36000;
    const trace=list=>{
      c.beginPath();
      for(const l of list)for(let i=0;i<l.length;i+=2)c[i?'lineTo':'moveTo'](1440+l[i]*k,720-l[i+1]*k);
    };
    c.fillStyle='#c6e0e5';c.fillRect(0,0,2880,1440);
    c.fillStyle='#e7e2c9';trace(window.GEOGRAPHY.land);c.fill('evenodd');
    c.strokeStyle='#52766b';c.lineWidth=1.4;c.stroke();
    c.strokeStyle='#6c674d80';c.lineWidth=1;trace(window.GEOGRAPHY.border);c.stroke();
    return land;
  }
  const regions={EA:'东亚',SE:'东南亚',SA:'南亚',CA:'中亚',ME:'中东',EU:'欧洲',RU:'俄罗斯',NA:'北美',LA:'拉美',AF:'非洲',OC:'大洋洲'};
  const showEvent=e=>modal(e.year+' 年 · '+regions[e.region],`<p>${esc(e.title)}</p><p>${lesson(e.lesson)}</p>`);
  window.S={$,esc,icon,save,state,toast,modal,download,regions,lesson,lessonUrl,link,landImage,showEvent,data:{"events":[{"year":1648,"region":"EU","x":7.63,"y":51.96,"lesson":"G01","title":"《明斯特和约》确认附条件的结盟权"},{"year":1791,"region":"LA","x":-72.2,"y":19.7,"lesson":"G02","title":"圣多明各被奴役者起义"},{"year":1804,"region":"LA","x":-72.69,"y":19.45,"lesson":"G02","title":"海地宣布独立"},{"year":1815,"region":"EU","x":16.37,"y":48.21,"lesson":"G03","title":"维也纳会议重排欧洲秩序"},{"year":1825,"region":"LA","x":-72.34,"y":18.54,"lesson":"G02","title":"法国王令将补偿列作承认条件"},{"year":1838,"region":"LA","x":-72.34,"y":18.54,"lesson":"G02","title":"海地赔款重议"},{"year":1840,"region":"OC","x":174.08,"y":-35.27,"lesson":"F12","title":"《怀唐伊条约》签署"},{"year":1842,"region":"EA","x":118.8,"y":32.06,"lesson":"G03","title":"《南京条约》规定五口通商"},{"year":1860,"region":"EU","x":-0.01,"y":51.5,"lesson":"H01","title":"勇士号下水，蒸汽机与风帆并存"},{"year":1867,"region":"NA","x":-75.69,"y":45.42,"lesson":"F09","title":"加拿大《1867 年宪法法》规定联邦权限"},{"year":1895,"region":"EA","x":130.94,"y":33.95,"lesson":"F02","title":"《马关条约》签署"},{"year":1906,"region":"EU","x":-1.11,"y":50.8,"lesson":"H01","title":"无畏号完工，采用蒸汽轮机"},{"year":1910,"region":"EA","x":126.98,"y":37.56,"lesson":"F03","title":"日本吞并朝鲜"},{"year":1914,"region":"EU","x":18.41,"y":43.85,"lesson":"G04","title":"6月28日，萨拉热窝遇刺事件"},{"year":1914,"region":"EU","x":20.45,"y":44.81,"lesson":"G04","title":"7月23日，奥匈发出最后通牒"},{"year":1914,"region":"EU","x":16.37,"y":48.21,"lesson":"G04","title":"7月28日，奥匈对塞尔维亚宣战"},{"year":1914,"region":"RU","x":30.31,"y":59.94,"lesson":"G04","title":"8月1日，德国对俄国宣战"},{"year":1914,"region":"EU","x":2.35,"y":48.86,"lesson":"G04","title":"8月3日，德国对法国宣战"},{"year":1914,"region":"EU","x":-0.12,"y":51.5,"lesson":"G04","title":"8月4日，英国对德国宣战"},{"year":1916,"region":"EU","x":2.8,"y":50.05,"lesson":"H02","title":"英国马克Ⅰ型坦克首次参战"},{"year":1931,"region":"EA","x":123.4,"y":41.8,"lesson":"G05","title":"日本侵占中国东北"},{"year":1935,"region":"AF","x":38.75,"y":9.03,"lesson":"G05","title":"意大利入侵埃塞俄比亚"},{"year":1937,"region":"EA","x":116.22,"y":39.85,"lesson":"G06","title":"日本全面侵华"},{"year":1939,"region":"EU","x":21.01,"y":52.23,"lesson":"G06","title":"德国入侵波兰，欧洲大战爆发"},{"year":1940,"region":"EU","x":-0.1,"y":51.5,"lesson":"H01","title":"英国地面雷达预警网参与空情观察"},{"year":1941,"region":"NA","x":-77.04,"y":38.9,"lesson":"G06","title":"美国《租借法》建立援助机制"},{"year":1941,"region":"RU","x":37.62,"y":55.75,"lesson":"G06","title":"德国进攻苏联"},{"year":1941,"region":"NA","x":-157.97,"y":21.36,"lesson":"G06","title":"日本袭击珍珠港"},{"year":1942,"region":"OC","x":155,"y":-15,"lesson":"H01","title":"珊瑚海海战凸显海军航空的作用"},{"year":1944,"region":"NA","x":-71.44,"y":44.25,"lesson":"G07","title":"布雷顿森林会议筹划战后货币制度"},{"year":1945,"region":"EA","x":139.75,"y":35.5,"lesson":"G06","title":"日本签署投降书"},{"year":1945,"region":"EA","x":127,"y":38,"lesson":"F03","title":"朝鲜半岛分区受降"},{"year":1945,"region":"NA","x":-122.41,"y":37.77,"lesson":"G07","title":"《联合国宪章》在旧金山签署，当年生效"},{"year":1945,"region":"SE","x":105.84,"y":21.03,"lesson":"G08","title":"越南宣布独立"},{"year":1947,"region":"SA","x":77.2,"y":28.62,"lesson":"G09","title":"英属印度分治"},{"year":1947,"region":"EU","x":6.14,"y":46.2,"lesson":"G07","title":"《关税与贸易总协定》签署"},{"year":1948,"region":"EA","x":126.98,"y":37.56,"lesson":"F03","title":"朝鲜半岛南北分别建政"},{"year":1948,"region":"ME","x":34.78,"y":32.08,"lesson":"F07","title":"以色列建国，战争导致大批巴勒斯坦人流离失所"},{"year":1948,"region":"EU","x":13.4,"y":52.52,"lesson":"G08","title":"柏林封锁与空运开始"},{"year":1949,"region":"EA","x":116.39,"y":39.9,"lesson":"F02","title":"中华人民共和国成立"},{"year":1950,"region":"EA","x":127,"y":38,"lesson":"F03","title":"朝鲜战争全面爆发"},{"year":1951,"region":"EU","x":2.35,"y":48.86,"lesson":"F08","title":"《巴黎条约》为欧洲煤钢共同体奠基"},{"year":1953,"region":"EA","x":126.67,"y":37.96,"lesson":"F03","title":"《朝鲜停战协定》签署"},{"year":1954,"region":"SE","x":105.84,"y":21.03,"lesson":"G08","title":"日内瓦会议讨论越南停战与政治解决"},{"year":1955,"region":"SE","x":107.62,"y":-6.91,"lesson":"G09","title":"万隆会议讨论亚非合作"},{"year":1955,"region":"NA","x":-72.09,"y":41.35,"lesson":"H01","title":"鹦鹉螺号以核动力航行"},{"year":1956,"region":"ME","x":32.3,"y":30.59,"lesson":"F07","title":"埃及宣布将苏伊士运河公司国有化"},{"year":1956,"region":"EA","x":123.43,"y":41.8,"lesson":"H04","title":"中国首架国产喷气式歼击机首飞"},{"year":1957,"region":"AF","x":-0.19,"y":5.55,"lesson":"G09","title":"加纳独立"},{"year":1957,"region":"EU","x":12.49,"y":41.89,"lesson":"F08","title":"《罗马条约》签署"},{"year":1960,"region":"NA","x":-73.97,"y":40.75,"lesson":"G09","title":"联大通过非殖民化宣言"},{"year":1962,"region":"LA","x":-82.36,"y":23.11,"lesson":"G08","title":"古巴导弹危机"},{"year":1962,"region":"AF","x":3.06,"y":36.75,"lesson":"G09","title":"阿尔及利亚独立"},{"year":1967,"region":"SE","x":100.5,"y":13.75,"lesson":"F04","title":"东南亚国家联盟成立"},{"year":1967,"region":"ME","x":35.24,"y":31.78,"lesson":"F07","title":"以色列占领东耶路撒冷等地"},{"year":1971,"region":"EA","x":116.39,"y":39.9,"lesson":"F02","title":"联大第2758号决议处理中国代表权"},{"year":1971,"region":"SA","x":90.41,"y":23.81,"lesson":"F05","title":"孟加拉国独立"},{"year":1972,"region":"SA","x":77.17,"y":31.1,"lesson":"F05","title":"印巴签署《西姆拉协定》"},{"year":1972,"region":"RU","x":37.62,"y":55.75,"lesson":"G08","title":"美苏签署限制战略武器文件"},{"year":1972,"region":"EA","x":116.39,"y":39.9,"lesson":"F02","title":"中日联合声明发表"},{"year":1975,"region":"SE","x":106.7,"y":10.77,"lesson":"G08","title":"越南西贡政权结束"},{"year":1979,"region":"ME","x":31.23,"y":30.04,"lesson":"F07","title":"埃以签署和平条约"},{"year":1979,"region":"SA","x":69.21,"y":34.55,"lesson":"G08","title":"苏联入侵阿富汗"},{"year":1985,"region":"SA","x":90.41,"y":23.81,"lesson":"F05","title":"南亚区域合作联盟成立"},{"year":1987,"region":"EA","x":126.98,"y":37.56,"lesson":"B02","title":"韩国民主化转折"},{"year":1989,"region":"EU","x":13.4,"y":52.52,"lesson":"G10","title":"东欧多国政局变化"},{"year":1990,"region":"EU","x":13.4,"y":52.52,"lesson":"G10","title":"德国统一"},{"year":1991,"region":"RU","x":37.62,"y":55.75,"lesson":"G10","title":"苏联解体，俄罗斯延续联合国席位"},{"year":1991,"region":"CA","x":71.44,"y":51.16,"lesson":"F06","title":"中亚五国独立"},{"year":1991,"region":"LA","x":-57.64,"y":-25.28,"lesson":"F10","title":"《亚松森条约》为南方共同市场奠基"},{"year":1994,"region":"ME","x":35.54,"y":31.95,"lesson":"F07","title":"约旦与以色列签署和平条约"},{"year":1995,"region":"SE","x":100.5,"y":19.9,"lesson":"F04","title":"四国签署湄公河协定"},{"year":1998,"region":"CA","x":74.6,"y":42.87,"lesson":"F06","title":"锡尔河水能交换框架协议"},{"year":1998,"region":"EA","x":104.06,"y":30.67,"lesson":"H05","title":"歼-10 首飞"},{"year":1998,"region":"LA","x":-99.13,"y":19.43,"lesson":"F10","title":"墨西哥 PROGRESA 较早组开始领取补助"},{"year":2001,"region":"LA","x":-70.67,"y":-33.45,"lesson":"F10","title":"智利发展结构性财政余额规则"},{"year":2001,"region":"EA","x":116.39,"y":39.9,"lesson":"D10","title":"中国加入世界贸易组织"},{"year":2004,"region":"EU","x":19.04,"y":47.49,"lesson":"F08","title":"欧盟扩大，匈牙利等十国加入"},{"year":2006,"region":"EA","x":116.39,"y":39.9,"lesson":"H05","title":"歼-10 装备部队"},{"year":2007,"region":"EU","x":26.1,"y":44.43,"lesson":"F08","title":"罗马尼亚和保加利亚加入欧盟"},{"year":2011,"region":"EA","x":142,"y":38,"lesson":"F01","title":"东日本大地震冲击生产网络"},{"year":2011,"region":"OC","x":149.13,"y":-35.28,"lesson":"H06","title":"澳大利亚开始使用 KC-30A"},{"year":2012,"region":"ME","x":35.2,"y":31.9,"lesson":"F07","title":"巴勒斯坦取得联合国非会员观察员国地位"},{"year":2013,"region":"SA","x":90.26,"y":23.85,"lesson":"F05","title":"拉纳广场大楼倒塌，跨境安全协议随后签署"},{"year":2014,"region":"EU","x":34.1,"y":44.95,"lesson":"F08","title":"俄罗斯占领克里米亚并宣布并入"},{"year":2015,"region":"AF","x":32.53,"y":15.55,"lesson":"F11","title":"三国签署复兴大坝《原则宣言》"},{"year":2016,"region":"SE","x":114,"y":10,"lesson":"F04","title":"南海仲裁庭作出裁决，中国政府表示不接受"},{"year":2017,"region":"EA","x":121.47,"y":31.23,"lesson":"H03","title":"055 型首舰下水"},{"year":2019,"region":"EA","x":139.69,"y":35.69,"lesson":"F01","title":"日本调整对韩部分材料出口许可"},{"year":2020,"region":"NA","x":-99.13,"y":19.43,"lesson":"F09","title":"美墨加协定生效"},{"year":2020,"region":"EU","x":-0.12,"y":51.5,"lesson":"F08","title":"英国退出欧洲联盟"},{"year":2020,"region":"EA","x":120.38,"y":36.07,"lesson":"H03","title":"055 型南昌舰入列"},{"year":2021,"region":"AF","x":-0.19,"y":5.55,"lesson":"F11","title":"非洲大陆自贸区启动协定下贸易"},{"year":2021,"region":"CA","x":74.6,"y":42.87,"lesson":"F06","title":"吉尔吉斯斯坦修宪"},{"year":2021,"region":"OC","x":178.44,"y":-18.14,"lesson":"F12","title":"岛国论坛发表海域宣言"},{"year":2022,"region":"EU","x":30.52,"y":50.45,"lesson":"F08","title":"俄罗斯全面入侵乌克兰"},{"year":2022,"region":"NA","x":-75.69,"y":45.42,"lesson":"F09","title":"汽车原产地争端专家组发布最终报告"},{"year":2023,"region":"OC","x":168.32,"y":-17.73,"lesson":"F12","title":"联大请求国际法院发表气候咨询意见"},{"year":2024,"region":"OC","x":179.19,"y":-8.52,"lesson":"F12","title":"《法莱皮利联盟条约》生效"},{"year":2024,"region":"ME","x":32.35,"y":30.5,"lesson":"J06","title":"红海航运历史回放的观察节点"},{"year":2025,"region":"NA","x":-77.04,"y":38.9,"lesson":"H08","title":"美国空军公布 F-47 研制合同"}],"atlas":{"EA":[90,16,150,55,"青藏高原 92 33|华北平原 116 36|长江口 122 31.4|黄海 124 35|台湾岛 121 23.6|日本列岛 138 36"],"KR":[122,32,132.6,43.7,"鸭绿江下游 124.5 40|图们江口 130.7 42.4|平壤 125.76 39.04|首尔 126.98 37.56|釜山 129.07 35.18|济州岛 126.54 33.38"],"SE":[92,-12,142,25,"伊洛瓦底江口 95.3 16|湄公河三角洲 105.7 10|马六甲海峡 100.7 3.2|爪哇岛 110 -7.3|加里曼丹岛 114 0|吕宋岛 121 16"],"SA":[60,3,100,39,"印度河下游 68 26|喜马拉雅山脉 83 29|恒河平原 81.5 26|孟加拉湾 89 14|德干高原 77.5 17|斯里兰卡岛 80.7 7.5"],"CA":[43,32,90,57,"里海 51 42|咸海盆地 60 45|阿姆河中游 63 39|天山 80 42|帕米尔高原 73 38|哈萨克丘陵 68 49.5"],"ME":[24,11,65,44,"安纳托利亚 34 39|苏伊士运河 32.35 30.5|两河平原 45 32.7|伊朗高原 56 32|霍尔木兹海峡 56.4 26.55|曼德海峡 43.3 12.6"],"RU":[16,37,78,69,"波罗的海 19 57|喀尔巴阡山脉 24.5 47|黑海 34 43|东欧平原 37 56|伏尔加河口 48 46|乌拉尔山 60 59"],"EU":[-13,35,32,65,"英吉利海峡 -2 50|莱茵河口 4.3 52|北海 3 57|阿尔卑斯山 10.5 46.5|多瑙河中游 19 47|直布罗陀海峡 -5.6 36"],"NA":[-146,15,-53,66,"落基山脉 -113 48|大平原 -101 42|五大湖 -84 45|密西西比河口 -89.4 29.1|阿巴拉契亚山 -81 37|墨西哥高原 -102 23"],"LA":[-122,-57,-32,33,"墨西哥谷地 -99 19|巴拿马地峡 -79.6 9|安第斯山脉 -73 -13|亚马孙盆地 -60 -4|巴西高原 -48 -18|拉普拉塔河口 -57 -35"],"AF":[-22,-38,55,40,"撒哈拉沙漠 10 24|萨赫勒地带 0 15|尼罗河谷 31 25|刚果盆地 22 -2|东非大裂谷 36 -4|好望角 18.5 -34.4"],"OC":[104,-51,210,15,"新几内亚岛 143 -5|大分水岭 151 -29|托雷斯海峡 142.3 -10.5|新西兰南岛 170 -44|斐济群岛 178 -17.8|萨摩亚群岛 188 -14"],"WW":[-180,-90,180,90,"巴拿马 -79.6 9|直布罗陀 -5.6 36|苏伊士 32.35 30.5|好望角 18.5 -34.4|霍尔木兹 56.4 26.55|马六甲 100.7 3.2"],"WS":[-20,-90,340,90,"青藏高原 90 32|乌拉尔山 60 59|撒哈拉 10 23|落基山 -113 48|安第斯山 -73 -13|大分水岭 151 -29"],"IO":[12,-39,121,38,"好望角 18.5 -34.4|曼德海峡 43.3 12.6|霍尔木兹海峡 56.4 26.55|马六甲海峡 100.7 3.2|巽他海峡 105.8 -5.9|龙目海峡 115.75 -8.5"],"PN":[-82,7,-77,10.8,"巴拿马城 -79.52 8.98|科隆 -79.9 9.35|太平洋侧 -80 8|加勒比海侧 -78.6 10"]},"cities":[["梵蒂冈",12.45,41.9,"VA","Vatican City","Vatican","EU"],["圣马力诺",12.44,43.94,"SM","San Marino","San Marino","EU"],["瓦都兹",9.52,47.13,"LI","Vaduz","Liechtenstein","EU"],["洛班巴",31.2,-26.47,"SZ","Lobamba","eSwatini","AF"],["卢森堡",6.13,49.61,"LU","Luxembourg","Luxembourg","EU"],["帕利基尔",158.15,6.92,"FM","Palikir","Federated States of Micronesia","OC"],["马朱罗",171.38,7.1,"MH","Majuro","Marshall Islands","OC"],["富纳富提",179.22,-8.52,"TV","Funafuti","Tuvalu","OC"],["梅莱凯奥克",134.63,7.49,"PW","Melekeok","Palau","OC"],["比鄂-雷楼",-9.65,26.12,"EH","Bir Lehlou","Western Sahara","AF"],["摩纳哥",7.41,43.74,"MC","Monaco","Monaco","EU"],["南塔拉瓦",173.02,1.34,"KI","Tarawa","Kiribati","OC"],["莫洛尼",43.24,-11.7,"KM","Moroni","Comoros","AF"],["安道尔城",1.52,42.5,"AD","Andorra","Andorra","EU"],["西班牙港",-61.52,10.65,"TT","Port-of-Spain","Trinidad and Tobago","LA"],["吉佳利",30.06,-1.95,"RW","Kigali","Rwanda","AF"],["墨巴本",31.13,-26.32,"SZ","Mbabane","eSwatini","AF"],["朱巴",31.58,4.83,"SS","Juba","South Sudan","AF"],["海牙",4.27,52.08,"NL","The Hague","Netherlands","EU"],["卢布尔雅那",14.51,46.06,"SI","Ljubljana","Slovenia","EU"],["布拉迪斯拉发",17.12,48.15,"SK","Bratislava","Slovakia","EU"],["多哈",51.53,25.29,"QA","Doha","Qatar","ME"],["波德戈里察",19.27,42.47,"ME","Podgorica","Montenegro","EU"],["斯里贾亚瓦德纳普拉科特",79.95,6.9,"LK","Sri Jayawardenepura Kotte","Sri Lanka","SA"],["碧瑶",120.57,16.43,"PH","Baguio","Philippines","SE"],["多多马",35.75,-6.18,"TZ","Dodoma","Tanzania","AF"],["伯尔尼",7.47,46.92,"CH","Bern","Switzerland","EU"],["阿尤恩",-13.2,27.15,"MA","Laayoune","Morocco","AF"],["普里什蒂纳",21.17,42.67,"-99","Pristina","Kosovo","EU"],["罗索",-61.39,15.3,"DM","Roseau","Dominica","LA"],["吉布地",43.15,11.6,"DJ","Djibouti","Djibouti","AF"],["布城",101.7,2.91,"MY","Putrajaya","Malaysia","SE"],["京都",135.75,35.03,"JP","Kyoto","Japan","EA"],["班竹",-16.59,13.45,"GM","Banjul","The Gambia","AF"],["斯科普里",21.43,42.0,"MK","Skopje","North Macedonia","EU"],["布里奇顿",-59.62,13.1,"BB","Bridgetown","Barbados","LA"],["波多诺伏",2.62,6.48,"BJ","Porto-Novo","Benin","AF"],["布琼布拉",29.36,-3.38,"BI","Bujumbura","Burundi","AF"],["金斯敦",-61.21,13.15,"VC","Kingstown","Saint Vincent and the Grenadines","LA"],["卡斯特里",-61.0,14.0,"LC","Castries","Saint Lucia","LA"],["巴斯特尔",-62.72,17.3,"KN","Basseterre","Saint Kitts and Nevis","LA"],["路易港",57.5,-20.17,"MU","Port Louis","Mauritius","AF"],["圣乔治",-61.74,12.05,"GD","Saint George's","Grenada","LA"],["麦纳麦",50.58,26.24,"BH","Manama","Bahrain","ME"],["圣约翰",-61.85,17.12,"AG","Saint John's","Antigua and Barbuda","LA"],["蒙得维的亚",-56.17,-34.86,"UY","Montevideo","Uruguay","LA"],["洛美",1.22,6.13,"TG","Lomé","Togo","AF"],["突尼斯",10.18,36.8,"TN","Tunis","Tunisia","AF"],["阿布扎比",54.37,24.47,"AE","Abu Dhabi","United Arab Emirates","ME"],["阿什哈巴德",58.38,37.95,"TM","Ashgabat","Turkmenistan","CA"],["卢萨卡",28.28,-15.41,"ZM","Lusaka","Zambia","AF"],["哈拉雷",31.04,-17.82,"ZW","Harare","Zimbabwe","AF"],["帝力",125.58,-8.56,"TL","Dili","East Timor","SE"],["维拉港",168.32,-17.73,"VU","Port Vila","Vanuatu","OC"],["特古西加尔巴",-87.22,14.1,"HN","Tegucigalpa","Honduras","LA"],["乔治敦",-58.17,6.8,"GY","Georgetown","Guyana","LA"],["雷克雅未克",-21.95,64.15,"IS","Reykjavík","Iceland","EU"],["太子港",-72.34,18.54,"HT","Port-au-Prince","Haiti","LA"],["坎帕拉",32.58,0.32,"UG","Kampala","Uganda","AF"],["帕拉马里博",-55.17,5.84,"SR","Paramaribo","Suriname","LA"],["尼亚美",2.11,13.52,"NE","Niamey","Niger","AF"],["杜尚别",68.77,38.56,"TJ","Dushanbe","Tajikistan","CA"],["亚松森",-57.64,-25.29,"PY","Asunción","Paraguay","LA"],["馬拿瓜",-86.27,12.15,"NI","Managua","Nicaragua","LA"],["弗里敦",-13.24,8.47,"SL","Freetown","Sierra Leone","AF"],["伊斯兰堡",73.16,33.7,"PK","Islamabad","Pakistan","SA"],["加德满都",85.31,27.72,"NP","Kathmandu","Nepal","SA"],["布隆方丹",26.23,-29.12,"ZA","Bloemfontein","South Africa","AF"],["比勒陀利亚",28.23,-25.7,"ZA","Pretoria","South Africa","AF"],["莫尔兹比港",147.19,-9.46,"PG","Port Moresby","Papua New Guinea","OC"],["霍尼亚拉",159.95,-9.44,"SB","Honiara","Solomon Islands","OC"],["巴拿马城",-79.53,8.97,"PA","Panama City","Panama","LA"],["拉巴特",-6.84,34.03,"MA","Rabat","Morocco","AF"],["基希讷乌",28.86,47.01,"MD","Chișinău","Moldova","EU"],["马普托",32.59,-25.95,"MZ","Maputo","Mozambique","AF"],["摩加迪休",45.36,2.07,"SO","Mogadishu","Somalia","AF"],["马斯喀特",58.59,23.61,"OM","Muscat","Oman","ME"],["科伦坡",79.86,6.93,"LK","Colombo","Sri Lanka","SA"],["乌兰巴托",106.91,47.92,"MN","Ulaanbaatar","Mongolia","EA"],["温得和克",17.08,-22.57,"NA","Windhoek","Namibia","AF"],["阿布贾",7.53,9.09,"NG","Abuja","Nigeria","AF"],["比绍",-15.6,11.87,"GW","Bissau","Guinea Bissau","AF"],["安曼",35.93,31.95,"JO","Amman","Jordan","ME"],["维尔纽斯",25.32,54.68,"LT","Vilnius","Lithuania","EU"],["里加",24.1,56.95,"LV","Riga","Latvia","EU"],["比什凯克",74.58,42.88,"KG","Bishkek","Kyrgyzstan","CA"],["马塞卢",27.48,-29.32,"LS","Maseru","Lesotho","AF"],["塔那那利佛",47.51,-18.91,"MG","Antananarivo","Madagascar","AF"],["基多",-78.5,-0.21,"EC","Quito","Ecuador","LA"],["圣荷西",-84.09,9.94,"CR","San José","Costa Rica","LA"],["圣萨尔瓦多",-89.2,13.71,"SV","San Salvador","El Salvador","LA"],["京斯敦",-76.77,17.98,"JM","Kingston","Jamaica","LA"],["恩贾梅纳",15.05,12.12,"TD","N'Djamena","Chad","AF"],["马拉博",8.78,3.75,"GQ","Malabo","Equatorial Guinea","AF"],["阿斯马拉",38.93,15.33,"ER","Asmara","Eritrea","AF"],["萨格勒布",16.0,45.8,"HR","Zagreb","Croatia","EU"],["塔林",24.73,59.43,"EE","Tallinn","Estonia","EU"],["利隆圭",33.78,-13.98,"MW","Lilongwe","Malawi","AF"],["瓜地馬拉",-90.53,14.62,"GT","Guatemala City","Guatemala","LA"],["利伯维尔",9.46,0.39,"GA","Libreville","Gabon","AF"],["苏瓦",178.44,-18.13,"FJ","Suva","Fiji","OC"],["瓦尔帕莱索",-71.62,-33.05,"CL","Valparaíso","Chile","LA"],["努瓦克肖特",-15.98,18.09,"MR","Nouakchott","Mauritania","AF"],["巴马科",-8.0,12.65,"ML","Bamako","Mali","AF"],["贝鲁特",35.51,33.87,"LB","Beirut","Lebanon","ME"],["第比利斯",44.79,41.73,"GE","Tbilisi","Georgia","ME"],["努尔苏丹",71.43,51.18,"KZ","Nur-Sultan","Kazakhstan","CA"],["万象",102.6,17.97,"LA","Vientiane","Laos","SE"],["布拉柴维尔",15.28,-4.26,"CG","Brazzaville","Congo (Brazzaville)","AF"],["科纳克里",-13.68,9.53,"GN","Conakry","Guinea","AF"],["亚穆苏克罗",-5.28,6.82,"CI","Yamoussoukro","Ivory Coast","AF"],["渥太华",-75.7,45.42,"CA","Ottawa","Canada","NA"],["贝尔格莱德",20.47,44.82,"RS","Belgrade","Serbia","EU"],["斯里巴加湾",114.93,4.88,"BN","Bandar Seri Begawan","Brunei","SE"],["苏克雷",-65.26,-19.04,"BO","Sucre","Bolivia","LA"],["贝尔墨邦",-88.77,17.25,"BZ","Belmopan","Belize","LA"],["班吉",18.56,4.37,"CF","Bangui","Central African Republic","AF"],["雅温得",11.51,3.87,"CM","Yaoundé","Cameroon","AF"],["地拉那",19.82,41.33,"AL","Tirana","Albania","EU"],["埃里温",44.51,40.18,"AM","Yerevan","Armenia","ME"],["巴库",49.86,40.4,"AZ","Baku","Azerbaijan","ME"],["金边",104.91,11.55,"KH","Phnom Penh","Cambodia","SE"],["拉巴斯",-68.15,-16.5,"BO","La Paz","Bolivia","LA"],["科托努",2.52,6.4,"BJ","Cotonou","Benin","AF"],["索非亚",23.31,42.69,"BG","Sofia","Bulgaria","EU"],["明斯克",27.56,53.9,"BY","Minsk","Belarus","EU"],["廷布",89.64,27.47,"BT","Thimphu","Bhutan","SA"],["嘉柏隆里",25.91,-24.65,"BW","Gaborone","Botswana","AF"],["堪培拉",149.13,-35.28,"AU","Canberra","Australia","OC"],["瓦加杜古",-1.53,12.37,"BF","Ouagadougou","Burkina Faso","AF"],["萨拉热窝",18.38,43.85,"BA","Sarajevo","Bosnia and Herzegovina","EU"],["奈比多",96.12,19.77,"MM","Naypyidaw","Myanmar","SE"],["努库阿洛法",-175.22,-21.14,"TO","Nuku'alofa","Tonga","OC"],["哈尔格萨",44.07,9.56,"-99","Hargeisa","Somaliland","AF"],["維多利亞",55.45,-4.62,"SC","Victoria","Seychelles","AF"],["圣多美",6.73,0.33,"ST","São Tomé","Sao Tome and Principe","AF"],["阿皮亚",-171.74,-13.84,"WS","Apia","Samoa","OC"],["瓦莱塔",14.51,35.9,"MT","Valletta","Malta","EU"],["马累",73.5,4.17,"MV","Malé","Maldives","SA"],["耶路撒冷",35.21,31.78,"IL","Jerusalem","Israel","ME"],["培亞",-23.52,14.92,"CV","Praia","Cape Verde","AF"],["拿骚",-77.35,25.08,"BS","Nassau","The Bahamas","LA"],["尼科西亚",33.37,35.17,"CY","Nicosia","Cyprus","ME"],["惠灵顿",174.78,-41.3,"NZ","Wellington","New Zealand","OC"],["河内",105.85,21.04,"VN","Hanoi","Vietnam","SE"],["安卡拉",32.86,39.93,"TR","Ankara","Turkey","ME"],["布达佩斯",19.08,47.5,"HU","Budapest","Hungary","EU"],["萨那",44.2,15.36,"YE","Sanaa","Yemen","ME"],["布加勒斯特",26.1,44.44,"RO","Bucharest","Romania","EU"],["大马士革",36.3,33.5,"SY","Damascus","Syria","ME"],["里斯本",-9.15,38.72,"PT","Lisbon","Portugal","EU"],["喀土穆",32.53,15.59,"SD","Khartoum","Sudan","AF"],["奥斯陆",10.75,59.92,"NO","Oslo","Norway","EU"],["华沙",21.0,52.25,"PL","Warsaw","Poland","EU"],["平壤",125.75,39.02,"KP","Pyongyang","North Korea","EA"],["三蘭港",39.27,-6.8,"TZ","Dar es Salaam","Tanzania","AF"],["都柏林",-6.25,53.34,"IE","Dublin","Ireland","EU"],["蒙罗维亚",-10.8,6.31,"LR","Monrovia","Liberia","AF"],["吉隆坡",101.7,3.17,"MY","Kuala Lumpur","Malaysia","SE"],["哈瓦那",-82.37,23.13,"CU","Havana","Cuba","LA"],["布拉格",14.46,50.09,"CZ","Prague","Czechia","EU"],["科威特城",47.98,29.37,"KW","Kuwait City","Kuwait","ME"],["圣多明哥",-69.9,18.47,"DO","Santo Domingo","Dominican Republic","LA"],["阿克拉",-0.22,5.55,"GH","Accra","Ghana","AF"],["的黎波里",13.18,32.89,"LY","Tripoli","Libya","AF"],["特拉维夫",34.77,32.08,"IL","Tel Aviv","Israel","ME"],["赫尔辛基",24.93,60.18,"FI","Helsinki","Finland","EU"],["哥本哈根",12.56,55.68,"DK","København","Denmark","EU"],["阿比让",-4.04,5.32,"CI","Abidjan","Ivory Coast","AF"],["巴西利亚",-47.92,-15.78,"BR","Brasília","Brazil","LA"],["布鲁塞尔",4.33,50.84,"BE","Brussels","Belgium","EU"],["达卡",90.41,23.73,"BD","Dhaka","Bangladesh","SA"],["罗安达",13.23,-8.84,"AO","Luanda","Angola","AF"],["阿尔及尔",3.05,36.77,"DZ","Algiers","Algeria","AF"],["仰光",96.16,16.79,"MM","Yangon","Myanmar","SE"],["旧金山",-122.42,37.77,"US","San Francisco","United States of America","NA"],["丹佛",-104.99,39.74,"US","Denver","United States of America","NA"],["休斯敦",-95.34,29.82,"US","Houston","United States of America","NA"],["迈阿密",-80.23,25.79,"US","Miami","United States of America","NA"],["亚特兰大",-84.4,33.83,"US","Atlanta","United States of America","NA"],["芝加哥",-87.75,41.83,"US","Chicago","United States of America","NA"],["加拉加斯",-66.92,10.5,"VE","Caracas","Venezuela","LA"],["基辅",30.51,50.44,"UA","Kyiv","Ukraine","EU"],["迪拜",55.28,25.23,"AE","Dubai","United Arab Emirates","ME"],["塔什干",69.29,41.31,"UZ","Tashkent","Uzbekistan","CA"],["马德里",-3.69,40.4,"ES","Madrid","Spain","EU"],["日内瓦",6.14,46.21,"CH","Geneva","Switzerland","EU"],["斯德哥尔摩",18.1,59.35,"SE","Stockholm","Sweden","EU"],["曼谷",100.51,13.75,"TH","Bangkok","Thailand","SE"],["利马",-77.05,-12.05,"PE","Lima","Peru","LA"],["达喀尔",-17.48,14.72,"SN","Dakar","Senegal","AF"],["约翰内斯堡",28.03,-26.17,"ZA","Johannesburg","South Africa","AF"],["阿姆斯特丹",4.91,52.35,"NL","Amsterdam","Netherlands","EU"],["卡萨布兰卡",-7.62,33.6,"MA","Casablanca","Morocco","AF"],["首尔",127.0,37.57,"KR","Seoul","South Korea","EA"],["马尼拉",120.98,14.61,"PH","Manila","Philippines","SE"],["蒙特雷",-100.33,25.67,"MX","Monterrey","Mexico","LA"],["柏林",13.4,52.52,"DE","Berlin","Germany","EU"],["乌鲁木齐",87.57,43.81,"CN","Ürümqi","China","EA"],["成都",104.07,30.67,"CN","Chengdu","China","EA"],["大阪",135.46,34.75,"JP","Ōsaka","Japan","EA"],["金沙萨",15.31,-4.33,"CD","Kinshasa","Congo (Kinshasa)","AF"],["新德里",77.2,28.6,"IN","New Delhi","India","SA"],["班加罗尔",77.56,12.97,"IN","Bengaluru","India","SA"],["雅典",23.73,37.99,"GR","Athens","Greece","EU"],["巴格达",44.39,33.34,"IQ","Baghdad","Iraq","ME"],["亚的斯亚贝巴",38.7,9.04,"ET","Addis Ababa","Ethiopia","AF"],["德黑兰",51.42,35.67,"IR","Tehran","Iran","ME"],["温哥华",-123.12,49.28,"CA","Vancouver","Canada","NA"],["多伦多",-79.42,43.7,"CA","Toronto","Canada","NA"],["布宜诺斯艾利斯",-58.4,-34.6,"AR","Buenos Aires","Argentina","LA"],["喀布尔",69.18,34.52,"AF","Kabul","Afghanistan","SA"],["维也纳",16.36,48.2,"AT","Vienna","Austria","EU"],["墨尔本",144.97,-37.82,"AU","Melbourne","Australia","OC"],["台北",121.57,25.04,"TW","Taipei","Taiwan","EA"],["奥克兰都会区",174.76,-36.85,"NZ","Auckland","New Zealand","OC"],["洛杉矶",-118.18,33.99,"US","Los Angeles","United States of America","NA"],["华盛顿哥伦比亚特区",-77.01,38.9,"US","Washington,  D.C.","United States of America","NA"],["纽约",-73.98,40.75,"US","New York","United States of America","NA"],["伦敦",-0.12,51.5,"GB","London","United Kingdom","EU"],["伊斯坦布尔",29.01,41.11,"TR","Istanbul","Turkey","ME"],["利雅德",46.77,24.64,"SA","Riyadh","Saudi Arabia","ME"],["开普敦",18.43,-33.92,"ZA","Cape Town","South Africa","AF"],["莫斯科",37.61,55.75,"RU","Moscow","Russia","RU"],["墨西哥城",-99.13,19.44,"MX","Mexico City","Mexico","LA"],["拉各斯",3.39,6.45,"NG","Lagos","Nigeria","AF"],["罗马",12.48,41.9,"IT","Rome","Italy","EU"],["北京",116.39,39.93,"CN","Beijing","China","EA"],["内罗毕",36.81,-1.28,"KE","Nairobi","Kenya","AF"],["雅加达",106.83,-6.17,"ID","Jakarta","Indonesia","SE"],["波哥大",-74.09,4.6,"CO","Bogota","Colombia","LA"],["开罗",31.25,30.05,"EG","Cairo","Egypt","AF"],["上海",121.43,31.22,"CN","Shanghai","China","EA"],["东京",139.75,35.69,"JP","Tokyo","Japan","EA"],["孟买",72.86,19.02,"IN","Mumbai","India","SA"],["巴黎",2.33,48.87,"FR","Paris","France","EU"],["圣地亚哥",-70.67,-33.45,"CL","Santiago","Chile","LA"],["加尔各答",88.32,22.5,"IN","Kolkata","India","SA"],["里约热内卢",-43.23,-22.92,"BR","Rio de Janeiro","Brazil","LA"],["圣保罗",-46.63,-23.56,"BR","São Paulo","Brazil","LA"],["悉尼",151.18,-33.92,"AU","Sydney","Australia","OC"],["新加坡",103.85,1.29,"SG","Singapore","Singapore","SE"],["香港",114.18,22.31,"HK","Hong Kong","Hong Kong S.A.R.","EA"]],"sectors":{"AGR":{"USA":0.941326635359196,"BRA":5.75227640931944,"DEU":0.880431462477262,"RUS":2.90575318708885,"KAZ":3.88229151651226,"SAU":2.50674671722133,"CHN":6.7975741844132,"IDN":12.6097220294251,"IND":17.5376363762046,"KEN":22.4419960332165,"AUS":2.0170188058065},"IND":{"USA":17.3433263204573,"BRA":20.9406935314976,"DEU":25.8114995874117,"RUS":31.3886729791399,"KAZ":32.112807813811,"SAU":45.1706857794595,"CHN":36.3710179811644,"IDN":39.3184354184745,"IND":25.2041533689031,"KEN":16.3272229835646,"AUS":25.4185662477867},"SRV":{"USA":78.2669118209484,"BRA":59.1707527173878,"DEU":64.0237842322895,"RUS":57.7050892731621,"KAZ":57.9427973400804,"SAU":46.8660828725664,"CHN":56.831400416389,"IDN":43.7709161521491,"IND":47.9721152229115,"KEN":55.6862723354892,"AUS":66.2843466565198}}}};
})();

;
;(() => {
  'use strict'
  const { data, state, esc, icon, save, $, regions } = S
  const meta = {
    NA: [-104, 44, 'NORTH AMERICA', 'F09', 142, '汽车零部件如何取得原产资格？', 'USA', '美国'],
    LA: [-60, -14, 'LATIN AMERICA', 'F10', 145, '铜价上涨会给地方预算带来什么？', 'BRA', '巴西'],
    EU: [14, 50, 'EUROPE', 'F08', 138, '相邻国家为什么在不同时期加入欧盟？', 'DEU', '德国'],
    RU: [88, 60, 'RUSSIA', 'G10', 135, '如何分开读东欧转型与苏联解体？', 'RUS', '俄罗斯'],
    CA: [65, 43, 'CENTRAL ASIA', 'F06', 129, '同一座水库如何满足冬季用电和夏季灌溉？', 'KAZ', '哈萨克斯坦'],
    ME: [44, 28, 'MIDDLE EAST', 'F07', 132, '油价变动如何传导到财政支出？', 'SAU', '沙特阿拉伯'],
    EA: [115, 36, 'EAST ASIA', 'F01', 107, '地震如何通过生产网络影响异地工厂？', 'CHN', '中国'],
    SE: [
      114,
      7,
      'SOUTHEAST ASIA',
      'F04',
      123,
      '湄公河上游发电，下游渔户的成本由谁承担？',
      'IDN',
      '印度尼西亚',
    ],
    SA: [82, 21, 'SOUTH ASIA', 'F05', 126, '近路怎样变成一条更贵的贸易路线？', 'IND', '印度'],
    AF: [17, 5, 'AFRICA', 'F11', 148, '两道口岸如何改变内陆企业的运输成本？', 'KEN', '肯尼亚'],
    OC: [138, -25, 'OCEANIA', 'F12', 151, '捕捞许可天数固定，捕获量为什么仍在变化？', 'AUS', '澳大利亚'],
  }
  const portList = [
    ['上海港', 121.6, 31.3, 'EA'],
    ['釜山港', 129.1, 35.1, 'EA'],
    ['新加坡港', 103.8, 1.3, 'SE'],
    ['鹿特丹港', 4.3, 51.9, 'EU'],
    ['洛杉矶港', -118.3, 33.7, 'NA'],
    ['纽约港', -74, 40.6, 'NA'],
    ['桑托斯港', -46.3, -24, 'LA'],
    ['孟买港', 72.8, 18.9, 'SA'],
    ['悉尼港', 151.2, -33.9, 'OC'],
    ['蒙巴萨港', 39.7, -4.1, 'AF'],
    ['塞得港', 32.3, 31.3, 'ME'],
    ['迪拜港', 55.1, 25, 'ME'],
    ['符拉迪沃斯托克港', 131.9, 43.1, 'RU'],
    ['开普敦港', 18.4, -33.9, 'AF'],
  ]
  const places = Object.keys(meta).map((r) => [regions[r], ...meta[r].slice(0, 2), r, 'regions'])
  const books = { KR: 'EA', PN: 'LA', IO: 'SE' }
  for (const [code, v] of Object.entries(data.atlas)) {
    if (['WS', 'WW'].includes(code)) continue
    for (const entry of v[4].split('|')) {
      const [n, x, y] = entry.split(' ')
      if (places.some((p) => p[0] === n)) continue
      const layer = /海峡|运河/.test(n) ? 'strait' : /河|江|湖|流域/.test(n) ? 'rivers' : 'land'
      places.push([n, +x, +y, n === '好望角' ? 'AF' : books[code] || code, layer])
    }
  }
  places.push(
    ['巴拿马运河', -79.6, 9, 'LA', 'strait'],
    ['红海', 39, 20, 'ME', 'strait'],
    ['密西西比河', -91, 36, 'NA', 'rivers'],
    ['亚马孙河', -59, -3, 'LA', 'rivers'],
    ['锡尔河', 66, 43, 'CA', 'rivers'],
    ...portList.map((p) => [...p, 'ports']),
  )
  const cities = [
    ['中国 北京', 116.4, 39.9, 'EA'],
    ['日本 东京', 139.7, 35.7, 'EA'],
    ['印度 新德里', 77.2, 28.6, 'SA'],
    ['法国 巴黎', 2.35, 48.86, 'EU'],
    ['英国 伦敦', -0.12, 51.5, 'EU'],
    ['俄罗斯 莫斯科', 37.6, 55.75, 'RU'],
    ['美国 华盛顿', -77, 38.9, 'NA'],
    ['巴西 巴西利亚', -47.9, -15.8, 'LA'],
    ['埃及 开罗', 31.2, 30, 'AF'],
    ['印度尼西亚 雅加达', 106.8, -6.2, 'SE'],
    ['澳大利亚 堪培拉', 149.1, -35.3, 'OC'],
    ['哈萨克斯坦 阿斯塔纳', 71.4, 51.2, 'CA'],
    ['德国 柏林', 13.4, 52.5, 'EU'],
    ['越南 河内', 105.8, 21, 'SE'],
    ['土耳其 安卡拉', 32.9, 39.9, 'ME'],
  ]
  const zh = Intl.DisplayNames ? new Intl.DisplayNames(['zh-Hans'], { type: 'region' }) : null
  for (const [name, x, y, iso, en, country, r] of data.cities) {
    const n =
      {
        努尔苏丹: '阿斯塔纳',
        馬拿瓜: '马那瓜',
        瓜地馬拉: '危地马拉城',
        維多利亞: '维多利亚',
        培亞: '普拉亚',
        三蘭港: '达累斯萨拉姆',
        吉佳利: '基加利',
        班竹: '班珠尔',
        吉布地: '吉布提市',
        奧克蘭都會區: '奥克兰',
      }[name] || name
    const region =
      ['-99', 'EH', 'HK', 'TW'].includes(iso) || ['耶路撒冷', '阿尤恩'].includes(n)
        ? ''
        : zh?.of(iso) || country
    const label = region && region !== n ? region + ' ' + n : n
    const existing = cities.find(
      (p) => p[0].endsWith(n) || (n === '华盛顿哥伦比亚特区' && p[0].endsWith('华盛顿')),
    )
    if (existing) existing.push(en + ' ' + country)
    else cities.push([label, x, y, r, en + ' ' + country])
  }
  places.push(...cities.map(([n, x, y, r, alias]) => [n, x, y, r, 'cities', alias]))
  const layers = {
    regions: '地区名称',
    land: '地形地名',
    rivers: '河流',
    strait: '海峡与运河',
    ports: '重要港口',
    trade: '贸易联系',
    economy: '经济结构',
    history: '历史事件',
    cities: '城市',
    grid: '经纬网',
  }
  const defaults = {
    regions: true,
    land: true,
    rivers: true,
    strait: false,
    ports: true,
    trade: true,
    economy: false,
    history: false,
    cities: false,
    grid: true,
  }
  const routes = [
    [
      [4.3, 51.9],
      [-6, 49],
      [-12, 43],
      [-10, 36],
      [-5.6, 36],
      [11, 38],
      [24, 33],
      [32.35, 31.3],
      [32.6, 28],
      [38, 20],
      [43.3, 12.6],
      [52, 11],
      [68, 5],
      [80, 5],
      [95, 6],
      [100.7, 3.2],
      [103.8, 1.3],
      [109, 4],
      [116, 15],
      [121, 22],
      [123, 27],
      [121.6, 31.3],
    ],
    [
      [4.3, 51.9],
      [-8, 49],
      [-23, 44],
      [-40, 41],
      [-56, 40],
      [-74, 40.6],
    ],
    [
      [-74, 40.6],
      [-70, 26],
      [-77, 18],
      [-79.6, 9],
      [-82, 6],
      [-102, 12],
      [-116, 22],
      [-118.3, 33.7],
    ],
    [
      [121.6, 31.3],
      [129, 30],
      [153, 35],
      [174, 41],
      [194, 43],
      [220, 41],
      [241.7, 33.7],
    ],
    [
      [-10, 36],
      [-22, 18],
      [-20, 5],
      [-7, -10],
      [6, -25],
      [18.5, -35.8],
      [29, -36.5],
      [47, -30],
      [63, -19],
      [84, -7],
      [103.8, 1.3],
    ],
    [
      [-46.3, -24],
      [-31, -15],
      [-27, -1],
      [-22, 18],
    ],
    [
      [103.8, 1.3],
      [107, -6],
      [116, -10],
      [120, -18],
      [115, -34],
      [125, -40],
      [148, -40],
      [153, -36],
      [151.2, -33.9],
    ],
    [
      [55, 25],
      [56.4, 26.55],
      [60, 23],
      [68, 16],
      [80, 5],
    ],
  ]
  const period = [1648, 1750, 1815, 1914, 1945, 1991, 2010, 2026]
  const ypos = (y) => {
    const j = period.findIndex((n) => n >= y)
    return j <= 0
      ? 0
      : ((j - 1 + (y - period[j - 1]) / (period[j] - period[j - 1])) * 100) / (period.length - 1)
  }
  function frompos(t) {
    let a = (t * (period.length - 1)) / 100,
      i = Math.min(period.length - 2, Math.floor(a))
    return Math.round(period[i] + (period[i + 1] - period[i]) * (a - i))
  }
  const mod = (x) => (((x % 360) + 540) % 360) - 180,
    limit = (x, a, b) => Math.max(a, Math.min(x, b))
  const coord = (x, y) =>
    `${Math.abs(y).toFixed(1)}°${y < 0 ? 'S' : 'N'}　${Math.abs(mod(x)).toFixed(1)}°${mod(x) < 0 ? 'W' : 'E'}`
  // 公开版不带晕渲底图，海陆由矢量轮廓画出。
  const relief = { naturalWidth: 0 }
  const paths = {}
  function shape(k) {
    if (paths[k]) return paths[k]
    const p = new Path2D()
    for (const l of GEOGRAPHY[k]) {
      p.moveTo(1800 + l[0] / 10, 900 - l[1] / 10)
      for (let i = 2; i < l.length; i += 2) p.lineTo(1800 + l[i] / 10, 900 - l[i + 1] / 10)
    }
    return (paths[k] = p)
  }
  let bitmap, bitmapKey
  function paintBase(l) {
    const key = [l.land, l.grid, l.rivers, l.history, relief.naturalWidth].join('/')
    if (bitmapKey === key) return bitmap
    bitmapKey = key
    if (!bitmap) {
      bitmap = document.createElement('canvas')
      bitmap.width = 3600
      bitmap.height = 1800
    }
    const c = bitmap.getContext('2d')
    c.fillStyle = '#c6e0e5'
    c.fillRect(0, 0, 3600, 1800)
    const img = (alpha) => {
      if (relief.naturalWidth) {
        c.globalAlpha = alpha
        c.drawImage(relief, 0, 0, 3600, 1800)
        c.globalAlpha = 1
      }
    }
    img(0.17)
    const land = shape('land')
    c.save()
    c.shadowColor = '#2e718884'
    c.shadowBlur = 12
    c.shadowOffsetY = 4
    c.fillStyle = '#e7e2c9'
    c.fill(land, 'evenodd')
    c.restore()
    c.save()
    c.clip(land, 'evenodd')
    if (l.land) {
      c.filter = 'contrast(115%) saturate(112%)'
      img(0.79)
      c.filter = 'none'
      c.fillStyle = '#ffedbc30'
      c.fillRect(0, 0, 3600, 1800)
    }
    if (l.rivers) {
      c.strokeStyle = '#4a91b3ba'
      c.lineWidth = 1.65
      c.stroke(shape('rivers'))
    }
    c.strokeStyle = '#6c674d9c'
    c.lineWidth = 1.55
    // The border file represents one modern edition, never a historical boundary.
    if (!l.history) c.stroke(shape('border'))
    c.restore()
    c.lineWidth = 1.55
    c.strokeStyle = '#52766b9e'
    c.stroke(land)
    if (l.grid) {
      c.strokeStyle = '#1d5c7a28'
      c.lineWidth = 1.3
      c.beginPath()
      for (let i = 0; i < 3600; i += 300) {
        c.moveTo(i, 0)
        c.lineTo(i, 1800)
        if (i < 1800) {
          c.moveTo(0, i)
          c.lineTo(3600, i)
        }
      }
      c.stroke()
      c.setLineDash([10, 8])
      c.strokeStyle = '#28547268'
      c.beginPath()
      c.moveTo(0, 900)
      c.lineTo(3600, 900)
      c.stroke()
      c.setLineDash([])
    }
    return bitmap
  }
  const rose = `<svg class="rose" viewBox="-42 -55 84 100" fill="none" stroke="#1e4b62" stroke-width="1"><circle r="25"/><circle r="28" stroke-dasharray=".7 2.9"/>${[45, 135, 225, 315, 0, 90, 180, 270].map((a) => `<g transform="rotate(${a}) scale(${a % 90 ? 0.62 : 1})"><path fill="#faf4de" d="M-6 -6L0 -38L6 -6L0 0Z"/><path fill="#1e4b62" d="M-6 -6L0 -38V0Z"/></g>`).join('')}<circle r="3" fill="#b58449"/><text stroke="none" fill="#153e58" text-anchor="middle" font-size="14" font-weight="600" font-family="Georgia" y="-42">N</text></svg>`
  const button = (id, label, ico, inner = '') =>
    `<button type="button" id="${id}" title="${label}" aria-label="${label}">${icon(ico, 19)}${inner}</button>`
  function atlas(el, sub, year) {
    const fresh = () => ({ x: 7, y: 13, z: 1, year: 2024, layers: { ...defaults } })
    const m = (state.map = { ...fresh(), ...state.map, layers: { ...defaults, ...state.map?.layers } }),
      l = m.layers
    let selected = '',
      point = null,
      timer,
      stale = false
    if (Object.hasOwn(meta, sub)) {
      selected = sub
      ;[m.x, m.y] = meta[sub]
      m.z = 2.25
    }
    if (sub !== 'place' && year && isFinite(+year)) {
      m.year = limit(+year, 1648, 2026)
      l.history = true
    }
    if (sub === 'place' && places[+year]) {
      point = places[+year]
      ;[, m.x, m.y, selected] = point
      m.z = 4
      l[point[4]] = true
    }
    const yearCtl = `<div class="era"><div class="row">${button('playYear', '播放历史节点', 'play')}<label>历史年份<input aria-label="历史年份" id="mapYear" type="number" min="1648" max="2026" value="${m.year}"></label></div><div class="scale"><input id="years" aria-label="切换历史年份" type="range" min="0" max="100" step=".01" value="${ypos(m.year)}">${period.map((x, i) => `<button style="left:${(i * 100) / 7}%" data-year="${x}">${x}</button>`).join('')}</div></div>`
    el.innerHTML = `<section class="world" aria-label="交互世界地图">
 <div class="viewport"><canvas tabindex="0" aria-label="世界地图，方向键移动，按加减键缩放，按 0 回到全图。地点也可从搜索列表选择。"></canvas><div id="points"></div>
 <div class="locator"><div class="float row">${icon('search', 20)}<input type="search" id="locate" aria-label="搜索地区、国家或地点" placeholder="搜索地区、国家或地点" autocomplete="off">${button('allPlaces', '全部地点', 'list')}</div><div id="hits" class="float" hidden></div></div>
 <div class="layerTools row">${button('layers', '专题图层', 'layers', '<span>专题图层</span>' + icon('down', 15))}${button('expand', '展开地图', 'expand')}</div>
 <aside id="options" class="float" hidden><div class="row between"><strong>专题图层</strong><button class="plain" id="clearMap">恢复默认</button></div><div class="choices">${Object.entries(
   layers,
 )
   .map(([k, v]) => `<label><input type="checkbox" data-layer="${k}" ${l[k] ? 'checked' : ''}> ${v}</label>`)
   .join(
     '',
   )}</div><small class="muted">经济结构取 2024 年样本。历史层只标当年事件，隐藏当代陆界和贸易线。地名仅供定位。</small></aside>
 <aside id="mapInfo" class="float" hidden></aside>
 <div class="zooms float">${button('plus', '放大', 'zoom')}${button('minus', '缩小', 'minus')}${button('reset', '回到世界全图', 'target')}</div>
 ${rose}<div class="mapkey"></div><button id="credits">Natural Earth · 地图说明</button></div>${yearCtl}</section>
 <div class="wrap mapBelow"><div id="mapSlice"></div></div>`
    const q = (s) => $(s, el),
      cv = q('canvas'),
      ctx = cv.getContext('2d'),
      vp = q('.viewport'),
      info = q('#mapInfo'),
      hits = q('#hits'),
      field = q('#locate'),
      opts = q('#options')
    let w, h, unit
    const xy = (x, y) => [w / 2 + unit * mod(x - m.x), h / 2 + unit * (m.y - y)]
    function plot() {
      if (!cv.isConnected) return
      w = vp.clientWidth
      h = vp.clientHeight
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      if (cv.width !== Math.round(w * ratio) || cv.height !== Math.round(h * ratio)) {
        cv.width = Math.round(w * ratio)
        cv.height = Math.round(h * ratio)
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      unit = Math.max(w / 360, h / 168) * m.z
      const hh = h / 2 / unit
      m.y = limit(m.y, hh - 90, 90 - hh)
      m.x = mod(m.x)
      const origin = w / 2 - (180 + m.x) * unit,
        top = h / 2 + (m.y - 90) * unit
      for (let i = -1; i <= 1; i++)
        ctx.drawImage(paintBase(l), origin + i * 360 * unit, top, 360 * unit, 180 * unit)
      if (l.trade && !l.history) {
        ctx.beginPath()
        for (const path of routes)
          for (let j = -1; j <= 1; j++) {
            const pts = path.map(([x, y]) => [origin + (x + 180 + j * 360) * unit, top + (90 - y) * unit])
            ctx.moveTo(...pts[0])
            for (let i = 0; i < pts.length - 1; i++) {
              const a = pts[i - 1] || pts[i],
                b = pts[i],
                d = pts[i + 1],
                e = pts[i + 2] || d
              ctx.bezierCurveTo(
                b[0] + (d[0] - a[0]) / 6,
                b[1] + (d[1] - a[1]) / 6,
                d[0] - (e[0] - b[0]) / 6,
                d[1] - (e[1] - b[1]) / 6,
                ...d,
              )
            }
          }
        ctx.lineWidth = 1.65
        ctx.strokeStyle = '#9e592a'
        ctx.setLineDash([5, 4])
        ctx.stroke()
        ctx.setLineDash([])
      }
      if (w > 600 || m.z > 1.5) {
        ctx.textAlign = 'center'
        ctx.fillStyle = '#356281ae'
        ctx.font = 'italic 13px Georgia, "Songti SC",serif'
        for (const [a, b, n] of [
          [-142, 3, '太　平　洋'],
          [-35, 13, '大　西　洋'],
          [77, -19, '印　度　洋'],
          [154, 10, '太　平　洋'],
        ])
          ctx.fillText(n, ...xy(a, b))
      }
      if (l.grid) {
        ctx.fillStyle = '#325770b5'
        ctx.font = '11px Georgia'
        ctx.textAlign = 'center'
        for (let a = -180; a < 180; a += 30) {
          const x = xy(a, 0)[0]
          if (x > 26 && x < w - 26) ctx.fillText(Math.abs(a) + '°' + (a < 0 ? 'W' : a ? 'E' : ''), x, 15)
        }
        for (let b = -60; b <= 60; b += 30) {
          const y = xy(0, b)[1]
          if (y > 18 && y < h - 12) ctx.fillText(Math.abs(b) + '°' + (b < 0 ? 'S' : b ? 'N' : ''), 17, y + 3)
        }
      }
      let marks = '',
        occupied = []
      const visible = (x, y) => x > 8 && x < w - 8 && y > 10 && y < h - 10
      const clusters=[]
      if(l.history)for(const e of exact()){
        const [x,y]=xy(e.x,e.y)
        if(!visible(x,y))continue
        const group=clusters.find(o=>Math.hypot(o.x-x,o.y-y)<30)
        if(group)group.events.push(e)
        else clusters.push({x,y,events:[e]})
      }
      const nearControl=(x,y)=> (w<=840&&y<82)||(y>h-60&&(w<=600||x<310||x>w-180))||
        (x>w-(w<=600?75:110)&&y>h-190)
      const nearDot=(x,y)=>clusters.some(o=>Math.abs(o.x-x)<54&&Math.abs(o.y-y)<38)
      const tag = (x, y, text, cls, attr) =>
        `<button style="left:${x}px;top:${y}px" class="geo ${cls}" ${attr}>${text}</button>`
      for (const [r, [a, b, en, , , , code, name]] of Object.entries(meta)) {
        const ev = l.history ? exact(r)[0] : null
        const [x, y] = xy(a, b)
        if (!visible(x, y)) continue
        let extra = ''
        if (ev) extra = '<i>' + ev.year + ' · ' + exact(r).length + ' 项</i>'
        else if (l.economy && m.year === 2024)
          extra = `<i>${name} ${data.sectors.IND[code]?.toFixed(1) ?? '—'}%</i>`
        if ((l.regions || extra) && x > 22 && x < w - 22 && y > 20 && y < h - 20) {
          // Region headings are teaching labels. Only the dots carry coordinates.
          const labelX=limit(x,extra?47:39,w-(extra?47:39))
          let labelY=y
          if(l.history||w<=840){
            labelY=[0,-46,46,-72,72].map(d=>y+d).find(v=>v>=32&&v<h-30&&
              !nearControl(labelX,v)&&!nearDot(labelX,v)&&!occupied.some(([u,t])=>Math.abs(labelX-u)<85&&Math.abs(v-t)<51))
            if(labelY==null)continue
          }
          occupied.push([labelX, labelY])
          marks += tag(
            labelX,
            labelY,
            `<b>${regions[r]}</b>${extra}`,
            'regionmark ' + (selected === r ? 'picked' : ''),
            `data-r="${r}" title="${regions[r]} · ${en}"`,
          )
        }
      }
      for (let i = places.length - 1; i >= 0; i--) {
        const p = places[i],
          [n, a, b, r, k] = p
        if (k === 'regions' || (!l[k] && point !== p)) continue
        const [x, y] = xy(a, b)
        if (!visible(x, y)) continue
        if (
          k === 'cities' &&
          p !== point &&
          m.z < 2.5 &&
          occupied.some(([u, v]) => Math.hypot(x - u, y - v) < 36)
        )
          continue
        const eligible = point === p || k === 'ports' || k === 'strait' || k === 'cities' || m.z >= 2.2
        const show =
          point === p ||
          (eligible &&
            x > 52 &&
            x < w - 52 &&
            y > 38 &&
            y < h - 10 && !nearControl(x,y) && !nearDot(x,y) &&
            (m.z > 1.6 || k === 'strait' || k === 'cities') &&
            !occupied.some(
              ([u, v]) =>
                Math.abs(x - u) < (k === 'cities' ? 110 : 80) &&
                Math.abs(y - v) < (l.history || l.economy ? 49 : 37),
            ))
        if (show || k === 'cities') occupied.push([x, y])
        if (eligible)
          marks += tag(
            x,
            y,
            `<span>${esc(n)}</span>`,
            `marker ${k} ${show ? 'visible' : ''} ${point === p ? 'here' : ''}`,
            `data-p="${i}" aria-label="${esc(n)}" title="${esc(n)}"`,
          )
      }
      if (l.history) {
        for (const {x,y,events} of clusters) {
          const e=events[0], n=events.length
          const title=n===1?e.title:n+' 项临近记录，放大可分开查看'
          marks += tag(x,y,
            '<span>' + esc(e.year + ' · ' + title) + '</span>'+(n>1?'<b>'+n+'</b>':''),
            'marker eventMark',
            'data-event="' + data.events.indexOf(e) + '" aria-label="' + esc(title) + '，打开同期对读"',
          )
        }
      }
      q('#points').innerHTML = marks
      q('#plus').disabled = m.z >= 14
      q('#minus').disabled = m.z <= 1
      q('.mapkey').innerHTML =
        (l.history ? '<span><i class="epoch"></i>当年事件</span>' : '') +
        (l.ports ? '<span><i></i>重要港口</span>' : '') +
        (l.trade && !l.history ? '<span><em></em>贸易联系示意</span>' : '') +
        (l.strait ? '<span><i class="strait"></i>海峡与运河</span>' : '') +
        (l.rivers ? '<span><em class="river"></em>河流</span>' : '')
    }
    function exact(r) {
      return data.events.filter((e) => (!r || e.region === r) && e.year === m.year)
    }
    function eventLink(e) {
      return `<a class="event-pick" href="${S.lessonUrl(e.lesson)}">${regions[e.region]} · ${esc(e.title)}</a>`
    }
    function economy(r) {
      const [, , , , , , code, name] = meta[r]
      return `<div class="market"><b>${name} · 2024 年增加值占 GDP</b>${['AGR', 'IND', 'SRV'].map((k, i) => `<div>${['农林渔', '工业¹', '服务业'][i]}<meter value="${data.sectors[k][code] ?? 0}" min="0" max="100"></meter>${data.sectors[k][code]?.toFixed(1) ?? '—'}%</div>`).join('')}<small>¹ 含建筑。单个经济体样本，三项不一定合计 100%。世界银行 WDI，CC BY 4.0。</small></div>`
    }
    function infoBox() {
      if (!selected) {
        info.hidden = true
        return
      }
      const r = selected,
        [x, y, en, lesson, page, prompt] = meta[r],
        events = exact(r)
      info.hidden = false
      info.innerHTML = `<div class="row between"><span class="kicker">${en}</span>${button('shut', '关闭地点', 'close')}</div><h2>${esc(point?.[0] || regions[r])}</h2>
  <small class="muted">${point ? layers[point[4]] + ' · ' + regions[r] + '　' + coord(point[1], point[2]) : regions[r] + ' · 地区'}</small>
  <p>${['台湾岛', '台北'].includes(point?.[0]) ? '辨析实际管辖、联合国代表权、外交承认和经贸参与。' : point?.[4] === 'ports' ? '港口位置为概略标注。读图时分开比较通道条件、停靠设施和许可记录。' : point?.[4] === 'strait' ? '海上通道如何改变航程和货物交付时间？' : prompt}</p>
  <div>${m.year} 年 · ${events.length?events.length+' 项记录':'暂无记录'}</div>${events.map(eventLink).join('')}
  ${!point && l.economy && m.year === 2024 ? economy(r) : ''}
  <div class="row"><a class="btn primary" href="${S.lessonUrl(['台湾岛', '台北'].includes(point?.[0]) ? 'F02' : ['ports', 'strait'].includes(point?.[4]) ? 'E04' : lesson)}">进入案例 ${icon('arrow', 15)}</a></div>`
      q('#shut').onclick = closeInfo
    }
    function closeInfo() {
      info.hidden = true
      selected = ''
      point = null
      refresh()
    }
    function focus(r, p = null) {
      if (!Object.hasOwn(meta, r)) return
      selected = r
      point = p
      opts.hidden = hits.hidden = true
      field.value = ''
      m.x = p ? p[1] : meta[r][0]
      m.y = p ? p[2] : meta[r][1]
      m.z = p ? 4 : 2.35
      if (p && p[4] !== 'cities') l[p[4]] = true
      refresh()
    }
    function refresh() {
      infoBox()
      plot()
      save()
      if (location.hash.startsWith('#map/') && sub!=='place') {
        const next=selected?'#map/'+selected+(l.history?'/'+m.year:''):'#map'
        if(location.hash!==next)history.replaceState(null,'',next)
      }
      q('#mapYear').value = m.year
      q('#years').value = ypos(m.year)
      q('#years').setAttribute('aria-valuetext', m.year + ' 年')
      const es = exact(selected)
      const before = data.events.filter(e=>e.year<m.year&&(!selected||selected===e.region)).reverse().slice(0,4)
      q('#mapSlice').innerHTML =
        (l.history
          ? `<div class="slice map-dates">
              <div class="row between"><strong>${selected?regions[selected]:'各地'} · ${m.year} 年 · ${es.length} 项</strong><button class="plain" id="endHistory">收起历史层 ×</button></div>
              <div class="row">${es.map(eventLink).join('')||'— 本选集未收录该年记录'}</div>
              <small>点标题读相关课。仅用地形和地名定位，已隐藏当代陆界及贸易线。</small>
              ${before.length?`<details><summary>此前记录 · 另看最近 ${before.length} 项</summary>${before.map(e=>`<a href="${S.lessonUrl(e.lesson)}">${e.year} · ${regions[e.region]} · ${esc(e.title)}</a>`).join('')}</details>`:''}
            </div>`
          : `<div class="map-example">拖动年份，地图上会标出当年的事件，这里列出标题。可先看 1945 年。</div>`) +
        (l.economy
          ? `<div class="slice">${m.year === 2024 ? '图中百分比为各地区所选经济体的工业增加值占 GDP 比重，点地区看三项构成。' : '经济结构仅收录 2024 年样本，本年不填补。'} <button id="sectorYear">查看 2024 年</button><small>世界银行 WDI，CC BY 4.0</small></div>`
          : '')
      if (q('#endHistory'))
        q('#endHistory').onclick = () => {
          l.history = false
          stop()
          refresh()
        }
      if (q('#sectorYear'))
        q('#sectorYear').onclick = () => {
          m.year = 2024
          l.history = false
          refresh()
        }
      for (const c of opts.querySelectorAll('input')) c.checked = l[c.dataset.layer]
    }
    function changeYear(y) {
      m.year = limit(Math.round(y), 1648, 2026)
      l.history = true
      refresh()
    }
    function stop() {
      clearInterval(timer)
      timer = null
      q('#playYear').innerHTML = icon('play')
      q('#playYear').setAttribute('aria-label', '播放历史节点')
    }
    q('#playYear').onclick = () => {
      if (timer) return stop()
      const times = [...new Set([...period, ...data.events.map((e) => e.year)])]
        .sort((a, b) => a - b)
        .filter((y) => y >= 1648 && y <= 2026)
      const tick = () => {
        if (!cv.isConnected || m.year >= 2026) {
          stop()
          return
        }
        changeYear(times.find((y) => y > m.year) || 2026)
      }
      q('#playYear').innerHTML = icon('pause')
      q('#playYear').setAttribute('aria-label', '暂停')
      if (m.year > 2010) changeYear(1648)
      else tick()
      timer = setInterval(tick, 1600)
    }
    q('#years').oninput = (e) => {
      stop()
      changeYear(frompos(+e.target.value))
    }
    q('#years').onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        stop()
        changeYear(m.year + (['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1))
      }
    }
    q('#mapYear').onkeydown = (e) => {
      if (e.key === 'Enter') e.target.blur()
    }
    q('#mapYear').onchange = (e) => {
      stop()
      changeYear(+e.target.value || m.year)
    }
    q('.scale').onclick = (e) => {
      if (e.target.dataset.year) {
        stop()
        changeYear(+e.target.dataset.year)
      }
    }
    q('#layers').onclick = () => {
      opts.hidden = !opts.hidden
      hits.hidden = true
    }
    q('#clearMap').onclick = () => {
      stop()
      Object.assign(l, defaults)
      refresh()
    }
    opts.onchange = (e) => {
      const k = e.target.dataset.layer
      l[k] = e.target.checked
      if (k === 'economy' && l[k]) {
        m.year = 2024
        l.history = false
        stop()
      }
      if (!l.history) stop()
      refresh()
    }
    q('#credits').onclick = () =>
      S.modal(
        '地图资料与范围',
        `<p>等距圆柱投影，赤道为标准纬线。Natural Earth 1∶5000 万级陆地、陆界和河流，公有领域。区域文字标在教学参考位置，港口坐标为概略值。</p><p>年份轴按历史节点分段缩放。历史层仅标选定年份的事件，隐藏现代陆界与贸易线。沿用的地形、海岸、港口及地名仅作定位，不能据此判定历史边界、主权或实际管辖。图下另列此前记录，点开可切换观察年。</p><p><a href="#data/projection">投影实验</a></p>`,
      )
    function find() {
      const s = field.value.trim().toLowerCase()
      hits.hidden = false
      opts.hidden = true
      const matches = places
        .map(([n, x, y, r, k, aliases], i) => {
          const name = n.toLowerCase(),
            full = name + ' ' + (k === 'regions' ? meta[r][2] + ' ' + r : aliases || '')
          return {
            i,
            order: name === s ? 0 : name.split(' ').includes(s) ? 1 : name.startsWith(s) ? 2 : 3,
            hit: full.toLowerCase().includes(s),
          }
        })
        .filter((x) => x.hit)
        .sort((a, b) => a.order - b.order)
      hits.innerHTML =
        matches
          .map(({ i }) => {
            const [n, x, y, r, k] = places[i]
            return `<button data-p="${i}">${icon('pin', 16)} ${n}<small>${k === 'regions' ? meta[r][2] : regions[r] + ' · ' + layers[k]}</small></button>`
          })
          .join('') || '<p>没有匹配地点。可搜「马六甲」或「东亚」。</p>'
      hits.scrollTop = 0
    }
    field.onfocus = field.oninput = find
    field.onkeydown = (e) => {
      if (e.key === 'Enter') $('button', hits)?.click()
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        $('button', hits)?.focus()
      }
    }
    q('#allPlaces').onclick = () => {
      if (!hits.hidden) hits.hidden = true
      else {
        field.value = ''
        find()
      }
    }
    function pick(e) {
      const b = e.target.closest('button')
      if (!b) return
      if (b.dataset.event) {
        S.showEvent(data.events[+b.dataset.event])
        return
      }
      if (b.dataset.r) return focus(b.dataset.r)
      const p = places[+b.dataset.p]
      if (p) focus(p[3], p[4] === 'regions' ? null : p)
    }
    hits.onclick = q('#points').onclick = pick
    vp.onpointerdown = (e) => {
      if (!e.target.closest('.locator')) hits.hidden = true
      if (!e.target.closest('#options,.layerTools')) opts.hidden = true
    }
    function zoom(f, x = w / 2, y = h / 2) {
      const old = m.z
      m.z = limit(m.z * f, 1, 14)
      m.x += ((x - w / 2) / unit) * (1 - old / m.z)
      m.y -= ((y - h / 2) / unit) * (1 - old / m.z)
      plot()
      save()
    }
    function reset() {
      m.x = 7
      m.y = 13
      m.z = 1
      closeInfo()
    }
    q('#plus').onclick = () => zoom(1.55)
    q('#minus').onclick = () => zoom(1 / 1.55)
    q('#reset').onclick = reset
    function isolate(on) {
      for (const e of [q('.mapBelow'), $('#bar'), $('footer'), $('.skip')]) e.inert = on
    }
    function expand() {
      el.classList.toggle('largeMap')
      document.body.classList.toggle('expanded', el.classList.contains('largeMap'))
      const ex = q('#expand'),
        on = el.classList.contains('largeMap')
      isolate(on)
      ex.innerHTML = icon(on ? 'close' : 'expand')
      ex.title = on ? '收起地图' : '展开地图'
      ex.setAttribute('aria-label', ex.title)
      plot()
    }
    q('#expand').onclick = expand
    el.onkeydown = (e) => {
      if (e.key === 'Escape') {
        if (!opts.hidden || !hits.hidden) opts.hidden = hits.hidden = true
        else if (!info.hidden) closeInfo()
        else if (el.classList.contains('largeMap')) expand()
      }
    }
    cv.onwheel = (e) => {
      if (!e.ctrlKey && m.z === 1 && !el.classList.contains('largeMap')) return
      e.preventDefault()
      zoom(Math.exp(-limit(e.deltaY, -100, 100) * 0.003), e.offsetX, e.offsetY)
    }
    cv.ondblclick = (e) => zoom(1.7, e.offsetX, e.offsetY)
    cv.onkeydown = (e) => {
      const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
      if (dir) {
        e.preventDefault()
        m.x += (dir[0] * 70) / unit
        m.y += (dir[1] * 70) / unit
        plot()
        save()
      }
      if (['+', '='].includes(e.key)) zoom(1.4)
      if (e.key === '-') zoom(1 / 1.4)
      if (e.key === '0') reset()
    }
    const pointers = new Map()
    const distance = () => {
      const [a, b] = [...pointers.values()]
      return Math.hypot(a[0] - b[0], a[1] - b[1])
    }
    cv.onpointerdown = (e) => {
      cv.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, [e.clientX, e.clientY])
    }
    cv.onpointermove = (e) => {
      const t = pointers.get(e.pointerId)
      if (!t) return
      const d = pointers.size === 2 && distance()
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      if (d) return zoom(distance() / d)
      m.x -= (e.clientX - t[0]) / unit
      m.y += (e.clientY - t[1]) / unit
      if (!stale) {
        stale = true
        requestAnimationFrame(() => {
          plot()
          stale = false
        })
      }
    }
    cv.onpointerup = cv.onpointercancel = (e) => {
      pointers.delete(e.pointerId)
      save()
    }
    function sizeMap() {
      field.placeholder=vp.clientWidth<380?'搜索地点':'搜索地区、国家或地点'
      if (vp.clientWidth <= 840) {
        if (info.parentElement === vp) vp.after(info)
      } else if (info.parentElement !== vp) vp.appendChild(info)
      plot()
    }
    const ro = new ResizeObserver(sizeMap)
    ro.observe(vp)
    sizeMap()
    el.cleanup = () => {
      ro.disconnect()
      isolate(false)
      stop()
      document.body.classList.remove('expanded')
    }
    refresh()
    if (sub === 'place' && point) focus(selected, point)
  }
  S.places = places
  S.meta = meta
  S.atlas = atlas
})()

;
;(() => {
  'use strict'
  const parties = ['甲', '乙', '丙', '丁']
  const sum = (xs) => xs.reduce((a, b) => a + b, 0)
  const seq = (n) => Array.from({ length: n }, (_, i) => i)
  const fmt = (n, d = 2) => Number(n.toFixed(d)).toLocaleString('zh-CN', { maximumFractionDigits: d })
  const pct = (x) => fmt(100 * x) + '%'
  const columns = (matrix, f) => matrix[0].map((_, j) => f(matrix.map((row) => row[j])))
  const rules = { half: '严格过半', three: '至少 3/5', two: '至少 2/3', all: '全体一致' }
  const quota = (n, r) =>
    ({ half: Math.floor(n / 2) + 1, three: Math.ceil((n * 3) / 5), two: Math.ceil((n * 2) / 3), all: n })[r]

  // Largest remainders use integer numerators, so tied remainders stay tied.
  function election(matrix, seats) {
    const votes = columns(matrix, sum),
      total = sum(votes)
    if (!total || matrix.some((row) => !sum(row))) throw Error('每区至少需要一张有效票。')
    const winners = matrix.map((row) => row.indexOf(Math.max(...row)))
    const tied = matrix.flatMap((row, i) =>
      row.filter((x) => x === Math.max(...row)).length > 1 ? [i + 1] : [],
    )
    const local = votes.map((_, j) => winners.filter((w) => w === j).length)
    const first = votes.map((v) => Math.floor((v * seats) / total))
    const remainders = votes.map((v) => (v * seats) % total)
    const order = seq(votes.length).sort((i, j) => remainders[j] - remainders[i] || i - j)
    const extra = order.slice(0, seats - sum(first))
    const list = first.map((n, j) => n + Number(extra.includes(j)))
    return { votes, total, winners, local, first, remainders, extra, list, tied }
  }

  // B07. Fixed voters, editable district boundaries. Cells are joined by edges.
  const gridVotes = [...'甲甲甲乙乙甲甲甲乙乙乙甲甲乙甲乙甲甲乙甲乙乙乙乙乙']
  const band = (i, vertical) => 1 + (vertical ? i % 5 : Math.floor(i / 5))
  function districts(zones) {
    const groups = seq(5).map((j) => {
      const cells = seq(25).filter((i) => zones[i] === j + 1)
      const a = cells.filter((i) => gridVotes[i] === '甲').length
      const visited = new Set(),
        stack = cells.slice(0, 1)
      while (stack.length) {
        const i = stack.pop()
        if (visited.has(i)) continue
        visited.add(i)
        for (const k of [i - 5, i + 5, i % 5 ? i - 1 : -1, i % 5 < 4 ? i + 1 : -1]) {
          if (zones[k] === j + 1 && !visited.has(k)) stack.push(k)
        }
      }
      const n = cells.length
      return { n, a, b: n - a, connected: n > 0 && visited.size === n }
    })
    const valid = groups.every((g) => g.n === 5 && g.connected)
    return { groups, valid, seats: valid ? groups.filter((g) => g.a > g.b).length : null }
  }
  function capacity(weights) {
    const n = sum(weights)
    if (!n) throw Error('请至少给一个指标分配正权重。')
    const parts = [
      [95, 60, 60],
      [70, 80, 90],
    ].map((row) => row.map((s, i) => (s * weights[i]) / n))
    return { parts, scores: parts.map(sum) }
  }

  function coalition(votes, rule) {
    const n = sum(votes)
    if (!n) throw Error('议会总席位须大于零。')
    const need = quota(n, rule)
    const groups = seq(2 ** votes.length).map((mask) => {
      const members = seq(votes.length).filter((i) => mask & (1 << i))
      const seats = sum(members.map((i) => votes[i]))
      return { members, seats, minimal: seats >= need && members.every((i) => seats - votes[i] < need) }
    })
    const minimal = groups.filter((g) => g.minimal).sort((a, b) => a.seats - b.seats)
    return { n, need, groups, minimal }
  }

  function veto(chambers, rule, returned, override) {
    if (chambers.some(([n, y]) => y > n)) throw Error('赞成票不能超过该院的总席位。')
    const stages = [rule, override].map((r) =>
      chambers.map(([n, y]) => {
        const need = quota(n, r)
        return { need, block: n - need + 1, pass: y >= need, margin: y - need }
      }),
    )
    const [initial, reconsider] = stages.map((s) => s.every((v) => v.pass))
    return { stages, initial, reconsider, pass: initial && (!returned || reconsider) }
  }

  function publicGood(n, k, c, b, m) {
    if (k >= n) throw Error('其他出资者最多为 ' + (n - 1) + ' 家，请减少人数或扩大群体。')
    return {
      free: k * b,
      join: (k + 1) * b - c + m,
      difference: b + m - c,
      external: (n - 1) * b,
      value: n * b - c,
      all: n * (n * b - c),
      members: n * b - c + m,
    }
  }

  function choice(weights, orders, agenda) {
    const duel = (a, b) => {
      const left = sum(weights.map((n, i) => (orders[i].indexOf(a) < orders[i].indexOf(b) ? n : 0)))
      const right = sum(weights) - left
      return { a, b, left, right, winner: left === right ? null : left > right ? a : b }
    }
    const pairings = ['AB', 'BC', 'CA'].map((pair) => duel(...pair))
    const cycle = pairings.every((x) => x.winner) && new Set(pairings.map((x) => x.winner)).size === 3
    const first = duel(agenda[0], agenda[1]),
      second = first.winner ? duel(first.winner, agenda[2]) : null
    return { pairings, cycle, first, second }
  }

  function median(ideals, alt, challenge, doubled = 0) {
    const ordered = [...ideals].sort((a, b) => a - b),
      center = ordered[2]
    const distances = (i, x) =>
      Math.min(Math.abs(ideals[i] - x), i === doubled && alt !== null ? Math.abs(alt - x) : Infinity)
    const compare = (x) => ideals.map((_, i) => Math.sign(distances(i, x) - distances(i, center)))
    const threats = seq(101).filter((x) => compare(x).filter((y) => y < 0).length >= 3)
    return { ordered, center, threats, ballots: compare(challenge) }
  }

  function bestResponses(matrix) {
    const bestA = columns(matrix, (col) => Math.max(...col.map((pair) => pair[0])))
    const bestB = matrix.map((row) => Math.max(...row.map((pair) => pair[1])))
    const equilibria = []
    const marks = matrix.map((row, i) =>
      row.map(([a, b], j) => {
        const marked = [a === bestA[j], b === bestB[i]]
        if (marked.every(Boolean)) equilibria.push([i, j])
        return marked
      }),
    )
    return { marks, equilibria }
  }

  function repeat(R, T, P, S, d) {
    if (d < 0 || d >= 1) throw Error('折扣因子须在 0 与 1 之间，不含 1。')
    return {
      cooperate: R / (1 - d),
      deviate: T + (d * P) / (1 - d),
      margin: R - T + d * (T - P),
      credible: P >= S,
      threshold: T !== P ? (T - R) / (T - P) : null,
    }
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      election,
      districts,
      capacity,
      coalition,
      quota,
      veto,
      publicGood,
      choice,
      median,
      bestResponses,
      repeat,
    }
    return
  }

  // Markup helpers accept only static labels or values from the numeric models.
  const link = (hash, title) => `<a href="#${hash}">${title}</a>`
  const lesson = S.lesson
  const labels = (codes) => [...codes].map((code) => parties['ABCD'.indexOf(code)]).join('、')
  const field = (id, title, value, min = 0, max = 100000, step = 1) =>
    `<input aria-label="${title}" type="number" name="${id}" value="${value}" min="${min}" max="${max}" step="${step}" required>`
  const num = (id, title, ...a) => `<label>${title}${field(id, title, ...a)}</label>`
  const pick = (id, title, opts, def) =>
    `<label>${title}<select name="${id}">${Object.entries(opts)
      .map(([val, t]) => `<option value="${val}" ${val === def ? 'selected' : ''}>${t}</option>`)
      .join('')}</select></label>`
  const check = (id, title, def = false) =>
    `<label><input type="checkbox" name="${id}" ${def ? 'checked' : ''}> ${title}</label>`
  const table = (heads, rows) =>
    `<div class="scroll"><table><thead><tr>${heads.map((c) => '<th scope="col">' + c + '</th>').join('')}</tr></thead><tbody>${rows.map((r) => '<tr>' + r.map((v, j) => (j ? '<td>' + v + '</td>' : '<th scope="row">' + v + '</th>')).join('') + '</tr>').join('')}</tbody></table></div>`
  const text = (s, cls = '') => `<p class="${cls}">${s}</p>`
  const detail = (s) => `<div class="pol-detail">${s}</div>`
  const head = (s) => `<h3>${s}</h3>`
  const topic = (key, title) => `<div class="kicker">${key}</div><h2>${title}</h2>`
  const stat = (name, v) => `<div class="pol-stat"><small>${name}</small><strong>${v}</strong></div>`
  const bar = (series, caption, marker) =>
    `<figure class="pol-chart"><figcaption>${caption}</figcaption><div class="pol-band" aria-hidden="true">${series.map((s, j) => (s ? `<i class="pol-c${j}" style="flex:${s}"></i>` : '')).join('')}${marker != null ? `<b style="left:${marker * 100}%"></b>` : ''}</div><div class="pol-key">${series.map((s, j) => `<span><i class="pol-c${j}"></i>${parties[j]} ${fmt(s)}</span>`).join('')}</div></figure>`
  const chips = (a) => a.map((i) => parties[i]).join('＋') || '未选'
  const intro = (h, p) => topic('01　调整条件', h) + text(p, 'muted')
  const forms = (s) => `<div class="pol-form">${s}</div>`
  const options = (arr) => Object.fromEntries(arr.map((p) => [p, labels(p).replaceAll('、', ' ＞ ')]))
  const permutations = ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA']
  const configs = {
    election: {
      name: '选票与席位',
      lesson: 'B06',
      page: 45,
      title: '同一份选票，换算两次',
      setup: () =>
        intro(
          '五个单席选区',
          '逐格改票，或给五区设置同一组得票比例。单区第一名取一席，合区按黑尔配额和最大余数分配。',
        ) +
        pick('mode', '录入方式', { count: '分区票数', uniform: '各区同一比例' }) +
        `<div data-mode="count">${table(
          ['选区', '甲票', '乙票', '丙票'],
          seq(5).map((i) => [
            i + 1,
            ...(i < 3 ? [42, 38, 20] : [28, 40, 32]).map((v, j) =>
              field('v' + i + j, '第' + (i + 1) + '区' + parties[j] + '票', v),
            ),
          ]),
        )}</div>
       <div data-mode="uniform">${forms([36.4, 38.8, 24.8].map((v, j) => num('u' + j, parties[j] + '得票率 %', v, 0, 100, 0.1)).join(''))}<small>每区按 1,000 张有效票折算，三党合计须为 100%。</small></div>` +
        forms(num('seats', '合区席位', 5, 1, 1000)) +
        text('分区总席位始终为五席。无得票门槛，同票或同余数按甲、乙、丙的顺序取先。', 'small muted'),
      result: (x) => {
        const shares = seq(3).map((j) => Math.round(x['u' + j] * 10))
        if (x.mode === 'uniform' && sum(shares) !== 1000)
          throw Error('三党得票率应合计 100%，当前为 ' + fmt(sum(shares) / 10) + '%。')
        const matrix = seq(5).map((i) => (x.mode === 'uniform' ? shares : seq(3).map((j) => x['v' + i + j])))
        const { votes, total, winners, local, first, remainders, extra, list, tied } = election(
          matrix,
          x.seats,
        )
        return (
          bar(votes, '总票数 · ' + fmt(total) + ' 票') +
          bar(local, '单区相对多数 · 5 席') +
          bar(list, '合区比例分配 · ' + x.seats + ' 席') +
          table(
            ['党', '票率', '单区席率', '合区席率', '初配席', '余票¹'],
            votes.map((v, i) => [
              parties[i],
              pct(v / total),
              pct(local[i] / 5),
              pct(list[i] / x.seats),
              first[i],
              fmt(remainders[i] / x.seats),
            ]),
          ) +
          detail(
            text(
              '各区胜者依次为 ' +
                winners.map((i) => parties[i]).join('、') +
                '。' +
                (tied.length ? '第 ' + tied.join('、') + ' 区出现并列，已按约定顺序分配。' : ''),
            ) +
              text(
                '¹ 配额＝' +
                  fmt(total) +
                  ' ÷ ' +
                  x.seats +
                  ' ≈ ' +
                  fmt(total / x.seats) +
                  ' 票。先取整数席，再按未取整的余票排序。' +
                  (extra.length
                    ? '补席顺序为 ' + extra.map((i) => parties[i]).join('、') + '。'
                    : '无须补席。'),
              ),
          )
        )
      },
      prompt: '只把第一区甲的票数从 42 改为 37。对比两种算法，哪一个席位先移动？改了席位总数时，请比较席率。',
    },
    district: {
      name: '划分选区',
      lesson: 'B07',
      page: 48,
      title: '同一批选民能选出几位甲党代表？',
      setup: () =>
        intro(
          '海堤镇 · 25 名选民',
          '格子中的字是该户选票，小数字是所属区号。先切换横分与纵分，再选一个区号，点击任意格子改画边界。',
        ) +
        '<div class="row"><button type="button" data-band="row">横分五区</button><button type="button" data-band="col">纵分五区</button></div>' +
        pick(
          'zone',
          '把下一格划入',
          Object.fromEntries(seq(5).map((i) => [i + 1, '第 ' + (i + 1) + ' 区'])),
        ) +
        '<div class="pol-town">' +
        gridVotes
          .map(
            (v, i) => `<input type="number" name="z${i}" value="${band(i)}" min="1" max="5" hidden required>
        <button type="button" data-tile="${i}" class="pol-tile">${v}<small></small></button>`,
          )
          .join('') +
        '</div>' +
        text(
          '每区恰好 5 户，只算共边相邻。须同时满足人数相等、各区连通，才计算单席相对多数结果。',
          'muted small',
        ),
      result: (x, el) => {
        const zones = seq(25).map((i) => x['z' + i])
        const { groups, valid, seats } = districts(zones)
        el.querySelectorAll('button[data-tile]').forEach((b, i) => {
          b.dataset.zone = zones[i]
          b.querySelector('small').textContent = zones[i]
          b.setAttribute(
            'aria-label',
            `第${band(i)}行第${band(i, true)}列，支持${gridVotes[i]}，当前第${zones[i]}区`,
          )
        })
        return (
          bar([12, 13], '选票 · 甲 48%，乙 52%') +
          (valid
            ? bar([seats, 5 - seats], '席位 · 甲 ' + pct(seats / 5) + '，乙 ' + pct((5 - seats) / 5))
            : text('尚未满足五区等人口、各自连通。请检查下表。', 'pol-error')) +
          table(
            ['区号', '户数', '甲票', '乙票', '连通', '席位'],
            groups.map(({ n, a, b, connected }, i) => [
              i + 1,
              n,
              a,
              b,
              connected ? '是' : '否',
              valid ? (a > b ? '甲' : '乙') : '—',
            ]),
          ) +
          detail(
            '假定仅甲党候选人来自少数社群，甲的席位率就等于该社群的代表席位率。若不掌握候选人身份，只能报告各党席位。',
          )
        )
      },
      prompt: '能画出让甲党恰获三席的连通方案吗？试从横带开始，在两条相邻的横带中各选一段边界互换。',
    },
    coalition: {
      name: '议会组阁',
      lesson: 'B08',
      page: 49,
      title: '谁退出，联盟就会失去多数？',
      setup: () =>
        intro('议会构成', '修改四党席位与信任门槛，再勾选你打算邀请的政党。投票时各党内部一致。') +
        forms([42, 31, 17, 10].map((n, i) => num('n' + i, parties[i] + '党席位', n, 0, 5000)).join('')) +
        pick('rule', '信任门槛', rules) +
        head('发出组阁邀请') +
        `<div class="row">${parties.map((p, i) => check('in' + i, p + '党', i === 0 || i === 3)).join('')}</div>` +
        check('exclude', '甲乙拒绝合作'),
      result: (x) => {
        const votes = seq(4).map((i) => x['n' + i])
        const { groups, n, need, minimal } = coalition(votes, x.rule)
        const chosen = groups[sum(seq(4).map((i) => (x['in' + i] ? 1 << i : 0)))]
        const compatible = (g) => !x.exclude || !g.members.includes(0) || !g.members.includes(1)
        const possible = minimal.filter(compatible),
          loss = chosen.members.filter((i) => chosen.seats - votes[i] < need)
        return (
          bar(votes, '议会 · ' + fmt(n) + ' 席，竖线为 ' + fmt(need) + ' 席门槛', need / n) +
          stat(
            '当前组合 · ' + chips(chosen.members),
            chosen.seats +
              ' 席 · ' +
              (!compatible(chosen)
                ? '违反合作约束'
                : chosen.seats < need
                  ? '还差 ' + (need - chosen.seats) + ' 席'
                  : chosen.minimal
                    ? '最小获胜'
                    : '可获信任'),
          ) +
          text(
            !compatible(chosen)
              ? '需移除甲或乙，或放宽结盟约束。'
              : chosen.seats < need
                ? '增加伙伴，观察能否达到信任门槛。'
                : loss.length
                  ? '退出就会导致失去多数的政党为 ' + loss.map((i) => parties[i]).join('、') + '。'
                  : '任何一党单独退出都不影响过关。',
          ) +
          head('所有最小获胜联盟 · ' + possible.length + ' 组') +
          (possible.length
            ? table(
                ['组合', '总席位', '超过门槛', '最小党退出后'],
                possible.map((g) => [
                  chips(g.members),
                  g.seats,
                  g.seats - need,
                  g.seats - Math.min(...g.members.map((i) => votes[i])),
                ]),
              )
            : text('当前约束下不存在可获信任的联盟。')) +
          detail(
            '最小获胜要求所有成员都不可替代。检查每个组合时，只须试着移走席位最少的一党，若这一步就会失去多数，移走更大的党也会如此。',
          )
        )
      },
      prompt: '给丁党多分 1 席，再看门槛是否随总席位上升。为什么伙伴较少的联盟未必拥有最少的席位？',
    },
    veto: {
      name: '预算否决',
      lesson: 'B04',
      page: 40,
      title: '预算案在哪一步被拦住？',
      setup: () =>
        intro('双院制模拟', '每院按全体计票。初审和覆议时阵营不变，首长最多退回一次。') +
        table(
          ['机构', '全体人数', '赞成票'],
          ['下院', '上院'].map((s, i) => [
            s,
            field('n' + i, s + '人数', i ? 30 : 100, 1),
            field('y' + i, s + '赞成', i ? 19 : 68),
          ]),
        ) +
        pick('rule', '初审门槛', rules) +
        check('returned', '行政首长退回预算案', true) +
        pick('override', '覆议门槛', rules, 'two'),
      result: (x) => {
        const chambers = [
          [x.n0, x.y0],
          [x.n1, x.y1],
        ]
        const { stages, initial, pass } = veto(chambers, x.rule, x.returned, x.override)
        const route = ['下院', '上院', '行政首长', '下院覆议', '上院覆议']
        const stops = [stages[0][0].pass, stages[0][1].pass, true, stages[1][0].pass, stages[1][1].pass]
        const stop = stops.slice(0, x.returned ? 5 : 3).indexOf(false)
        return (
          stat(
            '议案状态',
            pass ? (x.returned ? '两院推翻否决' : '首长签署通过') : '未通过 · ' + route[stop],
          ) +
          `<div class="pol-route">${route
            .slice(0, x.returned ? 5 : 3)
            .map(
              (s, i) =>
                `<span class="${i === stop ? 'fail' : stop < 0 || i < stop ? 'pass' : ''}">${s} · ${i === stop ? '止步' : stop >= 0 && i > stop ? '未到' : i === 2 && x.returned ? '退回' : '通过'}</span>`,
            )
            .join(' → ')}</div>` +
          table(
            ['环节', '至少赞成', '最少阻挡', '本次反对', '余量'],
            stages.flatMap((round, i) =>
              round.map(({ need, block, margin }, j) => [
                (i ? '覆议' : '初审') + ' · ' + (j ? '上' : '下'),
                need,
                block,
                chambers[j][0] - chambers[j][1],
                margin > 0 ? '+' + margin : margin,
              ]),
            ),
          ) +
          detail(
            text('阻挡数＝总人数−通过门槛＋1。余量＝赞成票−门槛。负数表示票数不足。') +
              (!initial || !x.returned ? text('尚未发生的环节按给定票数试算。') : ''),
          )
        )
      },
      prompt: '保持赞成票不动，把覆议门槛从三分之二降为五分之三。上院的 11 张反对票还能阻止通过吗？',
    },
    public: {
      name: '公共品',
      lesson: 'I03',
      page: 172,
      title: '大家都愿意使用，谁来付费？',
      setup: () =>
        intro(
          '出口认证平台',
          '每家最多出资一次。每一笔出资都使全体企业分别获得同样的共享收益，出资者还可获得专享服务。金额单位为万元。',
        ) +
        forms(
          num('n', '企业总数', 10, 2, 10000) +
            num('k', '其他出资企业', 6, 0, 9999) +
            num('c', '单家出资成本', 4, 0, 10000, 0.1) +
            num('b', '每笔给每家的收益', 1, 0, 10000, 0.1) +
            num('m', '专享服务价值', 0, 0, 10000, 0.1),
        ),
      result: (x) => {
        const { n, k, c, b, m } = x,
          { free, join, difference, external, value, all, members } = publicGood(n, k, c, b, m)
        return (
          `<div class="pol-pair">${stat('自己不出资', fmt(free) + ' 万') + stat('自己出资', fmt(join) + ' 万')}</div>` +
          text(
            '其他 ' +
              k +
              ' 家已出资。自己再投入，个人净值变化为 ' +
              fmt(b) +
              ' ＋ ' +
              fmt(m) +
              ' − ' +
              fmt(c) +
              ' ＝ ' +
              fmt(difference) +
              ' 万元。',
          ) +
          detail(
            Math.abs(difference) < 1e-8
              ? '个人在两项选择之间无差异。'
              : difference > 0
                ? '个人有出资激励。'
                : value > 0
                  ? '搭便车有利于个人，但集体错过了净增益。'
                  : '按现有参数，个人和群体都没有从额外出资中获得正净收益。',
          ) +
          table(
            ['口径', '收益（万元）'],
            [
              ['新增一笔给其他企业的收益', fmt(external)],
              ['新增一笔的群体净收益¹', fmt(value)],
              ['全体出资的每家净收益（含服务）', fmt(members)],
              ['全体出资的群体净收益¹', fmt(all)],
            ],
          ) +
          text('¹ 群体口径只计共享收益和出资成本，专享服务的资源成本未知，暂不计入。', 'small muted')
        )
      },
      prompt: '把专享服务从 0 逐步提高到 3 和 4。找到个人愿意承担成本的临界点，再问服务的经费从哪里来。',
    },
    choice: {
      name: '集体选择',
      lesson: 'I03',
      page: 173,
      title: '换一轮表决顺序，谁能胜出？',
      setup: () =>
        intro(
          '三组代表',
          '甲建医院，乙建学校，丙修道路。按真实偏好两两表决，平局即搁置。三项按从最喜欢到最不喜欢排列。',
        ) +
        table(
          ['组别', '人数', '偏好排序'],
          ['ABC', 'BCA', 'CAB'].map((p, i) => [
            '组 ' + (i + 1),
            field('w' + i, '组 ' + (i + 1) + ' 人数', 1, 1),
            pick('o' + i, '第 ' + (i + 1) + ' 组', options(permutations), p),
          ]),
        ) +
        pick(
          'agenda',
          '表决顺序',
          Object.fromEntries(
            permutations.map((p) => [p, labels(p.slice(0, 2)) + ' 先比，再比' + labels(p[2])]),
          ),
        ) +
        forms(
          pick('organizer', '组织者', { 0: '组 1', 1: '组 2', 2: '组 3' }) +
            num('cost', '组织总成本（点）', 4, 0, 1000000) +
            num('common', '每组程序收益（点）', 2, 0, 1000000),
        ) +
        text('组织者组内均摊成本，各组获得相同的程序收益，成员仍诚实投票。', 'small muted') +
        '<hr>' +
        topic('另一个实验 · I04', '五位选民的支出轴') +
        text('输入五位选民希望的支出比例。每人投给离自己的峰值最近的一项，等距时弃权。', 'muted') +
        forms(
          [10, 20, 35, 40, 80]
            .map((v, i) => num('ideal' + i, '选民 ' + (i + 1) + '（%）', v, 0, 100))
            .join('') + num('challenge', '挑战方案（%）', 40, 0, 100),
        ) +
        check('double', '让一位选民拥有两个峰') +
        forms(num('voter', '双峰选民编号', 1, 1, 5) + num('peak', '第二峰（%）', 41, 0, 100)) +
        pick('extra', '另算 I04 固定案例', { 0: '原有甲至戊', 1: '新增己', 2: '新增己和庚' }),
      result: (x) => {
        const w = seq(3).map((i) => x['w' + i]),
          o = seq(3).map((i) => x['o' + i])
        const { pairings, cycle, first, second } = choice(w, o, x.agenda)
        const winner = (row) => (row?.winner ? labels(row.winner) : '平局')
        const ideals = seq(5).map((i) => x['ideal' + i]),
          alt = x.double ? x.peak : null
        const { center, ordered, threats, ballots } = median(ideals, alt, x.challenge, x.voter - 1)
        const counts = [1, -1, 0].map((v) => ballots.filter((y) => y === v).length)
        const duel = (row) => [
          labels(row.a) + ' 对 ' + labels(row.b),
          row.left + ' 比 ' + row.right,
          winner(row),
        ]
        return (
          stat('依次表决', second?.winner ? winner(second) + ' 胜出' : '平局，议案搁置') +
          text(
            '首轮 ' +
              duel(first).join(' · ') +
              (second ? ' 胜，次轮 ' + duel(second).join(' · ') + (second.winner ? ' 胜' : '') : '') +
              '。组 ' +
              (+x.organizer + 1) +
              ' 每人分担 ' +
              fmt(x.cost / w[x.organizer]) +
              ' 点。只计程序收益，组织组净得 ' +
              (x.common - x.cost) +
              ' 点，其余每组得 ' +
              x.common +
              ' 点。',
          ) +
          table(['全体两两比较', '票数', '胜者'], pairings.map(duel)) +
          detail(
            cycle
              ? '出现孔多塞循环。三项各胜一次，没有方案能击败所有对手。换一个先比较的组合，观察最后结果。'
              : '当前三项不构成严格多数循环。请在票表中检查有没有能击败其余两项的方案。',
          ) +
          '<hr>' +
          topic('另一个实验 · ' + lesson('I04'), '中位方案能守住吗？') +
          text('原始理想点排序为 ' + ordered.join('、') + '%，中位方案为 ' + center + '%。', 'muted') +
          `<figure class="pol-axis"><figcaption>各人理想支出比例，轴从 0% 到 100%</figcaption>${ideals.map((n, i) => `<div><span>${i + 1} 号</span><div><b style="left:${center}%"></b><i style="left:${n}%"></i>${i === x.voter - 1 && x.double ? `<i class="pol-alt" style="left:${alt}%"></i>` : ''}</div><strong>${n}${i === x.voter - 1 && x.double ? ' / ' + alt : ''}%</strong></div>`).join('')}</figure>` +
          table(
            ['中位 ' + center + '%', '挑战 ' + x.challenge + '%', '无差异'],
            [counts.map((n) => n + ' 人')],
          ) +
          text(
            x.challenge === center
              ? '两项重合，请更换挑战比例。'
              : counts[1] >= 3
                ? '挑战者获胜。'
                : counts[0] >= 3
                  ? '中位方案获胜。'
                  : '双方均未取得三票。',
          ) +
          detail(
            text(
              threats.length
                ? '逐一检查 0% 至 100% 的整数方案，有 ' +
                    threats.length +
                    ' 个能击败原中位点，包括 ' +
                    threats.slice(0, 5).join('%、') +
                    '%。'
                : '0% 至 100% 的整数方案中，没有能以至少三票击败原中位点的选项。',
            ) +
              text(
                (x.double
                  ? x.voter +
                    ' 号按离两个峰中较近者的距离投票。打破单峰条件后，中位结论未必失效，但原证明不再普遍适用。'
                  : '在一维单峰偏好下，向任意一侧移动都会遇到另一侧连同中位点的至少三人反对。'),
              ),
          ) +
          head('I04 固定案例 · 20% 对 35%') +
          text(
            '单独使用原题 10、20、35、40、80 五个理想点。新增选民都更喜欢 20%。当前加入 ' +
              x.extra +
              ' 人，得票为 ' +
              (2 + Number(x.extra)) +
              ' 比 3，' +
              ['35% 胜。', '双方平局。', '20% 胜。'][x.extra],
          )
        )
      },
      prompt: '让 1 号选民也喜欢 41%，再用 41% 挑战原来的 35%。谁改变了投票？',
    },
    game: {
      name: '收益矩阵',
      lesson: 'I01',
      page: 167,
      title: '谁愿意单方面改变行动？',
      setup: () =>
        intro(
          '双人同时行动',
          '甲选行，乙选列。每格左侧为甲的收益，右侧为乙的收益。试着改动一格，观察各方的最佳回应。',
        ) +
        '<div class="row"><button type="button" data-game="river">治污困境</button><button type="button" data-game="customs">海关协调</button><button type="button" data-game="coin">猜硬币</button></div>' +
        `<input type="hidden" name="scenario" value="river"><p data-scenario></p>
      <div class="pol-matrix">${table(
        ['甲 \\ 乙', '列 1', '列 2'],
        seq(2).map((i) => [
          '行 ' + (i + 1),
          ...seq(2).map(
            (j) =>
              `<div class="pol-cell" data-cell="${i}${j}">${[0, 1].map((k) => field('g' + i + j + k, '第' + (i + 1) + '行第' + (j + 1) + '列' + parties[k] + '的收益', games.river[i * 4 + j * 2 + k], -999, 999, 0.1)).join('')}</div>`,
          ),
        ]),
      )}</div>` +
        text('下划线表示最佳回应。标有双重边框的格子是纯策略纳什均衡。', 'small muted'),
      result: (x, el) => {
        const matrix = seq(2).map((i) => seq(2).map((j) => seq(2).map((k) => x['g' + i + j + k])))
        const { marks, equilibria } = bestResponses(matrix)
        marks.forEach((row, i) =>
          row.forEach((pair, j) => {
            const cell = el.querySelector('[data-cell="' + i + j + '"]')
            cell.classList.toggle('pol-mutual', pair.every(Boolean))
            pair.forEach((yes, k) => cell.children[k].classList.toggle('pol-best', yes))
          }),
        )
        const coords = ([i, j]) => '第 ' + (i + 1) + ' 行第 ' + (j + 1) + ' 列'
        const reply = (pair, label) => pair.flatMap((b, k) => (b ? [label + ' ' + (k + 1)] : [])).join(' 或 ')
        return (
          stat('纯策略纳什均衡', equilibria.length + ' 个') +
          text(
            equilibria.length
              ? equilibria.map((ij) => coords(ij) + '（' + matrix[ij[0]][ij[1]].join('，') + '）').join('、')
              : '没有任何一格同时满足双方的最佳回应。这里未计算混合策略。',
          ) +
          table(
            ['给定对方', '比较自己的收益', '最佳回应'],
            [
              ...seq(2).map((j) => [
                '乙选列 ' + (j + 1),
                matrix.map((row) => row[j][0]).join(' 与 '),
                reply(
                  marks.map((row) => row[j][0]),
                  '甲选行',
                ),
              ]),
              ...seq(2).map((i) => [
                '甲选行 ' + (i + 1),
                matrix[i].map((p) => p[1]).join(' 与 '),
                reply(
                  marks[i].map((p) => p[1]),
                  '乙选列',
                ),
              ]),
            ],
          ) +
          detail(
            text(
              '逐列看甲，逐行看乙。若相同，两个行动都算最佳回应。任何一方有严格改善的单方面偏离，就足以排除这一格。',
            ) +
              text(
                '找到均衡后仍要问是否存在双方都更喜欢的格子。 ' +
                  link('politics/repeat', '让双方再次相遇 →'),
              ),
          )
        )
      },
      prompt: '在治污困境中，给甲乙所有不治理的行动分别扣 2 分。把扣减改为 3 分，比较最佳回应是否唯一。',
    },
    capacity: {
      name: '指标权重',
      lesson: 'A04',
      page: 13,
      title: '哪一项能力决定总分？',
      setup: () =>
        intro(
          '两县服务评估',
          '征收率与按期申诉处理率按百分数计分。救援分每多等一小时扣五分，满分为一百。用同一套权重计算两地。',
        ) +
        table(
          ['县', '征收率', '救援均时', '按期处理'],
          [
            ['山北', '95%', '8 小时', '60%'],
            ['山南', '70%', '4 小时', '90%'],
          ],
        ) +
        '<div class="row"><button type="button" data-team="budget">财政组权重</button><button type="button" data-team="rescue">救援组权重</button></div>' +
        forms(
          ['征收', '救援', '申诉']
            .map((s, i) => num('weight' + i, s + '权重', [70, 20, 10][i], 0, 100))
            .join(''),
        ) +
        text('各项设 0 至 100。系统会按权重总和归一化。', 'muted small'),
      result: (x) => {
        const weights = seq(3).map((i) => x['weight' + i])
        const {
          parts,
          scores: [a, b],
        } = capacity(weights)
        return (
          stat(
            '综合分 · 山北 ' + fmt(a) + ' / 山南 ' + fmt(b),
            Math.abs(a - b) < 1e-9
              ? '两县同分'
              : (a > b ? '山北' : '山南') + '领先 ' + fmt(Math.abs(a - b)) + ' 分',
          ) +
          table(
            ['项目', '实际权重', '山北得分', '山南得分'],
            ['征收', '救援', '申诉'].map((s, i) => [
              s,
              pct(weights[i] / sum(weights)),
              fmt(parts[0][i]),
              fmt(parts[1][i]),
            ]),
          ) +
          detail(
            '每项得分＝指标分 × 该项权重 ÷ 权重总和。山北救援分为 100−5×8＝60，山南为 100−5×4＝80。结果保留两位小数，合计使用未取整的数值。',
          ) +
          text(
            '两县差距的符号取决于 25×征收权重 − 20×救援权重 − 30×申诉权重。修改其中一项，看看哪一组权重恰好将差距抵消。',
          )
        )
      },
      prompt: '将三项权重都设为 20。只改变征收权重，何时两地同分？交通条件若不同，如何改进救援指标？',
    },
    repeat: {
      name: '重复合作',
      lesson: 'I02',
      page: 169,
      title: '未来的收益值得今天守约吗？',
      setup: () =>
        intro(
          '无限重复的对称博弈',
          '双方先合作，完全观察上期行动。任一方违约后，双方永远停止合作。考察今天单独违约一次的激励。',
        ) +
        forms(
          num('R', '共同合作 R', 3, -1000, 1000, 0.1) +
            num('T', '单方违约 T', 5, -1000, 1000, 0.1) +
            num('P', '共同不合作 P', 1, -1000, 1000, 0.1) +
            num('S', '单方守约 S', 0, -1000, 1000, 0.1),
        ) +
        `<label>未来折扣 δ <output data-delta></output><input type="range" name="delta" min="0" max="0.999" step="0.001" value="0.6"></label>` +
        text('0 表示只看眼前，越接近 1 越看重未来。拖动滑条或用方向键逐步修改。', 'small muted'),
      result: (x, el) => {
        const { R, T, P, S, delta: d } = x,
          { cooperate, deviate, margin, credible, threshold } = repeat(R, T, P, S, d)
        const ok = margin >= -1e-9
        const cross = threshold !== null && threshold >= 0 && threshold < 1
        const condition =
          T === P
            ? '两种选择的排序不随折扣改变。'
            : cross
              ? '临界值 δ＝(T − R) ÷ (T − P) ≈ ' +
                fmt(threshold, 5) +
                '。δ ' +
                (T > P ? '≥' : '≤') +
                ' 临界值时，守约现值不低于违约。'
              : '相等点不在 0 ≤ δ < 1 内，当前区间始终' + (ok ? '守约更有利。' : '违约更有利。')
        el.querySelector('[data-delta]').textContent = fmt(d, 3)
        const benefit = (z) => R - T + z * (T - P),
          lim = Math.max(Math.abs(benefit(0)), Math.abs(benefit(1)), 1)
        const y = (z) => 90 - (benefit(z) * 62) / lim
        return (
          `<div class="pol-pair">${stat('持续合作现值', fmt(cooperate)) + stat('违约后受罚现值', fmt(deviate))}</div>` +
          text('合作＝R ÷ (1−δ)，违约＝T ＋ δP ÷ (1−δ)。两者之差为 ' + fmt(cooperate - deviate) + '。') +
          `<figure class="pol-discount"><figcaption>守约现值差 × (1−δ) ｜ 线上方守约占优</figcaption>
        <svg role="img" aria-label="折扣因子从零到一时折算现值差的变化，${condition}" viewBox="0 0 400 198">
        <path fill="#e2f1ee" d="M60 18h320v72H60z"/><path fill="#f6ece0" d="M60 90h320v72H60z"/>
        <path d="M60 18V162M60 90H380" stroke="#73848c" fill="none"/>
        <path d="M${60 + d * 320} 18V162" stroke="var(--gold)" stroke-dasharray="3,3"/>
        <path d="M60 ${y(0)}L380 ${y(1)}" stroke="var(--sea)" stroke-width="3"/>
        <circle cx="${60 + d * 320}" cy="${y(d)}" r="5" fill="var(--gold)"/>
        <g font-size="13" fill="currentColor" text-anchor="middle">
        <text x="60" y="181">0</text><text x="220" y="181">折扣因子 δ</text><text x="380" y="181">1</text>
        <text x="28" y="95">0</text><text x="28" y="33">${fmt(lim)}</text><text x="28" y="157">${fmt(-lim)}</text>
        </g></svg></figure>` +
          text(condition) +
          detail(
            text(
              !credible
                ? '惩罚不可信。P 小于 S，惩罚阶段会有人愿意单独恢复合作。'
                : ok
                  ? '两项检验都通过。没有人能在合作阶段靠一次违约多赚，永久惩罚在事后也是双方最佳回应。'
                  : '惩罚可执行，但不足以抵消眼前诱惑。',
            ) + text('图中画的是 R−T＋δ(T−P)，与现值差同号。右端点只显示极限。'),
          )
        )
      },
      prompt: '将单方违约收益从 5 提到 7。原本折扣为 0.6 的合作者还愿意维持协议吗？',
    },
  }
  const games = {
    river: [3, 3, 0, 5, 5, 0, 1, 1],
    customs: [4, 4, 0, 2, 2, 0, 2, 2],
    coin: [1, -1, -1, 1, -1, 1, 1, -1],
  }
  const actions = {
    river: '行动 1 为治理，行动 2 为不治理。',
    customs: '行动 1 为接入新标准，行动 2 为沿用旧制。',
    coin: '行动 1 为正面，行动 2 为反面。双方同时选面。',
  }

  window.politics = (el, sub) => {
    const key = Object.hasOwn(configs, sub) ? sub : 'election',
      cfg = configs[key]
    el.innerHTML = `<div class="pol-lab">
   <div class="row between"><div><div class="kicker">POLITICAL SCIENCE　/　教学模拟</div><h1>政治制度实验室</h1></div></div>
   <div class="tabs">${Object.entries(configs)
     .map(
       ([k, c]) =>
         `<a class="btn ${k === key ? 'active' : ''}" ${k === key ? 'aria-current="page"' : ''} href="#politics/${k}">${c.name}</a>`,
     )
     .join('')}</div>
   <div class="pol-work">
     <form class="card pol-set" autocomplete="off" novalidate>${cfg.setup()}
       <div class="row between"><small class="muted">自动保留上次有效输入</small><button type="button" data-reset>恢复默认</button></div>
       <button type="button" class="pol-jump" data-result>查看复算结果 ↓</button>
     </form>
     <section class="card pol-set pol-show">${topic('02　即时复算', cfg.title)}
       <div class="pol-result num" aria-live="polite"></div>
       <div class="pol-prompt"><div class="kicker">再试一次</div>${cfg.prompt}</div>
       <div class="row small">${lesson(cfg.lesson)}</div>
       <button type="button" class="pol-jump" data-input>↑ 回到参数</button>
     </section>
   </div></div>`
    const form = el.querySelector('form'),
      fields = [...form.querySelectorAll('input,select')]
    const output = el.querySelector('.pol-result')
    function jump(target) {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
    el.querySelector('[data-result]').onclick = () => jump(el.querySelector('.pol-show'))
    el.querySelector('[data-input]').onclick = () => jump(form)
    function read() {
      const data = {}
      for (const f of fields) {
        if (f.type === 'checkbox') data[f.name] = f.checked
        else if (f.type === 'number' || f.type === 'range') {
          if (!f.disabled && !f.validity.valid) {
            const bounds = f.min + ' 至 ' + f.max
            throw Error(
              '请检查「' +
                f.getAttribute('aria-label') +
                '」，范围 ' +
                bounds +
                '，' +
                (f.step === '1' ? '请填整数。' : '精确到 ' + f.step + '。'),
            )
          }
          data[f.name] = f.valueAsNumber
        } else data[f.name] = f.value
      }
      return data
    }
    function refresh(remember = true) {
      form.querySelectorAll('[data-mode]').forEach((panel) => {
        panel.hidden = panel.dataset.mode !== form.elements.mode.value
        panel.querySelectorAll('input').forEach((f) => (f.disabled = panel.hidden))
      })
      if (key === 'game') {
        const scenario = form.elements.scenario.value
        el.querySelector('[data-scenario]').textContent = actions[scenario]
        form
          .querySelectorAll('button[data-game]')
          .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.game === scenario)))
        form
          .querySelectorAll('.pol-best,.pol-mutual')
          .forEach((e) => e.classList.remove('pol-best', 'pol-mutual'))
      }
      try {
        const values = read()
        output.innerHTML = cfg.result(values, el)
        if (remember) {
          const prior = S.state.politics
          if (!prior || typeof prior !== 'object' || Array.isArray(prior)) S.state.politics = {}
          S.state.politics[key] = Object.fromEntries(
            fields.filter((f) => !f.disabled || f.validity.valid).map((f) => [f.name, values[f.name]]),
          )
          S.save()
        }
        return true
      } catch (e) {
        output.innerHTML = '<div role="alert" class="pol-error">' + S.esc(e.message) + '</div>'
        return false
      }
    }
    const saved = S.state.politics?.[key]
    if (saved)
      for (const f of fields) {
        const value = saved[f.name]
        if (f.type === 'checkbox') f.checked = typeof value === 'boolean' ? value : f.defaultChecked
        else if (f.tagName === 'SELECT') {
          if ([...f.options].some((o) => o.value === value)) f.value = value
        } else if (f.type === 'hidden') {
          if (Object.hasOwn(games, value)) f.value = value
        } else if (Number.isFinite(value)) f.value = value
      }
    if (!refresh(false)) {
      form.reset()
      refresh(false)
    }
    form.addEventListener('submit', (e) => e.preventDefault())
    form.addEventListener('input', () => refresh())
    form.querySelector('[data-reset]').onclick = () => {
      form.reset()
      if (key === 'game') form.elements.scenario.value = 'river'
      refresh()
    }
    form.querySelectorAll('[data-game]').forEach((b) =>
      b.addEventListener('click', () => {
        form.elements.scenario.value = b.dataset.game
        ;[...form.querySelectorAll('[type=number]')].forEach((f, i) => (f.value = games[b.dataset.game][i]))
        refresh()
      }),
    )
    form.querySelectorAll('[data-tile]').forEach(
      (b) =>
        (b.onclick = () => {
          form.elements['z' + b.dataset.tile].value = form.elements.zone.value
          refresh()
        }),
    )
    form.querySelectorAll('[data-band]').forEach(
      (b) =>
        (b.onclick = () => {
          seq(25).forEach((i) => (form.elements['z' + i].value = band(i, b.dataset.band === 'col')))
          refresh()
        }),
    )
    form.querySelectorAll('[data-team]').forEach(
      (b) =>
        (b.onclick = () => {
          const weights = b.dataset.team === 'budget' ? [70, 20, 10] : [20, 50, 30]
          weights.forEach((n, i) => (form.elements['weight' + i].value = n))
          refresh()
        }),
    )
  }

})()

;
/* 数据实验 · 全部为教学模拟。 */
;(() => {
  'use strict'
  const finite = Number.isFinite
  const eps = 1e-9
  const fmt = (n, d = 2) => (finite(n) ? String(+n.toFixed(d)) : '—')
  const pct = (n) => (finite(n) ? n.toFixed(2) + '%' : '缺失')
  const sum = (xs) => xs.reduce((a, b) => a + b, 0)
  const mean = (xs) => (xs.length ? sum(xs) / xs.length : null)
  const median = (xs) => {
    const a = [...xs].sort((a, b) => a - b),
      i = Math.floor(a.length / 2)
    return a.length % 2 ? a[i] : a.length ? (a[i] + a[i - 1]) / 2 : null
  }
  const names = {
    CHN: '中国',
    DEU: '德国',
    FRA: '法国',
    GBR: '英国',
    IND: '印度',
    JPN: '日本',
    KOR: '韩国',
    RUS: '俄罗斯',
    SGP: '新加坡',
    USA: '美国',
    VNM: '越南',
    WLD: '世界',
  }
  const sample = Object.keys(names).filter((k) => k !== 'WLD')
  function route({ fa, ta, pa, da, fb, tb, pb, db, v, due, cap }) {
    const leg = (f, t, p, d) => {
      const days = t + (p * d) / 100
      const late = t > due + eps ? 100 : t + d > due + eps ? p : 0
      return { days, late, total: f + days * v, parts: [f, t * v, (p * d * v) / 100], ok: late <= cap }
    }
    const a = leg(fa, ta, pa, da),
      b = leg(fb, tb, pb, db)
    const cross = (delta, slope) =>
      Math.abs(slope) < eps ? (Math.abs(delta) < eps ? '任意' : '无解') : delta / slope
    return {
      a,
      b,
      vStar: cross(fb - fa, a.days - b.days),
      pStar: cross(b.total - fa - ta * v, (da * v) / 100),
    }
  }
  function series(rows, keys, fixed, useMedian) {
    const chosen = keys.filter((k) => sample.includes(k))
    const group = fixed ? chosen.filter((k) => rows.every((r) => finite(r[k]))) : chosen
    return rows.map((r) => {
      const active = group.filter((k) => finite(r[k])),
        vals = active.map((k) => r[k])
      return { ...r, active, stat: useMedian ? median(vals) : mean(vals) }
    })
  }
  const poll = ({ n, y }) => {
    const p = y / n,
      h = 1.96 * Math.sqrt((p * (1 - p)) / n)
    return { p, h }
  }
  const simpson = ({ x, n, y, m, z, k, t, l, w }) => {
    const rates = [
      [x / n, z / k],
      [y / m, t / l],
      [(x + y) / (n + m), (z + t) / (k + l)],
      [((w * x) / n + ((100 - w) * y) / m) / 100, ((w * z) / k + ((100 - w) * t) / l) / 100],
    ]
    const signs = rates.map(([a, b]) => Math.sign(a - b))
    return { rates, flip: signs[0] === signs[1] && signs[2] * signs[0] === -1 }
  }
  const did = ({ a, b, c, d }) => ({ effect: b - a - (d - c), would: a + (d - c) })
  const bounds = ({ n, a, b }) => [Math.max(0, a + b - n), Math.min(a, b)]
  const bayes = (prior, r) => (prior * r) / (prior * r + 1 - prior)
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { route, series, poll, simpson, did, bounds, bayes, sample }
    return
  }
  S.routeCost = route
  const tabs = {
    route: '航线成本',
    projection: '地图投影',
    simpson: '辛普森悖论',
    poll: '民调误差',
    did: '双重差分',
    bayes: '概率更新',
  }
  const colors = [
    '#123f5e',
    '#b35e2e',
    '#037870',
    '#805985',
    '#7c812e',
    '#3659a0',
    '#aa3863',
    '#267c94',
    '#9a7024',
    '#505b38',
    '#5e6078',
    '#b54139',
    '#03786c',
  ]
  const e = (str) => S.esc(String(str))
  const table = (head, rows) =>
    `<div class="scroll"><table><thead><tr>${head.map((t) => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((t, i) => (i ? `<td>${t}</td>` : `<th scope="row">${t}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`
  const kpi = (label, value) => `<div><small>${label}</small><b>${value}</b></div>`
  const strip = (...parts) => `<div class="ec-strip">${parts.join('')}</div>`
  const note = (text) => `<div class="ec-note">${text}</div>`
  const warn = (text) => `<div class="ec-error" role="alert">${text}</div>`
  const option = (k, title, v) => `<option value="${e(k)}" ${v === k ? 'selected' : ''}>${e(title)}</option>`
  const pick = (key, label, opts, val) =>
    `<label>${label}<select name="${key}">${opts.map(([k, t]) => option(k, t, val)).join('')}</select></label>`
  const refs = (page, ...lessons) =>
    `<div class="row ec-refs">${lessons.map(S.lesson).join('')}</div>`
  const paletteStrip = (cells, max) =>
    `<div class="ec-meter">${cells.map(([v, color]) => `<i style="width:${max > 0 ? (100 * v) / max : 0}%;background:${color}"></i>`).join('')}</div>`
  const bar = (label, v, max, txt, col = colors[2]) =>
    `<div class="ec-bar"><span>${label}</span>${paletteStrip([[v, col]], max)}<b>${txt}</b></div>`
  const legend = (label, col) => `<span class="ec-key" style="--key:${col}">${label}</span>`
  // 表单不在输入时重建，保留焦点、未输完的小数以及键盘操作顺序。
  function form(el, { title, desc, fields, output, before = '', after = '', quick = {}, wide = false }) {
    const defaults = Object.fromEntries(Object.entries(fields).map(([k, [, v]]) => [k, v]))
    el.innerHTML = `<header class="ec-intro"><h2>${title}</h2><p>${desc}</p></header><div class="ec-box ${wide ? 'ec-wide' : ''}"><section class="card"><div class="ec-head"><h3>调整参数</h3><button type="button" data-ec="reset">恢复原值</button></div>${before}<div class="ec-fields">${Object.entries(
      fields,
    )
      .map(
        ([k, [label, v, min = 0, max = 1e7, step = 'any']]) =>
          `<label>${label}<input type="number" value="${v}" min="${min}" max="${max}" step="${step}" required name="${k}"></label>`,
      )
      .join('')}</div><div class="row ec-fast">${Object.keys(quick)
      .map((t) => `<button type="button" data-ec="${t}">${t}</button>`)
      .join('')}</div></section><section class="card ec-output" aria-live="polite"></section></div>${after}`
    const inputs = [...el.querySelectorAll('.ec-fields input')],
      panel = el.querySelector('.ec-output')
    function draw() {
      const invalid = inputs.find((i) => !i.validity.valid)
      if (invalid) {
        panel.innerHTML = warn(
          `请检查「${fields[invalid.name][0]}」。范围 ${invalid.min} 至 ${invalid.max}${invalid.step === '1' ? '，取整数' : ''}。`,
        )
        return
      }
      panel.innerHTML = output(Object.fromEntries(inputs.map((i) => [i.name, i.valueAsNumber])))
    }
    inputs.forEach((i) => (i.oninput = draw))
    el.querySelectorAll('[data-ec]').forEach(
      (b) =>
        (b.onclick = () => {
          const values = b.dataset.ec === 'reset' ? defaults : quick[b.dataset.ec]
          inputs.forEach((i) => {
            if (i.name in values) i.value = values[i.name]
          })
          draw()
        }),
    )
    draw()
  }
  function routes(el) {
    form(el, {
      title: '澄湾港到远岬港，哪条航线更合算？',
      desc: '教学模拟 · 每票货物只会准时或延误一次。先比较期望成本，再检查仓库能承受的迟到风险。',
      wide: true,
      before: `<svg class="ec-route" viewBox="0 0 420 118" role="img" aria-label="澄湾港沿甲线经中转港到远岬港，乙线直达">
        <path d="M44 72 Q120 9 210 29 T376 72" fill="none" stroke="#037870" stroke-width="3"/>
        <path d="M44 72 H376" fill="none" stroke="#b35e2e" stroke-width="3" stroke-dasharray="8,4"/>
        <circle cx="44" cy="72" r="7"/><circle cx="376" cy="72" r="7"/><circle cx="210" cy="29" r="6" fill="#037870"/>
        <text x="44" y="103">澄湾港</text><text x="376" y="103">远岬港</text><text x="210" y="15">中转港</text>
        <text x="147" y="51" fill="#037870">甲线</text><text x="210" y="96" fill="#a5502c">乙线 · 直达</text></svg>`,
      fields: {
        fa: ['甲 · 运费（元）', 900],
        fb: ['乙 · 运费（元）', 1200],
        ta: ['甲 · 通常航时（天）', 6],
        tb: ['乙 · 通常航时（天）', 4],
        pa: ['甲 · 延误概率（%）', 25, 0, 100],
        pb: ['乙 · 延误概率（%）', 10, 0, 100],
        da: ['甲 · 额外天数', 4],
        db: ['乙 · 额外天数', 5],
        v: ['每日时间成本（元）', 80],
        due: ['交付期限（天）', 8],
        cap: ['迟到上限（%）', 15, 0, 100],
      },
      quick: {
        '80 元／天': { v: 80 },
        '120 元／天': { v: 120 },
        '160 元／天': { v: 160 },
        '100 元 · 甲 37.5%': { v: 100, pa: 37.5 },
      },
      output: (o) => {
        const { a, b, vStar, pStar } = route(o),
          gap = a.total - b.total,
          max = Math.max(a.total, b.total)
        const best =
          Math.abs(gap) < eps ? '两线等价' : (gap < 0 ? '甲线' : '乙线') + '省 ' + fmt(Math.abs(gap)) + ' 元'
        const pass = a.ok && b.ok ? '两线均达标' : a.ok ? '仅甲线达标' : b.ok ? '仅乙线达标' : '均不达标'
        const threshold = (x, unit, upper = Infinity) =>
          finite(x) ? (x < -eps || x > upper + eps ? '可行范围内无解' : fmt(x, 5) + unit) : x
        return `<h3>每票期望总成本</h3>${strip(kpi('按期望成本', best), kpi('兼顾交期', pass))}
        <div class="row">${['基础运费', '正常时间成本', '延误期望损失'].map((l, i) => legend(l, colors[i])).join('')}</div>
        ${[a, b]
          .map(
            (r, i) =>
              `<div class="ec-line"><b>${i ? '乙' : '甲'}线 · ${fmt(r.total)} 元</b>${paletteStrip(
                r.parts.map((v, i) => [v, colors[i]]),
                max,
              )}<small>${r.parts.map((v) => fmt(v)).join(' ＋ ')} 元</small></div>`,
          )
          .join('')}
        ${table(
          ['路线', '期望天数', '迟到概率', '交期要求'],
          [a, b].map((r, i) => [i ? '乙' : '甲', fmt(r.days, 4), fmt(r.late) + '%', r.ok ? '满足' : '超限']),
        )}
        <h3>何时两线成本相等？</h3>
        ${strip(kpi('只改每日时间成本', threshold(vStar, ' 元')), kpi('只改甲线延误概率', threshold(pStar, '%', 100)))}
        ${note(`总成本 ＝ 运费 ＋（通常天数 ＋ 延误概率 × 额外天数）× 每日时间成本。甲线为 ${o.fa} ＋ ${fmt(a.days, 5)}v，乙线为 ${o.fb} ＋ ${fmt(b.days, 5)}v。以当前每日 ${o.v} 元计，令甲线的 ${o.fa} ＋ ${o.ta} × ${o.v} ＋ p × ${o.da} × ${o.v} ＝ ${fmt(b.total)}，解出 p。概率代入小数。`)}
        <small>恰好在第 ${o.due} 天结束时到达按准时计。若通常航时已经超期，即使没有延误也会迟到。</small>`
      },
      after:
        `<section class="card"><h3>观察成本临界点 · 可选调参</h3><div class="grid2">
      <label>每日时间成本（元） <b></b><input type="range" data-sync="v" min="0" max="240" step="1"></label>
      <label>甲线延误概率（%） <b></b><input type="range" data-sync="pa" min="0" max="100" step="0.5"></label>
      </div><div class="ec-route-result" aria-live="polite"></div></section>` +
        refs(106, 'E05', 'E06', 'E08'),
    })
    const fields = [...el.querySelectorAll('.ec-fields input')]
    const sliders = [...el.querySelectorAll('[data-sync]')]
    const result = el.querySelector('.ec-route-result')
    function drawLines() {
      const options = Object.fromEntries(fields.map((i) => [i.name, i.valueAsNumber]))
      const valid = fields.every((i) => i.validity.valid)
      sliders.forEach((i) => {
        const k = i.dataset.sync
        if (k === 'v' && valid) i.max = Math.max(240, Math.ceil(options.v))
        i.value = options[k]
        i.parentNode.querySelector('b').textContent = fmt(options[k], 5)
      })
      if (!valid) {
        result.innerHTML = warn('请先在上方修正参数。')
        return
      }
      const { a, b } = route(options),
        lines = [
          ['a', '甲线', '#037870'],
          ['b', '乙线', '#b35e2e', true],
        ]
      const graph = (key, high, label) => {
        const points = Array.from({ length: 21 }, (_, i) => {
          const v = (high * i) / 20,
            { a, b } = route({ ...options, [key]: v })
          return { x: fmt(v, 2), a: a.total, b: b.total }
        })
        return `<div><h3>${label}</h3>${plot(points, lines, '总成本（元）', label)}</div>`
      }
      result.innerHTML =
        strip(
          kpi('甲线合计', fmt(a.total) + ' 元'),
          kpi('乙线合计', fmt(b.total) + ' 元'),
          kpi('甲线 − 乙线', fmt(a.total - b.total) + ' 元'),
        ) +
        `<div class="grid2">${graph('v', +sliders[0].max, '横轴 · 每日时间成本（元）')}${graph('pa', 100, '横轴 · 甲线延误概率（%）')}</div><small>每图只改变横轴参数，其他值固定。交点代表总成本相同。图中每条线按区间等距试算 21 次。</small>`
    }
    sliders.forEach(
      (slider) =>
        (slider.oninput = () => {
          const field = fields.find((i) => i.name === slider.dataset.sync)
          field.value = slider.value
          field.oninput()
          drawLines()
        }),
    )
    fields.forEach((i) => i.addEventListener('input', drawLines))
    el.querySelectorAll('[data-ec]').forEach((b) => b.addEventListener('click', drawLines))
    drawLines()
  }

  function plot(points, lines, unit, title) {
    const xs = points.map((r) => r.x),
      ys = points.flatMap((r) => lines.map(([k]) => r[k])).filter(finite)
    if (!ys.length) return note('这段时期没有有效观测。')
    const width = window.innerWidth < 550 ? 358 : 640,
      x = (i) => 52 + ((width - 88) * i) / Math.max(1, xs.length - 1)
    const hi = Math.max(0, ...ys),
      lo = Math.min(0, ...ys),
      raw = (hi - lo || 1) / 4,
      step = 10 ** Math.floor(Math.log10(raw))
    const dy = (step * Math.ceil((4 * raw) / step)) / 4,
      bottom = Math.floor(lo / dy),
      top = Math.max(bottom + 1, Math.ceil(hi / dy))
    const y = (v) => 207 - (169 * (v / dy - bottom)) / (top - bottom)
    const skip = Math.max(1, Math.ceil((xs.length - 1) / (width > 400 ? 6 : 4)))
    const svg = `<svg class="ec-plot" role="img" viewBox="0 0 ${width} 242" aria-label="${title}，单位为${unit}"><text x="5" y="17">${unit}</text>
      ${Array.from({ length: top - bottom + 1 }, (_, i) => dy * (i + bottom))
        .map(
          (v) =>
            `<line x1="52" x2="${width - 36}" y1="${y(v)}" y2="${y(v)}" stroke="#dbe2e1"/><text x="44" y="${y(v) + 5}" text-anchor="end">${Math.abs(v) > 99999 ? v.toExponential(1) : fmt(v, 3)}</text>`,
        )
        .join('')}
      ${xs.map((v, i) => (i === xs.length - 1 || (!(i % skip) && (xs.length - 1 - i >= skip || !i)) ? `<text x="${x(i)}" y="231" text-anchor="middle">${e(v)}</text>` : '')).join('')}
      ${lines
        .map(([k, l, col, dashed]) => {
          let d = '',
            markers = '',
            pen = false
          points.forEach((r, i) => {
            const v = r[k]
            if (!finite(v)) {
              pen = false
              return
            }
            d += (pen ? 'L' : 'M') + x(i) + ',' + y(v) + ' '
            pen = true
            markers += `<circle cx="${x(i)}" cy="${y(v)}" r="${points.length > 18 ? 2 : 3.7}"><title>${e(l)} · ${e(r.x)} · ${v} ${unit}</title></circle>`
          })
          return `<g fill="${col}"><path d="${d}" stroke="${col}" stroke-width="${dashed ? 2.8 : 2.2}" stroke-dasharray="${dashed ? '5 5' : 'none'}" fill="none"/>${markers}</g>`
        })
        .join('')}</svg>`
    return (
      svg +
      '<div class="row">' +
      lines.map(([, l, col, dash]) => legend(e(l) + (dash ? '（虚线）' : ''), col)).join('') +
      '</div>'
    )
  }
  function methods(el, tab) {
    const count = (name, v, min = 0) => [name, v, min, 1e8, 1]
    const chance = (name, v) => [name, v, 0, 100]
    const specs = {
      simpson: {
        title: '两地都领先，合计却落后？',
        desc: '教学模拟 · 在城乡各自接触的人中，比较甲乙两组的回应率。给双方同样的城乡权重，检查比较方向。',
        fields: {
          x: count('甲 · 城市回应', 9),
          n: count('甲 · 城市总数', 10, 1),
          y: count('甲 · 乡村回应', 36),
          m: count('甲 · 乡村总数', 90, 1),
          z: count('乙 · 城市回应', 72),
          k: count('乙 · 城市总数', 90, 1),
          t: count('乙 · 乡村回应', 3),
          l: count('乙 · 乡村总数', 10, 1),
          w: chance('统一城市权重（%）', 50),
        },
        output: (o) => {
          if (o.x > o.n || o.y > o.m || o.z > o.k || o.t > o.l) return warn('回应人数不能超过该组的总人数。')
          const { rates, flip } = simpson(o)
          return `<h3>${flip ? '合并后方向翻转' : '未发生严格反转'}</h3>${rates.map(([a, b], i) => `<div class="ec-line"><strong>${['城市', '乡村', '直接合并', '按共同权重标准化'][i]}</strong>${bar('甲', a, 1, pct(100 * a))}${bar('乙', b, 1, pct(100 * b), colors[1])}</div>`).join('')}
          ${note(`合并时城市占甲组 ${pct((100 * o.n) / (o.n + o.m))}，占乙组 ${pct((100 * o.k) / (o.k + o.l))}。标准化后双方都按城市 ${fmt(o.w)}%、乡村 ${fmt(100 - o.w)}% 加权。差异仍可能来自接触对象的选择。`)}`
        },
        after: refs(178, 'I07'),
      },
      poll: {
        title: '52% 的支持率能否排除平分？',
        desc: '教学模拟 · 假设大总体、简单随机抽样、支持与反对二选一。先看抽样波动，再单独评估系统漏访。',
        fields: {
          n: count('样本量', 1000, 1),
          y: count('支持人数', 520),
          m: chance('漏访群体占总体（%）', 20),
          r: chance('假设漏访者支持率（%）', 30),
        },
        output: (o) => {
          if (o.y > o.n) return warn('支持人数不可大于样本量。')
          const { p, h } = poll(o),
            lo = p - h,
            hi = p + h,
            adj = (100 - o.m) * p + (o.m * o.r) / 100,
            valid = Math.min(o.y, o.n - o.y) >= 10
          return `<h3>样本覆盖范围内</h3>${strip(kpi('支持率', pct(100 * p)), kpi('净领先', fmt(100 * (2 * p - 1)) + ' 个百分点'))}
          ${
            valid
              ? `<p>95% 正态近似区间为 <b>${pct(100 * lo)} 至 ${pct(100 * hi)}</b>，${lo <= 0.5 && hi >= 0.5 ? '包含' : '不包含'} 50%。</p>
          ${bar('下限', lo, 1, pct(100 * lo))}${bar('样本', p, 1, pct(100 * p), colors[0])}${bar('上限', hi, 1, pct(100 * hi))}
          <p>半宽 ＝ 1.96 × √[p(1−p) ÷ n] ≈ ${fmt(h * 100)} 个百分点。净领先 2p−1 的半宽约为 ${fmt(2 * h * 100)} 个百分点。</p>`
              : warn('支持或反对人数不足 10，本页不报告正态近似区间。')
          }
          ${note(`按假设补入漏访群体后，支持率为 ${pct(adj)}。计算用 ${fmt(100 - o.m)}% × ${pct(p * 100)} ＋ ${o.m}% × ${o.r}%。这是敏感性分析，不能当作补访结果。`)}`
        },
        after: refs(177, 'I06'),
      },
      did: {
        title: '办理时间少了几天能归给改革？',
        desc: '教学模拟 · 平行趋势假设让甲区在未改革时沿用乙区的变化。试着在较早年份人为制造一次分化。',
        fields: {
          a0: ['甲 · 前两期（天）', 13],
          c0: ['乙 · 前两期（天）', 11],
          a: ['甲 · 前一期（天）', 12],
          c: ['乙 · 前一期（天）', 10],
          b: ['甲 · 改革后（天）', 6],
          d: ['乙 · 同期（天）', 8],
        },
        output: (o) => {
          const { effect, would } = did(o),
            trend = o.a - o.a0 - o.c + o.c0
          return `<h3>观测与反事实</h3>${strip(kpi('甲若未改革', fmt(would) + ' 天'), kpi('双重差分', fmt(effect) + ' 天'))}
          ${plot(
            [
              { x: '前两期', a: o.a0, b: o.c0 },
              { x: '前一期', a: o.a, b: o.c, h: o.a },
              { x: '改革后', a: o.b, b: o.d, h: would },
            ],
            [
              ['a', '甲区', colors[0]],
              ['b', '乙区', colors[1]],
              ['h', '甲区反事实', colors[2], true],
            ],
            '天',
            '办理时长',
          )}
          <p>（${o.b} − ${o.a}）−（${o.d} − ${o.c}）＝ ${fmt(effect)} 天。负值表示相对缩短。</p>
          ${would < 0 ? warn('推算出负的办理时间，平行趋势外推与非负时长相冲突。') : ''}
          ${note(`改革前两组的变化差为 ${fmt(trend)} 天。${Math.abs(trend) < eps ? '这一段平行仍无法保证改革后也平行。' : '前期已出现分化，需要重新检验可比性。'}排查同期招聘、跨区申请和样本更替。`)}`
        },
        after: refs(180, 'I09', 'B10'),
      },
      bayes: {
        title: '一条独立证据，该把概率调高多少？',
        desc: '教学模拟 · H 表示货物主要改道，备择假设为非 H。用同一条新证据 E，比较三位分析者的先验。',
        fields: {
          p: chance('先验一（%）', 10),
          q: chance('先验二（%）', 20),
          r: chance('先验三（%）', 40),
          u: chance('P(E | H)（%）', 60),
          v: chance('P(E | 非 H)（%）', 20),
          copies: count('同源转载篇数', 2),
        },
        output: (o) => {
          const ratio = o.u / o.v
          if (!o.u && !o.v) return warn('两种假设都排除这条证据，必须先修正模型。')
          return `<h3>似然比 ${o.u} ÷ ${o.v} ＝ ${o.v ? fmt(ratio, 4) : '∞'}</h3>${[o.p, o.q, o.r]
            .map((n) => {
              const p = n / 100,
                z = o.v ? bayes(p, ratio) : p > 0 ? 1 : NaN
              return `<div class="ec-line">${bar('先验', p, 1, pct(n), colors[0])}${finite(z) ? bar('后验', z, 1, pct(100 * z)) : warn('证据在这个先验下不可能出现。')}</div>`
            })
            .join('')}
          ${note(`后验 ＝ p × P(E | H) ÷ [p × P(E | H) ＋ (1−p) × P(E | 非 H)]。另有 ${o.copies} 篇同源转载，合计仍只更新 1 次。下一条不同来源的材料也需检查条件独立性。`)}<a href="#news/port">回到模拟港口的证据记录 ↗</a>`
        },
        after: refs(188, 'J05'),
      },
    }
    form(el, specs[tab])
  }

  function projection(el) {
    const img = S.landImage(),
      rad = Math.PI / 180
    // 从等距圆柱底图逐扫描行做反投影。底图由公有领域的陆地轮廓画成。
    el.innerHTML = `<header class="ec-intro"><h2>同一对港口，两种投影</h2><p>用球面上的虚构点做几何实验。改变两端纬度，观察连接两点的图上直线与大圆短弧。忽略海岸阻隔与通行条件。</p></header>
    <div class="card"><div class="grid2"><label>甲港 · 西经 70°，纬度 <b></b><input type="range" min="-45" max="55" value="40"></label>
    <label>乙港 · 西经 10°，纬度 <b></b><input type="range" min="-45" max="55" value="50"></label></div><div class="ec-dist" aria-live="polite"></div>
    <div class="row">${legend('球面最短弧', '#a63827')}${legend('各图直线（虚线）', '#123f5e')}</div>
    <div class="grid2">${['等距圆柱', '墨卡托'].map((t) => `<div><h3>${t}投影</h3><canvas width="1040" height="680" aria-label="${t}投影中的直线和大圆航线"></canvas></div>`).join('')}</div>
    ${note('两图均截取西经 100° 至东经 20°，画布以航线中点附近为中心，按各自比例等比缩放。墨卡托图上的直线沿恒定航向，跨纬度时通常与大圆弧不同。等距圆柱投影的标准纬线为赤道，沿纬圈量东西距离须考虑纬度。')}
    <p class="muted">Natural Earth 1∶5000 万陆地与陆界轮廓，公有领域 · 球半径取 6371 千米，表面距离按圆心角计算。仅供课堂比较。</p></div>${refs(96, 'E01')}`
    const sliders = [...el.querySelectorAll('input')],
      canvases = [...el.querySelectorAll('canvas')]
    function draw() {
      const [a, b] = sliders.map((i) => {
        i.parentNode.querySelector('b').textContent = +i.value + '°'
        return +i.value * rad
      })
      const d = Math.acos(Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(60 * rad))
      const merc = (t) => Math.asinh(Math.tan(t)),
        q = Math.abs(a - b) < eps ? Math.cos(a) : (b - a) / (merc(b) - merc(a))
      const rhumb = Math.hypot(b - a, q * 60 * rad)
      el.querySelector('.ec-dist').innerHTML = strip(
        kpi('大圆短弧', fmt(d * 6371, 1) + ' 千米'),
        kpi('恒向线', fmt(rhumb * 6371, 1) + ' 千米'),
        kpi('相差约', fmt((rhumb - d) * 6371, 1) + ' 千米'),
      )
      if (!img.naturalWidth) return
      const arc = Array.from({ length: 81 }, (_, i) => {
        const f = Math.sin((1 - i / 80) * d),
          g = Math.sin((i * d) / 80)
        const x = f * Math.cos(a) * Math.cos(-70 * rad) + g * Math.cos(b) * Math.cos(-10 * rad)
        const y = f * Math.cos(a) * Math.sin(-70 * rad) + g * Math.cos(b) * Math.sin(-10 * rad)
        return [Math.atan2(y, x) / rad, Math.atan2(f * Math.sin(a) + g * Math.sin(b), Math.hypot(x, y))]
      })
      canvases.forEach((canvas, m) => {
        const ctx = canvas.getContext('2d'),
          scale = canvas.width / 120,
          h = canvas.height,
          project = (t) => (m ? merc(t) / rad : t / rad)
        const points = arc.map(([lon, lat]) => [(lon + 100) * scale, project(lat)])
        const y0 = (project(a) + project(b)) / 2
        const need = Math.max(120, ...points.map(([, y]) => (Math.abs(y - y0) * 2.46 * canvas.width) / h)),
          s = canvas.width / need
        const center = canvas.width / 2
        ctx.fillStyle = '#dde7e6'
        ctx.fillRect(0, 0, canvas.width, h)
        const mapW = s * 120,
          x0 = center - mapW / 2
        for (let y = 0; y < h; y++) {
          const r = (y0 + (h / 2 - y) / s) * rad,
            lat = (m ? Math.atan(Math.sinh(r)) : r) / rad
          if (lat >= -90 && lat <= 90)
            ctx.drawImage(
              img,
              (img.width * 80) / 360,
              ((90 - lat) / 180) * img.height,
              img.width / 3,
              1,
              x0,
              y,
              mapW,
              1,
            )
        }
        const coords = points.map(([x, y]) => [x0 + (x / scale) * s, h / 2 - (y - y0) * s])
        for (const direct of [false, true]) {
          ctx.beginPath()
          ctx.setLineDash(direct ? [16, 11] : [])
          ctx.strokeStyle = direct ? '#123f5e' : '#a63827'
          ctx.lineWidth = direct ? 5 : 8
          ;(direct ? [coords[0], coords.at(-1)] : coords).forEach(([x, y], i) =>
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y),
          )
          ctx.stroke()
        }
        ctx.setLineDash([])
        ctx.font = 'bold 34px sans-serif'
        ctx.textAlign = 'center'
        ;[coords[0], coords.at(-1)].forEach(([x, y], i) => {
          ctx.fillStyle = '#123f5e'
          ctx.beginPath()
          ctx.arc(x, y, 11, 0, Math.PI * 2)
          ctx.fill()
          ctx.lineWidth = 7
          ctx.strokeStyle = '#fff'
          ctx.strokeText(i ? '乙' : '甲', x, y + 47)
          ctx.fillText(i ? '乙' : '甲', x, y + 47)
        })
      })
    }
    sliders.forEach((i) => (i.oninput = draw))
    draw()
  }
  window.economics = (el, sub, extra) => {
    const tab = Object.hasOwn(tabs, sub) ? sub : 'route'
    el.innerHTML = `<div class="ec-lab stack"><div><div class="kicker">DATA LAB</div><h1>数据实验室</h1></div><nav class="tabs" aria-label="选择实验">${Object.entries(
      tabs,
    )
      .map(
        ([k, t]) =>
          `<a href="#data/${k}" class="btn ${k === tab ? 'active' : ''}" ${k === tab ? 'aria-current="page"' : ''}>${t}</a>`,
      )
      .join('')}</nav><div class="ec-body stack"></div></div>`
    const body = el.querySelector('.ec-body')
    if (tab === 'route') {
      routes(body)
    }
    else if (tab === 'projection') projection(body)
    else methods(body, tab)
  }
})()

;
;(() => {
  'use strict'
  const { esc: E, save, state, $, toast, download, icon, link } = S
  const PORT = '2024-03-06T',
    SEA = '2024-03-07T23:59'
  const rows = {
    port: [
      [
        'P1',
        '08:00',
        '港口公告',
        '上周前两日 50 船次，本周前两日通过甲线的船次为 30。',
        '港口统计',
        '',
        '当事方表述',
      ],
      ['P2', '08:40', '商报', '甲线少了四成。报道引用港口公告。', '港口统计', 'P1', '转述'],
      ['P3', '09:10', '资讯站', '订单骤降四成。报道转引商报。', '港口统计', 'P2', '观点'],
      [
        'P4',
        '11:00',
        '货主记录',
        '本公司 20 票订单中，12 票照常、6 票改道、2 票待定。',
        '货主台账',
        '',
        '当事方表述',
      ],
      [
        'P5',
        '15:00',
        '港口更正',
        '漏记两船，本周前两日应为 32 船次。基期仍为 50。',
        '港口统计',
        'P1',
        '更正',
      ],
    ].map(([id, t, title, body, group, parent, kind]) => ({
      id,
      title,
      body,
      group,
      parent,
      kind,
      pub: PORT + t,
      source: title,
      event: '2024-03-04 至 03-05（周一、周二）',
    })),
    sea: [
      [
        'R1',
        '2024-01-10',
        'S/RES/2722 (2024) · 第 1 至 3 段',
        '安理会谴责袭击商船的行为，要求停止袭击并释放“银河领袖”号及船员。第 3 段提到会员国依据国际法保卫本国船舶的权利。',
        '文件事实',
        '2023-11-19 商船被扣，2024-01-10 决议通过',
        '4033392',
      ],
      [
        'R2',
        '2024-01-10',
        'S/PV.9527 · 会议记录',
        '安理会就决议最终文本表决，11 票赞成、0 票反对、4 票弃权。修正案另有表决。',
        '程序事实',
        '2024-01-10',
        '4034255',
      ],
      [
        'R3',
        '2024-01-12',
        'S/2024/55 · 英国来函',
        '英方援引自卫权解释其行动。来函可证明公开立场，合法性还需独立审查。',
        '当事方法律主张',
        '2024-01-12',
        '4034248',
      ],
      [
        'R4',
        '2024-01-12',
        'S/2024/56 · 美国来函',
        '美方在致安理会的信中提出自卫理由。',
        '当事方法律主张',
        '2024-01-12',
        '4034249',
      ],
      [
        'R5',
        '2024-01-12',
        'S/PV.9532 · 会议记录',
        '俄方反对将决议解释为对相关行动的授权。对照决议措辞与来函，分别记录。',
        '当事方法律主张',
        '2024-01-12',
        '4035105',
      ],
      [
        'R6',
        '2024-03-07',
        'IMF · Red Sea Attacks Disrupt Global Trade',
        '据 PortWatch 估计，2024 年前两个月，经苏伊士运河的贸易量同比下降约 50%，绕好望角的贸易量同比增加约 74%。两处各自以上年同期为基期。',
        '统计估计',
        '2024-01 至 02',
        'https://www.imf.org/en/Blogs/Articles/2024/03/07/red-sea-attacks-disrupt-global-trade',
      ],
      [
        'R7',
        '2025-05-16',
        'IMF 工作论文 25/93 · 事后方法材料',
        '工作论文讨论由船舶信号估算贸易和模型覆盖率。可以复查估算的局限，无法据此认定某家企业当时的订单取消量。',
        '事后研究',
        '2025-05-16',
        'https://www.imf.org/en/Publications/WP/Issues/2025/05/16/Nowcasting-Global-Trade-from-Space-566957',
      ],
    ].map(([id, date, title, body, kind, event, ref]) => ({
      id,
      pub: date + 'T23:59',
      title,
      body,
      group: id === 'R6' ? 'PortWatch' : title.split(' · ')[0],
      event,
      source: ref.startsWith('https:') ? ref : 'https://digitallibrary.un.org/record/' + ref,
      kind,
    })),
  }
  const types = [
    '待核事实',
    '已核事实',
    '统计估计',
    '当事方表述',
    '转述',
    '更正',
    '观点',
    '理论解释',
    '法律观点',
    '价值判断',
    '预测',
    '教学模拟',
  ]
  function normal(s) {
    const clean = s.normalize('NFKC').trim()
    try {
      const u = new URL(clean)
      u.hash = ''
      for (const k of [...u.searchParams.keys()])
        if (/^(utm_|fbclid|gclid)/i.test(k)) u.searchParams.delete(k)
      u.searchParams.sort()
      return u.href.replace(/\/$/, '')
    } catch {
      return clean.replace(/\s+/g, '').toLowerCase()
    }
  }
  function ledger(list, cut) {
    const visible = list
      .filter((x) => x.pub <= cut)
      .sort((a, b) => a.pub.localeCompare(b.pub) || a.id.localeCompare(b.id))
    const groups = new Map()
    for (const x of visible) {
      let root = x,
        seen = new Set()
      while (root.parent && !seen.has(root.id)) {
        seen.add(root.id)
        const next = visible.find((y) => y.id === root.parent)
        if (!next) break
        root = next
      }
      const id = normal(root.group || root.source || root.id)
      if (!groups.has(id)) groups.set(id, [])
      groups.get(id).push(x)
    }
    return { visible, groups }
  }
  const local = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  const human = (t) => t.replace('T', ' ')
  const lines = (t) =>
    t
      .trim()
      .split(/(?<=[。！？；!?])|\n+/)
      .map((x) => x.trim())
      .filter(Boolean)
  function brier(p, result) {
    if (
      !Array.isArray(p) ||
      p.length !== 3 ||
      !p.every((x) => Number.isFinite(x) && x >= 0 && x <= 1) ||
      Math.abs(p.reduce((a, b) => a + b, 0) - 1) > 1e-8 ||
      !['A', 'B', 'C'].includes(result)
    )
      throw RangeError('三项概率须在 0 至 1 之间且合计为 1')
    return p.reduce((s, x, i) => s + (x - Number('ABC'[i] === result)) ** 2, 0)
  }
  const outcome = (r, lo = 0.4, hi = 0.8) => (r >= hi ? 'A' : r >= lo ? 'B' : 'C')
  const tabNames = { port: '模拟港口', sea: '红海回放', own: '我的剪报', forecast: '预测与复盘' }
  const input = (n, v = '', t = 'text', attr = '') =>
    `<input name="${n}" type="${t}" value="${E(v)}" ${attr}>`
  const area = (n, v = '', h = '') => `<textarea name="${n}" placeholder="${E(h)}">${E(v)}</textarea>`
  const select = (arr, v) =>
    arr.map((name) => `<option ${name === v ? 'selected' : ''}>${E(name)}</option>`).join('')
  const badge = (x) => `<span class="tag">${E(x)}</span>`
  const take = (f, k) => f.elements.namedItem(k).value.trim()
  const srcLink = (r) => (/^https?:\/\//i.test(r.source) ? link(r.source, '原件 ↗') : E(r.source))
  function news(el, sub) {
    const kind = Object.hasOwn(tabNames, sub) ? sub : 'port'
    const db = (state.press ??= {
      clips: [],
      drafts: {},
      snapshots: [],
      predictions: [],
      cut: {},
      frozen: {},
    })
    el.innerHTML = `<div class="row between"><div><p class="kicker">NEWS DESK　/　国际观察</p><h1>新闻分析工作台</h1></div><a class="btn" href="${S.lessonUrl('J01')}">新闻分析课程 ${icon('arrow')}</a></div>
 <p class="muted">可选工具 · 编辑简报、收藏剪报或试算预测误差均不计入课程作答。${S.lesson('J07')}</p>
 <nav class="tabs" aria-label="新闻专题">${Object.keys(tabNames)
   .map((k) => link('#news/' + k, tabNames[k], 'btn' + (k === kind ? ' active' : '')))
   .join('')}</nav><div class="press"></div>`
    const root = $('.press', el)
    if (kind === 'forecast') return predict(root, db)
    const port = kind === 'port',
      sea = kind === 'sea',
      own = kind === 'own'
    const baseline = port ? PORT + '12:00' : sea ? SEA : local()
    db.cut[kind] ??= baseline
    const list = () => (own ? db.clips : rows[kind])
    const render = () => {
      const cut = db.cut[kind] || baseline
      const { visible, groups } = ledger(list(), cut)
      const locked = !!db.frozen[kind]
      const aid = kind + '@' + cut
      const draft = (db.drafts[aid] ??= {
        claims: [],
        explanations: own ? ['', ''] : ['改道与运输延迟', '订单或需求减少'],
        title: '',
        body: '',
        review: '',
        watch: '',
      })
      const snap = db.snapshots.filter((s) => s.kind === kind && s.cut <= cut).reverse()
      const format = (r) => (port ? r.pub.slice(11) : sea ? r.pub.slice(0, 10) : human(r.pub))
      const claimCard = (
        r,
        i,
      ) => `<div class="claim"><div class="row between"><small>命题 ${i + 1}</small><button class="plain" data-remove="${i}" aria-label="移除命题 ${i + 1}">移除</button></div>
  <label>陈述${area('claim' + i, r.text, '地点、时间、主体、动词与单位')}</label>
  <div class="grid2"><label>身份<select name="type${i}">${select(types, r.type)}</select></label><label>证据编号${input('ref' + i, r.ref)}</label></div>
  <label>核对记录${input('check' + i, r.check, 'text', 'placeholder="分母、原文位置、冲突或缺口"')}</label></div>`
      const sourceRows = visible
        .map(
          (
            r,
          ) => `<article class="story"><div class="row">${badge(r.id)}<time>${format(r)}</time> <small>${E(r.kind)}</small></div><h3>${E(r.title)}</h3>
  <p class="savedText">${E(r.body)}</p>
  <div class="muted small">${r.parent ? '引自 ' + E(r.parent) + ' · ' : ''}${srcLink(r)}${r.group ? '　/　' + E(r.group) : ''}</div>
  ${r.notes ? `<p class="savedText">观察　${E(r.notes)}</p>` : ''}
  <button class="plain" data-claim="${r.id}">＋ 拆为命题</button></article>`,
        )
        .join('')
      root.innerHTML = `<section class="card freeze">
   <div><p class="kicker">${port ? '教学模拟 · 统一使用当地时间' : sea ? '历史回放' : '本机资料 · 统一采用本地时间'}</p>
   <h2>${port ? '甲线船次下降，能否说订单也少了四成？' : sea ? '红海航运变化会让订单消失，还是晚到？' : '自己的新闻与观察'}</h2>
   <p>${port ? '读者是仓库主管。以 3 月 6 日星期三作为模拟日期，可先查看午间版。' : sea ? '以采购经理为读者。按发布日期回放，日内时刻不详，统一在当日 23:59 纳入。' : '按原始发布的可知时间筛选。同一份公告的多篇报道可选同一个上游出处。'}</p></div>
   <div class="stack"><label>信息截止${input('cut', sea ? cut.slice(0, 10) : cut, sea ? 'date' : 'datetime-local', locked ? 'disabled' : '')}</label><div class="row">
   <button class="primary" id="freeze" aria-pressed="${locked}">${locked ? '已冻结 · 解锁' : '冻结此时点'}</button>
   ${locked ? '' : port ? '<button data-cut="2024-03-06T12:00">午间</button><button data-cut="2024-03-06T16:00">下午</button>' : sea ? '<button data-cut="2024-03-07T23:59">截止日</button><button data-cut="2025-05-16T23:59">事后复盘</button>' : '<button id="now">回到现在</button>'}
   </div></div></section>
   ${
     own
       ? `<details class="card" id="clipping" ${!list().length ? 'open' : ''}><summary>＋ 录入新闻、转载或更正</summary>
   <form id="addClip" class="stack"><div class="grid2"><label>新闻标题${input('headline', '', 'text', 'required')}</label><label>原始出处或网址${input('source', '', 'text', 'required')}</label>
   <label>最早公开时间${input('published', cut, 'datetime-local', 'required')}</label><label>事件发生日期${input('event', '', 'date')}</label>
   <label>生效日期${input('effect', '', 'date')}</label><label>材料类型<select name="kind">${select(types)}</select></label>
   <label>引用或修订哪一条<select name="parent"><option value="">独立录入</option>${visible.map((r) => `<option value="${r.id}">${r.id} · ${E(r.title)}</option>`).join('')}</select></label>
   <label>来源组${input('group', '', 'text', 'placeholder="可选，留空按出处归并"')}</label></div>
   <label>新闻正文<textarea name="body" required></textarea></label><label>观察记录${area('notes')}</label>
   <div class="row"><button class="primary">保存新闻</button><small class="muted">已有记录保留，勘误请选「更正」并引用旧条目。</small></div></form></details>`
       : ''
   }
   <div class="grid2 desks"><section class="stack evidence">
   <div class="card"><div class="row between"><h2>可见材料</h2><b class="tag" id="groupCount">${visible.length} 条 · ${groups.size} 个来源组</b></div>
   <p class="muted small">按引用链、来源组或去除追踪参数的原始网址合并。不同组也可能依赖同一观测。</p>
   <div class="families">${[...groups.values()].map((g, i) => `<div><b>组 ${i + 1}</b>　${g.map((r) => r.id + (r.parent ? ' → ' + r.parent : '')).join('　')}</div>`).join('')}</div>
   ${sourceRows || '<p>此时点还没有可见的资料。</p>'}
   ${port && visible.length ? `<p class="callout">甲线船次　${visible.some((r) => r.id === 'P5') ? '(32 − 50) ÷ 50 = −36%' : '(30 − 50) ÷ 50 = −40%'}<br><small>本周前两日与上周同期，分母为船次。</small></p>` : ''}
   ${sea && visible.some((r) => r.id === 'R6') ? `<div class="callout"><b>改换两条航道的假设基数</b><label>苏伊士${input('suez', 100, 'number', 'min="0"')}</label><label>好望角${input('cape', 50, 'number', 'min="0"')}</label><output id="traffic"></output><p class="muted small">教学货量，无法匹配同一批订单。<a href="#map/ME/2024">查看航道</a></p></div>` : ''}
   ${port && visible.some((r) => r.id === 'P4') ? `<details><summary>对读示范导语</summary><p>${visible.some((r) => r.id === 'P5') ? '港口补录两船后，本周前两日共 32 船次，比上周同期少 36%［P5］。午间稿引述的 30 船次、降幅 40% 属于初报［P1］。货主记录没有更新，全港订单总数仍待核实。' : '截至 ' + human(cut) + '，港口初报甲线前两日通过 30 船次，比上周同期少 40%［P1］。一家货主 20 票订单中，6 票已改道，2 票待定［P4］。建议向承运人逐票核实到仓日期。'}</p><p>P3 → P2 → P1。P3 把船次改成了订单。P4 可独立说明一家货主的情况，不能代表全港。</p></details>` : ''}
   ${sea && visible.some((r) => r.id === 'R6') ? `<details><summary>对读采购简报</summary><p>截至 2024 年 3 月 7 日，两处通道的贸易量同比变化方向相反［R6］，支持部分货物绕行的解释。不同航道的基数和到港时间不同，仍须按票追查哪些货物改道、延迟或取消。</p><p>先核对本周库存最紧的零件。若延迟期过后仍未补回缺口，且新订单同步下降，再提高对需求减弱的判断权重。自卫权的不同主张另见 R3 至 R5，采购人员不能依据货运变动裁断法律争议。</p></details>` : ''}
   </div>
   <div class="card"><h2>重建时间线</h2><div class="scroll"><table><tr><th>编号</th><th>事件</th><th>公开</th><th>生效</th></tr>${[
     ...visible,
   ]
     .sort((a, b) => (a.event || a.pub).localeCompare(b.event || b.pub))
     .map(
       (r) =>
         `<tr><td>${E(r.id)}</td><td>${E(r.event || '待查')}</td><td>${format(r)}</td><td>${E(r.effect || '—')}</td></tr>`,
     )
     .join('')}</table></div></div>
   <div class="row">${link('#data/bayes', '概率更新 →')}${link('#news/forecast', '三情景预测 →')}</div>
   </section>
   <form id="analysis" class="stack">
   <div class="card"><div class="row between"><h2>01　命题拆解</h2><button type="button" id="addClaim">＋ 新命题</button></div>
   <p class="muted small">从材料按句拆分，再手动校正、分类。区分可核事实和对原因的推断。</p>
   <div id="claims">${draft.claims.map(claimCard).join('')}</div></div>
   <div class="card"><h2>02　竞争解释与证据</h2>
   ${draft.explanations
     .map(
       (v, i) => `<div class="hypo"><label>解释 ${'甲乙'[i]}${input('exp' + i, v)}</label>
   <label>支持证据${input('for' + i, draft['for' + i], 'text', 'placeholder="编号及支持的环节"')}</label>
   <label>冲突和反证${input('against' + i, draft['against' + i])}</label>
   <label>待查的判别材料${input('test' + i, draft['test' + i])}</label></div>`,
     )
     .join('')}</div>
   <div class="card stack"><h2>03　写给决策者的简报</h2>
   <small class="muted">每个截止时点单独保存草稿。换时点后可在下方查看旧版。</small>
   <label>标题${input('title', draft.title)}</label><label>正文${area('report', draft.body, '读者、判断与证据编号、备选方案、代价和改判条件…')}</label>
   <small class="muted" id="chars"></small>
   <label>回看日期${input('watch', draft.watch, 'date')}</label><label>修订说明${area('review', draft.review, '与旧判断相比，哪条新证据改变了你的结论？')}</label>
   <div class="row"><button class="primary" id="archive">保存版本</button><button type="button" id="briefExport">导出简报</button><button type="button" id="blind">盲审新稿</button></div></div></form>
   </div>
   <section class="card"><h2>复盘与修订历史 · ${snap.length}</h2><p class="muted">只列信息截止点不晚于当前设置的存档。展开可核对当次可见资料和原稿。</p>
   ${snap.map((s, i) => `<details><summary>${human(s.cut)}　${E(s.draft.title || '无标题简报')}　<small>存于 ${human(s.stamp)}</small></summary><p class="savedText">${E(report(s))}</p><div class="row"><button data-download="${i}">导出该版</button><button data-copy="${i}">基于此版修订</button></div></details>`).join('')}
   </section>`
      const form = $('#analysis', root),
        q = (s) => $(s, root)
      function sync() {
        draft.claims.forEach((c, i) => {
          for (const k of ['claim', 'type', 'ref', 'check']) c[k === 'claim' ? 'text' : k] = take(form, k + i)
        })
        for (const i of [0, 1]) {
          draft.explanations[i] = take(form, 'exp' + i)
          for (const k of ['for', 'against', 'test']) draft[k + i] = take(form, k + i)
        }
        for (const k of ['title', 'watch', 'review', 'report'])
          draft[k === 'report' ? 'body' : k] = take(form, k)
        q('#chars').textContent = `${draft.body.replace(/\s/g, '').length} 字　/　可选草稿`
        save()
      }
      form.oninput = sync
      form.onchange = sync
      sync()
      const record = () => JSON.parse(JSON.stringify({ kind, cut, draft, visible, stamp: local() }))
      const updateClaims = () => {
        q('#claims').innerHTML = draft.claims.map(claimCard).join('')
        save()
      }
      const change = (t) => {
        if (!locked && t) {
          db.cut[kind] = t
          save()
          render()
        }
      }
      q('[name=cut]').onchange = (e) => {
        if (e.target.value) change(e.target.value + (sea ? 'T23:59' : ''))
      }
      q('#freeze').onclick = () => {
        db.frozen[kind] = !locked
        db.cut[kind] = cut
        save()
        render()
      }
      if (own) {
        const f = q('#addClip')
        if (db.clipDraft?.cut === cut) {
          for (const [name, value] of Object.entries(db.clipDraft.values))
            if (f.elements.namedItem(name)) f.elements.namedItem(name).value = value
          q('#clipping').open = true
        }
        f.oninput = () => {
          db.clipDraft = { cut, values: Object.fromEntries(new FormData(f)) }
          save()
        }
        f.onsubmit = (e) => {
          e.preventDefault()
          const v = (k) => take(f, k),
            parent = v('parent'),
            pub = v('published')
          if (!v('headline') || !v('source') || !v('body')) return toast('请填入标题、出处和正文')
          if (parent && visible.find((r) => r.id === parent)?.pub > pub)
            return toast('上游资料晚于本条发布时间，请核对日期')
          const id = 'N' + (db.clips.length + 1)
          delete db.clipDraft
          db.clips.push({
            id,
            title: v('headline'),
            source: v('source'),
            body: v('body'),
            pub,
            kind: v('kind'),
            parent,
            event: v('event'),
            effect: v('effect'),
            group: v('group'),
            notes: v('notes'),
          })
          if (save()) toast(pub > cut ? '已存入，当前时点不可见' : '已保存 ' + id)
          render()
        }
      }
      if (q('#traffic')) {
        const calc = () => {
          const [a, b] = ['suez', 'cape'].map((k) => q('[name=' + k + ']').valueAsNumber)
          q('#traffic').textContent = [a, b].every((n) => Number.isFinite(n) && n > 0)
            ? `苏伊士减少 ${(0.5 * a).toFixed(2)}，好望角增加 ${(0.74 * b).toFixed(2)}。两项净变化 ${(0.74 * b - 0.5 * a).toFixed(2)}。`
            : '请填入两个正数。'
        }
        q('[name=suez]').oninput = q('[name=cape]').oninput = calc
        calc()
      }
      form.onsubmit = (e) => {
        e.preventDefault()
        sync()
        if (!draft.body && !draft.claims.length) return toast('先写一段简报或添加命题')
        db.snapshots.push(record())
        if (save()) toast('已保存当时可见的材料和判断')
        render()
      }
      root.onclick = (e) => {
        const b = e.target.closest('button')
        if (!b) return
        const d = b.dataset
        if (d.cut) return change(d.cut)
        if (b.id === 'now') return change(local())
        if (d.claim) {
          const r = visible.find((x) => x.id === d.claim)
          const statements = [...new Set([...lines(r.title), ...lines(r.body)])]
          for (const t of statements)
            if (!draft.claims.some((c) => c.text === t && c.ref === r.id))
              draft.claims.push({ text: t, ref: r.id, type: '待核事实', check: '' })
          updateClaims()
          q('#claims').scrollIntoView({ block: 'nearest' })
          return
        }
        if (b.id === 'addClaim') {
          draft.claims.push({ type: '待核事实', text: '', ref: '', check: '' })
          updateClaims()
          q('[name=claim' + (draft.claims.length - 1) + ']').focus()
        }
        if (d.remove !== undefined) {
          draft.claims.splice(+d.remove, 1)
          updateClaims()
        }
        if (b.id === 'briefExport' || d.download !== undefined) {
          const x = b.id === 'briefExport' ? record() : snap[+d.download]
          download('世谱简报-' + x.cut.replace(':', '') + '.md', report(x), 'text/markdown')
        }
        if (b.id === 'blind' || d.copy !== undefined) {
          if (
            draft.body ||
            draft.claims.length ||
            draft.title ||
            draft.review ||
            [0, 1].some((i) => ['for', 'against', 'test'].some((k) => draft[k + i]))
          )
            db.snapshots.push(record())
          if (b.id === 'blind') delete db.drafts[aid]
          else db.drafts[aid] = structuredClone(snap[+d.copy].draft)
          save()
          render()
          q('#analysis').scrollIntoView({ block: 'start' })
        }
      }
    }
    render()
  }
  function report(s) {
    const { draft: d, visible } = s
    return [
      `# ${d.title || tabNames[s.kind]}`,
      tabNames[s.kind] + ' · 截止 ' + human(s.cut),
      '本机存档 ' + human(s.stamp),
      d.body,
      '## 命题与核对',
      ...d.claims.map((c) => `[${c.ref}] ${c.type} · ${c.text}　${c.check}`),
      '## 竞争解释',
      ...d.explanations.map((x, i) =>
        [x, '支持　' + d['for' + i], '冲突　' + d['against' + i], '待查　' + d['test' + i]].join('\n'),
      ),
      '## 来源与时间线',
      ...visible.map(
        (r) =>
          `[${r.id}] ${human(r.pub)}　${r.source}　${r.title}　${r.kind}　引用 ${r.parent || '—'}　来源组 ${r.group || r.source}\n${r.body}\n事件 ${r.event || '待查'}　生效 ${r.effect || '待查'}　${r.notes || ''}`,
      ),
      '回看　' + (d.watch || '未设日期'),
      '修订　' + d.review,
    ].join('\n\n')
  }

  function predict(root, db) {
    const defaults = () => ({
      item: '教学演示 · 未来四周通过量与上年同期之比',
      asof: '2024-03-07',
      due: '2024-04-04',
      low: '0.4',
      high: '0.8',
      A: '0.20',
      B: '0.55',
      C: '0.25',
      reason: '教学概率，未拟合真实资料。',
      basis: '教学样例，假设结算',
      mode: 'demo',
    })
    const record = db.predictions
    function render() {
      const f = (db.plan ??= defaults())
      const demo = f.mode === 'demo'
      const resolved = record.filter((r) => r.actual)
      const summary = ['demo', 'own']
        .map((mode) => {
          const scores = resolved.filter((r) => r.mode === mode).map((r) => brier(r.p, r.actual))
          return (
            (mode === 'demo' ? '教学演示' : '个人预测') +
            '　' +
            (scores.length
              ? '已结算 ' +
                scores.length +
                ' 项 · 平均 ' +
                (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(4)
              : '暂无已结算样本')
          )
        })
        .join('<br>')
      const fields = ['A', 'B', 'C']
      const thresholds = (r) => [`r ≥ ${r.high}`, `${r.low} ≤ r < ${r.high}`, `r < ${r.low}`]
      const itemCard = (r, i) => {
        const ready = r.mode === 'demo' || r.due <= local().slice(0, 10)
        const id = record.length - 1 - i
        const parts = r.actual ? r.p.map((p, j) => (p - Number(r.actual === fields[j])) ** 2) : []
        return `<article class="card forecastRow" data-index="${id}"><div class="row between">${badge(r.mode === 'demo' ? '教学模拟' : '个人预测')}<b>${r.actual ? '结果 ' + r.actual + '　·　' + brier(r.p, r.actual).toFixed(4) : '未结算'}</b></div>
   <h3>${E(r.item)}</h3><p class="small muted">信息截止 ${E(r.asof)}　到期 ${E(r.due)}　锁定于 ${E(human(r.stamp))}</p>
   <p>${E(r.basis)}　${E(r.reason)}</p>
   <div class="probBar">${r.p.map((p) => `<div style="width:${100 * p}%"></div>`).join('')}</div>
   <div class="row between">${thresholds(r)
     .map((t, j) => `<small>${fields[j]} · ${E(t)}<br><b>${(100 * r.p[j]).toFixed(2)}%</b></small>`)
     .join('')}</div>
   ${
     r.actual
       ? `<p class="callout">${parts.map((n) => n.toFixed(4)).join(' + ')} = <strong>${brier(r.p, r.actual).toFixed(4)}</strong></p><p>结算依据　${E(r.evidence)}　${E(human(r.closed))}</p>
   <label>事后复盘${area('after', r.after, '发生了哪些预料之外的事？下次要先查什么？')}</label>`
       : ready
         ? `<form class="settle stack"><label>实测比率 r（有数据时填写）${input('ratio', '', 'number', 'step="any"')}</label><output>未录入结果，保留未结算</output>
   <label>结算依据${input('evidence', '', 'text', 'placeholder="出处与版本，或注明演算假设"')}</label><div class="row"><button>按 r 结算</button>${r.mode === 'demo' ? '<button class="primary" type="button" data-demo>揭晓假设结果</button>' : ''}</div></form>`
         : '<p class="muted">尚未到期，结果栏保持锁定。</p>'
   }</article>`
      }
      root.innerHTML = `<div class="grid2 desks">
  <form class="card stack" id="forecast"><div class="row between"><h2>锁定三情景概率</h2><button type="button" id="switchForecast">${demo ? '新建个人预测' : '加载教学示例'}</button></div>
  <p>${demo ? '课堂演算，观察窗为四周。先锁定预测，再揭晓假设结果。' : '先定义可复核的比率 r、统计口径与时区。到期数据缺失时，保留未结算。'}</p>
  <label>预测对象与比率定义${input('item', f.item, 'text', 'required')}</label>
  <div class="grid2"><label>信息截止日${input('asof', f.asof, 'date', 'required')}</label><label>结算到期日${input('due', f.due, 'date', 'required')}</label>
  <label>下界${input('low', f.low, 'number', 'required step="any"')}</label><label>上界${input('high', f.high, 'number', 'required step="any"')}</label></div>
  <div class="grid3">${fields.map((k, i) => `<label>${k}　<span id="band${i}"></span>${input(k, f[k], 'number', 'aria-label="' + k + ' 档概率" min="0" max="1" step="any" required')}</label>`).join('')}</div>
  <output id="total" aria-live="polite"></output>
  <label>版本、资料源与判定规则${input('basis', f.basis, 'text', 'required')}</label><label>概率依据与领先信号${area('reason', f.reason)}</label>
  <button class="primary" id="lockProb">锁定并存档</button>
  <details><summary>如何评分</summary><p>将实际落入的一档记 1，其余记 0。各档概率与实际指示值之差平方后求和，范围为 0 至 2，越低越好。单次命中不保证长期校准。显示时保留四位，均分按未舍入分值计算。</p><p>${S.lesson('J07')}</p></details>
  </form>
  <section class="stack"><div class="card"><h2>预测历史</h2><p>${summary}　·　未结算 ${record.length - resolved.length} 项</p>
  <p class="small muted">示例和个人预测分别计分。修改判断时另存一条。数据在本机保存。</p>
  ${record.length ? '<button id="forecastExport">导出预测 CSV</button>' : ''}</div>${[...record].reverse().map(itemCard).join('')}</section></div>`
      const form = $('#forecast', root),
        out = $('#total', root),
        lock = $('#lockProb', root)
      function sync() {
        for (const [k, v] of new FormData(form)) f[k] = v
        const p = fields.map((k) => Number(f[k])),
          sum = p.reduce((a, x) => a + x, 0)
        thresholds(f).forEach((label, i) => ($('#band' + i, form).textContent = label))
        let error = ''
        if (!f.low || !f.high || +f.low >= +f.high) error = '下界必须低于上界'
        else if (
          fields.some((k) => !f[k]) ||
          p.some((x) => !Number.isFinite(x) || x < 0 || x > 1) ||
          Math.abs(sum - 1) > 1e-8
        )
          error = '请填满三项 0 至 1 的概率，合计必须为 1'
        else if (!f.asof || !f.due || f.asof > local().slice(0, 10) || f.asof >= f.due)
          error = '截止日不能晚于今天，结算日须晚于截止日'
        else if (!f.item.trim() || !f.basis.trim()) error = '请说明预测对象与判定规则'
        out.textContent = `概率合计 ${sum.toFixed(4)}　${error || '可以锁定'}`
        lock.disabled = !!error
        save()
        return p
      }
      form.oninput = sync
      sync()
      $('#switchForecast', root).onclick = () => {
        db.plan = demo
          ? {
              ...defaults(),
              item: '',
              basis: '',
              reason: '',
              asof: local().slice(0, 10),
              due: '',
              mode: 'own',
            }
          : defaults()
        save()
        render()
      }
      form.onsubmit = (e) => {
        e.preventDefault()
        const p = sync()
        if (lock.disabled) return
        record.push({ ...f, p, stamp: local() })
        if (save()) toast('已锁定，保留原预测')
        render()
        $('.forecastRow', root).scrollIntoView({ block: 'nearest' })
      }
      for (const card of root.querySelectorAll('.forecastRow')) {
        const r = record[card.dataset.index],
          a = $('.settle', card)
        if (r.actual) {
          $('[name=after]', card).oninput = (e) => {
            r.after = e.target.value
            save()
          }
          continue
        }
        if (!a) continue
        const ratio = $('[name=ratio]', a)
        const choice = () =>
          Number.isFinite(ratio.valueAsNumber) ? outcome(ratio.valueAsNumber, +r.low, +r.high) : ''
        ratio.oninput = () =>
          ($('output', a).textContent = choice() ? '按边界归入 ' + choice() : '未录入结果，保留未结算')
        const settle = (actual, evidence) => {
          if (!actual || !evidence) return toast('请同时填写比率与结算依据')
          Object.assign(r, { actual, evidence, closed: local() })
          save()
          render()
        }
        a.onsubmit = (e) => {
          e.preventDefault()
          const basis = take(a, 'evidence')
          settle(choice(), basis ? 'r = ' + ratio.value + ' · ' + basis : '')
        }
        if ($('[data-demo]', a))
          $('[data-demo]', a).onclick = () => settle('B', '教学假设，非历史实测')
      }
      if (record.length)
        $('#forecastExport', root).onclick = () => {
          const rows = [
            [
              'item',
              'as_of',
              'deadline',
              'definition_A',
              'definition_B',
              'definition_C',
              'p_A',
              'p_B',
              'p_C',
              'actual',
              'basis',
              'reason',
              'evidence',
              'review',
              'locked',
              'closed',
              'mode',
            ],
            ...record.map((r) => [
              r.item,
              r.asof,
              r.due,
              ...thresholds(r),
              ...r.p,
              r.actual,
              r.basis,
              r.reason,
              r.evidence,
              r.after,
              r.stamp,
              r.closed,
              r.mode,
            ]),
          ]
          const cell = (v) =>
            '"' +
            String(v ?? '')
              .replace(/^[=+\-@]/, "'$&")
              .replaceAll('"', '""') +
            '"'
          download(
            '世谱-预测历史.csv',
            '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n'),
            'text/csv',
          )
        }
    }
    render()
  }
  S.news = news
  S.newsMath = { brier, ledger, outcome, normal }
})()

;
(()=>{
  'use strict';
  const {$}=S,main=$('#main');
  const places=[['map','地图','S.atlas'],['politics','政治制度'],['data','数据实验'],['news','新闻工作台']];
  const draw={map:S.atlas,politics:window.politics,data:window.economics,news:S.news};
  let box,current;
  function go(){
    let raw=location.hash.slice(1);
    if(raw==='main'){main.focus();return}
    try{raw=decodeURIComponent(raw)}catch{}
    const [a,b='',c='']=raw.split('/'),kind=Object.hasOwn(draw,a)?a:'politics';
    box?.cleanup?.();
    $('#dialog').open&&$('#dialog').close();
    $('#bar').innerHTML='<div class="wrap bar"><a class="brand" href="#politics">世谱实验室</a><nav aria-label="实验">'+
      places.map(([k,t])=>`<a href="#${k}" class="${k===kind?'active':''}" ${k===kind?'aria-current="page"':''}>${t}</a>`).join('')+'<a href="../index.html">课程目录</a></nav></div>';
    box=document.createElement('div');
    if(kind!=='map')box.className='wrap';
    main.replaceChildren(box);
    draw[kind](box,b,c);
    document.title=(box.querySelector('.ec-intro h2,h1')?.textContent||places.find(p=>p[0]===kind)[1])+' · 世谱实验室';
    // 同一实验内换标签时留在原处，换实验才回到页首。
    if(current!==kind)scrollTo(0,0);
    current=kind;
  }
  addEventListener('hashchange',go);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a?.getAttribute('href')==='#main'){e.preventDefault();main.focus()}
  });
  go();
})();
