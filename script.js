(() => {
  'use strict';

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Theme lamp ---------- */

  const lamp = document.getElementById('lamp');
  const savedTheme = localStorage.getItem('albin-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.dataset.theme = savedTheme;
  }

  if (lamp) {
    lamp.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      localStorage.setItem('albin-theme', next);
      lamp.classList.remove('swing');
      void lamp.offsetWidth;
      lamp.classList.add('swing');
    });
    lamp.addEventListener('animationend', () => lamp.classList.remove('swing'));
  }

  /* ---------- Live date ---------- */

  const dateEl = document.getElementById('liveDate');
  if (dateEl) {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    const now = new Date();
    dateEl.textContent = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  /* ---------- Mobile menu ---------- */

  const header = document.getElementById('header');
  const menuBtn = document.getElementById('menuBtn');
  if (menuBtn && header) {
    menuBtn.addEventListener('click', () => {
      const open = header.classList.toggle('menu-open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    document.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        header.classList.remove('menu-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Reveal on scroll ---------- */

  const revealEls = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('in'));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Role flipper in the notepad ---------- */

  const roles = Array.from(document.querySelectorAll('.role'));
  if (roles.length > 1 && !reduce) {
    let roleIndex = 0;
    let roleTimer = null;

    const nextRole = () => {
      const current = roles[roleIndex];
      roleIndex = (roleIndex + 1) % roles.length;
      const next = roles[roleIndex];
      current.classList.remove('is-active');
      current.classList.add('is-out');
      next.classList.remove('is-out');
      next.classList.add('is-active');
      setTimeout(() => current.classList.remove('is-out'), 700);
    };

    const startRoles = () => {
      clearInterval(roleTimer);
      roleTimer = setInterval(nextRole, 2600);
    };
    startRoles();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearInterval(roleTimer);
      else startRoles();
    });
  }

  /* ---------- Counters ---------- */

  const counters = Array.from(document.querySelectorAll('[data-count]'));
  const formatCount = (el, value) => {
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    return `${el.dataset.prefix || ''}${value.toFixed(decimals)}${el.dataset.suffix || ''}`;
  };

  const runCounter = (el) => {
    const target = parseFloat(el.dataset.count);
    const duration = 1600;
    const start = performance.now();
    const tick = (time) => {
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatCount(el, target * eased);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (reduce || !('IntersectionObserver' in window)) {
    counters.forEach((el) => { el.textContent = formatCount(el, parseFloat(el.dataset.count)); });
  } else {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach((el) => counterObserver.observe(el));
  }

  /* ---------- Story timeline ---------- */

  const storyItems = Array.from(document.querySelectorAll('.story-item'));
  const storyYear = document.getElementById('storyYear');
  const storyYearWrap = storyYear ? storyYear.parentElement : null;
  const storyRange = document.getElementById('storyRange');
  const storyCount = document.getElementById('storyCount');
  const storyBar = document.getElementById('storyBar');
  const totalStories = storyItems.length;

  let activeStory = -1;
  let yearTimer = null;

  const updateStory = () => {
    if (!storyItems.length) return;
    const middle = window.innerHeight * 0.5;
    let bestIndex = 0;
    let bestDistance = Infinity;

    storyItems.forEach((item, index) => {
      const rect = item.getBoundingClientRect();
      const distance = Math.abs((rect.top + rect.bottom) / 2 - middle);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });

    if (bestIndex === activeStory) return;
    activeStory = bestIndex;

    const item = storyItems[bestIndex];
    storyItems.forEach((it, index) => it.classList.toggle('is-active', index === bestIndex));

    if (storyRange) storyRange.textContent = item.dataset.range || '';
    if (storyCount) {
      storyCount.textContent = `${String(bestIndex + 1).padStart(2, '0')} / ${String(totalStories).padStart(2, '0')}`;
    }
    if (storyBar) storyBar.style.width = `${((bestIndex + 1) / totalStories) * 100}%`;

    const newYear = item.dataset.year || '';
    if (storyYear && storyYear.textContent !== newYear) {
      if (reduce || !storyYearWrap) {
        storyYear.textContent = newYear;
      } else {
        storyYearWrap.classList.add('swap');
        clearTimeout(yearTimer);
        yearTimer = setTimeout(() => {
          storyYear.textContent = newYear;
          storyYearWrap.classList.remove('swap');
        }, 230);
      }
    }
  };

  /* ---------- Scroll: progress bar, header, nav, story ---------- */

  const progressBar = document.getElementById('progressBar');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = ['home', 'work', 'skills', 'story', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;

    if (header) header.classList.toggle('scrolled', y > 24);

    if (progressBar) {
      const max = root.scrollHeight - window.innerHeight;
      progressBar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    }

    let current = 'home';
    const probe = y + window.innerHeight * 0.35;
    sections.forEach((section) => {
      if (section.offsetTop <= probe) current = section.id;
    });
    navLinks.forEach((link) => link.classList.toggle('active', link.dataset.section === current));

    updateStory();
    ticking = false;
  };

  const requestScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  };

  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);

  /* ---------- Tilt cards ---------- */

  if (finePointer && !reduce) {
    document.querySelectorAll('.tilt').forEach((el) => {
      const max = parseFloat(el.dataset.tilt || '5');
      el.addEventListener('pointermove', (event) => {
        const rect = el.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Magnetic buttons ---------- */

  if (finePointer && !reduce) {
    document.querySelectorAll('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (event) => {
        const rect = el.getBoundingClientRect();
        const x = event.clientX - (rect.left + rect.width / 2);
        const y = event.clientY - (rect.top + rect.height / 2);
        el.style.transform = `translate(${(x * 0.16).toFixed(1)}px, ${(y * 0.26).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Cursor glow ---------- */

  const glow = document.querySelector('.cursor-glow');
  if (glow && finePointer && !reduce) {
    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let glowRaf = null;

    const glowLoop = () => {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      glow.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
      if (Math.abs(targetX - currentX) > 0.4 || Math.abs(targetY - currentY) > 0.4) {
        glowRaf = requestAnimationFrame(glowLoop);
      } else {
        glowRaf = null;
      }
    };

    window.addEventListener('pointermove', (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      document.body.classList.add('cursor-on');
      if (!glowRaf) glowRaf = requestAnimationFrame(glowLoop);
    });
    document.addEventListener('pointerleave', () => document.body.classList.remove('cursor-on'));
  }

  /* ---------- Copy email ---------- */

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    let resetTimer = null;
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          ok = true;
        }
      } catch (err) { ok = false; }

      if (!ok) {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        area.remove();
      }

      btn.textContent = ok ? 'Copied ✓' : 'Copy failed';
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { btn.textContent = 'Copy email'; }, 1800);
    });
  });

  /* ---------- Init ---------- */

  onScroll();
})();
