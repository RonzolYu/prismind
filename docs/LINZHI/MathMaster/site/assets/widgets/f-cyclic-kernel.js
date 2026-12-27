// F08 先按整数做三个乘积和，最后一步才归一化，方便逐项手算。
MM.widget("f-cyclic-kernel", host => {
  const index = [0, 1, 2], mod = i => (i + 3) % 3;
  const group = (cls, name, labels) => '<div class="presets ' + cls + '" role="group" aria-label="' + name + '">' +
    labels.map(s => '<button type="button">' + s + '</button>').join("") + '</div>';
  const editor = (label, original) => '<span>' + label + '</span>' + original.map((x, i) =>
    '<select aria-label="' + label + '第 ' + i + ' 项">' +
    [-3, -2, -1, 0, 1, 2, 3].map(v => '<option value="' + v + '"' + (v === x ? ' selected' : '') +
      '>' + MM.number(v) + '</option>').join("") + '</select>').join("");
  const disk = label => '<figure><figcaption>' + label + '</figcaption>' +
    '<svg viewBox="0 0 252 204" role="img"></svg><div></div></figure>';
  host.innerHTML = [
    '<div class="f08-grid"><span>编号</span><span>0</span><span>1</span><span>2</span>',
    editor("输入 f", [1, 2, 0]), editor("核 ψ", [1, 0, -1]), '</div>',
    '<div class="f08-options">',
    group("f08-kind", "核的方向", ["卷积", "相关"]),
    '<label><input type="checkbox">归一化</label></div>',
    group("f08-shift", "移动输入", ["不移", "移 1 格", "移 2 格"]),
    '<div class="f08-disks">', disk("移动后的输入"), disk("重新计算的输出"), '</div>',
    group("f08-at", "查看输出位置", ["g = 0", "g = 1", "g = 2"]),
    '<div class="f08-grid f08-calc"></div>',
    '<div class="f08-status" role="status"></div>',
    '<div class="presets f08-reset"><button type="button">还原例 2</button></div>'
  ].join("");
  const entries = [...host.querySelectorAll("select")];
  const normalized = host.querySelector("input");
  const diagrams = host.querySelectorAll("svg");
  const settings = { kind: 0, shift: 0, at: 0 };
  const buttons = key => host.querySelectorAll(".f08-" + key + " button");
  const tuple = v => "(" + v.join(", ") + ")";
  const move = (v, a) => index.map(i => v[mod(i - a)]);
  const sum = v => v.reduce((x, y) => x + y, 0);

  // 读数写成分数。分母只可能是 1 或 3。
  const format = v => normalized.checked && v % 3 !== 0 ? MM.number(v) + "/3" :
    MM.number(normalized.checked ? v / 3 : v);

  function ring(svg, values, original, active, label) {
    svg.replaceChildren();
    const highlight = "var(--orange)";
    MM.svg("circle", { cx: 126, cy: 112, r: 76, fill: "none", stroke: "var(--axis)", "stroke-width": 2 }, svg);
    for (const i of index) {
      const angle = i * 2 * Math.PI / 3;
      const x = Math.sin(angle), y = -Math.cos(angle);
      const cx = 126 + 76 * x, cy = 112 + 76 * y;
      const color = active === i ? highlight : "var(--g)";
      MM.svg("path", { d: "M119 30L133 36L119 42Z", fill: "var(--mut)",
        transform: "rotate(" + (60 + 120 * i) + " 126 112)" }, svg);
      MM.svg("circle", { cx, cy, r: 30, stroke: color, "stroke-width": active === i ? 3 : 1.5,
        fill: active === i ? "var(--tan)" : "var(--mint)" }, svg);
      MM.svg("text", { x: cx, y: cy + 6, fill: color, "font-size": 19, "font-weight": 650,
        "text-anchor": "middle" }, svg).textContent = values[i];
      MM.svg("text", { x: 126 + 30 * x, y: 117 + 30 * y, fill: "var(--mut)", "font-size": 16,
        "text-anchor": "middle" }, svg).textContent = i;
    }
    svg.setAttribute("aria-label", label + tuple(values));
    svg.nextElementSibling.textContent = "移动前 " + tuple(original);
  }

  function draw() {
    const { kind, shift, at } = settings;
    Object.keys(settings).forEach(key => buttons(key).forEach((b, i) =>
      b.setAttribute("aria-pressed", String(i === settings[key]))));
    const f = entries.slice(0, 3).map(e => +e.value), psi = entries.slice(3).map(e => +e.value);
    const kernelIndex = (g, h) => mod(kind ? h - g : g - h);
    const products = (v, g) => v.map((x, h) => x * psi[kernelIndex(g, h)]);
    const apply = v => index.map(g => sum(products(v, g)));
    const input = move(f, shift), original = apply(f);
    const computed = apply(input), expected = move(original, shift);
    ring(diagrams[0], input.map(x => MM.number(x)), f.map(x => MM.number(x)), -1, "移动后的输入");
    ring(diagrams[1], computed.map(format), original.map(format), at, "重新计算的输出");

    const idx = index.map(h => kernelIndex(at, h));
    const table = host.querySelector(".f08-calc");
    table.replaceChildren();
    function row(name, v) {
      [name, ...v.map(x => MM.number(x))].forEach(value => {
        const cell = document.createElement("span");
        cell.textContent = value;
        table.append(cell);
      });
    }
    row("位置 h", index);
    row("移动后 f", input);
    row(kind ? "h − g" : "g − h", idx);
    row("对应核值", idx.map(i => psi[i]));
    row("乘积", products(input, at));
    const equation = products(input, at).map((x, i) => i && x < 0 ? "(" + MM.number(x) + ")" : MM.number(x)).join(" + ");
    const status = host.querySelector(".f08-status");
    const line = document.createElement("b");
    line.textContent = "y(" + at + ") = " + (normalized.checked ? "(" + equation + ") ÷ 3" : equation) +
      " = " + format(computed[at]);
    status.replaceChildren(line, document.createElement("br"),
      "先算再移 " + tuple(expected.map(format)) + "，与重新计算的三个值" +
      (computed.every((v, i) => v === expected[i]) ? "完全一致。" : "有差异。"));
  }

  Object.keys(settings).forEach(key => buttons(key).forEach((b, i) =>
    b.addEventListener("click", () => { settings[key] = i; draw(); })));
  [...entries, normalized].forEach(e => e.addEventListener("change", draw));
  buttons("reset")[0].addEventListener("click", () => {
    entries.forEach((e, i) => e.value = [1, 2, 0, 1, 0, -1][i]);
    normalized.checked = false;
    settings.kind = settings.shift = settings.at = 0;
    draw();
  });
  draw();
});
