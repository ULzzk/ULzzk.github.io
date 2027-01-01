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

  const sketches = [...document.querySelectorAll('.page-sketches > svg')];
  const pointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  let frame = 0, x = -1000, y = -1000, pulseTimer;
  function clearSketches() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    x = y = -1000;
    for (const sketch of sketches) sketch.classList.remove('sketch-near', 'pulse-playing');
    clearTimeout(pulseTimer);
  }
  function sketchFrame() {
    frame = 0;
    if (motion.matches || !pointer.matches) return clearSketches();
    for (const sketch of sketches) {
      const r = sketch.getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right);
      const dy = Math.max(r.top - y, 0, y - r.bottom);
      const isNear = !!r.width && !!r.height && Math.hypot(dx, dy) < 23;
      const entered = isNear && !sketch.classList.contains('sketch-near');
      sketch.classList.toggle('sketch-near', isNear);
      if (entered && sketch.classList.contains('sketch-neuron')) {
        sketch.classList.remove('pulse-playing');
        void sketch.getBoundingClientRect();
        sketch.classList.add('pulse-playing');
        clearTimeout(pulseTimer);
        pulseTimer = setTimeout(() => sketch.classList.remove('pulse-playing'), 1120);
      }
    }
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || motion.matches || !pointer.matches) return;
    x = event.clientX; y = event.clientY;
    if (!frame) frame = requestAnimationFrame(sketchFrame);
  }, { passive: true });
  document.addEventListener('pointerleave', clearSketches);
  window.addEventListener('blur', clearSketches);
  window.addEventListener('resize', clearSketches);
  motion.addEventListener('change', clearSketches);
  pointer.addEventListener('change', clearSketches);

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
