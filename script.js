(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.nav-links');
  const filterButtons = [...document.querySelectorAll('.filter-chip')];
  const projectCards = [...document.querySelectorAll('.project-card')];
  const projectGroups = [...document.querySelectorAll('.project-group')];
  const filterStatus = document.querySelector('.filter-status');
  const year = document.querySelector('#year');

  // Change these values to tune choreography without hunting through the code.
  window.JO_MOTION_CONFIG = window.JO_MOTION_CONFIG || {
    heroDuration: 0.78,
    heroStagger: 0.095,
    revealDuration: 0.68,
    revealStagger: 0.09,
    revealDistance: 18,
    revealStart: 'top 84%',
    parallaxDistance: 38,
    pointerTilt: 3.2,
    pointerSmoothing: 0.5,
    iconDriftDistance: 3.5,
    iconDriftDuration: 2.4,
    iconDriftStagger: 0.075,
    iconHoverScale: 1.16,
    atmosphereParticleCount: 34,
    atmosphereParticleSpeed: 0.14,
    atmosphereOpacity: 0.42,
    ease: 'power3.out',
    enabled: true
  };
  const motionConfig = window.JO_MOTION_CONFIG;
  let motionContext = null;
  let pointerHandler = null;
  let pointerLeaveHandler = null;
  let pointerTarget = null;
  let motionPreference = null;
  let preferenceHandler = null;
  let atmosphereFrame = 0;
  let atmosphereObserver = null;
  let atmosphereCanvas = null;
  let atmosphereResizeHandler = null;
  let atmosphereVisibilityHandler = null;

  function stopAtmosphere() {
    if (atmosphereFrame) cancelAnimationFrame(atmosphereFrame);
    atmosphereFrame = 0;
    atmosphereObserver?.disconnect();
    atmosphereObserver = null;
    if (atmosphereCanvas && atmosphereResizeHandler) window.removeEventListener('resize', atmosphereResizeHandler);
    if (atmosphereVisibilityHandler) document.removeEventListener('visibilitychange', atmosphereVisibilityHandler);
    atmosphereCanvas = null;
    atmosphereResizeHandler = null;
    atmosphereVisibilityHandler = null;
  }

  function initAtmosphere() {
    stopAtmosphere();
    const canvas = document.querySelector('.hero-atmosphere');
    const hero = canvas?.closest('.hero');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!canvas || !hero || reduceMotion || !motionConfig.enabled) return;
    const context = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!context) return;

    atmosphereCanvas = canvas;
    let width = 0;
    let height = 0;
    let inView = false;
    let particles = [];
    const resize = () => {
      const rect = hero.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.35);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(34, Math.max(12, Math.round(width / 54)), motionConfig.atmosphereParticleCount);
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1.05 + Math.random() * 1.55,
        phase: Math.random() * Math.PI * 2,
        speed: .35 + Math.random() * .65,
        mint: Math.random() > .68
      }));
      draw(performance.now());
    };
    const draw = (now) => {
      if (!atmosphereCanvas) return;
      if (inView && !document.hidden) {
        context.clearRect(0, 0, width, height);
        const t = now * .001;
        particles.forEach((particle) => {
          particle.y -= motionConfig.atmosphereParticleSpeed * particle.speed;
          if (particle.y < -3) particle.y = height + 3;
          const twinkle = .52 + .48 * Math.sin(t * .55 + particle.phase);
          context.beginPath();
          context.arc(particle.x + Math.sin(t * .18 + particle.phase) * 2.5, particle.y, particle.radius, 0, Math.PI * 2);
          context.fillStyle = particle.mint
            ? `rgba(74,186,148,${motionConfig.atmosphereOpacity * twinkle})`
            : `rgba(43,58,57,${motionConfig.atmosphereOpacity * .55 * twinkle})`;
          context.fill();
        });
      }
      if (inView && !document.hidden) atmosphereFrame = requestAnimationFrame(draw);
      else atmosphereFrame = 0;
    };
    atmosphereResizeHandler = resize;
    atmosphereVisibilityHandler = () => {
      if (document.hidden && atmosphereFrame) {
        cancelAnimationFrame(atmosphereFrame);
        atmosphereFrame = 0;
      } else if (!document.hidden && inView && !atmosphereFrame) atmosphereFrame = requestAnimationFrame(draw);
    };
    window.addEventListener('resize', atmosphereResizeHandler, { passive: true });
    document.addEventListener('visibilitychange', atmosphereVisibilityHandler);
    resize();
    atmosphereObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !document.hidden && !atmosphereFrame) atmosphereFrame = requestAnimationFrame(draw);
      else if ((!inView || document.hidden) && atmosphereFrame) {
        cancelAnimationFrame(atmosphereFrame);
        atmosphereFrame = 0;
      }
    }, { threshold: 0 });
    atmosphereObserver.observe(hero);
  }

  function closeNavigation({ returnFocus = false } = {}) {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
    navigation.classList.remove('is-open');
    if (returnFocus) menuButton.focus();
  }

  function initNavigation() {
    if (!menuButton || !navigation) return;
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!open));
      menuButton.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
      navigation.classList.toggle('is-open', !open);
    });
    navigation.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => closeNavigation());
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
        closeNavigation({ returnFocus: true });
      }
    });
  }

  function updateProjectFilter(selected, { animate = true } = {}) {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visibleCount = 0;
    filterButtons.forEach((button) => {
      const active = button.dataset.filter === selected;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    projectCards.forEach((card) => {
      const categories = (card.dataset.categories || '').split(/\s+/).filter(Boolean);
      const shouldShow = selected === 'all' || categories.includes(selected);
      card.hidden = !shouldShow;
      if (shouldShow) {
        visibleCount += 1;
        if (animate && !reduceMotion && window.gsap) {
          window.gsap.fromTo(card, { autoAlpha: 0, y: 12 }, {
            autoAlpha: 1,
            y: 0,
            duration: 0.32,
            ease: 'power2.out',
            clearProps: 'opacity,visibility,transform'
          });
        }
      }
    });
    projectGroups.forEach((group) => {
      group.hidden = ![...group.querySelectorAll('.project-card')].some((card) => !card.hidden);
    });
    if (filterStatus) filterStatus.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'project' : 'projects'}.`;
    if (window.ScrollTrigger && animate) window.ScrollTrigger.refresh();
  }

  function initProjectFilters() {
    if (!filterButtons.length) return;
    const allButton = filterButtons.find((button) => button.dataset.filter === 'all');
    if (allButton) {
      const count = allButton.querySelector('span');
      if (count) count.textContent = String(projectCards.length);
    }
    filterButtons.forEach((button) => {
      button.addEventListener('click', () => updateProjectFilter(button.dataset.filter));
    });
    updateProjectFilter(allButton?.dataset.filter || 'all', { animate: false });
  }

  function animateReveal(targets, trigger, { stagger = 0, distance = motionConfig.revealDistance } = {}) {
    if (!targets.length) return;
    window.gsap.fromTo(targets,
      { autoAlpha: 0, y: distance, filter: 'blur(3px)' },
      {
        autoAlpha: 1,
        y: 0,
        filter: 'blur(0px)',
        duration: motionConfig.revealDuration,
        stagger,
        ease: motionConfig.ease,
        clearProps: 'opacity,visibility,transform,filter',
        scrollTrigger: {
          trigger,
          start: motionConfig.revealStart,
          once: true
        }
      }
    );
  }

  function initPointerResponse() {
    const hero = document.querySelector('.hero');
    const character = document.querySelector('.hero-character');
    const ambience = document.querySelector('.hero-ambience');
    if (!hero || !character || !ambience || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const rotationX = window.gsap.quickTo(character, 'rotationX', { duration: motionConfig.pointerSmoothing, ease: 'power2.out' });
    const rotationY = window.gsap.quickTo(character, 'rotationY', { duration: motionConfig.pointerSmoothing, ease: 'power2.out' });
    const lightX = window.gsap.quickTo(ambience, 'x', { duration: motionConfig.pointerSmoothing, ease: 'power2.out' });
    const lightY = window.gsap.quickTo(ambience, 'y', { duration: motionConfig.pointerSmoothing, ease: 'power2.out' });

    pointerHandler = (event) => {
      const bounds = hero.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width) - 0.5;
      const y = ((event.clientY - bounds.top) / bounds.height) - 0.5;
      rotationX(-y * motionConfig.pointerTilt);
      rotationY(x * motionConfig.pointerTilt);
      lightX(x * 12);
      lightY(y * 10);
    };
    pointerTarget = hero;
    hero.addEventListener('pointermove', pointerHandler, { passive: true });
    pointerLeaveHandler = () => {
      rotationX(0);
      rotationY(0);
      lightX(0);
      lightY(0);
    };
    hero.addEventListener('pointerleave', pointerLeaveHandler, { passive: true });
  }

  function initMotion() {
    if (!motionConfig.enabled || !window.gsap || !window.ScrollTrigger || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    motionContext?.revert();
    motionContext = window.gsap.context(() => {
      const hero = document.querySelector('.hero');
      const titleLines = window.gsap.utils.toArray('.hero-title-line > span');
      const timeline = window.gsap.timeline({ defaults: { ease: motionConfig.ease } });
      timeline.from('.hero-eyebrow', { autoAlpha: 0, y: 14, duration: 0.42 }, 0);
      timeline.from(titleLines, {
        autoAlpha: 0,
        yPercent: 108,
        duration: motionConfig.heroDuration,
        stagger: motionConfig.heroStagger
      }, 0.08);
      timeline.from(['.hero-identity', '.hero-intro', '.hero-now', '.hero-actions', '.hero-meta'], {
        autoAlpha: 0,
        y: 16,
        duration: 0.52,
        stagger: 0.075
      }, 0.38);
      timeline.from('.hero-character', { autoAlpha: 0, y: 24, scale: 0.975, duration: 0.9, ease: 'power2.out' }, 0.2);
      timeline.from('.scroll-cue', { autoAlpha: 0, y: 9, duration: 0.38 }, 0.8);
      timeline.fromTo('.hero-light-sweep', { autoAlpha: 0, xPercent: -18 }, {
        autoAlpha: 1,
        xPercent: 18,
        duration: 0.72,
        ease: 'power2.inOut'
      }, 0.12).to('.hero-light-sweep', { autoAlpha: 0, duration: 0.3 }, '>-0.12');

      const chapterTargets = [
        ['#about .eyebrow, #about h2, #about .about-columns, #about .proof-strip, #about .life-notes', '#about'],
        ['.project-group-heading', '.project-group'],
        ['.notebook-inner > .eyebrow, .notebook-inner .section-heading-row', '#notebook'],
        ['.opensource-content .eyebrow, .opensource-content .section-heading-row', '#opensource'],
        ['.toolbox-content > .eyebrow, .toolbox-content .section-heading-row, .language-gallery, .standout-line', '#toolbox'],
        ['.education-inner', '.education-band'],
        ['.contact-content', '#contact']
      ];
      chapterTargets.forEach(([selector, trigger]) => {
        animateReveal(window.gsap.utils.toArray(selector), trigger, { stagger: 0.075 });
      });
      document.querySelectorAll('.project-group').forEach((group) => {
        animateReveal([...group.querySelectorAll('.project-card')], group, { stagger: 0.055, distance: 15 });
      });
      document.querySelectorAll('.notebook-entry, .pr-item, .toolbox-card').forEach((item) => {
        animateReveal([item], item, { distance: 14 });
      });
      const technologyGallery = document.querySelector('.language-gallery');
      const technologyMarks = window.gsap.utils.toArray('.language-item img, .technology-item img');
      if (technologyGallery && technologyMarks.length) {
        technologyGallery.style.setProperty('--gallery-hover-scale', String(motionConfig.iconHoverScale));
        const drift = window.gsap.to(technologyMarks, {
          y: (index) => index % 2 ? -motionConfig.iconDriftDistance : motionConfig.iconDriftDistance,
          duration: motionConfig.iconDriftDuration,
          stagger: motionConfig.iconDriftStagger,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          paused: true
        });
        window.ScrollTrigger.create({
          trigger: technologyGallery,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: (self) => self.isActive ? drift.play() : drift.pause()
        });
      }
      if (hero && !window.matchMedia('(max-width: 760px)').matches) {
        window.gsap.to('.hero-character', {
          y: -motionConfig.parallaxDistance,
          ease: 'none',
          scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.75 }
        });
      }
      initPointerResponse();
    }, document.body);
  }

  function destroyMotion() {
    motionContext?.revert();
    motionContext = null;
    if (pointerTarget && pointerHandler) pointerTarget.removeEventListener('pointermove', pointerHandler);
    if (pointerTarget && pointerLeaveHandler) pointerTarget.removeEventListener('pointerleave', pointerLeaveHandler);
    pointerTarget = null;
    pointerHandler = null;
    pointerLeaveHandler = null;
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function setupMotionPreference() {
    motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => {
      if (event.matches) {
        destroyMotion();
        stopAtmosphere();
      } else {
        initMotion();
        initAtmosphere();
      }
    };
    preferenceHandler = onChange;
    motionPreference.addEventListener?.('change', onChange);
    initMotion();
    initAtmosphere();
  }



  function initTactileCards() {
    const cards = document.querySelectorAll('.project-card');
    if (!cards.length || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    cards.forEach((card) => {
      const move = (event) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        card.style.setProperty('--card-pointer-x', `${x}px`);
        card.style.setProperty('--card-pointer-y', `${y}px`);
      };
      card.addEventListener('pointermove', move, { passive: true });
    });

    const portrait = document.querySelector('.hero-portrait-wrap');
    const hero = document.querySelector('.hero');
    if (portrait && hero) {
      hero.addEventListener('pointermove', (event) => {
        const rect = hero.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width - .5) * 10;
        const y = ((event.clientY - rect.top) / rect.height - .5) * 8;
        portrait.style.setProperty('--orbit-x', `${x}px`);
        portrait.style.setProperty('--orbit-y', `${y}px`);
      }, { passive: true });
      hero.addEventListener('pointerleave', () => {
        portrait.style.setProperty('--orbit-x', '0px');
        portrait.style.setProperty('--orbit-y', '0px');
      }, { passive: true });
    }
  }

  if (year) year.textContent = String(new Date().getFullYear());
  initNavigation();
  initProjectFilters();
  initTactileCards();
  setupMotionPreference();

  window.JO_MOTION = {
    config: motionConfig,
    destroy: () => {
      destroyMotion();
      stopAtmosphere();
      if (motionPreference && preferenceHandler) motionPreference.removeEventListener?.('change', preferenceHandler);
    },
    refresh: () => window.ScrollTrigger?.refresh()
  };
})();
