/* 保留站点内部课号、书目、导出名称与离线学习记录。 */
;(() => {
  const brand = document.querySelector('body>header .brand')
  if (!brand) return
  const code = document.createElement('small')
  code.className = 'course-code'
  code.textContent = 'P02'
  brand.replaceChildren(code,'偏微分方程')
  brand.setAttribute('aria-label','数谱 P02 偏微分方程课程首页')
  function pageTitle() {
    const title = document.title.replace(/知林/g,'知谱').replace(/理林/g,'物谱')
    if (title !== document.title) document.title = title
  }
  new MutationObserver(pageTitle).observe(document.querySelector('title'), {childList:true})
  pageTitle()
  const mark = document.querySelector('body>footer span')
  mark.textContent = mark.textContent.replace(/^知林/, '知谱')
})()
