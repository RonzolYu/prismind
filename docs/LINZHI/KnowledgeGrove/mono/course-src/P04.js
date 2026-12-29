/* 保留站点内部课号、书目、导出名称与离线学习记录。 */
;(() => {
  const brand = document.querySelector('body>header .brand')
  if (!brand) return
  const code = document.createElement('small')
  code.className = 'course-code'
  code.textContent = 'P04'
  brand.replaceChildren(code,'概率统计')
  brand.setAttribute('aria-label','数谱 P04 概率统计课程首页')
  function pageTitle() {
    const title = document.title.replace(/知林/g,'知谱').replace(/理林/g,'物谱')
    if (title !== document.title) document.title = title
  }
  new MutationObserver(pageTitle).observe(document.querySelector('title'), {childList:true})
  pageTitle()
  const mark = document.querySelector('body>footer span')
  mark.textContent = mark.textContent.replace(/^知林/, '知谱')
  // 答题卡由原应用反复生成，仅同步图例，无需拦截计时或改写答题记录。
  function legend() {
    const label = document.querySelector('#main .grid + small')
    if (!label) return
    const text = label.textContent
      .replace('浅绿为已答，黄点为标记。','反色为已答，圆点为标记。')
      .replace('绿色为正确，红色为答错。','✓ 为正确，× 为答错。')
    if (label.textContent !== text) label.textContent = text
  }
  new MutationObserver(legend).observe(document.getElementById('main'), {childList:true})
  legend()
})()
