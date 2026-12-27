// H10、H11 共用同一棵树。节点编号 j 为上涨次数，路径单独保存，避免合并不同的费用历史。
MM.widget("h10-tree", host => {
  const american = host.classList.contains("h11-exercise");
  const kinds = american ? ["看跌", "看涨"] : ["看涨", "看跌", "数字看涨"];
  const u = 1.2, d = .8;
  const fmt = (v, digits = 5) => MM.number(v, Math.abs(v) < 1e-5 ? 8 : digits);
  const upCount = path => path.split("涨").length - 1;

  function buildTree(n, K, R, kind) {
    if (!(d < R && R < u)) return null;
    const q = (R - d) / (u - d);
    const layers = [];
    for (let k = n; k >= 0; k--) {
      layers[k] = Array.from({length: k + 1}, (_, j) => {
        // 至多三期，股价精确到角。先消除浮点尾差，再判严格越过执行价。
        const S = Math.round(1000 * u ** j * d ** (k - j)) / 10;
        const H = kind === "数字看涨" ? Number(S > K)
          : Math.max(0, kind === "看涨" ? S - K : K - S);
        if (k === n) return {k, j, S, H, E: H, A: H, action: "到期"};
        const down = layers[k + 1][j], up = layers[k + 1][j + 1];
        const E = (q * up.E + (1 - q) * down.E) / R;
        const L = (q * up.A + (1 - q) * down.A) / R;
        const A = Math.max(L, H);
        const action = Math.abs(L - H) < 1e-10 ? "平手" : H > L ? "执行" : "继续";
        const delta = (up.E - down.E) / (up.S - down.S);
        return {k, j, S, H, E, L, A, action, delta, cash: E - delta * S, up, down};
      });
    }
    return {layers, q, R, n};
  }

  function ledger({layers, R, n}, path, rate) {
    let held = 0, cash = layers[0][0].E;
    return layers.map((row, k) => {
      const node = row[upCount(path.slice(0, k))];
      const oldCash = cash * (k ? R : 1);
      const change = k === n ? -held : node.delta - held;
      const cost = change * node.S;
      const fee = k && k !== n ? rate * Math.abs(cost) : 0;
      cash = oldCash - cost - fee;
      held = k === n ? 0 : node.delta;
      return {node, oldCash, change, cost, fee, held, cash, error: cash + held * node.S - node.E};
    });
  }

  const controls = [
    ["期数 n", 1, 3, 1, 2], ["执行价 K", 60, 150, 1, 100],
    ["每期增长 R", .78, 1.22, .01, 1.05]
  ];
  if (!american) controls.push(["中途费率", 0, .01, .0001, 0]);
  host.innerHTML = `
    <div class="presets" role="group" aria-label="合约类型">
      ${kinds.map(s => `<button type="button">${s}</button>`).join("")}
      <button type="button" class="h10-restore">恢复讲义参数</button>
    </div>
    <div class="h10-ranges">
      ${controls.map(([label, min, max, step, start]) => `<label>${label}
        <input type="range" min="${min}" max="${max}" step="${step}" value="${start}" aria-label="${label}">
        <output></output></label>`).join("")}
    </div>
    <div class="h10-warning" role="status" hidden></div>
    <div class="h10-active">
      <div class="h10-prices"></div>
      <div class="h10-route">
        <label>路径 <select aria-label="选择涨跌路径"></select></label>
        <span>${american ? "沿所选路径倒推，假定合约尚未执行" : "沿所选路径前进，仅中途调仓计费"}</span>
      </div>
      <div class="h10-key">S₀ = 100 · u = 1.2 · d = 0.8　上行是上涨，下行是下跌</div>
      <div class="h10-dates" aria-hidden="true"></div>
      <div class="h10-board" role="group" aria-label="点选任一股价节点"></div>
      <div class="h10-key">首行股价，次行${american ? "美式价值。橙色表示严格提前执行，虚线框表示平手。" : "无摩擦欧式价值。到期按股价平仓后结算。"}按节点查看明细。</div>
      <div class="h10-player"></div>
      <div class="h10-detail" aria-live="polite" aria-atomic="true"></div>
    </div>`;
  const find = cls => host.querySelector(".h10-" + cls);
  const sliders = [...host.querySelectorAll(".h10-ranges input")];
  const outputs = host.querySelectorAll(".h10-ranges output");
  const modes = [...host.querySelectorAll(".presets button:not(.h10-restore)")];
  const route = host.querySelector("select"), board = find("board");
  const paths = [], cells = [], edges = [];
  let tree, kind = kinds[0], time = 0, n = 0;
  const player = MM.steps(find("player"), {
    count: 1, label: american ? "按路径倒推" : "按路径对账",
    render(i) {
      time = american ? n - i : i;
      if (tree) render();
    }
  });
  // 点节点与拖动共用播放器的同一时间轴，选择节点也会暂停正在播放的动画。
  const cursor = find("player").querySelector('input[type="range"]');
  function seek(k) {
    cursor.value = american ? n - k : k;
    cursor.dispatchEvent(new Event("input"));
  }

  function chooseNode(k, j) {
    // 尽量保留已选历史。若经过同一节点的路径不唯一，还可用下拉框切换。
    const old = route.value;
    const candidates = paths.filter(p => upCount(p.slice(0, k)) === j);
    const distance = p => [...p].reduce((s, x, i) => s + (x === old[i] ? 0 : n - i), 0);
    route.value = candidates.sort((a, b) => distance(a) - distance(b))[0];
    seek(k);
  }

  function layout() {
    paths.length = cells.length = edges.length = 0;
    route.replaceChildren();
    for (let i = 0; i < 2 ** n; i++) {
      const path = i.toString(2).padStart(n, "0").replaceAll("0", "涨").replaceAll("1", "跌");
      paths.push(path);
      route.add(new Option(path, path));
    }
    route.value = american ? "跌".repeat(n) : "涨".repeat(n);
    const dates = find("dates");
    dates.innerHTML = Array.from({length: n + 1}, (_, k) => `<span>第 ${k} 期</span>`).join("");
    board.replaceChildren();
    dates.style.gridTemplateColumns = board.style.gridTemplateColumns = `repeat(${n + 1}, minmax(0,1fr))`;
    board.style.gridTemplateRows = `repeat(${2 * n + 1}, ${american ? 36 : 31}px)`;
    const svg = MM.svg("svg", {
      viewBox: `0 0 ${2 * n + 2} ${2 * n + 1}`, preserveAspectRatio: "none", "aria-hidden": "true"
    }, board);
    for (let k = 0; k <= n; k++) {
      for (let j = k; j >= 0; j--) {
        const x = 1 + 2 * k, y = n + k - 2 * j + .5;
        if (k < n) for (const up of [0, 1]) {
          const line = MM.svg("line", {x1: x, y1: y, x2: x + 2, y2: y + 1 - 2 * up,
            "vector-effect": "non-scaling-stroke"}, svg);
          edges.push({line, k, j, up});
        }
        const button = document.createElement("button");
        button.type = "button";
        button.className = "h10-node";
        button.style.gridColumn = k + 1;
        button.style.gridRow = Math.ceil(y);
        button.onclick = () => chooseNode(k, j);
        board.append(button);
        cells.push({button, k, j});
      }
    }
  }

  const cards = rows => rows.map(([label, value]) =>
    `<div><span>${label}</span><b>${value}</b></div>`).join("");

  function render() {
    const path = route.value;
    const log = ledger(tree, path, american ? 0 : sliders[3].valueAsNumber);
    const entry = log[time], node = entry.node;
    const root = tree.layers[0][0];
    find("prices").innerHTML = cards([
      ["上涨权重 q", fmt(tree.q)], ["期初欧式", fmt(root.E)],
      ...(american ? [["期初美式", fmt(root.A)], ["提前执行权", fmt(root.A - root.E)]]
        : [["到期误差", fmt(log[n].error, 7)]])
    ]);
    for (const {button, k, j} of cells) {
      const cur = tree.layers[k][j], v = american ? cur.A : cur.E;
      const label = american ? cur.action : "";
      const price = v > 1e-11 && v < .01 ? "&lt;0.01" : fmt(v, 2);
      button.innerHTML = `<b>${cur.S}</b><span>${price}</span>${american ? `<em>${label}</em>` : ""}`;
      button.dataset.action = label;
      button.setAttribute("aria-pressed", cur === node);
      button.setAttribute("aria-label", `第 ${k} 期，上涨 ${j} 次，股价 ${cur.S}，价值 ${fmt(v, 7)} ${label}`);
    }
    for (const {line, k, j, up} of edges) {
      const here = tree.layers[k][j] === node;
      const onPath = j === log[k].node.j && up === log[k + 1].node.j - j;
      line.classList.toggle("h10-selected", american ? here : k < time && onPath);
    }
    const title = `第 ${time} 期 · ${path.slice(0, time) || "起点"} · 股价 ${node.S}`;
    const summary = american ? exercise(node, log) : account(entry);
    find("detail").innerHTML = `<b>${title}</b><div class="h10-stats">${cards(summary.rows)}</div>${summary.text}`;
  }

  function account({node, oldCash, change, cost, fee, held, cash, error}) {
    const mature = time === n;
    const rows = [
      [mature ? "到期支付" : "无摩擦价值", fmt(node.E, 7)],
      [mature ? "平仓后持股" : "目标持股 Δ", fmt(held, 7)],
      [time ? "旧现金计息后" : "初始资本", fmt(oldCash, 7)],
      ["买入股数（卖出为负）", fmt(change, 7)],
      ["买股支出（卖出为负）", fmt(cost, 7)], ["本次费用", fmt(fee, 7)],
      [mature ? "支付前现金" : "调仓后现金", fmt(cash, 7)], ["财富减目标", fmt(error, 7)]
    ];
    const text = mature ? `现金结算，支付后结余 ${fmt(error, 7)}。` :
      `无摩擦时，现金应为 ${fmt(node.cash, 7)}。下一期涨、跌两支要备好 ${fmt(node.up.E, 7)} 和 ${fmt(node.down.E, 7)}。`;
    return {rows, text};
  }

  function exercise(node, log) {
    const rows = [
      ["立即执行", fmt(node.H)], ["继续持有", time === n ? "已到期" : fmt(node.L)],
      ["美式价值", fmt(node.A)], ["欧式价值", fmt(node.E)],
      ["提前执行权", fmt(node.A - node.E)], ["本期判断", node.action]
    ];
    let text = time === n ? "到期只剩结算，两种合约的支付相同。" :
      `用下一期美式价值 ${fmt(node.up.A)}（涨）和 ${fmt(node.down.A)}（跌）加权，除以 ${tree.R}。` +
      (node.action === "平手" ? "现在执行或继续并按最优规则行动都可以。" :
       `${node.action}比${node.action === "执行" ? "继续" : "执行"}多值 ${fmt(Math.abs(node.H - node.L))}。`);
    const first = log.findIndex(({node: v}) => v.action !== "继续");
    text += `若平手也停止，所选路径第 ${first} 期结束。`;
    if (first < time) text += "此节点展示的是此前未执行时的价值。";
    return {rows, text};
  }

  function refresh(reset = false) {
    modes.forEach((button, i) => button.setAttribute("aria-pressed", kinds[i] === kind));
    sliders.forEach((slider, i) => {
      const value = i === 3 ? fmt(slider.valueAsNumber * 100, 2) + "%" : slider.value;
      outputs[i].textContent = value;
      slider.setAttribute("aria-valuetext", value);
    });
    const [periods, K, R] = sliders.map(s => s.valueAsNumber);
    const relayout = reset || periods !== n || !tree;
    n = periods;
    tree = buildTree(n, K, R, kind);
    find("active").hidden = !tree;
    find("warning").hidden = !!tree;
    if (!tree) {
      player.reset(1);
      const high = R >= u, sign = high ? 1 : -1;
      find("warning").textContent = `无摩擦树要求 0.8 < R < 1.2。${high ? "卖空一股并存入 100" : "借入 100 买一股"}，初始零成本。下一期涨、跌两支净收益分别为 ${fmt(sign * (100 * R - 120))}、${fmt(sign * (100 * R - 80))}。已有套利，暂停定价。`;
      return;
    }
    if (relayout) {
      layout();
      player.reset(n + 1);
    } else seek(time);
  }

  sliders.forEach(input => input.oninput = () => refresh());
  modes.forEach((button, i) => button.onclick = () => { kind = kinds[i]; refresh(); });
  find("restore").onclick = () => {
    sliders.forEach((s, i) => s.value = controls[i][4]);
    kind = kinds[0];
    refresh(true);
  };
  route.onchange = () => seek(time);
  refresh();
});
