// Pointer-responsive photo framing, with one scheduled update per frame.
(() => {
  const enabled = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  document.querySelectorAll('.event-photo').forEach(photo => {
    let frame = 0;
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      ['--photo-x', '--photo-y', '--mouse-x', '--mouse-y'].forEach(key => photo.style.removeProperty(key));
    }
    photo.addEventListener('pointermove', event => {
      if (!enabled.matches || event.pointerType === 'touch') return;
      const bounds = photo.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        photo.style.setProperty('--photo-x', `${(x - .5) * -12}px`);
        photo.style.setProperty('--photo-y', `${(y - .5) * -12}px`);
        photo.style.setProperty('--mouse-x', `${x * 100}%`);
        photo.style.setProperty('--mouse-y', `${y * 100}%`);
        frame = 0;
      });
    }, { passive: true });
    photo.addEventListener('pointerleave', reset);
    photo.addEventListener('pointercancel', reset);
    photo.addEventListener('click', reset);
    enabled.addEventListener('change', reset);
  });
})();

// Event gallery: native dialog provides focus containment and Escape support.
(() => {
  const dialog = document.getElementById('eventLightbox');
  if (!dialog) return;
  const nativeDialog = typeof dialog.showModal === 'function';
  document.body.append(dialog);
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  const links = [...document.querySelectorAll('[data-event-photo]')];
  const track = dialog.querySelector('.gallery-track');
  const counter = document.getElementById('eventLightboxCounter');
  const swipeHint = dialog.querySelector('.gallery-swipe-hint');
  const nextButton = dialog.querySelector('[data-gallery-next]');
  let touchStartIndex = null;
  const error = dialog.querySelector('.event-image-error');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, trigger, previousOverflow, frame = 0;
  const photos = links.map((link, i) => {
    const slide = document.createElement('div');
    slide.className = 'gallery-slide';
    const photo = new Image();
    photo.alt = link.querySelector('img')?.alt || link.dataset.caption || 'Studio Rauda event';
    photo.draggable = false;
    photo.decoding = 'async';
    slide.append(photo);
    track.append(slide);
    photo.addEventListener('error', () => {
      photo.dataset.failed = 'true';
      if (i === index) error.hidden = false;
    });
    return photo;
  });
  function activate(i) {
    index = i;
    for (const n of [i, (i + 1) % links.length, (i + links.length - 1) % links.length]) {
      if (!photos[n].hasAttribute('src')) photos[n].src = links[n].href;
    }
    photos.forEach((photo, n) => photo.parentElement.setAttribute('aria-hidden', String(n !== i)));
    error.hidden = !photos[i].dataset.failed;
    counter.textContent = `${i + 1} / ${links.length}`;
  }
  function showPhoto(next, instant = false) {
    const i = (next + links.length) % links.length;
    if (!photos[i].hasAttribute('src')) photos[i].src = links[i].href;
    track.scrollTo({ left: track.children[i].offsetLeft,
      behavior: instant || reducedMotion.matches || Math.abs(i - index) > 1 ? 'instant' : 'smooth' });
    if (instant || reducedMotion.matches || Math.abs(i - index) > 1) activate(i);
  }
  track.addEventListener('touchstart', event => {
    touchStartIndex = event.touches.length === 1 ? index : null;
  }, { passive: true });
  track.addEventListener('scroll', () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!dialog.open || !track.clientWidth) return;
      const i = Math.max(0, Math.min(links.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
      if (i !== index) {
        if (touchStartIndex !== null && i !== touchStartIndex && swipeHint) swipeHint.hidden = true;
        activate(i);
      }
    });
  }, { passive: true });
  links.forEach((link, i) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    trigger = link;
    previousOverflow = document.body.style.overflow;
    if (nativeDialog) dialog.showModal();
    else {
      dialog.setAttribute('open', '');
    }
    touchStartIndex = null;
    (nextButton.offsetWidth ? nextButton : track).focus({ preventScroll: true });
    showPhoto(i, true);
    document.body.style.overflow = 'hidden';
  }));
  function restoreFocus() {
    document.body.style.overflow = previousOverflow;
    trigger?.focus({ preventScroll: true });
  }
  function closeGallery() {
    if (nativeDialog) dialog.close();
    else { dialog.removeAttribute('open'); restoreFocus(); }
  }
  dialog.querySelector('[data-gallery-prev]').addEventListener('click', () => showPhoto(index - 1));
  dialog.querySelector('[data-gallery-next]').addEventListener('click', () => showPhoto(index + 1));
  dialog.addEventListener('click', event => {
    if (!event.target.closest('.gallery-slide img, [data-gallery-prev], [data-gallery-next]')) closeGallery();
  });
  dialog.addEventListener('close', restoreFocus);
  dialog.addEventListener('keydown', event => {
    if (!nativeDialog && event.key === 'Escape') closeGallery();
    if (!nativeDialog && event.key === 'Tab') {
      const buttons = [...dialog.querySelectorAll('button')];
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons[buttons.length - 1].focus(); }
      else if (!event.shiftKey && document.activeElement === buttons[buttons.length - 1]) { event.preventDefault(); buttons[0].focus(); }
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      showPhoto(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
})();

// Selected work: accessible filters and a focused, animated story dialog.
(() => {
  const filters = [...document.querySelectorAll('[data-work-filter]')];
  const cards = [...document.querySelectorAll('[data-work]')];
  const dialog = document.getElementById('workDialog');
  if (!dialog || !cards.length) return;
  const stories = [...dialog.querySelectorAll('[data-work-story]')];
  let trigger;
  filters.forEach(filter => filter.addEventListener('click', () => {
    const selected = filter.dataset.workFilter;
    filters.forEach(button => {
      const active = button === filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    cards.forEach(card => { card.hidden = selected !== 'all' && card.dataset.seg !== selected; });
  }));
  cards.forEach(card => card.addEventListener('click', () => {
    const story = stories.find(item => item.dataset.workStory === card.dataset.work);
    if (!story) return;
    stories.forEach(item => { item.hidden = item !== story; });
    trigger = card;
    dialog.showModal();
    dialog.querySelector('[data-work-close]').focus({ preventScroll: true });
  }));
  dialog.querySelector('[data-work-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => trigger?.focus({ preventScroll: true }));
})();

// ── NAV SCROLL ──
  const nav = document.getElementById('mainNav');
  if (nav) {
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 60);
    }, { passive: true });
  }

  // ── MOBILE MENU ──
  const hamburger = document.getElementById('navHamburger');
  const navLinks = document.getElementById('navLinks');
  if (hamburger && navLinks) hamburger.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    hamburger.classList.toggle('active', isOpen);
    hamburger.setAttribute('aria-expanded', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });
  // Close menu on link click
  if (navLinks) navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.classList.remove('active');
      hamburger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });

  // ── SCROLL REVEAL ──
  const reveals = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      // Reset only once an element has fully left the view. This lets the
      // reveal replay naturally when the visitor scrolls back to it.
      e.target.classList.toggle('visible', e.isIntersecting);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -10% 0px' });
  reveals.forEach(el => observer.observe(el));

  const joinForm = document.getElementById('joinEventForm');
  if (joinForm) {
    const button = document.getElementById('joinSubmitBtn');
    const success = document.getElementById('joinSuccess');
    const error = document.getElementById('joinError');
    joinForm.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled || !joinForm.reportValidity()) return;
      error.hidden = true;
      const data = new FormData(joinForm);
      const firstName = data.get('first_name').trim();
      data.set('first_name', firstName);
      button.disabled = true;
      button.textContent = 'Sending…';
      try {
        const response = await fetch(joinForm.action, { method: 'POST', headers: { Accept: 'application/json' }, body: data });
        if (!response.ok || (await response.json()).success !== true) throw new Error('Signup not accepted');
        joinForm.reset();
        document.getElementById('joinFormFields').hidden = true;
        success.textContent = `Thank you, ${firstName}. We’ve received your signup request for Studio Rauda’s events and insights.`;
        success.hidden = false;
        success.focus();
      } catch {
        error.hidden = false;
      } finally {
        button.disabled = false;
        button.textContent = 'Subscribe to updates';
      }
    });
  }
