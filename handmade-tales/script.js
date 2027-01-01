/* ==========================================================================
   Handmade Tales — Interactive Case Study Script
   Zero dependencies · Scroll-spy TOC · Tabbed Audit + Synced Pins ·
   Click-to-copy Swatches · Before/After Drag Slider · Fullscreen Lightbox
   ========================================================================== */

(() => {
  'use strict';

  /* 1. Scroll Progress Bar & Sticky Chapter Scroll-Spy */
  const progressBar = document.getElementById('scroll-progress');
  const tocList = document.getElementById('toc-list');
  const tocLinks = Array.from(document.querySelectorAll('.toc-link'));
  const sections = tocLinks
    .map((link) => document.getElementById(link.dataset.section))
    .filter(Boolean);

  let isTouchingToc = false;
  let tocScrollRaf = null;

  if (tocList) {
    tocList.addEventListener('touchstart', () => { isTouchingToc = true; }, { passive: true });
    tocList.addEventListener('touchend', () => {
      setTimeout(() => { isTouchingToc = false; }, 250);
    }, { passive: true });
    tocList.addEventListener('touchcancel', () => { isTouchingToc = false; }, { passive: true });
  }

  function centerActiveTocPill(activeLink) {
    if (!tocList || !activeLink || window.innerWidth > 1023 || isTouchingToc) return;
    if (tocScrollRaf) cancelAnimationFrame(tocScrollRaf);
    tocScrollRaf = requestAnimationFrame(() => {
      const targetLeft =
        activeLink.offsetLeft - tocList.clientWidth / 2 + activeLink.offsetWidth / 2;
      const maxScroll = Math.max(0, tocList.scrollWidth - tocList.clientWidth);
      const clamped = Math.min(maxScroll, Math.max(0, targetLeft));
      tocList.scrollTo({ left: clamped, behavior: 'smooth' });
    });
  }

  function updateScrollProgress() {
    if (!progressBar) return;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    progressBar.style.width = `${pct}%`;
  }

  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            tocLinks.forEach((link) => {
              const active = link.dataset.section === id;
              link.classList.toggle('is-active', active);
              if (active) centerActiveTocPill(link);
            });
          }
        });
      },
      { rootMargin: '-22% 0px -62% 0px', threshold: 0 }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  updateScrollProgress();

  /* 2. Reusable Tab Controller */
  function initTabs(tabAttr, panelAttr) {
    const tabs = Array.from(document.querySelectorAll(`[${tabAttr}]`));
    const panels = Array.from(document.querySelectorAll(`[${panelAttr}]`));
    if (!tabs.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.getAttribute(tabAttr);
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        panels.forEach((panel) => {
          const match = panel.getAttribute(panelAttr) === key;
          panel.classList.toggle('is-active', match);
          panel.hidden = !match;
        });
      });
    });
  }

  initTabs('data-audit-tab', 'data-audit-panel');
  initTabs('data-wf-tab', 'data-wf-panel');
  initTabs('data-ba-tab', 'data-ba-panel');

  /* 3. Synced Heuristic Audit Findings <-> Screenshot Pins */
  document.querySelectorAll('.audit-panel').forEach((panel) => {
    const items = Array.from(panel.querySelectorAll('.finding-item'));
    const pins = Array.from(panel.querySelectorAll('.audit-pin'));

    function activate(targetId) {
      items.forEach((el) => {
        const active = el.dataset.pinTarget === targetId;
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-pressed', String(active));
      });
      pins.forEach((pin) => {
        const active = pin.dataset.pin === targetId;
        pin.classList.toggle('is-active', active);
        pin.setAttribute('aria-pressed', String(active));
      });
    }

    items.forEach((item) => {
      const id = item.dataset.pinTarget;
      item.setAttribute('aria-pressed', String(item.classList.contains('is-active')));
      item.addEventListener('mouseenter', () => activate(id));
      item.addEventListener('click', () => activate(id));
      item.addEventListener('focus', () => activate(id));
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate(id);
        }
      });
    });

    pins.forEach((pin) => {
      const id = pin.dataset.pin;
      pin.setAttribute('aria-pressed', String(pin.classList.contains('is-active')));
      pin.addEventListener('mouseenter', () => activate(id));
      pin.addEventListener('click', () => activate(id));
    });
  });

  /* 4. Click-to-Copy Brand Palette Swatches */
  const copyStatus = document.getElementById('copy-status');
  let copyTimer = null;

  document.querySelectorAll('.swatch[data-hex]').forEach((swatch) => {
    swatch.addEventListener('click', async () => {
      const hex = swatch.dataset.hex;
      try {
        await navigator.clipboard.writeText(hex);
      } catch {
        // Fallback ignored if clipboard blocked on file://
      }
      if (copyStatus) {
        copyStatus.textContent = `Copied ${hex}`;
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyStatus.textContent = 'Click any swatch to copy hex';
        }, 1800);
      }
    });
  });

  /* 5. Interactive Before / After Drag Sliders */
  document.querySelectorAll('[data-compare-slider]').forEach((slider) => {
    const range = slider.querySelector('[data-range]');
    const beforeLayer = slider.querySelector('[data-before-layer]');
    const divider = slider.querySelector('[data-divider]');
    if (!range || !beforeLayer || !divider) return;

    function sync(val) {
      const pct = Math.min(100, Math.max(0, Number(val)));
      beforeLayer.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
      divider.style.left = `${pct}%`;
    }

    function setDragging(active) {
      slider.classList.toggle('is-dragging', active);
    }

    range.addEventListener('input', (e) => sync(e.target.value));
    range.addEventListener('change', (e) => sync(e.target.value));
    range.addEventListener('pointerdown', () => setDragging(true));
    range.addEventListener('pointerup', () => setDragging(false));
    range.addEventListener('pointercancel', () => setDragging(false));
    range.addEventListener('blur', () => setDragging(false));
    sync(range.value);
  });

  /* 6. Fullscreen Blurred Lightbox */
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCaption = document.getElementById('lb-caption');
  const lbCounter = document.getElementById('lb-counter');
  const lbClose = document.getElementById('lb-close');
  const lbPrev = document.getElementById('lb-prev');
  const lbNext = document.getElementById('lb-next');

  const gallery = Array.from(document.querySelectorAll('img[data-lightbox]'));
  let currentIndex = 0;

  function renderLightbox(index) {
    if (!gallery.length || !lbImg) return;
    currentIndex = (index + gallery.length) % gallery.length;
    const target = gallery[currentIndex];
    lbImg.src = target.currentSrc || target.src;
    lbImg.alt = target.alt || '';
    lbCaption.textContent = target.dataset.caption || target.alt || '';
    lbCounter.textContent = `${currentIndex + 1} / ${gallery.length}`;
  }

  function openLightbox(index) {
    renderLightbox(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lbClose?.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }

  gallery.forEach((img, idx) => {
    img.addEventListener('click', () => openLightbox(idx));
  });

  lbClose?.addEventListener('click', closeLightbox);
  lbPrev?.addEventListener('click', () => renderLightbox(currentIndex - 1));
  lbNext?.addEventListener('click', () => renderLightbox(currentIndex + 1));

  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // Touch swipe navigation on mobile lightboxes
  let lbTouchStartX = 0;
  let lbTouchStartY = 0;
  lightbox?.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      lbTouchStartX = e.touches[0].clientX;
      lbTouchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  lightbox?.addEventListener(
    'touchend',
    (e) => {
      if (!e.changedTouches.length || lightbox.hidden) return;
      const dx = e.changedTouches[0].clientX - lbTouchStartX;
      const dy = e.changedTouches[0].clientY - lbTouchStartY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        renderLightbox(dx > 0 ? currentIndex - 1 : currentIndex + 1);
      }
    },
    { passive: true }
  );

  document.addEventListener('keydown', (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') renderLightbox(currentIndex - 1);
    if (e.key === 'ArrowRight') renderLightbox(currentIndex + 1);
  });
})();
