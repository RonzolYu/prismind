/* 在思谱各册的课文标题下放一个推演入口。只认 #lesson/课号。 */
(() => {
  const here = document.currentScript, book = here.dataset.book, base = new URL('../index.html', here.src).href;
  const style = document.createElement('style');
  style.textContent = 'html .tuiyan-entry{display:inline-block;margin:14px 0 6px;padding:0 0 3px;border:0;border-bottom:1px solid currentColor;background:none;color:inherit;font:17px/1.5 "STSong","SimSun",serif;text-decoration:none;letter-spacing:.06em}html .tuiyan-entry:hover{opacity:.7}@media print{.tuiyan-entry{display:none!important}}';
  document.head.append(style);
  function place() {
    const id = location.hash.match(/^#lesson\/([A-H]\d\d)/)?.[1], code = id && book + '/' + id, old = document.querySelector('.tuiyan-entry');
    const head = code && document.querySelector('main h1, #main h1, main h2, #main h2');
    if (!head) { old?.remove(); return; }
    const url = base + '#' + code;
    if (old && old.href === new URL(url).href && old.previousElementSibling === head) return;
    old?.remove();
    const a = document.createElement('a');
    a.className = 'tuiyan-entry'; a.href = url; a.textContent = '推演 · 把这一课推出来 →';
    head.after(a);
  }
  let wait = 0;
  new MutationObserver(() => { cancelAnimationFrame(wait); wait = requestAnimationFrame(place); }).observe(document.body, { childList: true, subtree: true });
  addEventListener('hashchange', place);
  place();
})();
