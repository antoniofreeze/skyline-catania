/* SKYLINE CATANIA — interazioni + motion (GSAP/ScrollTrigger/Lenis, ispirazione Palazzo Sogni) */
(function () {
  const LANGS = ['it', 'en', 'es', 'fr', 'zh'];

  /* ---------- i18n ---------- */
  function currentLang() {
    const saved = localStorage.getItem('skyline-lang');
    if (saved && LANGS.includes(saved)) return saved;
    const nav = (navigator.language || 'it').slice(0, 2).toLowerCase();
    return LANGS.includes(nav) ? nav : 'it';
  }

  function applyLang(lang) {
    const dict = I18N[lang] || I18N.it;
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) el.innerHTML = dict[key];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      const key = el.getAttribute('data-i18n-ph');
      if (dict[key] !== undefined) el.setAttribute('placeholder', dict[key]);
    });
    document.querySelectorAll('.lang button').forEach(b => {
      b.classList.toggle('active', b.dataset.lang === lang);
    });
    localStorage.setItem('skyline-lang', lang);
  }

  document.querySelectorAll('.lang button').forEach(b => {
    b.addEventListener('click', () => applyLang(b.dataset.lang));
  });
  applyLang(currentLang());

  /* ---------- header scroll ---------- */
  const header = document.querySelector('.header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const burger = document.querySelector('.burger');
  const nav = document.querySelector('.nav');
  if (burger) {
    burger.addEventListener('click', () => {
      burger.classList.toggle('open');
      nav.classList.toggle('open');
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      burger.classList.remove('open');
      nav.classList.remove('open');
    }));
  }

  /* ---------- forms → email (in attesa di backend/booking engine) ---------- */
  const EMAIL = 'info@skylinecatania.it'; // TODO: email reale del cliente
  document.querySelectorAll('form[data-form]').forEach(form => {
    form.addEventListener('submit', ev => {
      ev.preventDefault();
      const data = new FormData(form);
      const lines = [];
      data.forEach((v, k) => { if (v) lines.push(k + ': ' + v); });
      const subject = form.dataset.form === 'booking'
        ? 'Richiesta prenotazione — Skyline Catania'
        : 'Richiesta informazioni — Skyline Catania';
      location.href = 'mailto:' + EMAIL +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(lines.join('\n'));
      const note = form.querySelector('.form-sent');
      if (note) note.style.display = 'block';
    });
  });

  /* ---------- footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- hero video: assicura l'autoplay ---------- */
  const heroVideo = document.querySelector('.hero-bg video');
  if (heroVideo) {
    const tryPlay = () => { heroVideo.play().catch(() => {}); };
    tryPlay();
    document.addEventListener('visibilitychange', tryPlay);
    window.addEventListener('pointerdown', tryPlay, { once: true });
  }

  /* ---------- nav link attivo (header condiviso) ---------- */
  const page = (location.pathname.split('/').pop() || 'index.html');
  document.querySelectorAll('.nav-links a, .nav-right a, .nav a').forEach(a => {
    if (a.getAttribute('href') === page) a.classList.add('active');
  });

  /* ---------- lista camere: preview al passaggio ---------- */
  const preview = document.querySelector('.rooms-preview img.photo');
  if (preview) {
    document.querySelectorAll('.room-line[data-img]').forEach(line => {
      line.addEventListener('mouseenter', () => {
        const src = line.getAttribute('data-img');
        if (preview.getAttribute('src') === src) return;
        preview.style.opacity = 0;
        setTimeout(() => { preview.src = src; preview.style.opacity = 1; }, 220);
      });
    });
  }

  /* ============================================================
     MOTION — GSAP + ScrollTrigger + Lenis
     Fallback: IntersectionObserver se i CDN non caricano
     ============================================================ */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (window.gsap && window.ScrollTrigger && !reduceMotion) {
    document.documentElement.classList.add('gsap-on');
    gsap.registerPlugin(ScrollTrigger);

    /* ----- smooth scroll (Lenis) ----- */
    if (window.Lenis) {
      const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
      window.__lenis = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    /* ----- apertura: loader a sipario ----- */
    const loader = document.querySelector('.loader');
    const tl = gsap.timeline();
    const seen = sessionStorage.getItem('skyline-loader');

    /* failsafe: mai lasciare il loader bloccato a schermo */
    if (loader) setTimeout(() => {
      if (getComputedStyle(loader).display !== 'none' && !document.hidden) loader.style.display = 'none';
    }, 6000);

    if (loader) {
      if (!seen) {
        sessionStorage.setItem('skyline-loader', '1');
        tl.to('.loader-logo', { opacity: 1, y: 0, duration: 1, ease: 'power3.out' }, 0.25)
          .to('.loader-line span', { scaleX: 1, duration: 0.9, ease: 'power2.inOut' }, '-=0.45')
          .to(loader, { yPercent: -100, duration: 1.05, ease: 'power4.inOut' }, '+=0.4')
          .set(loader, { display: 'none' });
      } else {
        tl.to(loader, { autoAlpha: 0, duration: 0.45, ease: 'power2.out' }, 0.1)
          .set(loader, { display: 'none' });
      }
    }

    /* ----- ingresso hero ----- */
    if (document.querySelector('.hero')) {
      tl.from('.hero-logo', { y: 46, opacity: 0, duration: 1.25, ease: 'power3.out' }, '-=0.5')
        .from('.hero .tagline', { y: 32, opacity: 0, duration: 1, ease: 'power3.out' }, '-=0.85')
        .from('.hero-cta', { y: 26, opacity: 0, duration: 0.9, ease: 'power3.out' }, '-=0.7');

      /* parallax hero: il contenuto sale più lento e sfuma */
      gsap.to('.hero-inner', {
        yPercent: 22, opacity: 0.15, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    /* ----- ingresso page-hero (pagine interne) ----- */
    if (document.querySelector('.page-hero')) {
      tl.from('.page-hero .kicker, .page-hero h1, .page-hero .gold-line, .page-hero .lead',
        { y: 38, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out' }, '-=0.35');
    }

    /* ----- reveal sezioni ----- */
    gsap.utils.toArray('.reveal').forEach(el => {
      gsap.from(el, {
        y: 52, opacity: 0, duration: 1.15, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 86%' }
      });
    });

    /* ----- media: reveal a maschera + parallax interno ----- */
    gsap.utils.toArray('.media').forEach(m => {
      gsap.fromTo(m,
        { clipPath: 'inset(10% 6% 10% 6%)', opacity: 0 },
        {
          clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: 1.35, ease: 'power3.out',
          scrollTrigger: { trigger: m, start: 'top 88%' }
        });
      const mark = m.querySelector('.ph-mark') || (!m.closest('.rooms-preview') && m.querySelector('img.photo'));
      if (mark) {
        gsap.fromTo(mark, { yPercent: 8, scale: 1.12 }, {
          yPercent: -8, scale: 1.02, ease: 'none',
          scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      }
    });

    /* ----- banner full-bleed: parallax sfondo ----- */
    gsap.utils.toArray('.banner-bg img').forEach(img => {
      gsap.fromTo(img, { yPercent: -10 }, {
        yPercent: 10, ease: 'none',
        scrollTrigger: { trigger: img.closest('.banner'), start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    /* ----- logo skyline di sfondo nelle CTA band: parallax lento ----- */
    gsap.utils.toArray('.skyline-bg').forEach(bg => {
      gsap.fromTo(bg, { yPercent: 18 }, {
        yPercent: -12, ease: 'none',
        scrollTrigger: { trigger: bg.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

  } else {
    /* ----- fallback senza GSAP ----- */
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }
})();
