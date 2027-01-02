/* 单独打开时自管明暗。黑白版的副本由总导航栏接管。 */
(() => {
  const html = document.documentElement, key = 'prismind.mono.appearance';
  if (html.dataset.school) return;
  const read = () => { try { return localStorage.getItem(key) === 'light' ? 'light' : 'dark'; } catch { return html.dataset.ink || 'dark'; } };
  const apply = v => { html.dataset.ink = v; const m = document.querySelector('[name="theme-color"]'); if (m) m.content = v === 'light' ? '#ffffff' : '#000000'; };
  apply(read());
  addEventListener('storage', e => { if (e.key === key) apply(read()); });
  addEventListener('click', e => {
    if (!e.target.closest?.('[data-ink-toggle]')) return;
    const v = html.dataset.ink === 'light' ? 'dark' : 'light'; apply(v);
    try { localStorage.setItem(key, v); } catch {}
  });
})();
