/* Mind Curator Studio — app engine (own code). Router, loader, step pages, scroll, overlays. */
(function () {
  var MC = window.MC, W = MC.World, C = MC.CONFIG, S = MC.STEPS, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var state = { entered: false, step: -1, story: null, lenis: null, carTimer: 0, heroImg: [], busy: false, navLock: false };
  var asset = MC.asset = function (p) { return (MC.INLINE && MC.INLINE[p]) || p; };
  var wa = function (t) { return 'https://wa.me/' + C.WHATSAPP + '?text=' + encodeURIComponent(t); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var bg = function (u) { return u ? 'background-image:url(&quot;' + u + '&quot;)' : ''; };
  var work = function (i) { return (MC.WORK || []).slice(i * 5, i * 5 + 5); };
  if (reduce) document.documentElement.classList.add('no-motion');
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- stamps (collectibles) ---------- */
  var stamps = (function () { try { return JSON.parse(localStorage.getItem('mc_stamps') || '[]'); } catch (e) { return []; } })();
  function saveStamps() { try { localStorage.setItem('mc_stamps', JSON.stringify(stamps)); } catch (e) {} }
  function award(i) {
    if (stamps.indexOf(i) >= 0) return; stamps.push(i); saveStamps(); paintStamps();
    var t = $('#toast'); $('#toastT').textContent = S[i].name; t.hidden = false; requestAnimationFrame(function () { t.classList.add('is-in'); });
    setTimeout(function () { t.classList.remove('is-in'); setTimeout(function () { t.hidden = true; }, 600); }, 3200);
  }
  var BC = ['#2F7F7A', '#E39A3B', '#B8553A', '#3C6E9E', '#7FA35B', '#C9A227', '#8B5E83', '#4E8F8B'];
  function paintStamps() {
    var n = stamps.length; $('#stampCount').textContent = n + '/8'; $('#stampBig').textContent = n + '/8';
    $('#stampArc').setAttribute('stroke-dashoffset', String(327 - 327 * n / 8));
    $('#stampsRow').innerHTML = S.map(function (s, i) { return '<li class="' + (stamps.indexOf(i) >= 0 ? 'is-got' : '') + '">' + esc(s.name.toUpperCase()) + '</li>'; }).join('');
    $('#stampsBadges').innerHTML = S.map(function (s, i) { return '<span class="badge ' + (stamps.indexOf(i) >= 0 ? 'is-got' : '') + '" style="--c:' + BC[i] + ';--r:' + ((i % 3) - 1) * 5 + 'deg" title="' + esc(s.full) + '">' + (i + 1) + '</span>'; }).join('');
  }

  /* ---------- loader: real progress over fonts, world stages, renders and images ---------- */
  var total = 5 + 6 + 8 + 8, done = 0, shown = 0, loaderDone = false;
  function tick() { done++; }
  function loaderLoop() {
    if (loaderDone) return; var target = Math.min(100, Math.round(done / total * 100));
    if (shown < target) shown += Math.max(1, Math.round((target - shown) * 0.2));
    $('#loaderPct').textContent = shown; $('#loaderDot').style.left = shown + '%';
    if (shown >= 100) return finishLoader(); requestAnimationFrame(loaderLoop);
  }
  var factI = 0, factTimer;
  function rotateFact() { var el = $('#loaderFact'); el.style.opacity = 0; setTimeout(function () { el.textContent = MC.FACTS[factI++ % MC.FACTS.length]; el.style.opacity = 1; }, 280); }
  function finishLoader() {
    if (loaderDone) return; loaderDone = true; clearInterval(factTimer); $('#loaderPct').textContent = 100; $('#loaderDot').style.left = '100%';
    document.body.classList.remove('is-loading'); route(true);
    setTimeout(function () { $('#loader').classList.add('is-out'); setTimeout(function () { $('#loader').hidden = true; }, 700); }, 250);
  }
  function boot() {
    rotateFact(); factTimer = setInterval(rotateFact, 2600); requestAnimationFrame(loaderLoop);
    setTimeout(function () { if (!loaderDone) { done = total; shown = 100; finishLoader(); } }, 14000); // failsafe
    var fonts = ['400 1em Anton', '400 1em Yellowtail', '400 1em "DM Sans"', '500 1em "DM Sans"', '700 1em "DM Sans"'];
    var fp = fonts.map(function (f) { var p = (document.fonts && document.fonts.load) ? document.fonts.load(f) : Promise.resolve(); return p.then(tick, tick); });
    var timeout = new Promise(function (r) { setTimeout(r, 3500); });
    Promise.race([Promise.all(fp), timeout]).then(function () {
      requestAnimationFrame(function () { setTimeout(buildWorld, 30); });
    });
    S.forEach(function (s, i) { var w0 = work(i)[0]; if (!w0) return tick(); var im = new Image(); im.onload = im.onerror = tick; im.src = asset(w0.img); });
  }
  function buildWorld() {
    try { W.build($('#world'), tick); } catch (e) { MC.noGL = true; done = Math.max(done, 5 + 6); if (window.console) console.warn('3D map unavailable: ' + e.message); }
    var i = 0;
    (function snap() {
      if (i >= 8) { if (!MC.noGL) W.setHub(); return; }
      if (!MC.noGL) { try { state.heroImg[i] = W.snapshot(i, 1280, 720); } catch (e) { state.heroImg[i] = ''; } } tick(); i++; setTimeout(snap, 16);
    })();
  }

  /* ---------- routing (hash; works from file:// and any sub-path) ---------- */
  function parse() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
    if (h[0] === 'step') { var i = S.findIndex(function (s) { return s.slug === h[1]; }); if (i >= 0) return { view: 'step', step: i, story: h[2] || null }; }
    if (h[0] === 'map') { var j = S.findIndex(function (s) { return s.slug === h[1]; }); return { view: 'hub', focus: j >= 0 ? j : null, skipGate: true }; }
    return { view: 'hub', focus: null };
  }
  function route(first) {
    var r = parse(); closeDialogs();
    if (r.view === 'step') {
      state.entered = true;
      if (state.step !== r.step) showStep(r.step);
      if (r.story) openStory(r.step, r.story); else closeStory();
    } else { closeStory(true); showHub(r.focus, r.skipGate); }
  }
  window.addEventListener('hashchange', function () { if (!state.navLock) route(); });
  /* go(): covered navigation with the "HEADING TO" screen */
  function go(hash, label) {
    if (state.busy) return; state.busy = true;
    var t = $('#trans'), n = { v: 0 }; $('#transT').textContent = label; $('#transN').textContent = '0'; t.hidden = false;
    document.documentElement.classList.add('is-locked'); if (state.lenis) state.lenis.stop(); gsap.set('#transLine', { scaleX: 0 }); requestAnimationFrame(function () { t.classList.add('is-in'); });
    var dur = reduce ? 0.5 : 1.7;
    gsap.to(n, { v: 100, duration: dur, ease: 'power1.inOut', onUpdate: function () { $('#transN').textContent = Math.round(n.v); } });
    gsap.to('#transLine', { scaleX: 1, duration: dur, ease: 'power1.inOut' });
    setTimeout(function () { state.navLock = true; location.hash = hash; route(); setTimeout(function () { state.navLock = false; }, 60); }, 420);
    setTimeout(function () { t.classList.remove('is-in'); setTimeout(function () { t.hidden = true; state.busy = false; if ($('#story').hidden) { if (state.step >= 0 && /^#\/step\/[^\/]+$/.test(hash)) toTop(); document.documentElement.classList.remove('is-locked'); if (state.lenis) state.lenis.start(); } }, 380); }, dur * 1000 + 150);
  }
  MC.go = go; MC.state = state;

  /* ---------- hub ---------- */
  function showHub(focus, skipGate) {
    teardownStep(); state.step = -1;
    document.body.classList.add('is-hub'); document.body.classList.remove('is-step');
    $('#page').hidden = true; $('#explore').hidden = true; window.scrollTo(0, 0);
    if (!MC.noGL) W.setHub(focus);
    var gate = $('#gate'), hub = $('#hub');
    if (!state.entered && !skipGate) { gate.hidden = false; gate.classList.remove('is-out'); hub.hidden = true; }
    else { state.entered = true; gate.hidden = true; hub.hidden = false; if (MC.noGL) openSteps(); }
  }
  function enter(openList) {
    state.entered = true; var gate = $('#gate'); gate.classList.add('is-out'); setTimeout(function () { gate.hidden = true; }, 750);
    $('#hub').hidden = false; if (!reduce) gsap.from('#hub .top > *, #hub .legend, #hub .hint', { y: -18, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'expo.out', clearProps: 'all' });
    if (!MC.noGL) { W.hubState.tdist = W.fitDist(); W.hubState.dist = W.hubState.tdist * 1.45; }
    if (openList || MC.noGL) openSteps();
  }
  W.onPin = function (i) { go('#/step/' + S[i].slug, S[i].name); };

  /* ---------- dialogs ---------- */
  function openDlg(el) { el.hidden = false; document.documentElement.classList.add('is-locked'); if (state.lenis) state.lenis.stop(); requestAnimationFrame(function () { el.classList.add('is-in'); }); var x = $('.x', el); if (x) x.focus({ preventScroll: true }); }
  function closeDlg(el) { if (el.hidden) return; el.classList.remove('is-in'); setTimeout(function () { el.hidden = true; }, 360); if ($('#story').hidden) { document.documentElement.classList.remove('is-locked'); if (state.lenis) state.lenis.start(); } }
  function closeDialogs() { closeDlg($('#dlgSteps')); closeDlg($('#dlgStamps')); $('#vehicle').hidden = true; }
  function stepsList(tab) {
    var cur = state.step, html;
    if (tab === 'papers') html = MC.DOCS.map(function (d) { var s = S.find(function (x) { return x.slug === d.step; }); return '<li><button type="button" data-go="' + d.step + '"><small>DOCUMENT ' + d.n + ' OF 4 · STEP: ' + esc(s.name.toUpperCase()) + '</small>' + esc(d.name) + '</button></li>'; }).join('');
    else html = S.map(function (s, i) { return '<li><button type="button" data-go="' + s.slug + '" class="' + (i === cur ? 'is-cur' : stamps.indexOf(i) >= 0 ? 'is-seen' : '') + '">' + esc(s.name) + '</button></li>'; }).join('');
    $('#dlgStepsList').innerHTML = html; $('#dlgStepsH').textContent = tab === 'papers' ? 'Papers' : 'Steps';
    $$('#dlgSteps [data-tab]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.tab === tab); });
    $('#dlgStepsList').classList.toggle('is-papers', tab === 'papers');
  }
  function openSteps() { stepsList('steps'); var im = state.heroImg[Math.max(0, state.step)] || ''; $('#dlgStepsBg').style.backgroundImage = im ? 'url("' + im + '")' : ''; openDlg($('#dlgSteps')); }
  function bindUI() {
    $('#gateStart').addEventListener('click', function () { enter(false); });
    $('#gateSteps').addEventListener('click', function () { enter(true); });
    $('#btnSteps').addEventListener('click', openSteps);
    $('#btnMap').addEventListener('click', function () { if (!MC.noGL) { W.hubState.ttx = 0; W.hubState.ttz = 4; W.hubState.tdist = W.fitDist(); } });
    $('#btnStamps').addEventListener('click', function () { paintStamps(); openDlg($('#dlgStamps')); });
    $('#btnVehicle').addEventListener('click', function () { var v = $('#vehicle'); v.hidden = !v.hidden; paintVeh(); });
    $('#vehClose').addEventListener('click', function () { $('#vehicle').hidden = true; });
    $$('#vehicle [data-v]').forEach(function (b) { b.addEventListener('click', function () { W.setVehicle && !MC.noGL && W.setVehicle(b.dataset.v); try { localStorage.setItem('mc_vehicle', b.dataset.v); } catch (e) {} W.vehicle = b.dataset.v; paintVeh(); setTimeout(function () { $('#vehicle').hidden = true; }, 220); }); });
    $('#legendToggle').addEventListener('click', function () { var l = $('#legend'), shut = l.classList.toggle('is-shut'); this.setAttribute('aria-expanded', String(!shut)); });
    if (window.innerWidth < 768) { $('#legend').classList.add('is-shut'); $('#legendToggle').setAttribute('aria-expanded', 'false'); }
    $$('[data-close]').forEach(function (b) { b.addEventListener('click', function () { closeDlg(b.closest('.dlg')); }); });
    $$('#dlgSteps [data-tab]').forEach(function (b) { b.addEventListener('click', function () { stepsList(b.dataset.tab); }); });
    $('#dlgStepsList').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (!b) return; var s = S.find(function (x) { return x.slug === b.dataset.go; }); closeDialogs(); go('#/step/' + s.slug, s.name); });
    $('#fWa').href = wa('Hi Mind Curator Studio, I would like a free sample homepage.'); $('#fMail').href = 'mailto:' + C.EMAIL; $('#fIg').href = 'https://www.instagram.com/' + C.INSTAGRAM + '/';
    $('#stampsCta').href = wa('Hi Mind Curator Studio, I would like a free sample homepage.');
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (!$('#dlgSteps').hidden || !$('#dlgStamps').hidden || !$('#vehicle').hidden) return closeDialogs(); if (!$('#story').hidden) location.hash = '#/step/' + S[state.step].slug; }
      if (!$('#story').hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) storyStep(e.key === 'ArrowRight' ? 1 : -1);
    });
    try { var v = localStorage.getItem('mc_vehicle'); if (v) W.vehicle = v; } catch (e) {}
    paintStamps();
  }
  function paintVeh() { $$('#vehicle [data-v]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.v === W.vehicle); b.setAttribute('aria-pressed', String(b.dataset.v === W.vehicle)); }); }

  /* ---------- step page ---------- */
  var CUT = [
    '<svg viewBox="0 0 200 200"><path d="M20 30h160v100H90l-40 40v-40H20z" fill="#2B2118"/><circle cx="65" cy="80" r="10" fill="#FFC72C"/><circle cx="100" cy="80" r="10" fill="#FFC72C"/><circle cx="135" cy="80" r="10" fill="#FFC72C"/></svg>',
    '<svg viewBox="0 0 200 200"><rect x="14" y="30" width="172" height="130" rx="14" fill="#2B2118"/><rect x="14" y="30" width="172" height="26" rx="12" fill="#FFC72C"/><rect x="32" y="72" width="80" height="16" rx="4" fill="#F5EEDC"/><rect x="32" y="98" width="136" height="44" rx="6" fill="#D43D2A"/></svg>',
    '<svg viewBox="0 0 200 200"><path d="M40 14h90l36 36v136H40z" fill="#F5EEDC" stroke="#2B2118" stroke-width="8"/><path d="M62 70h76M62 96h76M62 122h44" stroke="#2B2118" stroke-width="8"/><path d="M96 158c14-22 22 14 34-6s18 6 26-2" stroke="#D43D2A" stroke-width="7" fill="none"/></svg>',
    '<svg viewBox="0 0 200 200"><rect x="56" y="10" width="88" height="180" rx="16" fill="#2B2118"/><rect x="66" y="30" width="68" height="128" rx="4" fill="#FFC72C"/><rect x="74" y="42" width="52" height="30" rx="4" fill="#0F4C4A"/><rect x="74" y="82" width="52" height="8" fill="#2B2118"/><rect x="74" y="98" width="34" height="8" fill="#2B2118"/><circle cx="100" cy="173" r="7" fill="#F5EEDC"/></svg>',
    '<svg viewBox="0 0 200 200"><path d="M100 8l24 18 30-2 8 30 24 18-12 28 12 28-24 18-8 30-30-2-24 18-24-18-30 2-8-30-24-18 12-28-12-28 24-18 8-30 30 2z" fill="#FFC72C"/><path d="M62 102l26 26 50-56" stroke="#2B2118" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '<svg viewBox="0 0 200 200"><path d="M100 6c34 26 44 70 36 118H64C56 76 66 32 100 6z" fill="#F5EEDC" stroke="#2B2118" stroke-width="8"/><circle cx="100" cy="70" r="16" fill="#0F4C4A" stroke="#2B2118" stroke-width="6"/><path d="M64 110l-30 40h34zM136 110l30 40h-34z" fill="#D43D2A"/><path d="M84 132h32l-16 60z" fill="#FFC72C"/></svg>',
    '<svg viewBox="0 0 200 200"><circle cx="62" cy="100" r="44" fill="none" stroke="#C9A227" stroke-width="22"/><path d="M104 100h84M150 100v34M176 100v26" stroke="#C9A227" stroke-width="22" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 200 200"><path d="M150 20a44 44 0 00-52 58L24 152a16 16 0 0024 24l74-74a44 44 0 0058-52l-28 28-24-6-6-24z" fill="#2B2118"/><circle cx="38" cy="162" r="7" fill="#FFC72C"/></svg>'
  ];
  function wavePath(n, w, h) { var d = 'M' + (w * 0.15) + ' 0', seg = h / n; for (var i = 0; i < n; i++) { var x1 = i % 2 ? w * 0.1 : w * 0.9, y0 = i * seg; d += ' C' + x1 + ' ' + (y0 + seg * 0.35) + ',' + x1 + ' ' + (y0 + seg * 0.65) + ',' + (w * 0.5) + ' ' + (y0 + seg); } return d; }
  function stepHTML(i) {
    var s = S[i], ws = work(i), img = state.heroImg[i] || '', nxt = i < 7 ? S[i + 1] : null, prv = i > 0 ? S[i - 1] : null, nimg = nxt ? (state.heroImg[i + 1] || '') : (state.heroImg[0] || '');
    var hasP = !!s.papers, navStops = ['WELCOME', 'WORK', 'PACKAGES'].concat(hasP ? ['PAPERS'] : []);
    var pct = Math.round((i + 1) / 8 * 100);
    var lines = s.headline.map(function (l, k) {
      var im = function (j, r) { return ws[j] ? '<i class="im" style="--r:' + r + 'deg;' + bg(asset(ws[j].img)) + '"></i>' : ''; };
      return '<span class="ln">' + (k === 1 ? im(1, 5) : '') + '<span>' + esc(l) + '</span>' + (k === 0 ? im(0, -4) : k === 2 ? im(2, 3) : '') + '</span>';
    }).join('');
    var cards = MC.PACKAGES.map(function (p) {
      return '<article class="card rv"><div class="card__top"><b>' + p.glyph + '</b><span>' + esc(p.items[p.id === 'basic' ? 1 : 0].toUpperCase()) + '</span></div><div class="card__body"><h3>' + esc(p.name) + '</h3><ul>' + p.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        (C.SHOW_PRICES ? '<p class="card__price">' + p.inr + '<small>/ ' + p.usd + '</small></p>' : '') +
        '<a class="pill pill--y" target="_blank" rel="noopener" href="' + wa('Hi Mind Curator Studio, I am interested in the ' + p.name + ' package.') + '">ASK ON WHATSAPP</a></div></article>';
    }).join('');
    var slides = ws.map(function (w, k) {
      return '<article class="slide' + (k === 0 ? ' is-on' : '') + '" data-k="' + k + '"><div class="slide__ph" style="' + bg(asset(w.img)) + '" role="img" aria-label="Screenshot of ' + esc(w.title) + '"></div><div><p class="slide__badge"><b>' + (i * 5 + k + 1) + '</b>LIVE SITE ' + pad2(i * 5 + k + 1) + '</p><h3>' + esc(w.title) + '</h3><p>' + esc(w.line) + '</p><a class="pill pill--y" href="#/step/' + s.slug + '/' + w.repo + '">SEE THE SITE</a></div></article>';
    }).join('');
    var dots = ws.map(function (w, k) { return '<button type="button" data-k="' + k + '" class="' + (k === 0 ? 'is-on' : '') + '" style="' + bg(asset(w.img)) + '" aria-label="Site ' + (k + 1) + ': ' + esc(w.title) + '"></button>'; }).join('');
    var papers = hasP ? '<section class="sec papers topo" id="s-papers"><p class="lab rv"><span class="script">' + esc(s.papersTitle) + '</span><b>Step ' + (i + 1) + ' · ' + esc(s.full) + '</b></p><div class="papers__list">' + s.papers.map(function (p, k) { return '<article class="paper rv"><div class="paper__art"><b>' + (k + 1) + '</b></div><div><span class="script">' + esc(s.papersLabel) + '</span><h3>' + esc(p.name) + '</h3><p>' + esc(p.text) + '</p></div></article>'; }).join('') + '</div></section>' : '';
    return '' +
    '<a class="snav__home" href="#/map/' + s.slug + '"><svg class="shield" viewBox="0 0 40 44"><path d="M20 2l16 5v15c0 10-7 17-16 20C11 39 4 32 4 22V7z" fill="#F5EEDC"/><text x="20" y="27" text-anchor="middle" font-size="15" font-family="Anton,Impact,sans-serif" fill="#0F4C4A">MC</text></svg><span>MIND CURATOR</span></a>' +
    '<nav class="snav" id="snav" aria-label="Step sections"><a class="snav__id" href="#/map/' + s.slug + '"><i style="' + bg(img) + '"></i><span>EXPLORING<b>' + esc(s.name) + '</b></span></a><div class="snav__prog"><i id="snavFill"></i>' + navStops.map(function (n, k) { return '<button type="button" data-sec="' + n.toLowerCase() + '"' + (k === 0 ? ' class="is-on"' : '') + '>' + n + '</button>'; }).join('') + '</div><a class="snav__cta" target="_blank" rel="noopener" href="' + wa('Hi Mind Curator Studio, I would like a free sample homepage.') + '">FREE SAMPLE ↗</a><i class="snav__bar" id="snavBar"></i></nav>' +
    '<section class="hero" id="s-hero"><div class="hero__bg" style="' + bg(img) + '"></div><p class="hero__step">STEP ' + (i + 1) + ' OF 8</p><p class="hero__nick"><span class="script">The</span>' + esc(s.nick) + '</p><h1 class="hero__name">' + esc(s.name) + '</h1>' +
      '<p class="hero__pn">' + (prv ? '<a href="#/step/' + prv.slug + '" data-head="' + esc(prv.name) + '">PREV. STEP</a>' : '<span></span>') + (nxt ? '<a href="#/step/' + nxt.slug + '" data-head="' + esc(nxt.name) + '">NEXT. STEP</a>' : '<span></span>') + '</p><p class="hero__cue">SCROLL TO EXPLORE<i></i></p></section>' +
    '<section class="sec welcome topo" id="s-welcome"><div class="welcome__cut welcome__cut--a">' + CUT[i] + '</div><div class="welcome__cut welcome__cut--b">' + CUT[i] + '</div>' +
      (ws[3] ? '<i class="welcome__ph" style="--r:-7deg;left:4%;bottom:14%;' + bg(asset(ws[3].img)) + '"></i>' : '') + (ws[4] ? '<i class="welcome__ph" style="--r:6deg;right:5%;top:10%;' + bg(asset(ws[4].img)) + '"></i>' : '') +
      '<h2 class="welcome__h">' + lines + '</h2><p class="welcome__lab">WELCOME<span class="script">to</span><b>' + esc(s.full) + '</b></p></section>' +
    '<section class="sec about topo" id="s-about"><ul class="about__stops">' + s.stops.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<div class="about__map"><p class="about__start"><span class="script">Start</span>' + esc(s.stops[0].toUpperCase()) + '</p><svg viewBox="0 0 400 520" preserveAspectRatio="none" aria-hidden="true"><path d="' + wavePath(4, 400, 520) + '" fill="none" stroke="rgba(245,238,220,.22)" stroke-width="6" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path id="routeLine" d="' + wavePath(4, 400, 520) + '" fill="none" stroke="#FFC72C" stroke-width="6" stroke-linecap="round" vector-effect="non-scaling-stroke" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="1000"/><circle cx="60" cy="0" r="12" fill="none" stroke="#C9A227" stroke-width="5" vector-effect="non-scaling-stroke"/></svg><p class="about__count"><span id="routeCount" data-to="' + pct + '">0</span>%<small>OF THE ROAD<br>TO YOUR WEBSITE</small></p></div>' +
      '<div class="about__txt"><p class="lab rv"><span class="script">About</span><b>Step ' + (i + 1) + ' of 8</b></p><h2 class="rv">' + esc(s.aboutHead) + '</h2>' + s.about.map(function (p) { return '<p class="rv">' + esc(p) + '</p>'; }).join('') + '</div></section>' +
    '<section class="sec stories" id="s-work"><div class="stories__head"><h2 class="rv"><span class="script">Live</span>websites</h2><p class="rv">' + esc(s.storiesIntro) + '</p></div><div class="car" id="car">' + slides + '</div>' +
      '<div class="tl"><button type="button" class="tl__arrow" id="carPrev" aria-label="Previous site"><span>←</span></button><div class="tl__track"><svg viewBox="0 0 600 84" preserveAspectRatio="none" aria-hidden="true"><path d="M0 42 C75 0,75 0,150 42 S225 84,300 42 S375 0,450 42 S525 84,600 42" fill="none" stroke="#FFC72C" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><div class="tl__dots" id="carDots">' + dots + '</div></div><button type="button" class="tl__arrow" id="carNext" aria-label="Next site"><span>→</span></button></div></section>' +
    '<section class="sec deals topo--dark" id="s-packages"><p class="lab rv"><span class="script">Build</span><b>with Mind Curator Studio</b></p><h2 class="rv">Pick your package</h2><p class="deals__copy rv">Three packages, each custom-made for the business. The free sample homepage comes first, whichever you pick.</p><div class="cards">' + cards + '</div><p class="deals__note rv">The domain is registered in your name, at actual cost. The optional care plan is separate from the build price and is quoted for each client.</p></section>' +
    papers +
    '<section class="drive" id="s-drive" aria-label="3D drive to the next stop"><div class="drive__pin"><p class="drive__lab">ON THE ROAD<b>' + esc(s.name) + ' → ' + esc(nxt ? nxt.name : 'Finish') + '</b></p><p class="drive__prog" id="driveProg"><span>' + esc(s.name.toUpperCase()) + '</span><i></i><span>' + esc((nxt ? nxt.name : 'Finish').toUpperCase()) + '</span></p></div></section>' +
    '<section class="teaser" id="s-teaser"><div class="hero__bg" style="' + bg(nimg) + '"></div>' + (nxt ? '<p class="hero__step">STEP ' + (i + 2) + ' OF 8</p><p class="hero__nick"><span class="script">The</span>' + esc(nxt.nick) + '</p><h2 class="hero__name">' + esc(nxt.name) + '</h2>' : '<p class="hero__step">THE ROAD ENDS HERE</p><p class="hero__nick"><span class="script">Your</span>website is yours</p><h2 class="hero__name">Start</h2><p style="margin-top:22px"><a class="pill pill--y" target="_blank" rel="noopener" href="' + wa('Hi Mind Curator Studio, I would like a free sample homepage.') + '">GET A FREE SAMPLE ON WHATSAPP</a></p><p style="margin-top:16px;font-size:14px"><a href="mailto:' + C.EMAIL + '" style="text-decoration:underline">' + C.EMAIL + '</a> · <a href="tel:+' + C.WHATSAPP + '" style="text-decoration:underline">' + C.PHONE_LABEL + '</a> · <a target="_blank" rel="noopener" href="https://www.instagram.com/' + C.INSTAGRAM + '/" style="text-decoration:underline">@' + C.INSTAGRAM + '</a></p>') + '</section>' +
    '<div class="teaser__tail" id="s-tail"><p>KEEP SCROLLING · ' + (nxt ? 'HEADING TO ' + esc(nxt.name.toUpperCase()) : 'HEADING HOME') + '<i id="tailBar"></i></p></div>';
  }

  function teardownStep() {
    clearInterval(state.carTimer); ScrollTrigger.getAll().forEach(function (t) { t.kill(); });
    if (state.lenis) { state.lenis.destroy(); state.lenis = null; gsap.ticker.remove(lenisRaf); }
    $('#page').innerHTML = '';
  }
  function lenisRaf(t) { if (state.lenis) state.lenis.raf(t * 1000); }
  function scrollToY(y) { if (state.lenis) state.lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); }

  function toTop() { try { ScrollTrigger.clearScrollMemory(); } catch (e) {} document.documentElement.scrollTop = 0; document.body.scrollTop = 0; window.scrollTo(0, 0); if (state.lenis) { try { state.lenis.scrollTo(0, { immediate: true, force: true }); } catch (e) {} } }
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  function showStep(i) {
    teardownStep(); state.step = i; var s = S[i], page = $('#page');
    document.body.classList.remove('is-hub'); document.body.classList.add('is-step');
    $('#gate').hidden = true; $('#hub').hidden = true; page.hidden = false; page.innerHTML = stepHTML(i); toTop();
    var ex = $('#explore'); ex.hidden = false; ex.href = '#/map/' + s.slug; $('#exploreThumb').style.backgroundImage = state.heroImg[i] ? 'url("' + state.heroImg[i] + '")' : '';
    if (!MC.noGL) { W.setDrive(i); W.setProgress(0); W.setActive(false); W.setVehicle(W.vehicle); }
    if (fine && !reduce && window.Lenis) { state.lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 }); state.lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(lenisRaf); }
    award(i);

    // navigation links that should use the "HEADING TO" screen
    $$('[data-head]', page).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); go(a.getAttribute('href'), a.dataset.head); }); });
    $$('.snav__home, .snav__id', page).concat([ex]).forEach(function (a) { a.onclick = function (e) { e.preventDefault(); go('#/map/' + s.slug, 'the map'); }; });
    $$('.snav__prog button', page).forEach(function (b) { b.addEventListener('click', function () { var el = $('#s-' + b.dataset.sec); if (el) scrollToY(el.getBoundingClientRect().top + window.pageYOffset - (b.dataset.sec === 'welcome' ? 0 : 60)); }); });

    // sticky nav + progress
    var snav = $('#snav'), secs = $$('.snav__prog button', page).map(function (b) { return { b: b, el: $('#s-' + b.dataset.sec) }; });
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (st) {
      snav.classList.toggle('is-in', st.scroll() > window.innerHeight * 0.7);
      gsap.set('#snavBar', { scaleX: st.progress }); gsap.set('#snavFill', { scaleX: st.progress });
      var y = st.scroll() + window.innerHeight * 0.5, on = 0; secs.forEach(function (o, k) { if (o.el && o.el.offsetTop <= y) on = k; }); secs.forEach(function (o, k) { o.b.classList.toggle('is-on', k === on); });
    } });
    if (!reduce) {
      // hero leaves: scale + dim
      gsap.to('#s-hero .hero__bg', { yPercent: 14, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '#s-hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.from('#s-hero .hero__step, #s-hero .hero__nick, #s-hero .hero__name', { yPercent: 40, opacity: 0, duration: 1.1, stagger: 0.09, ease: 'expo.out', delay: 0.25 });
      // welcome parallax: headline, cut-outs and photos at different rates
      var wt = { trigger: '#s-welcome', start: 'top bottom', end: 'bottom top', scrub: true };
      gsap.fromTo('.welcome__cut--a', { yPercent: 40, rotate: -14 }, { yPercent: -60, rotate: 8, ease: 'none', scrollTrigger: wt });
      gsap.fromTo('.welcome__cut--b', { yPercent: 70, rotate: 16 }, { yPercent: -40, rotate: -6, ease: 'none', scrollTrigger: wt });
      gsap.fromTo('.welcome__ph', { yPercent: 60 }, { yPercent: -90, ease: 'none', scrollTrigger: wt });
      gsap.fromTo('.welcome__h .ln', { xPercent: function (k) { return k % 2 ? 6 : -6; } }, { xPercent: function (k) { return k % 2 ? -6 : 6; }, ease: 'none', scrollTrigger: wt });
      gsap.from('.welcome__h .ln', { yPercent: 60, opacity: 0, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.welcome__h', start: 'top 85%' } });
      ScrollTrigger.batch('.rv', { start: 'top 88%', once: true, onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, ease: 'expo.out' }); } });
    }
    // about: route line + counter + stops, scrubbed to scroll
    var line = $('#routeLine'), cnt = $('#routeCount'), to = +cnt.dataset.to, lis = $$('.about__stops li', page);
    ScrollTrigger.create({ trigger: '#s-about', start: 'top 75%', end: 'bottom 70%', onUpdate: function (st) { paintAbout(st.progress); }, onRefresh: function (st) { paintAbout(st.progress); } });
    function paintAbout(p) { line.setAttribute('stroke-dashoffset', String(1000 - 1000 * p)); cnt.textContent = Math.round(to * p); var on = Math.min(lis.length - 1, Math.floor(p * lis.length)); lis.forEach(function (li, k) { li.classList.toggle('is-on', p > 0.01 && k <= on); }); }
    // carousel
    var slides = $$('.slide', page), dots = $$('#carDots button', page), cur = 0;
    function show(k) { k = (k + slides.length) % slides.length; slides.forEach(function (sl, j) { sl.classList.toggle('is-on', j === k); sl.classList.toggle('is-prev', j === cur && j !== k); }); dots.forEach(function (d, j) { d.classList.toggle('is-on', j === k); }); cur = k; }
    function auto() { clearInterval(state.carTimer); if (slides.length > 1 && !reduce) state.carTimer = setInterval(function () { if ($('#story').hidden && !document.hidden) show(cur + 1); }, 7000); }
    if (slides.length) { $('#carPrev').addEventListener('click', function () { show(cur - 1); auto(); }); $('#carNext').addEventListener('click', function () { show(cur + 1); auto(); }); dots.forEach(function (d) { d.addEventListener('click', function () { show(+d.dataset.k); auto(); }); }); auto(); }
    // pinned 3D drive
    var prog = $('#driveProg');
    ScrollTrigger.create({ trigger: '#s-drive', start: 'top bottom', end: 'bottom top', onToggle: function (st) { if (!MC.noGL) W.setActive(st.isActive); } });
    ScrollTrigger.create({ trigger: '#s-drive', start: 'top top', end: 'bottom bottom', onUpdate: function (st) { if (!MC.noGL) W.setProgress(st.progress); prog.style.setProperty('--p', st.progress.toFixed(4)); } });
    // tail: scroll past the teaser to move on
    var fired = false, armed = false, bar = $('#tailBar'); setTimeout(function () { armed = true; }, 2600);
    var tailEl = bar, tailChk = function (pr) { var de = document.documentElement; if (window.scrollY >= de.scrollHeight - window.innerHeight - 6) pr = 1; if (pr > 0.985 && !fired && armed && !state.busy && !MC.noAuto && state.step === i && $('#story').hidden && document.body.contains(tailEl)) { fired = true; if (i < 7) go('#/step/' + S[i + 1].slug, S[i + 1].name); else go('#/map/' + s.slug, 'the map'); } };
    var tailST = ScrollTrigger.create({ trigger: '#s-tail', start: 'top bottom', end: 'bottom bottom', onUpdate: function (st) {
      bar.style.setProperty('--p', st.progress.toFixed(3));
      tailChk(st.progress);
    } });
    var tailIv = setInterval(function () { if (!document.body.contains(tailEl) || fired) { clearInterval(tailIv); return; } tailChk(tailST.progress); }, 500);
    var mine = page.firstChild; setTimeout(function () { if (page.firstChild !== mine) return; var keep = window.scrollY > 4; ScrollTrigger.refresh(); if (!keep) toTop(); }, 120);
  }

  /* ---------- story overlay (URL changes, no loader) ---------- */
  function openStory(i, repo) {
    var ws = work(i), k = ws.findIndex(function (w) { return w.repo === repo; }); if (k < 0) { location.hash = '#/step/' + S[i].slug; return; }
    var w = ws[k], p = ws[(k - 1 + ws.length) % ws.length], n = ws[(k + 1) % ws.length], el = $('#story'); state.story = k;
    el.innerHTML = '<div class="story__bar"><button type="button" data-d="-1"><i style="' + bg(asset(p.img)) + '"></i><span>PREV SITE<b>' + esc(p.title) + '</b></span></button><button type="button" class="story__close" data-d="0">CLOSE</button><button type="button" data-d="1"><span>NEXT SITE<b>' + esc(n.title) + '</b></span><i style="' + bg(asset(n.img)) + '"></i></button></div>' +
      '<div class="story__hero"><div class="hero__bg" style="background-position:top center;' + bg(asset(w.img)) + '"></div><p class="slide__badge" style="position:relative"><b>' + (i * 5 + k + 1) + '</b>LIVE SITE ' + pad2(i * 5 + k + 1) + '</p><h2>' + esc(w.title) + '</h2><p class="hero__cue">SCROLL TO EXPLORE<i></i></p></div>' +
      '<div class="story__body topo"><div><p class="lab"><span class="script">About</span><b>Live website</b></p><h3>' + esc(w.title) + '</h3></div><div><p>' + esc(w.desc) + '</p><p><a class="pill pill--y" target="_blank" rel="noopener" href="' + w.url + '">OPEN THE LIVE SITE ↗</a></p><small>The description above is the site\u2019s own. Screenshot taken from the live page on 3 December 2026.<br>' + esc(w.url) + '</small></div></div>';
    el.scrollTop = 0;
    if (el.hidden) { el.hidden = false; document.documentElement.classList.add('is-locked'); if (state.lenis) state.lenis.stop(); requestAnimationFrame(function () { el.classList.add('is-in'); }); }
    $$('[data-d]', el).forEach(function (b) { b.addEventListener('click', function () { var d = +b.dataset.d; if (!d) location.hash = '#/step/' + S[i].slug; else storyStep(d); }); });
    $('.story__close', el).focus({ preventScroll: true });
  }
  function storyStep(d) { var i = state.step, ws = work(i); if (state.story == null || !ws.length) return; var k = (state.story + d + ws.length) % ws.length; location.hash = '#/step/' + S[i].slug + '/' + ws[k].repo; }
  function closeStory(now) {
    var el = $('#story'); if (el.hidden) return; state.story = null; el.classList.remove('is-in');
    document.documentElement.classList.remove('is-locked'); if (state.lenis) state.lenis.start();
    if (now) { el.hidden = true; el.innerHTML = ''; } else setTimeout(function () { if (state.story == null) { el.hidden = true; el.innerHTML = ''; } }, 360);
  }

  /* ---------- render loop ---------- */
  var last = performance.now();
  gsap.ticker.add(function () { var now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; if (W.ready && !MC.noGL && !document.hidden) W.frame(dt); });
  window.addEventListener('resize', function () { ScrollTrigger.refresh(); });

  bindUI(); boot();
})();
