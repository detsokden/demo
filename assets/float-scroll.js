/* Floating scrollbar: a slim gold bar that floats over the page.
   It appears while you scroll or point at the right edge, and you can drag it or click the track.
   Only on computers with a mouse; phones and tablets keep their own scrollbar. */
(function () {
  if (!matchMedia('(pointer: fine)').matches || !window.requestAnimationFrame) return;

  var css = [
    'html.fs { scrollbar-width: none; }',
    'html.fs::-webkit-scrollbar { display: none; }',
    '.fs-track { position: fixed; z-index: 2147483000; top: 6px; right: 0; bottom: 6px; width: 16px; cursor: pointer; }',
    '.fs-thumb { position: absolute; top: 0; right: 4px; width: 4px; min-height: 48px; border-radius: 4px;',
    '  background: #b08d57; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.55), 0 2px 10px rgba(0, 0, 0, 0.18);',
    '  opacity: 0; transition: opacity 0.5s ease, width 0.25s ease, right 0.25s ease, background 0.25s ease; will-change: transform; }',
    '.fs-track.on .fs-thumb { opacity: 0.85; transition-duration: 0.15s, 0.25s, 0.25s, 0.25s; }',
    '.fs-track:hover .fs-thumb, .fs-track.drag .fs-thumb { opacity: 1; width: 8px; right: 3px; background: #9a7744; }',
    '.fs-track.none { display: none; }',
    'html.fs-dragging, html.fs-dragging * { user-select: none !important; cursor: grabbing !important; }',
    '@media (prefers-reduced-motion: reduce) { .fs-thumb { transition: none; } }',
    '@media print { .fs-track { display: none; } }'
  ].join('\n');

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var root = document.documentElement;
  root.classList.add('fs');

  var track = document.createElement('div');
  track.className = 'fs-track';
  track.setAttribute('aria-hidden', 'true');
  var thumb = document.createElement('div');
  thumb.className = 'fs-thumb';
  track.appendChild(thumb);

  var thumbH = 0, room = 0, max = 0, hideTimer, queued = false, drag = null;

  function measure() {
    var vh = innerHeight, full = root.scrollHeight, h = track.clientHeight;
    max = full - vh;
    track.classList.toggle('none', max < 4);
    thumbH = Math.max(48, Math.round(h * vh / full));
    room = h - thumbH;
    thumb.style.height = thumbH + 'px';
    place();
  }
  function place() {
    queued = false;
    var y = max > 0 ? (scrollY / max) * room : 0;
    thumb.style.transform = 'translateY(' + Math.round(y) + 'px)';
  }
  function show() {
    track.classList.add('on');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { if (!drag) track.classList.remove('on'); }, 1100);
  }

  addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(place); }
    show();
  }, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', measure);
  if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body);

  // Show it when the mouse comes near the right edge
  addEventListener('mousemove', function (e) { if (innerWidth - e.clientX < 40) show(); }, { passive: true });

  // Drag the thumb
  thumb.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    e.stopPropagation();
    drag = { y: e.clientY, top: scrollY };
    thumb.setPointerCapture(e.pointerId);
    track.classList.add('drag', 'on');
    root.classList.add('fs-dragging');
  });
  thumb.addEventListener('pointermove', function (e) {
    if (!drag || !room) return;
    var delta = (e.clientY - drag.y) * (max / room);
    scrollTo({ top: drag.top + delta, behavior: 'instant' });
  });
  function end() {
    if (!drag) return;
    drag = null;
    track.classList.remove('drag');
    root.classList.remove('fs-dragging');
    show();
  }
  thumb.addEventListener('pointerup', end);
  thumb.addEventListener('pointercancel', end);

  // Click the track to jump there
  track.addEventListener('pointerdown', function (e) {
    if (e.target !== track) return;
    var r = track.getBoundingClientRect();
    var at = (e.clientY - r.top - thumbH / 2) / room;
    scrollTo({ top: Math.max(0, Math.min(1, at)) * max, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });

  function mount() { document.body.appendChild(track); measure(); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
