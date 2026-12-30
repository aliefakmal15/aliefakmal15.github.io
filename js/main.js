/* SCST1133 E-Portfolio: lean vanilla JS shell for index.html and artifacts/*.html.
   Direction A Technical Specification Sheet (MOTION 3: Expressive Desktop Home). */
(() => {
  'use strict';

  const body = document.body;
  const root = body.dataset.root || '';
  const isHome = body.dataset.page === 'home';
  const isArtifact = body.dataset.page === 'artifact';
  const hasGsap = typeof window.gsap !== 'undefined';
  const hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  const hasFlip = hasGsap && typeof window.Flip !== 'undefined';
  const hasLenis = typeof window.Lenis !== 'undefined';

  if (hasGsap) {
    gsap.registerPlugin(...[hasST && ScrollTrigger, hasFlip && Flip].filter(Boolean));
  }

  const THEME_KEY = 'scst1133_theme';
  const header = document.querySelector('.site-header');
  const headerOffset = () => -((header ? header.offsetHeight : 64) + 16);
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const isFinePointer = () => finePointerQuery.matches;
  let motionEnabled = !reducedQuery.matches;
  let lenis = null;
  let isStepping = false;
  let isHashJumping = false;
  let isFiltering = false;
  let hashJumpTimer = null;
  let hashJumpTouchCleanup = null;
  const resetHashJumpLock = () => {
    const wasHashJumping = isHashJumping;
    clearTimeout(hashJumpTimer);
    hashJumpTimer = null;
    if (hashJumpTouchCleanup) {
      hashJumpTouchCleanup();
      hashJumpTouchCleanup = null;
    }
    isStepping = false;
    isHashJumping = false;
    if (wasHashJumping && lenis && typeof lenis.stop === 'function' && typeof lenis.start === 'function' && !document.querySelector('dialog[open]')) {
      lenis.stop();
      lenis.start();
    }
  };
  let cancelStepLock = resetHashJumpLock;
  let syncRailExternal = () => {};
  let syncArtifactSectionExternal = () => {};
  let focusJourneyThemeExternal = () => {};
  let syncChromaticThemeExternal = () => {};
  let syncChromaticFilterExternal = () => {};
  let previewChromaticAuraExternal = () => {};
  let clearChromaticAuraPreviewExternal = () => {};
  let syncChromaticScrollExternal = () => {};

  function focusTarget(el) {
    if (!el) return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }

  function pauseScroll() {
    if (lenis) lenis.stop();
  }

  function resumeScroll() {
    if (lenis && !document.querySelector('dialog[open]')) lenis.start();
  }

  function syncLenisBounds() {
    if (lenis && typeof lenis.resize === 'function') lenis.resize();
  }

  function scrollToHash(hash) {
    if (!hash || !hash.startsWith('#')) return false;
    const target = hash === '#top' ? document.body : document.querySelector(hash);
    if (!target) return false;
    cancelStepLock();

    const slides = isHome ? [...document.querySelectorAll('[data-slide]')] : [];
    const slideEl = isHome
      ? (target === document.body || hash === '#main' ? slides[0] : target.closest('[data-slide]'))
      : null;
    const targetSlideIdx = slideEl ? slides.indexOf(slideEl) : -1;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const destY = hash === '#top'
      ? 0
      : Math.min(maxScroll, Math.max(0, Math.round(target.getBoundingClientRect().top + window.scrollY + headerOffset())));
    const needsRevealSettle = isHome && targetSlideIdx >= 0 && Math.abs(destY - window.scrollY) > 40;

    let hashSettled = false;
    const finishHashJump = () => {
      if (hashSettled) return;
      hashSettled = true;
      clearTimeout(hashJumpTimer);
      hashJumpTimer = null;
      if (hashJumpTouchCleanup) {
        hashJumpTouchCleanup();
        hashJumpTouchCleanup = null;
      }
      isHashJumping = false;
      if (targetSlideIdx >= 0) {
        if (needsRevealSettle) playVisibleGroupsForSlide(targetSlideIdx);
        syncRailExternal(targetSlideIdx);
        if (hash.startsWith('#theme-')) {
          focusJourneyThemeExternal(hash.slice(1), { pulse: true });
        }
      } else if (isArtifact) {
        playVisibleArtifactGroups();
        syncArtifactSectionExternal(hash.slice(1));
      }
    };

    if (lenis && motionEnabled) {
      syncLenisBounds();
      if (Math.abs(destY - window.scrollY) <= 2) {
        finishHashJump();
      } else {
        if (needsRevealSettle) isHashJumping = true;
        const onTouchInterrupt = () => {
          hashSettled = true;
          clearTimeout(hashJumpTimer);
          hashJumpTimer = null;
          hashJumpTouchCleanup = null;
          isHashJumping = false;
          if (lenis && typeof lenis.stop === 'function' && typeof lenis.start === 'function' && !document.querySelector('dialog[open]')) {
            lenis.stop();
            lenis.start();
          }
        };
        window.addEventListener('touchstart', onTouchInterrupt, { passive: true, once: true });
        hashJumpTouchCleanup = () => window.removeEventListener('touchstart', onTouchInterrupt);
        hashJumpTimer = setTimeout(finishHashJump, 680);
        lenis.scrollTo(hash === '#top' ? 0 : target, {
          offset: hash === '#top' ? 0 : headerOffset(),
          duration: 0.52,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          onComplete: finishHashJump,
        });
      }
    } else if (target === document.body) {
      window.scrollTo({ top: 0, behavior: motionEnabled ? 'smooth' : 'auto' });
      if (targetSlideIdx >= 0) syncRailExternal(targetSlideIdx);
    } else {
      target.scrollIntoView({ behavior: motionEnabled ? 'smooth' : 'auto', block: 'start' });
      if (targetSlideIdx >= 0) syncRailExternal(targetSlideIdx);
      if (hash.startsWith('#theme-')) focusJourneyThemeExternal(hash.slice(1), { pulse: false });
      if (isArtifact) syncArtifactSectionExternal(hash.slice(1));
    }
    try { history.pushState(null, '', hash); } catch (_) {}
    if (target !== document.body) {
      const heading = target.querySelector('h1, h2, h3') || target;
      focusTarget(heading);
    }
    return true;
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const outcome = e.target.closest('a[data-outcome]');
    if (outcome) {
      e.preventDefault();
      applyCloFilter(outcome.dataset.outcome, { animate: false });
      scrollToHash('#artifacts');
      return;
    }
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href && href.length > 1 && scrollToHash(href)) {
      e.preventDefault();
    }
  });

  /* ---------- 1. Light / Dark Theme Toggle & Meta Sync ---------- */
  const themeToggles = [...document.querySelectorAll('[data-theme-toggle]')];
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

  const isDarkActive = () => {
    const explicit = document.documentElement.dataset.theme;
    if (explicit === 'dark') return true;
    if (explicit === 'light') return false;
    return darkMedia.matches;
  };

  const syncThemeUI = () => {
    const dark = isDarkActive();
    themeToggles.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(dark));
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    });
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#0A1F19' : '#FFFFFF');
    syncChromaticThemeExternal();
  };

  themeToggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = isDarkActive() ? 'light' : 'dark';
      document.documentElement.classList.add('theme-switching');
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
      syncThemeUI();
      void document.documentElement.offsetHeight;
      requestAnimationFrame(() => document.documentElement.classList.remove('theme-switching'));
    });
  });

  if (typeof darkMedia.addEventListener === 'function') {
    darkMedia.addEventListener('change', () => {
      if (!document.documentElement.dataset.theme) syncThemeUI();
    });
  }
  syncThemeUI();

  /* ---------- 2. Top Reading Progress Bar ---------- */
  const progressBar = document.createElement('div');
  progressBar.className = 'reading-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.prepend(progressBar);

  const updateProgressInstant = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  };

  /* ---------- 3. Desktop Scroll-Spy Nav & Full-Screen Mobile Menu ---------- */
  const nav = document.getElementById('site-nav');
  const navList = nav ? nav.querySelector('ul') : null;
  const navLinks = navList ? [...navList.querySelectorAll('a[href^="#"]')] : [];
  let syncNavIndicator = () => {};

  if (nav && navList && navLinks.length) {
    const indicator = document.createElement('span');
    indicator.className = 'nav-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    navList.appendChild(indicator);
    nav.classList.add('has-indicator');

    const moveIndicatorTo = (link) => {
      if (!link || window.innerWidth < 960) {
        indicator.style.opacity = '0';
        return;
      }
      const pad = 10;
      const x = link.offsetLeft + pad;
      const w = Math.max(8, link.offsetWidth - pad * 2);
      indicator.style.opacity = '1';
      indicator.style.transform = `translate3d(${x}px, 0, 0) scaleX(${w})`;
    };

    syncNavIndicator = () => {
      const current = navLinks.find((a) => a.getAttribute('aria-current') === 'true') || navLinks[0];
      moveIndicatorTo(current);
    };

    navLinks.forEach((a) => {
      a.addEventListener('mouseenter', () => moveIndicatorTo(a));
      a.addEventListener('focus', () => moveIndicatorTo(a));
    });
    navList.addEventListener('mouseleave', syncNavIndicator);
    navList.addEventListener('focusout', (e) => {
      if (!navList.contains(e.relatedTarget)) syncNavIndicator();
    });

    const sectionEls = navLinks
      .map((a) => ({ link: a, el: document.querySelector(a.getAttribute('href')) }))
      .filter((item) => item.el);

    const mobileSheetLinks = [...document.querySelectorAll('#mobile-menu .mobile-sheet-list a[href^="#"]')];

    const setActiveSection = (id) => {
      navLinks.forEach((a) => {
        if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      mobileSheetLinks.forEach((a) => {
        if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      syncNavIndicator();
    };

    const updateScrollSpy = () => {
      if (!sectionEls.length) return;
      const threshold = (header ? header.offsetHeight : 64) + 120;
      let activeId = sectionEls[0].el.id;
      for (const item of sectionEls) {
        if (item.el.getBoundingClientRect().top <= threshold) {
          activeId = item.el.id;
        }
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        activeId = sectionEls[sectionEls.length - 1].el.id;
      }
      setActiveSection(activeId);
    };

    window.addEventListener('scroll', updateScrollSpy, { passive: true });
    window.addEventListener('resize', () => {
      syncNavIndicator();
      updateScrollSpy();
    });
    requestAnimationFrame(() => {
      updateScrollSpy();
      syncNavIndicator();
    });
  }

  const menuBtn = document.querySelector('[data-menu-toggle]');
  const mobileMenu = document.getElementById('mobile-menu');
  let openPaletteFromAnywhere = () => {};
  let closeMenuExternal = () => {};
  let closeLightboxExternal = () => {};

  if (menuBtn && mobileMenu && typeof mobileMenu.showModal === 'function') {
    const closeMenu = ({ restoreFocus = true } = {}) => {
      if (!mobileMenu.open) return;
      mobileMenu.close();
      menuBtn.setAttribute('aria-expanded', 'false');
      resumeScroll();
      if (restoreFocus) menuBtn.focus();
    };
    closeMenuExternal = () => closeMenu({ restoreFocus: false });

    const openMenu = () => {
      if (mobileMenu.open) return;
      mobileMenu.showModal();
      menuBtn.setAttribute('aria-expanded', 'true');
      pauseScroll();
      const closeBtn = mobileMenu.querySelector('[data-menu-close]');
      if (closeBtn) closeBtn.focus();
    };

    menuBtn.addEventListener('click', () => (mobileMenu.open ? closeMenu() : openMenu()));
    mobileMenu.querySelector('[data-menu-close]')?.addEventListener('click', () => closeMenu());
    mobileMenu.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeMenu();
    });
    mobileMenu.addEventListener('click', (e) => {
      if (e.target === mobileMenu) closeMenu();
      const link = e.target.closest('a[href^="#"]');
      if (link) {
        const hash = link.getAttribute('href');
        closeMenu({ restoreFocus: false });
        if (hash) scrollToHash(hash);
        e.preventDefault();
        e.stopPropagation();
      }
      if (e.target.closest('[data-palette-open]')) {
        e.preventDefault();
        closeMenu({ restoreFocus: false });
        openPaletteFromAnywhere(menuBtn);
      }
      if (e.target.closest('[data-print]')) {
        closeMenu({ restoreFocus: false });
      }
    });

    const desktopMedia = window.matchMedia('(min-width: 60rem)');
    desktopMedia.addEventListener('change', (e) => {
      if (e.matches && mobileMenu.open) closeMenu({ restoreFocus: false });
    });
  }

  const deck = document.querySelector('.portrait-plate');
  const sample = document.querySelector('.skill-sample');
  if (sample) {
    const inputs = [...sample.querySelectorAll('input')];
    const meter = [...sample.querySelectorAll('.sample-meter i')];
    const practice = ['Try writing a SQL query to group sales by month.', 'Try building a Power BI report from the results.', 'Try cleaning a small dataset with Python.'];
    const updateMatch = () => {
      inputs.forEach((input, i) => meter[i].classList.toggle('matched', input.checked));
      const count = inputs.filter(input => input.checked).length;
      const next = inputs.findIndex(input => !input.checked);
      sample.querySelector('output').textContent = count + ' of 3 example skills matched. ' +
        (next === -1 ? 'Combine all three in a sales dashboard.' : practice[next]);
    };
    sample.addEventListener('change', () => {
      sample.classList.add('is-editing');
      updateMatch();
    });
    window.addEventListener('pageshow', () => {
      sample.classList.remove('is-editing');
      updateMatch();
    });
    updateMatch();
    sample.hidden = false;
  }
  if (deck) {
    const stack = deck.querySelector('.deck-stack');
    const cards = [...stack.querySelectorAll('.deck-card')];
    const controls = deck.querySelector('.deck-controls');
    const status = controls.querySelector('[role="status"]');
    const next = controls.querySelector('[data-next]');
    const prev = controls.querySelector('[data-prev]');
    let current = 0;
    let drag = null;
    const timing = { duration: 240, easing: 'cubic-bezier(.23, 1, .32, 1)' };
    const neighbour = step => cards[(current + step + cards.length) % cards.length];

    stack.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || link.target || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const card = cards[current];
      const project = card.dataset.title;
      try {
        history.replaceState({ ...history.state, project, deckY: window.scrollY, keyboard: event.detail === 0 }, '');
      } catch {}
      if (reducedQuery.matches) return;
      const poster = card.querySelector('.thumb-poster');
      if (!poster && project !== 'Waze') return;
      const { left, top, width, height } = (poster || card).getBoundingClientRect();
      if (!width || !height || top + height <= 0 || top >= innerHeight || left + width <= 0 || left >= innerWidth) return;
      const key = poster ? 'talk-card-entry' : 'traffic-card-entry';
      try {
        sessionStorage.setItem(key, JSON.stringify({ left, top, width, height, time: Date.now() }));
      } catch {}
    });

    const turn = (step, animate = true) => {
      const outgoing = cards[current];
      const from = getComputedStyle(outgoing).transform;
      const leave = drag?.width ? Math.max(29, Math.abs(drag.delta) / drag.width * 100 + 12) : 29;
      drag = null;
      if (step && outgoing.contains(document.activeElement)) (step > 0 ? next : prev).focus({ preventScroll: true });
      current = (current + step + cards.length) % cards.length;
      const active = cards[current];
      const incomingPose = active.style.transform || active.getAnimations().length ? getComputedStyle(active).transform : null;
      cards.forEach((card, index) => {
        card.getAnimations().forEach((animation) => animation.cancel());
        card.style.transform = '';
        card.style.visibility = '';
        card.style.zIndex = '';
        card.inert = card !== active;
        card.dataset.depth = (index - current + cards.length) % cards.length;
      });
      status.textContent = `${current + 1} / ${cards.length} · ${active.dataset.title}`;
      const nextTitle = cards[(current + 1) % cards.length].dataset.title;
      next.querySelector('.deck-next-title').textContent = nextTitle;
      next.setAttribute('aria-label', `Next card, ${nextTitle}`);
      if (!step || !animate || reducedQuery.matches) return;
      outgoing.animate([
        { transform: from, opacity: 1, visibility: 'visible', zIndex: 1 },
        { transform: `perspective(850px) translateX(${-step * leave}%) rotateY(${step * 58}deg) rotateZ(${-step * 7}deg)`,
          opacity: 0, visibility: 'visible', zIndex: 1 }
      ], timing);
      active.animate([
        { transform: incomingPose || `perspective(850px) translateX(${step * 7}%) rotateY(${-step * 14}deg) rotateZ(${step * 5}deg) scale(.94)` },
        { transform: 'none' }
      ], timing);
    };

    prev.addEventListener('click', event => turn(-1, event.detail > 0));
    next.addEventListener('click', event => turn(1, event.detail > 0));
    deck.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        turn(event.key === 'ArrowLeft' ? -1 : 1, false);
      }
    });
    function clearPreview() {
      if (!drag?.preview) return;
      const card = drag.preview;
      card.style.transform = '';
      card.style.visibility = '';
      card.style.zIndex = '';
      drag.preview = null;
    }

    stack.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || event.target.closest('a')) return;
      stack.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: event.timeStamp };
    });
    stack.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId || reducedQuery.matches) return;
      const dx = event.clientX - drag.x;
      const active = cards[current];
      if (!drag.pose) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
        drag.width = stack.offsetWidth;
        drag.pose = getComputedStyle(active).transform;
        active.getAnimations().forEach(animation => animation.cancel());
      }
      const delta = Math.sign(dx) * Math.max(0, Math.abs(dx) - 8);
      drag.delta = delta;
      const tilt = Math.max(-24, Math.min(24, -delta / 6));
      const base = drag.pose === 'none' ? '' : drag.pose;
      active.style.transform = `translateX(${delta}px) ${base} perspective(850px) rotateY(${tilt}deg)`;
      const direction = delta < 0 ? 1 : -1;
      const preview = neighbour(direction);
      if (drag.preview !== preview) {
        clearPreview();
        drag.preview = preview;
        preview.getAnimations().forEach(animation => animation.cancel());
        preview.style.visibility = 'visible';
        preview.style.zIndex = '-1';
      }
      const remaining = 1 - Math.min(1, Math.abs(delta) / (.4 * drag.width));
      const angle = direction * 5 * remaining;
      preview.style.transform = `translate(${angle}%, ${-remaining}%) rotate(${angle}deg)`;
    });
    stack.addEventListener('lostpointercapture', event => {
      if (drag?.id !== event.pointerId) return;
      const card = cards[current];
      const from = card.style.transform;
      const preview = drag.preview;
      const peek = preview?.style.transform;
      clearPreview();
      drag = null;
      card.style.transform = '';
      if (!from || reducedQuery.matches) return;
      const reset = { ...timing, duration: 180 };
      card.animate([{ transform: from }, { transform: 'none' }], reset);
      if (peek) preview.animate([{ transform: peek }, {}], reset);
    });
    stack.addEventListener('pointerup', event => {
      if (drag?.id !== event.pointerId) return;
      const delta = event.clientX - drag.x;
      const distance = Math.abs(delta);
      const speed = distance / Math.max(1, event.timeStamp - drag.start);
      if (distance > Math.abs(event.clientY - drag.y) && (distance > 40 || (distance > 14 && speed > .45))) {
        turn(delta < 0 ? 1 : -1);
      }
    });
    controls.hidden = false;
    turn(0);
    function restoreCard(event) {
      const state = history.state;
      const index = cards.findIndex(card => card.dataset.title === state?.project);
      if (index < 0) return;
      if (index !== current) turn(index - current, false);
      if (event.type === 'pageshow' && !event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
      if (Number.isFinite(state.deckY)) {
        requestAnimationFrame(() => {
          if (history.state?.project !== state.project) return;
          if (lenis) lenis.scrollTo(state.deckY, { immediate: true, force: true });
          else window.scrollTo({ top: state.deckY, behavior: 'instant' });
        });
      }
      if (state.keyboard && (document.activeElement === body || document.activeElement.closest('#skilytics'))) {
        cards[index].querySelector('a')?.focus({ preventScroll: true });
      }
    }
    window.addEventListener('pageshow', restoreCard);
    window.addEventListener('popstate', restoreCard);
    const intro = document.querySelector('#portfolio-intro[open]');
    if (intro) {
      const fan = () => {
        if (reducedQuery.matches) return;
        cards.slice(1, 3).forEach(card => card.animate([{ transform: 'none' }, {}], timing));
      };
      intro.addEventListener('intro-exit', fan, { once: true });
      intro.addEventListener('close', () => intro.removeEventListener('intro-exit', fan), { once: true });
    }
  }

  const talkPoster = document.querySelector('#talk-1 .poster-fold summary');
  if (talkPoster) {
    window.addEventListener('pageshow', event => {
      let source;
      try {
        source = JSON.parse(sessionStorage.getItem('talk-card-entry'));
        sessionStorage.removeItem('talk-card-entry');
      } catch { return; }
      if (event.persisted || reducedQuery.matches || location.hash !== '#talk-1' || !source ||
          ![source.left, source.top, source.width, source.height, source.time].every(Number.isFinite) ||
          source.width <= 0 || source.height <= 0 || Date.now() - source.time > 8000) return;
      requestAnimationFrame(() => {
        const rect = talkPoster.getBoundingClientRect();
        if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight) return;
        const x = source.left - rect.left + (source.width - rect.width) / 2;
        const y = source.top - rect.top + (source.height - rect.height) / 2;
        const scale = Math.min(source.width / rect.width, source.height / rect.height);
        talkPoster.animate([
          { transform: `translate(${x}px, ${y}px) scale(${scale})` },
          { transform: 'none' },
        ], { duration: 240, easing: 'cubic-bezier(.23, 1, .32, 1)' });
      });
    }, { once: true });
  }

  /* ---------- 4. Full-Width Interactive Lifecycle Schematic ---------- */
  const lifecycleEl = document.querySelector('[data-lifecycle]');
  const lifecycleSvg = lifecycleEl ? lifecycleEl.querySelector('[data-lifecycle-svg]') : null;
  const lifecycleCaption = document.getElementById('lifecycle-caption');
  const lifecycleStack = lifecycleEl ? lifecycleEl.querySelector('[data-lifecycle-stack]') : null;
  const lifecycleToggle = lifecycleEl ? lifecycleEl.querySelector('[data-lifecycle-toggle]') : null;
  const lifecycleToggleLabel = lifecycleEl ? lifecycleEl.querySelector('[data-lifecycle-toggle-label]') : null;
  const lifecycleNodes = lifecycleEl ? [...lifecycleEl.querySelectorAll('.lifecycle-node[data-stage]')] : [];

  let lifecycleTl = null;
  let buildLifecycleConnectors = () => {};

  if (lifecycleEl && lifecycleNodes.length) {
    const stageLink = lifecycleEl.querySelector('[data-stage-link]');
    const stageUrl = stageLink?.getAttribute('href');
    const stages = ['ingest', 'store', 'transform', 'serve'];
    const defaultCap = lifecycleCaption?.textContent || '';
    const STAGE_SEGS = { '1': ['1'], '2': ['1', '2'], '3': ['2', '3'], '4': ['3'] };
    let pinnedStage = null;
    let hoveredStage = null;
    let userPausedFlow = false;
    let isLifecycleInView = true;

    const syncLifecyclePlayback = () => {
      if (!lifecycleTl) return;
      const shouldPlay = motionEnabled && !userPausedFlow && isLifecycleInView && !document.hidden;
      if (shouldPlay) {
        if (lifecycleTl.paused()) lifecycleTl.play();
      } else {
        lifecycleTl.pause();
      }
    };

    const syncLifecycleToggleUI = () => {
      if (!lifecycleToggle) return;
      lifecycleToggle.setAttribute('aria-pressed', String(userPausedFlow));
      lifecycleToggle.setAttribute(
        'aria-label',
        userPausedFlow ? 'Resume data flow animation' : 'Pause data flow animation'
      );
      if (lifecycleToggleLabel) {
        lifecycleToggleLabel.textContent = userPausedFlow ? 'Play flow' : 'Pause flow';
      }
    };

    if (lifecycleToggle) {
      lifecycleToggle.addEventListener('click', () => {
        userPausedFlow = !userPausedFlow;
        syncLifecycleToggleUI();
        syncLifecyclePlayback();
      });
      syncLifecycleToggleUI();
    }

    if (typeof IntersectionObserver === 'function') {
      const lcIo = new IntersectionObserver(
        (entries) => {
          isLifecycleInView = entries.some((entry) => entry.isIntersecting);
          if (!isLifecycleInView) clearChromaticAuraPreviewExternal();
          syncLifecyclePlayback();
        },
        { threshold: 0.05 }
      );
      lcIo.observe(lifecycleEl);
    }

    document.addEventListener('visibilitychange', syncLifecyclePlayback);

    const syncLifecycle = () => {
      const active = hoveredStage || pinnedStage;
      const hiSegs = active ? (STAGE_SEGS[active] || []) : [];

      lifecycleNodes.forEach((btn) => {
        const s = btn.dataset.stage;
        btn.classList.toggle('is-active', s === active);
        btn.setAttribute('aria-pressed', String(s === pinnedStage));
      });

      if (lifecycleSvg) {
        lifecycleSvg.querySelectorAll('[data-seg]').forEach((el) => {
          el.classList.toggle('is-highlighted', hiSegs.includes(el.dataset.seg));
        });
      }

      const activeBtn = active ? lifecycleNodes.find((n) => n.dataset.stage === active) : null;
      const stageAccent = activeBtn?.dataset.stageAccent || 'cyan';
      lifecycleEl.dataset.stageAccent = stageAccent;

      const caption = activeBtn ? activeBtn.dataset.caption : defaultCap;
      if (lifecycleCaption && lifecycleCaption.textContent !== caption) {
        lifecycleCaption.textContent = caption;
        lifecycleCaption.classList.toggle('is-active', Boolean(activeBtn));
        if (motionEnabled) {
          lifecycleCaption.getAnimations().forEach((animation) => animation.cancel());
          lifecycleCaption.animate([{ opacity: 0.5, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
        }
      }

      if (lifecycleStack) {
        const rawStack = activeBtn?.dataset.stack || lifecycleStack.dataset.defaultStack || '';
        const items = rawStack ? rawStack.split('|').map((s) => s.trim()).filter(Boolean) : [];
        lifecycleStack.innerHTML = '';
        items.forEach((label) => {
          const li = document.createElement('li');
          li.className = 'tag';
          li.textContent = label;
          lifecycleStack.appendChild(li);
        });
        lifecycleStack.classList.toggle('is-stage-active', Boolean(activeBtn));
      }

      if (hoveredStage && activeBtn && activeBtn.dataset.stageAccent) {
        previewChromaticAuraExternal(activeBtn.dataset.stageAccent);
      } else {
        clearChromaticAuraPreviewExternal();
      }

      if (lifecycleTl) {
        lifecycleTl.timeScale(active ? 0.35 : 1);
        syncLifecyclePlayback();
      }
    };

    lifecycleNodes.forEach((btn) => {
      const stage = btn.dataset.stage;
      btn.addEventListener('mouseenter', () => { hoveredStage = stage; syncLifecycle(); });
      btn.addEventListener('mouseleave', () => { if (hoveredStage === stage) hoveredStage = null; syncLifecycle(); });
      btn.addEventListener('focus', () => { hoveredStage = stage; syncLifecycle(); });
      btn.addEventListener('blur', () => { if (hoveredStage === stage) hoveredStage = null; syncLifecycle(); });
      btn.addEventListener('click', () => {
        pinnedStage = pinnedStage === stage ? null : stage;
        if (stageLink) {
          const url = new URL(stageUrl, document.baseURI);
          if (pinnedStage) url.searchParams.set('stage', stages[Number(pinnedStage) - 1]);
          stageLink.href = url.href;
        }
        syncLifecycle();
      });
    });

    buildLifecycleConnectors = () => {
      if (!lifecycleSvg) return;
      if (lifecycleTl) {
        lifecycleTl.kill();
        lifecycleTl = null;
      }
      lifecycleSvg.innerHTML = '';

      const wrap = lifecycleSvg.parentElement;
      if (!wrap || window.innerWidth < 960) return;

      const wrapRect = wrap.getBoundingClientRect();
      if (!wrapRect.width || !wrapRect.height) return;
      lifecycleSvg.setAttribute('viewBox', `0 0 ${Math.ceil(wrapRect.width)} ${Math.ceil(wrapRect.height)}`);

      const NS = 'http://www.w3.org/2000/svg';
      const paths = [];
      const dots = [];

      for (let i = 0; i < lifecycleNodes.length - 1; i += 1) {
        const r1 = lifecycleNodes[i].getBoundingClientRect();
        const r2 = lifecycleNodes[i + 1].getBoundingClientRect();
        if (Math.abs(r1.top - r2.top) > 12) continue;

        const x1 = Math.round(r1.right - wrapRect.left) + 2;
        const x2 = Math.round(r2.left - wrapRect.left) - 7;
        const y = Math.round(r1.top - wrapRect.top + r1.height / 2);
        if (x2 <= x1 + 4) continue;

        const segId = String(i + 1);
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('class', 'lifecycle-path');
        path.setAttribute('data-seg', segId);
        path.setAttribute('d', `M ${x1} ${y} L ${x2} ${y}`);
        lifecycleSvg.appendChild(path);

        const arrow = document.createElementNS(NS, 'polygon');
        arrow.setAttribute('class', 'lifecycle-arrow');
        arrow.setAttribute('data-seg', segId);
        arrow.setAttribute('points', `${x2},${y - 4} ${x2 + 6},${y} ${x2},${y + 4}`);
        lifecycleSvg.appendChild(arrow);

        const dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('class', 'lifecycle-packet');
        dot.setAttribute('cx', '0');
        dot.setAttribute('cy', '0');
        dot.setAttribute('r', '3.5');
        lifecycleSvg.appendChild(dot);

        paths.push(path);
        dots.push(dot);
      }

      if (motionEnabled && hasGsap && paths.length) {
        const tl = gsap.timeline();
        paths.forEach((pathEl, idx) => {
          const dot = dots[idx];
          const len = typeof pathEl.getTotalLength === 'function' ? pathEl.getTotalLength() : 0;
          if (!len) return;
          const proxy = { t: 0 };
          const update = () => {
            const pt = pathEl.getPointAtLength(proxy.t * len);
            const alpha = Math.min(proxy.t / 0.18, (1 - proxy.t) / 0.18, 1);
            gsap.set(dot, { x: pt.x, y: pt.y, opacity: alpha });
          };
          tl.to(proxy, { t: 1, duration: 0.9, ease: 'none', repeat: -1, repeatDelay: 0.75, onUpdate: update }, idx * 0.42);
        });
        lifecycleTl = tl;
      }
      if (lifecycleToggle) lifecycleToggle.hidden = !lifecycleTl;
      syncLifecycle();
      syncLifecyclePlayback();
    };

    if (typeof ResizeObserver === 'function') {
      let lcTimer = null;
      let lastWrapW = 0;
      let lastWrapH = 0;
      const stageWrap = lifecycleSvg?.parentElement || lifecycleEl;
      const ro = new ResizeObserver((entries) => {
        const cr = entries[0]?.contentRect;
        const w = cr ? Math.round(cr.width) : 0;
        const h = cr ? Math.round(cr.height) : 0;
        if (w === lastWrapW && h === lastWrapH) return;
        lastWrapW = w;
        lastWrapH = h;
        clearTimeout(lcTimer);
        lcTimer = setTimeout(buildLifecycleConnectors, 120);
      });
      ro.observe(stageWrap);
    }
  }

  /* ---------- 5. Section B: Scroll-Drawn Journey Transit Rail & Focus ---------- */
  const journeyTrack = document.querySelector('.journey-track');
  const journeySvg = document.getElementById('journey-transit-svg');
  const journeyPath = document.getElementById('journey-path');
  const stations = journeyTrack ? [...journeyTrack.querySelectorAll('.journey-station')] : [];
  let journeyRailBg = null;
  let journeyRailLen = 0;
  let journeyTriggers = [];

  const clearJourneyTriggers = () => {
    journeyTriggers.forEach((t) => t.kill());
    journeyTriggers = [];
  };

  const measureJourneyRail = () => {
    if (!journeyTrack || !journeySvg || !journeyPath || stations.length < 2) return 0;
    const firstNode = stations[0].querySelector('.journey-node');
    const lastNode = stations[stations.length - 1].querySelector('.journey-node');
    if (!firstNode || !lastNode) return 0;

    const trackRect = journeyTrack.getBoundingClientRect();
    if (!trackRect.height) return 0;
    const r1 = firstNode.getBoundingClientRect();
    const r2 = lastNode.getBoundingClientRect();
    const x = Math.round((r1.left - trackRect.left + r1.width / 2) * 10) / 10;
    const y1 = Math.round((r1.top - trackRect.top + r1.height / 2) * 10) / 10;
    const y2 = Math.round((r2.top - trackRect.top + r2.height / 2) * 10) / 10;
    const w = Math.max(1, Math.ceil(trackRect.width));
    const h = Math.max(1, Math.ceil(trackRect.height));
    const d = `M ${x} ${y1} L ${x} ${y2}`;

    journeySvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    journeySvg.setAttribute('width', String(w));
    journeySvg.setAttribute('height', String(h));

    if (!journeyRailBg) {
      journeyRailBg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      journeyRailBg.setAttribute('class', 'journey-rail-bg');
      journeyRailBg.setAttribute('fill', 'none');
      journeySvg.insertBefore(journeyRailBg, journeyPath);
    }
    journeyRailBg.setAttribute('d', d);
    journeyPath.setAttribute('d', d);
    journeyTrack.classList.add('has-rail');
    journeyRailLen = typeof journeyPath.getTotalLength === 'function' ? journeyPath.getTotalLength() : Math.max(1, y2 - y1);
    return journeyRailLen;
  };

  const mountJourneyRail = () => {
    if (!journeyTrack || !journeyPath || stations.length < 2) return;
    clearJourneyTriggers();
    const len = measureJourneyRail();
    if (!len) return;

    if (!motionEnabled || !hasGsap || !hasST) {
      journeyPath.style.strokeDasharray = 'none';
      journeyPath.style.strokeDashoffset = '0';
      stations.forEach((s) => s.classList.add('is-active'));
      return;
    }

    gsap.set(journeyPath, { strokeDasharray: len, strokeDashoffset: len });
    stations.forEach((s) => s.classList.remove('is-active'));

    const railTween = gsap.fromTo(
      journeyPath,
      { strokeDashoffset: () => journeyRailLen },
      {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: journeyTrack,
          start: 'top 68%',
          end: 'bottom 68%',
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      }
    );
    if (railTween.scrollTrigger) journeyTriggers.push(railTween.scrollTrigger);

    stations.forEach((station) => {
      const st = ScrollTrigger.create({
        trigger: station,
        start: 'top 68%',
        end: 'bottom 32%',
        onEnter: () => station.classList.add('is-active'),
        onLeaveBack: () => station.classList.remove('is-active'),
      });
      if (st.progress > 0) station.classList.add('is-active');
      journeyTriggers.push(st);
    });
    ScrollTrigger.refresh();
  };

  if (journeyTrack && stations.length) {
    const statusLive = document.createElement('p');
    statusLive.className = 'visually-hidden';
    statusLive.setAttribute('aria-live', 'polite');
    journeyTrack.appendChild(statusLive);

    const journeyList = journeyTrack.querySelector('.journey-list');
    let selectedId = null;

    let journeyJumpNav = document.querySelector('.journey-jump');
    if (!journeyJumpNav) {
      journeyJumpNav = document.createElement('nav');
      journeyJumpNav.className = 'journey-jump';
      journeyJumpNav.setAttribute('aria-label', 'Jump to learning journey theme');
      stations.forEach((station) => {
        const num = station.dataset.station || '';
        const title = station.querySelector('h3')?.textContent?.trim() || num;
        const a = document.createElement('a');
        a.href = `#${station.id}`;
        a.dataset.themeJump = station.id;
        a.innerHTML = `<span class="journey-jump-num">${num}</span><span>${title}</span>`;
        journeyJumpNav.appendChild(a);
      });
      journeyTrack.parentElement?.insertBefore(journeyJumpNav, journeyTrack);
    }
    const journeyJumpLinks = [...journeyJumpNav.querySelectorAll('a[data-theme-jump]')];
    let journeyIndicator = null;
    if (journeyJumpLinks.length && hasFlip) {
      journeyJumpLinks.forEach((a) => {
        const inner = document.createElement('span');
        inner.className = 'jump-label';
        while (a.firstChild) inner.appendChild(a.firstChild);
        a.appendChild(inner);
      });
      journeyIndicator = document.createElement('span');
      journeyIndicator.className = 'jump-indicator';
      journeyIndicator.setAttribute('aria-hidden', 'true');
      journeyJumpLinks[0].prepend(journeyIndicator);
      journeyJumpNav.classList.add('has-indicator');
    }

    let lastJourneyJumpId = null;
    const syncJourneyJump = (activeThemeId) => {
      if (!activeThemeId || activeThemeId === lastJourneyJumpId) return;
      lastJourneyJumpId = activeThemeId;
      const targetLink = journeyJumpLinks.find((a) => a.dataset.themeJump === activeThemeId);
      const state = journeyIndicator && targetLink && motionEnabled && hasFlip ? Flip.getState(journeyIndicator) : null;
      journeyJumpLinks.forEach((a) => {
        if (a.dataset.themeJump === activeThemeId) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      if (journeyIndicator && targetLink) {
        targetLink.prepend(journeyIndicator);
        if (state) {
          Flip.from(state, { duration: 0.28, ease: 'power2.inOut', absolute: true, simple: true });
        }
      }
    };

    const pulseStationArrival = (station, { skipCardScale = false } = {}) => {
      if (!station || !motionEnabled || !hasGsap) return;
      const bodyEl = station.querySelector('.station-body');
      const nodeEl = station.querySelector('.journey-node');
      if (bodyEl && !skipCardScale) {
        gsap.fromTo(
          bodyEl,
          { y: 10, opacity: 0.82 },
          { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out', overwrite: 'auto', clearProps: 'opacity,transform' }
        );
      }
      if (nodeEl) {
        gsap.fromTo(
          nodeEl,
          { scale: 1.42 },
          { scale: 1, duration: 0.44, ease: 'power2.out', overwrite: 'auto', clearProps: 'transform' }
        );
      }
    };

    const selectStation = (station, { force = false, pulse = false, skipCardScale = false } = {}) => {
      const nextId = station && (force || selectedId !== station.id) ? station.id : null;
      selectedId = nextId;
      if (journeyList) journeyList.classList.toggle('has-selection', Boolean(selectedId));

      const connected = new Set();
      if (selectedId) {
        const activeEl = document.getElementById(selectedId);
        activeEl?.querySelectorAll('.station-meta a[href^="#theme-"]').forEach((a) => {
          connected.add(a.getAttribute('href').slice(1));
        });
      }

      stations.forEach((s) => {
        const isSel = s.id === selectedId;
        s.classList.toggle('is-selected', isSel);
        s.classList.toggle('is-connected', !isSel && connected.has(s.id));
        const btn = s.querySelector('.station-focus-btn');
        if (btn) {
          btn.setAttribute('aria-pressed', String(isSel));
          btn.textContent = isSel ? 'Focused' : 'Focus';
        }
      });

      if (selectedId) {
        const activeStation = document.getElementById(selectedId);
        const heading = activeStation?.querySelector('h3')?.textContent || selectedId;
        syncJourneyJump(selectedId);
        if (pulse) pulseStationArrival(activeStation, { skipCardScale });
        statusLive.textContent = `Focused ${heading} theme and linked artifacts`;
      } else {
        statusLive.textContent = 'Theme focus cleared';
      }
    };

    focusJourneyThemeExternal = (themeId, { pulse = true } = {}) => {
      const targetStation = stations.find((s) => s.id === themeId);
      if (!targetStation) return;
      // Reveal the destination station cleanly without colliding with arrival scale.
      const matchedGroup = activeRevealGroups.find((g) => g.trigger === targetStation);
      let justRevealed = false;
      if (matchedGroup && !matchedGroup.revealed) {
        playGroup(matchedGroup, activeRevealConfig);
        justRevealed = true;
      }
      selectStation(targetStation, { force: true, pulse, skipCardScale: justRevealed });
    };

    const detectActiveJourneyStation = () => {
      const headerH = header ? header.offsetHeight : 64;
      const threshold = headerH + Math.min(220, (window.innerHeight - headerH) * 0.32);
      let current = stations[0].id;
      stations.forEach((s) => {
        if (s.getBoundingClientRect().top <= threshold) current = s.id;
      });
      return current;
    };

    let journeyRaf = false;
    const onJourneyScroll = () => {
      if (journeyRaf) return;
      journeyRaf = true;
      requestAnimationFrame(() => {
        journeyRaf = false;
        syncJourneyJump(detectActiveJourneyStation());
      });
    };
    window.addEventListener('scroll', onJourneyScroll, { passive: true });
    syncJourneyJump(detectActiveJourneyStation());

    stations.forEach((station) => {
      const titleRow = station.querySelector('.station-title');
      const card = station.querySelector('.station-body');
      const name = station.querySelector('h3')?.textContent || station.dataset.station;
      if (titleRow) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'station-focus-btn';
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', `Highlight connected themes and artifacts for ${name}`);
        btn.textContent = 'Focus';
        btn.addEventListener('click', () => selectStation(station));
        titleRow.appendChild(btn);
      }
      if (card) {
        card.addEventListener('click', (e) => {
          if (e.target.closest('a, button')) return;
          selectStation(station);
        });
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && selectedId) selectStation(null);
    });

    let railTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(railTimer);
      railTimer = setTimeout(mountJourneyRail, 160);
    });
  }

  /* ---------- 6. Section C: Dual-Tier CLO Filter (GSAP Flip) ---------- */
  const filterBar = document.querySelector('.filter-bar');
  const pills = [...document.querySelectorAll('[data-filter]')];
  const artifactTiers = [...document.querySelectorAll('.artifact-tier[data-tier]')];
  const artifactItems = [...document.querySelectorAll('.artifact-tier [data-clo]')];
  const filterEmpty = document.querySelector('[data-filter-empty]');
  const filterStatus = document.querySelector('[data-filter-status]');
  const VALID_FILTERS = ['all', 'clo1', 'clo2', 'clo3'];

  let pillIndicator = null;
  if (filterBar && pills.length && hasFlip) {
    pills.forEach((p) => {
      const span = document.createElement('span');
      span.className = 'pill-label';
      span.textContent = p.textContent;
      p.textContent = '';
      p.appendChild(span);
    });
    pillIndicator = document.createElement('span');
    pillIndicator.className = 'pill-indicator';
    pillIndicator.setAttribute('aria-hidden', 'true');
    const initialActive = pills.find((p) => p.getAttribute('aria-pressed') === 'true') || pills[0];
    initialActive.prepend(pillIndicator);
    filterBar.classList.add('has-indicator');
  }

  let activeFlip = null;
  let filterRunId = 0;
  const artifactTierHeadings = artifactTiers
    .map((tier) => tier.querySelector('.tier-heading'))
    .filter(Boolean);

  const applyCloFilter = (filterKey, { animate = true } = {}) => {
    const f = VALID_FILTERS.includes(filterKey) ? filterKey : 'all';
    if (!pills.length || !artifactItems.length) return;

    filterRunId += 1;
    const runId = filterRunId;
    isFiltering = true;

    if (activeFlip) {
      activeFlip.kill();
      activeFlip = null;
    }
    if (hasGsap) {
      gsap.killTweensOf(artifactItems);
      if (artifactTierHeadings.length) gsap.killTweensOf(artifactTierHeadings);
      gsap.set(artifactItems, { clearProps: 'all' });
    }

    const targetPill = pills.find((p) => p.dataset.filter === f) || pills[0];
    const canAnim = animate && motionEnabled && hasFlip;

    const indState = canAnim && pillIndicator && pillIndicator.parentElement !== targetPill
      ? Flip.getState(pillIndicator)
      : null;
    const itemState = canAnim ? Flip.getState(artifactItems) : null;

    pills.forEach((p) => p.setAttribute('aria-pressed', String(p === targetPill)));
    if (pillIndicator && targetPill && pillIndicator.parentElement !== targetPill) {
      targetPill.prepend(pillIndicator);
    }
    if (indState) {
      gsap.killTweensOf(pillIndicator);
      Flip.from(indState, { duration: 0.26, ease: 'power2.inOut', scale: true, simple: true, clearProps: 'transform' });
    }

    let totalShown = 0;
    const visibleItems = [];
    artifactItems.forEach((item) => {
      const tags = (item.dataset.clo || '').toLowerCase().split(/\s+/).filter(Boolean);
      const match = f === 'all' || tags.includes(f);
      item.classList.toggle('is-filtered-out', !match);
      item.setAttribute('aria-hidden', String(!match));
      if (match) {
        totalShown += 1;
        visibleItems.push(item);
      }
    });

    const visibleTierHeadings = [];
    artifactTiers.forEach((tier) => {
      const visibleInTier = tier.querySelectorAll('[data-clo]:not(.is-filtered-out)').length;
      tier.hidden = visibleInTier === 0;
      if (!tier.hidden) {
        const heading = tier.querySelector('.tier-heading');
        if (heading) visibleTierHeadings.push(heading);
      }
    });

    if (hasGsap) {
      if (visibleItems.length) gsap.set(visibleItems, { opacity: 1, y: 0, clearProps: 'transform' });
      if (visibleTierHeadings.length) gsap.set(visibleTierHeadings, { opacity: 1, y: 0, clearProps: 'transform' });
    }
    if (animate) {
      activeRevealGroups.forEach((group) => {
        if (group.isArtifactsTier && !group.trigger.hidden) group.revealed = true;
      });
    }

    if (filterEmpty) filterEmpty.hidden = totalShown > 0;
    if (filterStatus) filterStatus.textContent = `${totalShown} artifact${totalShown === 1 ? '' : 's'} shown`;
    syncChromaticFilterExternal(f);

    if (itemState) {
      activeFlip = Flip.from(itemState, {
        duration: 0.34,
        ease: 'power2.inOut',
        simple: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.24, ease: 'power3.out' }),
        onComplete: () => {
          if (runId !== filterRunId) return;
          activeFlip = null;
          if (hasGsap) {
            gsap.set(artifactItems, { clearProps: 'all' });
            if (artifactTierHeadings.length) gsap.set(artifactTierHeadings, { clearProps: 'opacity,visibility,transform' });
          }
          if (hasST) ScrollTrigger.refresh();
          syncLenisBounds();
          isFiltering = false;
        },
      });
    } else {
      if (hasGsap) {
        if (visibleItems.length) gsap.set(visibleItems, { clearProps: 'opacity,visibility,transform' });
        if (visibleTierHeadings.length) gsap.set(visibleTierHeadings, { clearProps: 'opacity,visibility,transform' });
      }
      if (hasST) ScrollTrigger.refresh();
      syncLenisBounds();
      isFiltering = false;
    }
  };

  pills.forEach((pill) => pill.addEventListener('click', () => applyCloFilter(pill.dataset.filter)));

  const initialCloParam = isHome ? new URLSearchParams(window.location.search).get('clo') : null;
  const initialClo = initialCloParam && VALID_FILTERS.includes(initialCloParam.toLowerCase()) ? initialCloParam.toLowerCase() : null;
  if (initialClo) {
    applyCloFilter(initialClo, { animate: false });
  }

  /* ---------- 7. Command Palette (⌘K / Ctrl+K) ---------- */
  const PALETTE_ITEMS = [
    { label: 'Profile', path: 'index.html#profile', kind: 'Section A' },
    { label: 'Data Engineering Lifecycle', path: 'index.html#lifecycle', kind: 'Section A' },
    { label: 'Learning Journey', path: 'index.html#journey', kind: 'Section B' },
    { label: 'Selected Work & Evidence', path: 'index.html#artifacts', kind: 'Section C' },
    { label: 'Artifact Reflections', path: 'index.html#reflections', kind: 'Section D' },
    { label: 'Course Learning Summary', path: 'index.html#summary', kind: 'Section E' },
    { label: '01 Industry Talk', path: 'artifacts/industry-talk.html', kind: 'CLO1, Published' },
    { label: '02 Data Engineering Lifecycle Video', path: 'artifacts/lifecycle-video.html', kind: 'CLO2, Published' },
    { label: '03 Design Thinking & Figma', path: 'artifacts/design-thinking.html', kind: 'CLO3, In Progress' },
    { label: '04 Industry Visit', path: 'artifacts/industry-visit.html', kind: 'CLO1 CLO3, In Progress' },
    { label: '05 Data Acquisition Work', path: 'artifacts/data-acquisition.html', kind: 'CLO2, In Progress' },
    { label: '06 Presentations', path: 'artifacts/presentations.html', kind: 'CLO3, In Progress' },
    { label: 'Filter: All Artifacts', path: 'index.html?clo=all#artifacts', kind: 'CLO Filter', clo: 'all' },
    { label: 'Filter: CLO1 Explain', path: 'index.html?clo=clo1#artifacts', kind: 'CLO Filter', clo: 'clo1' },
    { label: 'Filter: CLO2 Construct', path: 'index.html?clo=clo2#artifacts', kind: 'CLO Filter', clo: 'clo2' },
    { label: 'Filter: CLO3 Develop', path: 'index.html?clo=clo3#artifacts', kind: 'CLO Filter', clo: 'clo3' },
  ];

  const resolveHref = (item) => {
    if (isHome && item.clo) return '#artifacts';
    if (isHome && item.path.startsWith('index.html#')) return item.path.slice('index.html'.length);
    return root + item.path;
  };

  const paletteTriggers = document.querySelectorAll('[data-palette-open]');
  if (paletteTriggers.length && typeof HTMLDialogElement === 'function') {
    const palette = document.createElement('dialog');
    palette.className = 'palette';
    palette.setAttribute('aria-labelledby', 'palette-title');
    palette.setAttribute('data-lenis-prevent', '');
    palette.innerHTML = `
      <div class="palette-inner">
        <div class="palette-head">
          <div class="palette-head-row">
            <label class="palette-label" id="palette-title" for="palette-input">Jump to section, artifact, or CLO filter</label>
            <button type="button" class="btn kbd-btn" data-palette-close>Esc<span class="visually-hidden"> Close quick jump</span></button>
          </div>
          <input class="palette-input" id="palette-input" type="search" autocomplete="off" spellcheck="false" placeholder="Search sections, artifacts 01 to 06, or CLO1 / CLO2 / CLO3">
        </div>
        <ul class="palette-list" id="palette-list">
          ${PALETTE_ITEMS.map((item) => {
            const search = `${item.label} ${item.kind}`.toLowerCase();
            return `<li data-search="${search}"><a href="${resolveHref(item)}"${item.clo ? ` data-clo-jump="${item.clo}"` : ''}><span>${item.label}</span><span class="palette-kind">${item.kind}</span></a></li>`;
          }).join('')}
        </ul>
        <p class="palette-empty" hidden></p>
        <p class="visually-hidden" aria-live="polite" data-palette-status></p>
      </div>`;
    document.body.appendChild(palette);

    const input = palette.querySelector('#palette-input');
    const listEl = palette.querySelector('.palette-list');
    const rows = [...palette.querySelectorAll('.palette-list li')];
    const links = [...palette.querySelectorAll('.palette-list a')];
    const empty = palette.querySelector('.palette-empty');
    const status = palette.querySelector('[data-palette-status]');
    let opener = null;
    let selectedIdx = 0;

    const visibleLinks = () => links.filter((a) => !a.parentElement.hidden);

    const setSelection = (idx, { focus = false } = {}) => {
      const vis = visibleLinks();
      links.forEach((a) => a.classList.remove('is-selected'));
      if (!vis.length) {
        selectedIdx = -1;
        return;
      }
      selectedIdx = ((idx % vis.length) + vis.length) % vis.length;
      const target = vis[selectedIdx];
      target.classList.add('is-selected');
      target.scrollIntoView({ block: 'nearest' });
      if (focus) target.focus();
    };

    const filterPalette = (q) => {
      const trimmed = q.trim();
      const terms = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      rows.forEach((li) => {
        const match = terms.every((t) => li.dataset.search.includes(t));
        li.hidden = !match;
        if (match) shown += 1;
      });
      empty.hidden = shown > 0;
      if (shown === 0) {
        empty.textContent = `No results for "${trimmed}". Try a section name, artifact 01 to 06, or CLO1 / CLO2 / CLO3.`;
      }
      status.textContent = `${shown} result${shown === 1 ? '' : 's'}`;
      setSelection(0);
    };

    const closePalette = ({ restoreFocus = true } = {}) => {
      if (!palette.open) return;
      palette.close();
      resumeScroll();
      if (restoreFocus && opener && typeof opener.focus === 'function') opener.focus();
    };

    const openPalette = (explicitOpener = null) => {
      if (palette.open) return;
      opener = explicitOpener || document.activeElement;
      input.value = '';
      filterPalette('');
      palette.showModal();
      pauseScroll();
      input.focus();
    };

    openPaletteFromAnywhere = openPalette;

    paletteTriggers.forEach((btn) => {
      if (btn.closest('#mobile-menu')) return;
      btn.addEventListener('click', () => openPalette(btn));
    });
    palette.querySelector('[data-palette-close]').addEventListener('click', () => closePalette());
    palette.addEventListener('click', (e) => { if (e.target === palette) closePalette(); });
    palette.addEventListener('cancel', (e) => { e.preventDefault(); closePalette(); });
    input.addEventListener('input', () => filterPalette(input.value));

    palette.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        closePalette();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Enter') return;
      const vis = visibleLinks();
      if (!vis.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelection(selectedIdx < 0 ? 0 : selectedIdx + 1, { focus: document.activeElement !== input });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (document.activeElement !== input && selectedIdx <= 0) {
          input.focus();
          setSelection(0);
          return;
        }
        setSelection(selectedIdx - 1, { focus: document.activeElement !== input });
      } else if (e.key === 'Enter' && document.activeElement === input) {
        e.preventDefault();
        const chosen = vis[selectedIdx >= 0 ? selectedIdx : 0];
        if (chosen) chosen.click();
      }
    });

    listEl.addEventListener('mousemove', (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      const idx = visibleLinks().indexOf(a);
      if (idx >= 0 && idx !== selectedIdx) setSelection(idx);
    });

    listEl.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      const cloJump = a.dataset.cloJump;
      const href = a.getAttribute('href');
      closePalette({ restoreFocus: false });
      if (isHome && cloJump) {
        e.preventDefault();
        e.stopPropagation();
        applyCloFilter(cloJump);
        scrollToHash('#artifacts');
      } else if (href && href.startsWith('#')) {
        e.preventDefault();
        e.stopPropagation();
        scrollToHash(href);
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (mobileMenu && mobileMenu.open) {
          closeMenuExternal();
          openPalette(menuBtn);
          return;
        }
        const openLb = document.querySelector('dialog.lightbox[open]');
        if (openLb) closeLightboxExternal();
        palette.open ? closePalette() : openPalette();
      }
    });
  }

  /* ---------- 8. Accessible Evidence Lightbox (<dialog>) ---------- */
  const lightboxTriggers = [...document.querySelectorAll('[data-lightbox]')];
  if (lightboxTriggers.length && typeof HTMLDialogElement === 'function') {
    const lb = document.createElement('dialog');
    lb.className = 'lightbox';
    lb.setAttribute('aria-labelledby', 'lightbox-title');
    lb.setAttribute('data-lenis-prevent', '');
    lb.innerHTML = `
      <div class="lightbox-inner">
        <div class="lightbox-head">
          <p id="lightbox-title" class="lightbox-title">Evidence inspection</p>
          <button type="button" class="btn kbd-btn" data-lightbox-close aria-label="Close image inspection">Close (Esc)</button>
        </div>
        <div class="lightbox-stage">
          <img id="lightbox-img" alt="">
        </div>
        <p id="lightbox-caption" class="lightbox-caption"></p>
      </div>`;
    document.body.appendChild(lb);

    const lbImg = lb.querySelector('#lightbox-img');
    const lbCap = lb.querySelector('#lightbox-caption');
    const lbClose = lb.querySelector('[data-lightbox-close]');
    let lbOpener = null;

    const closeLightbox = ({ restoreFocus = true } = {}) => {
      if (!lb.open) return;
      lb.close();
      resumeScroll();
      if (restoreFocus && lbOpener && typeof lbOpener.focus === 'function') lbOpener.focus();
    };
    closeLightboxExternal = () => closeLightbox({ restoreFocus: false });

    const openLightbox = (trigger) => {
      const img = trigger.querySelector('img') || trigger.closest('details')?.querySelector('summary img');
      const src = trigger.dataset.fullSrc || img?.getAttribute('src') || '';
      if (!src) return;
      lbOpener = trigger;
      lbImg.width = img.naturalWidth || img.width;
      lbImg.height = img.naturalHeight || img.height;
      lbImg.src = src;
      lbImg.alt = img?.getAttribute('alt') || 'Evidence image';
      lbCap.textContent = trigger.dataset.caption || trigger.closest('figure')?.querySelector('figcaption')?.textContent || '';
      lb.showModal();
      pauseScroll();
      lbClose.focus();
    };

    lightboxTriggers.forEach((trigger) => trigger.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openLightbox(trigger);
    }));
    lbClose.addEventListener('click', () => closeLightbox());
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
    lb.addEventListener('cancel', (e) => { e.preventDefault(); closeLightbox(); });
  }

  /* ---------- 9. Motion Choreography (gsap.matchMedia + Lenis + Replayable Reveals) ---------- */
  const HOME_REVEAL_SELECTOR = [
    '#profile-title',
    '#profile .hero-role',
    '#profile .hero-summary',
    '#profile .hero-actions',
    '#profile .tb-clos',
    '#profile .portrait-plate',
    '#lifecycle .lifecycle-head',
    '#lifecycle .lifecycle-node',
    '.spec-matrix .skills-col',
    '.spec-matrix .showcase-card',
    '.spec-matrix .extras',
    '#journey .section-head',
    '#journey .journey-jump',
    '#journey .station-body',
    '#artifacts .section-head',
    '#artifacts .filter-bar',
    '#artifacts .tier-heading',
    '#artifacts .artifact-card',
    '#artifacts .artifact-ledger-row',
    '#reflections .section-head',
    '#reflections .reflection-index > li',
    '#summary .section-head',
    '#summary .summary-col',
  ].join(', ');

  const qsa = (rootEl, selector) => (rootEl ? [...rootEl.querySelectorAll(selector)] : []);

  const getSlideRevealGroups = (isDesktop) => {
    if (!isHome) return [];
    const groups = [];
    const addGroup = (slideIdx, trigger, getTargets, { deferInitialHide = false, isArtifactsTier = false } = {}) => {
      if (!trigger) return;
      groups.push({ slideIdx, trigger, getTargets, deferInitialHide, isArtifactsTier, revealed: false });
    };

    const profile = document.getElementById('profile');
    addGroup(
      0,
      profile,
      () => [
        '#profile-title',
        '.hero-role',
        '.hero-summary',
        '.hero-actions',
        '.tb-clos',
        '.portrait-plate',
      ].map((sel) => profile?.querySelector(sel)).filter(Boolean),
      { deferInitialHide: true }
    );

    if (isDesktop) {
      const slide02 = document.querySelector('[data-slide="02"]');
      addGroup(1, slide02, () => [
        slide02?.querySelector('.lifecycle-head'),
        ...qsa(slide02, '.lifecycle-node'),
        ...qsa(slide02, '.skills-col'),
        ...qsa(slide02, '.showcase-card'),
        slide02?.querySelector('.extras'),
      ].filter(Boolean));
    } else {
      const lifecycle = document.getElementById('lifecycle');
      addGroup(1, lifecycle, () => [
        lifecycle?.querySelector('.lifecycle-head'),
        ...qsa(lifecycle, '.lifecycle-node'),
      ].filter(Boolean));

      const specMatrix = document.querySelector('.spec-matrix');
      addGroup(1, specMatrix, () => [
        ...qsa(specMatrix, '.skills-col'),
        ...qsa(specMatrix, '.showcase-card'),
        specMatrix?.querySelector('.extras'),
      ].filter(Boolean));
    }

    const journey = document.getElementById('journey');
    addGroup(2, journey?.querySelector('.section-head'), () => [
      journey?.querySelector('.section-head'),
      journey?.querySelector('.journey-jump'),
    ].filter(Boolean));
    qsa(journey, '.journey-station').forEach((station) => {
      addGroup(2, station, () => [station.querySelector('.station-body')].filter(Boolean));
    });

    const artifacts = document.getElementById('artifacts');
    addGroup(3, artifacts?.querySelector('.section-head'), () => [
      artifacts?.querySelector('.section-head'),
      artifacts?.querySelector('.filter-bar'),
    ].filter(Boolean));

    const featuredTier = artifacts?.querySelector('[data-tier="featured"]');
    addGroup(
      3,
      featuredTier,
      () => (!featuredTier || featuredTier.hidden
        ? []
        : [featuredTier.querySelector('.tier-heading'), ...qsa(featuredTier, '.artifact-card:not(.is-filtered-out)')].filter(Boolean)),
      { isArtifactsTier: true }
    );

    const pendingTier = artifacts?.querySelector('[data-tier="pending"]');
    addGroup(
      3,
      pendingTier,
      () => (!pendingTier || pendingTier.hidden
        ? []
        : [pendingTier.querySelector('.tier-heading'), ...qsa(pendingTier, '.artifact-ledger-row:not(.is-filtered-out)')].filter(Boolean)),
      { isArtifactsTier: true }
    );

    const addSectionReveal = (slideIdx, id, itemSelector) => {
      const section = document.getElementById(id);
      if (!section) return;
      if (isDesktop) {
        addGroup(slideIdx, section, () => [
          section.querySelector('.section-head'),
          ...qsa(section, itemSelector),
        ].filter(Boolean));
      } else {
        const head = section.querySelector('.section-head');
        addGroup(slideIdx, head, () => [head].filter(Boolean));
        qsa(section, itemSelector).forEach((item) => addGroup(slideIdx, item, () => [item]));
      }
    };

    addSectionReveal(4, 'reflections', '.reflection-index > li');
    addSectionReveal(5, 'summary', '.summary-col');

    return groups;
  };

  const ARTIFACT_REVEAL_SELECTOR = [
    '.reading .artifact-kicker',
    '.reading .artifact-title',
    '.reading .artifact-subtitle',
    '.reading .status-banner',
    '.reading .meta-strip',
    '.reading .quick-jump',
    '.reading .part-head',
    '.reading .talk-poster-card',
    '.reading .talk-content',
    '.reading .video-wrap',
    '.reading .video-fallback',
    '.reading .gallery figure',
    '.reading .pdf-card',
    '.reading .breakdown > div',
    '.reading .breakdown h3',
    '.reading .breakdown li',
    '.reading .reflection p',
    '.reading .artifact-foot h2',
    '.reading .credits > li',
    '.reading .pager a',
  ].join(', ');

  let activeRevealGroups = [];
  let activeRevealTriggers = [];
  let activeRevealConfig = { y: 18, duration: 0.44, stagger: 0.055 };
  let activeArtifactGroups = [];
  let activeArtifactTriggers = [];

  const clearAllRevealProps = () => {
    if (!hasGsap) return;
    if (isHome) {
      if (activeFlip) {
        activeFlip.kill();
        activeFlip = null;
      }
      isFiltering = false;
      activeRevealGroups.forEach((group) => {
        group.revealed = true;
      });
      const allTargets = [...document.querySelectorAll(HOME_REVEAL_SELECTOR)];
      if (!allTargets.length) return;
      gsap.killTweensOf(allTargets);
      gsap.set(allTargets, { clearProps: 'opacity,visibility,transform' });
      return;
    }
    if (isArtifact) {
      activeArtifactGroups.forEach((group) => {
        group.revealed = true;
      });
      const allTargets = [...document.querySelectorAll(ARTIFACT_REVEAL_SELECTOR)];
      if (!allTargets.length) return;
      gsap.killTweensOf(allTargets);
      gsap.set(allTargets, { clearProps: 'opacity,visibility,transform' });
    }
  };

  const playGroup = (group, cfg = activeRevealConfig, { delay = 0 } = {}) => {
    if (!hasGsap || !group || group.revealed) return 0;
    const targets = group.getTargets();
    if (!targets.length) return 0;
    group.revealed = true;
    gsap.killTweensOf(targets);
    gsap.fromTo(
      targets,
      { opacity: 0, y: cfg.y },
      {
        opacity: 1,
        y: 0,
        delay,
        duration: cfg.duration,
        stagger: cfg.stagger,
        ease: 'power3.out',
        overwrite: 'auto',
        clearProps: 'opacity,transform',
      }
    );
    return targets.length;
  };

  const resetGroup = (group, cfg = activeRevealConfig) => {
    if (!hasGsap || !group) return;
    const targets = group.getTargets();
    if (!targets.length) return;
    gsap.killTweensOf(targets);
    gsap.set(targets, { opacity: 0, y: cfg.y });
  };

  const playVisibleGroupsForSlide = (slideIdx) => {
    if (!isHome || !hasGsap || !activeRevealGroups.length) return;
    const vh = window.innerHeight;
    let offsetItems = 0;
    activeRevealGroups.forEach((group) => {
      if (!group.trigger || group.revealed) return;
      if (group.isArtifactsTier && isFiltering) return;
      const rect = group.trigger.getBoundingClientRect();
      if (group.slideIdx === slideIdx && rect.top < vh * 0.94 && rect.bottom > 0) {
        const playedCount = playGroup(group, activeRevealConfig, { delay: offsetItems * activeRevealConfig.stagger });
        offsetItems += playedCount;
      }
    });
  };

  const bindBottomRevealGuard = (groups, cfg, shouldSkip) => {
    const flushVisible = () => {
      const vh = window.innerHeight;
      const nearBottom = vh + window.scrollY >= document.documentElement.scrollHeight - 48;
      groups.forEach((group) => {
        if (!group.trigger || group.revealed || (shouldSkip && shouldSkip(group))) return;
        const rect = group.trigger.getBoundingClientRect();
        if (rect.top < (nearBottom ? vh : vh * 0.92)) {
          playGroup(group, cfg);
        }
      });
    };
    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48) {
        flushVisible();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    if (hasST) ScrollTrigger.addEventListener('scrollEnd', flushVisible);
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (hasST) ScrollTrigger.removeEventListener('scrollEnd', flushVisible);
    };
  };

  const mountRevealChoreography = ({ isDesktop }) => {
    if (!isHome || !hasGsap || !hasST) return () => {};

    activeRevealTriggers.forEach((st) => st.kill());
    activeRevealTriggers = [];
    activeRevealGroups = [];

    const cfg = isDesktop
      ? { y: 26, duration: 0.5, stagger: 0.075 }
      : { y: 14, duration: 0.36, stagger: 0.045 };
    activeRevealConfig = cfg;

    const groups = getSlideRevealGroups(isDesktop);
    activeRevealGroups = groups;
    const vh = window.innerHeight;
    const mainEl = document.getElementById('main') || document.querySelector('main');

    groups.forEach((group) => {
      // Deep-link and LCP safe: Hero and groups clearly inside the initial viewport stay visible forever.
      const keepDeepFilteredTier = Boolean(initialClo && group.isArtifactsTier && window.location.hash === '#artifacts');
      if (group.deferInitialHide || keepDeepFilteredTier || group.trigger.getBoundingClientRect().top < vh - 24) {
        group.revealed = true;
        return;
      }

      resetGroup(group, cfg);

      const revealOnce = () => {
        if (group.revealed || isStepping || isHashJumping || (group.isArtifactsTier && isFiltering)) return;
        playGroup(group, cfg);
      };

      const st = ScrollTrigger.create({
        trigger: group.trigger,
        start: isDesktop ? 'top 86%' : 'top 90%',
        end: 'bottom 8%',
        onEnter: revealOnce,
        onEnterBack: revealOnce,
        onLeave: revealOnce,
        onRefresh: (self) => {
          if (self.isActive || self.progress > 0) revealOnce();
        },
      });
      activeRevealTriggers.push(st);
    });

    const teardownBottomGuard = bindBottomRevealGuard(
      groups,
      cfg,
      (group) => isStepping || isHashJumping || (group.isArtifactsTier && isFiltering)
    );

    const onMainFocusIn = (e) => {
      const focusEl = e.target;
      if (!(focusEl instanceof Element)) return;
      groups.forEach((group) => {
        if (group.revealed || (group.isArtifactsTier && isFiltering)) return;
        const targets = group.getTargets();
        if (!targets.length) return;
        if (!targets.some((t) => t === focusEl || t.contains(focusEl))) return;
        playGroup(group, cfg);
      });
    };
    if (mainEl) mainEl.addEventListener('focusin', onMainFocusIn);

    ScrollTrigger.refresh();

    return () => {
      teardownBottomGuard();
      if (mainEl) mainEl.removeEventListener('focusin', onMainFocusIn);
      activeRevealTriggers.forEach((st) => st.kill());
      activeRevealTriggers = [];
      activeRevealGroups = [];
      clearAllRevealProps();
    };
  };

  const playVisibleArtifactGroups = () => {
    if (!isArtifact || !hasGsap || !activeArtifactGroups.length) return;
    const vh = window.innerHeight;
    let step = 0;
    activeArtifactGroups.forEach((group) => {
      if (!group.trigger || group.revealed) return;
      const rect = group.trigger.getBoundingClientRect();
      if (rect.top < vh * 0.96 && rect.bottom > 0) {
        playGroup(group, activeRevealConfig, { delay: step * 0.1 });
        step += 1;
      }
    });
  };

  const getArtifactRevealGroups = () => {
    if (!isArtifact) return [];
    const mainEl = document.getElementById('main') || document.querySelector('main.reading');
    if (!mainEl) return [];
    const groups = [];
    const addGroup = (trigger, targets) => {
      const clean = targets.filter(Boolean);
      if (!trigger || !clean.length) return;
      groups.push({ trigger, getTargets: () => clean, revealed: false });
    };

    qsa(mainEl, 'section.part').forEach((section) => {
      addGroup(section.querySelector('.part-head'), [section.querySelector('.part-head')]);

      const dossier = section.querySelector('.talk-dossier');
      if (dossier) {
        addGroup(dossier, [dossier.querySelector('.talk-poster-card'), dossier.querySelector('.talk-content')]);
      }

      const videoWrap = section.querySelector('.video-wrap');
      if (videoWrap) {
        addGroup(videoWrap, [videoWrap, section.querySelector('.video-fallback')]);
      }

      qsa(section, '.gallery figure').forEach((fig) => {
        addGroup(fig, [fig]);
      });

      const pdfCard = section.querySelector('.pdf-card');
      if (pdfCard) {
        addGroup(pdfCard, [pdfCard]);
      }

      const breakdown = section.querySelector('.breakdown');
      if (breakdown) {
        const breakdownItems = qsa(breakdown, 'li');
        if (breakdownItems.length > 1) {
          addGroup(breakdown.querySelector('h3') || breakdown, [breakdown.querySelector('h3')]);
          breakdownItems.forEach((li) => addGroup(li, [li]));
        } else {
          qsa(breakdown, ':scope > div').forEach((block) => addGroup(block, [block]));
        }
      }

      if (section.classList.contains('reflection')) {
        qsa(section, 'p[data-dimension]').forEach((p) => addGroup(p, [p]));
      }
    });

    const foot = mainEl.querySelector('.artifact-foot');
    if (foot) {
      addGroup(foot.querySelector('h2') || foot, [foot.querySelector('h2'), ...qsa(foot, '.credits > li')]);
      const pager = foot.querySelector('.pager');
      if (pager) addGroup(pager, qsa(pager, 'a'));
    }

    return groups;
  };

  const mountArtifactChoreography = ({ isDesktop }) => {
    if (!isArtifact || !hasGsap || !hasST) return () => {};

    activeArtifactTriggers.forEach((st) => st.kill());
    activeArtifactTriggers = [];
    activeArtifactGroups = [];

    const cfg = isDesktop
      ? { y: 30, duration: 0.54, stagger: 0.08 }
      : { y: 14, duration: 0.36, stagger: 0.045 };
    activeRevealConfig = cfg;

    const groups = getArtifactRevealGroups();
    activeArtifactGroups = groups;
    const vh = window.innerHeight;
    const mainEl = document.getElementById('main') || document.querySelector('main');
    const hashTarget = window.location.hash && window.location.hash.length > 1
      ? document.querySelector(window.location.hash)
      : null;

    if (hashTarget) {
      // Align immediately to the hash target below the sticky header so native smooth-scroll and Lenis never fight.
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const destY = Math.min(maxScroll, Math.max(0, Math.round(hashTarget.getBoundingClientRect().top + window.scrollY + headerOffset())));
      if (lenis && typeof lenis.scrollTo === 'function') {
        lenis.scrollTo(destY, { immediate: true, force: true });
      } else {
        window.scrollTo({ top: destY, behavior: 'instant' });
      }
      syncArtifactSectionExternal(hashTarget.id);
    }

    // Smooth opening cascade for the artifact header on initial arrival at top of page.
    if (!hashTarget && window.scrollY < 40 && mainEl) {
      const heroEls = [
        mainEl.querySelector('.artifact-kicker'),
        mainEl.querySelector('.artifact-title'),
        mainEl.querySelector('.artifact-subtitle'),
        mainEl.querySelector('.status-banner'),
        mainEl.querySelector('.meta-strip'),
        mainEl.querySelector('.quick-jump'),
      ].filter(Boolean);
      if (heroEls.length) {
        gsap.fromTo(
          heroEls,
          { opacity: 1, y: isDesktop ? 10 : 6 },
          {
            opacity: 1,
            y: 0,
            duration: isDesktop ? 0.34 : 0.26,
            stagger: isDesktop ? 0.035 : 0.025,
            ease: 'power3.out',
            overwrite: 'auto',
            clearProps: 'opacity,transform',
          }
        );
      }
    }

    let arrivalStep = 0;
    groups.forEach((group) => {
      const rect = group.trigger.getBoundingClientRect();

      // Keep any content already scrolled above the landing viewport permanently visible when scrolling back up.
      if (rect.bottom <= 0 || rect.top < -24) {
        group.revealed = true;
        return;
      }

      // Cascade elements visible in the landing viewport smoothly one by one (both top-of-page and #thinking arrivals).
      if (rect.top < vh * 0.94) {
        const delay = hashTarget
          ? (0.05 + arrivalStep * (isDesktop ? 0.11 : 0.07))
          : (0.1 + arrivalStep * (isDesktop ? 0.09 : 0.06));
        playGroup(
          group,
          { y: isDesktop ? 26 : 14, duration: isDesktop ? 0.5 : 0.36, stagger: cfg.stagger },
          { delay }
        );
        arrivalStep += 1;
        return;
      }

      resetGroup(group, cfg);

      const revealOnce = () => {
        if (group.revealed) return;
        playGroup(group, cfg);
      };

      const st = ScrollTrigger.create({
        trigger: group.trigger,
        start: isDesktop ? 'top 86%' : 'top 90%',
        end: 'bottom 8%',
        onEnter: revealOnce,
        onEnterBack: revealOnce,
        onLeave: revealOnce,
        onRefresh: (self) => {
          if (self.isActive || self.progress > 0) revealOnce();
        },
      });
      activeArtifactTriggers.push(st);
    });

    const teardownBottomGuard = bindBottomRevealGuard(groups, cfg, null);

    const reflParas = qsa(mainEl, '.reflection p[data-dimension]');
    reflParas.forEach((p) => {
      const st = ScrollTrigger.create({
        trigger: p,
        start: 'top 62%',
        end: 'bottom 38%',
        onToggle: ({ isActive }) => p.classList.toggle('is-reading', isActive),
      });
      activeArtifactTriggers.push(st);
    });

    const onMainFocusIn = (e) => {
      const focusEl = e.target;
      if (!(focusEl instanceof Element)) return;
      groups.forEach((group) => {
        if (group.revealed) return;
        const targets = group.getTargets();
        if (!targets.some((t) => t === focusEl || t.contains(focusEl))) return;
        playGroup(group, cfg);
      });
    };
    if (mainEl) mainEl.addEventListener('focusin', onMainFocusIn);

    ScrollTrigger.refresh();

    return () => {
      teardownBottomGuard();
      if (mainEl) mainEl.removeEventListener('focusin', onMainFocusIn);
      reflParas.forEach((p) => p.classList.remove('is-reading'));
      activeArtifactTriggers.forEach((st) => st.kill());
      activeArtifactTriggers = [];
      activeArtifactGroups = [];
      clearAllRevealProps();
    };
  };

  const mountArtifactSectionTracker = () => {
    if (!isArtifact) return () => {};
    const quickJump = document.querySelector('.quick-jump');
    if (!quickJump) return () => {};
    const jumpLinks = qsa(quickJump, 'a[href^="#"]');
    const sections = jumpLinks
      .map((a) => ({
        id: a.getAttribute('href').slice(1),
        label: a.textContent.trim(),
        link: a,
        el: document.getElementById(a.getAttribute('href').slice(1)),
      }))
      .filter((item) => item.el);
    if (!sections.length) return () => {};

    let railNav = document.querySelector('.slide-rail--artifact');
    if (!railNav) {
      railNav = document.createElement('nav');
      railNav.className = 'slide-rail slide-rail--artifact';
      railNav.setAttribute('aria-label', 'Artifact sections');
      sections.forEach((sec, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slide-rail-btn';
        btn.dataset.sectionTarget = sec.id;
        btn.dataset.label = sec.label;
        btn.setAttribute('aria-label', `Jump to ${num}: ${sec.label}`);
        btn.title = sec.label;
        btn.innerHTML = `<span class="slide-rail-num">${num}</span>`;
        btn.addEventListener('click', () => scrollToHash(`#${sec.id}`));
        railNav.appendChild(btn);
      });
      document.body.appendChild(railNav);
    }

    const railBtns = qsa(railNav, '.slide-rail-btn[data-section-target]');

    let quickIndicator = null;
    if (jumpLinks.length && hasFlip && !quickJump.classList.contains('has-indicator')) {
      jumpLinks.forEach((a) => {
        const inner = document.createElement('span');
        inner.className = 'jump-label';
        while (a.firstChild) inner.appendChild(a.firstChild);
        a.appendChild(inner);
      });
      quickIndicator = document.createElement('span');
      quickIndicator.className = 'jump-indicator';
      quickIndicator.setAttribute('aria-hidden', 'true');
      jumpLinks[0].prepend(quickIndicator);
      quickJump.classList.add('has-indicator');
    } else if (quickJump.classList.contains('has-indicator')) {
      quickIndicator = quickJump.querySelector('.jump-indicator');
    }

    let lastArtifactSectionId = null;
    const setActiveSection = (activeId) => {
      if (!activeId || activeId === lastArtifactSectionId) return;
      lastArtifactSectionId = activeId;
      const targetSec = sections.find((s) => s.id === activeId);
      const state = quickIndicator && targetSec && motionEnabled && hasFlip ? Flip.getState(quickIndicator) : null;
      sections.forEach(({ id, link }) => {
        if (id === activeId) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      if (quickIndicator && targetSec) {
        targetSec.link.prepend(quickIndicator);
        if (state) {
          Flip.from(state, { duration: 0.28, ease: 'power2.inOut', absolute: true, simple: true });
        }
      }
      railBtns.forEach((btn) => {
        if (btn.dataset.sectionTarget === activeId) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      });
    };

    const detectActiveSection = () => {
      const headerH = header ? header.offsetHeight : 64;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScroll > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 28) {
        return sections[sections.length - 1].id;
      }
      const threshold = headerH + Math.min(200, (window.innerHeight - headerH) * 0.28);
      let current = sections[0].id;
      sections.forEach(({ id, el }) => {
        if (el.getBoundingClientRect().top <= threshold) current = id;
      });
      return current;
    };

    let rafPending = false;
    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        setActiveSection(detectActiveSection());
      });
    };

    syncArtifactSectionExternal = setActiveSection;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    setActiveSection(detectActiveSection());

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      syncArtifactSectionExternal = () => {};
    };
  };

  const mountDesktopSlideDeck = () => {
    if (!isHome) return () => {};
    const slides = [...document.querySelectorAll('[data-slide]')];
    const railBtns = [...document.querySelectorAll('.slide-rail-btn[data-slide-jump]')];
    if (!slides.length) return () => {};

    let fallbackTimer = null;
    let cooldownTimer = null;
    let lastWheelTime = 0;
    let glideRunId = 0;
    let activeGlide = null;

    const getHeaderH = () => (header ? header.offsetHeight : 64);

    const getSlideTargetY = (idx) => {
      const headerH = getHeaderH();
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (idx <= 0) return 0;
      const rawTop = Math.max(0, Math.round(slides[idx].getBoundingClientRect().top + window.scrollY - headerH));
      if (idx === slides.length - 1) {
        const clamped = Math.min(rawTop, maxScroll);
        // Frame the final slide (#summary) together with .site-footer without clipping its heading.
        if (maxScroll - rawTop <= 100) return maxScroll;
        return clamped;
      }
      return Math.min(rawTop, maxScroll);
    };

    const getActiveSlideIdx = () => {
      const headerH = getHeaderH();
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScroll > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        return slides.length - 1;
      }
      const threshold = headerH + Math.min(180, (window.innerHeight - headerH) * 0.25);
      let activeIdx = 0;
      slides.forEach((slide, i) => {
        if (slide.getBoundingClientRect().top <= threshold) activeIdx = i;
      });
      return activeIdx;
    };

    const syncSlideRail = (idx) => {
      const targetCode = slides[idx]?.dataset.slide;
      railBtns.forEach((btn, i) => {
        const isCurrent = targetCode ? btn.dataset.slideJump === targetCode : i === idx;
        if (isCurrent) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      });
    };

    const getSlideMetrics = (idx) => {
      const slide = slides[idx];
      const rect = slide.getBoundingClientRect();
      const headerH = getHeaderH();
      const availH = window.innerHeight - headerH;
      const footerEl = document.querySelector('.site-footer');
      const slideHeight = idx === slides.length - 1
        ? slide.offsetHeight + (footerEl ? footerEl.offsetHeight : 0)
        : slide.offsetHeight;
      return {
        rect,
        headerH,
        isTall: slideHeight > availH + 24,
      };
    };

    const isAtEdge = (idx, metrics, dir) => {
      if (dir === 1) {
        if (idx === slides.length - 1) {
          return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 10;
        }
        return metrics.rect.bottom <= window.innerHeight + 10;
      }
      return metrics.rect.top >= metrics.headerH - 10;
    };

    const clearDeckLock = () => {
      const wasLocked = isStepping || isHashJumping;
      glideRunId += 1;
      activeGlide = null;
      clearTimeout(fallbackTimer);
      clearTimeout(cooldownTimer);
      clearTimeout(hashJumpTimer);
      fallbackTimer = null;
      cooldownTimer = null;
      hashJumpTimer = null;
      if (hashJumpTouchCleanup) {
        hashJumpTouchCleanup();
        hashJumpTouchCleanup = null;
      }
      isStepping = false;
      isHashJumping = false;
      if (wasLocked && lenis && typeof lenis.stop === 'function' && typeof lenis.start === 'function' && !document.querySelector('dialog[open]')) {
        lenis.stop();
        lenis.start();
      }
    };

    cancelStepLock = clearDeckLock;
    syncRailExternal = syncSlideRail;

    const goToSlide = (idx) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      clearDeckLock();
      const runId = ++glideRunId;
      isStepping = true;
      syncSlideRail(clamped);

      const startY = window.scrollY;
      const targetY = getSlideTargetY(clamped);
      const glideState = {
        targetIdx: clamped,
        startY,
        targetY,
        lastY: startY,
        dir: targetY >= startY ? 1 : -1,
        settled: false,
      };
      activeGlide = glideState;

      let settled = false;
      const finishGlide = (skipReplay = false) => {
        if (settled || runId !== glideRunId) return;
        settled = true;
        glideState.settled = true;
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
        if (!skipReplay) {
          playVisibleGroupsForSlide(clamped);
        }
        cooldownTimer = setTimeout(() => {
          if (runId !== glideRunId) return;
          cooldownTimer = null;
          activeGlide = null;
          isStepping = false;
          syncSlideRail(getActiveSlideIdx());
        }, 70);
      };

      if (Math.abs(window.scrollY - targetY) <= 2) {
        finishGlide(true);
        return;
      }

      if (lenis && motionEnabled) {
        syncLenisBounds();
        lenis.scrollTo(targetY, {
          duration: 0.52,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          lock: false,
          onComplete: () => finishGlide(false),
        });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      fallbackTimer = setTimeout(() => finishGlide(false), 680);
    };

    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('dialog[open]')) return;
      if (e.target instanceof Element && e.target.closest('[data-lenis-prevent]')) return;

      if (isStepping) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }

      const deltaY = e.deltaMode === 1
        ? e.deltaY * 40
        : (e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY);

      if (Math.abs(e.deltaX) > Math.abs(deltaY) || Math.abs(deltaY) < 6) {
        return;
      }

      const now = performance.now();
      const prevWheelTime = lastWheelTime;
      lastWheelTime = now;

      if (isHashJumping) {
        resetHashJumpLock();
      }

      const activeIdx = getActiveSlideIdx();
      const dir = deltaY > 0 ? 1 : -1;
      const nextIdx = activeIdx + dir;
      const metrics = getSlideMetrics(activeIdx);

      if (!metrics.isTall) {
        if (nextIdx < 0 || nextIdx >= slides.length) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        goToSlide(nextIdx);
        return;
      }

      if (!isAtEdge(activeIdx, metrics, dir)) {
        return;
      }

      const isFreshGesture = (now - prevWheelTime >= 150);
      if (!isFreshGesture) {
        // Absorb residual trackpad inertia so tall slides stop cleanly at the boundary.
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }

      if (nextIdx < 0 || nextIdx >= slides.length) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      goToSlide(nextIdx);
    };

    const onKeydown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const activeEl = document.activeElement;
      if (activeEl && activeEl.matches('input, textarea, select, [contenteditable="true"]')) return;

      const isPageKey = e.key === 'PageDown' || e.key === 'PageUp';
      const isArrowKey = e.key === 'ArrowDown' || e.key === 'ArrowUp';
      if (!isPageKey && !isArrowKey) return;

      if (isArrowKey) {
        const allowArrow = activeEl === document.body ||
          (activeEl && (
            activeEl.closest('.slide-rail') ||
            (activeEl.getAttribute('tabindex') === '-1' && activeEl.matches('h1, h2, section'))
          ));
        if (!allowArrow) return;
      }

      const dir = (e.key === 'PageDown' || e.key === 'ArrowDown') ? 1 : -1;
      const baseIdx = activeGlide ? activeGlide.targetIdx : getActiveSlideIdx();
      const nextIdx = baseIdx + dir;
      if (nextIdx < 0 || nextIdx >= slides.length) return;

      if (isArrowKey && !activeGlide) {
        const metrics = getSlideMetrics(baseIdx);
        if (metrics.isTall && !isAtEdge(baseIdx, metrics, dir)) return;
      }

      e.preventDefault();
      goToSlide(nextIdx);
    };

    const onPointerDown = () => {
      clearDeckLock();
    };

    const onScroll = () => {
      if (!isStepping) {
        syncSlideRail(getActiveSlideIdx());
        return;
      }
      if (!activeGlide) return;
      const y = window.scrollY;
      const { startY, targetY, dir, settled } = activeGlide;
      const minBound = Math.min(startY, targetY) - 16;
      const maxBound = Math.max(startY, targetY) + 16;
      const reversed = !settled && ((y - activeGlide.lastY) * dir < -12);
      const outOfBounds = y < minBound || y > maxBound;
      const lenisDiverged = Boolean(
        lenis && motionEnabled && !settled &&
        Math.abs(y - lenis.animatedScroll) > 36
      );
      const movedDuringCooldown = settled && Math.abs(y - targetY) > 16;
      if (reversed || outOfBounds || lenisDiverged || movedDuringCooldown) {
        clearDeckLock();
        syncSlideRail(getActiveSlideIdx());
        return;
      }
      activeGlide.lastY = y;
      // Reveal unvisited groups smoothly as the target slide glides into view (never flashes visited slides).
      if (!settled) {
        const targetSlide = slides[activeGlide.targetIdx];
        if (targetSlide) {
          const rect = targetSlide.getBoundingClientRect();
          const vh = window.innerHeight;
          const inView = dir === 1 ? rect.top <= vh * 0.62 : rect.top >= -vh * 0.35;
          if (inView) {
            playVisibleGroupsForSlide(activeGlide.targetIdx);
          }
        }
      }
    };

    const rail = document.querySelector('.slide-rail');
    if (rail) rail.hidden = false;
    const railCleanup = railBtns.map((btn, fallbackIdx) => {
      const onClick = () => {
        const matchedIdx = slides.findIndex((s) => s.dataset.slide === btn.dataset.slideJump);
        goToSlide(matchedIdx >= 0 ? matchedIdx : fallbackIdx);
      };
      btn.addEventListener('click', onClick);
      return () => btn.removeEventListener('click', onClick);
    });

    // Capture phase runs before Lenis bubble listener so intercepted step ticks do not double-scroll.
    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    syncSlideRail(getActiveSlideIdx());

    return () => {
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('keydown', onKeydown);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
      railCleanup.forEach((off) => off());
      if (rail) rail.hidden = true;
      clearDeckLock();
      cancelStepLock = resetHashJumpLock;
      syncRailExternal = () => {};
    };
  };

  /* ---------- 9B. Chromatic Chapter Engine, Kinetic Hero Name & Spring Spotlight Tilt ---------- */
  const VALID_CHAPTERS = ['emerald', 'cyan', 'amber', 'copper', 'indigo'];
  const CLO_CHAPTER_MAP = { all: 'copper', clo1: 'cyan', clo2: 'emerald', clo3: 'amber' };

  const mountChromaticEngine = () => {
    let auraRoot = document.querySelector('.chromatic-aura');
    if (!auraRoot) {
      auraRoot = document.createElement('div');
      auraRoot.className = 'chromatic-aura';
      auraRoot.setAttribute('aria-hidden', 'true');
      auraRoot.innerHTML = VALID_CHAPTERS
        .map((key) => `<span class="chromatic-aura-layer" data-aura="${key}"></span>`)
        .join('');
      document.body.prepend(auraRoot);
    }

    const auraLayers = Object.fromEntries(
      VALID_CHAPTERS.map((key) => [key, auraRoot.querySelector(`[data-aura="${key}"]`)])
    );

    const slides = isHome ? [...document.querySelectorAll('[data-slide][data-chapter]')] : [];
    const artifactsSlide = document.getElementById('artifacts');
    let artifactsFilterChapter = CLO_CHAPTER_MAP[initialClo || 'all'] || 'copper';
    let previewChapter = null;
    let paintedChapter = null;
    let lastWeights = { [document.documentElement.dataset.chapter || 'emerald']: 1 };
    let rafPending = false;

    const getAuraMax = () => (isDarkActive() ? 0.16 : 0.085);

    const setRootChapter = (key) => {
      if (!VALID_CHAPTERS.includes(key)) return;
      if (document.documentElement.dataset.chapter !== key) {
        document.documentElement.dataset.chapter = key;
      }
    };

    const paintWeights = (weights, { scrub = false } = {}) => {
      const max = getAuraMax();
      auraRoot.classList.toggle('is-scrubbing', Boolean(scrub && motionEnabled && !previewChapter));
      VALID_CHAPTERS.forEach((key) => {
        const layer = auraLayers[key];
        if (!layer) return;
        const w = previewChapter ? (key === previewChapter ? 1 : 0) : (weights[key] || 0);
        layer.style.opacity = (w * max).toFixed(4);
      });
    };

    const effectiveSlideChapter = (slide) => {
      if (slide === artifactsSlide) return artifactsFilterChapter;
      const ch = slide?.dataset.chapter;
      return VALID_CHAPTERS.includes(ch) ? ch : 'emerald';
    };

    const syncFromScroll = () => {
      if (!isHome || !slides.length) {
        const ch = VALID_CHAPTERS.includes(document.documentElement.dataset.chapter)
          ? document.documentElement.dataset.chapter
          : 'emerald';
        lastWeights = { [ch]: 1 };
        paintWeights(lastWeights, { scrub: false });
        return;
      }

      const headerH = header ? header.offsetHeight : 64;
      const availH = Math.max(240, window.innerHeight - headerH);
      const anchorY = headerH + Math.max(120, availH * 0.42);
      const band = Math.min(260, Math.max(140, availH * 0.3));
      const halfBand = band / 2;
      const rects = slides.map((s) => s.getBoundingClientRect());

      let activeIdx = 0;
      for (let i = 0; i < rects.length; i += 1) {
        if (rects[i].top <= anchorY) activeIdx = i;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
        activeIdx = slides.length - 1;
      }

      const dominantChapter = effectiveSlideChapter(slides[activeIdx]);
      const scrubAura = motionEnabled && isFinePointer();
      const weights = {};

      if (!scrubAura) {
        weights[dominantChapter] = 1;
      } else {
        const nextRect = rects[activeIdx + 1];
        const prevRect = rects[activeIdx - 1];
        const distToNext = nextRect ? nextRect.top - anchorY : Infinity;
        const distFromTop = activeIdx > 0 ? anchorY - rects[activeIdx].top : Infinity;

        if (nextRect && distToNext >= 0 && distToNext < halfBand) {
          const t = (halfBand - distToNext) / band;
          const nextCh = effectiveSlideChapter(slides[activeIdx + 1]);
          weights[dominantChapter] = (weights[dominantChapter] || 0) + (1 - t);
          weights[nextCh] = (weights[nextCh] || 0) + t;
        } else if (prevRect && distFromTop >= 0 && distFromTop < halfBand) {
          const t = (halfBand - distFromTop) / band;
          const prevCh = effectiveSlideChapter(slides[activeIdx - 1]);
          weights[dominantChapter] = (weights[dominantChapter] || 0) + (1 - t);
          weights[prevCh] = (weights[prevCh] || 0) + t;
        } else {
          weights[dominantChapter] = 1;
        }
      }

      lastWeights = weights;
      setRootChapter(dominantChapter);
      if (scrubAura || paintedChapter !== dominantChapter) {
        paintedChapter = dominantChapter;
        paintWeights(weights, { scrub: scrubAura });
      }
    };

    const scheduleScrollSync = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        syncFromScroll();
      });
    };

    syncChromaticThemeExternal = () => {
      paintWeights(lastWeights, { scrub: false });
    };

    syncChromaticFilterExternal = (filterKey) => {
      artifactsFilterChapter = CLO_CHAPTER_MAP[filterKey] || 'copper';
      previewChapter = null;
      syncFromScroll();
    };

    previewChromaticAuraExternal = (chapterKey) => {
      if (!VALID_CHAPTERS.includes(chapterKey)) return;
      if (previewChapter === chapterKey) return;
      previewChapter = chapterKey;
      paintWeights(lastWeights, { scrub: false });
    };

    clearChromaticAuraPreviewExternal = () => {
      if (!previewChapter) return;
      previewChapter = null;
      paintWeights(lastWeights, { scrub: false });
    };

    syncChromaticScrollExternal = syncFromScroll;

    window.addEventListener('scroll', scheduleScrollSync, { passive: true });
    window.addEventListener('resize', scheduleScrollSync, { passive: true });
    syncFromScroll();

    return () => {
      window.removeEventListener('scroll', scheduleScrollSync);
      window.removeEventListener('resize', scheduleScrollSync);
      previewChapter = null;
    };
  };

  const mountKineticHeroName = () => {
    if (!isHome || !motionEnabled) return () => {};
    const titleEl = document.getElementById('profile-title');
    const wrapEl = titleEl?.closest('.name-kinetic-wrap');
    if (!titleEl || !wrapEl) return () => {};

    const originalText = titleEl.textContent.trim();
    if (!originalText) return () => {};

    // Skip 38-span character DOM splitting on touch devices; run one lightweight GPU settle instead.
    const finePointer = isFinePointer();
    if (!finePointer) {
      let touchTween = null;
      if (hasGsap) {
        touchTween = gsap.fromTo(
          titleEl,
          { y: 6 },
          { y: 0, duration: 0.36, ease: 'power3.out', clearProps: 'transform' }
        );
      }
      return () => {
        if (touchTween) touchTween.kill();
      };
    }

    titleEl.setAttribute('aria-label', originalText);
    const frag = document.createDocumentFragment();
    const tokens = originalText.split(/(\s+)/);
    const words = [];
    const chars = [];

    tokens.forEach((tok) => {
      if (/^\s+$/.test(tok)) {
        frag.appendChild(document.createTextNode(tok));
        return;
      }
      const wordSpan = document.createElement('span');
      wordSpan.className = 'name-word';
      wordSpan.setAttribute('aria-hidden', 'true');
      [...tok].forEach((ch) => {
        const chSpan = document.createElement('span');
        chSpan.className = 'name-char';
        chSpan.textContent = ch;
        wordSpan.appendChild(chSpan);
        chars.push({ el: chSpan, y: 0, vy: 0, s: 1, vs: 0, cx: 0, cy: 0, lit: false });
      });
      words.push({ el: wordSpan, left: 0, bottom: 0, width: 0 });
      frag.appendChild(wordSpan);
    });

    titleEl.textContent = '';
    titleEl.appendChild(frag);

    const traceEl = document.createElement('span');
    traceEl.className = 'name-trace';
    traceEl.setAttribute('aria-hidden', 'true');
    wrapEl.appendChild(traceEl);

    // LCP-safe arrival wave: never hides the h1, sweeps a crisp vertical settle across characters.
    let arrivalTween = null;
    if (hasGsap && chars.length) {
      arrivalTween = gsap.fromTo(
        chars.map((c) => c.el),
        { y: 5 },
        { y: 0, duration: 0.48, stagger: 0.012, ease: 'power3.out', clearProps: 'transform' }
      );
    }

    let metricsDirty = true;
    let ptrActive = false;
    let ptrX = 0;
    let ptrY = 0;
    let rafId = null;
    let lastTraceBottom = null;

    const measureMetrics = () => {
      const wrapRect = wrapEl.getBoundingClientRect();
      chars.forEach((c) => {
        const r = c.el.getBoundingClientRect();
        c.cx = r.left + r.width / 2;
        c.cy = r.top + r.height / 2;
      });
      words.forEach((w) => {
        const r = w.el.getBoundingClientRect();
        w.left = r.left - wrapRect.left;
        w.bottom = r.bottom - wrapRect.top;
        w.width = Math.max(8, r.width);
      });
      metricsDirty = false;
    };

    const invalidateMetrics = () => { metricsDirty = true; };

    const updateWordTrace = (targetWord) => {
      if (!targetWord) {
        traceEl.style.opacity = '0';
        lastTraceBottom = null;
        return;
      }
      const wordMetric = words.find((w) => w.el === targetWord);
      if (!wordMetric) return;
      const yPos = Math.round(wordMetric.bottom + 2);
      const xPos = Math.round(wordMetric.left);
      const wPx = Math.round(wordMetric.width);
      const jumpedLine = lastTraceBottom !== null && Math.abs(wordMetric.bottom - lastTraceBottom) >= 6;
      lastTraceBottom = wordMetric.bottom;

      if (jumpedLine) {
        traceEl.classList.add('is-snapping');
        traceEl.style.opacity = '1';
        traceEl.style.transform = `translate3d(${xPos}px, ${yPos}px, 0) scaleX(${Math.max(8, Math.round(wPx * 0.35))})`;
        void traceEl.offsetWidth;
        traceEl.classList.remove('is-snapping');
      }
      traceEl.style.opacity = '1';
      traceEl.style.transform = `translate3d(${xPos}px, ${yPos}px, 0) scaleX(${wPx})`;
    };

    const STIFFNESS = 0.2;
    const DAMPING = 0.74;
    const SIGMA_SQ_2 = 2 * 44 * 44;

    const tick = () => {
      let moving = false;
      for (let i = 0; i < chars.length; i += 1) {
        const c = chars[i];
        let targetY = 0;
        let targetS = 1;
        let shouldLit = false;

        if (ptrActive) {
          const dx = ptrX - c.cx;
          const dy = ptrY - c.cy;
          const distSq = dx * dx + dy * dy;
          if (distSq < 92 * 92) {
            const g = Math.exp(-distSq / SIGMA_SQ_2);
            targetY = -5 * g;
            targetS = 1 + 0.05 * g;
            shouldLit = g > 0.34;
          }
        }

        c.vy = (c.vy + (targetY - c.y) * STIFFNESS) * DAMPING;
        c.y += c.vy;
        c.vs = (c.vs + (targetS - c.s) * STIFFNESS) * DAMPING;
        c.s += c.vs;

        if (c.lit !== shouldLit) {
          c.lit = shouldLit;
          c.el.classList.toggle('is-lit', shouldLit);
        }

        const settled = Math.abs(c.y - targetY) < 0.02 && Math.abs(c.vy) < 0.02 && Math.abs(c.s - targetS) < 0.002 && Math.abs(c.vs) < 0.002;
        if (settled) {
          if (targetY === 0 && (c.y !== 0 || c.s !== 1)) {
            c.y = 0;
            c.vy = 0;
            c.s = 1;
            c.vs = 0;
            c.el.style.transform = '';
          }
        } else {
          moving = true;
          c.el.style.transform = `translate3d(0, ${c.y.toFixed(2)}px, 0) scale(${c.s.toFixed(3)})`;
        }
      }

      if (moving) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const wakeLoop = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onPointerEnter = (e) => {
      if (arrivalTween) {
        arrivalTween.progress(1).kill();
        arrivalTween = null;
      }
      measureMetrics();
      ptrActive = true;
      ptrX = e.clientX;
      ptrY = e.clientY;
      updateWordTrace(e.target.closest?.('.name-word'));
      wakeLoop();
    };

    const onPointerMove = (e) => {
      if (metricsDirty) measureMetrics();
      ptrActive = true;
      ptrX = e.clientX;
      ptrY = e.clientY;
      const word = e.target.closest?.('.name-word');
      if (word) updateWordTrace(word);
      wakeLoop();
    };

    const onPointerLeave = () => {
      ptrActive = false;
      updateWordTrace(null);
      wakeLoop();
    };

    titleEl.addEventListener('pointerenter', onPointerEnter);
    titleEl.addEventListener('pointermove', onPointerMove);
    titleEl.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('resize', invalidateMetrics, { passive: true });
    window.addEventListener('scroll', invalidateMetrics, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(invalidateMetrics);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (arrivalTween) arrivalTween.kill();
      titleEl.removeEventListener('pointerenter', onPointerEnter);
      titleEl.removeEventListener('pointermove', onPointerMove);
      titleEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', invalidateMetrics);
      window.removeEventListener('scroll', invalidateMetrics);
      traceEl.remove();
      titleEl.removeAttribute('aria-label');
      titleEl.textContent = originalText;
    };
  };

  const mountSpotlightTilt = () => {
    if (!motionEnabled || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return () => {};
    }
    const items = [...document.querySelectorAll('[data-spotlight]')];
    if (!items.length) return () => {};

    const STIFFNESS = 0.16;
    const DAMPING = 0.76;
    const activeSet = new Set();
    let rafId = null;
    const cleanups = [];

    const tick = () => {
      activeSet.forEach((st) => {
        st.vrx = (st.vrx + (st.targetRx - st.rx) * STIFFNESS) * DAMPING;
        st.vry = (st.vry + (st.targetRy - st.ry) * STIFFNESS) * DAMPING;
        st.rx += st.vrx;
        st.ry += st.vry;

        const done =
          Math.abs(st.rx - st.targetRx) < 0.015 &&
          Math.abs(st.ry - st.targetRy) < 0.015 &&
          Math.abs(st.vrx) < 0.015 &&
          Math.abs(st.vry) < 0.015;

        if (done) {
          st.rx = st.targetRx;
          st.ry = st.targetRy;
          st.vrx = 0;
          st.vry = 0;
          if (!st.hovering) st.el.style.transform = '';
          st.el.style.willChange = '';
          activeSet.delete(st);
        } else if (st.maxDeg > 0) {
          st.el.style.transform = `perspective(900px) rotateX(${st.rx.toFixed(2)}deg) rotateY(${st.ry.toFixed(2)}deg)`;
        }
      });

      if (activeSet.size > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const wake = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    items.forEach((el) => {
      const maxDeg = Number.parseFloat(el.dataset.tilt || '0') || 0;
      const accent = el.dataset.cardAccent || '';
      const st = { el, maxDeg, hovering: false, rx: 0, ry: 0, vrx: 0, vry: 0, targetRx: 0, targetRy: 0 };

      const updatePointer = (e) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        el.style.setProperty('--spot-x', `${px.toFixed(1)}px`);
        el.style.setProperty('--spot-y', `${py.toFixed(1)}px`);
        if (maxDeg > 0) {
          const nx = Math.max(-1, Math.min(1, (px / rect.width - 0.5) * 2));
          const ny = Math.max(-1, Math.min(1, (py / rect.height - 0.5) * 2));
          st.targetRy = nx * maxDeg;
          st.targetRx = -ny * maxDeg;
          activeSet.add(st);
          wake();
        }
      };

      const onEnter = (e) => {
        st.hovering = true;
        el.classList.add('is-spotlit');
        if (maxDeg > 0) el.style.willChange = 'transform';
        if (accent) previewChromaticAuraExternal(accent);
        updatePointer(e);
      };

      const onMove = (e) => {
        if (!st.hovering) return;
        updatePointer(e);
      };

      const onLeave = () => {
        st.hovering = false;
        st.targetRx = 0;
        st.targetRy = 0;
        el.classList.remove('is-spotlit');
        if (accent) clearChromaticAuraPreviewExternal();
        if (maxDeg > 0) {
          activeSet.add(st);
          wake();
        }
      };

      const onFocusIn = () => {
        if (accent) previewChromaticAuraExternal(accent);
      };

      const onFocusOut = (e) => {
        if (accent && !el.contains(e.relatedTarget)) clearChromaticAuraPreviewExternal();
      };

      el.addEventListener('pointerenter', onEnter);
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('focusin', onFocusIn);
      el.addEventListener('focusout', onFocusOut);

      cleanups.push(() => {
        el.removeEventListener('pointerenter', onEnter);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        el.removeEventListener('focusin', onFocusIn);
        el.removeEventListener('focusout', onFocusOut);
        el.classList.remove('is-spotlit');
        el.style.transform = '';
        el.style.willChange = '';
        el.style.removeProperty('--spot-x');
        el.style.removeProperty('--spot-y');
      });
    });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      activeSet.clear();
      cleanups.forEach((off) => off());
      clearChromaticAuraPreviewExternal();
    };
  };

  if (hasGsap) {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      motionEnabled = true;
      let onTick = null;

      // Run Lenis smooth wheel on fine-pointer desktop only; keep native touch momentum on phones and iPads.
      if (hasLenis && isFinePointer()) {
        lenis = new Lenis({ autoRaf: false });
        if (hasST) lenis.on('scroll', ScrollTrigger.update);
        onTick = (time) => { lenis.raf(time * 1000); };
        gsap.ticker.add(onTick);
        gsap.ticker.lagSmoothing(0);
      }

      if (hasST) {
        gsap.fromTo(
          progressBar,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: document.documentElement,
              start: 'top top',
              end: 'bottom bottom',
              scrub: true,
            },
          }
        );
      } else {
        window.addEventListener('scroll', updateProgressInstant, { passive: true });
        updateProgressInstant();
      }

      const teardownChromatic = mountChromaticEngine();
      const teardownKineticName = mountKineticHeroName();
      const teardownSpotlight = mountSpotlightTilt();
      buildLifecycleConnectors();
      mountJourneyRail();
      const teardownArtifactTracker = isArtifact ? mountArtifactSectionTracker() : () => {};

      return () => {
        motionEnabled = false;
        teardownSpotlight();
        teardownKineticName();
        teardownChromatic();
        teardownArtifactTracker();
        clearJourneyTriggers();
        if (lifecycleTl) { lifecycleTl.kill(); lifecycleTl = null; }
        if (onTick) gsap.ticker.remove(onTick);
        if (lenis) { lenis.destroy(); lenis = null; }
        window.removeEventListener('scroll', updateProgressInstant);
      };
    });

    mm.add(
      {
        isDesktopPointer: '(min-width: 60rem) and (hover: hover) and (pointer: fine)',
        allowMotion: '(prefers-reduced-motion: no-preference)',
      },
      (ctx) => {
        const { isDesktopPointer, allowMotion } = ctx.conditions;
        if (!allowMotion) return;
        if (isDesktopPointer) {
          if (isHome) {
            const teardownReveals = hasST ? mountRevealChoreography({ isDesktop: true }) : () => {};
            const teardownDeck = mountDesktopSlideDeck();
            return () => {
              teardownDeck();
              teardownReveals();
            };
          }
          if (isArtifact && hasST) {
            return mountArtifactChoreography({ isDesktop: true });
          }
          return;
        }
        if (!hasST) return;
        if (isHome) return mountRevealChoreography({ isDesktop: false });
        if (isArtifact) return mountArtifactChoreography({ isDesktop: false });
      }
    );

    mm.add('(prefers-reduced-motion: reduce)', () => {
      motionEnabled = false;
      clearAllRevealProps();
      const teardownChromatic = mountChromaticEngine();
      buildLifecycleConnectors();
      mountJourneyRail();
      const teardownArtifactTracker = isArtifact ? mountArtifactSectionTracker() : () => {};
      window.addEventListener('scroll', updateProgressInstant, { passive: true });
      updateProgressInstant();
      return () => {
        teardownChromatic();
        teardownArtifactTracker();
        window.removeEventListener('scroll', updateProgressInstant);
      };
    });
  } else {
    mountChromaticEngine();
    buildLifecycleConnectors();
    mountJourneyRail();
    if (isArtifact) mountArtifactSectionTracker();
    window.addEventListener('scroll', updateProgressInstant, { passive: true });
    updateProgressInstant();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      syncNavIndicator();
      buildLifecycleConnectors();
      mountJourneyRail();
      syncChromaticScrollExternal();
      if (hasST) ScrollTrigger.refresh();
    });
  }

  /* ---------- 10. Image Fallback, Print, Icons & Dev Self-Check ---------- */
  const toPlaceholder = (img) => {
    const label = img.alt || 'Evidence image pending';
    const box = document.createElement('div');
    box.className = 'evidence-placeholder';
    box.textContent = label;
    const trigger = img.closest('.lightbox-trigger');
    (trigger || img).replaceWith(box);
  };

  document.querySelectorAll('img[data-fallback]').forEach((img) => {
    img.addEventListener('error', () => toPlaceholder(img), { once: true });
    if (img.loading !== 'lazy' && img.complete && img.naturalWidth === 0) toPlaceholder(img);
  });

  document.querySelectorAll('[data-print]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });

  const closedDetailsForPrint = new Set();
  document.querySelectorAll('.extras details').forEach((detail) => {
    detail.addEventListener('toggle', () => {
      if (closedDetailsForPrint.has(detail)) return;
      if (hasST) ScrollTrigger.refresh();
      syncLenisBounds();
      updateProgressInstant();
      syncChromaticScrollExternal();
    });
  });

  document.querySelectorAll('details.pdf-preview').forEach((detail) => {
    detail.addEventListener('toggle', () => {
      if (detail.open) {
        const frame = detail.querySelector('iframe[data-pdf-src]');
        if (frame && !frame.getAttribute('src')) {
          frame.setAttribute('src', frame.dataset.pdfSrc);
        }
      }
      if (hasST) ScrollTrigger.refresh();
      syncLenisBounds();
      updateProgressInstant();
      syncChromaticScrollExternal();
    });
  });

  const expandDetailsForPrint = () => {
    clearAllRevealProps();
    document.querySelectorAll('details:not(.pdf-preview)').forEach((d) => {
      if (!d.open) {
        closedDetailsForPrint.add(d);
        d.open = true;
      }
    });
  };
  const restoreDetailsAfterPrint = () => {
    closedDetailsForPrint.forEach((d) => { d.open = false; });
    closedDetailsForPrint.clear();
    if (hasST) ScrollTrigger.refresh();
    syncLenisBounds();
    updateProgressInstant();
  };
  window.addEventListener('beforeprint', expandDetailsForPrint);
  window.addEventListener('afterprint', restoreDetailsAfterPrint);
  const printMedia = window.matchMedia('print');
  if (typeof printMedia.addEventListener === 'function') {
    printMedia.addEventListener('change', (e) => {
      if (e.matches) expandDetailsForPrint();
      else restoreDetailsAfterPrint();
    });
  }

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons({ attrs: { 'stroke-width': '1.5' } });
  }

  // Lightweight runtime self-check: catches invalid CLO tags, chapter tokens, or rubric regressions silently unless violated.
  if (deck) {
    console.assert(deck.querySelectorAll('.deck-card:not([inert])').length === 1, 'Expected one active portfolio card');
    deck.querySelectorAll('a[href^="#"]').forEach((link) => {
      console.assert(document.getElementById(link.hash.slice(1)), 'Missing deck destination', link.hash);
    });
  }
  artifactItems.forEach((el) => {
    const tags = (el.dataset.clo || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!tags.length || tags.some((t) => !VALID_FILTERS.includes(t))) {
      console.error('[SCST1133 self-check] Invalid data-clo:', el.dataset.clo);
    }
  });
  const rootChapter = document.documentElement.dataset.chapter;
  if (rootChapter && !VALID_CHAPTERS.includes(rootChapter)) {
    console.error('[SCST1133 self-check] Invalid html data-chapter:', rootChapter);
  }
  document.querySelectorAll('[data-card-accent], [data-stage-accent]').forEach((el) => {
    const key = el.dataset.cardAccent || el.dataset.stageAccent;
    if (key && !VALID_CHAPTERS.includes(key)) {
      console.error('[SCST1133 self-check] Invalid accent key:', key);
    }
  });
  document.querySelectorAll('img[src*="utm-fc-logo.png"]').forEach((img) => {
    if (img.closest('[data-tilt]')) {
      console.error('[SCST1133 self-check] utm-fc-logo must not sit inside a tilting container');
    }
  });
})();
