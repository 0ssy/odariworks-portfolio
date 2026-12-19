/* OdariWorks cinematic interactions.
 * Motion is additive to script.js. Tune values in window.JO_CINEMA_CONFIG.
 */
(() => {
  const config = window.JO_CINEMA_CONFIG = Object.assign({
    threeEnabled: true,
    particleCount: 520,
    particleRadius: 1.35,
    autoRotate: 0.0018,
    pointerStrength: 0.16,
    projectTilt: 2.2,
    revealDistance: 34
  }, window.JO_CINEMA_CONFIG || {});

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.hero');
  const sceneCanvas = document.querySelector('.hero-scene');
  let renderer, scene, camera, rig, observer, raf = 0, pointer = { x: 0, y: 0 };
  let pointerHandler, resizeHandler, visibilityHandler;

  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 18);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function initProjectMotion() {
    if (reduceMotion.matches || !finePointer.matches) return;
    const cards = [...document.querySelectorAll('.project-card')];
    cards.forEach(card => {
      const move = event => {
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - .5;
        const y = (event.clientY - bounds.top) / bounds.height - .5;
        card.style.setProperty('--card-tilt-x', (x * config.projectTilt) + 'deg');
        card.style.setProperty('--card-tilt-y', (-y * config.projectTilt) + 'deg');
      };
      const leave = () => {
        card.style.setProperty('--card-tilt-x','0deg');
        card.style.setProperty('--card-tilt-y','0deg');
      };
      card.addEventListener('pointermove',move,{passive:true});
      card.addEventListener('pointerleave',leave,{passive:true});
    });
  }

  function loadThree() {
    if (!config.threeEnabled || !sceneCanvas || !hero || reduceMotion.matches || !finePointer.matches) return;
    if (typeof window.THREE !== 'undefined') { initThree(); return; }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
    script.async = true;
    script.onload = initThree;
    script.onerror = () => { sceneCanvas.hidden = true; };
    document.head.appendChild(script);
  }

  function initThree() {
    if (!window.THREE || renderer || reduceMotion.matches || !sceneCanvas) return;
    const THREE = window.THREE;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: sceneCanvas, alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(sceneCanvas.clientWidth || hero.clientWidth, sceneCanvas.clientHeight || hero.clientHeight, false);
      renderer.setClearColor(0x000000, 0);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
      camera.position.set(0, 0, 10);
      rig = new THREE.Group();
      scene.add(rig);

      const orb = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.05, 2),
        new THREE.MeshBasicMaterial({ color: 0x4ABA94, wireframe: true, transparent: true, opacity: .34 })
      );
      rig.add(orb);
      const inner = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.62, 1),
        new THREE.MeshBasicMaterial({ color: 0x2B3A39, wireframe: true, transparent: true, opacity: .11 })
      );
      inner.rotation.set(.25,.4,.1);
      rig.add(inner);

      const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xD0542D, transparent: true, opacity: .28, wireframe: true });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7,.008,4,180), ringMaterial);
      ring.rotation.set(.95,.3,.35);
      rig.add(ring);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.05,.006,4,180),
        new THREE.MeshBasicMaterial({ color: 0x2B3A39, transparent: true, opacity: .16, wireframe: true }));
      ring2.rotation.set(1.2,-.5,.1);
      rig.add(ring2);

      const positions = new Float32Array(config.particleCount * 3);
      for (let i=0;i<config.particleCount;i++) {
        const radius = 3.1 + Math.random()*2.3;
        const theta = Math.random()*Math.PI*2;
        const phi = Math.acos(2*Math.random()-1);
        positions[i*3] = radius*Math.sin(phi)*Math.cos(theta);
        positions[i*3+1] = radius*Math.sin(phi)*Math.sin(theta);
        positions[i*3+2] = radius*Math.cos(phi);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
      const points = new THREE.Points(geometry,new THREE.PointsMaterial({ color:0x4ABA94,size:config.particleRadius*.01,transparent:true,opacity:.52,sizeAttenuation:true }));
      rig.add(points);

      const resize = () => {
        if (!renderer || !sceneCanvas) return;
        const w = Math.max(1,sceneCanvas.clientWidth || hero.clientWidth);
        const h = Math.max(1,sceneCanvas.clientHeight || hero.clientHeight);
        renderer.setSize(w,h,false);
        camera.aspect = w/h;
        camera.updateProjectionMatrix();
      };
      resizeHandler = resize;
      window.addEventListener('resize',resize,{passive:true});
      pointerHandler = event => {
        const bounds = hero.getBoundingClientRect();
        pointer.x = ((event.clientX-bounds.left)/bounds.width-.5)*2;
        pointer.y = ((event.clientY-bounds.top)/bounds.height-.5)*2;
      };
      hero.addEventListener('pointermove',pointerHandler,{passive:true});
      visibilityHandler = () => {
        if (document.hidden) { cancelAnimationFrame(raf); raf=0; }
        else if (inView && !raf) raf=requestAnimationFrame(render);
      };
      document.addEventListener('visibilitychange',visibilityHandler);
      let inView = false;
      observer = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !document.hidden && !raf) raf=requestAnimationFrame(render);
        else if (!inView && raf) { cancelAnimationFrame(raf); raf=0; }
      },{threshold:0});
      observer.observe(hero);

      function render() {
        if (!renderer || !scene || !inView || document.hidden) { raf=0; return; }
        rig.rotation.y += (pointer.x*config.pointerStrength-rig.rotation.y)*.035 + config.autoRotate;
        rig.rotation.x += (-pointer.y*config.pointerStrength-rig.rotation.x)*.035;
        rig.rotation.z += .00035;
        renderer.render(scene,camera);
        raf=requestAnimationFrame(render);
      }
      resize();
    } catch (error) {
      sceneCanvas.hidden = true;
      renderer?.dispose();
      renderer = null;
    }
  }

  function destroyThree() {
    if (raf) cancelAnimationFrame(raf);
    raf=0;
    observer?.disconnect();
    observer=null;
    if (pointerHandler && hero) hero.removeEventListener('pointermove',pointerHandler);
    if (resizeHandler) window.removeEventListener('resize',resizeHandler);
    if (visibilityHandler) document.removeEventListener('visibilitychange',visibilityHandler);
    if (renderer) {
      renderer.dispose();
      renderer.forceContextLoss?.();
    }
    renderer=null; scene=null; camera=null; rig=null;
  }

  function init() {
    initProjectMotion();
    if (finePointer.matches && !reduceMotion.matches) {
      const start = () => loadThree();
      if ('requestIdleCallback' in window) window.requestIdleCallback(start,{timeout:1800});
      else window.addEventListener('load',start,{once:true});
    }
  }
  reduceMotion.addEventListener?.('change', event => { if (event.matches) destroyThree(); else loadThree(); });
  window.addEventListener('pagehide',destroyThree,{once:true});
  init();
  window.JO_CINEMA = { config, destroy: destroyThree, refresh: () => window.ScrollTrigger?.refresh() };
})();