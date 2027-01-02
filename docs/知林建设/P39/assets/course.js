/* 美谱的原创图示。每个函数读一组状态，返回一段 SVG 文本。
   浏览器里用来互动，Node 里用来导出网页讲义的静态图，两边画的是同一张图。 */
const Figures = (() => {
  "use strict";
  let serial = 0;
  const uid = k => k + (++serial);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => "#" + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
  const dark = (c, t) => mix(c, "#1d1512", t), pale = (c, t) => mix(c, "#ffffff", t);
  const lstar = h => {
    const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    const y = .2126 * r + .7152 * g + .0722 * b;
    return Math.round(y > .008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y);
  };
  const SKIN = {a:"#f2d3ba", b:"#dfae86", c:"#b67f55", d:"#7c4c33"};
  const BACK = "#ece8e0", INK = "#2d2a27", MARK = "#b3261e", FONT = 'font-family="SimHei,Microsoft YaHei,sans-serif"';
  const svg = (w, h, body, back = BACK) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img"><rect width="${w}" height="${h}" fill="${back}"/>${body}</svg>`;
  const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" ${FONT} font-size="${o.size || 15}" fill="${o.fill || INK}" text-anchor="${o.at || "middle"}"${o.bold ? ' font-weight="700"' : ""}>${s}</text>`;
  const gray = body => { const f = uid("f"); return `<defs><filter id="${f}" color-interpolation-filters="linearRGB"><feColorMatrix type="saturate" values="0"/></filter></defs><g filter="url(#${f})">${body}</g>`; };
  const soft = (n = 6) => { const f = uid("b"); return [`<filter id="${f}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${n}"/></filter>`, `filter="url(#${f})"`]; };

  /* ---------- 头像 ---------- */
  const FACE = "M138 172C135 106 167 72 210 72S285 106 282 172C282 206 279 234 268 259C256 289 232 313 210 313S164 289 152 259C141 234 138 206 138 172Z";
  const SIDE = "M252 92C270 104 279 126 281 150C282 160 279 166 282 174C289 192 303 213 307 226C309 236 300 241 290 242C288 248 292 252 297 257C299 262 293 265 290 267C296 271 296 278 290 281C285 285 287 290 289 297C290 309 279 316 262 314C240 312 212 300 198 276C180 268 150 262 128 232C106 200 101 160 110 128C122 88 164 68 204 70C226 71 241 81 252 92Z";
  const HAIR = {
    crop:{front:"M136 176C130 104 160 62 210 62S290 104 284 176C281 150 276 132 266 118C250 102 236 98 210 98S170 102 154 118C144 132 139 150 136 176Z",
      side:"M254 94C262 100 268 108 272 118C262 116 250 118 240 126C226 136 212 142 204 168L200 200L178 200C172 214 166 226 156 236C142 246 128 240 120 224C100 192 98 154 108 124C122 82 166 62 206 64C228 65 244 80 254 94Z"},
    part:{front:"M134 182C122 104 152 52 208 48C264 46 300 92 286 182C284 158 280 142 272 128C250 126 216 116 190 92C182 110 160 124 148 130C140 146 137 160 134 182Z",
      side:"M262 96C276 92 284 104 276 122C262 118 246 122 234 132C218 144 208 156 204 176L200 206L178 206C174 222 166 234 156 242C140 250 124 242 116 226C94 192 92 148 104 116C120 72 168 48 212 52C238 54 256 76 262 96Z"},
    fringe:{front:"M132 196C118 108 150 50 210 48S302 108 288 196C286 176 284 166 280 156C262 166 240 158 226 160C206 164 176 156 142 158C136 170 134 182 132 196Z",
      side:"M268 96C286 110 292 132 288 154C276 158 262 156 250 152C236 156 222 160 212 176L204 210L178 212C174 226 166 238 154 246C138 252 122 244 114 228C92 192 90 146 104 114C120 70 168 46 214 50C242 54 260 78 268 96Z"},
    curl:{blobs:[[140,120,30],[154,86,32],[186,62,33],[224,58,33],[258,76,32],[280,112,30],[130,156,22],[290,152,22],[176,100,22],[212,92,24],[246,102,22]],
      sideBlobs:[[120,160,32],[116,200,26],[126,118,34],[156,84,36],[196,68,36],[236,78,32],[258,104,24],[146,226,26],[150,180,30],[170,130,40],[206,106,30],[168,216,18]]},
    long:{back:"M126 330C112 250 110 176 118 128C128 72 166 44 210 44S292 72 302 128C310 176 308 250 294 330C282 346 262 348 250 340L170 340C158 348 138 346 126 330Z",
      front:"M132 206C122 110 152 52 210 50S298 110 288 206C284 170 276 146 262 126C240 118 222 104 212 88C200 108 176 122 158 128C144 148 136 172 132 206Z",
      side:"M262 98C272 98 278 108 274 122C256 124 236 134 222 152C208 176 214 232 210 262C206 296 204 322 198 348C174 356 140 352 120 338C104 290 92 220 96 160C100 92 150 46 210 52C238 56 254 78 262 98Z"},
    bob:{back:"M116 268C104 220 108 176 116 132C126 74 164 44 210 44S294 74 304 132C312 176 316 220 304 268C290 280 272 278 262 270H158C148 278 130 280 116 268Z",
      front:"M130 214C120 112 152 52 210 50S300 112 290 214C286 176 278 150 264 128C244 122 226 110 216 92C202 112 176 124 158 130C144 148 136 178 130 214Z",
      side:"M262 96C274 94 282 106 276 122C258 124 240 134 226 152C212 176 214 226 208 262C180 272 134 270 110 254C92 200 88 140 104 108C122 68 168 46 212 52C240 56 256 76 262 96Z"},
    bun:{bun:[210, 40, 30], sideBun:[124, 84, 32], front:"M136 178C128 104 158 58 210 58S292 104 284 178C280 150 274 132 264 118C246 104 230 100 210 100S174 104 156 118C146 132 140 150 136 178Z",
      side:"M254 92C264 98 270 108 273 120C258 116 242 124 230 134C216 148 208 160 204 178L198 204L178 204C168 220 156 226 142 226C124 220 110 204 106 180C96 140 106 104 134 82C172 54 228 58 254 92Z"},
  };
  function hairFront(k, c) {
    const h = HAIR[k] || HAIR.crop, hi = pale(c, .13);
    if (h.blobs) return h.blobs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("") +
      h.blobs.slice(0, 6).map(([x, y, r]) => `<path d="M${x - r * .5} ${y + r * .1}a${r * .55} ${r * .55} 0 0 1 ${r} 0" fill="none" stroke="${hi}" stroke-width="2.4" stroke-linecap="round"/>`).join("");
    return (h.bun ? `<circle cx="${h.bun[0]}" cy="${h.bun[1]}" r="${h.bun[2]}" fill="${c}"/>` : "") + `<path d="${h.front}" fill="${c}"/>` +
      (k === "crop" ? "" : `<path d="M168 82C182 68 200 62 222 62" fill="none" stroke="${hi}" stroke-width="5" stroke-linecap="round" opacity=".7"/>`);
  }
  function hairSide(k, c) {
    const h = HAIR[k] || HAIR.crop;
    if (h.sideBlobs) return h.sideBlobs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("") +
      h.sideBlobs.slice(2, 7).map(([x, y, r]) => `<path d="M${x - r * .5} ${y}a${r * .55} ${r * .55} 0 0 1 ${r} 0" fill="none" stroke="${pale(c, .13)}" stroke-width="2.4" stroke-linecap="round"/>`).join("");
    return (h.sideBun ? `<circle cx="${h.sideBun[0]}" cy="${h.sideBun[1]}" r="${h.sideBun[2]}" fill="${c}"/>` : "") + `<path d="${h.side}" fill="${c}"/>`;
  }
  const LIPS = {bare:null, balm:null, rose:"#b0606a", berry:"#7d2b3f", red:"#b3262c", brown:"#8a4a3c", nude:"#b57a66"};
  function head(s = {}) {
    const skin = SKIN[s.skin] || SKIN.b, hair = s.hc || (s.skin === "d" ? "#1d1917" : "#2f2622"), side = s.view === "side";
    const sh = dark(skin, .26), deep = dark(skin, .42), coat = s.coat || "#3c4a5c", light = s.light || "front";
    const out = [], defs = [], [fb, useB] = soft(7), [fs, useS] = soft(3);
    defs.push(fb, fs);
    const clip = uid("c"), P = side ? SIDE : FACE;
    defs.push(`<clipPath id="${clip}"><path d="${P}"/></clipPath>`);
    const body = side ? "M70 460C72 410 104 388 142 372C150 350 150 320 146 246L232 300C232 330 236 352 250 368C286 384 306 412 310 460Z"
      : "M40 460C46 410 98 390 152 376C170 371 178 358 178 322L176 264H244L242 322C242 358 250 371 268 376C322 390 374 410 380 460Z";
    const cloth = side ? "M58 460C60 410 96 386 140 370C156 396 214 400 250 368C292 384 314 412 318 460Z"
      : "M28 460C34 406 92 386 150 372C158 400 184 424 210 430C236 424 262 400 270 372C328 386 386 406 392 460Z";
    if (!side && HAIR[s.hair]?.back) out.push(`<path d="${HAIR[s.hair].back}" fill="${dark(hair, .25)}"/>`);
    out.push(`<path d="${body}" fill="${dark(skin, .1)}"/>`);
    if (!side) out.push(`<path d="M177 290H243L242 344C228 356 192 356 178 344Z" fill="${sh}" opacity=".75"/>`);
    else out.push(`<path d="M196 274C214 300 236 310 246 312L236 334C214 326 196 312 184 290Z" fill="${sh}" opacity=".7"/>`);
    out.push(`<path d="${cloth}" fill="${coat}"/>`);
    if (!side) out.push(`<path d="M150 372C164 404 190 424 210 430L196 446C172 436 148 408 138 378Z" fill="${s.collar || "#f4f1ea"}"/><path d="M270 372C256 404 230 424 210 430L224 446C248 436 272 408 282 378Z" fill="${s.collar || "#f4f1ea"}"/>`);
    else out.push(`<path d="M140 370C160 396 214 400 250 366L256 380C222 412 160 410 130 382Z" fill="${s.collar || "#f4f1ea"}"/>`);
    if (!side) out.push(`<path d="M138 178C124 170 118 186 124 206C128 222 136 232 144 228Z" fill="${dark(skin, .12)}"/><path d="M282 178C296 170 302 186 296 206C292 222 284 232 276 228Z" fill="${dark(skin, .12)}"/>`);
    out.push(`<path d="${P}" fill="${skin}"/>`);

    // 以下都限制在脸的轮廓里
    const g = [], E = side ? [] : [[178, 190], [242, 190]];
    const marks = (s.marks || "").split("+");
    const cover = {none:0, sheer:.45, full:.94}[s.base || "none"];
    if (!side) {
      const red = mix(skin, "#c23b32", .42), brown = mix(skin, "#5b2e1c", .5);
      if (marks.includes("freckle")) g.push([[160,216],[168,224],[176,214],[152,226],[184,226],[236,226],[246,216],[254,226],[262,216],[268,228],[244,230],[166,234],[212,206],[206,218]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="${brown}"/>`).join(""));
      if (marks.includes("red")) g.push(`<ellipse cx="192" cy="238" rx="12" ry="8" fill="${red}" ${useS}/><ellipse cx="229" cy="238" rx="12" ry="8" fill="${red}" ${useS}/>`);
      if (marks.includes("spot")) g.push(`<circle cx="250" cy="252" r="5" fill="${brown}"/><circle cx="164" cy="132" r="4" fill="${red}"/>`);
      if (marks.includes("under")) g.push(E.map(([x, y]) => `<path d="M${x - 17} ${y + 9}C${x - 8} ${y + 20} ${x + 8} ${y + 20} ${x + 17} ${y + 9}C${x + 8} ${y + 14} ${x - 8} ${y + 14} ${x - 17} ${y + 9}Z" fill="${mix(skin, "#4b4560", .5)}" ${useS}/>`).join(""));
      if (marks.includes("stubble")) g.push(`<path d="M150 246C158 292 186 316 210 316S262 292 270 246C258 262 246 262 238 256C228 250 192 250 182 256C174 262 162 262 150 246Z" fill="${mix(skin, "#4a5a66", .42)}" opacity=".8" ${useS}/>`);
      if (cover) g.push(`<path d="${FACE}" fill="${skin}" opacity="${cover}"/>`);
      if (s.conceal === "1") {
        if (marks.includes("red")) g.push(`<ellipse cx="192" cy="238" rx="14" ry="10" fill="${skin}" ${useS}/><ellipse cx="229" cy="238" rx="14" ry="10" fill="${skin}" ${useS}/>`);
        if (marks.includes("spot")) g.push(`<circle cx="250" cy="252" r="8" fill="${skin}"/><circle cx="164" cy="132" r="7" fill="${skin}"/>`);
        if (marks.includes("under")) g.push(E.map(([x, y]) => `<ellipse cx="${x + (x < 210 ? 8 : -8)}" cy="${y + 14}" rx="12" ry="6" fill="${skin}" opacity=".85" ${useS}/>`).join(""));
        if (marks.includes("stubble")) g.push(`<path d="M150 250C158 292 186 316 210 316S262 292 270 250C240 268 180 268 150 250Z" fill="${mix(skin, "#e08a5a", .18)}" opacity=".72" ${useS}/>`);
      }
      if (s.cast === "1") g.push(`<path d="${FACE}" fill="#eef0f4" opacity=".34"/>`);
      // 光
      if (light === "left") g.push(`<path d="M214 72C300 72 300 320 210 320C224 290 220 262 222 246C214 226 218 196 214 176C208 140 208 100 214 72Z" fill="${deep}" opacity=".5" ${useB}/><path d="M212 196L230 240L212 244Z" fill="${deep}" opacity=".5" ${useS}/>`);
      if (light === "top") g.push(E.map(([x, y]) => `<ellipse cx="${x}" cy="${y - 2}" rx="25" ry="15" fill="${deep}" opacity=".58" ${useB}/>`).join("") + `<path d="M192 242H228L220 262H200Z" fill="${deep}" opacity=".6" ${useS}/><path d="M194 284H226L218 296H202Z" fill="${deep}" opacity=".5" ${useS}/><path d="M146 222C156 250 164 270 176 286C160 276 146 252 140 226Z" fill="${deep}" opacity=".5" ${useB}/><path d="M274 222C264 250 256 270 244 286C260 276 274 252 280 226Z" fill="${deep}" opacity=".5" ${useB}/>`);
      if (light === "front") g.push(`<path d="M138 172C142 230 150 262 176 296C150 276 138 220 134 172Z" fill="${sh}" opacity=".6" ${useB}/><path d="M282 172C278 230 270 262 244 296C270 276 282 220 286 172Z" fill="${sh}" opacity=".6" ${useB}/><path d="M198 243H222L216 252H204Z" fill="${sh}" opacity=".5" ${useS}/>`);
      // 颊、修容、高光
      const bl = s.bc || "#c2504c", at = {high:[[160, 214], [260, 214]], center:[[172, 232], [248, 232]]}[s.blush];
      if (at) g.push(at.map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="21" ry="${s.blush === "high" ? 11 : 15}" fill="${bl}" opacity="${s.skin === "d" ? .55 : .42}" ${useB}${s.blush === "high" ? ` transform="rotate(${x < 210 ? -24 : 24} ${x} ${y})"` : ""}/>`).join(""));
      if (s.contour === "1") g.push(`<path d="M140 226C156 232 168 240 178 254C164 256 150 250 142 240Z" fill="${deep}" opacity=".5" ${useS}/><path d="M280 226C264 232 252 240 242 254C256 256 270 250 278 240Z" fill="${deep}" opacity=".5" ${useS}/>`);
      if (s.hi === "1") g.push(`<ellipse cx="158" cy="208" rx="13" ry="5" fill="#fff6e6" opacity=".85" transform="rotate(-24 158 208)" ${useS}/><ellipse cx="262" cy="208" rx="13" ry="5" fill="#fff6e6" opacity=".85" transform="rotate(24 262 208)" ${useS}/>`);
      const shine = {dew:.75, satin:.36, matte:0}[s.finish || "satin"];
      if (shine) g.push(`<ellipse cx="206" cy="128" rx="32" ry="15" fill="#fff" opacity="${shine * .6}" ${useB}/><path d="M206 184C204 204 204 218 207 230L213 230C214 214 213 200 212 184Z" fill="#fff" opacity="${shine * .8}" ${useS}/><ellipse cx="210" cy="298" rx="12" ry="6" fill="#fff" opacity="${shine * .5}" ${useS}/>`);
      if (s.powder === "1") g.push(`<ellipse cx="206" cy="130" rx="36" ry="20" fill="${skin}" opacity=".85" ${useB}/><ellipse cx="209" cy="218" rx="16" ry="24" fill="${skin}" opacity=".7" ${useB}/>`);
    } else {
      if (light === "left") g.push(`<path d="M100 60H212C196 120 214 180 206 240C204 290 220 330 220 330H90Z" fill="${deep}" opacity=".52" ${useB}/>`);
      if (light === "top") g.push(`<ellipse cx="262" cy="186" rx="24" ry="13" fill="${deep}" opacity=".6" ${useB}/><path d="M276 242H296L286 256H272Z" fill="${deep}" opacity=".6" ${useS}/><path d="M198 272C220 300 250 314 280 314L262 300C240 292 222 282 210 262Z" fill="${deep}" opacity=".6" ${useB}/>`);
      if (light === "front") g.push(`<path d="M198 276C214 300 240 312 262 314C244 300 220 288 208 262Z" fill="${sh}" opacity=".7" ${useS}/>`);
    }
    out.push(`<g clip-path="url(#${clip})">${g.join("")}</g>`);

    // 五官
    const browTone = s.brow === "fill" ? dark(hair, .1) : mix(hair, skin, s.brow === "gap" ? .2 : .28);
    const beard = s.beard;
    if (!side) {
      if (beard === "full") out.push(`<path d="M144 214C146 284 176 324 210 324S274 284 276 214C270 240 258 250 244 250C232 246 222 250 210 250S188 246 176 250C162 250 150 240 144 214ZM186 262C196 256 224 256 234 262C230 278 220 288 210 288S190 278 186 262Z" fill-rule="evenodd" fill="${hair}"/>`);
      if (beard === "short") out.push(`<path clip-path="url(#${clip})" d="M146 226C148 286 178 320 210 320S272 286 274 226C268 246 254 252 244 252C232 248 222 252 210 252S188 248 176 252C166 252 152 246 146 226ZM185 262C196 257 224 257 235 262C230 280 220 290 210 290S190 280 185 262Z" fill-rule="evenodd" fill="${hair}" opacity=".5"/>`);
      if (beard === "chin") out.push(`<path d="M186 252C196 247 224 247 234 252L236 261C226 255 194 255 184 261ZM188 288C196 296 224 296 232 288C232 308 222 320 210 320S188 308 188 288Z" fill="${hair}"/>`);
      const brow = (m) => {
        const f = x => m ? 420 - x : x;
        const gap = s.brow === "gap";
        const d = `M${f(155)} 173C${f(165)} 163 ${f(184)} 161 ${f(198)} 167L${f(198)} 174C${f(184)} 168 ${f(168)} 169 ${f(157)} 177Z`;
        return `<path d="${d}" fill="${browTone}" ${gap ? 'opacity=".95"' : ""}/>` + (gap ? `<path d="M${f(170)} 160L${f(175)} 176M${f(184)} 158L${f(187)} 176" stroke="${skin}" stroke-width="3.6"/>` : "") +
          (s.brow === "fill" ? `<path d="M${f(155)} 174C${f(150)} 177 ${f(147)} 180 ${f(145)} 183C${f(150)} 180 ${f(155)} 178 ${f(160)} 176Z" fill="${browTone}"/>` : "");
      };
      out.push(brow(false) + brow(true));
      for (const [x, y] of E) {
        const m = x > 210 ? -1 : 1, X = v => x + m * v;
        if (s.eye === "shade") out.push(`<path d="M${X(-22)} ${y - 2}C${X(-14)} ${y - 18} ${X(8)} ${y - 18} ${X(18)} ${y}C${X(6)} ${y - 9} ${X(-10)} ${y - 9} ${X(-22)} ${y - 2}Z" fill="#7a4a34" opacity=".62" ${useS}/>`);
        out.push(`<path d="M${X(-18)} ${y + 1}C${X(-9)} ${y - 10} ${X(9)} ${y - 10} ${X(18)} ${y + 2}C${X(8)} ${y + 9} ${X(-8)} ${y + 9} ${X(-18)} ${y + 1}Z" fill="#f8f5ef"/><circle cx="${x}" cy="${y}" r="7.6" fill="${s.skin === "a" ? "#5b4330" : "#3a281e"}"/><circle cx="${x}" cy="${y}" r="3.4" fill="#120d0b"/><circle cx="${x + 2.6}" cy="${y - 3}" r="1.7" fill="#fff"/>
          <path d="M${X(-19)} ${y + 1}C${X(-9)} ${y - 11} ${X(9)} ${y - 11} ${X(18)} ${y + 1}" fill="none" stroke="${dark(hair, .2)}" stroke-width="${s.eye === "line" ? 4.4 : 2.4}" stroke-linecap="round"/><path d="M${X(-16)} ${y - 9}C${X(-7)} ${y - 17} ${X(8)} ${y - 16} ${X(16)} ${y - 8}" fill="none" stroke="${deep}" stroke-width="1.4" opacity=".7"/>` +
          (s.eye === "line" ? `<path d="M${X(-12)} ${y - 5}L${X(-25)} ${y - 4}L${X(-18)} ${y + 2}Z" fill="${dark(hair, .2)}"/>` : ""));
      }
      out.push(`<path d="M197 236C200 244 205 242 210 245C215 242 220 244 223 236" fill="none" stroke="${deep}" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><path d="M194 232C191 236 193 242 198 241M226 232C229 236 227 242 222 241" fill="none" stroke="${deep}" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`);
      const lipBase = mix(skin, "#9a3f3f", s.skin === "d" ? .36 : .42), lc = LIPS[s.lip] || lipBase;
      const edge = ["line", "matte"].includes(s.lipedge) ? `stroke="${dark(lc, .25)}" stroke-width="1.8"` : "";
      const blur = s.lipedge === "soft" ? useS.replace(/#\w+/, "#" + fs.match(/id="(\w+)"/)[1]) : "";
      const low = "M186 268C196 271 224 271 234 268C228 281 219 286 210 286S192 281 186 268Z", up = "M186 268C194 262 203 258 210 262C217 258 226 262 234 268C226 270 216 268 210 269C204 268 194 270 186 268Z";
      if (blur) out.push(`<path d="${low}" fill="${lipBase}"/><path d="${up}" fill="${dark(lipBase, .14)}"/><ellipse cx="210" cy="271" rx="17" ry="8" fill="${lc}" ${blur}/>`);
      else out.push(`<path d="${low}" fill="${lc}" ${edge}/><path d="${up}" fill="${dark(lc, .16)}" ${edge}/>`);
      out.push(`<path d="M186 268C196 271 204 268 210 270C216 268 224 271 234 268" fill="none" stroke="${dark(lc, .45)}" stroke-width="1.5"/>`);
      if (s.lip === "balm" || s.lipedge === "gloss") out.push(`<path d="M200 276C206 279 214 279 220 276" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".85"/>`);
    } else {
      if (beard === "full") out.push(`<path d="M196 226C204 262 226 260 246 256C262 250 276 250 286 248L292 256C280 258 274 262 270 266C276 274 282 282 288 284C290 306 284 320 262 320C236 318 208 304 194 276Z" fill="${hair}"/>`);
      if (beard === "short") out.push(`<path d="M196 232C206 262 226 262 246 258C262 252 276 250 286 249L290 256C280 258 274 262 270 266C276 276 282 282 287 285C290 306 282 318 262 316C238 314 210 302 196 276Z" fill="${hair}" opacity=".5"/>`);
      if (beard === "chin") out.push(`<path d="M272 250L290 247L295 255L274 259ZM268 286C276 290 284 290 287 288C290 306 282 318 264 317C258 306 260 294 268 286Z" fill="${hair}"/>`);
      out.push(`<path d="M248 166C258 156 272 156 281 162L280 168C270 164 260 166 250 173Z" fill="${browTone}"/><path d="M256 190C262 180 272 178 277 183C277 190 274 196 269 197C264 196 260 194 256 190Z" fill="#f8f5ef"/><path d="M269 181C274 180 277 183 277 188C276 193 273 196 270 196C267 191 267 186 269 181Z" fill="#33231b"/><path d="M254 191C261 179 272 177 279 182" fill="none" stroke="${dark(hair, .2)}" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M284 240C279 240 276 235 279 230" fill="none" stroke="${deep}" stroke-width="2" stroke-linecap="round"/><path d="M297 258C290 262 280 262 274 264C282 266 290 267 290 267C296 271 295 278 289 281C283 280 277 272 274 264" fill="${mix(skin, "#9a3f3f", .4)}"/>
        <path d="M178 176C166 170 158 184 164 204C168 220 178 230 186 224C192 214 192 184 178 176Z" fill="${dark(skin, .12)}"/><path d="M178 184C170 184 168 196 174 206" fill="none" stroke="${deep}" stroke-width="2" stroke-linecap="round"/>`);
    }
    out.push(side ? hairSide(s.hair, hair) : hairFront(s.hair, hair));
    if (side && !["long", "bob"].includes(s.hair)) out.push(`<path d="M178 176C166 170 158 184 164 204C168 220 178 230 186 224C192 214 192 184 178 176Z" fill="${dark(skin, .12)}"/><path d="M178 184C170 184 168 196 174 206" fill="none" stroke="${deep}" stroke-width="2" stroke-linecap="round"/>`);
    if (s.glasses && s.glasses !== "none") {
      const thick = s.glasses === "thick", c = thick ? "#1e1a18" : s.glasses === "round" ? "#4a3626" : "#7d6a4a", w = thick ? 7 : s.glasses === "round" ? 3.4 : 2.2;
      out.push(side ? `<path d="M250 180H284V202C276 210 258 210 252 200Z" fill="#fff" fill-opacity=".14" stroke="${c}" stroke-width="${w}"/><path d="M250 184L180 182" stroke="${c}" stroke-width="${thick ? 6 : 2.4}"/>`
        : !thick ? `<g fill="#fff" fill-opacity=".12" stroke="${c}" stroke-width="${w}">${s.glasses === "round" ? '<circle cx="177" cy="194" r="25"/><circle cx="243" cy="194" r="25"/>' : '<rect x="150" y="176" width="54" height="36" rx="13"/><rect x="216" y="176" width="54" height="36" rx="13"/>'}</g><path d="M204 190C208 186 212 186 216 190M150 188L138 184M270 188L282 184" stroke="${c}" stroke-width="${w}" fill="none"/>`
        : `<g fill="#fff" fill-opacity=".12" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"><path d="M149 174H204L201 204C196 214 160 214 154 204Z"/><path d="M271 174H216L219 204C224 214 260 214 266 204Z"/></g><path d="M204 182H216M149 180L138 180M271 180L282 180" stroke="${c}" stroke-width="${w}" fill="none"/>`);
    }
    if (s.guide === "thirds" && !side) out.push([98, 170, 242, 313].map(y => `<path d="M112 ${y}H308" stroke="${MARK}" stroke-width="1.6" stroke-dasharray="6 5"/>`).join("") + [["上", 138], ["中", 210], ["下", 282]].map(([t, y]) => txt(326, y, t, {fill:MARK, bold:1})).join(""));
    if (s.guide === "fifths" && !side) out.push([138, 160, 196, 224, 260, 282].map(x => `<path d="M${x} 116V300" stroke="${MARK}" stroke-width="1.6" stroke-dasharray="6 5"/>`).join("") + txt(210, 345, "两眼之间与眼宽相近，只是常见的起稿比例", {fill:MARK, size:13}));
    if (s.guide === "bones") out.push((side ? [[281, 152, "眉骨"], [240, 212, "颧骨"], [200, 274, "下颌角"], [282, 306, "颏"]] : [[168, 158, "眉骨"], [156, 212, "颧骨"], [156, 262, "下颌角"], [210, 305, "颏"]]).map(([x, y, t], i) => `<circle cx="${x}" cy="${y}" r="5" fill="${MARK}"/><path d="M${x} ${y}L${side ? 330 : 92} ${y}" stroke="${MARK}" stroke-width="1.3"/>${txt(side ? 336 : 86, y + 5, t, {at:side ? "start" : "end", fill:MARK})}`).join(""));
    if (s.line === "1") {
      const h = HAIR[s.hair] || HAIR.crop, outline = side ? h.side : h.back || h.front;
      out.push((outline ? `<path d="${outline}" fill="none" stroke="${MARK}" stroke-width="2.6"/>` : (side ? h.sideBlobs : h.blobs).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${MARK}" stroke-width="1.6"/>`).join("")) +
        `<path d="${side ? "M58 460C60 410 96 386 140 370M318 460C314 412 292 384 250 368" : "M28 460C34 406 92 386 150 372M392 460C386 406 328 386 270 372"}" fill="none" stroke="${MARK}" stroke-width="2.6"/>` +
        (side ? "" : `<path d="M28 440H392" stroke="${MARK}" stroke-width="1.3" stroke-dasharray="5 5"/><path d="M${({crop:136, part:128, fringe:128, curl:108, long:116, bob:108, bun:136})[s.hair] || 136} 120H${({crop:284, part:290, fringe:292, curl:312, long:304, bob:312, bun:284})[s.hair] || 284}" stroke="${MARK}" stroke-width="1.3" stroke-dasharray="5 5"/>${txt(210, 452, "肩宽", {fill:MARK, size:13})}${txt(210, 24, "虚线比较头发外缘与肩宽", {fill:MARK, size:13})}`));
    }
    const temp = {warm:["#ff9d3c", .17], cool:["#7fb2ff", .17]}[s.temp];
    if (temp) out.push(`<rect width="420" height="460" fill="${temp[0]}" opacity="${temp[1]}"/>`);
    const arrow = {left:`<path d="M20 120L74 150" stroke="#c98a1b" stroke-width="3"/><circle cx="18" cy="118" r="11" fill="#f2b33d"/>`, top:`<circle cx="372" cy="26" r="11" fill="#f2b33d"/><path d="M372 42V76" stroke="#c98a1b" stroke-width="3"/>`, front:`<circle cx="372" cy="26" r="11" fill="#f2b33d"/>`}[light];
    let all = `<defs>${defs.join("")}</defs>${out.join("")}`;
    if (s.gray === "1") all = gray(`<rect width="420" height="460" fill="${BACK}"/>` + all);
    const label = {left:"侧窗", top:"顶灯", front:"正面柔光"}[light];
    return svg(420, s.zoom ? 380 : 460, (s.zoom ? `<g transform="translate(-63 -76) scale(1.3)">${all}</g>` : all) + (s.nolight ? "" : arrow + txt(light === "left" ? 40 : light === "front" ? 376 : 346, light === "left" ? 96 : light === "front" ? 58 : 31, label, {size:13, at:light === "top" ? "end" : "middle"})));
  }

  /* ---------- 全身衣着 ---------- */
  const BUILD = {a:[58, 42, 46], b:[49, 38, 50], c:[62, 58, 61]};
  const CO = {navy:"#27364f", grey:"#5b5f66", light:"#c9cdd0", white:"#f4f2ec", blue:"#a9c3dc", brown:"#7b5234", camel:"#bb9468", olive:"#6a6b45", black:"#232323", denim:"#3f5878", beige:"#dccdb2", wine:"#74303b", green:"#3e5b4a", cream:"#efe6d3"};
  const tone = (v, d) => CO[v] || (/^#/.test(v || "") ? v : CO[d]);
  function outfit(s = {}) {
    const [sw, wa, hi] = BUILD[s.build] || BUILD.a, skin = SKIN[s.skin] || SKIN.b, hair = s.skin === "d" ? "#1d1917" : "#33281f";
    const ic = tone(s.ic, {shirt:"white", tee:"beige", knit:"camel", turtle:"grey", polo:"blue"}[s.inner || "shirt"]), cc = tone(s.cc, {blazer:"navy", work:"olive", cardigan:"grey", trench:"camel", coat:"grey"}[s.coat]);
    const bc = tone(s.bc, {straight:"grey", wide:"navy", jeans:"denim", skirt:"navy", pleat:"black"}[s.bottom || "straight"]), sc = tone(s.sc, {derby:"brown", loafer:"black", sneaker:"white", boot:"brown"}[s.shoes || "derby"]);
    const c = 150, L = x => c - x, R = x => c + x, o = [];
    const line = (d, w = 1.6, col = "#00000055") => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
    // 腿与鞋
    const leg = (m) => {
      const X = v => c + m * v, b = s.bottom || "straight", ank = s.hem === "crop" ? 478 : s.hem === "long" ? 512 : 498;
      if (b === "skirt" || b === "pleat") return `<path d="M${X(10)} 380L${X(12)} 504H${X(28)}L${X(32)} 380Z" fill="${s.hose ? tone(s.hose) : skin}"/>`;
      const [k, a] = {straight:[.66, .56], wide:[.86, .9], jeans:[.63, .5]}[b].map(v => v * hi);
      return `<path d="M${X(4)} 506L${X(12)} 506L${X(27)} 506L${X(30)} 440L${X(8)} 440Z" fill="${s.sock ? tone(s.sock) : dark(skin, .1)}"/><path d="M${X(-1)} 236L${X(wa)} 236C${X(hi + 2)} 262 ${X(hi + 3)} 286 ${X(hi)} 320L${X(k + 7)} 404L${X(a + 5)} ${ank}H${X(6)}L${X(4)} 400L${X(-1)} 306Z" fill="${bc}"/>` +
        line(`M${X((k + 14) / 2 + 4)} 300L${X((a + 11) / 2)} ${ank - 4}`, b === "jeans" ? 1 : 1.5, "#00000033") + (s.hem === "long" ? line(`M${X(8)} 494L${X(a + 3)} 488M${X(8)} 502L${X(a + 4)} 498`, 2) : "");
    };
    const shoe = m => {
      const X = v => c + m * v, k = s.shoes || "derby", sole = k === "sneaker" ? "#ffffff" : dark(sc, .55);
      const up = k === "boot" ? 482 : 502;
      return `<path d="M${X(8)} ${up}H${X(28)}L${X(30)} 512C${X(36)} 518 ${X(38)} 526 ${X(36)} 530H${X(6)}Z" fill="${sc}"/><path d="M${X(5)} 530H${X(37)}V536H${X(5)}Z" fill="${sole}" stroke="#0004" stroke-width=".8"/>` +
        (k === "loafer" ? line(`M${X(10)} 514H${X(30)}`, 4, pale(sc, .25)) : k === "sneaker" ? line(`M${X(12)} 508L${X(26)} 512M${X(12)} 515L${X(28)} 518`, 1.6, "#777") : line(`M${X(13)} 509H${X(25)}M${X(13)} 515H${X(27)}`, 1.4, pale(sc, .3)));
    };
    o.push(leg(-1) + leg(1) + shoe(-1) + shoe(1));
    if (s.bottom === "skirt" || s.bottom === "pleat") {
      const hem = s.len === "knee" ? 372 : 420, f = s.bottom === "pleat" ? 84 : 76;
      o.push(`<path d="M${L(wa)} 232H${R(wa)}C${R(hi + 6)} 270 ${R(f - 6)} 340 ${R(f)} ${hem}C${R(30)} ${hem + 9} ${L(30)} ${hem + 9} ${L(f)} ${hem}C${L(f - 6)} 340 ${L(hi + 6)} 270 ${L(wa)} 232Z" fill="${bc}"/>` +
        (s.bottom === "pleat" ? [-.8, -.55, -.3, 0, .3, .55, .8].map(k => line(`M${c + k * wa} 238L${c + k * f} ${hem + 4}`, 1.6, "#ffffff33")).join("") : line(`M${L(20)} 250L${L(40)} ${hem}M${R(20)} 250L${R(40)} ${hem}`, 1.4, "#ffffff22")));
    }
    // 手臂与躯干
    const sleeve = (col, cuff) => [-1, 1].map(m => { const X = v => c + m * v; return `<path d="M${X(sw - 10)} 118C${X(sw + 6)} 122 ${X(sw + 13)} 138 ${X(sw + 16)} 160L${X(sw + 22)} 222L${X(sw + 20)} ${cuff}H${X(sw + 1)}L${X(sw)} 226L${X(sw - 6)} 160Z" fill="${col}"/>`; }).join("");
    const hand = [-1, 1].map(m => `<ellipse cx="${c + m * (sw + 11)}" cy="306" rx="9" ry="14" fill="${skin}"/>`).join("");
    const torso = (w0, bot, e = 0) => `M${L(22)} 110C${L(sw - 8)} 114 ${L(sw + e)} 118 ${L(sw + 3 + e)} 132L${L(sw - 2 + e)} 168C${L(wa + 4 + e)} 200 ${L(w0 + e)} 226 ${L(w0 + 4 + e)} ${bot}H${R(w0 + 4 + e)}C${R(w0 + e)} 226 ${R(wa + 4 + e)} 200 ${R(sw - 2 + e)} 168L${R(sw + 3 + e)} 132C${R(sw + e)} 118 ${R(sw - 8)} 114 ${R(22)} 110Z`;
    o.push(hand, `<path d="M${L(13)} 84H${R(13)}V112C${R(8)} 122 ${L(8)} 122 ${L(13)} 112Z" fill="${dark(skin, .12)}"/>`);
    const k = s.inner || "shirt", tuck = s.tuck === "0" ? 272 : 240;
    if (k === "tee" || k === "polo") o.push(sleeve(skin, 296), [-1, 1].map(m => { const X = v => c + m * v; return `<path d="M${X(sw - 10)} 116C${X(sw + 8)} 120 ${X(sw + 16)} 138 ${X(sw + 20)} 162L${X(sw + 24)} 198L${X(sw - 3)} 204L${X(sw - 8)} 160Z" fill="${ic}" stroke="#0002"/>`; }).join(""));
    else o.push(sleeve(ic, 292));

    o.push(`<path d="${torso(wa - 2, tuck)}" fill="${ic}"/>`);
    if (k === "shirt" || k === "polo") o.push(`<path d="M${L(15)} 104L${c} 124L${L(18)} 140L${L(26)} 112Z" fill="${pale(ic, .35)}" stroke="#0003"/><path d="M${R(15)} 104L${c} 124L${R(18)} 140L${R(26)} 112Z" fill="${pale(ic, .35)}" stroke="#0003"/>${line(`M${c} 126V${k === "polo" ? 156 : tuck - 2}`, 1.2, "#0004")}`);
    else if (k === "turtle") o.push(`<path d="M${L(17)} 96C${L(8)} 102 ${R(8)} 102 ${R(17)} 96L${R(20)} 118C${R(8)} 126 ${L(8)} 126 ${L(20)} 118Z" fill="${dark(ic, .1)}"/>`);
    else o.push(`<path d="M${L(20)} 110C${L(12)} 128 ${R(12)} 128 ${R(20)} 110L${R(14)} 108C${R(8)} 120 ${L(8)} 120 ${L(14)} 108Z" fill="${dark(ic, .16)}"/>`);
    if (k === "knit") o.push(line(`M${L(sw - 8)} ${tuck - 8}H${R(sw - 8)}`, 1.3, "#0003"));
    if (s.stripe) o.push([150, 166, 182, 198, 214, 230].map(y => line(`M${L(sw - 8)} ${y}H${R(sw - 8)}`, 5, "#27364fcc")).join(""));
    if (s.tie === "1") o.push(`<path d="M${c - 7} 122H${c + 7}L${c + 4} 134L${c + 9} 222L${c} 234L${c - 9} 222L${c - 4} 134Z" fill="${tone(s.tc, "wine")}"/>`);
    if (s.tie === "bow") o.push(`<path d="M${c} 124L${c - 20} 115V134ZM${c} 124L${c + 20} 115V134Z" fill="${CO.black}"/>`);
    if (s.coat && s.coat !== "none") {
      const bot = {blazer:310, work:286, cardigan:262, trench:420, coat:430}[s.coat], open = s.open === "0" ? 3 : {blazer:17, work:16, cardigan:20, trench:20, coat:22}[s.coat], e = {blazer:4, work:8, cardigan:3, trench:8, coat:9}[s.coat];
      const fl = s.coat === "trench" || s.coat === "coat" ? 12 : 0, sh = s.shoulder === "drop" ? 8 : 0;
      o.push(sleeve(cc, s.sleeve === "long" ? 304 : 288));
      for (const m of [-1, 1]) {
        const X = v => c + m * v;
        o.push(`<path d="M${X(20)} 106C${X(sw - 6)} 111 ${X(sw + e)} ${115 + sh} ${X(sw + e + 3 + sh)} ${132 + sh}L${X(sw + e - 2)} 170C${X(wa + e + 6)} 204 ${X(wa + e + 4)} 226 ${X(Math.max(hi, wa) + e + 3)} 280L${X(Math.max(hi, wa) + e + 4 + fl)} ${bot}H${X(open)}L${X(open - (s.open === "0" ? 2 : 4))} 196Z" fill="${cc}" stroke="#0003"/>`);
        if (s.coat === "blazer" || s.coat === "coat" || s.coat === "trench") o.push(`<path d="M${X(19)} 104L${X(36)} 130L${X(27)} 140L${X(36)} 146L${X(open - 3)} ${s.open === "0" ? 190 : 214}L${X(10)} 132Z" fill="${pale(cc, .1)}" stroke="#0004"/>`);
        if (s.coat === "work") o.push(`<path d="M${X(18)} 104L${X(36)} 122L${X(20)} 138L${X(11)} 120Z" fill="${pale(cc, .12)}" stroke="#0004"/><path d="M${X(22)} 152H${X(44)}V180H${X(22)}ZM${X(22)} 226H${X(50)}V262H${X(22)}Z" fill="none" stroke="#0005" stroke-width="1.6"/>`);
        else if (s.coat !== "cardigan") o.push(line(`M${X(24)} ${s.coat === "blazer" ? 248 : 262}H${X(50)}`, 2.6, "#0005"));
        if (s.coat === "cardigan") o.push(line(`M${X(18)} 108C${X(20)} 150 ${X(20)} 200 ${X(18)} 258`, 3, pale(cc, .2)) + [150, 176, 202, 228].map(y => m > 0 ? `<circle cx="${X(21)}" cy="${y}" r="2.2" fill="#f4f1ea"/>` : "").join(""));
      }
      if (s.coat === "trench") o.push(`<path d="M${L(wa + 12)} 232H${R(wa + 12)}V246H${L(wa + 12)}Z" fill="${dark(cc, .14)}"/><rect x="${c - 9}" y="229" width="18" height="20" fill="none" stroke="#3a2c1c" stroke-width="3"/>`);
      if (s.coat === "blazer" && s.open === "0") o.push(`<circle cx="${c + 3}" cy="206" r="3.4" fill="#1b1b1b"/>`);
    }
    if (s.pull === "x") o.push(line(`M${c - 34} 178L${c + 34} 234M${c + 34} 178L${c - 34} 234M${c - 42} 192L${c + 40} 220M${c + 42} 192L${c - 40} 220`, 2, MARK));
    if (s.pull === "collar") o.push(`<path d="M${L(24)} 100C${L(10)} 88 ${R(10)} 88 ${R(24)} 100" fill="none" stroke="${MARK}" stroke-width="2.4" stroke-dasharray="5 4"/>${txt(c + 92, 96, "领后离颈", {fill:MARK, size:13})}`);
    if (s.pull === "thigh") o.push(line(`M${c - 8} 304L${c - 42} 296M${c - 8} 312L${c - 42} 312M${c + 8} 304L${c + 42} 296M${c + 8} 312L${c + 42} 312`, 2, MARK));
    if (s.scarf) { const f = tone(s.scarf, "wine"); o.push(s.wrap === "1" ? `<path d="M${L(32)} 104C${L(18)} 86 ${R(18)} 86 ${R(32)} 104C${R(30)} 130 ${L(30)} 130 ${L(32)} 104Z" fill="${f}"/><path d="M${c + 4} 120L${c + 26} 118L${c + 28} 196H${c + 6}Z" fill="${dark(f, .1)}"/>` : `<path d="M${L(24)} 100C${L(30)} 116 ${L(30)} 140 ${L(30)} 250H${L(8)}C${L(10)} 190 ${L(8)} 140 ${L(10)} 112Z" fill="${f}"/><path d="M${R(24)} 100C${R(30)} 116 ${R(30)} 140 ${R(30)} 250H${R(8)}C${R(10)} 190 ${R(8)} 140 ${R(10)} 112Z" fill="${dark(f, .07)}"/>`); }
    if (s.bag === "tote") o.push(`<path d="M${R(sw + 2)} 312C${R(sw + 4)} 284 ${R(sw + 24)} 284 ${R(sw + 26)} 312" fill="none" stroke="#4b3826" stroke-width="4"/><path d="M${R(sw - 12)} 312H${R(sw + 42)}L${R(sw + 38)} 384H${R(sw - 8)}Z" fill="${tone(s.gc, "beige")}" stroke="#0004"/>`);
    if (s.bag === "pack") o.push([-1, 1].map(m => `<path d="M${c + m * 30} 112C${c + m * 38} 140 ${c + m * 42} 180 ${c + m * 44} 210" fill="none" stroke="${tone(s.gc, "black")}" stroke-width="9" stroke-linecap="round"/>`).join(""));
    if (s.bag === "case") o.push(`<path d="M${R(sw + 4)} 318V308H${R(sw + 20)}V318" fill="none" stroke="#3d2a1c" stroke-width="4"/><rect x="${R(sw - 20)}" y="318" width="64" height="46" rx="3" fill="${tone(s.gc, "brown")}" stroke="#0004"/>`);
    if (s.belt) o.push(`<path d="M${L(wa)} 233H${R(wa)}V243H${L(wa)}Z" fill="${tone(s.belt, "brown")}"/><rect x="${c - 6}" y="231" width="12" height="14" fill="none" stroke="#cdb26a" stroke-width="2.6"/>`);
    // 头
    o.push(`<path d="M124 52C122 24 136 12 150 12S178 24 176 52C175 76 162 92 150 92S125 76 124 52Z" fill="${skin}"/>`);
    const hs = {crop:"M122 54C118 20 134 6 150 6S182 20 178 54C174 34 166 26 150 26S126 34 122 54Z", bob:"M118 84C108 28 130 2 150 2S192 28 182 84C178 88 172 88 170 84C172 56 170 40 158 30C146 38 132 42 128 50C126 60 128 74 130 84C126 88 122 88 118 84Z", curl:"", scarf:""}[s.hair || "crop"];
    if (s.hair === "curl") o.push([[126, 36], [134, 18], [150, 10], [166, 18], [174, 36], [122, 52], [178, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${hair}"/>`).join(""));
    else if (s.hair === "veil") o.push(`<path d="M118 60C112 18 132 0 150 0S188 18 182 60C184 86 176 108 168 118C158 126 142 126 132 118C124 108 116 86 118 60ZM128 52C130 78 140 92 150 92S170 78 172 52C170 30 162 24 150 24S130 30 128 52Z" fill-rule="evenodd" fill="${tone(s.vc, "blue")}"/>`);
    else o.push(`<path d="${hs}" fill="${hair}"/>`);
    o.push(`<path d="M134 48H144M156 48H166" stroke="${hair}" stroke-width="2.6"/><circle cx="139" cy="55" r="2" fill="#2a1d17"/><circle cx="161" cy="55" r="2" fill="#2a1d17"/><path d="M143 76C147 79 153 79 157 76" fill="none" stroke="${dark(skin, .45)}" stroke-width="2" stroke-linecap="round"/>`);
    if (s.glasses === "1") o.push(`<g fill="none" stroke="#1e1a18" stroke-width="2.4"><circle cx="139" cy="55" r="8"/><circle cx="161" cy="55" r="8"/><path d="M147 54H153"/></g>`);
    let all = o.join("");
    if (s.view === "gray") all = gray(`<rect width="300" height="560" fill="${BACK}"/>` + all);
    if (s.view === "line") {
      const y = s.coat && s.coat !== "none" ? {blazer:310, work:286, cardigan:262, trench:420, coat:430}[s.coat] : tuck;
      all = `<g opacity=".38">${all}</g><path d="M${L(sw + 10)} 122H${R(sw + 10)}M${L(wa + 16)} ${y}H${R(wa + 16)}" stroke="${MARK}" stroke-width="3"/><path d="M${c} 96V${y}M${c} ${y}V530" stroke="${MARK}" stroke-width="1.8" stroke-dasharray="6 5"/>${txt(c + 96, 116, "肩线", {fill:MARK, size:14})}${txt(c + 104, y - 6, "下摆", {fill:MARK, size:14})}`;
    }
    return s.raw ? all : svg(300, 560, all);
  }
  function pair(s = {}) {
    // split=键:甲:乙,键:甲:乙 让两边只差这几项。
    const a = {...s, raw:1}, b = {...s, raw:1};
    for (const q of String(s.split || "").split(",").filter(Boolean)) { const [k, x, y] = q.split(":"); a[k] = x; b[k] = y; }
    return svg(600, 560, outfit(a) + `<g transform="translate(300 0)">${outfit(b)}</g>` + `<path d="M300 30V540" stroke="#0002"/>` + txt(28, 36, "甲", {bold:1, size:18}) + txt(328, 36, "乙", {bold:1, size:18}));
  }
  const closet = s => outfit(s);

  /* ---------- 侧面姿态 ---------- */
  const limb = (pts, w, c) => `<path d="M${pts.map(p => p.join(" ")).join("L")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  function person(p, o = {}) {
    const skin = SKIN[o.skin] || SKIN.b, top = o.top || "#3c4a5c", bot = o.bot || "#5b5f66", a = p.tilt || 0, [hx, hy] = p.head, hair = o.skin === "d" ? "#1d1917" : "#33281f";
    const far = p.far ? limb(p.far, 24, dark(bot, .22)) : "", farArm = p.farArm ? limb(p.farArm, 15, dark(top, .25)) : "";
    const spine = p.spine || [p.neck, p.hip];
    return farArm + far + limb(p.leg, 26, bot) + `<path d="M${p.leg[2][0] - 7} ${p.leg[2][1] + 4}h30c6 0 8 6 8 11h-38z" fill="#2b2320" ${p.foot ? `transform="rotate(${p.foot} ${p.leg[2].join(" ")})"` : ""}/>` +
      limb([p.neck, [hx - 2, hy + 14]], 16, dark(skin, .14)) +
      `<path d="M${spine[0].join(" ")}Q${spine[1].join(" ")} ${spine[2].join(" ")}" fill="none" stroke="${top}" stroke-width="46" stroke-linecap="round"/>` +
      `<g transform="rotate(${a} ${hx} ${hy})"><ellipse cx="${hx}" cy="${hy}" rx="21" ry="26" fill="${skin}"/><path d="M${hx + 18} ${hy - 4}l10 11l-9 3z" fill="${skin}"/><path d="M${hx - 22} ${hy + 8}C${hx - 30} ${hy - 30} ${hx - 2} ${hy - 36} ${hx + 16} ${hy - 20}C${hx + 4} ${hy - 16} ${hx - 2} ${hy - 8} ${hx - 6} ${hy + 4}C${hx - 10} ${hy + 14} ${hx - 18} ${hy + 16} ${hx - 22} ${hy + 8}Z" fill="${hair}"/><circle cx="${hx + 12}" cy="${hy - 2}" r="2.2" fill="#231813"/></g>` +
      limb(p.arm, 17, pale(top, .1)) + `<circle cx="${p.arm[2][0]}" cy="${p.arm[2][1]}" r="9" fill="${skin}"/>`;
  }
  const arrowTo = (x1, y1, x2, y2, c = MARK) => { const a = Math.atan2(y2 - y1, x2 - x1), q = (t, r) => [(x2 - r * Math.cos(a + t)).toFixed(1), (y2 - r * Math.sin(a + t)).toFixed(1)].join(" "); return `<path d="M${x1} ${y1}L${x2} ${y2}M${q(.45, 12)}L${x2} ${y2}L${q(-.45, 12)}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`; };
  function posture(s = {}) {
    const place = s.place || "podium", o = [], opt = {skin:s.skin, top:CO[s.top] || "#3c4a5c"};
    if (place === "podium") {
      const P = {down:{head:[196, 120], tilt:30, neck:[178, 156], spine:[[176, 176], [158, 210], [164, 262]], hip:[164, 262], leg:[[164, 270], [168, 336], [160, 400]], far:[[166, 270], [180, 336], [182, 400]], arm:[[180, 178], [206, 226], [252, 222]]},
        up:{head:[186, 104], tilt:0, neck:[178, 142], spine:[[176, 166], [166, 210], [166, 262]], hip:[166, 262], leg:[[166, 270], [170, 336], [162, 400]], far:[[168, 270], [184, 336], [186, 400]], arm:[[180, 168], [206, 216], [250, 196]]},
        stiff:{head:[174, 98], tilt:-16, neck:[172, 140], spine:[[178, 162], [190, 210], [162, 262]], hip:[162, 262], leg:[[162, 270], [164, 336], [164, 400]], far:[[164, 270], [170, 336], [172, 400]], arm:[[176, 166], [160, 220], [186, 262]]}}[s.pose || "up"];
      const y = s.pose === "down" ? 232 : 206;
      o.push(`<path d="M0 416H560" stroke="#0005" stroke-width="2"/><path d="M262 416V${y + 16}H334V416Z" fill="#a98560"/><path d="M244 ${y + 20}L350 ${y - 6}V${y + 6}L244 ${y + 32}Z" fill="#8a6a49"/><path d="M262 ${y + 10}L330 ${y - 8}" stroke="#fff" stroke-width="7"/>`);
      if (s.pose === "up") o.push(`<path d="M262 ${y + 20}H334V${y + 34}H262Z" fill="#5f4630"/>`);
      o.push([430, 476, 522].map((x, i) => `<g opacity="${1 - i * .14}"><circle cx="${x}" cy="${314 - i * 8}" r="18" fill="${[SKIN.c, SKIN.a, SKIN.d][i]}"/><path d="M${x - 26} 416V${352 - i * 6}C${x - 22} ${332 - i * 6} ${x + 22} ${332 - i * 6} ${x + 26} ${352 - i * 6}V416Z" fill="${["#7c8b82", "#8c7a86", "#7d8596"][i]}"/></g>`).join(""));
      o.push(person(P, opt));
      const e = {down:[222, 138, 290, 218], up:[216, 104, 410, 300], stiff:[204, 86, 420, 60]}[s.pose || "up"];
      if (s.gaze !== "0") o.push(arrowTo(...e));
      o.push(txt(280, 36, {down:"视线落在纸上，后排看见头顶", up:"讲稿垫高，抬眼就能看向后排", stiff:"下巴抬高、后背夹紧，视线越过听众"}[s.pose || "up"], {size:16}));
    } else if (place === "desk") {
      const P = {reach:{head:[262, 142], tilt:14, neck:[236, 176], spine:[[222, 196], [176, 232], [178, 296]], hip:[178, 296], leg:[[184, 304], [262, 306], [262, 392]], arm:[[222, 200], [248, 246], [304, 244]]},
        support:{head:[214, 120], tilt:4, neck:[204, 160], spine:[[200, 184], [190, 230], [184, 292]], hip:[184, 292], leg:[[190, 300], [268, 302], [268, 392]], arm:[[204, 188], [212, 248], [268, 246]]},
        recline:{head:[186, 128], tilt:-8, neck:[180, 166], spine:[[178, 190], [176, 234], [192, 296]], hip:[192, 296], leg:[[198, 304], [274, 304], [290, 388]], arm:[[182, 196], [196, 252], [250, 268]]}}[s.pose || "support"];
      const lift = s.pose === "support" ? 0 : 34;
      o.push(`<path d="M0 416H560" stroke="#0005" stroke-width="2"/><path d="M140 322H236" stroke="#58616b" stroke-width="14" stroke-linecap="round"/><path d="${s.pose === "recline" ? "M148 322L128 196" : "M148 322L142 190"}" stroke="#58616b" stroke-width="13" stroke-linecap="round"/><path d="M188 328V398M156 412L188 394L222 412" stroke="#58616b" stroke-width="8" fill="none"/>`);
      o.push(`<path d="M284 264H500" stroke="#a98560" stroke-width="13"/><path d="M484 270V416" stroke="#8a6a49" stroke-width="10"/><rect x="398" y="${128 + lift}" width="14" height="96" rx="4" fill="#2f3438"/><path d="M405 ${224 + lift}V258M380 258H430" stroke="#2f3438" stroke-width="7"/><path d="M286 252H336" stroke="#2f3438" stroke-width="6"/>`);
      if (lift === 0) o.push(`<path d="M378 226H432V258H378Z" fill="#7d5b43"/>`, `<path d="M378 242H432" stroke="#e9dfd0" stroke-width="2"/>`);
      o.push(person(P, opt), arrowTo(...({reach:[290, 150, 392, 186], support:[244, 120, 392, 160], recline:[216, 122, 392, 186]}[s.pose || "support"])));
      if (s.pose !== "reach") o.push(`<path d="M252 408H300" stroke="#8a6a49" stroke-width="9" stroke-linecap="round"/>`);
      o.push(txt(280, 36, {reach:"屏幕偏低又远，头先伸出去", support:"屏幕垫高，靠背和脚下都有支撑", recline:"读长文时往后靠，换一组肌肉出力"}[s.pose || "support"], {size:16}));
    } else {
      const k = s.cam || "eye", y = {low:330, eye:152, high:74}[k], far = s.dist === "far";
      const cx = far ? 372 : 300;
      o.push(`<path d="M0 416H560" stroke="#0005" stroke-width="2"/>`);
      o.push(person({head:[126, 152], tilt:{low:12, eye:0, high:-12}[k], neck:[116, 190], spine:[[112, 212], [104, 260], [102, 318]], hip:[102, 318], leg:[[108, 326], [180, 328], [180, 396]], arm:[[116, 218], [132, 276], [190, 282]]}, opt));
      o.push(`<path d="M210 296H${cx + 26}" stroke="#a98560" stroke-width="12"/><g transform="rotate(${{low:-32, eye:0, high:28}[k]} ${cx} ${y})"><rect x="${cx - 13}" y="${y - 20}" width="26" height="40" rx="5" fill="#2f3438"/><circle cx="${cx - 13}" cy="${y}" r="6" fill="#9fb6c8"/></g>`, arrowTo(cx - 22, y + (k === "low" ? -12 : k === "high" ? 10 : 0), 160, 158));
      // 取景框里看到的头肩
      const fx = 470, w = far ? 30 : 42, sk = SKIN[s.skin] || SKIN.b, jaw = {low:1.16, eye:1, high:.86}[k], brow = {low:.84, eye:1, high:1.16}[k], h = w * 1.28;
      const c = uid("c");
      o.push(`<defs><clipPath id="${c}"><rect x="400" y="96" width="140" height="176"/></clipPath></defs><rect x="400" y="96" width="140" height="176" fill="#dfe3e4"/><g clip-path="url(#${c})"><path d="M${fx - w * 2.1} 290C${fx - w * 2} ${190 + h * .7} ${fx - w * .7} ${184 + h * .62} ${fx - w * .4} ${176 + h * .62}H${fx + w * .4}C${fx + w * .7} ${184 + h * .62} ${fx + w * 2} ${190 + h * .7} ${fx + w * 2.1} 290Z" fill="${opt.top}"/><rect x="${fx - w * .38}" y="176" width="${w * .76}" height="${h * .7}" fill="${dark(sk, .16)}"/><path d="M${fx - w * brow} ${168 - h * .1}C${fx - w * brow} ${168 - h} ${fx + w * brow} ${168 - h} ${fx + w * brow} ${168 - h * .1}C${fx + w * .98} ${168 + h * .5} ${fx + w * .5 * jaw} ${168 + h} ${fx} ${168 + h}S${fx - w * .98} ${168 + h * .5} ${fx - w * brow} ${168 - h * .1}Z" fill="${sk}"/><path d="M${fx - w * brow - 2} ${168 - h * .1}C${fx - w * brow - 4} ${160 - h} ${fx + w * brow + 4} ${160 - h} ${fx + w * brow + 2} ${168 - h * .1}C${fx + w * .7} ${168 - h * .62} ${fx - w * .7} ${168 - h * .62} ${fx - w * brow - 2} ${168 - h * .1}Z" fill="#33281f"/><circle cx="${fx - w * .36}" cy="${168 + ({low:-8, eye:0, high:8}[k])}" r="3" fill="#231813"/><circle cx="${fx + w * .36}" cy="${168 + ({low:-8, eye:0, high:8}[k])}" r="3" fill="#231813"/><path d="M${fx - 8} ${168 + h * .58 + ({low:-4, eye:0, high:6}[k])}h16" stroke="${dark(sk, .5)}" stroke-width="2.4" stroke-linecap="round"/></g><rect x="400" y="96" width="140" height="176" fill="none" stroke="#2f3438" stroke-width="4"/>`);
      o.push(txt(470, 294, "画面里的样子", {size:14}), txt(280, 36, {low:"镜头偏低，下颌和颈部占得多", eye:"镜头与眼同高，正面比例最稳定", high:"镜头偏高，额头和发顶占得多"}[k], {size:16}));
    }
    return svg(560, 440, o.join(""));
  }

  /* ---------- 练习动作 ---------- */
  function move(s = {}) {
    const k = s.move || "sit", t = s.phase || "a", o = [`<path d="M0 396H560" stroke="#0005" stroke-width="2"/>`];
    const opt = {skin:s.skin, top:"#5f7d6f", bot:"#3f4650"};
    const S = {
      sit:{prop:`<path d="M150 306H246M160 306V394M236 306V394M150 306V214" stroke="#8a6a49" stroke-width="9" fill="none" stroke-linecap="round"/>`,
        a:{head:[220, 136], tilt:4, neck:[212, 174], spine:[[208, 196], [204, 240], [204, 284]], hip:[204, 284], leg:[[208, 290], [284, 292], [276, 376]], arm:[[212, 200], [240, 246], [284, 258]]},
        b:{head:[290, 156], tilt:16, neck:[272, 190], spine:[[264, 206], [238, 238], [222, 276]], hip:[222, 276], leg:[[224, 282], [294, 290], [274, 376]], arm:[[268, 210], [300, 246], [336, 236]]},
        c:{head:[274, 66], tilt:0, neck:[268, 104], spine:[[266, 126], [262, 172], [264, 222]], hip:[264, 222], leg:[[264, 230], [272, 302], [268, 376]], arm:[[268, 130], [272, 180], [284, 226]]}},
      wall:{prop:`<path d="M420 40V396" stroke="#8d8577" stroke-width="16"/>`,
        a:{head:[292, 96], tilt:6, neck:[278, 132], spine:[[272, 152], [250, 198], [232, 246]], hip:[232, 246], leg:[[228, 254], [202, 316], [172, 376]], arm:[[278, 158], [340, 158], [406, 156]]},
        b:{head:[348, 112], tilt:10, neck:[330, 146], spine:[[322, 164], [290, 204], [258, 248]], hip:[258, 248], leg:[[252, 256], [214, 318], [172, 376]], arm:[[326, 170], [352, 214], [406, 162]]}},
      row:{prop:`<path d="M330 236H470M346 236V394M456 236V394" stroke="#8a6a49" stroke-width="9" fill="none"/>`,
        a:{head:[336, 158], tilt:34, neck:[306, 178], spine:[[290, 188], [250, 206], [214, 232]], hip:[214, 232], leg:[[210, 238], [226, 310], [200, 376]], far:[[216, 238], [262, 306], [262, 376]], farArm:[[296, 192], [330, 214], [362, 228]], arm:[[290, 196], [294, 246], [296, 296]]},
        b:{head:[336, 158], tilt:34, neck:[306, 178], spine:[[290, 188], [250, 206], [214, 232]], hip:[214, 232], leg:[[210, 238], [226, 310], [200, 376]], far:[[216, 238], [262, 306], [262, 376]], farArm:[[296, 192], [330, 214], [362, 228]], arm:[[290, 196], [240, 196], [252, 246]]}},
      lift:{prop:"", a:{front:1, up:0}, b:{front:1, up:1}},
      bridge:{prop:`<path d="M90 388H470" stroke="#7fa08e" stroke-width="12"/>`, a:{lie:1, up:0}, b:{lie:1, up:1}},
    }[k];
    const p = S[t] || S.b;
    o.push(S.prop);
    if (p.lie) {
      const y = p.up ? 300 : 352, sk = SKIN[s.skin] || SKIN.b;
      o.push(limb([[190, 360], [286, y]], 44, opt.top), limb([[286, y], [366, p.up ? 296 : 302], [370, 372]], 26, opt.bot), limb([[196, 372], [280, 378]], 15, pale(opt.top, .1)), `<ellipse cx="146" cy="356" rx="26" ry="21" fill="${sk}"/><path d="M122 366C112 340 134 328 152 336C140 342 138 356 140 374C132 376 126 374 122 366Z" fill="#33281f"/><circle cx="154" cy="342" r="2.2" fill="#231813"/><path d="M364 376h34c6 0 8 5 8 10h-42z" fill="#2b2320"/>`);
      if (p.up) o.push(arrowTo(290, 372, 290, 334));
    } else if (p.front) {
      const c = 280, sk = SKIN[s.skin] || SKIN.b, y = p.up ? 148 : 252, x = p.up ? 104 : 46;
      o.push(limb([[c - 14, 240], [c - 22, 310], [c - 24, 380]], 28, opt.bot), limb([[c + 14, 240], [c + 22, 310], [c + 24, 380]], 28, opt.bot), `<path d="M${c - 52} 142C${c - 30} 128 ${c + 30} 128 ${c + 52} 142L${c + 32} 250H${c - 32}Z" fill="${opt.top}"/>`);
      for (const m of [-1, 1]) o.push(limb([[c + m * 46, 148], [c + m * (p.up ? 78 : 56), p.up ? 150 : 202], [c + m * x, y]], 17, pale(opt.top, .1)), `<circle cx="${c + m * x}" cy="${y}" r="9" fill="${sk}"/><rect x="${c + m * x - 5}" y="${y - 2}" width="10" height="30" rx="3" fill="#6f97b3"/>`);
      o.push(`<rect x="${c - 9}" y="106" width="18" height="26" fill="${dark(sk, .14)}"/><ellipse cx="${c}" cy="84" rx="22" ry="28" fill="${sk}"/><path d="M${c - 24} 84C${c - 28} 48 ${c + 28} 48 ${c + 24} 84C${c + 18} 66 ${c - 18} 66 ${c - 24} 84Z" fill="#33281f"/>`, `<path d="M${c - 130} 142H${c + 130}" stroke="${MARK}" stroke-width="1.5" stroke-dasharray="6 5"/>`, txt(c + 162, 147, "肩高", {fill:MARK, size:14}));
      if (p.up) o.push(arrowTo(c + 62, 214, c + 92, 170));
    } else {
      o.push(person(p, opt));
      if (k === "row") o.push(`<rect x="${p.arm[2][0] - 6}" y="${p.arm[2][1] - 2}" width="12" height="36" rx="4" fill="#6f97b3"/>`);
      if (k === "sit" && t !== "a") o.push(arrowTo(...(t === "b" ? [330, 190, 352, 210] : [330, 190, 330, 120])));
      if (k === "wall") o.push(arrowTo(...(t === "b" ? [290, 110, 322, 116] : [330, 110, 306, 104])));
      if (k === "row" && t === "b") o.push(arrowTo(280, 290, 262, 262));
    }
    const say = {sit:{a:"坐在椅面前半，脚掌踩稳", b:"躯干前倾，准备起身", c:"伸髋伸膝站直，再慢慢坐回"}, wall:{a:"双手与肩同高，身体成一条斜线", b:"胸口靠近墙，胸和骨盆一起进退"}, row:{a:"手扶稳，另一臂垂下", b:"肘沿体侧向后，胸口仍朝地"}, lift:{a:"双手垂在体侧，肘微屈", b:"抬到舒服高度，最高约与肩齐"}, bridge:{a:"仰卧屈膝，双脚踩稳", b:"压脚抬骨盆，肋骨保持安稳"}}[k][t] || "";
    o.push(txt(280, 30, say, {size:16}));
    return svg(560, 410, o.join(""));
  }

  /* ---------- 骨架、肌肉与衣料 ---------- */
  function frame(s = {}) {
    const [sw, wa, hi] = BUILD[s.build] || BUILD.a, skin = "#cfc8ba", c = 200, L = x => c - x, R = x => c + x, o = [];
    const limbs = [-1, 1].map(m => { const X = v => c + m * v; return `<path d="M${X(sw - 6)} 118C${X(sw + 12)} 122 ${X(sw + 16)} 146 ${X(sw + 14)} 170L${X(sw + 20)} 230L${X(sw + 16)} 300H${X(sw + 2)}L${X(sw - 2)} 232L${X(sw - 8)} 170Z" fill="${skin}"/>`; }).join("");
    const flesh = `<path d="M${L(13)} 86H${R(13)}V110C${R(40)} 114 ${R(sw)} 116 ${R(sw + 4)} 134C${R(sw)} 176 ${R(wa + 2)} 206 ${R(wa)} 228C${R(hi)} 256 ${R(hi + 6)} 280 ${R(hi + 2)} 316L${R(34)} 430H${R(8)}L${c} 320L${L(8)} 430H${L(34)}L${L(hi + 2)} 316C${L(hi + 6)} 280 ${L(hi)} 256 ${L(wa)} 228C${L(wa + 2)} 206 ${L(sw)} 176 ${L(sw + 4)} 134C${L(sw)} 116 ${L(40)} 114 ${L(13)} 110Z" fill="${skin}"/>`;
    o.push(limbs, flesh, `<ellipse cx="${c}" cy="56" rx="25" ry="33" fill="${skin}"/><path d="M${L(27)} 56C${L(30)} 12 ${R(30)} 12 ${R(27)} 56C${R(20)} 34 ${L(20)} 34 ${L(27)} 56Z" fill="#b7ae9d"/><path d="M${L(wa)} 226H${R(wa)}C${R(hi)} 256 ${R(hi + 6)} 280 ${R(hi + 3)} 330H${R(5)}L${c} 320L${L(5)} 330H${L(hi + 3)}C${L(hi + 6)} 280 ${L(hi)} 256 ${L(wa)} 226Z" fill="#a89f8e"/>`);
    if (s.muscle === "1") for (const m of [-1, 1]) {
      const X = v => c + m * v, r = "#b0564d";
      o.push(`<path d="M${X(sw - 16)} 118C${X(sw + 10)} 120 ${X(sw + 16)} 146 ${X(sw + 8)} 172C${X(sw - 4)} 158 ${X(sw - 14)} 142 ${X(sw - 16)} 118Z" fill="${r}" opacity=".72"/><path d="M${X(4)} 126C${X(26)} 120 ${X(sw - 16)} 124 ${X(sw - 10)} 146C${X(sw - 22)} 170 ${X(20)} 172 ${X(4)} 162Z" fill="${r}" opacity=".5"/><path d="M${X(hi - 8)} 300C${X(hi)} 340 ${X(36)} 376 ${X(24)} 402C${X(14)} 372 ${X(12)} 340 ${X(18)} 306Z" fill="${r}" opacity=".58"/>`);
    }
    if (s.bone === "1") {
      const b = `stroke="#f7f4ea" stroke-width="7" stroke-linecap="round" fill="none"`, e = `stroke="#6b6250" stroke-width="9.6" stroke-linecap="round" fill="none"`;
      const bsw = 50, hw = s.build === "b" ? 34 : 30;
      const d = [`M${c} 116V262`, ...[-1, 1].flatMap(m => { const X = v => c + m * v; return [`M${X(6)} 120C${X(20)} 114 ${X(34)} 116 ${X(bsw)} 122`, `M${X(bsw + 4)} 128L${X(bsw + 10)} 220L${X(bsw + 8)} 290`, ...[140, 156, 172, 188].map((y, i) => `M${X(5)} ${y}C${X(24 + i)} ${y - 8} ${X(36 - i)} ${y + 2} ${X(33 - i * 2)} ${y + 16}`), `M${X(6)} 264C${X(hw * .5)} 240 ${X(hw)} 236 ${X(hw)} 256C${X(hw - 2)} 272 ${X(18)} 288 ${X(8)} 292`, `M${X(hw - 2)} 284L${X(22)} 360L${X(20)} 428`]; })];
      o.push(d.map(p => `<path d="${p}" ${e}/>`).join("") + d.map(p => `<path d="${p}" ${b}/>`).join(""));
      o.push([[R(bsw), 122, "肩峰"], [R(hw), 246, "髂嵴"]].map(([x, y, t]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${MARK}"/><path d="M${x} ${y}H338" stroke="${MARK}" stroke-width="1.4"/>${txt(344, y + 5, t, {at:"start", fill:MARK})}`).join(""));
    }
    if (s.cloth && s.cloth !== "none") {
      const drop = s.cloth === "drop", e = drop ? 16 : 5, col = drop ? "#7f93a6" : "#3c4a5c";
      o.push(`<g opacity="${s.bone === "1" || s.muscle === "1" ? .5 : 1}">${[-1, 1].map(m => { const X = v => c + m * v; return `<path d="M${X(sw - 12)} 114C${X(sw + e)} ${drop ? 124 : 114} ${X(sw + e + 10)} 142 ${X(sw + e + 12)} 168L${X(sw + e + 14)} 276H${X(sw - 2)}L${X(sw - 8)} 168Z" fill="${dark(col, .08)}"/>`; }).join("")}<path d="M${L(18)} 106C${L(sw - 4)} 110 ${L(sw + e)} ${drop ? 122 : 113} ${L(sw + e + 2)} 138L${L((drop ? sw : wa) + 10)} 226L${L(hi + e)} 296H${R(hi + e)}L${R((drop ? sw : wa) + 10)} 226L${R(sw + e + 2)} 138C${R(sw + e)} ${drop ? 122 : 113} ${R(sw - 4)} 110 ${R(18)} 106C${R(8)} 122 ${L(8)} 122 ${L(18)} 106Z" fill="${col}"/></g>`);
      const x = R(sw + (drop ? 15 : 3)), y = drop ? 148 : 120;
      o.push(`<path d="M${x} ${y - 10}V${y + 26}" stroke="${MARK}" stroke-width="3"/><path d="M${x} ${y + 30}H338" stroke="${MARK}" stroke-width="1.4"/>${txt(344, y + 35, "袖缝", {at:"start", fill:MARK})}`);
    }
    return svg(400, 440, o.join(""));
  }

  /* ---------- 讲台一角：视觉重心 ---------- */
  function scene(s = {}) {
    const line = s.view === "line", f = c => line ? "#ffffff" : c, st = line ? `stroke="${INK}" stroke-width="2"` : "";
    const px = {center:280, left:180, right:380}[s.pos || "center"], o = [], on = s.lamp === "on", skin = SKIN[s.skin] || SKIN.b;
    const wall = s.wall === "dark" ? "#4a4f57" : "#cfc9bd";
    o.push(`<rect width="560" height="400" fill="${f(wall)}"/><rect y="330" width="560" height="70" fill="${f(s.wall === "dark" ? "#33363b" : "#a7998a")}" ${st}/>`);
    // 海报
    if (s.poster !== "none") { const q = s.poster === "bright"; o.push(`<rect x="440" y="60" width="86" height="118" fill="${f(q ? "#d8402f" : mix(wall, "#8a8377", .25))}" ${st}/><path d="M456 92H510M456 110H510M456 128H492" stroke="${line ? INK : q ? "#ffe9c9" : mix(wall, "#6f695f", .4)}" stroke-width="6"/>`); }
    // 台灯
    o.push(`<path d="M64 330V210" stroke="${line ? INK : "#3a342e"}" stroke-width="5"/><path d="M38 330H92" stroke="${line ? INK : "#3a342e"}" stroke-width="6"/>`);
    if (on && !line) o.push(`<circle cx="64" cy="196" r="92" fill="#ffe9a8" opacity=".34"/><circle cx="64" cy="200" r="56" fill="#fff2c4" opacity=".5"/>`);
    o.push(`<path d="M42 212L52 166H76L86 212Z" fill="${f(on ? "#fff6d2" : mix(wall, "#6c5f4c", .5))}" ${st}/>`);
    if (s.weight === "1") o.push(`<path d="M${px > 280 ? 96 : 372} 330V274H${px > 280 ? 168 : 444}V330Z" fill="${f("#35312d")}" ${st}/><path d="M${px > 280 ? 104 : 380} 274H${px > 280 ? 160 : 436}" stroke="${line ? INK : "#7d7468"}" stroke-width="10"/>`);
    // 人
    const coat = {navy:"#27364f", grey:"#77797c"}[s.coat || "navy"], col = {light:"#f7f5ef", mid:"#56647a", dark:"#1f2a3d"}[s.collar || "light"];
    o.push(`<path d="M${px - 92} 400C${px - 90} 296 ${px - 62} 272 ${px - 26} 262H${px + 26}C${px + 62} 272 ${px + 90} 296 ${px + 92} 400Z" fill="${f(coat)}" ${st}/><path d="M${px - 15} 226H${px + 15}V266H${px - 15}Z" fill="${f(dark(skin, .14))}" ${st}/><path d="M${px - 28} 260L${px} 322L${px + 28} 260L${px + 14} 250L${px} 276L${px - 14} 250Z" fill="${f(col)}" ${st}/>`);
    if (s.tie === "1") o.push(`<path d="M${px - 8} 280H${px + 8}L${px + 5} 292L${px + 12} 372L${px} 386L${px - 12} 372L${px - 5} 292Z" fill="${f("#d4722c")}" ${st}/>`);
    o.push(`<path d="M${px - 36} 182C${px - 38} 140 ${px + 38} 140 ${px + 36} 182C${px + 36} 218 ${px + 16} 244 ${px} 244S${px - 36} 218 ${px - 36} 182Z" fill="${f(skin)}" ${st}/><path d="M${px - 39} 186C${px - 48} 124 ${px + 48} 124 ${px + 39} 186C${px + 32} 158 ${px - 32} 158 ${px - 39} 186Z" fill="${f("#2c2420")}" ${st}/><path d="M${px - 22} 182H${px - 8}M${px + 8} 182H${px + 22}" stroke="#2c2420" stroke-width="3.4"/><circle cx="${px - 15}" cy="192" r="2.8" fill="#201713"/><circle cx="${px + 15}" cy="192" r="2.8" fill="#201713"/><path d="M${px - 9} 222H${px + 9}" stroke="${dark(skin, .45)}" stroke-width="2.6" stroke-linecap="round"/>`);
    let all = o.join("");
    if (s.view === "gray") all = gray(all);
    if (s.view === "blur") { const [d, u] = soft(13); all = `<defs>${d}</defs><g ${u}>${gray(all)}</g>`; }
    const P = [[px, 250], [64, 190], [483, 118]];
    if (s.thirds === "1") all += `<path d="M186.7 0V400M373.3 0V400M0 133.3H560M0 266.7H560" stroke="${MARK}" stroke-width="1.5" stroke-dasharray="7 6"/>`;
    if (s.spots !== "0") all += P.map(([x, y], i) => i === 2 && s.poster === "none" ? "" : `<g><circle cx="${x + (i === 0 ? 74 : i === 1 ? 46 : 0)}" cy="${i === 0 ? 240 : i === 1 ? 166 : 46}" r="14" fill="#fff" stroke="${INK}" stroke-width="2"/>${txt(x + (i === 0 ? 74 : i === 1 ? 46 : 0), (i === 0 ? 240 : i === 1 ? 166 : 46) + 5.5, "甲乙丙"[i], {bold:1, size:15})}</g>`).join("");
    return svg(560, 400, all, "#fff");
  }

  /* ---------- 图案 ---------- */
  function pattern(s = {}) {
    const k = s.kind || "rhythm", o = [], W = 560, H = 320;
    if (k === "rhythm") {
      const gaps = {even:[1, 1, 1, 1, 1, 1, 1], grow:[.5, .65, .85, 1, 1.2, 1.5, 1.9], group:[.55, .55, 1.9, .55, .55, 1.9, .55], stop:[1, 1, 1, 2.6, .8, .8, .8]}[s.gap || "even"], u = 400 / gaps.reduce((a, b) => a + b);
      let x = 80; const xs = [x, ...gaps.map(g => x += g * u)];
      o.push(`<path d="M40 90C180 76 380 76 520 90L528 268H32Z" fill="#3c4a5c"/>`, xs.map((x, i) => `<path d="M${x} 92L${x + (x - 280) * .05} 264" stroke="#1f2937" stroke-width="5"/><circle cx="${x}" cy="82" r="${s.accent === "1" && i === 4 ? 11 : 6.5}" fill="${s.accent === "1" && i === 4 ? "#e2a33b" : "#f1ede4"}"/>`).join(""), txt(280, 302, {even:"等距，眼睛匀速走过", grow:"越来越宽，视线被推向右边", group:"两两成组，读成一组一组", stop:"一处留白，视线停一下"}[s.gap || "even"]));
    } else if (k === "stripe") {
      const box = (x, dir) => { const c = uid("c"); return `<defs><clipPath id="${c}"><path d="M${x} 60H${x + 190}V250H${x}Z"/></clipPath></defs><g clip-path="url(#${c})"><rect x="${x}" y="60" width="190" height="190" fill="#f6f3ec"/>${Array.from({length:10}, (_, i) => dir === "h" ? `<rect x="${x}" y="${60 + i * 19}" width="190" height="9.5" fill="#27364f"/>` : `<rect x="${x + i * 19}" y="60" width="9.5" height="190" fill="#27364f"/>`).join("")}</g>`; };
      o.push(box(60, "h"), box(310, "v"), txt(155, 284, "横纹"), txt(405, 284, "竖纹"));
      if (s.ruler === "1") o.push([[60, 250], [310, 500]].map(([a, b]) => `<path d="M${a} 44H${b}M${a} 38V50M${b} 38V50" stroke="${MARK}" stroke-width="2"/>${txt((a + b) / 2, 34, "190", {fill:MARK, size:14})}<path d="M${b + 14} 60V250M${b + 8} 60H${b + 20}M${b + 8} 250H${b + 20}" stroke="${MARK}" stroke-width="2"/>${txt(b + 34, 160, "190", {fill:MARK, size:14})}`).join(""));
    } else if (k === "group") {
      const g = s.by || "none";
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const x = 84 + c * 52 + (g === "near" ? (c >= 4 ? 34 : -34) * .7 : 0), y = 66 + r * 56, q = g === "color" ? c % 2 : g === "shape" ? r % 2 : 0;
        o.push(g === "shape" && q ? `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" fill="#3c4a5c"/>` : `<circle cx="${x}" cy="${y}" r="13" fill="${g === "color" && q ? "#c9573f" : "#3c4a5c"}"/>`); }
      if (g === "link") o.push(`<rect x="50" y="36" width="230" height="230" fill="none" stroke="#c9573f" stroke-width="5" rx="14"/>`);
      o.push(txt(280, 304, {none:"间距相同，读成一整片", near:"拉开一点距离，变成左右两组", color:"颜色相同的连成竖列", shape:"形状相同的连成横行", link:"圈在一起的成为一组"}[g]));
    } else if (k === "ctx") {
      const p = "#8d8d8d", [a, b] = {gray:["#2b2b2b", "#e6e6e6"], hue:["#c05a2c", "#3a6ea8"], same:["#b9b9b9", "#b9b9b9"]}[s.bg || "gray"];
      o.push(`<rect x="40" y="40" width="230" height="210" fill="${a}"/><rect x="290" y="40" width="230" height="210" fill="${b}"/><rect x="118" y="108" width="74" height="74" fill="${p}"/><rect x="368" y="108" width="74" height="74" fill="${p}"/>`);
      if (s.bridge === "1") o.push(`<rect x="118" y="136" width="324" height="18" fill="${p}"/>`);
      o.push(txt(280, 288, s.bridge === "1" ? "用同一条灰色连起来，两块其实一样" : "两块小方形，哪一块更亮？"));
    }
    return svg(W, H, o.join(""));
  }

  /* ---------- 色卡 ---------- */
  function weave(kind, c) {
    if (kind === "plain" || !kind) return [`` , c];
    const id = uid("p"), d = dark(c, .3), l = pale(c, .3);
    const p = {twill:`<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${c}"/><rect width="3" height="8" fill="${d}" opacity=".55"/></pattern>`,
      tweed:`<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${c}"/><path d="M0 0L7 7L14 0M0 14L7 7L14 14" stroke="${d}" stroke-width="2" fill="none"/><circle cx="3" cy="8" r="1.4" fill="${l}"/><circle cx="11" cy="4" r="1.2" fill="#c98a4a"/></pattern>`,
      knit:`<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${c}"/><path d="M0 2L6 9L12 2" stroke="${d}" stroke-width="2.6" fill="none"/><path d="M0 0L6 7L12 0" stroke="${l}" stroke-width="1" fill="none"/></pattern>`,
      satin:`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${d}"/><stop offset=".34" stop-color="${c}"/><stop offset=".5" stop-color="${pale(c, .62)}"/><stop offset=".66" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient>`}[kind];
    return [p, `url(#${id})`];
  }
  function swatch(s = {}) {
    const a = s.a || "#27364f", b = s.b || "#a9c3dc", c = s.c || "#8a5a36", r = {"60":[.6, .3, .1], "50":[.5, .5, 0], "80":[.8, .15, .05], "33":[.34, .33, .33]}[s.ratio || "60"], skin = SKIN[s.skin] || SKIN.b, bg = s.bg || "#ece8e0";
    const defs = [], o = [], X = 200, W = 320, {tex, tex2} = s, tx = [tex, tex2 || "plain", "plain"];
    let x = X;
    o.push(`<circle cx="104" cy="150" r="68" fill="${skin}"/>${txt(104, 156, "肤色参照", {fill:lstar(skin) > 55 ? INK : "#fff", size:14})}`);
    [a, b, c].forEach((v, i) => { if (!r[i]) return; const w = W * r[i], [d, fill] = weave(tx[i], v); defs.push(d); o.push(`<rect x="${x}" y="50" width="${w}" height="200" fill="${fill}"/>`); x += w; });
    let all = `<defs>${defs.join("")}</defs>${o.join("")}`;
    if (s.gray === "1") all = gray(`<rect width="560" height="330" fill="${bg}"/>` + all);
    x = X;
    const ink = lstar(bg) > 55 ? INK : "#ffffff";
    [a, b, c].forEach((v, i) => { if (!r[i]) return; const w = W * r[i]; all += txt(x + w / 2, i === 2 && w < 60 ? 292 : 272, `${"主辅点"[i]} L*${lstar(v)}`, {size:13, fill:ink}); x += w; });
    return svg(560, 310, all + txt(104, 272, `L*${lstar(skin)}`, {size:13, fill:ink}) + (s.note ? txt(280, 30, s.note, {fill:ink}) : ""), bg);
  }
  function hue(s = {}) {
    const h = Number(s.h || 215), o = [], hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return hex([f(0), f(8), f(4)]); };
    for (let i = 0; i < 24; i++) { const a0 = (i * 15 - 7.5) * Math.PI / 180, a1 = (i * 15 + 7.5) * Math.PI / 180, q = (r, a) => `${(150 + r * Math.sin(a)).toFixed(1)} ${(150 - r * Math.cos(a)).toFixed(1)}`; o.push(`<path d="M${q(118, a0)}A118 118 0 0 1 ${q(118, a1)}L${q(80, a1)}A80 80 0 0 0 ${q(80, a0)}Z" fill="${hsl(i * 15, .58, .5)}"/>`); }
    const mates = {near:[h, h + 30], oppose:[h, h + 180], single:[h]}[s.rel || "single"];
    o.push(mates.map(m => { const a = m * Math.PI / 180; return `<circle cx="${150 + 99 * Math.sin(a)}" cy="${150 - 99 * Math.cos(a)}" r="13" fill="none" stroke="#fff" stroke-width="5"/><circle cx="${150 + 99 * Math.sin(a)}" cy="${150 - 99 * Math.cos(a)}" r="16" fill="none" stroke="${INK}" stroke-width="2"/>`; }).join(""));
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const c = hsl(((mates[1] !== undefined && j > 1 ? mates[1] : h) + 360) % 360, [.12, .5, .12, .5][s.rel === "single" || !s.rel ? j : j] + (s.rel === "single" || !s.rel ? [0, -.18, .46, .36][j] : 0), .86 - i * .16); o.push(`<rect x="${316 + j * 54}" y="${46 + i * 44}" width="50" height="40" fill="${c}"/>`); }
    let all = o.join("");
    if (s.gray === "1") all = gray(`<rect width="560" height="310" fill="${BACK}"/>` + all);
    all += txt(422, 30, "往下明度降低，同组往右彩度升高", {size:13}) + txt(150, 156, {single:"单一色相", near:"邻近色", oppose:"对比色"}[s.rel || "single"], {bold:1, size:17});
    return svg(560, 310, all);
  }
  function cloth(s = {}) {
    const d = (k, c) => weave(k, c), o = [], defs = [];
    const check = (x, size, c1, c2) => { const id = uid("p"); defs.push(`<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><rect width="${size}" height="${size}" fill="${c1}"/><rect width="${size / 2}" height="${size}" fill="${c2}" opacity=".5"/><rect width="${size}" height="${size / 2}" fill="${c2}" opacity=".5"/></pattern>`); return `url(#${id})`; };
    const bar = (size, c1, c2, rot = 0) => { const id = uid("p"); defs.push(`<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})"><rect width="${size}" height="${size}" fill="${c1}"/><rect width="${size * .36}" height="${size}" fill="${c2}"/></pattern>`); return `url(#${id})`; };
    const j = {solid:"#4a5260", check:check(0, 46, "#7c7566", "#4d4a42"), tweed:(() => { const [p, f] = d("tweed", "#7a6650"); defs.push(p); return f; })()}[s.jacket || "solid"];
    const sh = {solid:"#eef2f6", fine:bar(6, "#f5f7fa", "#8ea6c4"), wide:bar(26, "#f5f7fa", "#7d99bb")}[s.shirt || "solid"];
    const t = {solid:"#6f2d3a", fine:bar(8, "#6f2d3a", "#d6b36a", 45), wide:bar(34, "#6f2d3a", "#d6b36a", 45)}[s.tie || "solid"];
    o.push(`<path d="M130 24L262 24L280 70L298 24L430 24V330H130Z" fill="${sh}"/><path d="M262 40H298L291 72L306 262L280 292L254 262L269 72Z" fill="${t}"/><path d="M20 330V60L150 16L236 150L196 172L236 196L268 330Z" fill="${j}" stroke="#0004"/><path d="M540 330V60L410 16L324 150L364 172L324 196L292 330Z" fill="${j}" stroke="#0004"/><path d="M196 26L262 24L280 62L248 104Z" fill="${sh}" stroke="#0003"/><path d="M364 26L298 24L280 62L312 104Z" fill="${sh}" stroke="#0003"/>`);
    let all = `<defs>${defs.join("")}</defs>${o.join("")}`;
    if (s.far === "1") { const [b, u] = soft(4.5); all = `<defs>${b}</defs><g ${u}>${all}</g>`; }
    return svg(560, 330, all);
  }

  /* ---------- 妆品与质地 ---------- */
  function texture(s = {}) {
    const skin = SKIN[s.skin] || SKIN.b, o = [], defs = [], c = s.color || skin, op = {sheer:.42, mid:.72, full:.96}[s.cover || "mid"], brown = mix(skin, "#4a2415", .5);
    const [b, u] = soft(3), [b2, u2] = soft(9); defs.push(b, b2);
    const dots = [[90, 90], [150, 130], [210, 82], [262, 150], [330, 96], [386, 142], [446, 88], [120, 190], [188, 214], [250, 222], [312, 200], [372, 224], [430, 196], [480, 150], [70, 150]];
    o.push(`<rect x="24" y="24" width="512" height="262" rx="18" fill="${skin}"/>`, dots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${3 + i % 3}" fill="${brown}"/>`).join(""), `<ellipse cx="400" cy="170" rx="46" ry="30" fill="${mix(skin, "#c23b32", .45)}" ${u2}/>`);
    const smear = "M150 76C250 60 430 64 486 92C506 130 500 200 470 232C380 252 230 250 158 234C136 190 134 120 150 76Z";
    o.push(`<path d="${smear}" fill="${c}" opacity="${op}"/>`);
    if (s.finish === "dew") o.push(`<path d="M190 106C270 84 380 90 440 110C380 104 270 104 190 126Z" fill="#fff" opacity=".8" ${u}/><path d="M220 210C290 218 370 218 430 206" stroke="#fff" stroke-width="5" opacity=".5" fill="none" ${u}/>`);
    if (s.finish === "satin") o.push(`<path d="M196 112C280 96 380 100 436 116C380 112 280 114 196 132Z" fill="#fff" opacity=".4" ${u2}/>`);
    if (s.finish === "shimmer") o.push(Array.from({length:70}, (_, i) => `<circle cx="${160 + (i * 73) % 320}" cy="${86 + (i * 47) % 144}" r="${1 + i % 3 * .7}" fill="#fffbe8" opacity="${.5 + i % 4 * .15}"/>`).join(""));
    o.push(`<path d="M150 50V264" stroke="${MARK}" stroke-width="1.6" stroke-dasharray="6 5"/>`, txt(88, 308, "未上妆", {size:14}), txt(330, 308, `${{sheer:"轻薄", mid:"中等", full:"高"}[s.cover || "mid"]}遮盖 · ${{dew:"水光", satin:"柔光", matte:"哑光", shimmer:"珠光"}[s.finish || "satin"]}`, {size:14}));
    return svg(560, 322, `<defs>${defs.join("")}</defs>` + o.join(""));
  }
  const PACK = {
    bottle:"M34 40H66V104H34ZM40 24H60V40H40ZM46 14H54V24H46Z", tube:"M34 30L66 30L60 96H40ZM42 96H58V108H42Z", jar:"M26 56H74V100H26ZM22 40H78V56H22Z", compact:"M18 70A32 12 0 0 1 82 70A32 12 0 0 1 18 70ZM20 62L26 22H74L80 62Z", stick:"M38 62H62V108H38ZM42 62V34L58 22V62Z",
    pencil:"M46 14L54 14L56 92L50 108L44 92Z", wand:"M42 52H58V108H42ZM48 52V20H52V52ZM44 14H56V30H44Z", palette:"M14 40H86V88H14Z", spray:"M34 46H66V106H34ZM42 30H58V46H42ZM58 32H70V38H58Z", oil:"M36 48H64V106H36ZM44 34H56V48H44ZM40 22H66V30H56V34H44V30H40Z",
  };
  const ITEM = {
    shirt:"M38 16L50 28L62 16L76 21C85 26 88 36 90 48L95 88L83 91L75 56V108H25V56L17 91L5 88L10 48C12 36 15 26 24 21ZM50 28V108M38 16L36 34L50 28L64 34L62 16", tee:"M38 16C42 28 58 28 62 16L76 21C85 26 89 36 93 50L78 56L75 52V108H25V52L22 56L7 50C11 36 15 26 24 21Z", knit:"M38 16C42 28 58 28 62 16L76 21C85 26 88 36 90 48L95 90L82 92L75 58V108H25V58L18 92L5 90L10 48C12 36 15 26 24 21ZM25 100H75M36 20C42 34 58 34 64 20",
    trouser:"M30 16H70L76 106H56L50 46L44 106H24ZM30 26H70", coat:"M38 10L50 42L62 10L77 16C86 21 88 31 90 43L95 80L83 83L76 52L80 114H20L24 52L17 83L5 80L10 43C12 31 14 21 23 16ZM50 42V114M38 10L32 30L42 34M62 10L68 30L58 34M30 72H42M58 72H70", jacket:"M38 16L50 56L62 16L77 21C86 26 88 36 90 48L95 88L83 91L76 58L78 104C66 108 56 106 50 98C44 106 34 108 22 104L24 58L17 91L5 88L10 48C12 36 14 26 23 21ZM50 56V98M38 16L31 38L40 42M62 16L69 38L60 42M30 76H42M58 76H70",
    skirt:"M36 18H64L82 100H18ZM44 20L38 98M56 20L62 98", dress:"M38 14C44 24 56 24 62 14L72 24L64 48L82 108H18L36 48L28 24Z", shoe:"M14 58C26 60 34 54 42 46L58 60C70 66 86 68 88 80H14ZM14 80H88V88H14Z", boot:"M30 18H54V60C66 64 86 68 88 84H30ZM30 84H88V92H30Z",
    bag:"M18 46H82V100H18ZM34 46C34 22 66 22 66 46", pack:"M26 34H74V104H26ZM34 64H66V94H34ZM42 34C42 20 58 20 58 34", glass:"M10 48H42V70C34 78 16 78 12 70ZM90 48H58V70C66 78 84 78 88 70ZM42 54H58", hat:"M22 66C22 30 78 30 78 66ZM8 66H92V74H8Z",
    scarf:"M30 18H70V42H30ZM36 42H52V104H36ZM56 42H68V86H56Z", tie:"M42 14H58L54 28L64 88L50 106L36 88L46 28Z", cuff:"M26 46A16 16 0 1 0 26 78A16 16 0 1 0 26 46ZM44 62H70M70 50V74", belt:"M8 52H92V70H8ZM38 46H62V76H38Z", brace:"M34 12L50 56L66 12M50 56V80M36 104L50 80L64 104",
    watch:"M38 8H62L64 32H36ZM36 88H64L62 112H38ZM50 30A30 30 0 1 0 50 90A30 30 0 1 0 50 30ZM50 44V60L62 66", glove:"M30 106V60L22 42L30 38L38 54V22H46V52V16H54V52V22H62V54L64 32H72V70L66 106Z", ring:"M50 36A30 30 0 1 0 50 96A30 30 0 1 0 50 36ZM50 46A20 20 0 1 1 50 86A20 20 0 1 1 50 46ZM38 22H62L56 38H44Z", sock:"M36 12H64V62L86 86C90 98 78 106 68 102L36 72Z",
  };
  const icon = k => { const d = ITEM[k] || PACK[k] || ITEM.shirt; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };
  // 同一件单品的三处细节：把要看的位置圈出来。
  function detail(s = {}) {
    const k = s.item || "shirt", d = ITEM[k] || PACK[k], o = [`<g transform="translate(150 20) scale(2.6)"><path d="${d}" fill="${s.fill || "#d5dbe0"}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/></g>`];
    const at = {shirt:{a:[64, 34, "领尖"], b:[75, 54, "袖窿"], c:[50, 80, "门襟"]}, trouser:{a:[64, 70, "大腿"], b:[50, 46, "裆部"], c:[66, 104, "裤口"]}, jacket:{a:[80, 24, "肩线"], b:[66, 40, "驳领"], c:[64, 76, "口袋"]}, coat:{a:[82, 24, "肩袖"], b:[50, 66, "门襟"], c:[78, 112, "衣长"]}, knit:{a:[56, 26, "领口"], b:[75, 56, "肩袖接缝"], c:[60, 104, "罗纹"]}, shoe:{a:[82, 74, "鞋头"], b:[46, 50, "系带片"], c:[30, 84, "鞋底"]}, bag:{a:[50, 28, "提手"], b:[66, 46, "开口"], c:[50, 98, "包底"]}, glass:{a:[26, 48, "上框"], b:[50, 54, "鼻桥"], c:[90, 52, "铰链"]}, tie:{a:[50, 20, "结"], b:[52, 62, "宽度"], c:[50, 102, "长度"]}, watch:{a:[50, 60, "表盘"], b:[66, 32, "表耳"], c:[50, 104, "表带"]}, dress:{a:[50, 20, "领口"], b:[62, 48, "腰线"], c:[78, 104, "下摆"]}}[k] || {a:[50, 30, "上"], b:[60, 60, "中"], c:[50, 96, "下"]};
    for (const [key, [x, y, t]] of Object.entries(at)) { const on = s.at === key || s.at === "all"; const X = 150 + x * 2.6, Y = 20 + y * 2.6; o.push(`<circle cx="${X}" cy="${Y}" r="${on ? 20 : 9}" fill="none" stroke="${on ? MARK : "#8a8276"}" stroke-width="${on ? 3.4 : 2}"/>`); if (on) o.push(`<path d="M${X + 20} ${Y}H452" stroke="${MARK}" stroke-width="1.6"/>${txt(458, Y + 5, t, {at:"start", fill:MARK, bold:1, size:17})}`); }
    return svg(560, 350, o.join(""));
  }

  /* ---------- 香氛 ---------- */
  const NOTES = {citrus:["佛手柑、柠檬", "薰衣草、迷迭香", "香根草、檀香"], floral:["醛香、柑橘", "玫瑰、茉莉", "檀香、香草"], amber:["佛手柑", "鸢尾、茉莉", "香草、零陵香豆"], woody:["葡萄柚", "胡椒、天竺葵", "雪松、香根草"], green:["无花果叶", "绿叶与果肉", "雪松、木质"]};
  function scent(s = {}) {
    const f = NOTES[s.family] || NOTES.citrus, k = {light:.62, mid:.82, rich:1}[s.strength || "mid"], t = {"0":0, "30":1, "180":2, "480":3}[s.at || "0"], o = [];
    const long = {light:.66, mid:.84, rich:1}[s.strength || "mid"], X = [70, 190, 340, 500], base = 262;
    const curve = (pts, c, op) => `<path d="M70 ${base}${pts.map(([x, y], i) => { const [px, py] = i ? pts[i - 1] : [70, base]; const m = (px + x) / 2; return `C${m.toFixed(1)} ${py.toFixed(1)} ${m.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }).join("")}L${pts[pts.length - 1][0]} ${base}Z" fill="${c}" opacity="${op}"/>`;
    const h = v => base - 190 * v * k;
    o.push(curve([[86, h(1)], [150, h(.55)], [230 * long + 30, h(.1)], [280 * long + 30, base]], "#e0b13a", .72), curve([[100, h(.35)], [200, h(.86)], [320 * long + 30, h(.5)], [470 * long, base]], "#c86d6a", .6), curve([[110, h(.12)], [240, h(.4)], [360, h(.62 * long)], [460, h(.46 * long)], [520, h(.3 * long * long)]], "#6d5a84", .6));
    o.push(`<path d="M70 50V${base}H530" fill="none" stroke="${INK}" stroke-width="2"/>`, ["刚喷上", "约 30 分钟", "约 3 小时", "约 8 小时"].map((v, i) => txt(X[i] + (i === 0 ? 10 : 0), 286, v, {size:13})).join(""), txt(40, 60, "浓", {size:13}), txt(40, base, "淡", {size:13}));
    o.push(`<path d="M${X[t]} 46V${base}" stroke="${MARK}" stroke-width="2.4"/><circle cx="${X[t]}" cy="46" r="6" fill="${MARK}"/>`);
    o.push([["前调", f[0], "#e0b13a"], ["中调", f[1], "#c86d6a"], ["后调", f[2], "#6d5a84"]].map(([a, b, c], i) => `<rect x="72" y="${306 + i * 24}" width="14" height="14" fill="${c}"/>${txt(94, 318 + i * 24, a + "　" + b, {at:"start", size:14})}`).join(""));
    return svg(560, 384, o.join(""));
  }
  function wheel(s = {}) {
    const g = [["花香", "#d88a94"], ["琥珀", "#b9703a"], ["木质", "#6c7350"], ["清新", "#6fa3ad"]], o = [], pick = s.family;
    g.forEach(([n, c], i) => { const a0 = (i * 90 - 45) * Math.PI / 180, a1 = (i * 90 + 45) * Math.PI / 180, on = pick === n, r = on ? 138 : 124, q = (r, a) => `${(160 + r * Math.sin(a)).toFixed(1)} ${(155 - r * Math.cos(a)).toFixed(1)}`; o.push(`<path d="M${q(r, a0)}A${r} ${r} 0 0 1 ${q(r, a1)}L${q(44, a1)}A44 44 0 0 0 ${q(44, a0)}Z" fill="${c}" opacity="${!pick || on ? 1 : .42}" stroke="${BACK}" stroke-width="4"/>${txt(160 + 86 * Math.sin(i * Math.PI / 2), 161 - 86 * Math.cos(i * Math.PI / 2), n, {fill:!pick || on ? "#fff" : INK, bold:1, size:18})}`); });
    const t = {花香:["玫瑰、茉莉、橙花、鸢尾", "邻近清新与琥珀"], 琥珀:["香草、树脂、零陵香豆、辛料", "邻近花香与木质"], 木质:["檀香、雪松、香根草、苔藓", "邻近琥珀与清新"], 清新:["柑橘、香草植物、水感、绿叶", "邻近木质与花香"]}[pick];
    if (t) o.push(txt(322, 120, pick, {at:"start", bold:1, size:22}), txt(322, 154, t[0], {at:"start"}), txt(322, 184, t[1], {at:"start"}));
    return svg(560, 310, o.join(""));
  }
  function room(s = {}) {
    const n = Number(s.spray || 1), place = s.place || "class", r = {1:60, 2:104, 4:176}[n], o = [], seats = {class:[5, 4, 88, 62], lift:[2, 2, 56, 56], dinner:[2, 1, 150, 90]}[place];
    o.push(`<rect x="30" y="30" width="500" height="290" fill="#f6f3ec" stroke="#8a8276" stroke-width="3"/>`);
    const px = place === "class" ? 280 : 250, py = place === "class" ? 70 : 150;
    const [d, u] = soft(8);
    o.push(`<defs>${d}</defs><circle cx="${px}" cy="${py}" r="${r}" fill="#b58ac0" opacity=".34" ${u}/><circle cx="${px}" cy="${py}" r="${r * .5}" fill="#9d68ad" opacity=".4" ${u}/>`);
    for (let j = 0; j < seats[1]; j++) for (let i = 0; i < seats[0]; i++) { const x = place === "class" ? 104 + i * 88 : px + 70 + i * seats[2], y = place === "class" ? 142 + j * 46 : py + j * seats[3], near = Math.hypot(x - px, y - py) < r; o.push(`<circle cx="${x}" cy="${y}" r="13" fill="${near ? "#9d68ad" : "#b9b3a7"}"/>`); }
    o.push(`<circle cx="${px}" cy="${py}" r="16" fill="${CO.navy}"/>`, txt(280, 348, `${n} 喷的示意范围，紫色座位大致能闻到`, {size:14}));
    return svg(560, 362, o.join(""));
  }
  function bars(s = {}) {
    const rows = typeof s.rows === "string" ? s.rows.split(";").map(r => r.split(":")) : s.rows || [], max = Math.max(...rows.map(r => Number(r[1]))), o = [];
    rows.forEach(([n, v, t], i) => { const y = 36 + i * 54; o.push(txt(26, y + 20, n, {at:"start", size:15}), `<rect x="210" y="${y}" width="${Math.max(4, 250 * v / max)}" height="28" fill="${i === Number(s.on ?? -1) ? "#b3563c" : "#5f7488"}"/>`, txt(220 + Math.max(4, 250 * v / max), y + 20, t || v, {at:"start", size:15})); });
    return svg(560, 40 + rows.length * 54 + 10, o.join(""));
  }
  function week(s = {}) {
    const w = Number(s.week || 1), plan = [[1, 5], [1, 8], [1, 12], [2, 8]], o = [];
    plan.forEach(([set, rep], i) => { const x = 62 + i * 122, on = i + 1 === w; for (let k = 0; k < set; k++) o.push(`<rect x="${x + k * 42}" y="${236 - rep * 14}" width="36" height="${rep * 14}" fill="${on ? "#b3563c" : "#8fa0ad"}"/>${txt(x + 18 + k * 42, 228 - rep * 14, rep + " 次", {size:13})}`); o.push(txt(x + (set * 42 - 6) / 2, 260, `第 ${i + 1} 周`, {bold:on, size:15})); });
    o.push(`<path d="M40 236H530" stroke="${INK}" stroke-width="2"/>`, txt(280, 30, `${plan[w - 1][0]} 组，每组约 ${plan[w - 1][1]} 次，结束时还能再做两三次`, {size:16}));
    return svg(560, 282, o.join(""));
  }
  /* 八册封面，用同一套图示拼出来。 */
  const crop = (code, x, y, w, h, vx, vy, vw, vh) => code.replace(/<svg [^>]*>/, `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid slice">`);
  const COVER = {
    P32:() => crop(scene({lamp:"on", spots:"0"}), 0, 0, 720, 460, 0, 20, 560, 358),
    P33:() => [head({hair:"bun", skin:"a", nolight:1}), head({hair:"part", skin:"b", view:"side", glasses:"thin", nolight:1, light:"left"}), head({hair:"curl", skin:"d", nolight:1, beard:"short"})].map((s, i) => crop(s, i * 240, 0, 240, 460, 90, 0, 240, 460)).join(""),
    P34:() => { const a = {hair:"bun", skin:"a", zoom:1, nolight:1, marks:"freckle+red"}; return crop(head(a), 0, 0, 360, 460, 0, 0, 210, 268) + crop(head({...a, conceal:"1", brow:"fill", eye:"line", blush:"high", lip:"rose", hi:"1"}), 360, 0, 360, 460, 210, 0, 210, 268); },
    P35:() => crop(posture({pose:"up"}), 0, 0, 720, 460, 20, 50, 540, 345),
    P36:() => [{coat:"blazer", tie:"1", bottom:"straight"}, {coat:"cardigan", bottom:"skirt", shoes:"loafer", hair:"bob", build:"b", skin:"a"}, {coat:"work", inner:"tee", bottom:"jeans", shoes:"boot", build:"c", skin:"c", hair:"curl"}, {coat:"trench", inner:"turtle", bottom:"wide", shoes:"loafer", skin:"d", hair:"bob"}].map((s, i) => crop(outfit(s), i * 180, 0, 180, 460, 40, 0, 220, 560)).join(""),
    P37:() => [["#27364f", "twill"], ["#74303b", "satin"], ["#bb9468", "knit"], ["#3e5b4a", "tweed"], ["#a9c3dc", "plain"], ["#6a6b45", "twill"]].map(([c, k], i) => { const [d, f] = weave(k, c); return `<defs>${d}</defs><rect x="${i * 120}" y="0" width="120" height="${[460, 380, 430, 340, 460, 400][i]}" fill="${f}"/>`; }).join("") + Object.values(SKIN).map((c, i) => `<circle cx="${150 + i * 140}" cy="404" r="40" fill="${c}" stroke="${BACK}" stroke-width="6"/>`).join(""),
    P38:() => ["jacket", "shirt", "knit", "trouser", "shoe", "bag", "glass", "watch", "scarf", "hat"].map((k, i) => `<g transform="translate(${34 + i % 5 * 134} ${42 + (i > 4 ? 206 : 0)}) scale(1.24)"><path d="${ITEM[k]}" fill="${["#3c4a5c", "#dfe6ec", "#bb9468", "#5b5f66", "#7b5234", "#8a6a49", "none", "#c9cdd0", "#74303b", "#6a6b45"][i]}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></g>`).join(""),
    P39:() => ["bottle", "tube", "jar", "compact", "stick", "pencil", "wand", "palette", "spray", "oil"].map((k, i) => `<g transform="translate(${34 + i % 5 * 134} ${42 + (i > 4 ? 206 : 0)}) scale(1.24)"><path d="${PACK[k]}" fill="${["#dfae86", "#e9d9c4", "#f4f2ec", "#c9a0a0", "#b3262c", "#6b4a3a", "#7d2b3f", "#b9703a", "#a9c3dc", "#e0b13a"][i]}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></g>`).join(""),
  };
  const cover = s => svg(720, 460, COVER[s.id]());
  return {head, outfit, pair, closet, posture, move, frame, scene, pattern, swatch, hue, cloth, texture, detail, scent, wheel, room, bars, week, cover, icon, lstar, CO, SKIN};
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
  // 从艺谱迁来的课，第一次打开时把旧站留下的进度、作答和笔记带过来。旧记录保持原样。
  const carry = C.lessons.filter(l => l.old);
  if (carry.length && !state.moved) {
    const study = [read("yilin-v1"), read("yilin-moved-v1")], paper = read("prismind.read.Yilin.v1");
    for (const l of carry) {
      const key = l.code + "." + (l.tasks.findIndex(t => t.origin) + 1), t = tasks.get(key), page = isMap(paper[l.old]) ? paper[l.old] : {};
      if (page.done || study.some(s => s.progress?.[l.old]?.done)) state.done[l.code] ||= 1;
      if (typeof page.note === "string" && page.note.trim()) state.notes[l.code] ||= page.note;
      const memo = study.map(s => s.progress?.[l.old]?.transfer).find(x => typeof x === "string" && x.trim());
      if (memo) state.notes[l.code] ||= memo;
      const said = study.flatMap(s => Array.isArray(s.answers?.[l.old]) ? s.answers[l.old] : []).at(-1)?.answer;
      const at = Number.isInteger(page.answer) ? page.answer : t ? t.options.findIndex(o => o[0] === said) : -1;
      if (t && at >= 0 && at < t.options.length && !state.quiz[key]) state.quiz[key] = {picks:[at], sent:true, first:[at], last:[at]};
    }
    state.moved = 1;
    save();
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
    return {tone:"Rust", title:"", focus:at ? "ch" + at : "", html:`<section class="cover"><div><h1>${C.title}</h1><p class="sub">${C.subtitle}</p><p>${C.intro}</p>
      <p class="facts">${C.facts}${done ? `，已学 ${done} 课` : ""}</p>
      <div class="acts"><a class="go" href="#lesson/${next.code}">${state.last ? "继续" : "从头开始"}　${next.title}</a></div></div>
      <figure><img src="${C.cover}" width="${C.coverSize[0]}" height="${C.coverSize[1]}" alt="${esc(C.coverAlt)}"></figure></section>
      ${reviewList()}
      <p class="lead">${C.lead}</p>
      ${C.chapters.map(c => `<section class="chapter" data-tone="${c.tone}" id="ch${c.code}" tabindex="-1"><div><h2>${c.title}</h2><p class="deck">${c.deck}</p></div>
        <ol class="rows">${c.lessons.map(x => row(lessons.get(x))).join("")}</ol></section>`).join("")}
      <nav class="shelf" aria-label="美谱八册"><h2>美谱八册</h2><ol>${C.shelf.map(([id, name]) => `<li><a href="${id === C.id ? "#home" : "../" + id + "/index.html"}"${id === C.id ? ' aria-current="page"' : ""}>${name}</a></li>`).join("")}</ol></nav>`};
  }

  /* 互动。图由 Figures 画，按钮只改状态；这里的选择不计分。 */
  const live = new Map();
  const button = (attrs, text, on) => `<button type="button" ${attrs} aria-pressed="${!!on}">${text}</button>`;
  function labView(b) {
    const s = live.get(b), open = !b.ask || s.seen !== undefined, said = [];
    const holds = w => Object.entries(w).every(([k, v]) => String(s.now[k] ?? "") === v);
    for (const c of b.ctl.filter(c => holds(c.when))) { const o = c.options.find(o => o[0] === s.now[c.key]); if (o) said.push([c.label + "：" + o[1], o[2], c.key]); }
    for (const [k, v, name, say] of b.on) if (s.now[k] === v) said.push([name, say, k]);
    const rules = b.rules.filter(([w]) => holds(w)).map(r => r[1]);
    said.sort((x, y) => (y[2] === s.at) - (x[2] === s.at));
    return `<div class="stage">${Figures[b.fn](s.now)}</div><div class="panel">
      ${b.ask && !open ? `<fieldset class="ctl"><legend>${b.ask.q}</legend><div>${b.ask.options.map((o, i) => button(`data-seen="${i}"`, o)).join("")}</div></fieldset><p class="skipper"><button type="button" data-seen="-1">跳过，直接对照</button></p>` : ""}
      ${b.ask && open ? `<p class="seen">${s.seen >= 0 ? `你先看到的是${b.ask.options[s.seen]}。` : ""}${b.ask.reveal}</p>` : ""}
      ${open ? b.ctl.map((c, i) => !holds(c.when) ? "" : `<fieldset class="ctl"><legend>${c.label}</legend><div>${c.options.map((o, j) => button(`data-set="${i},${j}"`, o[1], s.now[c.key] === o[0])).join("")}</div></fieldset>`).join("") +
        (b.on.length ? `<fieldset class="ctl"><legend>分层开关</legend><div>${b.on.map(([k, v, name], i) => button(`data-on="${i}"`, name, s.now[k] === v)).join("")}</div></fieldset>` : "") : ""}
      ${open ? `<div class="saying" role="status">${rules.map(r => `<p class="rule">${r}</p>`).join("")}${said.slice(0, 2).map(([a, t]) => `<p><b>${a}</b>　${t}</p>`).join("")}</div>
      <p class="skipper"><button type="button" data-reset>回到起点</button></p>` : ""}</div>`;
  }
  function blindView(b) {
    const s = live.get(b), n = b.needs[s.need], shown = s.pick !== undefined;
    return `<div class="wide-panel"><fieldset class="ctl"><legend>先定场合</legend><div>${b.needs.map((x, i) => button(`data-need="${i}"`, x[0], i === s.need)).join("")}</div></fieldset>
      <ul class="blind">${b.cards.map(([icon, clue, name, why, url], i) => `<li class="${shown && n[1].includes(i) ? "fit" : ""}${s.pick === i ? " mine" : ""}"><i>${Figures.icon(icon)}</i><p>${clue}</p>
        ${shown ? `<p class="brandname"><b>${name}</b></p><p class="why">${why}${url ? `　<a class="ext" href="${url}" target="_blank" rel="noopener">资料</a>` : ""}</p>` : button(`data-pick="${i}"`, "选这件")}</li>`).join("")}</ul>
      <div class="saying" role="status">${shown ? `<p class="rule">${n[1].includes(s.pick) ? "你选的这件符合这个场合的条件。" : "换个理由也能穿它，只是这个场合的条件更偏向带框的几件。"}${n[2]}</p>` : "<p>只看面料、结构和场合来选，选完再揭示品牌。</p>"}</div>
      ${shown ? '<p class="skipper"><button type="button" data-again>遮住品牌，再选一次</button></p>' : ""}</div>`;
  }
  const parts = v => v.split(/、/);
  function filterView(b) {
    const s = live.get(b), hit = b.rows.filter(r => b.facets.every(([, col], i) => !s.by[i] || parts(r[col]).includes(s.by[i])));
    return `<div class="wide-panel">${b.facets.map(([name, col], i) => `<fieldset class="ctl"><legend>${name}</legend><div>${button(`data-by="${i},"`, "不限", !s.by[i])}${
        [...new Set(b.rows.flatMap(r => parts(r[col])))].map(v => button(`data-by="${i},${esc(v)}"`, v, s.by[i] === v)).join("")}</div></fieldset>`).join("")}
      <p class="count" role="status">${hit.length ? `${hit.length} 项符合` : "没有同时符合的，放宽一个条件再看"}</p>
      <div class="scroll"><table class="data goods"><thead><tr>${b.cols.map(c => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${hit.map(r => `<tr>${r.slice(0, -1).map((x, i) => i ? `<td${b.facets.some(f => f[1] === i) ? ' class="key"' : ""} data-h="${b.cols[i]}">${x}</td>` : `<th scope="row">${r.at(-1) ? `<a class="ext" href="${r.at(-1)}" target="_blank" rel="noopener">${x}</a>` : x}</th>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  }
  const views = {lab:labView, blind:blindView, filter:filterView};
  const fresh = b => b.t === "lab" ? {now:{...b.base}} : b.t === "blind" ? {need:0} : {by:[]};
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
    if (d.seen !== undefined) { s.seen = Number(d.seen); keep = "[data-set],[data-on]"; }
    else if (d.set) { const [i, j] = d.set.split(",").map(Number), c = b.ctl[i], o = c.options[j];
      for (const x of c.options) for (const k of Object.keys(x[3])) b.base[k] === undefined ? delete s.now[k] : s.now[k] = b.base[k];
      Object.assign(s.now, {[c.key]:o[0]}, o[3]); s.at = c.key; }
    else if (d.on !== undefined) { const [k, v] = b.on[d.on]; if (s.now[k] === v) b.base[k] === undefined || b.base[k] === v ? delete s.now[k] : s.now[k] = b.base[k]; else s.now[k] = v; s.at = k; }
    else if (d.need !== undefined) { s.need = Number(d.need); delete s.pick; }
    else if (d.pick !== undefined) { s.pick = Number(d.pick); keep = "[data-again]"; }
    else if (d.by !== undefined) { const [i, v] = d.by.split(/,(.*)/s); s.by[i] = v; }
    else if (d.again !== undefined) { delete s.pick; keep = "[data-pick]"; }
    else if (d.reset !== undefined) { const seen = s.seen; live.set(b, {...fresh(b), seen}); }
    else return;
    const y = at.getBoundingClientRect().top;
    box.querySelector(".bench").innerHTML = views[b.t](b);
    const again = box.querySelector(keep);
    if (again) { again.focus({preventScroll:true}); if (!/seen|pick|again/.test(keep)) scrollBy(0, again.getBoundingClientRect().top - y); }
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
      <div class="study"><article class="read"><p class="no">${l.code}<span>${l.kind}</span></p><h1>${l.title}</h1>
      <p class="scene">${l.scene}</p>
      <p class="lookfor"><b>看一看</b>${l.look}</p>
      <p class="lead"></p>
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
