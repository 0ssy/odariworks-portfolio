/* OdariWorks — cinematic interaction layer.
   Tune the scene and interaction language through window.JO_CINEMA_CONFIG.
   The existing script.js remains responsible for navigation, filters and GSAP chapter reveals. */
(() => {
  const config = window.JO_CINEMA_CONFIG = Object.assign({
    threeEnabled: true, particleCount: 420, particleSize: 1.25,
    autoRotate: 0.0012, pointerStrength: 0.13, projectTilt: 2.4,
    cursorParallax: 14, cardLift: 7, sceneOpacity: .72
  }, window.JO_CINEMA_CONFIG || {});
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const hero = document.querySelector('.hero');
  const header = document.querySelector('.site-header');
  const sceneCanvas = document.querySelector('.hero-scene');
  let raf = 0, renderer = null, scene = null, camera = null, rig = null;
  let observer = null, pointer = {x:0,y:0}, sceneVisible = false;
  let scrollRaf = 0, heroPointer = null, heroLeave = null, cardCleanups = [], scrollCleanup = null;

  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  function updateScroll(){
    scrollRaf=0;
    const max=document.documentElement.scrollHeight-innerHeight;
    document.documentElement.style.setProperty('--cinema-progress',String(max>0?clamp(scrollY/max,0,1):0));
    header?.classList.toggle('is-scrolled',scrollY>18);
  }
  addEventListener('scroll',()=>{if(!scrollRaf)scrollRaf=requestAnimationFrame(updateScroll)},{passive:true});
  addEventListener('resize',updateScroll,{passive:true}); updateScroll();

  function initHeroPointer(){
    if(!hero||!fine.matches||reduce.matches)return;
    heroPointer=e=>{
      const r=hero.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      hero.style.setProperty('--hero-pointer-x',(x*config.cursorParallax)+'px');
      hero.style.setProperty('--hero-pointer-y',(y*config.cursorParallax)+'px');
      hero.style.setProperty('--cinema-line-x',(x*-18)+'px');
      pointer.x=x*2; pointer.y=y*2;
    };
    hero.addEventListener('pointermove',heroPointer,{passive:true});
    heroLeave=()=>{
      hero.style.setProperty('--hero-pointer-x','0px');
      hero.style.setProperty('--hero-pointer-y','0px');
      hero.style.setProperty('--cinema-line-x','0px');
      pointer={x:0,y:0};
    };
    hero.addEventListener('pointerleave',heroLeave,{passive:true});
  }

  function initProjectInteractions(){
    if(reduce.matches||!fine.matches)return;
    document.querySelectorAll('.project-card').forEach(card=>{
      card.style.setProperty('--cinema-card-lift',config.cardLift+'px');
      const move=e=>{
        const r=card.getBoundingClientRect();
        const x=clamp((e.clientX-r.left)/r.width,0,1);
        const y=clamp((e.clientY-r.top)/r.height,0,1);
        card.style.setProperty('--card-light-x',(x*100)+'%');
        card.style.setProperty('--card-light-y',(y*100)+'%');
        card.style.setProperty('--card-tilt-x',((x-.5)*config.projectTilt)+'deg');
        card.style.setProperty('--card-tilt-y',((.5-y)*config.projectTilt)+'deg');
      };
      const leave=()=>{
        card.style.setProperty('--card-tilt-x','0deg');
        card.style.setProperty('--card-tilt-y','0deg');
      };
      card.addEventListener('pointermove',move,{passive:true});
      card.addEventListener('pointerleave',leave,{passive:true});
      cardCleanups.push(()=>{card.removeEventListener('pointermove',move);card.removeEventListener('pointerleave',leave)});
    });
  }

  function initChapterNavigation(){
    const links=[...document.querySelectorAll('.nav-links a[href^="#"]')];
    const targets=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if(!('IntersectionObserver'in window))return;
    const active=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        links.forEach(a=>{
          const current=a.getAttribute('href')==='#'+entry.target.id;
          if(current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
        });
      });
    },{rootMargin:'-25% 0px -62% 0px',threshold:0});
    targets.forEach(t=>active.observe(t));
    addEventListener('pagehide',()=>active.disconnect(),{once:true});
  }

  function loadThree(){
    if(!config.threeEnabled||!sceneCanvas||!hero||reduce.matches||!fine.matches)return;
    if(window.THREE){initThree();return}
    if(document.querySelector('script[data-odari-three]'))return;
    const s=document.createElement('script');s.dataset.odariThree='true';
    s.src='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';s.async=true;
    s.onload=initThree;s.onerror=()=>{sceneCanvas.hidden=true};
    document.head.appendChild(s);
  }

  function initThree(){
    if(!window.THREE||renderer||reduce.matches||!sceneCanvas)return;
    const T=window.THREE;
    try{
      renderer=new T.WebGLRenderer({canvas:sceneCanvas,alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));
      renderer.setClearColor(0x000000,0);
      scene=new T.Scene();
      camera=new T.PerspectiveCamera(32,1,.1,100);
      camera.position.set(0,0,11);
      rig=new T.Group();scene.add(rig);

      // A layered architectural frame: deliberately not a generic sphere or floating cube.
      const mint=new T.LineBasicMaterial({color:0x4ABA94,transparent:true,opacity:.62});
      const ink=new T.LineBasicMaterial({color:0x2B3A39,transparent:true,opacity:.3});
      const rust=new T.MeshBasicMaterial({color:0xD0542D,wireframe:true,transparent:true,opacity:.22});
      const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.15,4.35,.42)),mint);
      frame.rotation.set(.13,-.24,.12);rig.add(frame);
      const inner=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.25,3.35,.3)),ink);
      inner.rotation.set(-.16,.31,-.1);rig.add(inner);
      const axis=new T.Mesh(new T.TorusGeometry(2.35,.009,3,160),rust);
      axis.rotation.set(1.1,.24,.18);rig.add(axis);
      const orbit=new T.Mesh(new T.TorusGeometry(2.75,.006,3,160),new T.MeshBasicMaterial({color:0x4ABA94,wireframe:true,transparent:true,opacity:.2}));
      orbit.rotation.set(.35,1.12,.55);rig.add(orbit);
      const spine=new T.Mesh(new T.CylinderGeometry(.012,.012,5.8,8),new T.MeshBasicMaterial({color:0xD0542D,transparent:true,opacity:.48}));
      spine.rotation.z=.22;rig.add(spine);

      const p=new Float32Array(config.particleCount*3);
      for(let i=0;i<config.particleCount;i++){
        const a=Math.random()*Math.PI*2,rad=2.8+Math.random()*2.8,z=(Math.random()-.5)*5.8;
        p[i*3]=Math.cos(a)*rad;p[i*3+1]=Math.sin(a)*rad;p[i*3+2]=z;
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));
      rig.add(new T.Points(geo,new T.PointsMaterial({color:0x4ABA94,size:config.particleSize*.012,transparent:true,opacity:.46,sizeAttenuation:true})));

      const resize=()=>{
        if(!renderer)return;
        const w=Math.max(1,sceneCanvas.clientWidth||hero.clientWidth);
        const h=Math.max(1,sceneCanvas.clientHeight||hero.clientHeight);
        renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
      };
      const render=()=>{
        if(!renderer||!sceneVisible||document.hidden){raf=0;return}
        rig.rotation.y+=(pointer.x*config.pointerStrength-rig.rotation.y)*.025+config.autoRotate;
        rig.rotation.x+=(-pointer.y*config.pointerStrength-rig.rotation.x)*.025;
        rig.rotation.z+=.00018;
        renderer.render(scene,camera);raf=requestAnimationFrame(render);
      };
      observer=new IntersectionObserver(([entry])=>{
        sceneVisible=entry.isIntersecting;
        if(sceneVisible&&!document.hidden&&!raf)raf=requestAnimationFrame(render);
        else if(!sceneVisible&&raf){cancelAnimationFrame(raf);raf=0}
      },{threshold:0});
      observer.observe(hero);
      const visibility=()=>{if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0}else if(!document.hidden&&sceneVisible&&!raf)raf=requestAnimationFrame(render)};
      document.addEventListener('visibilitychange',visibility);
      const onResize=()=>resize();addEventListener('resize',onResize,{passive:true});
      sceneCanvas.style.opacity=String(config.sceneOpacity);resize();
      cleanupThree=()=>{
        document.removeEventListener('visibilitychange',visibility);removeEventListener('resize',onResize);
        scene?.traverse(obj=>{obj.geometry?.dispose?.();if(Array.isArray(obj.material))obj.material.forEach(m=>m.dispose?.());else obj.material?.dispose?.()});
        renderer?.dispose();renderer?.forceContextLoss?.();
      };
    }catch(err){sceneCanvas.hidden=true;renderer?.dispose();renderer=null}
  }
  let cleanupThree=()=>{};
  function destroyThree(){
    if(raf)cancelAnimationFrame(raf);raf=0;observer?.disconnect();observer=null;
    cleanupThree();renderer=null;scene=null;camera=null;rig=null;
  }
  function initScrollChoreography(){
    if(reduce.matches||!window.gsap||!window.ScrollTrigger)return;
    const gsap=window.gsap;gsap.registerPlugin(window.ScrollTrigger);
    const ctx=gsap.context(()=>{
      // Additional choreography targets details not animated by the original reveal timeline.
      gsap.utils.toArray('.about-photo,.proof-strip strong,.project-flow li,.contact-details>div').forEach((node,i)=>{
        gsap.fromTo(node,{y:24,autoAlpha:0},{y:0,autoAlpha:1,duration:.72,ease:'power3.out',delay:(i%4)*.035,
          scrollTrigger:{trigger:node,start:'top 91%',once:true}});
      });
      const aboutPhoto=document.querySelector('.about-photo');
      if(aboutPhoto&&matchMedia('(min-width: 761px)').matches){
        gsap.to(aboutPhoto,{y:-28,ease:'none',scrollTrigger:{trigger:'#about',start:'top bottom',end:'bottom top',scrub:.8}});
      }
      const work=document.querySelector('.work-section');
      if(work){
        gsap.fromTo(work,{backgroundPosition:'50% 0%'},{backgroundPosition:'50% 100%',ease:'none',
          scrollTrigger:{trigger:work,start:'top bottom',end:'bottom top',scrub:1}});
      }
      gsap.utils.toArray('.language-item').forEach((item,i)=>{
        gsap.fromTo(item,{y:14,autoAlpha:0},{y:0,autoAlpha:1,duration:.5,delay:(i%7)*.04,ease:'power2.out',
          scrollTrigger:{trigger:item,start:'top 94%',once:true}});
      });
    },document.body);
    return ()=>ctx.revert();
  }
  function init(){
    initHeroPointer();initProjectInteractions();initChapterNavigation();scrollCleanup=initScrollChoreography();
    if(fine.matches&&!reduce.matches){
      const start=()=>loadThree();
      if('requestIdleCallback'in window)requestIdleCallback(start,{timeout:1800});
      else addEventListener('load',start,{once:true});
    }
  }
  reduce.addEventListener?.('change',e=>{
    if(e.matches){destroyThree();scrollCleanup?.();scrollCleanup=null;cardCleanups.forEach(fn=>fn());cardCleanups=[];if(hero&&heroPointer)hero.removeEventListener('pointermove',heroPointer);if(hero&&heroLeave)hero.removeEventListener('pointerleave',heroLeave);heroPointer=null;heroLeave=null;}
    else init();
  });
  addEventListener('pagehide',destroyThree,{once:true});
  init();
  window.JO_CINEMA={
    config,
    destroy:()=>{destroyThree();scrollCleanup?.();cardCleanups.forEach(fn=>fn());cardCleanups=[];if(hero&&heroPointer)hero.removeEventListener('pointermove',heroPointer);if(hero&&heroLeave)hero.removeEventListener('pointerleave',heroLeave)},
    refresh:()=>window.ScrollTrigger?.refresh()
  };
})();