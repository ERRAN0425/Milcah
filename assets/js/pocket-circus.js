import PhotoSwipe from './photoswipe/photoswipe.esm.min.js';

(() => {
  const series = document.querySelector('.circus');
  const viewer = series.querySelector('.circus-viewer');
  const pieces = [...series.querySelectorAll('.circus-index a')];
  const zoom = viewer.querySelector('.figure__link');
  const photo = zoom.querySelector('img');
  const firstAlt = photo.alt;
  let current = 0;

  function show(index) {
    current = (index + pieces.length) % pieces.length;
    const selected = pieces[current];
    const {photo: src, width, height} = selected.dataset;
    const name = selected.getAttribute('aria-label');
    zoom.href = src;
    zoom.dataset.pswpWidth = width;
    zoom.dataset.pswpHeight = height;
    photo.width = width;
    photo.height = height;
    photo.alt = current === 0 ? firstAlt : name;
    photo.src = src;
    pieces.forEach(item => item.removeAttribute('aria-current'));
    selected.setAttribute('aria-current', 'true');
    viewer.querySelector('[role=status]').textContent = name + '，第' + (current + 1) + '张，共' + pieces.length + '张';
  }

  pieces.forEach((item, index) => {
    if (!item.hasAttribute('data-slide-only')) return;
    item.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index);
      viewer.scrollIntoView({block: 'nearest'});
    });
  });
  viewer.querySelectorAll('button').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => show(current + Number(button.dataset.step)));
  });
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  // Keep the native fragment links and PhotoSwipe's click-to-enlarge behavior.
  let start;
  zoom.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  zoom.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) {
      if (event.cancelable) event.preventDefault();
      show(current + (dx < 0 ? 1 : -1));
    }
  });
  function syncLocation() {
    const index = pieces.findIndex(item => item.hash && item.hash === location.hash);
    if (index >= 0) show(index);
  }
  series.querySelectorAll('.circus-return').forEach(link => {
    link.addEventListener('click', () => {
      const id = link.closest('section').id;
      show(pieces.findIndex(item => item.hash === '#' + id));
    });
  });
  show(0);
  syncLocation();
  window.addEventListener('hashchange', syncLocation);
})();

// Only the original strip supplies the gallery. The copy completes the loop.
(() => {
  const reel = document.querySelector('.circus-reel');
  if (!reel) return;
  const toggle = document.querySelector('.circus-play');
  const track = reel.querySelector('.circus-track');
  const roll = track.firstElementChild;
  const links = [...roll.querySelectorAll('a')];
  const slides = links.map(link => {
    const img = link.querySelector('img');
    return {src:link.href, width:+img.getAttribute('width'), height:+img.getAttribute('height'), alt:img.alt};
  });
  const copy = roll.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  copy.querySelectorAll('a').forEach(a => a.tabIndex = -1);
  track.append(copy);
  reel.classList.add('is-looping');

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let visible = false;
  let viewing = false;
  let hoverRate = null;
  let drag = null;
  let dragged = false;
  let frame, previous, progress = 0;
  const cycle = () => roll.getBoundingClientRect().width;

  function move(fraction) {
    progress = (progress + fraction + 1) % 1;
    track.style.transform = 'translate3d(' + (-50 * progress) + '%,0,0)';
  }
  function tick(now) {
    const elapsed = Math.min(64, now - previous);
    previous = now;
    move(elapsed * (hoverRate ?? 1) / 58000);
    frame = requestAnimationFrame(tick);
  }
  function update() {
    const running = visible && !paused && !viewing && !drag && hoverRate !== 0 &&
      !reel.querySelector('a:focus-visible');
    if (running && !frame) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!running && frame) {
      cancelAnimationFrame(frame);
      frame = null;
    }
  }
  function setPaused(value) {
    paused = value;
    toggle.dataset.paused = String(paused);
    toggle.querySelector('span').textContent = paused ? '播放' : '暂停';
    update();
  }
  toggle.hidden = false;
  setPaused(paused);
  toggle.addEventListener('click', () => setPaused(!paused));
  motion.addEventListener('change', () => setPaused(motion.matches));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(reel);

  // Normal playback outside the strip. Hovering near either edge scrubs in that direction.
  function steer(e) {
    if (e.pointerType !== 'mouse') return;
    const {left, width} = reel.getBoundingClientRect();
    const x = (e.clientX - left) / width;
    const depth = Math.min(1, 1 - Math.min(x, 1 - x) / .24);
    hoverRate = depth > 0 ? (x < .5 ? -1 : 1) * (1 + 6 * depth ** 2) : 0;
    update();
  }
  reel.addEventListener('pointerenter', steer);
  reel.addEventListener('pointerleave', () => { hoverRate = null; update(); });
  reel.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    dragged = false;
    drag = {id:e.pointerId, x:e.clientX};
    (e.target.closest('a') || reel).setPointerCapture(e.pointerId);
    update();
  });
  reel.addEventListener('pointermove', e => {
    if (!drag) return steer(e);
    if (drag.id !== e.pointerId) return;
    const dx = drag.x - e.clientX;
    if (!dragged && Math.abs(dx) < 6) return;
    dragged = true;
    move(dx / cycle());
    drag.x = e.clientX;
  });
  reel.addEventListener('lostpointercapture', e => {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    update();
  });
  reel.addEventListener('focusin', e => {
    if (e.target.matches('a:focus-visible') && !drag) {
      const bounds = reel.getBoundingClientRect();
      const rect = e.target.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right) {
        move((rect.left - bounds.left) / cycle());
      }
    }
    update();
  });
  reel.addEventListener('focusout', () => requestAnimationFrame(update));
  reel.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = Number(e.target.dataset.index) + (e.key === 'ArrowLeft' ? -1 : 1);
    links[(next + links.length) % links.length].focus({preventScroll:true});
  });

  reel.addEventListener('click', e => {
    const link = e.target.closest('a');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (viewing || (dragged && e.detail)) return;
    viewing = true;
    update();
    const gallery = new PhotoSwipe({
      dataSource:slides, index:Number(link.dataset.index), loop:true,
      showHideAnimationType:'fade', padding:{top:52,bottom:56,left:0,right:0},
      closeTitle:'关闭', zoomTitle:'缩放', prevTitle:'上一张', nextTitle:'下一张'
    });
    gallery.on('uiRegister', () => {
      gallery.ui.registerElement({
        name:'inspiration', className:'circus-photo-caption', isButton:false, appendTo:'root',
        onInit(el) {
          const caption = () => { el.textContent = slides[gallery.currIndex].alt; };
          gallery.on('change', caption);
        }
      });
    });
    gallery.on('destroy', () => { viewing = false; update(); });
    gallery.init();
  });
})();
