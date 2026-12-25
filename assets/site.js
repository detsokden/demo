// Shared behaviour for both Sonitori hotels: header, menu, photos, date picker.
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var arrow = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="' + (d < 0 ? 'M20 12H4M11 5l-7 7 7 7' : 'M4 12h16M13 5l7 7-7 7') + '"/></svg>'; };
  function make(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }

  // Header: see-through over a home page photo, white everywhere else
  var bar = $('.bar'), hero = $('.hero, .banner');
  if (hero) new IntersectionObserver(function (e) {
    bar.classList.toggle('over', e[0].isIntersecting);
  }, { rootMargin: '-50% 0px 0px 0px' }).observe(hero);

  var menu = $('.menu');
  $('.menu-btn').addEventListener('click', function (e) { e.preventDefault(); menu.showModal(); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a, .close')) menu.close(); });

  // Photos open as they scroll into view
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$('.photo').forEach(function (p) { seen.observe(p); });

  // Words, text and cards come in as they reach the screen (skipped when motion is turned down)
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('hx')) {
    var show = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); show.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('main h1, main h2, .foot-site h2').forEach(function (h) {
      if (h.closest('.n-top, .side, .stay-back')) return;
      var n = 0, walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), list = [];
      while (walk.nextNode()) list.push(walk.currentNode);
      list.forEach(function (t) {
        var bits = t.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
        bits.forEach(function (b) {
          if (!b) return;
          if (/^\s+$/.test(b)) return frag.appendChild(document.createTextNode(b));
          var w = document.createElement('span'), i = document.createElement('span');
          w.className = 'w'; w.setAttribute('aria-hidden', 'true'); i.textContent = b; i.style.setProperty('--i', n++);
          w.appendChild(i); frag.appendChild(w);
        });
        t.parentNode.replaceChild(frag, t);
      });
      h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
      h.classList.add('words'); show.observe(h);
    });
    $$('main :is(p, .row, .lines li, .room, .explorer li, .press > a, .years li, .logos li, .faq details, .reach > div, .mason button, .pages button, .room-info > div, video), .foot-cols > *, .foot-top .btn').forEach(function (el) {
      if (el.closest('.hero, .head, dialog, .rs-panel, [data-r], .side, .stay') || el.parentElement.closest('.rise')) return;
      var k = 0, s = el;
      while ((s = s.previousElementSibling) && k < 6) k++;
      el.style.setProperty('--i', k);
      el.classList.add('rise'); show.observe(el);
    });
  }

  // The page starts below the header, measured while it is at full height
  function navH() { if (scrollY < 40) document.documentElement.style.setProperty('--navh', bar.offsetHeight + 'px'); }
  navH();
  addEventListener('resize', navH);
  addEventListener('load', navH);
  bar.classList.toggle('scrolled', scrollY > 40);

  // Header steps out of the way while reading down, and comes back when scrolling up
  // (checked once per frame, and only after a real move so small trackpad jitters don't make it flicker)
  var last = scrollY, barTick = false;
  function barCheck() {
    barTick = false;
    var y = scrollY, d = y - last;
    if (Math.abs(d) > 6 || y < 40) {
      bar.classList.toggle('hide', d > 0 && y > innerHeight * 0.6 && !bar.contains(document.activeElement));
      last = y;
    }
    bar.classList.toggle('scrolled', y > 40);
  }
  addEventListener('scroll', function () { if (!barTick) { barTick = true; requestAnimationFrame(barCheck); } }, { passive: true });

  // Photo strips
  $$('.rail').forEach(function (rail) {
    var track = $('.rail-track', rail), holder = $('.arrows', rail);
    if (!holder) return;
    [-1, 1].forEach(function (d) {
      var b = make('<button type="button" aria-label="' + (d < 0 ? 'Previous' : 'Next') + '">' + arrow(d) + '</button>');
      b.addEventListener('click', function () {
        var end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
        if (d > 0 && end) track.scrollTo({ left: 0, behavior: 'smooth' });
        else track.scrollBy({ left: d * track.firstElementChild.offsetWidth, behavior: 'smooth' });
      });
      holder.appendChild(b);
    });
  });

  // A thin line under a photo strip shows how far along it is
  $$('.rail .h-prog i').forEach(function (line) {
    var track = $('.rail-track', line.closest('.rail'));
    function show() {
      var part = Math.min(1, track.clientWidth / track.scrollWidth), far = track.scrollWidth - track.clientWidth;
      line.style.width = part * 100 + '%';
      line.style.transform = 'translateX(' + (far > 0 ? track.scrollLeft / far * (1 / part - 1) * 100 : 0) + '%)';
    }
    track.addEventListener('scroll', show, { passive: true });
    addEventListener('resize', show); addEventListener('load', show); show();
  });

  // An opening sentence whose words light up as it moves up the screen
  $$('[data-light]').forEach(function (p) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    p.innerHTML = p.textContent.split(' ').map(function (w) { return '<span>' + w + '</span>'; }).join(' ');
    var words = $$('span', p);
    function light() {
      var r = p.getBoundingClientRect(), part = (innerHeight * 0.88 - r.top) / (innerHeight * 0.38 + r.height);
      words.forEach(function (w, i) { w.style.opacity = Math.max(0.2, Math.min(1, 0.2 + (part * (words.length + 5) - i) / 5)); });
    }
    addEventListener('scroll', light, { passive: true }); addEventListener('resize', light); light();
  });

  // Rooms: the large photo follows the room being read. Day: the page colour follows the hour.
  function centred(items, use) {
    if (!items.length || !window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) use(items.indexOf(e.target)); });
    }, { rootMargin: '-50% 0px -49.9%' });
    items.forEach(function (el) { io.observe(el); });
  }
  centred($$('.v-room'), function (n) {
    $$('.v-stage img').forEach(function (img, i) { img.classList.toggle('on', i === n); });
  });
  centred($$('.v-hour'), function (n) { $('.v-day').dataset.tone = n + 1; });

  // The time at the hotel
  var clocks = $$('[data-clock]');
  if (clocks.length) {
    var tick = function () {
      var t = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Phnom_Penh', hour: '2-digit', minute: '2-digit' });
      clocks.forEach(function (c) { c.textContent = t; });
    };
    tick(); setInterval(tick, 10000);
  }

  // A thin line under a photo strip shows how far along it is
  $$('.rail .h-prog i').forEach(function (line) {
    var track = $('.rail-track', line.closest('.rail'));
    function show() {
      var part = Math.min(1, track.clientWidth / track.scrollWidth), far = track.scrollWidth - track.clientWidth;
      line.style.width = part * 100 + '%';
      line.style.transform = 'translateX(' + (far > 0 ? track.scrollLeft / far * (1 / part - 1) * 100 : 0) + '%)';
    }
    track.addEventListener('scroll', show, { passive: true });
    addEventListener('resize', show); addEventListener('load', show); show();
  });

  // The time at the hotel
  var clocks = $$('[data-clock]');
  if (clocks.length) {
    var tick = function () {
      var t = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Phnom_Penh', hour: '2-digit', minute: '2-digit' });
      clocks.forEach(function (c) { c.textContent = t; });
    };
    tick(); setInterval(tick, 10000);
  }

  // "At the resort" list: the photo follows the pointer or keyboard
  $$('.explorer').forEach(function (box) {
    var links = $$('li a', box), shots = $$('.stack img', box), now = -1, z = 1;
    function show(i) {
      if (i === now) return;
      shots.forEach(function (s, k) {
        s.classList.toggle('under', k === now);
        s.classList.remove('shown');
      });
      shots[i].style.zIndex = z++;
      shots[i].offsetWidth; // start the next photo from closed
      shots[i].classList.add('shown');
      links.forEach(function (l, k) { l.classList.toggle('on', k === i); });
      now = i;
    }
    links.forEach(function (l, i) { ['pointerenter', 'focus'].forEach(function (t) { l.addEventListener(t, function () { show(i); }); }); });
    show(0);
  });

  // Tabs (menu, tours, spa); the room showcase handles its own tabs
  var tabs = $$('[role=tab]').filter(function (t) { return !t.closest('.rs-grid'); });
  if (tabs.length) {
    var pick = function (t) {
      tabs.forEach(function (x) {
        x.setAttribute('aria-selected', x === t);
        document.getElementById(x.getAttribute('aria-controls')).hidden = x !== t;
      });
    };
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { pick(t); history.replaceState(null, '', '#' + t.dataset.name); });
    });
    pick(tabs.filter(function (t) { return '#' + t.dataset.name === location.hash; })[0] || tabs[0]);
  }

  // Large photo viewer: any [data-set] group of buttons with an image inside
  var sets = $$('[data-set]');
  if (sets.length) {
    var box = make('<dialog class="light-box" aria-label="Photo viewer"><div class="top"><span class="count"></span><button type="button" class="close">Close</button></div><img alt=""><div class="foot"><span class="cap"></span><div class="arrows"><button type="button" aria-label="Previous photo">' + arrow(-1) + '</button><button type="button" aria-label="Next photo">' + arrow(1) + '</button></div></div></dialog>');
    document.body.appendChild(box);
    var list = [], at = 0, name = '';
    var put = function (i) {
      at = (i + list.length) % list.length;
      var im = $('img', box), from = $('img', list[at]);
      im.src = from.src; im.alt = from.alt;
      $('.count', box).textContent = (at + 1) + ' of ' + list.length;
      $('.cap', box).textContent = name;
    };
    var nav = $$('.arrows button', box);
    nav[0].addEventListener('click', function () { put(at - 1); });
    nav[1].addEventListener('click', function () { put(at + 1); });
    $('.close', box).addEventListener('click', function () { box.close(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') put(at - 1); if (e.key === 'ArrowRight') put(at + 1); });
    sets.forEach(function (s) {
      var items = $$('button', s);
      items.forEach(function (b, i) {
        b.addEventListener('click', function () { list = items; name = s.dataset.set; put(i); box.showModal(); });
      });
    });
  }

  // ===== Siem Reap: photos and text that move together =====
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Swap photos in a stack: the new one wipes in over the old one
  function stacker(imgs) {
    var now = -1, z = 1;
    return function (i) {
      if (i === now || !imgs[i]) return;
      imgs.forEach(function (s, k) { s.classList.toggle('under', k === now); s.classList.remove('shown'); });
      imgs[i].style.zIndex = z++;
      imgs[i].offsetWidth;
      imgs[i].classList.add('shown');
      now = i;
    };
  }

  // Photo menu: the picture follows the link you point at
  $$('.photo-menu').forEach(function (m) {
    var links = $$('li a', m), show = stacker($$('.pm-photos img', m));
    function pick(i) { show(i); links.forEach(function (l, k) { l.classList.toggle('on', k === i); }); }
    links.forEach(function (l, i) { ['pointerenter', 'focus'].forEach(function (t) { l.addEventListener(t, function () { pick(i); }); }); });
    var here = links.findIndex(function (l) { return l.getAttribute('aria-current'); });
    pick(here < 0 ? 0 : here);
  });

  // Hero slideshow
  $$('.slides').forEach(function (box) {
    var slides = $$('.slide', box), dots = $$('.dots button', box), at = 0, timer;
    if (slides.length < 2) return;
    function go(i) {
      at = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        s.classList.toggle('on', k === at);
        var im = $('img', s); if (k === at && im.loading === 'lazy') im.loading = 'eager';
      });
      dots.forEach(function (d, k) { if (k === at) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    function play() { clearInterval(timer); if (!still) timer = setInterval(function () { go(at + 1); }, 6500); }
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); play(); }); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(timer); else play(); });
    play();
  });

  // Hero video: plays on every screen, over a photo that shows while it loads
  $$('.has-video video').forEach(function (v) {
    var box = v.closest('.hero, .n-media'), btn = $('.vid-toggle', box);
    var data = navigator.connection && navigator.connection.saveData;
    if (still || data) return;
    v.src = v.dataset.video;
    v.addEventListener('playing', function () { box.classList.add('playing'); if (btn) btn.hidden = false; });
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    if (btn) btn.addEventListener('click', function () {
      if (v.paused) { v.play(); btn.setAttribute('aria-label', 'Pause video'); box.classList.remove('paused'); }
      else { v.pause(); btn.setAttribute('aria-label', 'Play video'); box.classList.add('paused'); }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); else if (!box.classList.contains('paused')) v.play().catch(function () {}); });
  });

  // Angkor Wat line drawing traces itself in when it reaches the screen
  var drawn = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); drawn.unobserve(e.target); } });
  }, { threshold: 0.35 });
  $$('.angkor').forEach(function (a) { drawn.observe(a); });

  // Highlights: the item in the middle of the screen picks the photo and the frame's shape
  $$('.glance-grid').forEach(function (g) {
    var frame = $('.g-frame', g), pics = $$('.g-pic', g), items = $$('.g-item', g), count = $('.g-count b', g);
    var pick = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var k = +e.target.dataset.k;
        frame.dataset.shape = k;
        pics.forEach(function (p, n) { p.classList.toggle('on', n === k); });
        items.forEach(function (it, n) { it.classList.toggle('on', n === k); if (n === k) it.classList.add('seen'); });
        count.textContent = ('0' + (k + 1)).slice(-2);
      });
    }, { rootMargin: matchMedia('(max-width: 860px)').matches ? '-66% 0px -22% 0px' : '-45% 0px -45% 0px' });
    items.forEach(function (it) { pick.observe(it); });
  });

  // Room showcase: tabs swap the arch photo and details (arrow keys move between rooms)
  $$('.rs-grid').forEach(function (g) {
    var tabs = $$('[role="tab"]', g), panels = $$('.rs-panel', g);
    // Fetch the other rooms' photos once the section is near, so a switch never waits
    var near = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      $$('img', g).forEach(function (i) { i.loading = 'eager'; });
      near.disconnect();
    }, { rootMargin: '600px 0px' });
    near.observe(g);
    function pick(k, focus) {
      tabs.forEach(function (t, n) { t.setAttribute('aria-selected', n === k); t.tabIndex = n === k ? 0 : -1; });
      panels.forEach(function (p, n) { p.classList.toggle('on', n === k); p.inert = n !== k; });
      if (focus) tabs[k].focus();
    }
    tabs.forEach(function (t, n) {
      t.addEventListener('click', function () { pick(n); });
      t.addEventListener('keydown', function (e) {
        var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); pick((n + d + tabs.length) % tabs.length, true); }
      });
    });
  });

  // Reviews: one at a time, moving on every 8 seconds while on screen; arrows, hover and focus take over
  $$('.rv').forEach(function (rv) {
    var items = $$('.rv-item', rv), pics = $$('.rv-pic', rv), count = $('.rv-count b', rv), bar = $('.rv-bar i', rv), at = 0, timer, seen = false, held = false;
    function go(k) {
      at = (k + items.length) % items.length;
      items.forEach(function (it, n) { it.classList.toggle('on', n === at); if (n === at) it.removeAttribute('aria-hidden'); else it.setAttribute('aria-hidden', 'true'); });
      pics.forEach(function (p, n) { p.classList.toggle('on', n === at); });
      count.textContent = ('0' + (at + 1)).slice(-2);
      run();
    }
    function run() {
      clearTimeout(timer);
      rv.classList.remove('playing'); void bar.offsetWidth;
      if (still || !seen || held || document.hidden) return;
      rv.classList.add('playing');
      timer = setTimeout(function () { go(at + 1); }, 8000);
    }
    $('.rv-prev', rv).addEventListener('click', function () { go(at - 1); });
    $('.rv-next', rv).addEventListener('click', function () { go(at + 1); });
    ['mouseenter', 'focusin'].forEach(function (ev) { rv.addEventListener(ev, function () { held = true; rv.classList.add('paused'); clearTimeout(timer); }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { rv.addEventListener(ev, function () { setTimeout(function () { if (rv.matches(':hover') || rv.contains(document.activeElement)) return; held = false; rv.classList.remove('paused'); run(); }); }); });
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen) rv.classList.add('in'); run(); }, { threshold: 0.3 }).observe(rv);
  });

  // Words fill with colour as you scroll through them
  var fills = $$('.fill-text');
  fills.forEach(function (f) {
    f.innerHTML = f.textContent.trim().split(/\s+/).map(function (w) { return '<span class="fw">' + w + '</span>'; }).join(' ');
  });

  // Story: the photo changes as each chapter reaches the middle of the screen
  $$('.story').forEach(function (st) {
    var steps = $$('.step', st), show = stacker($$('.story-photos img', st)), count = $('.story-count b', st);
    function pick(i) {
      show(i);
      steps.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      if (count) count.textContent = String(i + 1).padStart(2, '0');
    }
    var storyWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) pick(steps.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { storyWatch.observe(s); });
    pick(0);
  });

  // Things marked data-r rise into view once
  if ('IntersectionObserver' in window) {
    var riseIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add('seen'); riseIo.unobserve(el);
        // once it has arrived, hover effects use their own quick timing with no delay
        setTimeout(function () { el.classList.add('done'); }, 1100 + (parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0));
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('[data-r]').forEach(function (el) { riseIo.observe(el); });
  } else {
    $$('[data-r]').forEach(function (el) { el.classList.add('seen'); });
  }

  // Local guide panels: hover, focus or tap opens one
  $$('.gpanels').forEach(function (box) {
    var ps = $$('.gp', box);
    function open(p) { ps.forEach(function (q) { q.classList.toggle('on', q === p); }); }
    ps.forEach(function (p) {
      p.addEventListener('click', function () { open(p); });
      p.addEventListener('focus', function () { open(p); });
      p.addEventListener('mouseenter', function () { if (matchMedia('(hover: hover) and (min-width: 761px)').matches) open(p); });
      p.addEventListener('keydown', function (e) {
        var k = ps.indexOf(p), d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (d) { e.preventDefault(); ps[(k + d + ps.length) % ps.length].focus(); }
      });
    });
  });

  // Gallery columns drift at different speeds as the section passes
  var mg = $('.mgal'), mgCols = mg ? $$('.mg-col', mg) : [];
  function driftMg() {
    var r = mg.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    var mid = r.top + r.height / 2 - innerHeight / 2, small = innerWidth <= 760;
    mgCols.forEach(function (c) { c.style.transform = 'translate3d(0,' + (mid * parseFloat(c.dataset.speed) * (small ? 0.5 : 1)).toFixed(1) + 'px,0)'; });
  }
  if (mg && !still) {
    addEventListener('scroll', function () { requestAnimationFrame(driftMg); }, { passive: true });
    addEventListener('resize', driftMg);
    driftMg();
  }

  // Sideways gallery: on large screens it moves sideways while you scroll down
  var hs = $('.hscroll'), track = hs && $('.hs-track', hs);
  function sizeHs() {
    if (!hs) return;
    var on = !still && innerWidth > 860;
    hs.classList.toggle('pinned', on);
    hs.style.height = on ? (track.scrollWidth - innerWidth + innerHeight) + 'px' : '';
    if (!on) track.style.transform = '';
  }

  var ticking = false;
  function onScroll() {
    ticking = false;
    var vh = innerHeight;
    fills.forEach(function (f) {
      var r = f.getBoundingClientRect(), words = f.children;
      var prog = still ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
      var lit = Math.round(prog * words.length);
      for (var k = 0; k < words.length; k++) words[k].classList.toggle('lit', k < lit);
    });
    if (hs && hs.classList.contains('pinned')) {
      var r = hs.getBoundingClientRect(), span = hs.offsetHeight - vh;
      var prog2 = Math.min(1, Math.max(0, -r.top / span));
      track.style.transform = 'translateX(' + (-prog2 * (track.scrollWidth - innerWidth)) + 'px)';
    }
  }
  function ask() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  if (fills.length || hs) {
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', function () { sizeHs(); ask(); });
    addEventListener('load', function () { sizeHs(); ask(); });
    sizeHs(); onScroll();
  }

  // ===== Date picker. Sends the dates to this hotel's Cloudbeds page =====
  var base = document.body.dataset.booking, a = null, b = null;
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var first = new Date(today.getFullYear(), today.getMonth(), 1);
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var read = function (s, plus) { var p = s.split('-'); return new Date(+p[0], p[1] - 1, +p[2] + (plus || 0)); };
  var nice = function (d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
  var dlg = make('<dialog class="booking" aria-labelledby="bk"><header><h2 id="bk">Choose your dates</h2><button type="button" class="close">Close</button></header><div class="cal"><div class="months"></div><div class="arrows"><button type="button" aria-label="Earlier months">' + arrow(-1) + '</button><button type="button" aria-label="Later months">' + arrow(1) + '</button></div></div><footer><p aria-live="polite"></p><button type="button" class="btn go">See rooms and prices</button></footer></dialog>');
  document.body.appendChild(dlg);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  var months = $('.months', dlg), steps = $$('.arrows button', dlg), go = $('.go', dlg);

  // ===== Our own calendar with Cloudbeds prices =====
  // Paste the address of the price service (price-service/worker.js on Cloudflare) between the quotes.
  // While it is empty, Phnom Penh uses Cloudbeds' own calendar.
  var PRICES = { pp: 'https://sonitori-prices.detsokden.workers.dev/' }[document.body.classList.contains('sr') ? 'sr' : 'pp'] || '';
  // The price service can be busy for up to 15 seconds. Keep asking quietly before giving up.
  async function askPrices(query) {
    for (var waits = [1500, 3000, 5000, 7000], i = 0; ; i++) {
      var ctl = new AbortController(), late = setTimeout(ctl.abort.bind(ctl), 15000), r = null;
      try {
        r = await fetch(PRICES + query, { signal: ctl.signal });
        if (r.ok) return await r.json();
      } catch (e) { if (i >= waits.length) throw e; } finally { clearTimeout(late); }
      if (i >= waits.length || r && r.status < 500) throw new Error('Price service answered ' + r.status);
      await new Promise(function (ok) { setTimeout(ok, waits[i]); });
    }
  }
  var priced = {}; // month -> its days once loaded, 'wait' while loading, 'none' if it failed
  function getPrices() {
    if (!PRICES) return;
    [0, 1].forEach(function (n) {
      var k = iso(new Date(first.getFullYear(), first.getMonth() + n, 1)).slice(0, 7);
      if (priced[k] && priced[k] !== 'none') return;
      priced[k] = 'wait';
      askPrices('?month=' + k)
        .then(function (j) { priced[k] = j.days || {}; })
        .catch(function (e) { priced[k] = 'none'; console.warn('Prices:', e.message); })
        .then(function () {
          var on = document.activeElement && document.activeElement.dataset.d;
          draw();
          if (on && $('[data-d="' + on + '"]', dlg)) $('[data-d="' + on + '"]', dlg).focus();
        });
    });
  }
  // What we know about a day; null when its prices are not loaded, so the day stays open to choose
  function info(d) { var m = priced[iso(d).slice(0, 7)]; return m && typeof m === 'object' ? m[iso(d)] || { p: null } : null; }
  function open(d) { var i = info(d); return !i || i.p !== null; }
  function canArrive(d) { var i = info(d); return d >= today && open(d) && !(i && i.noIn); }
  function canLeave(d) {
    if (!a || b || d <= a) return false;
    for (var x = new Date(a); x < d; x.setDate(x.getDate() + 1)) if (!open(x)) return false;
    var i = info(d); return !(i && i.noOut && i.p !== null);
  }

  function month(d) {
    var y = d.getFullYear(), m = d.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
    var h = '<div><h3>' + d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '</h3><div class="week">';
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(function (w) { h += '<span aria-hidden="true">' + w + '</span>'; });
    for (var i = 0; i < lead; i++) h += '<i></i>';
    for (i = 1; i <= n; i++) {
      var x = new Date(y, m, i), end = (a && +x === +a) || (b && +x === +b), mid = a && b && x > a && x < b;
      var it = x < today ? null : info(x), tag = it && it.p !== null ? '$' + Math.round(it.p) : '', full = it && it.p === null;
      h += '<button type="button" data-d="' + iso(x) + '" aria-label="' + x.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (tag ? ', from ' + tag : full ? ', not available' : '') + '"' +
        (end ? ' class="end" aria-pressed="true"' : mid ? ' class="mid"' : '') + (x < today || !(end || canArrive(x) || canLeave(x)) ? ' disabled' : '') + '>' + i + (PRICES ? '<small>' + (tag || (full ? '–' : '')) + '</small>' : '') + '</button>';
    }
    return h + '</div></div>';
  }
  function draw() {
    months.innerHTML = month(first) + month(new Date(first.getFullYear(), first.getMonth() + 1, 1));
    steps[0].disabled = first <= today;
    var nights = a && b ? Math.round((b - a) / 864e5) : 0;
    $('footer p', dlg).textContent = nights ? nice(a) + ' to ' + nice(b) + ', ' + nights + (nights === 1 ? ' night' : ' nights')
      : a ? 'Arriving ' + nice(a) + '. Now choose the day you leave.' : 'First choose the day you arrive.';
    var min = nights && info(a) && info(a).min || 1;
    if (nights && nights < min) $('footer p', dlg).textContent = 'The shortest stay from ' + nice(a) + ' is ' + min + ' nights. Please choose again.';
    dlg.classList.toggle('priced', !!PRICES);
    go.disabled = !nights || nights < min;
    $$('[data-in]').forEach(function (e) { e.textContent = a ? nice(a) : 'Add a date'; });
    $$('[data-out]').forEach(function (e) { e.textContent = b ? nice(b) : 'Add a date'; });
  }
  function move(n) { first = new Date(first.getFullYear(), first.getMonth() + n, 1); draw(); getPrices(); }
  function day(d) { var e = $('[data-d="' + iso(d) + '"]', dlg); return e && e.offsetParent ? e : null; }
  function search() {
    if (EMBED && PRICES) { location.href = bookPage + '?checkin=' + iso(a) + '&checkout=' + iso(b); return; }
    window.open(base + 'checkin=' + iso(a) + '&checkout=' + iso(b), '_blank', 'noopener');
  }

  // ===== Phnom Penh: Cloudbeds' calendar opens in a popup, with the price under each date =====
  // "See rooms" then goes to our own booking page (phnompenh/book/), where the rooms and payment show.
  // Siem Reap still opens its Cloudbeds page in a new tab. To switch it on, add: sr: 'To64hk'
  // The site's address must be in Cloudbeds > Booking Engine > Embeds > Whitelisted domains.
  // If it can't load, our calendar opens instead and leads to the normal Cloudbeds page.
  var EMBED = { pp: '4y0OUx' }[document.body.classList.contains('sr') ? 'sr' : 'pp'], loading = null, busy = false;
  var bookPage = new URL('../phnompenh/book/index.html', $('script[src*="assets/site.js"]').src).href;
  function loadEmbed() {
    if (loading) return loading;
    loading = new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = 'https://static1.cloudbeds.com/booking-engine/latest/loader.js';
      s.integrity = 'sha384-hd98w88pqnDT+lRLwyII/mRmbacols+VWYZF3HKdxnIlTYO+cF38GA1/I/+V8U4a';
      s.crossOrigin = 'anonymous'; s.dataset.entry = 'immersive';
      s.onerror = function () { no(new Error('Cloudbeds script was blocked')); };
      document.head.appendChild(s);
      setTimeout(function () { no(new Error('Cloudbeds script took over 60 seconds')); }, 60000); // slow connections need time
      customElements.whenDefined('cb-property-date-picker').then(ok);
    });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function openCalendar() {
    if (busy) return;
    busy = true;
    var from = document.activeElement, small = innerWidth < 761;
    var pop = make('<div class="cb-cal" role="dialog" aria-label="Choose your dates"><div class="cb-cal-box"><button type="button" class="cb-cal-x">Close</button><p class="cb-cal-note" role="status">Opening calendar\u2026</p></div></div>');
    var note = $('.cb-cal-note', pop), box = $('.cb-cal-box', pop);
    var slow = setTimeout(function () { note.textContent = 'Still loading. Your connection may be slow, please wait\u2026'; }, 8000);
    function esc(e) { if (e.key === 'Escape') close(); }
    function close() {
      if (!busy) return;
      busy = false; clearTimeout(slow); pop.remove(); document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', esc);
      if (from && from.focus) from.focus({ preventScroll: true });
    }
    function fail(why) {
      if (!busy) return;
      close();
      console.warn('Booking calendar:', why);
      if (!dlg.open) dlg.showModal();
    }
    pop.addEventListener('click', function (e) { if (e.target === pop || e.target.closest('.cb-cal-x')) close(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(pop); document.documentElement.style.overflow = 'hidden';
    $('.cb-cal-x', pop).focus({ preventScroll: true });
    loadEmbed().then(function () {
      if (!busy || !pop.isConnected) return;
      var pick = document.createElement('cb-property-date-picker');
      [['property-code', EMBED], ['currency', 'usd'], ['lang', 'en'], ['button-label', 'See rooms'], ['layout', small ? 'vertical' : 'horizontal'], ['custom-url', bookPage]].forEach(function (x) { pick.setAttribute(x[0], x[1]); });
      box.appendChild(pick);
      var t0 = Date.now();
      (function ready() {
        if (!pop.isConnected) return;
        var btn = $('[data-testid$="checkin-input"]', pick);
        if (btn) { clearTimeout(slow); note.remove(); pop.classList.add('on'); return btn.click(); }
        if (Date.now() - t0 > 30000 || $('[data-testid="not-found-page"]', pick)) return fail('Cloudbeds could not load this hotel');
        setTimeout(ready, 100);
      })();
    }).catch(fail);
  }

  // The date card on the home page becomes Cloudbeds' own date bar once it is ready.
  // Until then, or if it can't load, our card stays and opens the calendar popup.
  function dateBar() {
    var card = $('.dates');
    if (!card || !EMBED || PRICES || $('cb-property-date-picker', card)) return;
    var pick = document.createElement('cb-property-date-picker'), t0 = Date.now();
    [['property-code', EMBED], ['currency', 'usd'], ['lang', 'en'], ['button-label', 'Check availability'], ['layout', innerWidth < 761 ? 'vertical' : 'horizontal'], ['custom-url', bookPage]].forEach(function (x) { pick.setAttribute(x[0], x[1]); });
    card.appendChild(pick);
    // Cloudbeds' button does nothing until dates are chosen, so a press there opens the calendar
    card.addEventListener('click', function (e) {
      var first = $('[data-testid$="checkin-input"]', pick);
      if (first && card.classList.contains('cb-in') && !e.target.closest('button')) first.click();
    });
    (function ready() {
      if ($('[data-testid$="checkin-input"]', pick)) return card.classList.add('cb-in');
      if (Date.now() - t0 > 60000) return pick.remove();
      setTimeout(ready, 200);
    })();
  }

  // ===== Our booking page (phnompenh/book/) =====
  // 1. With dates in the address: our room list. The guest selects rooms and guests in place, and sees the list beside it (roomPage).
  // 2. "Confirm" passes the rooms to Cloudbeds, which works hidden until now, and shows its guest details and payment.
  //    Cloudbeds needs a room number; we take the first free one. Card details are typed into Cloudbeds' own form, never into our code.
  // If any step of ours can't work, Cloudbeds' own page shows instead, so guests can always book.
  var stay = $('#stay'), picks = $('#picks'), root = document.documentElement;
  var sel = {
    modal: '[data-testid="select-individual-modal"]',
    unit: '[data-testid^="rate-plan-guest-quantity-select-"][aria-label^="Select "]', ok: '[data-testid="guestselector-popover-confirm-button"]',
    pop: '[data-testid="guestselector-popover"]',
    book: '[data-testid="shopping-cart-confirm-button"], [data-testid="shopping-cart-banner-confirm-button"]', // computer, phone
    sum: '[data-testid="shopping-cart-subtotal"], [data-testid="shopping-cart-summary-grand-total"]'
  };
  var pause = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  // Waits until test() gives something; stops with an error after ms
  async function until(test, ms, what) {
    for (var t0 = Date.now(); Date.now() - t0 < ms; await pause(120)) { var x = test(); if (x) return x; }
    throw new Error('Cloudbeds step not found: ' + what);
  }
  var seen = function (s) { return function () { return $(s); }; }, gone = function (s) { return function () { return !$(s); }; };
  var usd = function (x) { return '$' + (Math.round(x * 100) % 100 ? x.toFixed(2) : Math.round(x)); };
  var plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : many || one + 's'); };
  var here = function () { return bookPage + '?checkin=' + iso(a) + '&checkout=' + iso(b); };
  var nightsText = function () { return plural(Math.round((b - a) / 864e5), 'night'); };
  var countRooms = function (items) { return items.reduce(function (n, x) { return n + x.qty; }, 0); };
  var cardOf = function (type) { return $$('.pick', picks).filter(function (c) { return c.dataset.type === type; })[0]; };

  // The rooms added so far, for these dates only. Kept in this browser tab for up to two hours.
  var bag = {
    key: 'sonitori-rooms',
    all: function () {
      try {
        var x = JSON.parse(sessionStorage.getItem(this.key));
        return x && x.in === iso(a) && x.out === iso(b) && Date.now() - x.at < 72e5 ? x.items : [];
      } catch (e) { return []; }
    },
    save: function (items) { try { sessionStorage.setItem(this.key, JSON.stringify({ in: iso(a), out: iso(b), at: Date.now(), items: items })); } catch (e) {} },
    clear: function () { try { sessionStorage.removeItem(this.key); } catch (e) {} }
  };
  // Cloudbeds remembers its own cart under the hotel's number. Start it empty, so no room is ever added twice.
  function freshCart() { try { Object.keys(sessionStorage).forEach(function (k) { if (/^\d+$/.test(k)) sessionStorage.removeItem(k); }); } catch (e) {} }

  var asking = null;
  function roomPrices() {
    if (asking) return asking;
    asking = askPrices('?checkin=' + iso(a) + '&checkout=' + iso(b)).then(function (j) {
      if (!Array.isArray(j.rooms)) throw new Error('The price service on Cloudflare needs the newest worker.js');
      return j.rooms;
    });
    return asking;
  }

  // ----- Working Cloudbeds' own buttons, as a guest would -----
  var addButtons = function (id) { return $$('[data-testid^="rate-plan-select-individual-button-' + id + '-"]', stay); };
  var guestCount = function (k) { var i = $(sel.pop + ' [data-testid$="' + k + '-input"]'); return +(i.value || i.textContent); };
  // Cloudbeds locks "Book Now" for a moment while it adds a room. Never press a button with other words.
  var bookNow = function () { return $$(sel.book).filter(function (x) { return !x.disabled && /^\s*book now\s*$/i.test(x.textContent); })[0]; };
  var ready = null;
  function cloudbedsReady() {
    return ready || (ready = (async function () {
      await loadEmbed();
      await until(function () { return $('[data-testid^="accommodation-card-"]', stay) || $('[data-testid="not-found-page"]', stay); }, 60000, 'room list');
      if ($('[data-testid="not-found-page"]', stay)) throw new Error('Cloudbeds could not load this hotel');
      await pause(500);
    })());
  }
  // Guests see the room type, never the room number we picked: "Room104" becomes "Deluxe Garden"
  var numbers = {}, renaming = null;
  function named(t) {
    Object.keys(numbers).forEach(function (k) {
      for (var i = t.indexOf(k); i > -1; i = t.indexOf(k, i + 1)) {
        if (!/\d/.test(t.charAt(i + k.length))) t = t.slice(0, i) + numbers[k] + t.slice(i + k.length);
      }
    });
    return t;
  }
  function hideNumbers() {
    var all = function () {
      $$('.cb-bookingengine-root').forEach(function (box) {
        $$('[aria-label]', box).forEach(function (e) { var l = e.getAttribute('aria-label'), n = named(l); if (n !== l) e.setAttribute('aria-label', n); });
        for (var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); w.nextNode();) {
          var t = named(w.currentNode.data);
          if (t !== w.currentNode.data) w.currentNode.data = t;
        }
      });
    };
    all();
    if (!renaming) (renaming = new MutationObserver(all)).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  async function openRoom(id, name) { // the list of free rooms, then the guest box for the first one
    if (!$(sel.modal)) { addButtons(id)[0].click(); await until(seen(sel.modal), 8000, 'free rooms'); }
    // Cloudbeds opens an empty list when every room of this kind is already added or taken
    try { await until(seen(sel.modal + ' ' + sel.unit), 3000, 'free rooms'); } catch (e) { throw new Error('Room is taken'); }
    await pause(350);
    var u = $$(sel.unit).filter(function (x) { return !x.disabled; })[0];
    if (!u) throw new Error('Room is taken');
    var number = (u.getAttribute('aria-label') || '').replace(/^Select\s+/, '');
    if (/\d/.test(number)) numbers[number] = name;
    u.click(); await until(seen(sel.pop), 6000, 'guests'); await pause(300);
  }
  async function setGuests(k, want) {
    for (var i = 0; i < 8 && guestCount(k) !== want; i++) {
      $(sel.pop + ' [data-testid$="' + k + (guestCount(k) < want ? '-plus' : '-minus') + '-button"]').click(); await pause(150);
    }
    return guestCount(k) === want;
  }
  function hideCloudbeds() { stay.classList.add('quiet'); root.classList.add('cb-quiet'); }
  function showCloudbeds() {
    picks.hidden = true;
    stay.classList.remove('quiet'); root.classList.remove('cb-quiet');
    $('.stay-back').hidden = false; $('.stay-back a').href = here(); scrollTo(0, 0);
  }

  // The room list with the guest's choice beside it. Nothing here leaves the page until "Confirm".
  function roomPage(rooms) {
    var listBox = $('.picks-list', picks), side = $('.side', picks), say = $('.own-say', side), send = $('.btn', side), working = false;
    var cards = $$('.pick', picks), LIMIT = { all: 3, adults: 2 }; // guests in one room, as set in Cloudbeds. It checks again on "Confirm".
    var byType = function (t) { return bag.all().filter(function (x) { return x.type === t; })[0]; };

    function change(type, edit) { // edit one room type in the guest's list, then redraw
      if (working) return;
      var items = bag.all(), x = items.filter(function (y) { return y.type === type; })[0];
      if (!x) { x = { type: type, qty: 0, adults: 2, children: 0 }; items.push(x); }
      edit(x);
      var card = cardOf(type);
      x.id = card.room.id; x.total = card.room.total; x.name = $('h2', card).textContent;
      bag.save(items.filter(function (y) { return y.qty > 0; }));
      say.textContent = ''; draw2();
    }
    function draw2() {
      cards.forEach(function (card) {
        if (!card.room) return;
        var x = byType(card.dataset.type), on = !!x;
        card.classList.toggle('chosen', on);
        $('.pick-choose', card).hidden = on; $('.pick-steps', card).hidden = !on;
        if (!on) return;
        $$('[data-who]', card).forEach(function (row) {
          var k = row.dataset.who, two = $$('button', row);
          $('output', row).textContent = x[k];
          two[0].disabled = working || k === 'adults' && x.adults <= 1 || k === 'children' && x.children <= 0;
          two[1].disabled = working || (k === 'qty' ? x.qty >= card.room.left : x.adults + x.children >= LIMIT.all || k === 'adults' && x.adults >= LIMIT.adults);
        });
      });
      var items = bag.all(), sum = items.reduce(function (n, x) { return n + x.total * x.qty; }, 0), ul = $('ul', side);
      ul.innerHTML = '';
      items.forEach(function (x) {
        var li = make('<li><div><h3></h3><p></p><button type="button">Remove</button></div><b></b></li>');
        $('h3', li).textContent = x.name;
        $('p', li).textContent = plural(x.qty, 'room') + ', ' + plural(x.adults, 'adult') + (x.children ? ' and ' + plural(x.children, 'child', 'children') : '') + (x.qty > 1 ? ' in each room' : '');
        $('b', li).textContent = usd(x.total * x.qty);
        $('button', li).setAttribute('aria-label', 'Remove ' + x.name);
        $('button', li).disabled = working;
        $('button', li).addEventListener('click', function () { change(x.type, function (y) { y.qty = 0; }); });
        ul.appendChild(li);
      });
      side.classList.toggle('none', !items.length);
      $('.side-count', side).textContent = plural(countRooms(items), 'room') + ', ' + nightsText();
      $('.own-total b', side).textContent = usd(sum);
      send.disabled = working || !items.length;
    }
    function off(card, why) {
      card.classList.add('off'); card.classList.remove('chosen'); card.room = null;
      $('.pick-buy', card).innerHTML = '<p></p>'; $('.pick-buy p', card).textContent = why;
      listBox.appendChild(card);
    }

    var n = Math.round((b - a) / 864e5);
    cards.forEach(function (card) {
      var r = rooms.filter(function (x) { return new RegExp(card.dataset.type, 'i').test(x.name); }).sort(function (x, y) { return (x.total === null) - (y.total === null) || x.total - y.total; })[0];
      if (!r || r.total === null) return off(card, 'Not available for these dates');
      card.room = r;
      var name = $('h2', card).textContent, box = $('.pick-buy', card);
      box.innerHTML = '<div><p class="pick-price"><b>' + usd(r.total) + '</b> for ' + nightsText() + '</p>' + (n > 1 ? '<p>' + usd(r.total / n) + ' a night' + (Math.round(r.total * 100) % n ? ' on average' : '') + '</p>' : '') +
        (r.left <= 3 ? '<p class="pick-left">' + (r.left === 1 ? 'Last room' : 'Only ' + r.left + ' left') + '</p>' : '') + '</div>' +
        '<button type="button" class="btn pick-choose">Select</button><div class="pick-steps own-guests" hidden>' + [['qty', 'Rooms'], ['adults', 'Adults in each room'], ['children', 'Children in each room']].map(function (x) {
          return '<div data-who="' + x[0] + '"><span>' + x[1] + '</span><button type="button" data-step="-1">\u2212</button><output aria-live="polite"></output><button type="button" data-step="1">+</button></div>';
        }).join('') + '</div>';
      $('.pick-choose', box).setAttribute('aria-label', 'Select ' + name + ', ' + usd(r.total) + ' for ' + nightsText());
      $$('[data-step]', box).forEach(function (e) { e.setAttribute('aria-label', (e.dataset.step > 0 ? 'More: ' : 'Fewer: ') + $('span', e.parentNode).textContent + ', ' + name); });
      box.addEventListener('click', function (e) {
        var t = e.target.closest('[data-step], .pick-choose'); if (!t) return;
        var k = t.dataset.step ? t.parentNode.dataset.who : 'qty';
        change(card.dataset.type, function (x) { x[k] += +(t.dataset.step || 1); });
        var next = $(byType(card.dataset.type) ? '[data-who="' + k + '"] button:not(:disabled)' : '.pick-choose', box); // keep the keyboard in place
        if (next && (t.disabled || !t.offsetParent)) next.focus({ preventScroll: true });
      });
    });
    // Choices kept from before: use today's price, and never more rooms than are free
    bag.save(bag.all().filter(function (x) {
      var card = cardOf(x.type), r = card && card.room; if (!r) return false;
      x.id = r.id; x.total = r.total; x.qty = Math.min(x.qty, r.left); return true;
    }));
    if (!cards.some(function (c) { return c.room; })) $('.picks-dates', picks).textContent += '. No rooms are free for these dates, please try other dates.';
    try { say.textContent = sessionStorage.getItem('sonitori-note') || ''; sessionStorage.removeItem('sonitori-note'); } catch (e) {}
    side.hidden = false; draw2();

    // Cloudbeds may list fewer rooms than the prices do: a room can be free every night, but no single room for the whole stay
    cloudbedsReady().then(function () { return pause(1500); }).then(function () {
      if (working) return;
      cards.forEach(function (card) {
        if (!card.room || addButtons(card.room.id).length) return;
        var had = byType(card.dataset.type);
        if (had) { change(had.type, function (x) { x.qty = 0; }); say.textContent = had.name + ' is not free for all your nights, so we removed it.'; }
        off(card, 'Not free for all your nights'); draw2();
      });
    }).catch(function () {});

    send.addEventListener('click', async function () {
      var items = bag.all(), now = null, added = 0;
      if (working || !items.length) return;
      working = true; draw2(); send.textContent = 'One moment\u2026'; say.textContent = '';
      try {
        await cloudbedsReady();
        for (now of items) for (added = 0; added < now.qty; added++) {
          var before = ($(sel.sum) || {}).textContent;
          try { await until(function () { return addButtons(now.id)[0]; }, 5000, 'this room'); } catch (e) { throw new Error('Room is taken'); }
          if (addButtons(now.id).length > 1) throw new Error('This room has more than one rate to choose from');
          await openRoom(now.id, now.name);
          if (!(await setGuests('adults', now.adults)) || !(await setGuests('children', now.children)) || !(await setGuests('adults', now.adults))) throw new Error('Too many guests');
          $(sel.ok).click();
          await until(function () { return !$(sel.modal) && $(sel.sum) && $(sel.sum).textContent !== before && bookNow(); }, 15000, 'adding the room');
          await pause(300);
        }
        now = null;
        // Opens Cloudbeds' empty guest form. Nothing is booked until the guest fills it in, pays and confirms.
        (await until(bookNow, 5000, 'Book Now')).click();
        await until(function () { return $('input[name="firstName"]', stay); }, 15000, 'guest details');
        root.classList.add('cb-done'); hideNumbers();
        new MutationObserver(function (m, o) { // booked: forget our list
          if ($('[data-testid*="confirmation-page"], [data-testid*="reservation-confirmation"], .cb-confirmation-page', stay)) { o.disconnect(); bag.clear(); }
        }).observe(stay, { childList: true, subtree: true });
      } catch (err) {
        console.warn('Booking:', err.message);
        if (now && /^(Room is taken|Too many guests)$/.test(err.message)) {
          var taken = err.message === 'Room is taken';
          now.qty = taken ? added : 0; // keep the rooms that are still free
          bag.save(items.filter(function (x) { return x.qty > 0; }));
          try {
            sessionStorage.setItem('sonitori-note', !taken ? now.name + ' can\u2019t take that many guests, so we removed it. Please select it again with fewer guests.'
              : added ? 'Only ' + plural(added, now.name + ' room is', now.name + ' rooms are') + ' still free, so we changed your booking.' : now.name + ' was just taken, so we removed it. Please select another room.');
          } catch (e) {}
          location.reload(); // starts Cloudbeds again with an empty cart
          return;
        }
      }
      history.pushState(null, '', here() + '&step=payment'); // so the browser's Back button returns to the rooms
      showCloudbeds();
    });
  }

  function cloudbeds() {
    stay.hidden = false;
    root.classList.add('cb-mine'); // our colours, font and square corners on Cloudbeds' pages
    var stop = function (why) { console.warn('Booking page:', why); stay.classList.add('failed'); };
    if (a && b) $('.stay-fail a', stay).href = base + 'checkin=' + iso(a) + '&checkout=' + iso(b);
    loadEmbed().then(function () {
      var room = document.createElement('cb-immersive-experience');
      [['property-code', EMBED], ['mode', 'standard'], ['currency', 'usd'], ['lang', 'en'], ['hide-custom-header', 'yes'], ['hide-custom-footer', 'yes']].forEach(function (x) { room.setAttribute(x[0], x[1]); });
      stay.appendChild(room);
      new MutationObserver(function (m, o) {
        if ($('[data-testid="not-found-page"]', room)) { o.disconnect(); room.remove(); stop('Cloudbeds could not load this hotel'); }
        else if ($('button', room)) stay.classList.add('on');
      }).observe(room, { childList: true, subtree: true });
    }).catch(stop);
  }
  if (stay && EMBED) {
    var asked = new URLSearchParams(location.search), okDay = function (k) { var v = asked.get(k) || ''; return /^\d{4}-\d\d-\d\d$/.test(v) && iso(read(v)) === v ? read(v) : null; };
    a = okDay('checkin'); b = okDay('checkout');
    if (!a || !b || a < today || b <= a) a = b = null;
    if (a) first = new Date(a.getFullYear(), a.getMonth(), 1);
    addEventListener('popstate', function () { location.reload(); });
    if (!PRICES) cloudbeds();
    else {
      picks.hidden = false;
      var say = $('.picks-dates', picks);
      if (!a) {
        picks.classList.add('empty'); say.textContent = 'Choose your dates to see prices.'; $('.picks-head .btn', picks).textContent = 'Choose dates';
      } else {
        say.textContent = nice(a) + ' to ' + nice(b) + ', ' + nightsText();
        $$('.pick-buy', picks).forEach(function (e) { e.innerHTML = '<p class="pick-wait">Loading price\u2026</p>'; });
        freshCart(); hideCloudbeds(); cloudbeds(); // gets ready unseen while the guest chooses
        roomPrices().then(roomPage).catch(function (e) { console.warn('Room prices:', e.message); showCloudbeds(); });
      }
    }
  }

  steps[0].addEventListener('click', function () { move(-1); });
  steps[1].addEventListener('click', function () { move(1); });
  $('.close', dlg).addEventListener('click', function () { dlg.close(); });
  months.addEventListener('click', function (e) {
    var t = e.target.closest('[data-d]'); if (!t) return;
    var d = read(t.dataset.d);
    if (canLeave(d)) b = d; else if (canArrive(d)) { a = d; b = null; } else return;
    draw();
    if (day(d)) day(d).focus();
  });
  months.addEventListener('keydown', function (e) {
    var n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], t = e.target.dataset.d;
    if (!n || !t) return;
    e.preventDefault();
    var d = read(t, n);
    if (d < today) return;
    if (!day(d)) move(n > 0 ? 1 : -1);
    if (day(d)) day(d).focus();
  });
  go.addEventListener('click', function () { search(); dlg.close(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-book]'); if (!t) return;
    e.preventDefault();
    base = t.dataset.booking || document.body.dataset.booking;
    if (EMBED && !PRICES) return openCalendar();
    if (t.dataset.book === 'go' && a && b && !go.disabled) return search();
    dlg.showModal(); getPrices();
  });
  draw();
  // Fetch the booking calendar quietly once the page has loaded, or as soon as someone points at a booking button
  if (EMBED && !(navigator.connection && navigator.connection.saveData)) {
    var warm = function () { setTimeout(function () { loadEmbed().then(dateBar).catch(function () {}); }, 800); };
    if (document.readyState === 'complete') warm(); else addEventListener('load', warm);
  }
  document.addEventListener('pointerover', function (e) { if (EMBED && !loading && e.target.closest('[data-book]')) loadEmbed().catch(function () {}); });
  if (location.hash === '#book') { if (EMBED && !PRICES) openCalendar(); else { dlg.showModal(); getPrices(); } } // "Book Phnom Penh" on the main page lands here
})();
