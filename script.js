/**
 * Animated Slider (single-file)
 * - Canvas mask reveal implemented using canvas compositing
 * - Autoplay with pause on hover/focus
 * - Keyboard navigation
 * - Simple performance gating for low-power devices
 *
 * Replace placeholder images (picsum) with your own images in the HTML data-img attributes.
 */

(function () {
  const slidesEl = document.getElementById('slides');
  const slides = Array.from(slidesEl.querySelectorAll('.slide'));
  const controlNav = document.querySelector('.control-nav');
  const imageMask = document.querySelector('.image-mask');
  const lines = [document.getElementById('line-1'), document.getElementById('line-2'), document.getElementById('line-3')];
  const liveRegion = document.getElementById('live-region');

  // Config
  let active = 0;
  const autoplayInterval = 3000;
  let autoplayTimer = null;
  let isHover = false;
  // Performance gating - disable for testing
  const lowPower = false; // (navigator.deviceMemory && navigator.deviceMemory < 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);

  // Build control nav
  slides.forEach((slide, i) => {
    const li = document.createElement('li');
    li.setAttribute('role','tab');
    li.setAttribute('tabindex','0');
    li.dataset.index = i;
    li.textContent = (i+1).toString().padStart(2, '0');
    li.addEventListener('click', () => goTo(i));
    li.addEventListener('keydown', (e) => {
      if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTo(i); }
    });
    controlNav.appendChild(li);
  });

  const controlItems = Array.from(controlNav.children);

  // Canvas managers per slide
  const canvases = slides.map(slide => {
    const canvas = slide.querySelector('canvas.canvas');
    const imgUrl = slide.dataset.img;
    return {
      slide,
      canvas,
      ctx: canvas ? canvas.getContext('2d') : null,
      imgUrl,
      img: null,
      maskProgress: 0, // 0..1 for reveal animation
      rafId: null,
      enabled: !!canvas && !lowPower // disable heavy canvas on low-power devices
    };
  });

  // Preload images (for canvas and OG)
  function preloadImages() {
    const urls = slides.map(s => s.dataset.img);
    return Promise.all(urls.map(url => new Promise((res) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => res(i);
      i.onerror = () => {
        // fallback to a tiny placeholder
        const fallback = new Image();
        fallback.src = url;
        res(fallback);
      };
      i.src = url;
    })));
  }

  // Initialize canvas draw functions
  function initCanvases(images) {
    canvases.forEach((entry, idx) => {
      if(!entry.enabled) return;
      const canvas = entry.canvas;
      const ctx = entry.ctx;
      const devicePixelRatio = window.devicePixelRatio || 1;
      const displayWidth = canvas.clientWidth;
      const displayHeight = canvas.clientHeight;
      // set internal size for crispness
      canvas.width = Math.round(displayWidth * devicePixelRatio);
      canvas.height = Math.round(displayHeight * devicePixelRatio);
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

      // attach loaded image
      entry.img = images[idx];

      // initial draw (fully hidden)
      drawMasked(entry, 0);
    });
  }

  // Draw a masked image with a soft circular gradient mask whose radius changes with t (0..1)
  function drawMasked(entry, t) {
    // t=0 hidden, t=1 fully visible
    const canvas = entry.canvas;
    const ctx = entry.ctx;
    const w = canvas.width / (window.devicePixelRatio || 1);
    const h = canvas.height / (window.devicePixelRatio || 1);

    // clear
    ctx.clearRect(0,0,w,h);

    // Draw image covering canvas while keeping aspect ratio center-cover
    const img = entry.img;
    if (!img) return;
    const imgRatio = img.width / img.height;
    const canvasRatio = w / h;
    let dw, dh, dx, dy;
    if (imgRatio > canvasRatio) {
      // image wider -> fit height
      dh = h;
      dw = img.width * (h / img.height);
      dx = (w - dw) / 2;
      dy = 0;
    } else {
      // image taller -> fit width
      dw = w;
      dh = img.height * (w / img.width);
      dx = 0;
      dy = (h - dh) / 2;
    }
    ctx.save();
    // draw image
    ctx.drawImage(img, dx, dy, dw, dh);

    // mask: create radial gradient mask centered with radius based on t
    const cx = w * 0.5 + (Math.sin(Date.now() * 0.0006 + entry.slide.dataset.order*1.3) * 8); // subtle motion
    const cy = h * 0.45;
    const maxR = Math.hypot(w, h) * 0.7;
    const r = Math.max(8, 8 + (maxR - 8) * t); // small -> large

    // create mask as gradient alpha
    const mask = ctx.createRadialGradient(cx, cy, Math.max(0, r * 0.25), cx, cy, r);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.6, 'rgba(0,0,0,0.6)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');

    // Use destination-in to keep only where gradient is opaque (simulate reveal)
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = mask;
    ctx.fillRect(0,0,w,h);
    ctx.restore();

    // subtle overlay vignette
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const vignette = ctx.createRadialGradient(w/2,h/2, Math.min(w,h)/4, w/2,h/2, Math.max(w,h));
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0,0,w,h);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  // animate a canvas reveal for a specific entry
  function animateReveal(entry, reveal = true) {
    if(!entry.enabled) return;
    cancelAnimationFrame(entry.rafId);
    const duration = 700; // ms
    const start = performance.now();
    const from = reveal ? 0 : 1;
    const to = reveal ? 1 : 0;
    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      // ease out cubic
      const t = from + (to - from) * (1 - Math.pow(1 - p, 3));
      drawMasked(entry, t);
      if (p < 1) {
        entry.rafId = requestAnimationFrame(step);
      } else {
        entry.maskProgress = to;
      }
    }
    entry.rafId = requestAnimationFrame(step);
  }

  // Show slide N
  function goTo(n, {announce=true} = {}) {
    if (n < 0) n = slides.length - 1;
    if (n >= slides.length) n = 0;
    if (n === active) return;
    const prev = active;
    active = n;

    // update DOM states
    slides[prev].classList.remove('active');
    slides[active].classList.add('active');

    controlItems[prev].classList.remove('active');
    controlItems[active].classList.add('active');

    // update decorative lines (grow then shrink)
    lines.forEach((ln, i) => {
      ln.classList.remove('grow');
      setTimeout(()=> ln.classList.add('grow'), 80 + i*60);
    });

    // update image-mask subtle tint & position and header accent
    const color = slides[active].dataset.color || '#ff6b6b';
    document.documentElement.style.setProperty('--accent', color);

    // change large ghost mask image subtly
    imageMask.style.transform = `translate(-50%, -50%) translateX(${(active-1)*8}px) translateY(${(active-1)*2}px)`;
    imageMask.style.opacity = '0.06';

    // animate canvas reveals
    canvases.forEach((entry, idx) => {
      if(idx === active) {
        animateReveal(entry, true);
      } else {
        animateReveal(entry, false);
      }
    });

    // update live region for screen readers
    if (announce) {
      liveRegion.textContent = `Slide ${active+1} of ${slides.length}: ${slides[active].querySelector('.title')?.textContent || ''}`;
    }
  }

  // Autoplay
  function startAutoplay() {
    stopAutoplay();
    autoplayTimer = setInterval(() => {
      if (isHover) return;
      goTo((active + 1) % slides.length);
    }, autoplayInterval);
  }
  function stopAutoplay() {
    if (autoplayTimer) { clearInterval(autoplayTimer); autoplayTimer = null; }
  }

  // Basic parallax on mouse move
  function setupParallax() {
    const wrapper = document.querySelector('.slider-wrapper');
    wrapper.addEventListener('mousemove', (e) => {
      const rect = wrapper.getBoundingClientRect();
      const fx = (e.clientX - (rect.left + rect.width/2)) / rect.width;
      const fy = (e.clientY - (rect.top + rect.height/2)) / rect.height;
      // move image mask and active canvas
      imageMask.style.transform = `translate(-50%,-50%) translateX(${fx * 12}px) translateY(${fy * 8}px)`;
      // small parallax on active canvas
      const activeCanvas = canvases[active] && canvases[active].canvas;
      if (activeCanvas) activeCanvas.style.transform = `translate(${fx * 6}px, ${fy * 4}px)`;
    });
  }

  // Event wiring
  function wireEvents() {
    // hover pause
    const slider = document.querySelector('.slider-wrapper');
    slider.addEventListener('mouseenter', () => { isHover = true; stopAutoplay(); });
    slider.addEventListener('mouseleave', () => { isHover = false; startAutoplay(); });

    // keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { goTo(active + 1); }
      if (e.key === 'ArrowLeft')  { goTo(active - 1); }
    });

    // responsive: if small, skip canvas heavy stuff - handled in init
    window.addEventListener('resize', handleResize);
  }

  function handleResize() {
    // on resize recalc canvas internal sizes
    canvases.forEach(entry => {
      if(!entry.enabled || !entry.canvas) return;
      const canvas = entry.canvas;
      const devicePixelRatio = window.devicePixelRatio || 1;
      const displayWidth = canvas.clientWidth;
      const displayHeight = canvas.clientHeight;
      canvas.width = Math.round(displayWidth * devicePixelRatio);
      canvas.height = Math.round(displayHeight * devicePixelRatio);
      entry.ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      // redraw with last progress
      drawMasked(entry, entry.maskProgress || 0);
    });
  }

  // Initialize everything
  (function init() {
    // Early performance gating: if lowPower true, disable canvas animations and show static <img>.
    if (lowPower) {
      // Replace canvas wrappers with static images for simpler rendering
      canvases.forEach(entry => {
        if (!entry.canvas) return;
        const wrap = entry.canvas.parentElement;
        const img = document.createElement('img');
        img.src = entry.imgUrl;
        img.alt = entry.slide.querySelector('.title')?.textContent || '';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '12px';
        wrap.replaceChild(img, entry.canvas);
        entry.enabled = false;
      });
    }

    // preload images first
    preloadImages().then(images => {
      // init canvases
      initCanvases(images);

      // mark first slide active
      slides.forEach((s, i) => s.classList.toggle('active', i===active));
      controlItems.forEach((c, i) => c.classList.toggle('active', i===active));

      // initial canvas reveal
      canvases.forEach((entry, idx) => {
        entry.maskProgress = (idx === active) ? 1 : 0;
        if (entry.enabled) {
          // initial draw (if active show fully)
          drawMasked(entry, entry.maskProgress);
        }
      });

      // animate initial lines shortly
      setTimeout(()=> lines.forEach((ln,i)=> setTimeout(()=>ln.classList.add('grow'), i*120) ), 300);

      // wire events & parallax
      wireEvents();
      setupParallax();

      // start autoplay
      startAutoplay();

    }).catch(err => {
      console.warn('Image preload problem', err);
    });
  })();

  // expose debugging (optional)
  window._slider = {
    goTo, startAutoplay, stopAutoplay
  };
})();