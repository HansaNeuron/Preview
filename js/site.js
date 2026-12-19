/* This Colourful Nest — site behaviour
   Contact form posts to the existing Cloudflare Worker route (/contact, see worker.js).
   Consent key is unchanged from the previous site so returning visitors keep their choice. */

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ─── Scroll: nav, progress, back-to-top ─────────────────── */
  const nav = $('#nav'), progress = $('#scrollProgress'), toTop = $('#backToTop');
  const onScroll = () => {
    const y = window.scrollY;
    const h = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    nav.classList.toggle('scrolled', y > 40);
    toTop.classList.toggle('visible', y > 500);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
  // Step aside once the footer is on screen, so it never covers the footer links or the Hansa Neuron badge
  const footer = $('.footer');
  if (footer && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => toTop.classList.toggle('at-footer', e.isIntersecting)).observe(footer);
  }

  /* ─── Reveal on scroll ───────────────────────────────────── */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('visible'));
  }

  /* ─── Highlight the nav link for the section in view ───── */
  const links = $$('.nav-links a');
  if ('IntersectionObserver' in window && links.length) {
    const spy = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => {
        const on = a.getAttribute('href') === '#' + e.target.id;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(a => { const t = document.querySelector(a.getAttribute('href')); if (t) spy.observe(t); });
  }

  /* ─── Mobile menu ────────────────────────────────────────── */
  const burger = $('#hamburger'), menu = $('#mobileMenu');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ─── Gallery columns ─────────────────────────────────────
     Plain flex columns (no CSS multi-column: Safari mis-places items in later
     columns, which delayed their fade-in and lazy loading). Items go into the
     shortest column in reading order: 3 columns on desktop, 2 up to 860px. */
  const gallery = $('.gallery');
  if (gallery) {
    const items = $$('[data-i]', gallery).sort((a, b) => a.dataset.i - b.dataset.i);
    const mq = matchMedia('(max-width: 860px)');
    let current = 0;
    const layout = () => {
      const n = mq.matches ? 2 : 3;
      if (n === current) return;
      current = n;
      const cols = Array.from({ length: n }, () => Object.assign(document.createElement('div'), { className: 'gcol' }));
      const h = new Array(n).fill(0);
      items.forEach(el => {
        const ar = parseFloat(el.dataset.ar) || (el.offsetHeight / Math.max(el.offsetWidth, 1)) || .5;
        const k = h.indexOf(Math.min(...h));
        cols[k].appendChild(el);
        h[k] += ar + .06;
      });
      gallery.replaceChildren(...cols);
    };
    layout();
    if (mq.addEventListener) mq.addEventListener('change', layout); else mq.addListener(layout);
  }

  /* ─── Gallery lightbox ───────────────────────────────────── */
  const tiles = $$('.tile[data-i]').sort((a, b) => a.dataset.i - b.dataset.i).map(f => $('button', f));
  const lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  let idx = 0;
  const show = i => {
    idx = (i + tiles.length) % tiles.length;
    const img = $('img', tiles[idx]);
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = tiles[idx].dataset.caption || '';
  };
  tiles.forEach((t, i) => t.addEventListener('click', () => { show(i); lb.showModal(); }));
  $('#lbClose').addEventListener('click', () => lb.close());
  $('#lbPrev').addEventListener('click', () => show(idx - 1));
  $('#lbNext').addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });

  /* ─── Contact form ───────────────────────────────────────── */
  const form = $('#contactForm');
  const label = 'Send enquiry 🎀';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('.form-submit', form), msg = $('#formMessage');
    btn.disabled = true; btn.textContent = 'Sending…';
    msg.className = 'form-message';
    try {
      const res = await fetch('/contact', { method: 'POST', body: new FormData(form) });
      const out = await res.json();
      if (out.success) {
        form.reset();
        btn.textContent = 'Sent 🎀';
        msg.textContent = "Thank you! Your enquiry is with Sophia. Check your inbox for a confirmation email.";
        msg.className = 'form-message ok';
        setTimeout(() => { btn.textContent = label; btn.disabled = false; }, 5000);
      } else {
        throw new Error(out.error || 'The enquiry was not sent.');
      }
    } catch (err) {
      btn.textContent = label; btn.disabled = false;
      msg.textContent = (err && err.message && !/fetch|JSON/i.test(err.message) ? err.message + ' ' : 'The enquiry was not sent. ') +
        'Please try again, or email thiscolourfulnest@gmail.com directly.';
      msg.className = 'form-message err';
    }
  });

  /* ─── Consent + embeds (PECR / UK GDPR) ──────────────────── */
  const KEY = 'tcn_cookie_consent';
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch { /* private mode */ } }
  };
  const banner = $('#cookieBanner');

  function loadEmbeds() {
    $$('.reel[data-src]').forEach(card => {
      const url = card.dataset.src, type = card.dataset.type;
      if (type === 'tiktok') {
        const id = url.split('/').pop();
        card.innerHTML = `<blockquote class="tiktok-embed" cite="${url}" data-video-id="${id}"><a href="${url}">Watch on TikTok</a></blockquote>`;
      } else {
        card.innerHTML = `<blockquote class="instagram-media" data-instgrm-permalink="${url}" data-instgrm-version="14"><a href="${url}">Watch on Instagram</a></blockquote>`;
      }
      card.removeAttribute('data-src');
    });
    const add = src => {
      if (document.querySelector(`script[src="${src}"]`)) return false;
      const s = document.createElement('script'); s.async = true; s.src = src; document.body.appendChild(s); return true;
    };
    if (!add('https://www.instagram.com/embed.js') && window.instgrm) window.instgrm.Embeds.process();
    add('https://www.tiktok.com/embed.js');
    const note = $('#reelsConsent'); if (note) note.hidden = true;
  }

  window.cookieAccept = () => { store.set('accepted'); banner.classList.remove('visible'); loadEmbeds(); };
  window.cookieReject = () => { store.set('rejected'); banner.classList.remove('visible'); };
  window.showCookieBanner = e => { if (e) e.preventDefault(); banner.classList.add('visible'); };

  /* ─── Policy modals ──────────────────────────────────────── */
  let lastFocus = null;
  const openModal = id => {
    lastFocus = document.activeElement;
    const m = document.getElementById(id);
    m.style.display = 'flex'; document.body.style.overflow = 'hidden';
    const c = $('.modal-close', m); if (c) c.focus();
  };
  window.closeModal = id => {
    document.getElementById(id).style.display = 'none'; document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  };
  window.showPrivacyModal = e => { if (e) e.preventDefault(); $$('.modal-overlay').forEach(m => m.style.display = 'none'); openModal('privacyModal'); };
  window.showCookiePolicy = e => { if (e) e.preventDefault(); $$('.modal-overlay').forEach(m => m.style.display = 'none'); openModal('cookieModal'); };
  $$('.modal-overlay').forEach(m => m.addEventListener('click', e => { if (e.target === m) window.closeModal(m.id); }));
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    $$('.modal-overlay').forEach(m => { if (m.style.display !== 'none') window.closeModal(m.id); });
    if (menu.classList.contains('open')) setMenu(false);
  });

  const consent = store.get();
  if (!consent) setTimeout(() => banner.classList.add('visible'), 900);
  else if (consent === 'accepted') loadEmbeds();
})();
