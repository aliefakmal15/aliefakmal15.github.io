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

  /* ---------- 4. Full-Width Interactive Lifecycle Schematic ---------- */
  const lifecycleEl = document.querySelector('[data-lifecycle]');
  const lifecycleSvg = lifecycleEl ? lifecycleEl.querySelector('[data-lifecycle-svg]') : null;
  const lifecycleCaption = document.getElementById('lifecycle-caption');
  const lifecycleNodes = lifecycleEl ? [...lifecycleEl.querySelectorAll('.lifecycle-node[data-stage]')] : [];

  let lifecycleTl = null;
  let buildLifecycleConnectors = () => {};

  if (lifecycleEl && lifecycleNodes.length) {
    const defaultCap = lifecycleCaption?.dataset.default || lifecycleCaption?.textContent || '';
    const STAGE_SEGS = { '1': ['1'], '2': ['1', '2'], '3': ['2', '3'], '4': ['3'] };
    let pinnedStage = null;
    let hoveredStage = null;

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
      if (lifecycleCaption) {
        lifecycleCaption.textContent = activeBtn ? activeBtn.dataset.caption : defaultCap;
        lifecycleCaption.classList.toggle('is-active', Boolean(activeBtn));
      }

      if (lifecycleTl) {
        if (!motionEnabled) {
          lifecycleTl.pause();
        } else {
          if (lifecycleTl.paused()) lifecycleTl.play();
          lifecycleTl.timeScale(active ? 0.35 : 1);
        }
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
      if (!wrap || window.innerWidth < 768) return;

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
      syncLifecycle();
    };

    if (typeof ResizeObserver === 'function') {
      let lcTimer = null;
      const ro = new ResizeObserver(() => {
        clearTimeout(lcTimer);
        lcTimer = setTimeout(buildLifecycleConnectors, 120);
      });
      ro.observe(lifecycleEl);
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
          <img id="lightbox-img" src="" alt="">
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
      const img = trigger.querySelector('img');
      const src = trigger.dataset.fullSrc || img?.getAttribute('src') || '';
      if (!src) return;
      lbOpener = trigger;
      lbImg.src = src;
      lbImg.alt = img?.getAttribute('alt') || 'Evidence image';
      lbCap.textContent = trigger.dataset.caption || trigger.closest('figure')?.querySelector('figcaption')?.textContent || '';
      lb.showModal();
      pauseScroll();
      lbClose.focus();
    };

    lightboxTriggers.forEach((btn) => btn.addEventListener('click', () => openLightbox(btn)));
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

  const mountRevealChoreography = ({ isDesktop }) => {
    if (!isHome || !hasGsap || !hasST) return () => {};

    activeRevealTriggers.forEach((st) => st.kill());
    activeRevealTriggers = [];
    activeRevealGroups = [];

    const cfg = isDesktop
      ? { y: 26, duration: 0.5, stagger: 0.075 }
      : { y: 20, duration: 0.42, stagger: 0.065 };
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
        start: 'top 86%',
        end: 'bottom 8%',
        onEnter: revealOnce,
        onEnterBack: revealOnce,
      });
      activeRevealTriggers.push(st);
    });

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
      : { y: 22, duration: 0.44, stagger: 0.065 };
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
        window.scrollTo(0, destY);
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
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.42,
            stagger: 0.05,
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
        const delay = hashTarget ? (0.06 + arrivalStep * 0.11) : (0.14 + arrivalStep * 0.09);
        playGroup(group, { y: 26, duration: 0.5, stagger: cfg.stagger }, { delay });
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
        start: 'top 86%',
        end: 'bottom 8%',
        onEnter: revealOnce,
        onEnterBack: revealOnce,
      });
      activeArtifactTriggers.push(st);
    });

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
      clearDeckLock();
      cancelStepLock = resetHashJumpLock;
      syncRailExternal = () => {};
    };
  };

  if (hasGsap) {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      motionEnabled = true;
      let onTick = null;

      if (hasLenis) {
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

      buildLifecycleConnectors();
      mountJourneyRail();
      const teardownArtifactTracker = isArtifact ? mountArtifactSectionTracker() : () => {};

      return () => {
        motionEnabled = false;
        teardownArtifactTracker();
        clearJourneyTriggers();
        if (lifecycleTl) { lifecycleTl.kill(); lifecycleTl = null; }
        if (onTick) gsap.ticker.remove(onTick);
        if (lenis) { lenis.destroy(); lenis = null; }
        window.removeEventListener('scroll', updateProgressInstant);
      };
    });

    mm.add('(min-width: 60rem) and (prefers-reduced-motion: no-preference)', () => {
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
    });

    mm.add('(max-width: 59.99rem) and (prefers-reduced-motion: no-preference)', () => {
      if (!hasST) return;
      if (isHome) return mountRevealChoreography({ isDesktop: false });
      if (isArtifact) return mountArtifactChoreography({ isDesktop: false });
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      motionEnabled = false;
      clearAllRevealProps();
      buildLifecycleConnectors();
      mountJourneyRail();
      const teardownArtifactTracker = isArtifact ? mountArtifactSectionTracker() : () => {};
      window.addEventListener('scroll', updateProgressInstant, { passive: true });
      updateProgressInstant();
      return () => {
        teardownArtifactTracker();
        window.removeEventListener('scroll', updateProgressInstant);
      };
    });
  } else {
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

  // Lightweight runtime self-check: catches broken anchors or invalid CLO tags silently unless violated.
  artifactItems.forEach((el) => {
    const tags = (el.dataset.clo || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!tags.length || tags.some((t) => !VALID_FILTERS.includes(t))) {
      console.error('[SCST1133 self-check] Invalid data-clo:', el.dataset.clo);
    }
  });
})();
