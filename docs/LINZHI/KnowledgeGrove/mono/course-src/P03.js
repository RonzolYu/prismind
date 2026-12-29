/* 保留站点内部课号、书目、导出名称与离线学习记录。 */
;(() => {
  const brand = document.querySelector('body>header .brand')
  if (!brand) return
  const code = document.createElement('small')
  code.className = 'course-code'
  code.textContent = 'P03'
  brand.replaceChildren(code,'理论物理')
  brand.setAttribute('aria-label','物谱 P03 理论物理课程首页')
  function pageTitle() {
    const title = document.title.replace(/知林/g,'知谱').replace(/理林/g,'物谱')
    if (title !== document.title) document.title = title
  }
  new MutationObserver(pageTitle).observe(document.querySelector('title'), {childList:true})
  pageTitle()
  document.querySelector('body>footer span').textContent = '物谱　·　知谱物理课程'
  function caption() {
    for (const el of document.querySelectorAll('#main .hero .eyebrow, #main h3')) {
      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE && node.data.startsWith('理林')) node.data = node.data.replace(/^理林/,'物谱')
      }
    }
  }
  new MutationObserver(caption).observe(document.getElementById('main'), {childList:true})
  caption()
})()
