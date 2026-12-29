/* Match the portal's wordmark without changing course data, links, stored
   settings, audio state or the controls' own event listeners. */
(() => {
  const name = text => text.replace(/语林\s*Lingyu/g, '语谱 Linguaria').replace(/语林/g, '语谱');

  // The global breadcrumb already identifies the school. Use the reader's
  // original "home" command as an unambiguous, larger course-menu target.
  const course = document.querySelector('header .courseName');
  const home = document.querySelector('header button[data-cmd="home"]');
  if (course && home) {
    home.innerHTML = '<svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/></svg>';
    home.setAttribute('aria-label', course.textContent + '，回到课程目录');
    home.appendChild(course);
    const choose = document.createElement('a');
    choose.href = BOOK.code ? '../index.html' : 'languages/index.html';
    choose.textContent = '切换语言';
    choose.className = 'yu-switch';
    document.querySelector('#inktools')?.prepend(choose);

    if (new URLSearchParams(location.search).has('lesson')) {
      new MutationObserver(() => {
        const url = new URL(location.href);
        const number = String(idx + 1);
        if (url.searchParams.get('lesson') === number) return;
        url.searchParams.set('lesson', number);
        try { history.replaceState(history.state, '', url); } catch {}
      }).observe(document.getElementById('heroText'), {childList:true});
    }
  }
  for (const footer of document.querySelectorAll('#main footer,body > .foot')) {
    for (const node of footer.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) node.data = name(node.data);
    }
  }

  // The lesson router and audio track changes both reassign the tab title.
  const title = document.querySelector('head title');
  if (title) {
    const update = () => {
      const text = name(document.title);
      if (text !== document.title) document.title = text;
    };
    update();
    new MutationObserver(update).observe(title, {childList:true, characterData:true, subtree:true});
  }
})();
