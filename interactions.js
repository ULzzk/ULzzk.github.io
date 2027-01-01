(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const avatar = document.querySelector('.brand-avatar');
  const brand = document.querySelector('.brand');
  if (avatar && brand) {
    let timer;
    brand.addEventListener('click', event => {
      if (motion.matches || (event.detail && !avatar.contains(event.target))) return;
      avatar.classList.remove('avatar-playing');
      // Restart a one-shot animation, including repeated clicks.
      void avatar.offsetWidth;
      avatar.classList.add('avatar-playing');
      clearTimeout(timer);
      timer = setTimeout(() => avatar.classList.remove('avatar-playing'), 670);
    });
  }

  const nav = document.querySelector('#navigation');
  if (!nav) return;
  const desktop = matchMedia('(min-width: 821px)');
  let navFrame = 0;
  function positionIndicator() {
    navFrame = 0;
    const current = nav.querySelector('a[aria-current]');
    if (!desktop.matches || !current || !nav.offsetWidth) {
      nav.classList.remove('nav-slide', 'nav-slide-ready');
      return;
    }
    nav.classList.add('nav-slide');
    nav.style.setProperty('--nav-x', current.offsetLeft + 'px');
    nav.style.setProperty('--nav-y', current.offsetTop + 'px');
    nav.style.setProperty('--nav-w', current.offsetWidth + 'px');
    nav.style.setProperty('--nav-h', current.offsetHeight + 'px');
    if (!nav.classList.contains('nav-slide-ready')) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (desktop.matches && nav.classList.contains('nav-slide')) nav.classList.add('nav-slide-ready');
      }));
    }
  }
  function scheduleIndicator() {
    if (!navFrame) navFrame = requestAnimationFrame(positionIndicator);
  }
  new MutationObserver(scheduleIndicator).observe(nav, {
    subtree: true, attributes: true, attributeFilter: ['aria-current'], childList: true, characterData: true
  });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(scheduleIndicator);
    ro.observe(nav);
    for (const a of nav.querySelectorAll('a')) ro.observe(a);
  }
  window.addEventListener('resize', scheduleIndicator, { passive: true });
  desktop.addEventListener('change', scheduleIndicator);
  if (document.fonts) document.fonts.ready.then(scheduleIndicator);
  positionIndicator();
})();
