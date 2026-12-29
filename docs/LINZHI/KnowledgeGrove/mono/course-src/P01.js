/* 保留站点内部课号、书目、导出名称与离线学习记录。 */
;(() => {
  const brand = document.querySelector('body>header .brand')
  if (!brand) return
  const code = document.createElement('small')
  code.className = 'course-code'
  code.textContent = 'P01'
  brand.replaceChildren(code,'数学分析')
  brand.setAttribute('aria-label','数谱 P01 数学分析课程首页')
  function pageTitle() {
    const title = document.title.replace(/知林/g,'知谱').replace(/理林/g,'物谱')
    if (title !== document.title) document.title = title
  }
  new MutationObserver(pageTitle).observe(document.querySelector('title'), {childList:true})
  pageTitle()
  function caption() {
    const mark = document.querySelector('#app footer span')
    if (mark) mark.textContent = mark.textContent.replace(/^知林/, '知谱')
    // 指向旧数林的课号、原文与地址均保留，只更新界面用词。
    const linked = document.querySelector('#app .related')
    if (!linked) return
    const heading = linked.parentElement.querySelector('h3')
    if (heading?.textContent === '关联数林课程') heading.textContent = '关联数谱课程'
    document.querySelectorAll('#app .related > b, #app .related summary, #app .related a').forEach(el => {
      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE && node.data.includes('数林')) node.data = node.data.replace('数林','数谱')
      }
    })
  }
  new MutationObserver(caption).observe(document.getElementById('app'), {childList:true})
  caption()
})()
