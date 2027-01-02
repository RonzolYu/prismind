/* 医谱的原创图示。每个函数读一组状态，返回一段 SVG 文本。
   浏览器里用来互动，Node 里用来导出静态图和讲义插图，三处画的是同一张图。
   人体与器官都是示意，大小和位置作了简化。 */
const Figures = (() => {
  "use strict";
  let serial = 0;
  const uid = k => k + (++serial);
  const INK = "#273430", SOFT = "#526760", LINE = "#b9c4bb", PAPER = "#f6f2e9", CARD = "#fffdf8", SKIN = "#ecd9c4", EDGE = "#b79c80";
  const PINE = "#18665d", RUST = "#a14423", BLUE = "#275d76", GOLD = "#a8701a", PLUM = "#714a78", WINE = "#922d44";
  const P = {pine:"#d5e5de", rust:"#f2d9cc", blue:"#d3e2ea", gold:"#f2e2bf", plum:"#e6d9e8", wine:"#f0d3d9", gray:"#e4e3da"};
  const FONT = 'font-family="Microsoft YaHei,SimHei,sans-serif"';
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img"><rect width="${w}" height="${h}" fill="${PAPER}"/>${body}</svg>`;
  const t = (x, y, s, o = {}) => String(s).split("\n").map((line, i) =>
    `<text x="${x}" y="${y + i * (o.lead || (o.size || 18) * 1.4)}" ${FONT} font-size="${o.size || 18}" fill="${o.fill || INK}" text-anchor="${o.at || "middle"}"${o.bold ? ' font-weight="700"' : ""}>${line}</text>`).join("");
  const box = (x, y, w, h, fill = CARD, stroke = LINE, r = 6, sw = 1.5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const line = (x1, y1, x2, y2, c = SOFT, w = 2, dash = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const path = (d, fill = "none", stroke = "none", w = 2, more = "") => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
  const circle = (x, y, r, fill = CARD, stroke = "none", w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const oval = (x, y, a, b, fill, stroke = "none", w = 2, rot = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ""}/>`;
  function arrow(x1, y1, x2, y2, c = SOFT, w = 3) {
    const a = Math.atan2(y2 - y1, x2 - x1), s = 5 + w * 2, p = (d, k) => `${x2 - Math.cos(a + d) * k} ${y2 - Math.sin(a + d) * k}`;
    return line(x1, y1, x2 - Math.cos(a) * s * .7, y2 - Math.sin(a) * s * .7, c, w) + path(`M${x2} ${y2}L${p(.45, s)}L${p(-.45, s)}Z`, c);
  }
  // 弧线末端只画箭头，方向取从 (x1,y1) 到 (x2,y2)。
  function tip(x1, y1, x2, y2, c, k = 17) {
    const a = Math.atan2(y2 - y1, x2 - x1), p = d => `${(x2 - Math.cos(a + d) * k).toFixed(1)} ${(y2 - Math.sin(a + d) * k).toFixed(1)}`;
    return path(`M${x2} ${y2}L${p(.45)}L${p(-.45)}Z`, c);
  }
  const mirror = (cx, body) => `<g transform="translate(${cx} 0)">${body}</g><g transform="translate(${cx} 0) scale(-1 1)">${body}</g>`;
  const hatch = (c = RUST) => { const id = uid("h"); return [`<defs><pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fff" fill-opacity=".35"/><line x1="0" y1="0" x2="0" y2="8" stroke="${c}" stroke-width="4"/></pattern></defs>`, `url(#${id})`]; };
  const tag = (x, y, s, c = PINE, o = {}) => { const w = Math.max(...s.split("\n").map(r => [...r].reduce((n, k) => n + (k.charCodeAt(0) > 255 ? 1 : .58), 0))) * (o.size || 18) + 22, n = s.split("\n").length, h = n * 25 + 10;
    return box(x - w / 2, y - h / 2, w, h, c, "none", 5) + t(x, y - h / 2 + 24, s, {fill:"#fff", size:o.size || 18, bold:1, lead:25}); };

  /* ---------- 人体轮廓，中线 x=0，左右镜像 ---------- */
  const ARM = "M58 122C76 127 84 142 87 166C91 200 98 224 104 252C110 284 116 306 120 326C127 342 124 360 115 364C106 364 103 350 102 336C95 308 87 284 81 254C75 226 70 200 65 172Z";
  const TRUNK = "M0 90H14C14 106 20 113 36 117C54 120 67 128 67 152C67 176 61 196 55 218C51 240 53 262 59 284C63 304 63 316 61 330H0Z";
  const LEG = "M1 318H62C65 356 63 392 55 430C51 450 56 470 55 492C54 524 47 552 43 580C45 590 56 596 56 603H21C20 592 23 582 23 570C20 540 18 512 18 488C18 466 16 450 13 430C9 396 5 360 1 336Z";
  const human = cx => oval(cx, 56, 29, 38, SKIN, EDGE) + mirror(cx, path(ARM, SKIN, EDGE) + path(LEG, SKIN, EDGE) + path(TRUNK, SKIN) + path("M14 90C14 106 20 113 36 117C54 120 67 128 67 152C67 176 61 196 55 218C51 240 53 262 59 284C61 296 62 306 62 318", "none", EDGE)) + line(cx, 90, cx, 92, SKIN);

  function plane(s) {
    const cx = 210, c = {sag:BLUE, cor:GOLD, tra:RUST}[s.p], name = {sag:"矢状面", cor:"冠状面", tra:"水平面"}[s.p], [l, r] = {sag:["右", "左"], cor:["前", "后"], tra:["上", "下"]}[s.p];
    const sheet = {sag:`M${cx - 26} 10L${cx + 26} 36V622L${cx - 26} 596Z`, cor:`M${cx - 140} 10H${cx + 140}V618H${cx - 140}Z`, tra:`M${cx - 150} 262L${cx - 90} 222H${cx + 170}L${cx + 110} 262Z`}[s.p];
    return svg(420, 630, (s.p === "cor" ? path(sheet, c, c, 2, 'fill-opacity=".3"') : "") + human(cx) + (s.p !== "cor" ? path(sheet, c, c, 2, 'fill-opacity=".45"') : path(sheet, c, c, 2, 'fill-opacity=".1"')) +
      (s.p === "sag" ? t(40, 110, l, {size:24, bold:1, fill:c}) + t(380, 110, r, {size:24, bold:1, fill:c}) : s.p === "cor" ? t(210, 290, "近处是" + l, {size:20, bold:1, fill:c}) + t(210, 320, "背面是" + r, {size:20, bold:1, fill:c}) :
        t(36, 190, l, {size:24, bold:1, fill:c}) + t(36, 300, r, {size:24, bold:1, fill:c})) + tag(70, 590, name, c));
  }

  /* ---------- 躯干与器官 ---------- */
  const TORSO = "M150 0C150 26 142 38 110 46C64 56 40 74 34 118C40 170 62 190 70 240C76 290 64 330 62 372C60 420 62 450 66 480H354C358 450 360 420 358 372C356 330 344 290 350 240C358 190 380 170 386 118C380 74 356 56 310 46C278 38 270 26 270 0Z";
  const ORG = {
    lungs:["M196 84C172 66 132 84 116 132C104 170 102 204 110 226C140 212 172 210 196 218Z M224 84C248 66 288 84 304 132C316 170 318 204 310 226C286 212 262 212 246 216C250 190 240 168 224 160Z", "肺"],
    heart:["M206 146C222 130 250 138 258 160C264 184 250 208 232 220C208 212 192 188 194 164C196 154 200 150 206 146Z", "心"],
    dia:["M92 244C120 208 180 210 210 224C244 210 300 210 328 244C300 226 250 222 210 236C170 222 120 226 92 244Z", "膈肌"],
    liver:["M100 244C128 226 180 226 232 238C226 262 200 268 180 284C150 304 112 304 100 290C94 274 94 256 100 244Z", "肝"],
    gall:["M164 286C174 282 182 290 180 304C178 318 168 322 162 314C158 304 158 290 164 286Z", "胆囊"],
    stomach:["M236 232C262 222 296 236 300 262C302 296 268 314 232 306C218 304 210 300 204 296C206 288 212 286 220 286C240 288 252 272 236 232Z", "胃"],
    pancreas:["M178 312C200 300 222 312 246 306C268 300 288 294 300 300C298 312 276 318 252 322C226 328 190 332 178 312Z", "胰"],
    spleen:["M312 246C326 244 332 262 328 280C324 294 312 296 308 284C304 270 304 252 312 246Z", "脾"],
    kidney:["M120 300C136 292 146 306 144 326C142 346 128 352 118 342C108 330 108 308 120 300Z M300 300C284 292 274 306 276 326C278 346 292 352 302 342C312 330 312 308 300 300Z", "肾"],
    intestine:["M118 342C112 336 104 344 106 358C108 384 106 408 120 420C130 424 140 414 138 400V350H284V400C286 420 276 430 252 434L214 440V454H232C268 452 306 440 308 400V344C308 332 296 328 284 332H138C130 330 122 332 118 342Z", "大肠"],
    small:["M152 364C168 352 184 372 200 362S232 354 248 364S274 368 270 384C262 396 244 380 228 390S196 396 180 388S150 388 152 404C160 416 180 402 196 412S232 404 250 412", "小肠"],
    app:["M122 420C118 430 124 440 134 442", "阑尾"],
    bladder:["M184 450C194 438 226 438 236 450C240 464 226 474 210 474S180 464 184 450Z", "膀胱"],
    pelvis:["M196 444H224L216 468H204Z M196 446C176 440 166 444 158 452 M224 446C244 440 254 444 262 452", "盆腔"],
  };
  const AT = {lungs:[140, 170], heart:[228, 182], dia:[330, 226], liver:[146, 268], gall:[122, 326], stomach:[262, 274], pancreas:[238, 342], spleen:[346, 268], kidney:[90, 326], intestine:[330, 380], app:[92, 440], bladder:[210, 462]};
  const TINT = {lungs:P.blue, heart:P.wine, dia:P.gray, liver:"#d9b7a4", gall:"#c5d1a5", stomach:P.gold, pancreas:"#e7cf9b", spleen:P.plum, kidney:"#dcbcae", intestine:"#ecd2c4", small:"#e9c7b6", app:"#e9c7b6", bladder:P.gold};
  function torso(hl = [], show = ["lungs", "heart", "dia", "kidney", "liver", "gall", "stomach", "pancreas", "spleen", "intestine", "small", "bladder"], c = RUST) {
    return path(TORSO, SKIN, EDGE) + show.map(k => { const on = hl.includes(k), wire = ["small", "app"].includes(k);
      return wire ? path(ORG[k][0], "none", on ? c : "#c89a84", k === "app" ? 9 : 11) + (k === "small" ? path(ORG[k][0], "none", on ? c : TINT.small, 8) : "") : path(ORG[k][0], on ? c : TINT[k] || P.gray, on ? c : EDGE, on ? 3 : 1.5); }).join("");
  }
  const LR = t(24, 470, "右", {size:20, fill:SOFT}) + t(396, 470, "左", {size:20, fill:SOFT});
  function organs(s) {
    const k = s.hl, both = k === "intestine" ? ["intestine", "small"] : [k];
    const order = k === "pancreas" || k === "kidney" ? ["lungs", "heart", "dia", "liver", "spleen", "intestine", "small", "bladder", "kidney", "pancreas"] : undefined;
    const name = {intestine:"小肠与大肠"}[k] || ORG[k][1], [x, y] = {stomach:[262, 274], liver:[150, 268], spleen:[346, 228], gall:[110, 322], pancreas:[238, 352], kidney:[210, 290], intestine:[210, 320], bladder:[210, 424]}[k];
    return svg(420, 490, torso(both, order) + tag(x, y, name, RUST) + LR);
  }
  function abdomen(s) {
    const xs = [84, 170, 250, 336], ys = [226, 308, 376, 452], at = {ur:[0, 0], ep:[1, 0], ul:[2, 0], um:[1, 1], lr:[0, 2], ll:[2, 2], hy:[1, 2]}, [i, j] = at[s.hl];
    const grid = [1, 2].map(n => line(xs[n], ys[0], xs[n], ys[3], BLUE, 2, "6 5") + line(xs[0], ys[n], xs[3], ys[n], BLUE, 2, "6 5")).join("");
    const nm = {ur:"右上腹", ep:"上腹正中", ul:"左上腹", um:"脐周", lr:"右下腹", ll:"左下腹", hy:"下腹正中"}[s.hl];
    return svg(420, 490, torso([], ["dia", "kidney", "liver", "gall", "stomach", "pancreas", "spleen", "intestine", "small", "app", "bladder"]) + grid + `<rect x="${xs[i]}" y="${ys[j]}" width="${xs[i + 1] - xs[i]}" height="${ys[j + 1] - ys[j]}" fill="${RUST}" fill-opacity=".32" stroke="${RUST}" stroke-width="4"/>` +
      circle(210, 342, 5, "none", INK) + tag(210, 130, nm, RUST, {size:24}) + LR);
  }
  function refer(s) {
    const [defs, h] = hatch(), pain = {
      heart:"M196 128H240V216H196Z M268 60C330 58 372 84 374 124C360 150 330 130 318 104C304 88 284 84 268 60Z M368 124C392 170 398 240 400 300L380 302C370 240 356 180 350 130Z",
      dia:"M262 34C282 44 318 52 346 62C360 76 340 92 318 86C292 80 264 66 262 34Z",
      gall:"M96 232C120 224 170 226 190 236V296C160 310 110 304 96 292Z M88 92C104 84 124 92 126 116C124 140 104 148 92 136C82 120 82 102 88 92Z",
      panc:"M150 276C190 262 250 262 290 276L344 288V318L290 312C250 324 190 324 150 312L78 318V288Z",
      kidney:"M76 290C96 282 116 292 116 322C120 360 140 400 168 436C160 450 146 446 138 432C110 400 84 360 76 320Z",
      app:"M184 322C196 312 226 312 238 322C246 338 240 358 226 362H196C182 356 178 336 184 322Z"}[s.o];
    const o = {heart:"heart", dia:"dia", gall:"gall", panc:"pancreas", kidney:"kidney", app:"app"}[s.o], show = ["lungs", "heart", "dia", "kidney", "liver", "gall", "stomach", "spleen", "intestine", "small", "app", "bladder"];
    if (s.o === "panc") show.splice(6, 1, "pancreas");
    if (s.o === "kidney") show.splice(8, 1);
    const more = s.o === "app" ? path("M210 366C196 400 168 420 146 430", "none", RUST, 4, 'stroke-dasharray="3 9"') + path("M110 402H150V446H110Z", h, RUST, 2) : "";
    const arm = s.o === "heart" ? path("M350 76C392 84 402 120 404 180L412 320H384L366 180L350 130Z", SKIN, EDGE) : "";
    return svg(420, 490, defs + arm + torso([o], show, WINE) + path(pain, h, RUST, 2) + more + tag(s.o === "heart" ? 120 : 210, s.o === "dia" ? 160 : 110, {heart:"心脏", dia:"膈肌", gall:"胆囊", panc:"胰", kidney:"肾与输尿管", app:"阑尾"}[s.o], WINE, {size:22}) +
      box(8, 424, 92, 60, CARD) + path("M18 434H40V450H18Z", WINE) + path("M18 458H40V474H18Z", h, RUST, 1) + t(48, 449, "器官", {size:18, at:"start"}) + t(48, 473, "疼痛", {size:18, at:"start"}));
  }
  function chest(s) {
    const [defs, h] = hatch(), d = s.d, zone = {mi:"M186 120H262C268 160 262 200 250 216H190C180 190 180 150 186 120Z M270 60C330 58 366 84 370 116C350 130 324 116 312 98C300 84 282 80 270 60Z", ad:"M196 70H240V300H196Z", pe:"M246 120C286 110 316 160 314 220L256 214Z", ptx:"M224 84C248 66 288 84 304 132C316 170 318 204 310 226C286 212 262 212 246 216C250 190 240 168 224 160Z"}[d];
    const extra = {mi:"", ad:path("M206 150C204 106 250 100 252 140V300", "none", WINE, 18) + path("M206 150C204 106 250 100 252 140V300", "none", "#fff", 5, 'stroke-dasharray="2 10"'),
      pe:path("M214 150C206 126 180 126 158 140M214 150C222 126 250 126 276 146M276 146L296 176M276 146L280 190M158 140L134 172M158 140L150 190", "none", BLUE, 8) + circle(276, 146, 13, WINE), ptx:path("M232 100C240 96 250 104 254 122C262 150 262 180 250 200C250 180 244 164 232 158Z", P.blue, BLUE, 2)}[d];
    const words = {mi:["心肌梗死", "压榨、发紧\n持续不缓解"], ad:["主动脉夹层", "突然撕裂样\n胸背都疼"], pe:["肺栓塞", "突然气短\n吸气时疼"], ptx:["气胸", "突然一侧痛\n伴气短"]}[d];
    return svg(420, 490, defs + torso(d === "mi" ? ["heart"] : [], d === "ptx" ? ["lungs", "heart", "dia", "liver", "stomach"] : ["lungs", "heart", "dia", "liver", "stomach"], WINE) + (d === "ptx" ? path(zone, "#fff", BLUE, 3) : "") + extra + (d !== "ptx" ? path(zone, h, RUST, 2, d === "ad" ? 'fill-opacity=".6"' : "") : "") +
      box(60, 330, 300, 142, CARD, RUST) + t(210, 366, words[0], {size:25, bold:1, fill:RUST}) + t(210, 400, words[1], {size:20}) + t(210, 458, "立即拨打 120", {size:19, bold:1, fill:WINE}));
  }
  function toxic(s) {
    const hl = {aristo:["kidney", "bladder"], heshou:["liver"], aconite:["heart"]}[s.h], w = {aristo:["马兜铃酸", "伤肾，致癌\n煎煮去不掉"], heshou:["何首乌", "少数人肝损伤\n难以预料"], aconite:["乌头碱", "影响心跳和神经\n先是口舌发麻"]}[s.h];
    return svg(420, 490, torso(hl, ["lungs", "heart", "dia", "kidney", "liver", "spleen", "bladder"], WINE) + box(90, 40, 240, 88, CARD, WINE) + t(210, 68, w[0], {size:22, bold:1, fill:WINE}) + t(210, 93, w[1], {size:17, lead:23}) + LR);
  }
  function vitamin(s) {
    const d = {c:["维生素 C", "牙龈出血，伤口难愈", [[150, 66]], "新鲜蔬果"], b1:["维生素 B1", "脚气病：神经与心脏", [[158, 160], [130, 520], [170, 520]], "全谷、豆、瘦肉"], folate:["叶酸", "贫血；胎儿神经管", [[150, 282]], "深绿叶菜、豆类"], b12:["维生素 B12", "贫血；手脚麻木", [[38, 346], [262, 346], [115, 596], [185, 596]], "肉、蛋、奶"],
      a:["维生素 A", "夜里看不清", [[138, 50], [162, 50]], "肝、深色蔬果"], d:["维生素 D", "骨软、佝偻病", [[116, 440], [184, 440], [150, 220]], "日晒、强化食品"], e:["维生素 E", "普通人很少缺", [], "坚果、植物油"], k:["维生素 K", "出血不易止住", [[72, 230], [184, 400]], "绿叶菜"]}[s.v];
    return svg(520, 630, human(150) + d[2].map(([x, y]) => circle(x, y, 17, RUST, "#fff", 3)).join("") + line(290, 92, 290, 560, LINE) + t(302, 128, d[0], {size:28, bold:1, fill:PINE, at:"start"}) + t(302, 200, "缺乏时", {size:18, fill:SOFT, at:"start"}) + t(302, 234, d[1], {size:20, at:"start", bold:1}) + t(302, 340, "常见来源", {size:18, fill:SOFT, at:"start"}) + t(302, 374, d[3], {size:20, at:"start", bold:1}));
  }
  function people(s) {
    const d = {preg:["怀孕与哺乳", "药可能经胎盘\n或乳汁传给孩子", [[150, 278, 34]]], child:["儿童", "按体重计算\n肝肾尚在发育", [[150, 170, 26]]], old:["老年人", "排药变慢\n对镇静药敏感", [[150, 50, 22], [150, 268, 24]]], kidney:["肾功能下降", "经肾排出的药\n会积累，需减量", [[124, 246, 15], [176, 246, 15]]], liver:["肝功能下降", "代谢变慢\n上限要更低", [[134, 206, 24]]]}[s.p];
    const k = s.p === "child" ? .68 : 1;
    return svg(520, 630, `<g transform="translate(${150 - 150 * k} ${610 - 610 * k}) scale(${k})">${human(150)}${s.p === "preg" ? path("M110 240C110 220 190 220 192 250C200 290 180 312 150 312S102 290 110 240Z", SKIN, EDGE) : ""}${d[2].map(([x, y, r]) => circle(x, y, r, RUST, "#fff", 3)).join("")}</g>` + line(282, 180, 282, 440, LINE) + t(302, 236, d[0], {size:27, bold:1, fill:PINE, at:"start"}) + t(302, 290, d[1], {size:20, at:"start", lead:32}));
  }

  /* ---------- 肌肉 ---------- */
  const FRONT = {
    delt:"M40 119C62 120 82 132 86 166C80 176 72 170 66 158C64 140 54 128 40 119Z", pec:"M4 128C20 122 44 124 58 134C66 146 64 164 52 172C36 180 16 176 4 168Z", bi:"M68 172C78 166 86 172 90 196C94 216 96 228 92 238C84 236 76 214 72 196Z", fore:"M84 246C94 240 102 246 106 268C112 296 114 312 112 326L104 328C98 306 88 276 84 246Z",
    abs:"M4 178C16 180 26 184 28 196V286C22 304 10 312 4 312Z", obl:"M32 190C44 190 56 190 58 196C50 222 48 246 52 268C50 286 40 290 32 292Z", hipflex:"M6 300C22 290 42 288 54 290C52 310 36 322 20 332C10 330 4 316 6 300Z", quad:"M14 340C28 330 50 322 60 330C64 366 58 400 50 428C40 440 26 438 20 428C12 396 10 366 14 340Z", tib:"M32 458C42 456 50 470 48 498C46 524 42 548 36 562C32 540 28 486 32 458Z"};
  const BACK = {
    trap:"M0 92H12C14 108 28 116 58 124C44 140 28 150 18 168C10 188 4 204 0 216Z", cuff:"M26 146C40 138 58 134 66 146C66 158 52 172 38 178C28 170 24 158 26 146Z", lats:"M8 216C14 192 30 182 62 172C64 190 54 214 46 240C32 262 16 268 6 270Z", tri:"M70 158C82 156 88 172 92 200C94 220 94 232 88 236C78 222 70 190 70 158Z", glute:"M2 284C22 276 50 282 60 300C66 322 56 344 38 348C20 352 4 340 2 326Z",
    ham:"M10 352C26 356 48 354 60 342C64 376 56 408 50 430C38 440 24 438 18 428C12 400 8 376 10 352Z", calf:"M20 446C34 440 52 446 55 476C56 506 48 528 42 540C34 544 26 538 24 526C18 496 16 468 20 446Z", ach:"M30 544H42L40 580H30Z"};
  const MNAME = {trap:"斜方肌", cuff:"肩袖", lats:"背阔肌", delt:"三角肌", pec:"胸大肌", bi:"肱二头肌", fore:"前臂屈肌群", glute:"臀大肌", ham:"腘绳肌", calf:"小腿三头肌", quad:"股四头肌", hipflex:"髂腰肌", tib:"胫骨前肌"};
  function muscle(s) {
    const set = s.view === "back" ? BACK : FRONT, upper = /trap|cuff|lats|delt|pec|bi|fore/.test(s.hl), cx = 210;
    const body = human(cx) + mirror(cx, Object.entries(set).map(([k, d]) => path(d, k === s.hl ? RUST : "#d9a48f", k === s.hl ? "#6e2b13" : "#b98570", 1.5)).join("") + (s.view === "back" ? "" : [0, 1, 2].map(i => line(5, 210 + i * 26, 26, 208 + i * 26, "#b98570", 1.5)).join("")));
    return svg(420, 400, `<g transform="${upper ? "translate(-10 -4) scale(1.05)" : "translate(-24 -286) scale(1.115)"}">${body}</g>` + box(10, 340, 400, 50, CARD) + t(28, 372, s.view === "back" ? "从背面看" : "从正面看", {size:18, at:"start", fill:SOFT}) + t(392, 372, MNAME[s.hl], {size:22, at:"end", bold:1, fill:RUST}));
  }
  function qigong(s) {
    const S = {lift:[[210, 66], "M210 92V220M210 110L166 70L176 26M210 110L254 70L244 26M210 220L188 300L190 372M210 220L232 300L230 372M190 372L180 384M230 372L240 384", "两手上举，踮脚", "小腿、肩背", [[190, 346], [230, 346]], 395],
      bow:[[210, 96], "M210 122V226M210 142L120 142M210 142L268 130L300 148M210 226L140 262L132 372M210 226L280 262L288 372M132 372H112M288 372H308", "马步下蹲，开弓", "大腿、臀、上背", [[172, 246], [248, 246]], 382],
      shift:[[176, 90], "M176 116V230M176 136L120 160L150 196M176 136L236 140L262 110M176 230L160 302L158 374M176 230L240 290L286 372M158 374H136M286 372H308", "重心移到一条腿", "单腿支撑、平衡", [[166, 268]], 384],
      heel:[[210, 78], "M210 104V226M210 124L176 170L180 226M210 124L244 170L240 226M210 226L196 300L196 362M210 226L224 300L224 362M196 362L184 376M224 362L236 376", "脚跟抬起再落下", "小腿、脚踝", [[196, 334], [224, 334]], 388]}[s.p];
    return svg(520, 420, `<g transform="translate(-50 0)">` + path(S[1], "none", "#cfa98b", 24) + path(S[1], "none", SKIN, 19) + circle(S[0][0], S[0][1], 25, SKIN, "#cfa98b", 3) + S[4].map(([x, y]) => circle(x, y, 13, RUST)).join("") + line(70, S[5], 350, S[5], SOFT, 3) + "</g>" +
      t(345, 150, "动作", {size:17, fill:SOFT, at:"start"}) + t(345, 180, S[2].replace("，", "，\n"), {size:20, bold:1, at:"start"}) + t(345, 270, "主要用力", {size:17, fill:SOFT, at:"start"}) + t(345, 300, S[3].replace("、", "、\n"), {size:20, bold:1, fill:RUST, at:"start"}));
  }
  function points(s) {
    const k = s.p, n = {hegu:["合谷", "第一、二掌骨之间"], neiguan:["内关", "腕横纹上 2 寸"], zusanli:["足三里", "外膝眼下 3 寸"], sanyinjiao:["三阴交", "内踝尖上 3 寸"]}[k];
    const hand = path("M150 420V300C140 270 126 250 104 214C96 196 112 186 124 200L160 246L150 130C150 112 172 112 174 130L184 220L188 104C190 88 210 88 212 104L214 218L226 112C230 98 248 100 248 116L242 228L262 146C268 134 284 140 282 154L270 262C268 290 262 310 258 330V420Z", SKIN, EDGE, 2.5);
    const leg = (d, more) => path(d, SKIN, EDGE, 2.5) + more;
    const pic = k === "hegu" ? hand + circle(163, 258, 12, RUST, "#fff", 3) + path("M152 300L128 226M188 296L170 226", "none", EDGE, 3, 'stroke-dasharray="4 7"') :
      k === "neiguan" ? path("M150 40C140 140 148 240 158 330C150 360 150 390 156 420H262C268 390 268 360 260 330C270 240 278 140 268 40Z", SKIN, EDGE, 2.5) + path("M200 60V330M218 60V330", "none", EDGE, 3) + line(160, 330, 258, 330, SOFT, 2) + circle(209, 250, 12, RUST, "#fff", 3) + line(290, 330, 290, 250, BLUE, 3) + t(304, 296, "2 寸", {size:20, at:"start", fill:BLUE, bold:1}) + t(170, 362, "腕横纹", {size:16, at:"start", fill:SOFT}) :
      k === "zusanli" ? leg("M140 20C150 80 130 110 136 140C130 200 150 320 170 420H260C270 320 292 210 280 140C288 110 270 80 276 20Z", oval(208, 104, 36, 32, "#f6e9db", EDGE) + path("M214 150C216 240 216 320 214 410", "none", EDGE, 3) + circle(178, 142, 5, INK) + circle(190, 250, 12, RUST, "#fff", 3) + line(120, 142, 120, 250, BLUE, 3) + t(108, 204, "3 寸", {size:20, at:"end", fill:BLUE, bold:1}) + t(226, 300, "胫骨", {size:16, at:"start", fill:SOFT})) :
        leg("M160 20C150 120 166 220 172 300C168 340 150 370 110 392C96 404 104 420 124 420H280C286 380 272 340 268 300C274 220 286 120 276 20Z", oval(222, 326, 20, 22, "#f6e9db", EDGE) + circle(222, 200, 12, RUST, "#fff", 3) + line(306, 322, 306, 200, BLUE, 3) + t(320, 268, "3 寸", {size:20, at:"start", fill:BLUE, bold:1}) + t(222, 372, "内踝", {size:16, fill:SOFT}));
    return svg(520, 430, pic + t(375, 90, n[0], {size:30, bold:1, fill:RUST, at:"start"}) + t(375, 130, n[1].replace(/、|下|上/, m => m + "\n"), {size:18, at:"start"}));
  }
  function derm(s) {
    const cx = 150, k = s.lv, zone = {C6:"M66 200C76 198 82 210 88 232C98 268 110 300 118 322L122 344L110 346C102 316 90 284 82 254C76 234 70 216 66 200Z", C8:"M80 250C84 252 92 282 102 320L108 356L100 352C96 320 86 290 80 250Z", T4:"M0 140H66V160H0Z", T10:"M0 236H52V256H0Z", L5:"M46 440C56 452 56 480 54 500C52 530 48 552 42 576L50 598H36C36 560 42 520 44 490Z", S1:"M50 446C58 460 56 486 54 504C52 532 48 560 46 580L56 603H46C42 580 46 540 50 500Z"}[k];
    const w = {C6:"前臂外侧到拇指", C8:"前臂内侧到小指", T4:"乳头一线", T10:"肚脐一线", L5:"小腿外侧到大脚趾", S1:"小腿后外侧到小趾"}[k], ys = {C:[104, 130], T:[130, 226], L:[230, 270], S:[272, 296]};
    const spine = Object.entries(ys).map(([c, [a, b]]) => box(cx - 7, a, 14, b - a, {C:P.blue, T:P.gold, L:P.plum, S:P.wine}[c], "#fff", 3)).join(""), y0 = {C6:120, C8:129, T4:150, T10:200, L5:266, S1:278}[k];
    return svg(520, 630, human(cx) + `<g transform="translate(${cx} 0)">${path(zone, RUST, "none", 0, 'fill-opacity=".85"')}</g>` + (k[0] === "T" ? `<g transform="translate(${cx} 0) scale(-1 1)">${path(zone, RUST, "none", 0, 'fill-opacity=".85"')}</g>` : "") + spine + circle(cx, y0, 8, RUST, "#fff", 2) +
      t(312, 150, k, {size:44, bold:1, fill:RUST, at:"start"}) + t(312, 192, w.replace("到", "\n到"), {size:20, at:"start", bold:1}) + [["颈", 8, P.blue], ["胸", 12, P.gold], ["腰", 5, P.plum], ["骶", 5, P.wine], ["尾", 1, P.gray]].map(([n, c, f], i) => box(312, 300 + i * 44, 30, 32, f, "none") + t(327, 323 + i * 44, n, {size:18}) + t(354, 323 + i * 44, c + " 对", {size:19, at:"start"})).join("") + t(312, 550, "共 31 对", {size:20, at:"start", bold:1}));
  }

  /* ---------- 关节、肌节、呼吸、神经、脊柱 ---------- */
  function joint(s) {
    const bone = (d) => path(d, "#f7efdc", EDGE, 2.5), cart = d => path(d, "none", BLUE, 8);
    const g = {ball:bone("M70 30H190C210 60 214 92 196 116C168 92 128 98 112 130C88 120 66 90 70 30Z") + cart("M112 130C128 98 168 92 196 116") + bone("M152 110C188 108 206 138 194 168C188 186 200 200 220 230L330 360L286 386L176 226C160 206 130 206 118 184C104 148 122 114 152 110Z") + path("M230 130A110 110 0 0 1 280 250", "none", RUST, 4) + tip(276, 226, 282, 262, RUST) + path("M90 190A96 96 0 0 0 120 270", "none", RUST, 4) + tip(114, 252, 130, 282, RUST),
      hinge:bone("M170 20H250L246 150C270 168 268 210 238 216H178C150 210 148 168 172 150Z") + cart("M166 214C190 226 226 226 250 214") + bone("M160 230H256C270 246 262 274 246 280L240 400H176L170 280C152 272 146 246 160 230Z") + path("M284 180A110 110 0 0 1 270 320", "none", RUST, 4) + tip(280, 298, 262, 334, RUST),
      pivot:bone("M186 60C190 36 230 36 234 60V190H300V260H120V190H186Z") + path("M90 130C90 90 330 90 330 130S90 170 90 130Z", "none", "#d8c9a8", 34) + path("M90 130C90 90 330 90 330 130S90 170 90 130Z", "none", "#f7efdc", 28) + bone("M186 66C190 40 230 40 234 66V140H186Z") + line(186, 92, 186, 132, BLUE, 8) + line(234, 92, 234, 132, BLUE, 8) + path("M120 320A100 40 0 0 0 300 320", "none", RUST, 4) + tip(290, 334, 306, 308, RUST) + tip(130, 334, 114, 308, RUST)}[s.k];
    const w = {ball:["球窝关节", "各个方向", "肩、髋"], hinge:["屈戌关节", "一个方向", "肘、指间"], pivot:["车轴关节", "绕轴转动", "颈椎 1、2 节"]}[s.k];
    return svg(520, 410, g + t(370, 120, w[0], {size:25, bold:1, fill:PINE, at:"start"}) + t(370, 160, w[1], {size:20, at:"start"}) + t(370, 196, w[2], {size:20, at:"start"}) + line(370, 236, 400, 236, BLUE, 8) + t(410, 243, "软骨", {size:18, at:"start"}));
  }
  function sarcomere(s) {
    const o = {rest:150, mid:110, full:74}[s.s], cx = 260, half = o + 62, rows = [110, 160, 210, 260];
    let b = [cx - half, cx + half].map(x => path(`M${x} 78L${x + 8} 98L${x - 8} 118L${x + 8} 138L${x - 8} 158L${x + 8} 178L${x - 8} 198L${x + 8} 218L${x - 8} 238L${x + 8} 258L${x} 292`, "none", INK, 5)).join("");
    b += rows.map(y => line(cx - half, y, cx - half + 150, y, BLUE, 5) + line(cx + half, y, cx + half - 150, y, BLUE, 5)).join("");
    b += [135, 185, 235].map(y => line(cx - 92, y, cx + 92, y, RUST, 13) + [-80, -60, -40, 40, 60, 80].map(d => line(cx + d, y, cx + d + (d < 0 ? -6 : 6), y - 14, RUST, 3) + line(cx + d, y, cx + d + (d < 0 ? -6 : 6), y + 14, RUST, 3)).join("")).join("");
    return svg(520, 380, b + t(cx, 50, {rest:"放松", mid:"用一半力", full:"用力收缩"}[s.s], {size:24, bold:1}) + line(cx - half, 316, cx + half, 316, SOFT, 2) + line(cx - half, 308, cx - half, 324, SOFT) + line(cx + half, 308, cx + half, 324, SOFT) + t(cx, 344, "肌节的长度", {size:18, fill:SOFT}) +
      line(30, 364, 60, 364, BLUE, 5) + t(68, 370, "细丝", {size:17, at:"start"}) + line(420, 364, 450, 364, RUST, 11) + t(460, 370, "粗丝", {size:17, at:"start"}));
  }
  function breath(s) {
    const i = s.s === "in", y = i ? 262 : 214, w = i ? 12 : 0;
    return svg(420, 430, path(`M168 20V60C120 70 ${86 - w} 110 ${78 - w} 180C${74 - w} 240 ${80 - w} 300 96 400H324C${340 + w} 300 ${346 + w} 240 ${342 + w} 180C${334 + w} 110 300 70 252 60V20Z`, SKIN, EDGE) + path(`M204 20V90M216 20V90M204 90L170 120M216 90L250 120`, "none", BLUE, 7) +
      path(`M198 92C150 84 ${112 - w} 130 ${104 - w} 190C${102 - w} 214 ${102 - w} ${y - 20} ${106 - w} ${y}C140 ${y - 40 + w * 2} 170 ${y - 44 + w * 2} 198 ${y - 30 + w}Z`, P.blue, BLUE, 2) + path(`M222 92C270 84 ${308 + w} 130 ${316 + w} 190C${318 + w} 214 ${318 + w} ${y - 20} ${314 + w} ${y}C280 ${y - 40 + w * 2} 250 ${y - 44 + w * 2} 222 ${y - 30 + w}Z`, P.blue, BLUE, 2) +
      path(`M${92 - w} ${y + 30}C130 ${y - 38 + w * 3} 290 ${y - 38 + w * 3} ${328 + w} ${y + 30}`, "none", RUST, 12) + arrow(210, i ? y : y + 60, 210, i ? y + 62 : y + 8, RUST, 5) + arrow(210, i ? 2 : 70, 210, i ? 64 : 6, BLUE, 5) + t(210, 342, i ? "膈肌收缩，下降" : "膈肌放松，上升", {size:22, bold:1, fill:RUST}) + t(210, 374, i ? "胸腔变大，空气进来" : "胸腔变小，空气出去", {size:19}));
  }
  function nerve(s) {
    const c = {noci:0, neuro:1, plastic:2}[s.s], xs = [90, 250, 420], w = [["组织", "受伤或发炎"], ["神经", "自己受损"], ["脊髓与脑", "调节变敏感"]];
    return svg(520, 330, path("M110 150C150 110 190 190 232 150M270 150C310 110 350 190 392 150", "none", GOLD, 9) + (c === 1 ? path("M170 130L184 150L172 158L190 180", "none", RUST, 6) + path("M312 130L326 150L314 158L332 180", "none", RUST, 6) : "") +
      box(50, 110, 78, 80, c === 0 ? RUST : SKIN, EDGE, 12) + circle(250, 150, 30, c === 1 ? RUST : P.gold, GOLD, 3) + path("M382 150C378 112 410 96 436 108C464 104 476 136 466 158C466 184 436 194 420 186C398 190 384 174 382 150Z", c === 2 ? RUST : P.plum, PLUM, 2.5) + path("M400 134C414 126 424 142 438 130M402 162C418 152 430 172 450 156", "none", c === 2 ? "#fff" : PLUM, 2.5) +
      (c === 0 ? path("M74 130L88 148L78 154L96 172", "none", "#fff", 5) : "") + w.map(([a, b], i) => t(xs[i], 228, a, {size:20, bold:1, fill:i === c ? RUST : SOFT}) + (i === c ? t(xs[i], 256, b, {size:18, fill:RUST}) : "")).join("") + t(260, 52, ["伤害感受性：如实上报", "神经病理性：线路坏了", "伤害可塑性：音量调高了"][c], {size:24, bold:1}) + t(260, 306, ["扭伤、骨折、关节炎", "带状疱疹后神经痛、糖尿病神经病变", "纤维肌痛等"][c], {size:18, fill:SOFT}));
  }
  function spine(s) {
    const k = s.s, v = i => box(120, 40 + i * 66, 96, 44, "#f7efdc", EDGE, 8, 2.5) + path(`M216 ${52 + i * 66}H246L286 ${70 + i * 66}L246 ${80 + i * 66}H216Z`, "#f7efdc", EDGE, 2.5), d = (i, b) => path(`M124 ${86 + i * 66}H${b ? 214 : 210}C${b ? 246 : 220} ${88 + i * 66} ${b ? 246 : 220} ${102 + i * 66} ${b ? 214 : 210} ${104 + i * 66}H124Z`, b ? RUST : P.blue, b ? "#6e2b13" : BLUE, 2);
    const cord = path("M234 20V" + 372, "none", "#e8c65a", k === "cauda" ? 14 : 14) + [1, 2, 3, 4].map(i => path(`M236 ${i * 66 + 30}C262 ${i * 66 + 44} 290 ${i * 66 + 34} 318 ${i * 66 + 52}`, "none", "#e8c65a", 6)).join("");
    const w = {ok:["没有压迫", "疼多来自肌肉、\n韧带和小关节"], disc:["压到一侧神经根", "疼从臀部\n窜到小腿、脚"], cauda:["压到马尾神经", "会阴麻木、\n排尿困难：急诊"]}[k];
    return svg(520, 390, [0, 1, 2, 3, 4].map(v).join("") + cord + [0, 1, 2, 3].map(i => d(i, k !== "ok" && i === 2)).join("") + (k === "disc" ? path("M236 228C262 242 290 232 318 250", "none", RUST, 7) : "") + (k === "cauda" ? box(214, 216, 42, 36, RUST, "#6e2b13", 12) + path("M234 252V372", "none", WINE, 14) : "") +
      t(345, 120, w[0].replace("一侧", "\n一侧").replace("马尾", "\n马尾"), {size:23, bold:1, fill:k === "cauda" ? WINE : k === "disc" ? RUST : PINE, at:"start"}) + t(345, 196, w[1], {size:18, at:"start"}) + t(168, 26, "椎骨", {size:16, fill:SOFT}) + t(100, 101, "椎间盘", {size:16, fill:BLUE, at:"end"}));
  }
  function head(s) {
    const [defs, h] = hatch(), z = {tension:"M114 128C140 104 280 104 306 128V160C280 140 140 140 114 160Z", migraine:"M214 62C270 62 308 104 306 170C300 200 270 206 250 196C232 160 220 110 214 62Z", cluster:"M222 168C240 152 276 152 290 170C292 196 276 212 254 212C234 210 222 192 222 168Z"}[s.t];
    const w = {tension:["紧张型", "两侧发紧\n像箍了一圈"], migraine:["偏头痛", "多在一侧，搏动\n怕光怕声，恶心"], cluster:["丛集性", "一侧眼眶剧痛\n流泪，坐立不安"]}[s.t];
    return svg(520, 410, defs + path("M170 300V370H250V300", SKIN, EDGE, 2) + path("M112 170C110 100 150 58 210 58S310 100 308 170C308 250 262 322 210 322S112 250 112 170Z", SKIN, EDGE, 2.5) + path("M110 170C100 90 150 40 210 42S320 90 310 170C300 120 260 92 210 92S120 120 110 170Z", "#4b423a") + [162, 258].map(x => path(`M${x - 20} 188Q${x} 174 ${x + 20} 188Q${x} 200 ${x - 20} 188Z`, "#fff", INK, 2) + circle(x, 187, 6, INK) + path(`M${x - 22} 164Q${x} 152 ${x + 22} 164`, "none", INK, 4)).join("") + path("M210 192L200 236H218M184 270Q210 264 236 270", "none", EDGE, 4) + path(z, h, RUST, 2) +
      (s.t === "cluster" ? path("M262 214C256 226 256 234 262 236C268 234 268 226 262 214Z", BLUE) : "") + t(345, 150, w[0], {size:27, bold:1, fill:RUST, at:"start"}) + t(345, 194, w[1], {size:19, at:"start"}));
  }
  function skin(s) {
    const k = s.m, c = k === "cup", y = x => c ? 170 - 46 * Math.exp(-(((x - 190) / 62) ** 2)) : 170, xs = [...Array(27)].map((_, i) => i * 15), top = d => xs.map((x, i) => `${i ? "L" : "M"}${x} ${(y(x) + d).toFixed(1)}`).join("");
    const layer = (a, b, f) => path(top(a) + [...xs].reverse().map(x => `L${x} ${(y(x) * (b > 90 ? 0 : 1) + (b > 90 ? 170 + b : b)).toFixed(1)}`).join("") + "Z", f);
    const tool = {cup:path("M104 168C100 70 130 36 190 36S280 70 276 168", "#fff", BLUE, 5, 'fill-opacity=".5"') + t(190, 86, "负压", {size:20, bold:1, fill:BLUE}), massage:path("M130 60C130 30 160 26 190 26S250 30 250 60V120C250 156 222 166 190 166S130 156 130 120Z", SKIN, EDGE, 3) + arrow(190, 56, 190, 140, PINE, 6), moxa:path("M172 10H208V82H172Z", "#b9a57f", EDGE, 2) + path("M172 82H208L202 98H178Z", RUST) + [150, 190, 230].map(x => path(`M${x} 112q8 10 0 20t0 20`, "none", RUST, 4)).join(""), scrape:path("M140 90L250 60L262 92L170 166Z", "#cfe0d2", PINE, 3) + arrow(280, 130, 350, 130, PINE, 5)}[k];
    const spots = c ? [[150, 176], [172, 164], [190, 158], [210, 164], [232, 178], [180, 184], [204, 186]] : k === "scrape" ? [[180, 196], [210, 202], [240, 194], [268, 204], [296, 196]] : [];
    return svg(520, 360, layer(0, 26, "#e6c3a4") + layer(26, 96, "#eed9c5") + path("M0 262H390V330H0Z", "#cc8b78") + path(k === "massage" ? "M0 268Q100 268 150 282T240 282T390 268" : "M0 262H390", "none", "#a9634f", 3) + path(xs.map((x, i) => `${i ? "L" : "M"}${x} ${(y(x) + 42 + 6 * Math.sin(i)).toFixed(1)}`).join(""), "none", WINE, k === "massage" || k === "moxa" ? 7 : 4) + spots.map(([x, a]) => circle(x, a + 14, 8, PLUM)).join("") + tool +
      t(408, 190, "皮肤", {size:18, at:"start"}) + t(408, 226, "小血管", {size:18, at:"start", fill:WINE}) + t(408, 302, "肌肉", {size:18, at:"start"}) + t(408, 90, {cup:"拔罐", massage:"推拿", moxa:"艾灸", scrape:"刮痧"}[k], {size:28, bold:1, at:"start", fill:PINE}) + t(408, 122, {cup:"皮下出血", massage:"按压放松", moxa:"温热刺激", scrape:"皮下出血"}[k], {size:18, at:"start"}));
  }

  /* ---------- 步骤图，数据驱动 ---------- */
  const FLOW = {
    blood:["ring", ["左心室", "全身", "右心", "肺"], ["动脉血送出", "用掉氧气", "泵向肺", "换气后返回"]],
    pain:["steps", [["受伤处", "末梢收到刺激"], ["周围神经", "把信号传进来"], ["脊髓", "放大或压低"], ["大脑", "综合后才觉得疼"]]],
    cycle:["ring", ["疼痛", "不敢动", "体力下降", "睡不好"], ["回避动作", "肌肉变弱", "更累更敏感", "疼得更重"]],
    sore:["tracks", ["当时", "次日", "三天", "一周"], [["延迟性酸痛", [0, .75, .45, .05], GOLD], ["拉伤", [.85, .7, .5, .3], BLUE], ["横纹肌溶解", [.25, .7, .95, 1], RUST]]],
    append:["steps", [["脐周隐痛", "没胃口、恶心"], ["转到右下腹", "疼痛变得清楚"], ["持续加重", "走动、咳嗽更疼"], ["去急诊", "不吃不喝"]]],
    sprain:["steps", [["头两三天", "减负重，冷敷\n加压，抬高"], ["能动以后", "轻轻活动关节"], ["逐步加量", "恢复力量与平衡"], ["回到运动", "不疼、不软、不肿"]]],
    relief:["steps", [["先看原因", "有没有危险信号"], ["分类型", "组织、神经、调节"], ["看时间", "几天还是几个月"], ["再选方法", "药、运动、心理"]]],
    allergy:["two", ["食物过敏", "免疫系统反应", "一点点就可能发作", "可能危及生命", RUST], ["乳糖不耐受", "缺少乳糖酶", "和喝的量有关", "难受，但不危险", BLUE]],
    life:["steps", [["备孕与孕早期", "叶酸、碘，不喝酒"], ["满六个月", "含铁的辅食"], ["学龄与青春期", "规律三餐，少糖饮"], ["成年", "少盐，控制腰围"], ["老年", "蛋白质，防呛咳"]]],
    missed:["tree", "想起漏了一次", "离下一次还早吗？", ["还早", "现在补一次"], ["快到了", "跳过，按时吃下次"], "不要一次吃两份"],
    ors:["steps", [["补液", "口服补液盐\n小口多次"], ["照常吃", "清淡，孩子不断奶"], ["看信号", "尿量、精神、血便"], ["就医", "喝不进、高热、带血"]]],
    adr:["tree", "用药后出现新症状", "呼吸困难、脸肿、起水疱？", ["有", "停药，打 120 或急诊"], ["没有", "记下时间，问医生药师"], "不要自己再加一种药去压"],
    cold:["two", ["描述表现", "“风寒”", "怕冷、流清涕", "归类，帮助选方", GOLD], ["说明原因", "“鼻病毒”", "显微镜与检测", "解释怎样传染", BLUE]],
    decoct:["steps", [["浸泡", "冷水，约半小时"], ["先煎", "矿物、贝壳\n附子、川乌"], ["群药", "煮开后转小火"], ["后下", "薄荷等，最后几分钟"], ["合并", "两次药液混匀分服"]]],
    qinghao:["steps", [["古书", "“绞取汁”"], ["想到", "高温会破坏成分"], ["改用乙醚", "沸点低，不用高温"], ["191 号样品", "动物实验抑制率 100%"], ["临床试验", "成为一线药物"]]],
    season:["ring", ["春", "夏", "秋", "冬"], ["防过敏与流感", "防中暑，补水", "补种流感疫苗", "保暖，防一氧化碳"]],
  };
  function flow(s) {
    const [kind, a, b, c, d, e] = FLOW[s.id], tones = [PINE, BLUE, GOLD, PLUM, RUST];
    if (kind === "steps") {
      const n = a.length, h = 62;
      return svg(520, n * (h + 16) + 24, a.map(([x, y], i) => { const top = 16 + i * (h + 16), m = y.split("\n");
        return (i < n - 1 ? arrow(44, top + h - 6, 44, top + h + 20, LINE, 4) : "") + circle(44, top + h / 2, 21, tones[i % 5]) + t(44, top + h / 2 + 7, i + 1, {size:20, bold:1, fill:"#fff"}) + box(80, top, 424, h, CARD) + t(98, top + 38, x, {size:20, bold:1, at:"start", fill:tones[i % 5]}) + t(262, top + (m.length > 1 ? 27 : 38), y, {size:18, at:"start", lead:24}); }).join(""));
    }
    if (kind === "ring") {
      const at = [[260, 62], [430, 195], [260, 328], [90, 195]], nt = [[412, 92], [412, 308], [108, 308], [108, 92]];
      const arcs = ["M322 74A150 128 0 0 1 418 152", "M424 238A150 128 0 0 1 326 318", "M196 318A150 128 0 0 1 98 240", "M98 152A150 128 0 0 1 192 74"], ends = [[404, 132, 422, 158], [346, 312, 320, 322], [108, 262, 96, 234], [176, 82, 200, 70]];
      return svg(520, 390, arcs.map((d, i) => path(d, "none", tones[i], 5) + tip(...ends[i], tones[i])).join("") + at.map(([x, y], i) => box(x - 62, y - 30, 124, 60, tones[i], "none", 30) + t(x, y + 8, a[i], {size:22, bold:1, fill:"#fff"})).join("") + b.map((w, i) => t(176, 150 + i * 30, `${i + 1}　${w}`, {size:18, fill:tones[i], at:"start"})).join(""));
    }
    if (kind === "two") return svg(520, 340, [a, b].map((r, i) => { const x = 20 + i * 250, f = r[4]; return box(x, 20, 230, 300, CARD, f, 8, 2.5) + box(x, 20, 230, 58, f, "none", 8) + t(x + 115, 57, r[0], {size:22, bold:1, fill:"#fff"}) + r.slice(1, 4).map((w, j) => t(x + 115, 126 + j * 76, w, {size:19, bold:!j}) + (j < 2 ? arrow(x + 115, 142 + j * 76, x + 115, 170 + j * 76, f) : "")).join(""); }).join(""));
    if (kind === "tree") return svg(520, 380, box(130, 16, 260, 52, PINE, "none") + t(260, 50, a, {size:21, bold:1, fill:"#fff"}) + arrow(260, 70, 260, 98) + box(90, 100, 340, 56, CARD, GOLD, 28, 2.5) + t(260, 135, b, {size:20, bold:1}) + [[c, 135, PINE], [d, 385, BLUE]].map(([r, x, f]) => arrow(x < 260 ? 180 : 340, 158, x, 216, f) + box(x - 115, 218, 230, 86, CARD, f, 8, 2.5) + t(x, 248, r[0], {size:19, bold:1, fill:f}) + t(x, 282, r[1], {size:18})).join("") + t(260, 350, e, {size:20, bold:1, fill:WINE}));
    const X = i => 130 + i * 120;
    return svg(520, 380, a.map((w, i) => t(X(i), 30, w, {size:18, fill:SOFT}) + line(X(i), 44, X(i), 356, LINE, 1, "3 6")).join("") + b.map(([w, v, f], i) => { const y = 142 + i * 104; return line(110, y, 500, y, LINE, 1.5) + path(`M${X(0)} ${y}` + v.map((q, j) => `L${X(j)} ${(y - q * 80).toFixed(1)}`).join("") + `V${y}Z`, f, f, 3, 'fill-opacity=".25"') + t(104, y - 22, w.length > 4 ? w.slice(0, w.length - 2) + "\n" + w.slice(-2) : w, {size:17, bold:1, fill:f, at:"end"}); }).join(""));
  }

  /* ---------- 条形、点阵、曲线、分段 ---------- */
  const BARS = {
    calcium:["毫克／份", 300, null, [["牛奶 250 毫升", 270], ["小油菜 100 克", 150], ["北豆腐 100 克", 140], ["虾皮 5 克", 50], ["骨头汤 1 碗", 8]], "约数，北豆腐一项出自二手资料"],
    iron:["毫克／份", 16, null, [["鸭血 50 克", 15], ["猪肝 50 克", 11], ["瘦牛肉 100 克", 3], ["菠菜 100 克 *", 3], ["干红枣 30 克 *", .7]], "* 非血红素铁，吸收较低。肝、菠菜、枣为二手资料约数"],
    salt:["克盐／份", 7, 5, [["汤面连汤", 6], ["方便面 1 包", 5.5], ["酱油 1 汤勺", 1.7], ["咸鸭蛋 1 个", 1.5], ["面包 2 片", 1.1]], "虚线：一天不超过 5 克"],
    swap:["克盐／份", 7, 5, [["汤面连汤", 6], ["汤留在碗里", 3], ["炒菜淋酱油", 1.7], ["改成蘸酱油", .6]], "虚线：一天不超过 5 克"],
    caffeine:["毫克／份", 120, null, [["滤泡咖啡 200 毫升", 90], ["浓缩咖啡 60 毫升", 80], ["能量饮料 250 毫升", 80], ["红茶 220 毫升", 50], ["可乐 355 毫升", 40]], "近似值，出自欧洲食品安全局"],
    day:["毫克，累加", 460, 400, [["第一杯咖啡", 90], ["第二杯咖啡", 180], ["加一杯红茶", 230], ["加一罐能量饮料", 310]], "虚线：健康成人一天 400 毫克"],
    urgent:["紧迫程度", 1, null, [["睾丸扭转", 1], ["宫外孕", 1], ["结石伴发热", .8], ["普通尿路感染", .4], ["普通痛经", .15]], "只表示次序，不是安全的等待时间"],
  };
  function bars(s) {
    const [unit, max, mark, rows, foot] = BARS[s.id], L = 186, W = 262, n = rows.length, H = 54 + n * 50 + 40, c = s.id === "urgent" ? RUST : PINE;
    return svg(520, H, t(L, 34, unit, {size:17, at:"start", fill:SOFT}) + rows.map(([w, v], i) => { const y = 54 + i * 50, over = mark && v > mark; return t(L - 12, y + 25, w, {size:18, at:"end"}) + box(L, y + 4, Math.max(3, W * v / max), 30, over ? RUST : c, "none", 3) + (s.id === "urgent" ? "" : t(L + W * v / max + 10, y + 26, v, {size:19, at:"start", bold:1, fill:over ? RUST : INK})); }).join("") + (mark ? line(L + W * mark / max, 44, L + W * mark / max, 54 + n * 50, WINE, 2.5, "7 6") : "") + line(L, 48, L, 54 + n * 50, SOFT, 2) + (foot ? t(L - 160, H - 16, foot, {size:17, at:"start", fill:SOFT}) : ""));
  }
  function dots(s) {
    if (s.id === "supp") return svg(520, 300, [["备孕的人吃叶酸", "支持", PINE], ["健康人吃维生素 E 防病", "反对", RUST], ["吃 β-胡萝卜素防癌", "反对", RUST], ["吃复合维生素防病", "证据不足", GOLD]].map(([a, b, c], i) => box(16, 16 + i * 68, 488, 56, CARD) + t(34, 51 + i * 68, a, {size:19, at:"start"}) + box(380, 24 + i * 68, 112, 40, c, "none", 5) + t(436, 51 + i * 68, b, {size:19, bold:1, fill:"#fff"})).join(""));
    if (s.id === "migraine") return svg(520, 340, [["真针刺", 50, PINE], ["假针刺", 41, GOLD]].map(([w, n, c], k) => t(130 + k * 260, 36, w, {size:22, bold:1, fill:c}) + [...Array(100)].map((_, i) => circle(32 + k * 260 + i % 10 * 22, 62 + (i / 10 | 0) * 22, 8, i < n ? c : "#dcd9cc")).join("") + t(130 + k * 260, 312, `${n} 人减少一半以上`, {size:19, bold:1, fill:c})).join(""));
    const [a, b] = s.id === "risk20" ? [50, 60] : [5, 6];
    return svg(520, 390, [...Array(1000)].map((_, i) => circle(23 + i % 40 * 12.2, 24 + (i / 40 | 0) * 12, 4.4, i < a ? INK : i < b ? RUST : "#dcd9cc")).join("") + circle(28, 346, 7, INK) + t(42, 352, `原来 ${a} 人`, {size:19, at:"start"}) + circle(200, 346, 7, RUST) + t(214, 352, `多了 ${b - a} 人`, {size:19, at:"start", bold:1, fill:RUST}) + t(500, 352, "相对 +20%", {size:19, at:"end"}) + t(28, 380, `绝对增加：每千人 ${b - a} 人`, {size:18, at:"start", fill:SOFT}));
  }
  const axis = (x0, y0, x1, y1, lx, ly) => arrow(x0, y0, x1, y0, SOFT, 2.5) + arrow(x0, y0, x0, y1, SOFT, 2.5) + t(x1, y0 + 26, lx, {size:17, at:"end", fill:SOFT}) + t(x0 + 10, y1 + 12, ly, {size:17, at:"start", fill:SOFT});
  const plot = (f, a, b, X, Y, c, w = 4, dash = "") => path([...Array(121)].map((_, i) => { const x = a + (b - a) * i / 120; return `${i ? "L" : "M"}${X(x).toFixed(1)} ${Y(f(x)).toFixed(1)}`; }).join(""), "none", c, w, dash ? `stroke-dasharray="${dash}"` : "");
  function curve(s) {
    const k = s.id;
    if (["single", "regular", "missed", "double"].includes(k)) {
      const dose = [0, 8, 16, 24, 32, 40, 48].map((h, i) => [h, k === "single" ? +(i === 0) : k === "regular" ? 1 : i === 3 ? 0 : i === 4 && k === "double" ? 2 : 1]);
      const conc = x => dose.reduce((n, [h, d]) => n + (x > h ? d * 1.07 * (Math.exp(-.0866 * (x - h)) - Math.exp(-1.3 * (x - h))) : 0), 0), X = h => 52 + h * 7.8, Y = v => 312 - v * 104;
      return svg(520, 380, `<rect x="52" y="${Y(1.95)}" width="438" height="${Y(.6) - Y(1.95)}" fill="${P.pine}"/>` + line(52, Y(1.95), 490, Y(1.95), WINE, 2, "7 6") + line(52, Y(.6), 490, Y(.6), PINE, 2, "7 6") + t(488, Y(1.95) - 8, "再高可能中毒", {size:17, at:"end", fill:WINE}) + t(488, Y(.6) + 22, "再低效果不足", {size:17, at:"end", fill:PINE}) + plot(conc, 0, 55, X, Y, k === "double" ? RUST : BLUE, 4.5) + dose.map(([h, d]) => d ? path(`M${X(h)} 320l7 13h-14Z`, INK) + (d > 1 ? path(`M${X(h)} 334l7 13h-14Z`, INK) : "") : k === "single" ? "" : t(X(h), 340, "×", {size:24, fill:WINE, bold:1})).join("") + axis(52, 312, 504, 18, "", "血药浓度") + t(504, 368, "时间；三角是服药", {size:17, at:"end", fill:SOFT}));
    }
    const X = x => 60 + x * 410, Y = y => 310 - y * 250;
    if (k === "dose") return svg(520, 380, `<rect x="${X(.36)}" y="40" width="${410 * .2}" height="270" fill="${P.pine}"/>` + plot(x => .82 / (1 + Math.exp(-16 * (x - .24))), 0, 1, X, Y, PINE) + plot(x => .95 / (1 + Math.exp(-9 * (x - .72))), 0, 1, X, Y, RUST) + t(X(.8), 84, "效果", {size:20, bold:1, fill:PINE, at:"end"}) + t(X(.76), Y(.34), "不良反应", {size:20, bold:1, fill:RUST, at:"start"}) + t(X(.46), 62, "可用范围", {size:17, fill:PINE}) + axis(60, 310, 496, 24, "剂量", "作用"));
    if (k === "weight") return svg(520, 380, line(60, Y(.9), 470, Y(.9), LINE, 2, "6 6") + t(470, Y(.9) - 10, "原来的体重", {size:17, at:"end", fill:SOFT}) + plot(x => x < .25 ? .9 - .62 * Math.sin(x / .25 * Math.PI / 2) : .28 + .66 * (1 - Math.exp(-4.2 * (x - .25))), 0, 1, X, Y, RUST) + plot(x => .9 - .42 * (1 - Math.exp(-3.4 * x)), 0, 1, X, Y, PINE) + plot(x => .9 - .34 * (1 - Math.exp(-5 * x)) + .18 * Math.max(0, x - .4), 0, 1, X, Y, GOLD) + t(X(.27), Y(.16), "极端节食", {size:19, bold:1, fill:RUST}) + t(468, Y(.36), "慢慢改，继续保持", {size:19, bold:1, fill:PINE, at:"end"}) + t(468, Y(.74), "改了又停", {size:19, bold:1, fill:GOLD, at:"end"}) + axis(60, 310, 496, 24, "一年", "体重"));
    if (k === "ssri") return svg(520, 380, plot(x => .7 * Math.exp(-Math.pow((x - .1) / .17, 2)) + .08, 0, 1, X, Y, RUST) + plot(x => .85 / (1 + Math.exp(-9 * (x - .5))), 0, 1, X, Y, PINE) + t(X(.24), Y(.66), "恶心、头晕", {size:19, bold:1, fill:RUST, at:"start"}) + t(X(.97), Y(.92), "情绪改善", {size:19, bold:1, fill:PINE, at:"end"}) + ["第 1 周", "第 4 周", "第 8 周"].map((w, i) => t(X([.1, .5, .95][i]), 336, w, {size:17, fill:SOFT})).join("") + axis(60, 310, 496, 24, "", "程度"));
    return svg(520, 380, `<rect x="60" y="40" width="${410 * .18}" height="270" fill="${P.pine}"/>` + t(64, 62, "8 小时内", {size:17, at:"start", fill:PINE, bold:1}) + t(64, 86, "解毒最有效", {size:17, at:"start", fill:PINE}) + plot(x => .92 / (1 + Math.exp(-13 * (x - .46))), 0, 1, X, Y, WINE) + plot(x => .2 * Math.exp(-Math.pow((x - .1) / .1, 2)) + .9 / (1 + Math.exp(-20 * (x - .72))), 0, 1, X, Y, GOLD, 4, "9 7") + t(X(.47), Y(.72), "肝损伤", {size:20, bold:1, fill:WINE, at:"end"}) + t(X(.78), Y(.3), "感觉到的\n症状", {size:19, bold:1, fill:GOLD, at:"start"}) + ["第 1 天", "第 2 天", "第 3 天"].map((w, i) => t(X(.2 + i * .33), 336, w, {size:17, fill:SOFT})).join("") + axis(60, 310, 496, 24, "", "程度"));
  }
  function energy(s) {
    const d = {desk:[70, 10, 20], walk:[60, 10, 30], labor:[48, 10, 42]}[s.m], n = ["基础代谢", "消化食物", "活动"], c = [PINE, GOLD, RUST]; let x = 30;
    return svg(520, 250, t(30, 44, {desk:"久坐办公", walk:"每天走动较多", labor:"体力劳动或大量训练"}[s.m], {size:23, bold:1, at:"start"}) + d.map((v, i) => { const w = 460 * v / 100, g = box(x, 70, w, 70, c[i], "#fff", 2, 2) + t(x + w / 2, 113, v >= 15 ? `约 ${v}%` : `${v}%`, {size:v < 15 ? 15 : 20, bold:1, fill:"#fff"}); x += w; return g; }).join("") + n.map((w, i) => box(40 + i * 160, 176, 22, 22, c[i], "none", 3) + t(70 + i * 160, 194, w, {size:19, at:"start"})).join("") + t(30, 232, "示意比例", {size:16, at:"start", fill:SOFT}));
  }
  function bmi(s) {
    const w = Number(s.w), v = w / 2.89, seg = [[15, 18.5, "过低", P.blue], [18.5, 24, "正常", "#bcd8c9"], [24, 28, "超重", "#f0d49a"], [28, 33, "肥胖", "#e5ab95"]], X = b => 30 + (b - 15) * 460 / 18;
    return svg(520, 300, seg.map(([a, b, n, c]) => `<rect x="${X(a)}" y="130" width="${X(b) - X(a)}" height="62" fill="${c}"/>` + t((X(a) + X(b)) / 2, 168, n, {size:20, bold:1})).join("") + [18.5, 24, 28].map(b => t(X(b), 218, b, {size:18, fill:SOFT})).join("") + path(`M${X(v)} 128l-12 -20h24Z`, RUST) + t(Math.min(400, Math.max(120, X(v))), 92, `BMI ${v.toFixed(1)}`, {size:28, bold:1, fill:RUST}) + t(30, 44, `身高 1.70 米，体重 ${w} 千克`, {size:20, at:"start"}) + t(30, 262, "腰围另看：男性 90 厘米、女性 85 厘米起为中心型肥胖", {size:17, at:"start", fill:SOFT}));
  }
  function temp(s) {
    const Y = c => 380 - (c + 10) * 3.1, v = {fridge:4, room:28, warm:63, cook:74}[s.t];
    return svg(520, 410, `<rect x="190" y="${Y(60)}" width="316" height="${Y(5) - Y(60)}" fill="${P.rust}"/>` + box(122, 30, 42, 352, "#fff", INK, 21, 2.5) + `<rect x="132" y="${Y(v)}" width="22" height="${372 - Y(v)}" rx="8" fill="${RUST}"/>` + [0, 5, 60, 70, 100].map(c => line(164, Y(c), 180, Y(c), INK) + t(194, Y(c) + (c === 5 ? 1 : c === 0 ? 12 : 7), c + " ℃", {size:17, at:"start", fill:SOFT})).join("") + t(375, Y(36), "细菌繁殖快", {size:24, bold:1, fill:RUST}) + t(375, Y(25), "熟食不要超过 2 小时", {size:18, fill:RUST}) + t(375, Y(82), "煮透：中心 70 ℃ 以上", {size:18, fill:PINE, bold:1}) + t(375, Y(-6), "冷藏：5 ℃ 以下，长得慢", {size:18, fill:BLUE, bold:1}) + arrow(84, Y(v), 116, Y(v), INK, 4) + tag(44, Y(v), {fridge:"冷藏", room:"室温", warm:"保温", cook:"煮透"}[s.t], INK));
  }

  /* ---------- 食物 ---------- */
  function grain(s) {
    const w = s.s === "whole", oat = "M260 40C330 90 350 200 320 290C300 340 220 340 200 290C170 200 190 90 260 40Z";
    return svg(520, 380, (w ? path(oat, "#a8743c", "#7b5226", 3) : path(oat, "none", LINE, 2, 'stroke-dasharray="6 7"')) + path("M260 66C312 112 326 204 304 278C288 318 232 318 216 278C194 204 208 112 260 66Z", "#f6ead0", "#d4b983", 2) + (w ? oval(246, 292, 24, 18, "#d9a441", "#a87423", 2) : "") + t(390, 130, "麸皮", {size:22, bold:1, at:"start", fill:w ? "#7b5226" : LINE}) + t(390, 156, w ? "纤维、B 族" : "已去掉", {size:17, at:"start", fill:SOFT}) + line(382, 126, 332, 150, LINE) + t(40, 190, "胚乳", {size:22, bold:1, at:"start"}) + t(40, 216, "主要是淀粉", {size:17, at:"start", fill:SOFT}) + line(140, 190, 220, 190, LINE) + t(390, 310, "胚芽", {size:22, bold:1, at:"start", fill:w ? GOLD : LINE}) + t(390, 336, w ? "维生素、油脂" : "已去掉", {size:17, at:"start", fill:SOFT}) + line(382, 304, 272, 294, LINE));
  }
  function amino(s) {
    const d = {rice:[.55, 1.05, 1], bean:[1.15, .7, 1], both:[1, 1, 1.05]}[s.m], n = ["赖氨酸", "含硫氨基酸", "其他必需"], low = Math.min(...d);
    return svg(520, 350, t(30, 42, {rice:"只有米饭", bean:"只有大豆", both:"米饭配豆腐"}[s.m], {size:24, bold:1, at:"start"}) + line(50, 120, 480, 120, WINE, 2.5, "8 6") + t(480, 101, "身体需要的量", {size:17, at:"end", fill:WINE}) + d.map((v, i) => box(80 + i * 140, 290 - 170 * v, 90, 170 * v, v < .9 ? RUST : PINE, "none", 4) + t(125 + i * 140, 318, n[i], {size:18}) + (v < .9 ? t(125 + i * 140, 274 - 170 * v, "偏少", {size:19, bold:1, fill:RUST}) : "")).join("") + line(50, 290, 480, 290, SOFT, 2) + t(480, 42, low < .9 ? "最短的限制利用" : "互相补上", {size:19, at:"end", bold:1, fill:low < .9 ? RUST : PINE}));
  }
  function lipid(s) {
    const k = s.k, n = 11, bend = {sat:[], mono:[5], poly:[4, 7], trans:[5]}[k], pts = [[60, 190]]; let a = 0;
    for (let i = 0; i < n; i++) { if (k !== "trans" && bend.includes(i)) a -= 32; const d = (a + (i % 2 ? 30 : -30)) * Math.PI / 180, [x, y] = pts.at(-1); pts.push([x + 40 * Math.cos(d), y + 40 * Math.sin(d)]); }
    return svg(520, 340, `<g transform="translate(0 ${k === "poly" ? 62 : k === "mono" ? 40 : 0})">` + pts.slice(1).map(([x, y], i) => { const [p, q] = pts[i], dbl = bend.includes(i); return line(p, q, x, y, dbl ? RUST : INK, 5) + (dbl ? line(p + 6, q + 11, x + 6, y + 11, RUST, 5) : ""); }).join("") + pts.map(([x, y], i) => circle(x, y, i ? 9 : 15, i ? PINE : WINE, "#fff", 2)).join("") + "</g>" + t(30, 44, {sat:"饱和：链条直", mono:"单不饱和：弯一次", poly:"多不饱和：弯多次", trans:"反式：有双键，仍是直的"}[k], {size:24, bold:1, at:"start", fill:k === "trans" || k === "sat" ? RUST : PINE}) + t(30, 318, {sat:"排得紧密，常温多为固体", mono:"排不紧，常温为液体", poly:"更松散，常温为液体", trans:"对心血管最不利，越少越好"}[k], {size:19, at:"start", fill:SOFT}));
  }
  function plate(s) {
    const d = {box:[[.62, "主食", "#e8d3a0"], [.26, "肉蛋", "#d59a80"], [.12, "蔬菜", "#8fb58a"]], good:[[.25, "主食\n含杂粮", "#dcb975"], [.25, "鱼禽\n蛋豆", "#d59a80"], [.5, "蔬菜", "#8fb58a"]], veg:[[.27, "全谷", "#dcb975"], [.23, "豆制品\n坚果", "#d9b48f"], [.5, "蔬菜", "#8fb58a"]]}[s.s]; let a = -Math.PI / 2;
    const R = 150, cx = 200, cy = 190;
    return svg(520, 380, circle(cx, cy, 176, "#fff", LINE, 3) + d.map(([v, n, c]) => { const b = a + v * 2 * Math.PI, p = q => `${(cx + R * Math.cos(q)).toFixed(1)} ${(cy + R * Math.sin(q)).toFixed(1)}`, m = (a + b) / 2, g = path(`M${cx} ${cy}L${p(a)}A${R} ${R} 0 ${v > .5 ? 1 : 0} 1 ${p(b)}Z`, c, "#fff", 4) + t(cx + 94 * Math.cos(m), cy + 94 * Math.sin(m) + (n.includes("\n") ? -6 : 7), n, {size:20, bold:1}); a = b; return g; }).join("") + circle(450, 90, 38, s.s === "box" ? "#eee" : "#fff", s.s === "box" ? LINE : BLUE, 3) + t(450, 97, s.s === "box" ? "甜饮" : "水或奶", {size:17, fill:s.s === "box" ? RUST : BLUE, bold:1}) + t(390, 210, {box:"蔬菜太少\n主食太多", good:"蔬菜约一半", veg:"留意\n维生素 B12"}[s.s], {size:20, bold:1, at:"start", fill:s.s === "box" ? RUST : PINE}));
  }
  function label(s) {
    const r = [["能量", "680 千焦", "8%"], ["蛋白质", "1.8 克", "3%"], ["脂肪", "9.6 克", "16%"], ["　饱和脂肪", "4.5 克", "23%"], ["碳水化合物", "16 克", "5%"], ["　糖", "1.2 克", ""], ["钠", "210 毫克", "11%"]], p = s.p, on = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${RUST}" fill-opacity=".14" stroke="${RUST}" stroke-width="3.5" rx="4"/>`;
    return svg(520, 500, box(36, 20, 448, 460, "#fff", INK, 4, 2.5) + t(260, 56, "营养成分表", {size:24, bold:1}) + t(54, 92, "项目", {size:18, at:"start", fill:SOFT}) + t(330, 92, "每份（30 克）", {size:18, at:"end", fill:SOFT}) + t(464, 92, "NRV%", {size:18, at:"end", fill:SOFT}) + line(50, 104, 470, 104, INK) + r.map(([a, b, c], i) => t(54, 136 + i * 35, a, {size:19, at:"start"}) + t(330, 136 + i * 35, b, {size:19, at:"end"}) + t(464, 136 + i * 35, c, {size:19, at:"end"})).join("") + line(50, 362, 470, 362, INK) + t(54, 390, "配料：马铃薯、植物油、淀粉、", {size:18, at:"start"}) + t(54, 418, "白砂糖、食用盐", {size:18, at:"start"}) + t(54, 460, "净含量 90 克，共 3 份", {size:18, at:"start", bold:1}) +
      {serv:on(196, 68, 146, 34) + on(46, 436, 214, 36), nrv:on(376, 68, 98, 286), sugar:on(44, 217, 430, 34) + on(44, 287, 430, 34), ing:on(44, 368, 430, 60)}[p]);
  }
  function sport(s) {
    const d = {walk:[1, 0, 0, "散步、瑜伽"], gym:[2, 1, 0, "一小时力量训练"], long:[3, 3, 2, "两小时以上耐力运动"]}[s.k];
    return svg(520, 300, t(30, 46, d[3], {size:25, bold:1, at:"start"}) + ["水", "碳水", "盐"].map((n, i) => t(36, 116 + i * 66, n, {size:21, at:"start", bold:1}) + [1, 2, 3].map(j => path(`M${130 + j * 62} ${86 + i * 66}C${112 + j * 62} ${108 + i * 66} ${114 + j * 62} ${126 + i * 66} ${130 + j * 62} ${126 + i * 66}S${148 + j * 62} ${108 + i * 66} ${130 + j * 62} ${86 + i * 66}Z`, j <= d[i] ? [BLUE, GOLD, PLUM][i] : "#dedbd0")).join("") + t(366, 116 + i * 66, d[i] ? [["", "照常喝", "运动中小口喝", "途中规律补"], ["", "正餐里就有", "", "途中补充"], ["", "", "饮料或食物带一点", ""]][i][d[i]] : "不必额外补", {size:18, at:"start", fill:d[i] ? INK : SOFT})).join(""));
  }

  /* ---------- 药 ---------- */
  function brands(s) {
    const show = s.s === "inn";
    return svg(520, 320, [["安痛宁", RUST], ["速退舒", BLUE], ["百护康", PINE]].map(([n, c], i) => { const x = 20 + i * 168; return box(x, 40, 146, 190, show ? "#fff" : c, show ? RUST : "none", 8, 3) + (show ? t(x + 73, 110, "对乙酰\n氨基酚", {size:25, bold:1, fill:RUST}) + t(x + 73, 196, "0.5 克／片", {size:18}) : t(x + 73, 128, n, {size:30, bold:1, fill:"#fff"}) + t(x + 73, 166, ["止痛", "退热", "感冒"][i], {size:19, fill:"#fff"})); }).join("") + t(260, 284, show ? "三盒同一种成分：一起吃就是三倍" : "三个牌子，像三种药", {size:22, bold:1, fill:show ? RUST : INK}));
  }
  function receptor(s) {
    const k = s.k, open = k !== "ant", c = {none:GOLD, ago:PINE, ant:RUST}[k], key = (x, y, f) => `<g transform="translate(${x} ${y})">${circle(0, -34, 20, f) + circle(0, -34, 8, PAPER) + path("M-6 -16H6V26H-6ZM6 4H18V12H6Z", f)}</g>`;
    return svg(520, 380, path("M0 210H190M330 210H520", "none", "#cfae8f", 46) + path("M190 160C190 140 230 140 236 160V186H284V160C290 140 330 140 330 160V262C330 280 300 284 290 270L284 250H236L230 270C220 284 190 280 190 262Z", P.plum, PLUM, 3) + key(260, 170, c) + (k === "ant" ? key(90, 120, GOLD) + path("M130 120C160 90 190 90 214 110", "none", GOLD, 3, 'stroke-dasharray="5 7"') + t(206, 92, "✕", {size:26, fill:WINE, bold:1}) : "") + (open ? arrow(260, 276, 260, 338, c, 6) + t(282, 326, "产生反应", {size:20, at:"start", bold:1, fill:c}) : t(260, 326, "没有反应", {size:20, bold:1, fill:SOFT})) + t(260, 44, {none:"身体自己的信号开门", ago:"激动剂：把门打开", ant:"拮抗剂：占住锁孔"}[k], {size:25, bold:1, fill:c}) + t(60, 250, "细胞膜", {size:17, fill:SOFT}) + t(440, 250, "受体在膜上", {size:17, fill:SOFT}));
  }
  function route(s) {
    const r = s.r, N = {oral:[70, 90, "口服"], sub:[70, 160, "舌下"], inh:[70, 230, "吸入"], skin:[70, 300, "贴剂"], iv:[70, 370, "静脉"]};
    const on = {oral:"M126 90H194M256 90H312C340 90 340 120 340 140M340 186V214", sub:"M126 160C200 160 240 224 286 236", inh:"M126 230H160M222 236H286", skin:"M126 300C200 300 240 268 290 254", iv:"M126 370C230 370 280 320 314 278"}[r];
    const node = (x, y, n, c, w = 66) => box(x - w / 2, y - 24, w, 48, c, INK, 8, 2) + t(x, y + 7, n, {size:20, bold:1});
    return svg(520, 410, Object.entries(N).map(([k, [x, y, n]]) => box(x - 54, y - 24, 108, 48, k === r ? RUST : CARD, k === r ? "none" : LINE, 24) + t(x, y + 7, n, {size:20, bold:1, fill:k === r ? "#fff" : SOFT})).join("") + path(on, "none", RUST, 6) + node(225, 90, "小肠", P.gold) + node(340, 163, "肝", "#d9b7a4") + node(191, 236, "肺", P.blue, 60) + box(286, 216, 108, 62, WINE, "none", 31) + t(340, 255, "血液", {size:23, bold:1, fill:"#fff"}) + arrow(396, 247, 440, 247, SOFT, 4) + t(478, 242, "全身", {size:21, bold:1}) + t(478, 268, "靶点", {size:17, fill:SOFT}) + arrow(366, 282, 410, 336, SOFT, 3) + t(440, 362, "肾：排出", {size:19, fill:SOFT}) + (r === "oral" ? t(404, 150, "首过效应", {size:18, bold:1, fill:RUST, at:"start"}) : t(404, 150, r === "inh" ? "直达气道" : "绕过肝", {size:18, bold:1, fill:PINE, at:"start"})));
  }
  function leaflet(s) {
    const r = [["name", "药品名称", "通用名：某某片　0.3 克"], ["ind", "适应症", "用于发热、头痛"], ["use", "用法用量", "一次 1 片，一日不超过 3 次"], ["contra", "禁忌", "对本品过敏者禁用"], ["warn", "注意事项", "不能与同类药同服"], ["adr", "不良反应", "偶见恶心、皮疹"]];
    return svg(520, 470, path("M40 16H440L484 60V454H40Z", "#fff", INK, 2.5) + path("M440 16V60H484", "none", INK, 2.5) + box(376, 24, 54, 32, GOLD, "none", 16) + t(403, 47, "OTC", {size:17, bold:1, fill:"#fff"}) + t(60, 52, "说明书", {size:25, bold:1, at:"start"}) + r.map(([k, a, b], i) => { const y = 76 + i * 62, on = k === s.p; return (on ? `<rect x="50" y="${y}" width="424" height="56" rx="5" fill="${RUST}" fill-opacity=".14" stroke="${RUST}" stroke-width="3"/>` : "") + t(64, y + 24, "【" + a + "】", {size:19, bold:1, at:"start", fill:on ? RUST : INK}) + t(74, y + 48, b, {size:17, at:"start", fill:SOFT}); }).join(""));
  }
  function dosage(s) {
    const f = s.f, pic = {plain:box(60, 110, 200, 84, "#f3ead6", EDGE, 42, 3) + line(160, 112, 160, 192, EDGE, 3), er:box(60, 110, 200, 84, P.blue, BLUE, 42, 3) + [90, 120, 150, 180, 210, 234].map((x, i) => circle(x, 140 + i % 2 * 26, 9, BLUE)).join(""), ec:box(54, 104, 212, 96, PINE, "none", 48) + box(66, 116, 188, 72, "#f3ead6", "none", 36), cap:path("M102 110H160V194H102C48 194 48 110 102 110Z", RUST) + path("M160 110H218C272 110 272 194 218 194H160Z", "#f6ead0", EDGE, 2) + [[176, 130], [198, 128], [220, 132], [186, 152], [208, 152], [232, 154], [176, 174], [198, 176], [220, 174]].map(([x, y]) => circle(x, y, 7, GOLD)).join("")}[f];
    const c = {plain:x => 1.5 * x * Math.exp(-5.2 * x) * 7, er:x => .5 * (1 - Math.exp(-12 * x)) * Math.exp(-.25 * x), ec:x => x < .3 ? 0 : 1.5 * (x - .3) * Math.exp(-6 * (x - .3)) * 7.6, cap:x => .56 * (1 - Math.exp(-9 * x)) * Math.exp(-.6 * x)}[f], can = f === "plain";
    return svg(520, 380, pic + t(160, 66, {plain:"普通片", er:"缓释、控释片", ec:"肠溶片", cap:"胶囊"}[f], {size:26, bold:1}) + plot(c, 0, 1, x => 320 + x * 170, y => 200 - y * 76, can ? PINE : BLUE) + axis(316, 200, 502, 74, "时间", "药放出") + box(60, 260, 400, 88, can ? P.pine : P.rust, can ? PINE : RUST) + t(260, 296, can ? "有刻痕的，通常可以掰" : f === "cap" ? "不要自行打开" : "不要掰开、嚼碎", {size:23, bold:1, fill:can ? PINE : RUST}) + t(260, 328, {plain:"很快崩解", er:"否则一天的量一下子放出来", ec:"到小肠才化开", cap:"里面可能是缓释小丸"}[f], {size:19}));
  }
  function grid(s) {
    const pain = s.id === "pain", R = pain ? [["有溃疡、出血史", 2, 0], ["肾功能不全", 1, 0], ["严重肝病", 0, 1], ["正在吃抗凝药", 1, 0], ["怀孕 20 周以后", 1, 0], ["经常饮酒", 1, 1]] : [["退热", "有", "有"], ["止痛", "有", "有"], ["明显抗炎", "没有", "有"], ["过量伤肝", "突出", "较少"], ["伤胃、出血", "较少", "突出"]];
    const sym = (v, x, y) => v === 0 ? line(x - 16, y, x + 16, y, WINE, 7) : v === 1 ? circle(x, y, 11, GOLD) : circle(x, y, 10, "none", PINE, 5), H = 74 + R.length * 50;
    return svg(520, H + (pain ? 46 : 16), t(296, 44, "对乙酰氨基酚", {size:19, bold:1}) + t(438, 44, "布洛芬一类", {size:19, bold:1}) + line(20, 62, 500, 62, INK, 2) + R.map(([n, a, b], i) => { const y = 92 + i * 50; return t(24, y + 7, n, {size:19, at:"start"}) + (pain ? sym(a, 296, y) + sym(b, 438, y) : t(296, y + 7, a, {size:19, bold:/突出/.test(a), fill:/突出/.test(a) ? WINE : a === "有" ? PINE : SOFT}) + t(438, y + 7, b, {size:19, bold:/突出/.test(b), fill:/突出/.test(b) ? WINE : b === "有" ? PINE : SOFT})) + line(20, y + 25, 500, y + 25, LINE, 1); }).join("") + (pain ? sym(0, 44, H + 18) + t(70, H + 25, "通常避免", {size:17, at:"start"}) + sym(1, 190, H + 18) + t(208, H + 25, "先问医生", {size:17, at:"start"}) + sym(2, 330, H + 18) + t(350, H + 25, "按说明书可用", {size:17, at:"start"}) : ""));
  }
  function resist(s) {
    const pts = []; let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 48; i++) pts.push([42 + i % 8 * 58 + rnd() * 22, 84 + (i / 8 | 0) * 42 + rnd() * 14, rnd() * 180]);
    const hard = [5, 22, 37], c = i => s.s === "grow" ? true : hard.includes(i);
    return svg(520, 380, box(16, 62, 488, 264, "#fff", LINE, 16) + pts.map(([x, y, a], i) => s.s === "kill" && !c(i) ? oval(x, y, 16, 7, "none", LINE, 2, a) : oval(x, y, 16, 7, c(i) ? RUST : "#a9c9bd", c(i) ? "#6e2b13" : PINE, 2, a)).join("") + t(260, 42, {start:"用药前：极少数耐药", kill:"用药时：敏感的被杀死", grow:"之后：耐药的占满空间"}[s.s], {size:24, bold:1}) + oval(40, 354, 14, 7, "#a9c9bd", PINE) + t(62, 360, "敏感", {size:18, at:"start"}) + oval(150, 354, 14, 7, RUST, "#6e2b13") + t(172, 360, "耐药", {size:18, at:"start"}) + oval(260, 354, 14, 7, "none", LINE) + t(282, 360, "已死亡", {size:18, at:"start"}));
  }
  function dup(s) {
    const rows = [["复方感冒片", 1, 1, 1], ["退热片", 1, 0, 0], ["感冒冲剂", 1, 0, 1]].slice(0, {one:1, two:2, three:3}[s.s]), X = [236, 342, 448], sum = [1, 2, 3].map(j => rows.reduce((n, r) => n + r[j], 0));
    return svg(520, 360, ["对乙酰\n氨基酚", "右美\n沙芬", "氯苯\n那敏"].map((n, i) => t(X[i], 36, n, {size:18, bold:1})).join("") + line(20, 78, 500, 78, INK) + rows.map(([n, ...v], i) => t(24, 120 + i * 56, n, {size:20, at:"start"}) + v.map((q, j) => q ? circle(X[j], 113 + i * 56, 15, sum[j] > 1 ? RUST : PINE) : "").join("")).join("") + line(20, 260, 500, 260, INK) + t(24, 304, "合计", {size:21, at:"start", bold:1}) + sum.map((n, j) => t(X[j], 304, n ? n + " 份" : "—", {size:n > 1 ? 26 : 20, bold:1, fill:n > 1 ? RUST : INK})).join("") + t(260, 344, sum.some(n => n > 1) ? "有成分重复了" : "没有重复", {size:20, bold:1, fill:sum.some(n => n > 1) ? RUST : PINE}));
  }
  function chronic(s) {
    const d = s.d, tube = path("M30 130H490M30 230H490", "none", WINE, 10) + `<rect x="30" y="135" width="460" height="90" fill="#f6dede"/>`, cell = (x, y) => oval(x, y, 20, 13, "#c8616b", WINE, 2);
    const pic = {bp:tube + [90, 190, 290, 390].map((x, i) => cell(x, 168 + i % 2 * 26)).join("") + arrow(260, 110, 260, 74, PINE, 6) + arrow(260, 250, 260, 286, PINE, 6), glu:tube + [70, 130, 180, 240, 300, 350, 410, 450].map((x, i) => box(x, 150 + i % 3 * 22, 16, 16, GOLD, "none", 3)).join("") + path("M200 300C200 262 320 262 320 300", "none", PINE, 7) + arrow(260, 232, 260, 292, PINE, 6), lipid:tube + path("M170 135C200 190 300 192 340 135Z", "#e9c978", GOLD, 3) + [80, 420].map(x => cell(x, 180)).join("") + cell(250, 206), clot:tube + path("M210 140C240 130 300 134 314 160C330 196 300 226 262 222C220 226 196 180 210 140Z", "#8f2f3d", WINE, 2) + [80, 130, 400, 450].map((x, i) => cell(x, 168 + i % 2 * 26)).join("") + path("M222 150L300 212M300 150L226 212", "none", "#fff", 4)}[d];
    const w = {bp:["降压药", "放松血管、减少水钠或放慢心跳", "起身慢一点，防头晕"], glu:["降糖药", "帮助糖离开血液", "胰岛素、磺脲类防低血糖"], lipid:["他汀", "减少胆固醇，稳住斑块", "肌肉剧痛、茶色尿要就医"], clot:["抗凝与抗血小板", "不让血块形成", "留意出血，不要自己停"]}[d];
    return svg(520, 420, t(260, 46, w[0], {size:26, bold:1, fill:PINE}) + pic + t(260, 344, w[1], {size:20, bold:1}) + t(260, 384, w[2], {size:20, fill:RUST, bold:1}));
  }
  function steroid(s) {
    const v = {cream:.08, inhale:.16, oral:.85}[s.r], w = {cream:["外用", "只涂在患处", "不能长期当护肤品"], inhale:["吸入、鼻喷", "直接到气道", "用完漱口"], oral:["口服、注射", "经血液到全身", "久用后逐步减量"]}[s.r], cx = 130;
    return svg(520, 630, human(cx) + `<g opacity="${v}">${oval(cx, 56, 29, 38, RUST) + mirror(cx, path(ARM, RUST) + path(TRUNK, RUST) + path(LEG, RUST))}</g>` + (s.r === "cream" ? oval(cx + 96, 268, 9, 20, RUST, "#fff", 3, -14) : s.r === "inhale" ? path(`M${cx} 78V140M${cx} 140L${cx - 26} 176M${cx} 140L${cx + 26} 176`, "none", RUST, 10) : circle(cx, 222, 18, RUST, "#fff", 3)) + t(290, 210, w[0], {size:27, bold:1, fill:PINE, at:"start"}) + t(290, 256, w[1], {size:20, at:"start"}) + t(290, 290, w[2], {size:20, at:"start", bold:1, fill:RUST}) + t(290, 360, "全身受到的影响", {size:18, at:"start", fill:SOFT}) + box(290, 378, 200, 24, "#fff", LINE, 12) + box(290, 378, Math.max(24, 200 * v), 24, RUST, "none", 12));
  }
  function inter(s) {
    const k = s.k, lv = {inhibit:.9, induce:.18, bind:.22, add:.52}[k], Y = v => 300 - v * 230, c = lv > .7 || lv < .3 ? RUST : PINE;
    return svg(520, 380, `<rect x="40" y="${Y(.7)}" width="250" height="${Y(.35) - Y(.7)}" fill="${P.pine}"/>` + line(40, Y(.7), 290, Y(.7), WINE, 2, "7 6") + line(40, Y(.35), 290, Y(.35), PINE, 2, "7 6") + box(74, Y(.52), 66, 230 * .52, "#b8c8c0", "none", 4) + box(190, Y(lv), 66, 230 * lv, c, "none", 4) + (k === "add" ? box(190, Y(1.0), 66, 230 * .46, WINE, "#fff", 4) : "") + line(40, 300, 290, 300, SOFT, 2) + t(107, 328, "单独吃", {size:19}) + t(223, 328, "一起吃", {size:19, bold:1}) + t(310, 90, {inhibit:"酶被抑制", induce:"酶被加快", bind:"肠道里结合", add:"作用叠加"}[k], {size:26, bold:1, fill:PINE, at:"start"}) + t(310, 136, {inhibit:"排得慢\n浓度升高", induce:"排得快\n浓度降低", bind:"吸收不了\n浓度降低", add:"浓度没变\n风险相加"}[k], {size:21, at:"start"}) + t(310, 236, "例如", {size:17, at:"start", fill:SOFT}) + t(310, 264, {inhibit:"葡萄柚 ＋\n辛伐他汀", induce:"圣约翰草 ＋\n避孕药", bind:"钙片 ＋\n左甲状腺素", add:"华法林 ＋\n布洛芬"}[k], {size:20, at:"start", bold:1}));
  }
  function trial(s) {
    const i = ["p1", "p2", "p3", "p4"].indexOf(s.p), n = [12, 48, 200, 520][i], col = 26;
    return svg(520, 380, t(30, 46, ["一期", "二期", "三期", "上市以后"][i], {size:28, bold:1, at:"start", fill:PINE}) + t(490, 46, ["20 至 80 人", "100 至 300 人", "几百到几千人", "成千上万人"][i], {size:22, bold:1, at:"end"}) + [...Array(n)].map((_, j) => circle(...(n < 60 ? [44 + j % 13 * 36, 100 + (j / 13 | 0) * 38, 12] : n < 300 ? [36 + j % col * 18, 92 + (j / col | 0) * 24, 6.4] : [36 + j % col * 18, 82 + (j / col | 0) * 12.2, 4.6]), i === 3 && j === 311 ? WINE : i === 2 && j % 2 ? GOLD : PINE)).join("") + t(30, 358, ["看安全和剂量", "看有没有苗头", "和对照组比较（两种颜色）", "罕见的不良反应（红点）才看得见"][i], {size:20, at:"start", bold:1}));
  }
  function pain(s) {
    const d = {where:["肚子疼", "右边肋骨下面，\n有时穿到后背"], what:["很疼", "一阵一阵地绞，\n来时直不起腰"], when:["好几天了", "周二晚饭后开始，\n每次半小时，越来越密"], trig:["不知道", "吃油腻的会犯，\n弯着腰好一点"], with:["没别的", "吐了两次，\n小便颜色变深"]}[s.q], ks = ["where", "what", "when", "trig", "with"];
    return svg(520, 340, box(20, 60, 180, 96, P.gray, "none", 14) + path("M60 154L50 184L92 154Z", P.gray) + t(110, 116, d[0], {size:22, fill:SOFT}) + arrow(208, 108, 244, 108, LINE, 5) + box(252, 36, 252, 144, PINE, "none", 14) + path("M440 178L456 210L400 178Z", PINE) + t(378, 100, d[1], {size:20, bold:1, fill:"#fff", lead:36}) + ["哪里", "什么样", "何时", "诱因", "伴随"].map((n, i) => box(20 + i * 98, 262, 88, 48, ks[i] === s.q ? RUST : CARD, ks[i] === s.q ? "none" : LINE) + t(64 + i * 98, 293, n, {size:20, bold:1, fill:ks[i] === s.q ? "#fff" : SOFT})).join(""));
  }

  /* ---------- 中医 ---------- */
  function wuxing(s) {
    const n = [["木", "肝", PINE], ["火", "心", RUST], ["土", "脾", GOLD], ["金", "肺", "#8b8f8c"], ["水", "肾", BLUE]], R = 138, pt = (i, r = R) => { const a = -Math.PI / 2 + i * Math.PI * .4; return [260 + r * Math.cos(a), 206 + r * Math.sin(a)]; }, ke = s.r === "ke";
    const link = (i, j, c, w) => { const [a, b] = pt(i), [x, y] = pt(j), d = Math.hypot(x - a, y - b), q = 44 / d; return arrow(a + (x - a) * q, b + (y - b) * q, x - (x - a) * q, y - (y - b) * q, c, w); };
    return svg(520, 410, [0, 1, 2, 3, 4].map(i => ke ? link(i, (i + 1) % 5, "#d8d5c8", 3) : link(i, (i + 2) % 5, "#e0ddd1", 2)).join("") + [0, 1, 2, 3, 4].map(i => ke ? link(i, (i + 2) % 5, WINE, 5) : link(i, (i + 1) % 5, PINE, 6)).join("") + n.map(([a, b, c], i) => { const [x, y] = pt(i); return circle(x, y, 38, c, "#fff", 3) + t(x, y + 4, a, {size:27, bold:1, fill:"#fff"}) + t(x, y + 26, b, {size:16, fill:"#fff"}); }).join("") + t(30, 44, ke ? "相克" : "相生", {size:26, bold:1, at:"start", fill:ke ? WINE : PINE}) + t(30, 74, ke ? "隔一个，制约" : "挨着走，扶助", {size:18, at:"start", fill:SOFT}));
  }
  function zang(s) {
    const d = {shen:["肾", ["藏精", "生长、生殖", "骨与水液"], ["过滤血液", "排出尿液", "调节血压"]], pi:["脾", ["主运化", "消化吸收", "四肢力气"], ["免疫", "过滤、储血", "不参与消化"]], gan:["肝", ["主疏泄", "情绪", "筋与眼睛"], ["代谢", "分泌胆汁", "处理药物"]], xin:["心", ["主血脉", "主神明", "思考与睡眠"], ["泵血", "不负责思考", ""]], fei:["肺", ["主气", "皮肤", "抵御外邪"], ["吸入氧气", "排出二氧化碳", ""]]}[s.z];
    return svg(520, 350, circle(190, 180, 150, P.gold, GOLD, 2.5) + `<circle cx="330" cy="180" r="150" fill="${P.blue}" fill-opacity=".72" stroke="${BLUE}" stroke-width="2.5"/>` + t(124, 84, "中医说的", {size:18, fill:GOLD, bold:1}) + t(396, 84, "解剖上的", {size:18, fill:BLUE, bold:1}) + circle(260, 180, 42, INK) + t(260, 195, d[0], {size:42, bold:1, fill:"#fff"}) + d[1].map((w, i) => t(122, 144 + i * 42, w, {size:20, bold:!i})).join("") + d[2].map((w, i) => t(398, 144 + i * 42, w, {size:20, bold:!i})).join(""));
  }
  function sizhen(s) {
    const d = {wang:["望", "神色、体态、舌", "看得见的"], wen:["闻", "声音、咳嗽、气味", "听到与闻到的"], ask:["问", "寒热、饮食、睡眠、病史", "信息最多"], qie:["切", "桡动脉处：寸、关、尺", "快慢、强弱、齐不齐"]}[s.p];
    const pic = {wang:path("M40 150Q150 50 260 150Q150 250 40 150Z", "#fff", INK, 5) + circle(150, 150, 44, PINE) + circle(150, 150, 20, INK), wen:path("M110 230C60 190 70 70 150 66S240 130 200 176C180 200 190 236 156 246C136 250 122 242 110 230Z", SKIN, EDGE, 4) + path("M124 130C130 96 180 96 184 130C186 156 156 160 158 190", "none", EDGE, 6) + [0, 1, 2].map(i => path(`M${240 + i * 18} ${110 - i * 14}Q${262 + i * 22} 150 ${240 + i * 18} ${190 + i * 14}`, "none", BLUE, 5)).join(""), ask:box(40, 60, 170, 92, PINE, "none", 16) + path("M70 150L62 184L108 150Z", PINE) + t(125, 118, "多久了？", {size:25, bold:1, fill:"#fff"}) + box(120, 190, 160, 76, P.gold, "none", 16) + t(200, 237, "三周……", {size:23}), qie:path("M20 130H300C320 130 320 230 300 230H20Z", SKIN, EDGE, 3) + path("M20 168H300", "none", WINE, 5) + ["寸", "关", "尺"].map((n, i) => path(`M${232 - i * 62} 60C${212 - i * 62} 60 ${210 - i * 62} 80 ${212 - i * 62} 150C${214 - i * 62} 172 ${250 - i * 62} 172 ${252 - i * 62} 150C${254 - i * 62} 80 ${252 - i * 62} 60 ${232 - i * 62} 60Z`, "#f4e4d3", EDGE, 3) + t(232 - i * 62, 216, n, {size:23, bold:1, fill:WINE})).join("")}[s.p];
    return svg(520, 320, pic + t(410, 110, d[0], {size:60, bold:1, fill:PINE}) + t(410, 164, d[1].replace(/[、：]/, m => m + "\n"), {size:18}) + t(410, 244, d[2], {size:18, fill:RUST, bold:1}));
  }
  function formula(s) {
    const d = [["jun", "君", "麻黄", RUST, 260, 92, 62], ["chen", "臣", "桂枝", GOLD, 108, 196, 50], ["zuo", "佐", "杏仁", BLUE, 412, 196, 50], ["shi", "使", "炙甘草", PINE, 260, 290, 46]], w = {jun:"针对主要问题", chen:"帮助君药", zuo:"照顾次要症状", shi:"调和各药"}[s.r];
    return svg(520, 400, d.slice(1).map(r => line(260, 92, r[4], r[5], LINE, 4)).join("") + d.map(([k, a, b, c, x, y, r]) => circle(x, y, r, k === s.r ? c : "#e9e5d8", k === s.r ? "#fff" : LINE, 3) + t(x, y + 2, a, {size:28, bold:1, fill:k === s.r ? "#fff" : SOFT}) + t(x, y + 26, b, {size:17, fill:k === s.r ? "#fff" : SOFT})).join("") + t(260, 382, w, {size:22, bold:1, fill:d.find(r => r[0] === s.r)[3]}));
  }
  function clock(s) {
    const cx = 190, cy = 190, h = {night:[23, 5], morning:[6, 9], noon:[13, 15], evening:[20, 23]}[s.h], A = q => (q - 6) / 24 * 2 * Math.PI - Math.PI, at = (q, r) => [cx + r * Math.cos(A(q)), cy + r * Math.sin(A(q))], f = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`, span = (h[1] - h[0] + 24) % 24;
    const sleepy = q => .5 + .42 * Math.cos((q - 3.5) / 24 * 2 * Math.PI) + .14 * Math.exp(-(((q - 14) / 1.6) ** 2)), ring = [...Array(97)].map((_, i) => `${i ? "L" : "M"}${f(at(i / 4, 52 + 66 * sleepy(i / 4)))}`).join("") + "Z";
    return svg(520, 380, circle(cx, cy, 172, "#fff", LINE, 2) + path(`M${cx} ${cy}L${f(at(h[0], 172))}A172 172 0 ${span > 12 ? 1 : 0} 1 ${f(at(h[1], 172))}Z`, P.gold) + circle(cx, cy, 130, "none", LINE) + path(ring, PLUM, PLUM, 3, 'fill-opacity=".28"') + "子丑寅卯辰巳午未申酉戌亥".split("").map((n, i) => { const [x, y] = at(i * 2, 151); return t(x, y + 7, n, {size:19, bold:"子午".includes(n), fill:"子午".includes(n) ? RUST : SOFT}); }).join("") + circle(cx, cy, 4, INK) + t(385, 130, {night:"夜里", morning:"早晨", noon:"午后", evening:"晚上"}[s.h], {size:28, bold:1, at:"start", fill:RUST}) + t(385, 168, {night:"睡得最连续", morning:"见光，定时起", noon:"小睡 10–30 分", evening:"少光、少酒"}[s.h], {size:18, at:"start"}) + `<rect x="385" y="250" width="20" height="20" fill="${PLUM}" fill-opacity=".35" stroke="${PLUM}"/>` + t(413, 267, "困意", {size:18, at:"start"}));
  }
  function ladder(s) {
    const d = [["story", "个人经历", "可能只是自己好了"], ["lab", "细胞和动物", "人未必一样"], ["cohort", "观察很多人", "两组人原本不同"], ["rct", "随机对照试验", "排除了大部分偏差"], ["review", "系统综述", "合起来看，并评质量"]];
    return svg(520, 400, d.map(([k, a, b], i) => { const y = 318 - i * 72, x = 20 + i * 34, w = 480 - i * 34, on = k === s.l; return box(x, y, w, 62, on ? PINE : CARD, on ? "none" : LINE) + t(x + 18, y + 39, a, {size:21, bold:1, at:"start", fill:on ? "#fff" : INK}) + t(484, y + 39, b, {size:18, at:"end", fill:on ? "#fff" : SOFT}); }).join(""));
  }
  function cover(s) {
    const k = s.id, g = {
      J:`<g transform="translate(205 4) scale(.74)">${human(210)}${mirror(210, Object.values(FRONT).map(d => path(d, "#d9a48f", "#b98570", 1.5)).join(""))}</g>` + circle(370, 126, 15, RUST, "#fff", 4) + path("M386 130C420 140 436 180 444 226", "none", RUST, 5, 'stroke-dasharray="3 11"'),
      Y:circle(360, 230, 184, "#fff", LINE, 4) + path("M360 230V72A158 158 0 0 1 360 388Z", "#8fb58a", "#fff", 5) + path("M360 230V388A158 158 0 0 1 202 230Z", "#dcb975", "#fff", 5) + path("M360 230H202A158 158 0 0 1 360 72Z", "#d59a80", "#fff", 5) + path("M130 110V210M112 110V150C112 174 148 174 148 150V110M130 200V360", "none", INK, 8) + path("M590 110C616 140 616 200 596 226V360", "none", INK, 8),
      X:`<g transform="translate(70 -36)">` + path("M80 150H230V290H80C-10 290 -10 150 80 150Z", RUST) + path("M230 150H380C470 150 470 290 380 290H230Z", "#f6ead0", EDGE, 3) + [[264, 184], [306, 180], [350, 186], [392, 204], [280, 222], [324, 220], [370, 232], [264, 258], [306, 260], [350, 264]].map(([x, y], i) => circle(x, y, 12, [PINE, GOLD, BLUE][i % 3])).join("") + "</g>" + path([...Array(81)].map((_, i) => `${i ? "L" : "M"}${90 + i * 7} ${(410 - 110 * (i / 9) * Math.exp(1 - i / 9)).toFixed(1)}`).join(""), "none", BLUE, 6),
      Z:[0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * Math.PI * .4, x = 360 + 150 * Math.cos(a), y = 232 + 150 * Math.sin(a); return circle(x, y, 42, [PINE, RUST, GOLD, "#8b8f8c", BLUE][i], "#fff", 4) + t(x, y + 11, "木火土金水"[i], {size:32, bold:1, fill:"#fff"}); }).join("") + circle(360, 232, 78, "#fff", INK, 3) + path("M360 154A78 78 0 0 1 360 310A39 39 0 0 1 360 232A39 39 0 0 0 360 154Z", INK) + circle(360, 193, 10, INK) + circle(360, 271, 10, "#fff")};
    g.P41 = `<g transform="translate(65 4) scale(.74)">${human(210)}${mirror(210, Object.values(FRONT).map(d => path(d, "#d9a48f", "#b98570", 1.5)).join(""))}</g><g transform="translate(345 4) scale(.74)">${human(210)}${mirror(210, Object.values(BACK).map(d => path(d, "#d9a48f", "#b98570", 1.5)).join(""))}</g>`;
    g.P42 = `<g transform="translate(150 -14)">${torso(["heart"], undefined, WINE)}</g>` + path("M384 168C440 120 480 110 520 130", "none", RUST, 6, 'stroke-dasharray="3 12"') + circle(540, 140, 20, RUST, "#fff", 4);
    g.P43 = g.Y; g.P44 = g.X; g.P45 = g.Z;
    return svg(720, 460, g[k]);
  }
  return {plane, organs, abdomen, refer, chest, toxic, vitamin, people, muscle, qigong, points, derm, joint, sarcomere, breath, nerve, spine, head, skin, flow, bars, dots, curve, energy, bmi, temp, grain, amino, lipid, plate, label, sport, brands, receptor, route, leaflet, dosage, grid, resist, dup, chronic, steroid, inter, trial, pain, wuxing, zang, sizhen, formula, clock, ladder, cover};
})();
if (typeof module !== "undefined") module.exports = Figures;

(() => {
  "use strict";
  const C = window.COURSE, main = document.getElementById("main");
  if (!C) { main.textContent = "课程数据没有载入，请确认 data 文件夹完整。"; return; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const lessons = new Map(C.lessons.map((l, i) => [l.code, Object.assign(l, {i})]));
  const chapters = new Map(C.chapters.map(c => [c.code, c]));
  const tasks = new Map();
  for (const l of C.lessons) l.tasks.forEach((t, i) => tasks.set(l.code + "." + (i + 1), {...t, l, n:i + 1}));

  // 浏览器禁用存储时仍可练习，只是不保留记录。
  const KEY = "prismind." + C.id + ".v1";
  const state = {done:{}, notes:{}, quiz:{}, last:"", moved:0};
  let memoryOnly = false;
  const isMap = v => v && typeof v === "object" && !Array.isArray(v);
  const read = k => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return isMap(v) ? v : {}; } catch { return {}; } };
  Object.assign(state, read(KEY));
  for (const k of ["done", "notes", "quiz"]) if (!isMap(state[k])) state[k] = {};
  if (!lessons.has(state.last)) state.last = "";
  for (const [key, r] of Object.entries(state.quiz)) {
    const t = tasks.get(key), ok = v => Array.isArray(v) && v.every(i => Number.isInteger(i) && i >= 0 && i < t.options.length);
    if (!t || !r || !ok(r.picks) || !ok(r.first) || !ok(r.last)) delete state.quiz[key];
  }
  function save(message) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); memoryOnly = false; }
    catch { memoryOnly = true; }
    const status = document.getElementById("note-status");
    if (status && message) status.textContent = memoryOnly ? "仅当前页可用" : message;
    const warning = document.getElementById("storage-note");
    if (warning) warning.hidden = !memoryOnly;
  }
  const letter = i => "ABCDE"[i], letters = ids => ids.map(letter).join("、");
  const blank = {picks:[], sent:false, first:[], last:[]};
  const record = key => state.quiz[key] || blank;
  const right = (t, picks) => t.options.every(([, good], i) => picks.includes(i) === !!good);
  const keysOf = l => l.tasks.map((t, i) => l.code + "." + (i + 1));
  function standing(l) {
    const keys = keysOf(l), sent = keys.filter(k => record(k).last.length);
    if (sent.some(k => !right(tasks.get(k), record(k).last))) return "待订正";
    return sent.length === keys.length ? "已答对" : sent.length ? `${sent.length} / ${keys.length}` : "";
  }
  const row = l => `<li><a href="#lesson/${l.code}"><b>${l.code}</b><span>${l.title}</span><span class="ok">${state.done[l.code] ? "已学" : standing(l)}</span></a></li>`;
  const crumb = (...items) => `<div class="crumb"><a href="#home">${C.title}</a>${items.map(x => `<span aria-hidden="true">/</span>${x}`).join("")}</div>`;

  function reviewList() {
    const sent = [...tasks.keys()].filter(k => record(k).last.length), wrong = sent.filter(k => !right(tasks.get(k), record(k).last));
    if (!sent.length) return "";
    return `<details class="review" ${wrong.length ? "open" : ""}><summary>点选练习　${sent.length} / ${tasks.size} 已提交${wrong.length ? `　待订正 ${wrong.length}` : ""}</summary>
      ${wrong.length ? `<ul>${wrong.map(k => { const t = tasks.get(k); return `<li><a href="#lesson/${t.l.code}/q${t.n}"><b>${t.l.code}</b> ${t.l.title}<small>第 ${t.n} 题</small></a></li>`; }).join("")}</ul>` : "<p>提交过的题都答对了。</p>"}</details>`;
  }
  function home(at) {
    const next = lessons.get(state.last) || C.lessons[0], done = C.lessons.filter(l => state.done[l.code]).length;
    return {tone:"Pine", title:"", focus:at ? "ch" + at : "", html:`<section class="cover"><div><h1>${C.title}</h1><p class="sub">${C.subtitle}</p><p>${C.intro}</p>
      <p class="facts">${C.facts}${done ? `，已学 ${done} 课` : ""}</p>
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头开始"}　${next.title}</a></div></div>
      <figure><img src="${C.cover}" width="${C.coverSize[0]}" height="${C.coverSize[1]}" alt="${esc(C.coverAlt)}"></figure></section>
      ${reviewList()}
      <p class="lead">${C.lead}</p>
      ${C.chapters.map(c => `<section class="chapter" data-tone="${c.tone}" id="ch${c.code}" tabindex="-1"><div><h2>${c.title}</h2><p class="deck">${c.deck}</p></div>
        <ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol></section>`).join("")}
      <nav class="shelf" aria-label="医谱五册"><h2>医谱五册</h2><ol>${C.shelf.map(([id, name]) => `<li><a href="${id === C.id ? "#home" : "../" + id + "/index.html"}"${id === C.id ? ' aria-current="page"' : ""}>${name}</a></li>`).join("")}</ol></nav>`};
  }

  /* 互动。图由 Figures 画，按钮只改状态；这里的选择不计分。 */
  const live = new Map();
  const button = (attrs, text, on) => `<button type="button" ${attrs} aria-pressed="${!!on}">${text}</button>`;
  function labView(b) {
    const s = live.get(b), said = [];
    const holds = w => Object.entries(w).every(([k, v]) => String(s.now[k] ?? "") === v);
    for (const c of b.ctl.filter(c => holds(c.when))) { const o = c.options.find(o => o[0] === s.now[c.key]); if (o) said.push([c.label + "：" + o[1], o[2], c.key]); }
    for (const [k, v, name, say] of b.on) if (s.now[k] === v) said.push([name, say, k]);
    const rules = b.rules.filter(([w]) => holds(w)).map(r => r[1]);
    said.sort((x, y) => (y[2] === s.at) - (x[2] === s.at));
    return `<div class="stage">${Figures[b.fn](s.now)}</div><div class="panel">
      ${b.ctl.map((c, i) => !holds(c.when) ? "" : `<fieldset class="ctl"><legend>${c.label}</legend><div>${c.options.map((o, j) => button(`data-set="${i},${j}"`, o[1], s.now[c.key] === o[0])).join("")}</div></fieldset>`).join("") +
        (b.on.length ? `<fieldset class="ctl"><legend>分层开关</legend><div>${b.on.map(([k, v, name], i) => button(`data-on="${i}"`, name, s.now[k] === v)).join("")}</div></fieldset>` : "")}
      <div class="saying" role="status">${rules.map(r => `<p class="rule">${r}</p>`).join("")}${said.slice(0, 2).map(([a, t]) => `<p><b>${a}</b>　${t}</p>`).join("")}</div>
      <p class="skipper"><button type="button" data-reset>回到起点</button></p></div>`;
  }
  const parts = v => v.split(/、/);
  function filterView(b) {
    const s = live.get(b), hit = b.rows.filter(r => b.facets.every(([, col], i) => !s.by[i] || parts(r[col]).includes(s.by[i])));
    return `<div class="wide-panel">${b.facets.map(([name, col], i) => `<fieldset class="ctl"><legend>${name}</legend><div>${button(`data-by="${i},"`, "不限", !s.by[i])}${
        [...new Set(b.rows.flatMap(r => parts(r[col])))].map(v => button(`data-by="${i},${esc(v)}"`, v, s.by[i] === v)).join("")}</div></fieldset>`).join("")}
      <p class="count" role="status">${hit.length ? `${hit.length} 项符合` : "没有同时符合的，放宽一个条件再看"}</p>
      <div class="scroll"><table class="data goods"><thead><tr>${b.cols.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${hit.map(r => `<tr>${r.slice(0, -1).map((x, i) => i ? `<td${b.facets.some(f => f[1] === i) ? ' class="key"' : ""} data-h="${b.cols[i]}">${x}</td>` : `<th scope="row">${r.at(-1) ? `<a class="ext" href="${r.at(-1)}" target="_blank" rel="noopener">${x}</a>` : x}</th>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  }
  const views = {lab:labView, filter:filterView};
  const fresh = b => b.t === "lab" ? {now:{...b.base}} : {by:[]};
  function block(b, i) {
    if (b.t === "html") return b.html;
    if (b.t === "fig") return `<figure class="true"><img src="${b.shots[0][0]}" alt="${esc(b.cap)}" loading="lazy"><figcaption>${b.cap}</figcaption></figure>`;
    live.set(b, fresh(b));
    return `<section class="lab ${b.t}" data-lab="${i}" aria-labelledby="lab${i}" tabindex="-1"><h2 id="lab${i}">${b.title}</h2>${b.say ? `<p class="say">${b.say}</p>` : ""}<div class="bench">${views[b.t](b)}</div></section>`;
  }
  function act(box, e) {
    const l = lessons.get(state.last), b = l.blocks[box.dataset.lab], s = live.get(b), at = e.target.closest("button"), d = at?.dataset;
    if (!d) return;
    let keep = [...at.attributes].find(a => a.name.startsWith("data-"));
    keep = `[${keep.name}="${CSS.escape(keep.value)}"]`;
    if (d.set) { const [i, j] = d.set.split(",").map(Number), c = b.ctl[i], o = c.options[j];
      for (const x of c.options) for (const k of Object.keys(x[3])) b.base[k] === undefined ? delete s.now[k] : s.now[k] = b.base[k];
      Object.assign(s.now, {[c.key]:o[0]}, o[3]); s.at = c.key; }
    else if (d.on !== undefined) { const [k, v] = b.on[d.on]; if (s.now[k] === v) b.base[k] === undefined || b.base[k] === v ? delete s.now[k] : s.now[k] = b.base[k]; else s.now[k] = v; s.at = k; }
    else if (d.by !== undefined) { const [i, v] = d.by.split(/,(.*)/s); s.by[i] = v; }
    else if (d.reset !== undefined) { live.set(b, fresh(b)); }
    else return;
    const y = at.getBoundingClientRect().top;
    box.querySelector(".bench").innerHTML = views[b.t](b);
    const again = box.querySelector(keep);
    if (again) { again.focus({preventScroll:true}); scrollBy(0, again.getBoundingClientRect().top - y); }
  }

  function quiz(key) {
    const t = tasks.get(key), {picks, sent, first} = record(key), wrong = [], missing = [], name = key.replace(".", "-");
    const choices = t.options.map(([text, good, reason], i) => {
      const on = picks.includes(i), status = !sent ? "" : on ? good ? "right" : "wrong" : good ? "missed" : "";
      if (status === "wrong") wrong.push(i);
      if (status === "missed") missing.push(i);
      const word = {right:"选对", wrong:"误选", missed:t.many ? "漏选" : "正确项"}[status];
      return `<label class="answer ${status}"><input type="${t.many ? "checkbox" : "radio"}" name="${name}" value="${i}" ${on ? "checked" : ""} ${sent ? "disabled" : ""}>
        <span><b>${letter(i)}.</b> ${word ? `<strong>${word}</strong> ` : ""}${esc(text)}${sent ? `<small>${esc(reason)}</small>` : ""}</span></label>`;
    }).join("");
    const result = [wrong.length ? "误选 " + letters(wrong) : "", missing.length ? (t.many ? "漏选 " : "正确项 ") + letters(missing) : ""].filter(Boolean).join("，");
    const before = first.length && (!sent || letters(first) !== letters(picks)) ? "初选 " + letters(first) : "";
    return `<h2 id="${name}-t">第 ${t.n} 题<small>${t.many ? "多选" : "单选"}${before ? "　" + before : ""}</small></h2>
      <p id="${name}-p" class="prompt">${esc(t.prompt)}</p>
      <div class="options" role="group" aria-labelledby="${name}-t ${name}-p">${choices}</div>
      <div class="verdict" role="status">${sent ? result || (t.many ? "全部选对" : "选对了") : ""}</div>
      <div class="quiz-actions">${sent ? "<button type=\"button\" data-retry>重新选择</button>" : "<button type=\"button\" data-submit>提交判断</button>"}</div>`;
  }
  const quizCard = key => `<section class="quiz" id="q${key.split(".")[1]}" data-key="${key}" aria-labelledby="${key.replace(".", "-")}-t" tabindex="-1">${quiz(key)}</section>`;
  const addressOf = code => { const [p, c] = code.includes("/") ? code.split("/") : [C.id, code]; return p === C.id ? "#lesson/" + c : `../${p}/index.html#lesson/${c}`; };

  function lesson(code, sub) {
    const l = lessons.get(code), c = chapters.get(l.chapter), prev = C.lessons[l.i - 1], next = C.lessons[l.i + 1];
    if (state.last !== code) { state.last = code; save(); }
    live.clear();
    const at = C.shelf.findIndex(x => x[0] === C.id), after = C.shelf[at + 1];
    return {tone:c.tone, title:l.title, focus:/^lab\d*$/.test(sub || "") ? sub === "lab" ? "lab" + l.blocks.findIndex(b => views[b.t]) : sub : /^(q\d|try)$/.test(sub || "") ? sub : "", html:`${crumb(`<a href="#chapter/${c.code}">${c.title}</a>`)}
      <div class="study"><article class="read"><p class="no">${l.code}${l.kind ? `<span>${l.kind}</span>` : ""}</p><h1>${l.title}</h1>
      <p class="scene">${l.scene}</p>
      <p class="lookfor"><b>看一看</b>${l.look}</p>
      ${l.blocks.map(block).join("")}${keysOf(l).map(quizCard).join("")}
      <p class="onward"><b>下一步</b><a href="${addressOf(l.next[0])}">${l.next[1]}</a></p>
      ${l.sources.length ? `<section class="src"><h3>资料</h3><ul>${l.sources.map(([t, by, url]) => `<li><a class="ext" href="${url}" target="_blank" rel="noopener">${t}</a><small>${by}</small></li>`).join("")}</ul></section>` : ""}
      <details class="journal"><summary>个人笔记 · 可选${state.notes[code] ? "（已记录）" : ""}</summary>
        <label for="note">本课笔记</label><span id="note-status" role="status"></span>
        <textarea id="note" data-note="${code}" placeholder="只保存在当前浏览器，不计分">${esc(state.notes[code] || "")}</textarea></details>
      <p class="finish"><button class="mark" type="button" aria-pressed="${!!state.done[code]}" data-done="${code}">${state.done[code] ? "已学完" : "标记学完"}</button></p>
      <div class="pager">${prev ? `<a href="#lesson/${prev.code}">← ${prev.title}</a>` : '<a href="#home">← 目录</a>'}${
        next ? `<a href="#lesson/${next.code}">${next.title} →</a>` : after ? `<a href="../${after[0]}/index.html">下一册 ${after[1]} →</a>` : '<a href="#home">回到目录 →</a>'}</div></article>
      <aside class="rail"><h2>${c.title}</h2><ol>${c.lessons.map(x => lessons.get(x)).map(x => `<li><a href="#lesson/${x.code}"${x === l ? ' aria-current="page"' : ""}>${x.code} ${x.title}</a></li>`).join("")}</ol></aside></div>`};
  }

  function jump(id) {
    const node = document.getElementById(id);
    if (!node) return;
    (node.closest(".lab") || node).focus({preventScroll:true});
    node.scrollIntoView({block:"start"});
  }
  function grade(card, retry) {
    const key = card.dataset.key, r = record(key);
    if (!retry && !r.picks.length) {
      card.querySelector(".verdict").textContent = "请先选择答案。";
      card.querySelector("input").focus();
      return;
    }
    state.quiz[key] = retry ? {...r, picks:[], sent:false} : {...r, sent:true, first:r.first.length ? r.first : r.picks, last:r.picks};
    save();
    card.innerHTML = quiz(key);
    jump(card.id);
  }
  function resolve(hash) {
    const [kind, id, sub] = hash.replace(/^#/, "").split("/");
    if (kind === "lesson" && lessons.has(id)) return lesson(id, sub);
    if (kind === "chapter" && chapters.has(id)) return home(id);
    return home();
  }
  let ready = false, typing = null;
  const flush = () => { if (typing) { clearTimeout(typing); typing = null; save(); } };
  function render() {
    if (location.hash === "#main") { main.focus(); return; }
    flush();
    const page = resolve(location.hash);
    main.innerHTML = `<p id="storage-note" role="status" ${memoryOnly ? "" : "hidden"}>浏览器未能保存记录，刷新或离开页面后可能丢失。</p>` + page.html;
    document.body.dataset.tone = page.tone;
    document.title = (page.title ? page.title + " · " : "") + C.title + " · " + C.spectrum;
    const now = /^#(home)?$/.test(location.hash) ? "home" : "";
    for (const a of document.querySelectorAll("nav a")) {
      if (a.closest(".shelf")) continue;
      a.getAttribute("href") === "#" + now ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
    }
    if (page.focus && document.getElementById(page.focus)) jump(page.focus);
    else if (ready) { scrollTo(0, 0); main.focus({preventScroll:true}); }
    ready = true;
  }
  main.addEventListener("input", e => {
    const k = e.target.dataset?.note;
    if (!k) return;
    if (e.target.value.trim()) state.notes[k] = e.target.value; else delete state.notes[k];
    clearTimeout(typing);
    typing = setTimeout(() => {
      typing = null;
      save("笔记已保存");
      main.querySelector(".journal summary").textContent = "个人笔记 · 可选" + (state.notes[k] ? "（已记录）" : "");
    }, 700);
  });
  main.addEventListener("change", e => {
    const card = e.target.closest(".quiz");
    if (!card) return;
    const key = card.dataset.key;
    state.quiz[key] = {...record(key), picks:[...card.querySelectorAll("input:checked")].map(x => Number(x.value))};
    card.querySelector(".verdict").textContent = "";
    save();
  });
  document.addEventListener("click", e => {
    const at = s => e.target.closest?.(s), lab = at("[data-lab]"), answer = at("[data-submit],[data-retry]"), mark = at("[data-done]");
    if (lab) act(lab, e);
    else if (answer) grade(answer.closest(".quiz"), answer.hasAttribute("data-retry"));
    else if (mark) {
      const code = mark.dataset.done;
      if (state.done[code]) delete state.done[code]; else state.done[code] = 1;
      mark.setAttribute("aria-pressed", !!state.done[code]);
      mark.textContent = state.done[code] ? "已学完" : "标记学完";
      save();
    }
  });
  addEventListener("hashchange", render);
  addEventListener("pagehide", flush);
  render();
})();
