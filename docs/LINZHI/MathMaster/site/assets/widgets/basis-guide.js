// E11 每组约束只显示与几何相容的选项。质量与能量分开判断。
MM.widget("basis-guide", host => {
  const regions = [
    ["圆盘", [
      ["外圈零值", "Fourier–Bessel 基", "取 Jₘ 的正零点。圆心保留正则支，外圈模态值为零。"],
      ["外圈绝热", "导数零点与常数模态", "取 Jₘ′ 的正零点，另补常数函数。纯 Neumann 的静态载荷须满足兼容条件。"],
      ["外圈非零值", "边界提升与 Fourier–Bessel 基", "先延拓边界值，再用 Jₘ 的正零点展开剩余的零边界部分。"]
    ],["r dr dθ", "ρ(r,θ) r dr dθ"], "均匀圆盘上可用角向正交和径向 Bessel 正交。"],
    ["有限区间", [
      ["两端零值", "正弦或边界适配多项式", "常系数负二阶导数可用正弦。用多项式时，可在标准区间将同奇偶的相邻两阶相减。"],
      ["两端非零值", "线性提升与零边界基", "先减去端值间的直线，把提升对弱方程的贡献移到右端。"],
      ["齐次 Neumann", "余弦或完整 H¹ 试探空间", "保留常数方向。求 Poisson 解时检查净输入并规定均值，弱形式自然处理通量。"],
      ["周期", "Fourier 基", "按区间长度缩放频率。检查两端是否周期相容，非恒定系数可耦合各频率。"]
    ],["dx", "Chebyshev 权", "Jacobi 权", "ρ(x) dx"], "平直区间无权积分下，Legendre 正交。适配边界后重新计算 Gram 矩阵。"],
    ["矩形", [
      ["四边零值", "双正弦或适配多项式张量积", "左右与上下两对边分别施加零值。"],
      ["横向周期，纵向零值", "Fourier 与正弦的张量积", "横向保留常数模，纵向从第一正弦项开始。"],
      ["四边绝热", "双余弦与常数模态", "两方向的零号余弦共同给出常数核。"]
    ],["dx dy", "ρ(x,y) dx dy"], "矩形上均匀的 Laplace 问题可由一维模态相乘，谱值相加。"],
    ["球面", [
      ["闭曲面", "球谐函数", "按 ℓ 成组保留 2ℓ+1 个方向。球面 Poisson 问题要处理常数核。"]
    ],["球面面积", "带密度的面积"], "球半径为 R 时，面积元含 R² sin θ，特征值为 ℓ(ℓ+1)/R²。"],
    ["全直线", [
      ["两端平方可积", "缩放的 Hermite 函数", "先估计波包宽度。对二次势可配成谐振子本征基，慢衰减尾部要另做截断检验。"]
    ],["dx", "ρ(x) dx"], "Hermite 函数已含高斯因子，使用 dx 时不再额外乘高斯权。"],
    ["半直线", [
      ["原点零值", "满足端值的 Laguerre 函数组合", "在无穷远检查指数尺度，在原点用相邻标准 Laguerre 函数之差消去端值。"],
      ["原点正则", "广义 Laguerre 与径向基", "检查原点的有限能量要求和无穷远的衰减。正则性取决于方程和角模态。"]
    ],["dr", "r² dr", "ρ(r) dr"], "在 dr 下，标准 Laguerre 多项式配指数衰减因子。改变组合后重新组装质量。"],
    ["有孔区域", [
      ["全部零值", "零迹有限元与数值本征基", "对齐内外边界，消去所有 Dirichlet 自由度。"],
      ["外圈零值，孔壁绝热", "混合边界有限元基", "消去外边界上所有被零迹条件固定的自由度，孔壁的零通量由弱形式体现。"],
      ["全部绝热", "含常数方向的有限元基", "每个连通分支保留一个常数核，分支上的总输入分别要平衡。"]
    ],["面积", "带密度的面积"], "按三角形面积组装 M，再解 Kq = λMq。细化孔边和尖角，检查拟合误差。"]
  ];
  host.innerHTML = '<div class="e11-pick">' +
    ["区域","边界或尾部","质量测度"].map(title=>'<label>'+title+'<select></select></label>').join("")+
    '</div><div class="e11-result" aria-live="polite"><small>可先试用</small><strong></strong><p></p><p></p></div>' +
    '<div class="ep-message">换区域会重置后两项。密度 ρ 取正且有界、远离零；端点奇异权单独讨论。所有候选均须检查能量是否有限。</div>';
  const [area,edge,mass]=host.querySelectorAll("select");
  const [boundary,metric]=host.querySelectorAll("p");
  function setOptions(select,names) {
    select.replaceChildren(...names.map((name,i)=>new Option(name,String(i))));
    select.value="0";
  }
  function render() {
    const [,rules,weights,defaultHint]=regions[+area.value];
    const [,basis,check]=rules[+edge.value], w=weights[+mass.value];
    host.querySelector("strong").textContent=basis;
    boundary.textContent=check;
    metric.textContent=({
      "Chebyshev 权":"映射到 [−1,1] 后可用 Chebyshev 多项式，再施加边界约束。权为 1/√(1−x²)，别把它用到原本无权的积分上。",
      "Jacobi 权":"在标准区间可按端点幂次选 Jacobi 多项式，两个指数均须大于 −1，再做边界适配。质量可积也要另查能量积分。",
      "r² dr":"径向积分自带 r²。用带相应幂权的广义 Laguerre 展开，或先改变量 v = ru 并换算原点条件。"
    })[w] || (+mass.value
      ? "密度改变后，先在所选测度下重新装配 M，再求解 Kq = λMq。原有边界仍成立，但旧谱值和正交性要重查。"
      : defaultHint);
  }
  function changeArea() {
    const [,rules,weights]=regions[+area.value];
    setOptions(edge,rules.map(r=>r[0])); setOptions(mass,weights);render();
  }
  setOptions(area,regions.map(r=>r[0]));
  area.addEventListener("change",changeArea);
  edge.addEventListener("change",render);
  mass.addEventListener("change",render);
  changeArea();
});
