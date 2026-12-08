(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var selfSrc = (d.currentScript && d.currentScript.src) || '';
  var VER = (selfSrc.match(/[?&]v=([\w-]+)/) || [])[1] || '';
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOVER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EASE = 'cubic-bezier(.2,.7,.2,1)';
  var hasGsap = !!window.gsap;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var eio = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  root.classList.add('js');

  /* ---------- язык ---------- */
  var RU = {}, RUA = {}, lang = 'ru', kkLoading = null;
  function applyDict(dict) {
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (!(k in RU)) RU[k] = el.textContent;
      el.textContent = dict && dict[k] != null ? dict[k] : RU[k];
    });
    [['data-i18n-alt', 'alt'], ['data-i18n-ph', 'placeholder']].forEach(function (p) {
      $$('[' + p[0] + ']').forEach(function (el) {
        var k = el.getAttribute(p[0]), id = p[1] + ':' + k;
        if (!(id in RUA)) RUA[id] = el.getAttribute(p[1]);
        el.setAttribute(p[1], dict && dict[k] != null ? dict[k] : RUA[id]);
      });
    });
  }
  function loadKk() {
    if (window.SITE_KK) return Promise.resolve(window.SITE_KK);
    if (kkLoading) return kkLoading;
    kkLoading = new Promise(function (res, rej) {
      var s = d.createElement('script');
      s.src = 'assets/lang/kk.js' + (VER ? '?v=' + VER : '');
      s.onload = function () { res(window.SITE_KK); };
      s.onerror = rej;
      d.head.appendChild(s);
    });
    return kkLoading;
  }
  function setLang(l, save) {
    var done = function (dict) {
      lang = l;
      applyDict(dict);
      root.lang = l === 'kk' ? 'kk' : 'ru';
      $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
      if (save) { try { localStorage.setItem('insys-lang', l); } catch (e) {} }
      d.dispatchEvent(new CustomEvent('langchange'));
    };
    if (l === 'kk') return loadKk().then(done, function () {});
    done(null);
    return Promise.resolve();
  }
  $$('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang, true); });
  });
  var startLang = (function () {
    var q = (location.search.match(/[?&]lang=(ru|kk)/) || [])[1];
    if (q) return q;
    try { return localStorage.getItem('insys-lang') === 'kk' ? 'kk' : 'ru'; } catch (e) { return 'ru'; }
  })();
  var langReady = startLang === 'kk' ? setLang('kk', false) : Promise.resolve();

  /* ---------- WhatsApp ---------- */
  $$('a[data-wa]').forEach(function (a) {
    a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(a.getAttribute('data-wa'));
  });

  /* ---------- прокрутка ---------- */
  var lenis = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (window.Lenis && !RM && hasGsap) {
    lenis = new Lenis({ lerp: .1, wheelMultiplier: 1, anchors: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function hdrH() { return parseFloat(getComputedStyle(root).getPropertyValue('--hdr')) || 72; }
  function goTo(hash) {
    var t = hash && hash.length > 1 ? d.getElementById(hash.slice(1)) : null;
    if (!t) return false;
    if (t.tagName === 'DETAILS') t.open = true;
    var det = t.closest && t.closest('details'); if (det) det.open = true;
    if (lenis) lenis.scrollTo(t, { offset: -hdrH() + 1, duration: 1.2 });
    else t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', hash);
    return true;
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (h === '#') { e.preventDefault(); return; }
    if (goTo(h)) { e.preventDefault(); closeMenu(); }
  });

  /* ---------- шапка и меню ---------- */
  var hdr = $('#hdr'), burger = $('.burger'), mmenu = $('#mmenu');
  function onScrollHdr() { hdr.classList.toggle('is-stuck', window.scrollY > 30); }
  window.addEventListener('scroll', onScrollHdr, { passive: true }); onScrollHdr();
  function closeMenu() {
    if (mmenu.hidden) return;
    mmenu.hidden = true; d.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  }
  burger.addEventListener('click', function () {
    if (!mmenu.hidden) return closeMenu();
    mmenu.hidden = false; d.body.classList.add('menu-open'); burger.setAttribute('aria-expanded', 'true');
    if (lenis) lenis.stop();
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- сцена героя ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) {
    var n = d.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  var f1 = function (n) { return Math.round(n * 10) / 10; };

  var TYPES = (function () {
    var T = {}, s, tops, i, j, x, y;
    // трубы
    (function () {
      var r = 16, dy = r * 1.732, rows = [4, 3, 2]; s = ''; tops = [];
      rows.forEach(function (n, ri) {
        y = -r - ri * dy;
        for (i = 0; i < n; i++) {
          x = (i - (n - 1) / 2) * 2 * r;
          s += '<circle class="f-st" cx="' + x + '" cy="' + f1(y) + '" r="' + (r - 1.4) + '"/><circle class="f-hole" cx="' + x + '" cy="' + f1(y) + '" r="' + (r - 5.6) + '"/>';
          if (ri === rows.length - 1 || i === 0 || i === n - 1) tops.push({ a: x - r * .9, b: x + r * .9, y: y - r * .5, k: 'cyl' });
        }
      });
      T.pipes = { w: 128, h: 2 * r + 2 * dy, s: s, tops: tops, side: [[64, 0], [64, -r], [48, -r - dy], [32, -r - 2 * dy], [30, -2 * r - 2 * dy]] };
    })();
    // арматура
    (function () {
      var R = 21, sp = 8.4, dots = '<circle class="f-so" r="' + (R - 1) + '"/>', ring, a;
      dots += '<circle class="f-dot" r="3.5"/>';
      for (ring = 1; ring <= 2; ring++) for (i = 0; i < 6 * ring; i++) {
        a = Math.PI * 2 * i / (6 * ring) + (ring === 2 ? .26 : 0);
        dots += '<circle class="f-dot" cx="' + f1(Math.cos(a) * sp * ring) + '" cy="' + f1(Math.sin(a) * sp * ring) + '" r="3.5"/>';
      }
      s = ''; tops = [];
      [[-42, -21], [0, -21], [42, -21], [-21, -57.4], [21, -57.4]].forEach(function (p, n) {
        s += '<g transform="translate(' + p[0] + ' ' + p[1] + ')">' + dots + '</g>';
        if (n !== 1) tops.push({ a: p[0] - R * .9, b: p[0] + R * .9, y: p[1] - R * .5, k: 'cyl' });
      });
      T.rebar = { w: 126, h: 78.4, s: s, tops: tops, side: [[63, 0], [63, -24], [42, -57], [40, -78]] };
    })();
    // профильная труба
    (function () {
      s = ''; tops = [];
      for (j = 0; j < 3; j++) for (i = 0; i < 4; i++) {
        x = -64 + i * 32; y = -30 - j * 30;
        s += '<rect class="f-st" x="' + (x + 1.5) + '" y="' + (y + 1.5) + '" width="29" height="27" rx="2.5"/><rect class="f-hole" x="' + (x + 6) + '" y="' + (y + 6) + '" width="20" height="18" rx="1"/>';
        if (j === 2) tops.push({ a: x + 1.5, b: x + 30.5, y: -90, k: 'flat' });
      }
      T.tube = { w: 128, h: 90, s: s, tops: tops, side: [[64, 0], [64, -90]] };
    })();
    // двутавр
    (function () {
      s = ''; tops = [];
      for (j = 0; j < 2; j++) for (i = 0; i < 3; i++) {
        x = (i - 1) * 42; y = -52 - j * 54;
        s += '<path class="f-st" d="M' + (x - 19) + ' ' + y + 'h38v6h-16v40h16v6h-38v-6h16v-40h-16z"/>';
        if (j === 1) tops.push({ a: x - 19, b: x + 19, y: y, k: 'flat' });
      }
      T.ibeam = { w: 126, h: 106, s: s, tops: tops, side: [[61, 0], [61, -106]] };
    })();
    // швеллер
    (function () {
      s = ''; tops = [];
      for (j = 0; j < 2; j++) for (i = 0; i < 4; i++) {
        x = -64 + i * 32 + 1; y = -50 - j * 52;
        s += '<path class="f-st" d="M' + (x + 2) + ' ' + y + 'h26v6h-19v38h19v6h-26z"/>';
        if (j === 1) tops.push({ a: x, b: x + 30, y: y, k: 'flat' });
      }
      T.channel = { w: 128, h: 102, s: s, tops: tops, side: [[64, 0], [64, -102]] };
    })();
    // уголок
    (function () {
      s = ''; tops = [];
      [-31, 31].forEach(function (cx) {
        for (i = 5; i >= 0; i--) { y = -73 + i * 9; s += '<path class="f-ln" d="M' + (cx - 28) + ' ' + (y + 28) + 'L' + cx + ' ' + y + 'L' + (cx + 28) + ' ' + (y + 28) + '"/>'; }
        tops.push({ a: cx - 27, b: cx, y: -60, k: 'flat' }); tops.push({ a: cx, b: cx + 27, y: -60, k: 'side' });
      });
      T.angle = { w: 124, h: 73, s: s, tops: tops, side: [[59, 0], [59, -45], [31, -73]] };
    })();
    // лист
    (function () {
      s = ''; y = 0;
      for (j = 0; j < 3; j++) {
        s += '<rect class="f-wood" x="-52" y="' + (y - 7) + '" width="10" height="7"/><rect class="f-wood" x="42" y="' + (y - 7) + '" width="10" height="7"/>'; y -= 7;
        for (i = 0; i < 5; i++) { s += '<rect class="f-sh" x="-70" y="' + f1(y - 3.6) + '" width="140" height="3" rx=".6"/>'; y -= 4.6; }
      }
      T.sheet = { w: 140, h: -y, s: s, tops: [{ a: -70, b: 70, y: y, k: 'flat' }], side: [[70, 0], [70, y]] };
    })();
    return T;
  })();

  var scene = $('#scene'), hero = $('.hero'), tagsBox = $('#tags');
  var SC = { stacks: [], active: null, W: 0, built: 0, auto: null, userT: 0 };

  function ridge(W, base, amp, seed, n) {
    var pts = [], i, t, v, r = function (k) { var q = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return q - Math.floor(q); };
    for (i = 0; i <= n; i++) {
      t = i / n;
      v = Math.abs(Math.sin(t * 5.3 + seed)) * .55 + Math.abs(Math.sin(t * 13.1 + seed * 2.1)) * .25 + r(i) * .28;
      v *= .45 + .55 * Math.sin(Math.PI * (.12 + .8 * t));
      pts.push(f1(-80 + t * (W + 160)) + ',' + f1(base - amp * v));
    }
    return '-80,' + (base + 4) + ' ' + pts.join(' ') + ' ' + (W + 80) + ',' + (base + 4);
  }

  function craneMarkup(cls, anim) {
    var s = '', x, top = -170, bot = -146, tw = '';
    s += '<path class="' + cls + '" d="M-250 ' + top + 'H250M-250 ' + bot + 'H250M-250 ' + top + 'V' + bot + 'M250 ' + top + 'V' + bot + '"/>';
    for (x = -250; x < 250; x += 25) tw += 'M' + x + ' ' + bot + 'L' + (x + 12.5) + ' ' + top + 'L' + (x + 25) + ' ' + bot;
    s += '<path class="' + cls + ' s-crane--t" d="' + tw + '"/>';
    [-190, 190].forEach(function (lx) {
      s += '<path class="' + cls + '" d="M' + lx + ' ' + bot + 'L' + (lx - 20) + ' -6M' + lx + ' ' + bot + 'L' + (lx + 20) + ' -6M' + (lx - 26) + ' -6h52v6h-52z"/>';
      s += '<path class="' + cls + ' s-crane--t" d="M' + (lx - 7) + ' -96h14M' + (lx - 13) + ' -50h26M' + (lx - 7) + ' -96L' + (lx + 13) + ' -50M' + (lx + 7) + ' -96L' + (lx - 13) + ' -50"/>';
    });
    if (anim) {
      s += '<g class="s-lampg"><polygon class="s-cone" points="-120,' + bot + ' -230,4 -10,4"/><polygon class="s-cone" points="130,' + bot + ' 30,4 240,4"/></g>';
      s += '<circle class="s-lamp" cx="-120" cy="' + (bot + 2) + '" r="3.2"/><circle class="s-lamp" cx="130" cy="' + (bot + 2) + '" r="3.2"/>';
      s += '<circle class="s-beacon" cx="0" cy="' + (top - 5) + '" r="2.6"/>';
      s += '<g class="s-trolley" style="--run:210px"><g transform="translate(-130 0)"><path class="s-crane--f" d="M-16 ' + (bot - 2) + 'h32v12h-32z"/><path class="s-crane--f" d="M14 ' + (bot + 10) + 'h16v18h-16z"/>' +
        '<g class="s-load"><path class="s-rope" d="M-5 ' + (bot + 10) + 'V-78M5 ' + (bot + 10) + 'V-78M-5 -78L-22 -64M5 -78L22 -64"/><rect x="-26" y="-64" width="52" height="11" rx="2" fill="#16335c" stroke="#8FA3BD" stroke-width="1.2"/><path d="M-26 -58.5h52" stroke="#8FA3BD" stroke-width=".8"/></g></g></g>';
    }
    return s;
  }

  function buildScene() {
    var r = hero.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var H = 900, W = Math.round(H * r.width / r.height), mob = r.width < 760;
    var hy = mob ? 636 : 440, vx = mob ? W * .5 : W * .67, G = mob ? 186 : 386;
    if (mob) {
      var tb = ($('.hero-in').getBoundingClientRect().bottom - r.top) / (r.height / H);
      hy = Math.min(690, Math.max(636, Math.round(tb + 84)));
      var mb = $('.mbar'), mbh = mb && getComputedStyle(mb).display !== 'none' ? mb.offsetHeight + 14 : 0;
      G = Math.max(100, Math.min(186, (r.height - mbh) / (r.height / H) - hy - 6));
    }
    SC.W = W; SC.H = H; SC.hy = hy; SC.vx = vx; SC.G = G; SC.u = r.height / H; SC.mob = mob; SC.rw = r.width;
    scene.style.setProperty('--hy', f1(hy / H * 100) + '%');
    scene.style.setProperty('--vx', f1(vx / W * 100) + '%');
    SC.stacks = []; setActive(null, true);
    var P = function (X, y, s) { return f1(vx + X * s) + ',' + f1(hy + (G + y) * s); };
    var layer = function (name) {
      var box = $('[data-l="' + name + '"]', scene); box.innerHTML = '';
      return el('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none' }, box);
    };

    /* горы */
    var mnt = layer('mnt');
    mnt.innerHTML = '<defs><linearGradient id="gM1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27456f"/><stop offset="1" stop-color="#1d3b65"/></linearGradient>' +
      '<linearGradient id="gM2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#132a4c"/><stop offset="1" stop-color="#18335a"/></linearGradient></defs>' +
      '<polygon class="s-mnt1" points="' + ridge(W, hy + 2, mob ? 150 : 190, 3.7, 46) + '"/>' +
      '<polygon class="s-mnt2" points="' + ridge(W, hy + 2, mob ? 70 : 92, 8.2, 60) + '"/>';

    /* дальний план */
    var far = layer('far'), cs = mob ? .6 : .92, cgy = hy + G * .14, ccx = vx + (mob ? 6 : 110), html = '';
    html += '<defs><linearGradient id="gCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2B705" stop-opacity=".34"/><stop offset="1" stop-color="#F2B705" stop-opacity="0"/></linearGradient></defs>';
    var gl = '', q;
    [-1380, 1380].forEach(function (X) { gl += 'M' + P(X + 250, 0, 1.6) + 'L' + P(X + 250, 0, .02); });
    html += '<path class="s-rail" d="' + gl + '"/>';
    gl = ''; [.1, .16, .26, .42, .66].forEach(function (s) { q = f1(hy + G * s); gl += 'M-100 ' + q + 'H' + (W + 100); });
    html += '<path class="s-gl" d="' + gl + '"/>';
    var shy = hy + G * .09;
    html += '<path class="s-shed" d="M' + f1(ccx - 520 * cs) + ' ' + f1(shy) + 'v' + f1(-22 * cs) + 'q' + f1(95 * cs) + ' ' + f1(-46 * cs) + ' ' + f1(190 * cs) + ' 0v' + f1(22 * cs) + 'z"/>';
    html += '<path class="s-shed" d="M' + f1(ccx - 800 * cs) + ' ' + f1(shy) + 'v' + f1(-30 * cs) + 'l' + f1(60 * cs) + ' ' + f1(-14 * cs) + 'l' + f1(60 * cs) + ' ' + f1(14 * cs) + 'v' + f1(30 * cs) + 'z"/>';
    html += '<g transform="translate(' + f1(ccx + (mob ? -150 : 400) * cs) + ' ' + f1(hy + G * .085) + ') scale(' + f1(cs * .5) + ')" opacity=".8">' + craneMarkup('s-crane2', false) + '</g>';
    html += '<g transform="translate(' + f1(ccx) + ' ' + f1(cgy) + ') scale(' + cs + ')">' + craneMarkup('s-crane', true) + '</g>';
    far.innerHTML = html;

    /* грузовик */
    var ty = hy + G * .2, tk = el('g', { 'class': 's-truck', style: '--from:' + (-420) + 'px;--to:' + (W + 120) + 'px' }, far);
    tk.innerHTML = '<g transform="translate(0 ' + f1(ty) + ') scale(' + (mob ? .7 : 1) + ')">' +

      '<rect class="tp" x="14" y="-50" width="196" height="22" rx="3"/><path class="tp" d="M14 -43h196M14 -36h196" fill="none"/>' +
      '<rect class="tb" x="6" y="-28" width="214" height="7"/><path class="tb" d="M228 -62h44l18 22v20h-62z"/><path d="M252 -56h16l12 15h-28z" fill="#2c4a78"/>' +
      '<circle class="tb" cx="40" cy="-10" r="10"/><circle class="tb" cx="64" cy="-10" r="10"/><circle class="tb" cx="180" cy="-10" r="10"/><circle class="tb" cx="262" cy="-10" r="10"/>' +
      '<rect class="tl" x="288" y="-30" width="3" height="6"/><rect class="tr" x="4" y="-28" width="3" height="5"/></g>';

    /* общие определения сечений */
    var mid = layer('mid'), near = layer('near'), defs = '';
    defs += '<defs><linearGradient id="gTop" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3d5f90"/><stop offset="1" stop-color="#15305a"/></linearGradient>' +
      '<linearGradient id="gCyl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b1c38"/><stop offset=".42" stop-color="#4a6d9f"/><stop offset="1" stop-color="#0b1c38"/></linearGradient>';
    Object.keys(TYPES).forEach(function (k) { defs += '<g id="F-' + k + '">' + TYPES[k].s + '</g>'; });
    defs += '</defs>';
    near.innerHTML = defs;

    var depthLayers = {};
    function depthLayer(svg, s) {
      if (!depthLayers[s]) depthLayers[s] = { ex: el('g', {}, svg), fc: el('g', {}, svg) };
      return depthLayers[s];
    }
    function mkStack(svg, type, X, s, cls, inter) {
      /* Вытяжка и торец - в разных слоях: торцы всех пачек одного ряда лежат поверх всех вытяжек,
         иначе вытяжка выбранной (или соседней) пачки наезжает на торец соседа. */
      var ly = depthLayer(svg, s), t = TYPES[type], g = el('g', { 'class': cls }, ly.ex), fg = el('g', { 'class': cls }, ly.fc);
      var st = { type: type, t: t, X: X, s: s, k: 1, L: 1, g: g, fg: fg, inter: inter };
      st.vis = X < 0 ? 1 : -1;
      st.sh = el('polygon', { 'class': 'b-sh' }, g);
      st.side = el('polygon', { 'class': 'b-side' }, g);
      st.tops = t.tops.slice().sort(function (a, b) { return b.y - a.y; }).map(function (tp) {
        return { tp: tp, n: el('polygon', { 'class': tp.k === 'cyl' ? 'b-cyl' : tp.k === 'side' ? 'b-side' : 'b-top' }, g) };
      });
      st.face = el('g', { 'class': 'face' }, fg);
      el('use', { href: '#F-' + type }, st.face);
      if (inter) {
        el('use', { href: '#F-' + type, 'class': 'glint' }, st.face);
        el('rect', { x: -t.w / 2 - 8, y: -t.h - 8, width: t.w + 16, height: t.h + 16, fill: 'transparent' }, st.face);
      }
      st.draw = function () {
        var sF = st.s * st.k, sB = sF - (sF - st.s * .52) * st.L, v = st.vis, hw = t.w / 2;
        st.face.setAttribute('transform', 'matrix(' + sF + ' 0 0 ' + sF + ' ' + f1(vx + X * sF) + ' ' + f1(hy + G * sF) + ')');
        st.sh.setAttribute('points', P(X - hw - 10, 0, sF * 1.04) + ' ' + P(X + hw + 10, 0, sF * 1.04) + ' ' + P(X + hw + 10, 0, sB) + ' ' + P(X - hw - 10, 0, sB));
        var a = t.side.map(function (p) { return P(X + p[0] * v, p[1], sF); }), b = t.side.map(function (p) { return P(X + p[0] * v, p[1], sB); }).reverse();
        st.side.setAttribute('points', a.concat(b).join(' '));
        st.tops.forEach(function (o) {
          var tp = o.tp;
          o.n.setAttribute('points', P(X + tp.a, tp.y, sF) + ' ' + P(X + tp.b, tp.y, sF) + ' ' + P(X + tp.b, tp.y, sB) + ' ' + P(X + tp.a, tp.y, sB));
        });
      };
      st.draw();
      return st;
    }

    /* Один ряд пачек, каждая своего вида (без копий), равномерно по видимой ширине.
       Дальних рядов нет: они давали наложения, «парящие» брусья и немые пачки без подписи.
       На телефоне - две спереди и одна сзади в просвете: и по глубине, и на экране они не совпадают. */
    far.appendChild(tk);
    var items;
    if (mob) {
      items = [['ibeam', 0, .46], ['rebar', -140, 1], ['pipes', 140, 1]]
        .map(function (p) { return { type: p[0], X: p[1], s: p[2], inter: true }; });
    } else {
      var types = ['tube', 'sheet', 'channel', 'rebar', 'angle', 'pipes', 'ibeam'];
      var x0 = -vx + 110, x1 = W - vx - 110, step = (x1 - x0) / (types.length - 1);
      items = types.map(function (t, i) { return { type: t, X: Math.round(x0 + step * i), s: 1, inter: true }; });
    }
    /* сначала дальний ряд, в ряду - от краёв к точке схода: вытяжка крайней пачки уходит под ближние к центру */
    items.sort(function (a, b) { return a.s - b.s || Math.abs(b.X) - Math.abs(a.X); });
    items.forEach(function (it, i) {
      var st = mkStack(near, it.type, it.X, it.s, it.inter ? 'stack' : 'stk pl-mid', it.inter);
      if (!it.inter) return;
      st.g.setAttribute('data-row', it.type);
      st.g.style.setProperty('--gd', (i * .55).toFixed(2) + 's'); st.fg.style.setProperty('--gd', (i * .55).toFixed(2) + 's');
      st.tag = $('.tag[data-row="' + it.type + '"]', tagsBox);
      [st.g, st.fg].forEach(function (g) {
        g.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { SC.userT = Date.now(); setActive(st); } });
        g.addEventListener('click', function () {
          SC.userT = Date.now();
          if (HOVER || SC.active === st) goTo(st.tag.getAttribute('href')); else setActive(st);
        });
      });
      SC.stacks.push(st);
    });
    SC.stacks.sort(function (a, b) { return (a.X * a.s) - (b.X * b.s); });

    /* пыль в свете прожектора */
    var dust = $('.sc-dust', scene); dust.innerHTML = '';
    if (!RM) for (var i = 0; i < 14; i++) {
      var b = d.createElement('b'), rx = Math.sin(i * 91.7) * .5 + .5, ry = Math.sin(i * 37.3) * .5 + .5;
      b.style.cssText = 'left:' + f1((ccx - 210 * cs + rx * 430 * cs) / W * 100) + '%;top:' + f1((cgy - 120 * cs + ry * 130 * cs) / H * 100) + '%;--d:' + f1(7 + rx * 8) + 's;--dl:' + f1(-ry * 12) + 's;--mx:' + Math.round(20 + ry * 50) + 'px;--my:' + Math.round(-30 - rx * 70) + 'px';
      dust.appendChild(b);
    }
    SC.built++;
  }

  function setActive(st, silent) {
    if (SC.active === st) return;
    var prev = SC.active; SC.active = st || null;
    if (prev) {
      prev.g.classList.remove('on'); prev.fg.classList.remove('on'); if (prev.tag) prev.tag.classList.remove('on');
      if (!silent) tween(prev, 'k', 1, .5);
    }
    if (!st) return;
    st.g.classList.add('on'); st.fg.classList.add('on');
    var kk = st.s >= 1 ? 1.07 : 1.12;
    tween(st, 'k', kk, .6);
    var u = SC.u, sF = st.s * kk, t = st.t, tag = st.tag;
    var fx = (SC.vx + st.X * sF) * u, ftop = (SC.hy + (SC.G - t.h) * sF) * u;
    var tw = tag.offsetWidth || 220, th = tag.offsetHeight || 90;
    var left = Math.max(12, Math.min(SC.rw - tw - 12, fx - 30)), top = ftop - th - 26;
    /* подпись не должна ложиться на заголовок, лид и кнопки героя (низкие окна ноутбука) */
    var tb = tagsBox.getBoundingClientRect(), copy = $$('.hero-h,.hero-lead,.hero-btns,.hero-note,.mbar').map(function (e) { return e.getBoundingClientRect(); });
    function hit(l) { var x0 = tb.left + l, y0 = tb.top + top; return copy.some(function (r) { return r.width && x0 < r.right + 8 && x0 + tw > r.left - 8 && y0 < r.bottom + 8 && y0 + th > r.top - 8; }); }
    var side = false;
    if (hit(left)) {
      /* сбоку от торца: справа, если помещается, иначе слева */
      var hwp = t.w / 2 * sF * u, cy = (SC.hy + (SC.G - t.h / 2) * sF) * u;
      top = cy - th / 2;
      var lr = fx + hwp + 18, ll = fx - hwp - 18 - tw;
      if (lr + tw <= SC.rw - 12 && !hit(lr)) { left = lr; side = 'r'; }
      else if (ll >= 12 && !hit(ll)) { left = ll; side = 'l'; }
      else { st.g.classList.remove('on'); st.fg.classList.remove('on'); SC.active = null; tween(st, 'k', 1, .3); return false; }
    }
    tag.classList.toggle('tag--side', !!side);
    tag.classList.toggle('tag--side-l', side === 'l');
    tag.style.setProperty('--tx', Math.round(left) + 'px');
    tag.style.setProperty('--ty', Math.round(top) + 'px');
    tag.style.setProperty('--ax', Math.round(Math.max(10, Math.min(tw - 10, fx - left))) + 'px');
    tag.classList.add('on');
  }
  function tween(st, prop, to, dur) {
    if (!hasGsap || RM) { st[prop] = to; st.draw(); return; }
    var o = {}; o[prop] = to; o.duration = dur; o.ease = 'power3.out'; o.overwrite = 'auto'; o.onUpdate = st.draw;
    gsap.to(st, o);
  }
  function autoStep() {
    if (!SC.stacks.length || d.hidden || scene.classList.contains('is-paused')) return;
    if (Date.now() - SC.userT < 6000) return;
    var n = SC.stacks.length, i = SC.stacks.indexOf(SC.active);
    if (i < 0) i = SC.last || 0;
    for (var k = 1; k <= n; k++) { var j = (i + k) % n; SC.last = j; if (setActive(SC.stacks[j]) !== false) return; }
  }

  function introScene() {
    var list = SC.stacks;
    if (!hasGsap || RM) { setActive(list[SC.mob ? list.length - 1 : 2] || null); return; }
    list.forEach(function (st, i) {
      st.L = 0; st.draw();
      gsap.fromTo(st.face, { opacity: 0 }, { opacity: 1, duration: .5, delay: .25 + i * .09 });
      gsap.to(st, { L: 1, duration: 1.3, delay: .55 + i * .09, ease: 'power3.out', onUpdate: st.draw });
    });
    gsap.from($$('.sc-layer[data-l="far"],.sc-layer[data-l="mnt"]', scene), { opacity: 0, duration: 1.6, ease: 'power2.out' });
    setTimeout(function () { SC.userT = 0; autoStep(); }, 2300);
  }

  function initScene() {
    buildScene();
    introScene();
    SC.auto = setInterval(autoStep, 3400);
    var lastW = window.innerWidth, rt;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth; clearTimeout(rt);
      rt = setTimeout(function () { buildScene(); if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 200);
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
      scene.classList.toggle('is-paused', !en[0].isIntersecting);
    }, { threshold: .02 }).observe(hero);
    hero.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') SC.userT = Date.now() - 3000; });
    $$('.tag').forEach(function (t) { t.addEventListener('pointerenter', function () { SC.userT = Date.now(); }); });

    if (!hasGsap || RM) return;
    var layers = $$('.sc-layer', scene);
    if (HOVER) {
      var movers = layers.map(function (l) { return { x: gsap.quickTo(l, 'x', { duration: 1, ease: 'power3.out' }), y: gsap.quickTo(l, 'y', { duration: 1, ease: 'power3.out' }), k: parseFloat(l.dataset.depth) }; });
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width - .5, my = (e.clientY - r.top) / r.height - .5;
        movers.forEach(function (m) { m.x(-mx * m.k * r.width * .5); m.y(-my * m.k * r.height * .3); });
      });
    }
    layers.forEach(function (l) {
      gsap.to(l, { yPercent: parseFloat(l.dataset.depth) * -130, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    });
    gsap.to('.hero-in', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 30%', scrub: true } });
  }

  /* ---------- раскрытия фото сквозь сечение ---------- */
  function rvApply(box, kind, p) {
    var c = $('.rv-clip', box), w = c.clientWidth, h = c.clientHeight, e, i;
    if (!w || !h) return;
    if (kind === 'ring') {
      var dd = Math.min(w, h) * .46, ea = eio(clamp((p - .12) / .5)), eb = eio(clamp((p - .48) / .52));
      var sx = (w - dd) / 2 * (1 - ea), sy = (h - dd) / 2 * (1 - eb), rad = lerp(dd / 2, 6, eb);
      c.style.clipPath = p >= 1 ? 'none' : 'inset(' + f1(sy) + 'px ' + f1(sx) + 'px round ' + f1(rad) + 'px)';
      c.style.setProperty('--hs', f1(1 - eio(clamp(p / .3))));
      var rc = $('.rv-line rect', box);
      if (rc) { rc.setAttribute('x', f1(sx)); rc.setAttribute('y', f1(sy)); rc.setAttribute('width', f1(w - 2 * sx)); rc.setAttribute('height', f1(h - 2 * sy)); rc.setAttribute('rx', f1(rad)); rc.style.opacity = f1(1 - eb); }
    } else if (kind === 'bundle') {
      c.style.setProperty('--r', f1(lerp(11, 40, eio(p))));
    } else if (kind === 'hex') {
      e = eio(p); var R = Math.min(w, h) * .3, cx = w / 2, cy = h / 2;
      var a = [[cx - R, cy], [cx - R / 2, cy - R * .866], [cx + R / 2, cy - R * .866], [cx + R, cy], [cx + R / 2, cy + R * .866], [cx - R / 2, cy + R * .866]];
      var b = [[0, h / 2], [0, 0], [w, 0], [w, h / 2], [w, h], [0, h]];
      c.style.clipPath = p >= 1 ? 'none' : 'polygon(' + a.map(function (q, n) { return f1(lerp(q[0], b[n][0], e)) + 'px ' + f1(lerp(q[1], b[n][1], e)) + 'px'; }).join(',') + ')';
    } else if (kind === 'stairs') {
      e = eio(p); var n = 5, pts = ['0px ' + h + 'px'];
      for (i = 0; i < n; i++) { var y = h * (1 - (i + 1) / n) * (1 - e); pts.push(f1(i * w / n) + 'px ' + f1(y) + 'px', f1((i + 1) * w / n) + 'px ' + f1(y) + 'px'); }
      pts.push(w + 'px ' + h + 'px');
      c.style.clipPath = p >= 1 ? 'none' : 'polygon(' + pts.join(',') + ')';
    }
  }
  function initReveals() {
    /* Раскрытие фото сквозь сечение: проигрывается целиком за ~1.1 с, когда кадр вошёл в экран на треть.
       Раньше было привязано к прокрутке до 28% высоты окна - кадр всё время висел полураскрытым. */
    var list = $$('.rv').map(function (box) { return { box: box, kind: box.dataset.rv, o: { p: 0 }, go: false }; });
    if (!hasGsap || RM) { list.forEach(function (r) { rvApply(r.box, r.kind, 1); }); return; }
    list.forEach(function (r) { rvApply(r.box, r.kind, 0); });
    var q = false;
    function check() {
      q = false; var vh = window.innerHeight;
      list.forEach(function (r) {
        if (r.go) return;
        var b = r.box.getBoundingClientRect();
        if (!b.height) return;
        if (b.bottom < 0) { r.go = true; r.o.p = 1; rvApply(r.box, r.kind, 1); return; }
        if (b.top < vh - Math.min(b.height, vh) * .33) {
          r.go = true;
          gsap.to(r.o, { p: 1, duration: 1.1, ease: 'power2.inOut', onUpdate: function () { rvApply(r.box, r.kind, r.o.p); } });
        }
      });
    }
    function qc() { if (!q) { q = true; requestAnimationFrame(check); } }
    window.addEventListener('scroll', qc, { passive: true });
    window.addEventListener('resize', function () { list.forEach(function (r) { rvApply(r.box, r.kind, r.o.p); }); qc(); });
    window.addEventListener('hashchange', qc);
    window.addEventListener('load', qc);
    qc();
  }

  /* ---------- листы ---------- */
  function buildSheets() {
    var box = $('#sheets'); if (!box) return;
    var fills = ['url(#shA)', 'url(#shB)', 'url(#shC)', 'url(#shD)', 'url(#shE)'], html = '';
    html += '<svg viewBox="0 0 600 800" fill="none"><defs>' +
      '<linearGradient id="shA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#24426e"/><stop offset="1" stop-color="#12284a"/></linearGradient>' +
      '<pattern id="shB" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="matrix(.92 -.4 .92 .4 0 0)"><rect width="26" height="26" fill="#1b3559"/><ellipse cx="7" cy="7" rx="5.5" ry="1.8" fill="#6f8db8" transform="rotate(45 7 7)"/><ellipse cx="20" cy="20" rx="5.5" ry="1.8" fill="#6f8db8" transform="rotate(-45 20 20)"/></pattern>' +
      '<linearGradient id="shC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9bcd6"/><stop offset=".5" stop-color="#7d95b6"/><stop offset="1" stop-color="#93a9c6"/></linearGradient>' +
      '<pattern id="shD" width="30" height="16" patternUnits="userSpaceOnUse" patternTransform="matrix(.92 -.4 .92 .4 0 0)"><rect width="30" height="16" fill="#35527e"/><path d="M15 2 26 8 15 14 4 8z" fill="#071226"/><path d="M0 -6 11 0 0 6zM30 -6 19 0 30 6zM0 10 11 16 0 22zM30 10 19 16 30 22z" fill="#071226"/></pattern>' +
      '<pattern id="shE" width="24" height="10" patternUnits="userSpaceOnUse" patternTransform="matrix(.92 -.4 .92 .4 0 0)"><rect width="24" height="10" fill="#1d3a63"/><rect width="9" height="10" fill="#3f6092"/><rect x="9" width="3" height="10" fill="#2c4a78"/><rect x="21" width="3" height="10" fill="#0f2342"/></pattern></defs>';
    for (var i = 4; i >= 0; i--) {
      html += '<g class="sh" data-k="' + i + '"><path class="sh-edge" d="M80 0v9l220 95v-9zM520 0v9l-220 95v-9z"/><path class="sh-top" fill="' + fills[i] + '" d="M80 0 300 -95 520 0 300 95z"/></g>';
    }
    box.innerHTML = html + '</svg>';
    var gs = $$('.sh', box), set = function (p) { gs.forEach(function (g) { var k = +g.dataset.k; g.setAttribute('transform', 'translate(0 ' + f1(110 + k * (22 + 120 * p)) + ')'); }); };
    if (!hasGsap || RM) set(1);
    else { set(0); ScrollTrigger.create({ trigger: box, start: 'top 90%', end: 'top 45%', scrub: .6, onUpdate: function (s) { set(eio(s.progress)); } }); }
    var lis = $$('[data-link="sheets"] li');
    var mark = function (k) {
      box.classList.toggle('has-on', k != null);
      gs.forEach(function (g) { g.classList.toggle('on', g.dataset.k === String(k)); });
      lis.forEach(function (l) { l.classList.toggle('on', l.dataset.k === String(k)); });
    };
    lis.forEach(function (l) { l.addEventListener('pointerenter', function () { mark(l.dataset.k); }); l.addEventListener('pointerleave', function () { mark(null); }); });
    gs.forEach(function (g) { g.addEventListener('pointerenter', function () { mark(g.dataset.k); }); g.addEventListener('pointerleave', function () { mark(null); }); });
  }

  /* ---------- чертежи ---------- */
  function initDraw() {
    $$('.draw svg').forEach(function (svg) {
      var paths = $$('.bp path[pathLength]', svg);
      if (!paths.length || !hasGsap || RM) return;
      gsap.set(paths, { strokeDashoffset: 1 });
      gsap.to(paths, { strokeDashoffset: 0, duration: 1.4, stagger: .07, ease: 'power2.inOut', scrollTrigger: { trigger: svg, start: 'top 78%' } });
      var extra = $$('.bp-dim,.bp-flow,.vl-flow,.vl-gate,.vl-wheel', svg);
      if (extra.length) gsap.from(extra, { autoAlpha: 0, duration: .8, delay: 1.2, scrollTrigger: { trigger: svg, start: 'top 78%' } });
    });
    var list = $$('[data-link="fit"] li'), parts = $$('#fit .bp[data-part]'), idx = -1, hold = 0, vis = false;
    var mark = function (name) {
      parts.forEach(function (p) { p.classList.toggle('on', p.dataset.part === name); });
      list.forEach(function (l) { l.classList.toggle('on', l.dataset.part === name); });
    };
    list.forEach(function (l) {
      l.addEventListener('pointerenter', function () { hold = Date.now(); mark(l.dataset.part); });
      l.addEventListener('click', function () { hold = Date.now(); mark(l.dataset.part); });
    });
    parts.forEach(function (p) { p.addEventListener('pointerenter', function () { hold = Date.now(); mark(p.dataset.part); }); });
    var fit = $('#fit');
    if (fit && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { vis = en[0].isIntersecting; }, { threshold: .3 }).observe(fit);
      if (!RM) setInterval(function () { if (!vis || Date.now() - hold < 5000 || !list.length) return; idx = (idx + 1) % list.length; mark(list[idx].dataset.part); }, 1800);
    }
  }

  /* ---------- маршруты ---------- */
  function buildRoute() {
    var box = $('#route'); if (!box) return;
    var svg = $('.route-svg', box), html = '', i, hub = null, pts = [];
    for (i = 1; i < 11; i++) html += '<path class="gr" d="M' + i * 80 + ' 0V500"/>';
    for (i = 1; i < 6; i++) html += '<path class="gr" d="M0 ' + f1(i * 83.3) + 'H880"/>';
    $$('.route-c li', box).forEach(function (li) {
      var p = { x: parseFloat(li.style.getPropertyValue('--x')) * 8.8, y: parseFloat(li.style.getPropertyValue('--y')) * 5 };
      if (li.classList.contains('hub')) hub = p; else pts.push(p);
    });
    if (!hub) return;
    pts.forEach(function (p, n) {
      var mx = (hub.x + p.x) / 2, my = (hub.y + p.y) / 2, dx = p.x - hub.x, dy = p.y - hub.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
      var k = Math.min(70, len * .22) * (dx < 0 ? 1 : -1), cx = mx + dy / len * k, cy = my - dx / len * k - 10;
      var dp = 'M' + f1(hub.x) + ' ' + f1(hub.y) + 'Q' + f1(cx) + ' ' + f1(cy) + ' ' + f1(p.x) + ' ' + f1(p.y);
      html += '<path class="rt" pathLength="1" d="' + dp + '"/><path class="rd" d="' + dp + '"/>';
      if (!RM) html += '<circle class="tk" r="4"><animateMotion dur="' + f1(4 + len / 90) + 's" begin="' + f1(n * .7) + 's" repeatCount="indefinite" path="' + dp + '" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".4 0 .2 1"/></circle>';
    });
    svg.innerHTML = html;
    if (hasGsap && !RM) {
      gsap.from($$('.rt', svg), { strokeDashoffset: 1, duration: 1.6, stagger: .1, ease: 'power2.out', scrollTrigger: { trigger: box, start: 'top 75%' } });
      gsap.from($$('.rd,.tk', svg), { autoAlpha: 0, duration: .8, delay: 1.4, scrollTrigger: { trigger: box, start: 'top 75%' } });
      gsap.from($$('.route-c li', box), { autoAlpha: 0, duration: .6, stagger: .08, delay: .3, scrollTrigger: { trigger: box, start: 'top 75%' } });
    }
  }

  /* ---------- видео ---------- */
  function initVideo() {
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src) v.src = v.dataset.src;
          if (!RM) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) v.pause();
      });
    }, { threshold: .3 });
    $$('video[data-src]').forEach(function (v) { io.observe(v); });
  }
  /* ---------- галереи в плитах: миниатюры переключают главный кадр ---------- */
  function initGal() {
    $$('.pm-g').forEach(function (g) {
      var bs = $$('.pm-b', g), items = $$('.pm-s,.pm-cap', g), vis = false;
      var vids = function () {
        $$('video.pm-s', g).forEach(function (v) {
          if (vis && v.classList.contains('on')) {
            if (!v.src) v.src = v.dataset.gsrc;
            if (!RM) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
          } else if (!v.paused) v.pause();
        });
      };
      var show = function (k) {
        items.forEach(function (el) { el.classList.toggle('on', el.dataset.k === k); });
        bs.forEach(function (b) { var on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
        vids();
      };
      bs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.k); }); });
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { vis = en[0].isIntersecting; vids(); }, { threshold: .3 }).observe(g);
    });
  }
  /* ---------- обрезка по точке интереса: data-fc="x y" (доли кадра) держит главный объект в окне при любой пропорции ---------- */
  function fitFocus(m) {
    var f = (m.dataset.fc || '').split(' ').map(parseFloat), bw = m.clientWidth, bh = m.clientHeight;
    var nw = m.naturalWidth || m.videoWidth || +m.getAttribute('width'), nh = m.naturalHeight || m.videoHeight || +m.getAttribute('height');
    if (!bw || !bh || !nw || !nh || f.length < 2) return;
    var sc = Math.max(bw / nw, bh / nh), dw = nw * sc, dh = nh * sc;
    var ax = function (fr, d, b) { var o = d - b; return o < 1 ? 50 : clamp((fr * d - b / 2) / o) * 100; };
    m.style.objectPosition = f1(ax(f[0], dw, bw)) + '% ' + f1(ax(f[1], dh, bh)) + '%';
  }
  function initFocus() {
    var list = $$('[data-fc]'), q = false;
    var all = function () { q = false; list.forEach(fitFocus); };
    list.forEach(function (m) { fitFocus(m); m.addEventListener('load', function () { fitFocus(m); }); m.addEventListener('loadedmetadata', function () { fitFocus(m); }); });
    window.addEventListener('resize', function () { if (!q) { q = true; requestAnimationFrame(all); } });
    window.addEventListener('load', all);
  }

  /* ---------- просмотр фото и видео на весь экран ---------- */
  function initLightbox() {
    var dlg = d.createElement('dialog');
    dlg.className = 'lb';
    dlg.setAttribute('aria-label', 'Просмотр');
    dlg.innerHTML = '<div class="lb-st"></div><p class="lb-cap"></p><span class="lb-c"></span>' +
      '<button type="button" class="lb-b lb-x" aria-label="Закрыть"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      '<button type="button" class="lb-b lb-p" aria-label="Назад"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 4l-8 8 8 8"/></svg></button>' +
      '<button type="button" class="lb-b lb-n" aria-label="Вперёд"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 4l8 8-8 8"/></svg></button>';
    d.body.appendChild(dlg);
    var stg = $('.lb-st', dlg), cap = $('.lb-cap', dlg), cnt = $('.lb-c', dlg), bp = $('.lb-p', dlg), bn = $('.lb-n', dlg);
    var G = [], i = 0, zoom = false;

    function item(m, c) {
      var v = m.tagName === 'VIDEO';
      return { v: v, src: v ? (m.dataset.gsrc || m.dataset.src || m.currentSrc) : (m.currentSrc || m.src), poster: v ? m.poster : '', alt: m.alt || '', capEl: c };
    }
    function render() {
      var it = G[i]; zoom = false; stg.classList.remove('zoom');
      stg.innerHTML = '';
      var m;
      if (it.v) { m = d.createElement('video'); m.controls = true; m.playsInline = true; m.autoplay = true; m.poster = it.poster; m.src = it.src; }
      else { m = d.createElement('img'); m.src = it.src; m.alt = it.alt; m.decoding = 'async'; }
      m.className = 'lb-m'; stg.appendChild(m);
      var t = it.capEl ? it.capEl.textContent.trim() : it.alt;
      cap.textContent = t; cap.hidden = !t;
      cnt.textContent = G.length > 1 ? (i + 1) + ' / ' + G.length : '';
      bp.hidden = bn.hidden = G.length < 2;
    }
    function go(dir) { if (G.length < 2) return; i = (i + dir + G.length) % G.length; render(); }
    function open(group, k) {
      G = group; i = k || 0; render();
      $$('video').forEach(function (v) { if (!dlg.contains(v) && !v.paused) v.pause(); });
      if (lenis) lenis.stop();
      d.documentElement.classList.add('lb-open');
      dlg.showModal();
    }
    dlg.addEventListener('close', function () {
      stg.innerHTML = ''; if (lenis) lenis.start(); d.documentElement.classList.remove('lb-open');
      window.dispatchEvent(new Event('scroll'));
    });
    $('.lb-x', dlg).addEventListener('click', function () { dlg.close(); });
    bp.addEventListener('click', function () { go(-1); });
    bn.addEventListener('click', function () { go(1); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); });
    /* клик по пустому полю закрывает, по фото - приближает в точке нажатия, движение мыши ведёт кадр */
    stg.addEventListener('click', function (e) {
      var m = $('.lb-m', stg);
      if (e.target === stg) { dlg.close(); return; }
      if (!m || m.tagName !== 'IMG' || moved) return;
      zoom = !zoom; stg.classList.toggle('zoom', zoom);
      pan(e);
    });
    function pan(e) {
      var m = $('.lb-m', stg); if (!m) return;
      var r = m.getBoundingClientRect();
      if (!zoom) { m.style.transformOrigin = ''; return; }
      m.style.transformOrigin = f1(clamp((e.clientX - r.left) / r.width) * 100) + '% ' + f1(clamp((e.clientY - r.top) / r.height) * 100) + '%';
    }
    stg.addEventListener('mousemove', function (e) { if (zoom) pan(e); });
    /* свайп: листать, а в приближении - вести кадр пальцем */
    var sx = 0, sy = 0, moved = false;
    stg.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; moved = false; }, { passive: true });
    stg.addEventListener('touchmove', function (e) {
      if (zoom && e.touches.length === 1) { pan(e.touches[0]); moved = true; }
    }, { passive: true });
    stg.addEventListener('touchend', function (e) {
      if (zoom || e.touches.length) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { moved = true; go(dx < 0 ? 1 : -1); setTimeout(function () { moved = false; }, 300); }
    });

    function bind(box, getGroup) {
      box.classList.add('lbz');
      box.setAttribute('role', 'button'); box.setAttribute('tabindex', '0');
      box.setAttribute('aria-label', 'Открыть на весь экран');
      var run = function () { var g = getGroup(); if (g && g.list.length) open(g.list, g.k); };
      box.addEventListener('click', function (e) { if (e.target.closest('a,button')) return; run(); });
      box.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } });
    }
    /* галереи плит: группа - кадры плиты, без чертежа */
    $$('.pm-g').forEach(function (g) {
      var box = $('.rv-clip,.pm-st', g);
      bind(box, function () {
        var ms = $$('img.pm-s,video.pm-s', g), on = $('.pm-s.on', g), list = [], k = 0;
        ms.forEach(function (m) {
          if (m === on) k = list.length;
          list.push(item(m, $('.pm-cap[data-k="' + m.dataset.k + '"]', g)));
        });
        if (!on || on.classList.contains('draw')) return null;
        return { list: list, k: k };
      });
    });
    /* условия поставки и металлоконструкции: группа - все кадры блока */
    function blockGroup(cards, pick) {
      cards.forEach(function (c, n) {
        bind(c, function () { return { list: cards.map(pick), k: n }; });
      });
    }
    var tm = $$('.terms-media .ph');
    blockGroup(tm, function (c) { return item($('img,video', c), $('figcaption', c)); });
    var mk = $$('.mk-f--main,.mk-c');
    blockGroup(mk, function (c) { return item($('img,video', c), $('figcaption,span', c)); });
  }
  function initRail() {
    $$('.rail').forEach(function (r) {
      var t = $('.rail-t', r), p = $('.rail-b--p', r), n = $('.rail-b--n', r);
      var step = function () { var c = t.children[0]; return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(t).columnGap || 0) : 300; };
      var upd = function () {
        var max = t.scrollWidth - t.clientWidth;
        p.hidden = n.hidden = max < 4;
        p.disabled = t.scrollLeft < 4; n.disabled = t.scrollLeft > max - 4;
      };
      p.addEventListener('click', function () { t.scrollBy({ left: -step(), behavior: RM ? 'auto' : 'smooth' }); });
      n.addEventListener('click', function () { t.scrollBy({ left: step(), behavior: RM ? 'auto' : 'smooth' }); });
      t.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
    });
  }

  /* ---------- лазер ---------- */
  function initCut() {
    var path = $('#cutpath'), head = $('.cut-head'), box = $('.cut-draw');
    if (!path || !head) return;
    var all = $$('.cut-path', box), len = path.getTotalLength(), vis = false, t0 = 0;
    var place = function (e) { var pt = path.getPointAtLength(len * e); head.setAttribute('transform', 'translate(' + f1(pt.x) + ' ' + f1(pt.y) + ')'); all.forEach(function (p) { p.style.setProperty('--d', f1(1 - e) === 0 ? 0 : (1 - e).toFixed(3)); }); };
    if (RM) { place(1); return; }
    place(0);
    var tick = function (now) {
      if (!vis) return;
      if (!t0) t0 = now;
      var t = ((now - t0) % 7000) / 7000;
      place(eio(clamp(t / .78)));
      head.style.opacity = t > .82 ? Math.max(0, 1 - (t - .82) / .08) : 1;
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(function (en) { var was = vis; vis = en[0].isIntersecting; if (vis && !was) { t0 = 0; requestAnimationFrame(tick); } }, { threshold: .2 }).observe(box);
  }

  /* ---------- бегущие строки ---------- */
  function setupMq() {
    $$('.mq-t').forEach(function (t) {
      $$('[data-clone]', t).forEach(function (c) { c.remove(); });
      var orig = $$('li', t), w = 0;
      orig.forEach(function (li) { w += li.getBoundingClientRect().width; });
      if (!w) return;
      var copies = Math.max(2, Math.ceil(window.innerWidth * 2 / w) + 1), i;
      for (i = 1; i < copies; i++) orig.forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('data-clone', ''); c.setAttribute('aria-hidden', 'true'); t.appendChild(c); });
      t.style.setProperty('--w', f1(w) + 'px');
      t.style.setProperty('--dur', Math.round(w / 70) + 's');
    });
  }

  /* ---------- форма ---------- */
  function initForm() {
    var f = $('#form'); if (!f) return;
    var ok = $('.form-ok', f);
    $$('input,textarea', f).forEach(function (i) { i.addEventListener('input', function () { i.closest('.fld').classList.remove('err'); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null, v = {};
      $$('input,textarea', f).forEach(function (i) {
        var val = i.value.trim(), wrong = !val || (i.name === 'phone' && val.replace(/\D/g, '').length < 10);
        i.closest('.fld').classList.toggle('err', wrong); v[i.name] = val;
        if (wrong && !bad) bad = i;
      });
      if (bad) { bad.focus(); return; }
      var text = 'Здравствуйте! Заявка с сайта.\nИмя: ' + v.name + '\nТелефон: ' + v.phone + '\nЧто нужно: ' + v.what;
      ok.hidden = false;
      window.open('https://wa.me/77070190499?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }

  /* ---------- движение по скроллу ---------- */
  function initMotion() {
    if (!hasGsap || RM) { $$('.steps').forEach(function (s) { s.style.setProperty('--p', 1); $$('li', s).forEach(function (l) { l.classList.add('on'); }); }); return; }
    var E = 'power3.out';
    var fx = $$('.head h2,.head .lead,.plate h2,.plate .lead,.spec li,.parts li,.mat,.plate-cta,.cat-i,.acc-i,.terms-l>div,.num,.steps li,.formbox,.cont-r,.cont-b,.pin,.mk-txt,.mk-c,.rail-nav,.cut-txt>*,.terms-media .ph,.mq-row,.ftr-g');
    /* Появление: своя проверка видимости, а не ScrollTrigger.batch. Блок в экране - мягкий подъём на 14px,
       блок выше экрана (прыжок по якорю) - показать сразу. Стили после анимации не сбрасываются в CSS-состояние,
       поэтому текст не «падает» обратно вниз. */
    var pend = fx.slice(), swQ = false;
    gsap.set(fx, { opacity: 0, y: 14 });
    function sweep() {
      swQ = false; if (!pend.length) return;
      var vh = window.innerHeight, now = [], above = [];
      pend = pend.filter(function (el) {
        var r = el.getBoundingClientRect();
        if (!r.width && !r.height) return true;
        if (r.bottom < 0) { above.push(el); return false; }
        if (r.top < vh * .92) { now.push(el); return false; }
        return true;
      });
      if (above.length) gsap.set(above, { opacity: 1, y: 0, overwrite: true });
      if (now.length) gsap.to(now, { opacity: 1, y: 0, duration: .55, ease: 'power2.out', stagger: Math.min(.05, .35 / now.length), overwrite: true });
    }
    function qSweep() { if (!swQ) { swQ = true; requestAnimationFrame(sweep); } }
    window.addEventListener('scroll', qSweep, { passive: true });
    window.addEventListener('resize', qSweep);
    window.addEventListener('hashchange', qSweep);
    window.addEventListener('load', qSweep);
    d.addEventListener('langchange', qSweep);
    qSweep();

    $$('.extr').forEach(function (x) {
      gsap.fromTo($('.extr-bar', x), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: x, start: 'top 92%', end: 'top 45%', scrub: .6 } });
      gsap.from($('.extr-ic', x), { scale: 0, rotation: -90, duration: .8, ease: E, scrollTrigger: { trigger: x, start: 'top 92%' } });
    });
    $$('.plate-ghost').forEach(function (g) {
      gsap.fromTo(g, { yPercent: -18, rotation: -14 }, { yPercent: 18, rotation: 14, ease: 'none', scrollTrigger: { trigger: g.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.from('.paper', { y: 90, opacity: 0, rotation: 0, duration: 1.1, ease: E, stagger: .12, scrollTrigger: { trigger: '.papers', start: 'top 82%' } });
    var curve = $('.pp-c');
    if (curve) { var cl = curve.getTotalLength(); gsap.fromTo(curve, { strokeDasharray: cl, strokeDashoffset: cl }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', scrollTrigger: { trigger: '.papers', start: 'top 70%' } }); }

    $$('[data-count]').forEach(function (n) {
      var to = +n.dataset.count, o = { v: 0 };
      gsap.to(o, { v: to, duration: 1.6, ease: 'power2.out', scrollTrigger: { trigger: n, start: 'top 88%' }, onUpdate: function () { n.textContent = Math.round(o.v); } });
    });
    var steps = $('.steps');
    if (steps) {
      var lis = $$('li', steps);
      ScrollTrigger.create({ trigger: steps, start: 'top 78%', end: 'bottom 55%', scrub: .5, onUpdate: function (s) {
        steps.style.setProperty('--p', s.progress.toFixed(3));
        lis.forEach(function (l, i) { l.classList.toggle('on', s.progress >= i / lis.length - .01); });
      } });
    }
  }

  function introHero() {
    if (!hasGsap || RM) return;
    var h1 = $('.hero-h'), E = 'power4.out', lines = [h1];
    if (window.SplitText) {
      try {
        var sp = new SplitText(h1, { type: 'lines', linesClass: 'line' });
        lines = sp.lines.map(function (l) { var i = d.createElement('span'); i.style.display = 'block'; while (l.firstChild) i.appendChild(l.firstChild); l.appendChild(i); return i; });
      } catch (e) {}
    }
    gsap.from(lines, { yPercent: 110, duration: 1.2, ease: E, stagger: .1, delay: .1 });
    gsap.from('.kicker--hero,.hero-lead,.hero-btns,.hero-note', { y: 26, opacity: 0, duration: 1, ease: E, stagger: .09, delay: .35 });
    gsap.from('.hdr-in>*', { y: -20, opacity: 0, duration: .8, ease: E, stagger: .06, delay: .1, clearProps: 'all' });
  }

  /* ---------- запуск ---------- */
  function start() {
    initScene();
    /* текст героя показываем, когда шрифты уже на месте: иначе строки режутся по запасному шрифту
       и после подгрузки заголовок и лид прыгают вниз */
    var heroShown = false;
    function showHero() { if (heroShown) return; heroShown = true; root.classList.add('hero-on'); introHero(); }
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(showHero, showHero);
    setTimeout(showHero, 1500);
    buildSheets();
    initReveals();
    initDraw();
    buildRoute();
    initVideo();
    initRail();
    initGal();
    initFocus();
    initLightbox();
    initCut();
    initForm();
    initMotion();
    setupMq();
    d.addEventListener('langchange', function () { setupMq(); setActive(null, true); if (SC.mob) buildScene(); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { setupMq(); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
    window.addEventListener('load', function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); });
    if (location.hash.length > 1) setTimeout(function () { goTo(location.hash); }, 400);
  }
  langReady.then(start, start);
})();
