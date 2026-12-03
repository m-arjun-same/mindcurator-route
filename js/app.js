/* Mind Curator Studio — app engine (own code). Router, loader, step pages, scroll, overlays. v8 */
(function () {
  var MC = window.MC, W = MC.World, C = MC.CONFIG, S = MC.STEPS, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var state = { entered: false, step: -1, story: null, lenis: null, busy: false, navLock: false, hero: [], front: [], obj: [], veh: {}, card: [], gate: '', aerial: '', map: '', fresh: -1, stPage: 0 };
  var asset = MC.asset = function (p) { return (MC.INLINE && MC.INLINE[p]) || p; };
  var wa = function (t) { return 'https://wa.me/' + C.WHATSAPP + '?text=' + encodeURIComponent(t); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
  var bg = function (u) { return u ? 'background-image:url(&quot;' + u + '&quot;)' : ''; };
  var work = function (i) { return (MC.WORK || []).slice(i * 5, i * 5 + 5); };
  var UP = function (s) { return esc(String(s).toUpperCase()); };
  var DIA = '<i class="dia" aria-hidden="true"></i>';
  if (reduce) document.documentElement.classList.add('no-motion');
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- contour paper (own generated lines) ---------- */
  (function topo() {
    function rings(col) {
      var d = '', k, i, a, r, pts, cx = [250, 690], cy = [250, 200], mx = [150, 190];
      for (k = 0; k < 2; k++) for (r = 18; r < mx[k]; r += 19) {
        pts = []; for (i = 0; i < 72; i++) { a = i / 72 * Math.PI * 2; var rr = r * (1 + 0.1 * Math.sin(a * 3 + k * 2) + 0.05 * Math.cos(a * 5 + k) + 0.03 * Math.sin(a * 2 + r * 0.012)); pts.push((cx[k] + Math.cos(a) * rr * 1.45).toFixed(1) + ' ' + (cy[k] + Math.sin(a) * rr * 0.92).toFixed(1)); }
        d += 'M' + pts.join('L') + 'Z';
      }
      return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 460"><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="1.2"/></svg>') + '")';
    }
    var st = document.documentElement.style; st.setProperty('--topo', rings('rgba(43,33,24,.09)')); st.setProperty('--topo-l', rings('rgba(245,238,220,.07)'));
  })();

  /* ---------- stamps (collectibles, own drawn badges) ---------- */
  var stamps = (function () { try { return JSON.parse(localStorage.getItem('mc_stamps') || '[]'); } catch (e) { return []; } })();
  function saveStamps() { try { localStorage.setItem('mc_stamps', JSON.stringify(stamps)); } catch (e) {} }
  var BC = ['#2F7F7A', '#E39A3B', '#B8553A', '#3C6E9E', '#7FA35B', '#C9A227', '#8B5E83', '#4E8F8B'];
  function stampSVG(i) {
    var c = BC[i], pts = [], k, a, r, id = 'sa' + i;
    for (k = 0; k < 48; k++) { a = k / 48 * Math.PI * 2; r = k % 2 ? 92 : 100; pts.push((100 + Math.cos(a) * r).toFixed(1) + ',' + (100 + Math.sin(a) * r).toFixed(1)); }
    return '<svg viewBox="0 0 200 200" class="stamp"><polygon points="' + pts.join(' ') + '" fill="' + c + '"/><polygon points="' + pts.join(' ') + '" fill="rgba(0,0,0,.18)" transform="translate(0 5)" style="mix-blend-mode:multiply" opacity=".0"/><circle cx="100" cy="100" r="80" fill="none" stroke="#F5EEDC" stroke-width="3"/><circle cx="100" cy="100" r="62" fill="#F5EEDC"/><circle cx="100" cy="100" r="62" fill="none" stroke="' + c + '" stroke-width="2" stroke-dasharray="3 5"/>' +
      '<path id="' + id + '" d="M100 100m-70 0a70 70 0 1 1 140 0" fill="none"/><text font-family="DM Sans,Arial,sans-serif" font-weight="700" font-size="11.5" letter-spacing="3" fill="#F5EEDC"><textPath href="#' + id + '" startOffset="50%" text-anchor="middle">' + UP(S[i].name) + ' · MIND CURATOR</textPath></text>' +
      '<text x="100" y="126" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="74" fill="#2B2118">' + (i + 1) + '</text><text x="100" y="146" text-anchor="middle" font-family="DM Sans,Arial,sans-serif" font-weight="700" font-size="9" letter-spacing="2.5" fill="#2B2118">STEP</text><path d="M100 172l3 6 6.6 1-4.8 4.6 1.2 6.6-6-3.2-6 3.2 1.2-6.6-4.8-4.6 6.6-1z" fill="#FFC72C"/></svg>';
  }
  function award(i) { if (stamps.indexOf(i) >= 0) return false; stamps.push(i); saveStamps(); paintStamps(); return true; }
  function paintStamps() {
    var n = stamps.length, li = function (s, i) { return '<li class="' + (stamps.indexOf(i) >= 0 ? 'is-got' : '') + '">' + UP(s.name) + '</li>'; };
    $('#stampCount').textContent = n + '/8'; $('#stampBig').textContent = n + '/8';
    $('#stampsRowA').innerHTML = S.slice(0, 4).map(function (s, i) { return li(s, i); }).join(''); $('#stampsRowB').innerHTML = S.slice(4).map(function (s, i) { return li(s, i + 4); }).join('');
    var b = state.stPage * 4; $('#stampsArt').innerHTML = [0, 1, 2, 3].map(function (k) { var i = b + k; return '<span class="sart sart--' + k + (stamps.indexOf(i) >= 0 ? ' is-got' : '') + '">' + stampSVG(i) + '</span>'; }).join('');
    $('#stPrev').disabled = state.stPage === 0; $('#stNext').disabled = state.stPage === 1;
  }

  /* ---------- loader: real progress over fonts, world stages, our renders and images ---------- */
  var total = 5 + 6 + 1 + 8 + 3 + 8, done = 0, shown = 0, loaderDone = false, t0 = performance.now(), MINMS = reduce ? 600 : 4200;
  function tick() { done++; }
  function loaderLoop() {
    if (loaderDone) return; var cap = Math.min(100, (performance.now() - t0) / MINMS * 100), target = Math.min(100, Math.round(done / total * 100), Math.floor(cap));
    if (shown < target) shown += Math.max(1, Math.round((target - shown) * 0.12));
    $('#loaderPct').textContent = shown; $('#loaderLine').style.strokeDashoffset = String(1000 - shown * 10);
    if (shown >= 100) return finishLoader(); requestAnimationFrame(loaderLoop);
  }
  var factI = 0, factTimer;
  function rotateFact() { var el = $('#loaderFact'); el.style.opacity = 0; setTimeout(function () { el.textContent = MC.FACTS[factI++ % MC.FACTS.length]; el.style.opacity = 1; }, 280); }
  function finishLoader() {
    if (loaderDone) return; loaderDone = true; clearInterval(factTimer); $('#loaderPct').textContent = 100; $('#loaderLine').style.strokeDashoffset = '0';
    document.body.classList.remove('is-loading'); paintImgs(); route(true);
    setTimeout(function () { $('#loader').classList.add('is-out'); setTimeout(function () { $('#loader').hidden = true; }, 700); }, 250);
  }
  function boot() {
    rotateFact(); factTimer = setInterval(rotateFact, 2600); requestAnimationFrame(loaderLoop);
    setTimeout(function () { if (!loaderDone) { done = total; shown = 100; finishLoader(); } }, 20000); // failsafe
    var fonts = ['400 1em Anton', '400 1em Yellowtail', '400 1em "DM Sans"', '500 1em "DM Sans"', '700 1em "DM Sans"'];
    var fp = fonts.map(function (f) { var p = (document.fonts && document.fonts.load) ? document.fonts.load(f) : Promise.resolve(); return p.then(tick, tick); });
    Promise.race([Promise.all(fp), new Promise(function (r) { setTimeout(r, 3500); })]).then(function () { requestAnimationFrame(function () { setTimeout(buildWorld, 30); }); });
    S.forEach(function (s, i) { var w0 = work(i)[0]; if (!w0) return tick(); var im = new Image(); im.onload = im.onerror = tick; im.src = asset(w0.img); });
  }
  function safe(f) { try { return f() || ''; } catch (e) { return ''; } }
  function buildWorld() {
    try { W.build($('#world'), tick); } catch (e) { MC.noGL = true; done += 6; if (window.console) console.warn('3D map unavailable: ' + e.message); }
    var jobs = [function () { state.gate = MC.noGL ? '' : safe(function () { return W.shot({ view: 'gate', pal: 4, veh: 'van', w: 1600, h: 900 }); }); }];
    S.forEach(function (s, i) { jobs.push(function () { state.hero[i] = MC.noGL ? '' : safe(function () { return W.shot({ view: 'rear', pal: i, lm: i, veh: W.vehicle, w: 1600, h: 900 }); }); }); });
    ['van', 'suv', 'convertible'].forEach(function (v) { jobs.push(function () { state.veh[v] = MC.noGL ? '' : safe(function () { return W.shotObj({ kind: 'veh', id: v, w: 220 }); }); }); });
    var k = 0; (function run() { if (k >= jobs.length) { if (!MC.noGL) { state.map = safe(function () { return W.hubShot(420); }); W.setHub(); } if (loaderDone) paintImgs(); return; } jobs[k++](); tick(); if (loaderDone) paintImgs(); setTimeout(run, 16); })();
    /* If the 20s loader failsafe fired before these renders finished, paintImgs() in
       finishLoader() found nothing to paint; re-paint as each render lands so the
       vehicle and map thumbnails never stay blank on a slow device. */
  }
  /* pictures made on demand (all are renders of our own 3D scene) */
  function frontImg(i) { if (state.front[i] == null) state.front[i] = MC.noGL ? '' : safe(function () { return W.shot({ view: 'front', pal: i, lm: i, veh: W.vehicle, w: 1600, h: 900 }); }); return state.front[i]; }
  function objImg(i) { if (state.obj[i] == null) state.obj[i] = MC.noGL ? '' : safe(function () { return W.shotObj({ kind: 'lm', id: i, w: 420 }); }); return state.obj[i]; }
  function cardImg(k) { var p = MC.PACKAGES[k]; if (state.card[k] == null) state.card[k] = MC.noGL ? '' : safe(function () { return W.shot({ view: 'q', pal: p.pal, veh: p.veh, lm: p.lm, w: 720, h: 480 }); }); return state.card[k]; }
  function aerialImg() { if (!state.aerial && !MC.noGL) state.aerial = safe(function () { return W.shot({ view: 'aerial', pal: 1, veh: W.vehicle, w: 1600, h: 900 }); }); return state.aerial; }
  function paintImgs() {
    if (state.gate) $('#gateBg').style.backgroundImage = 'url("' + state.gate + '")';
    $$('#vehicle [data-v]').forEach(function (b) { var u = state.veh[b.dataset.v]; if (u) $('i', b).style.backgroundImage = 'url("' + u + '")'; });
    paintVeh(); if (state.map) $('#exploreThumb').style.backgroundImage = 'url("' + state.map + '")';
  }
  function paintVeh() {
    $$('#vehicle [data-v]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.v === W.vehicle); b.setAttribute('aria-pressed', String(b.dataset.v === W.vehicle)); });
    var u = state.veh[W.vehicle]; if (u) $('#swapPh').style.backgroundImage = 'url("' + u + '")';
  }

  /* ---------- routing (hash; works from file:// and any sub-path) ---------- */
  function parse() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
    if (h[0] === 'step') { var i = S.findIndex(function (s) { return s.slug === h[1]; }); if (i >= 0) return { view: 'step', step: i, story: h[2] || null }; }
    if (h[0] === 'map') { var j = S.findIndex(function (s) { return s.slug === h[1]; }); return { view: 'hub', focus: j >= 0 ? j : null, skipGate: true }; }
    return { view: 'hub', focus: null };
  }
  function route() {
    var r = parse(); closeDialogs();
    if (r.view === 'step') { state.entered = true; if (state.step !== r.step) showStep(r.step); if (r.story) openStory(r.step, r.story); else closeStory(); }
    else { closeStory(true); showHub(r.focus, r.skipGate); }
  }
  window.addEventListener('hashchange', function () { if (!state.navLock) route(); });
  /* go(): covered navigation with the "HEADING to" screen */
  function go(hash, label) {
    if (state.busy) return; state.busy = true;
    var t = $('#trans'), n = { v: 0 }, line = $('#transLine'); $('#transT').textContent = label; $('#transN').textContent = '0'; line.style.strokeDashoffset = '1000'; t.hidden = false;
    document.documentElement.classList.add('is-locked'); if (state.lenis) state.lenis.stop(); requestAnimationFrame(function () { t.classList.add('is-in'); });
    var dur = reduce ? 0.5 : 2.1;
    gsap.to(n, { v: 100, duration: dur, ease: 'power1.inOut', onUpdate: function () { $('#transN').textContent = Math.round(n.v); line.style.strokeDashoffset = String(1000 - n.v * 10); } });
    setTimeout(function () { state.navLock = true; location.hash = hash; route(); setTimeout(function () { state.navLock = false; }, 60); }, 460);
    setTimeout(function () { t.classList.remove('is-in'); setTimeout(function () { t.hidden = true; state.busy = false; if ($('#story').hidden) { if (state.step >= 0 && /^#\/step\/[^\/]+$/.test(hash)) toTop(); document.documentElement.classList.remove('is-locked'); if (state.lenis) state.lenis.start(); } }, 380); }, dur * 1000 + 150);
  }
  MC.go = go; MC.state = state;

  /* ---------- hub ---------- */
  function showHub(focus, skipGate) {
    teardownStep(); state.step = -1;
    document.body.classList.add('is-hub'); document.body.classList.remove('is-step', 'is-past');
    $('#page').hidden = true; $('#explore').hidden = true; window.scrollTo(0, 0);
    if (!MC.noGL) W.setHub(focus);
    var gate = $('#gate'), hub = $('#hub'), bar = $('#bar');
    if (!state.entered && !skipGate) { gate.hidden = false; gate.classList.remove('is-out'); hub.hidden = true; bar.hidden = true; }
    else { state.entered = true; gate.hidden = true; hub.hidden = false; bar.hidden = false; if (MC.noGL) openSteps(); }
    $('#btnMap').classList.add('is-on');
  }
  function enter(openList) {
    state.entered = true; var gate = $('#gate'); gate.classList.add('is-out'); setTimeout(function () { gate.hidden = true; }, 750);
    $('#hub').hidden = false; $('#bar').hidden = false; if (!reduce) gsap.from('#bar', { yPercent: -100, duration: 0.8, ease: 'expo.out', clearProps: 'all' });
    if (!MC.noGL) { W.hubState.tdist = W.fitDist(); W.hubState.dist = W.hubState.tdist * 1.3; }
    if (openList || MC.noGL) openSteps();
  }
  W.onPin = function (i) { $('#pinTip').hidden = true; go('#/step/' + S[i].slug, S[i].name); };
  W.onHover = function (i) { var t = $('#pinTip'); if (i < 0 || MC.noGL) { t.hidden = true; return; } var p = W.projectStop(i); t.innerHTML = '<small>STEP ' + (i + 1) + '</small>' + UP(S[i].name); t.style.left = p.x + 'px'; t.style.top = p.y + 'px'; t.hidden = false; };
  W.hubWheel = function () { return document.body.classList.contains('is-hub') && state.entered && $('#dlgSteps').hidden && $('#dlgStamps').hidden && $('#story').hidden && $('#trans').hidden; };

  /* ---------- dialogs ---------- */
  function openDlg(el) { el.hidden = false; document.documentElement.classList.add('is-locked'); if (state.lenis) state.lenis.stop(); requestAnimationFrame(function () { el.classList.add('is-in'); }); var x = $('.x', el); if (x) x.focus({ preventScroll: true }); }
  function closeDlg(el) { if (el.hidden) return; el.classList.remove('is-in'); setTimeout(function () { el.hidden = true; }, 360); if ($('#story').hidden) { document.documentElement.classList.remove('is-locked'); if (state.lenis) state.lenis.start(); } }
  function closeVeh() { $('#vehicle').hidden = true; $('#btnVehicle').setAttribute('aria-expanded', 'false'); $('#btnVehicle').classList.remove('is-open'); }
  function closeDialogs() { closeDlg($('#dlgSteps')); closeDlg($('#dlgStamps')); closeVeh(); }
  function stepsList(tab) {
    var cur = state.step, papers = tab === 'papers';
    $('#dlgStepsList').hidden = papers; $('#dlgPapers').hidden = !papers; $('#dlgStepsH').textContent = papers ? 'Papers' : 'Steps';
    if (!papers) $('#dlgStepsList').innerHTML = S.map(function (s, i) { return '<li><button type="button" data-go="' + s.slug + '" class="' + (i === cur ? 'is-cur' : stamps.indexOf(i) >= 0 ? 'is-seen' : '') + '">' + esc(s.name) + '</button></li>'; }).join('');
    else $('#dlgPapers').innerHTML = '<div><h3>THE 4 DOCUMENTS</h3>' + MC.DOCS.map(function (d, k) { var s = S.find(function (x) { return x.slug === d.step; }); return '<button type="button" data-go="' + d.step + '"><small>DOCUMENT ' + d.n + ' OF 4 · STEP: ' + UP(s.name) + '</small><b>' + esc(d.name) + '</b><span>' + esc(MC.DOCTEXT[k]) + '</span></button>'; }).join('') + '</div>' +
      '<div><h3>TWO WAYS TO WORK</h3>' + MC.PATHS.map(function (p) { return '<p><b>' + esc(p.name) + '</b><span>' + esc(p.text) + '</span></p>'; }).join('') + '<h3>THE CARE PLAN</h3><p><span>' + esc(MC.CARE) + '</span></p></div>';
    $$('#dlgSteps [data-tab]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.tab === tab); });
    $('#dlgSteps').classList.toggle('is-papers', papers); $('#dlgSteps .dlg__in').scrollTop = 0;
  }
  function openSteps(tab) { stepsList(tab || 'steps'); var im = aerialImg(); $('#dlgStepsBg').style.backgroundImage = im ? 'url("' + im + '")' : ''; openDlg($('#dlgSteps')); }
  MC.openSteps = openSteps;
  function bindUI() {
    $('#gateStart').addEventListener('click', function () { enter(false); });
    $('#gateSteps').addEventListener('click', function () { enter(true); });
    $('#btnSteps').addEventListener('click', function () { openSteps(); });
    $('#btnMap').addEventListener('click', function () { if (state.step >= 0) go('#/map/' + S[state.step].slug, 'the map'); else if (!MC.noGL) W.resetHub(); });
    $('#barBrand').addEventListener('click', function (e) { if (state.step >= 0) { e.preventDefault(); go('#/map/' + S[state.step].slug, 'the map'); } else { e.preventDefault(); if (!MC.noGL) W.resetHub(); } });
    $('#btnStamps').addEventListener('click', function () { state.stPage = 0; paintStamps(); openDlg($('#dlgStamps')); });
    $('#stPrev').addEventListener('click', function () { state.stPage = 0; paintStamps(); }); $('#stNext').addEventListener('click', function () { state.stPage = 1; paintStamps(); });
    $('#btnVehicle').addEventListener('click', function () { var v = $('#vehicle'), open = v.hidden; v.hidden = !open; this.setAttribute('aria-expanded', String(open)); this.classList.toggle('is-open', open); paintVeh(); });
    $$('#vehicle [data-v]').forEach(function (b) { b.addEventListener('click', function () { if (!MC.noGL) W.setVehicle(b.dataset.v); try { localStorage.setItem('mc_vehicle', b.dataset.v); } catch (e) {} W.vehicle = b.dataset.v; state.front = []; state.aerial = ''; paintVeh(); setTimeout(closeVeh, 260); }); });
    $$('[data-close]').forEach(function (b) { b.addEventListener('click', function () { closeDlg(b.closest('.dlg')); }); });
    $$('#dlgSteps [data-tab]').forEach(function (b) { b.addEventListener('click', function () { stepsList(b.dataset.tab); }); });
    $('#dlgSteps').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (!b) return; var s = S.find(function (x) { return x.slug === b.dataset.go; }); closeDlg($('#dlgSteps')); go('#/step/' + s.slug, s.name); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (!$('#story').hidden) location.hash = '#/step/' + S[state.step].slug; else closeDialogs(); }
      if (!$('#story').hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) storyStep(e.key === 'ArrowRight' ? 1 : -1);
    });
    $('#explore').addEventListener('click', function (e) { e.preventDefault(); if (state.step >= 0) go('#/map/' + S[state.step].slug, 'the map'); });
    $('#fWa').href = wa('Hi Mind Curator Studio, I would like a free sample homepage for my business.'); $('#stampsCta').href = $('#fWa').href;
    $('#fMail').href = 'mailto:' + C.EMAIL; $('#fIg').href = 'https://www.instagram.com/' + C.INSTAGRAM + '/';
    try { var v = localStorage.getItem('mc_vehicle'); if (v) W.vehicle = v; } catch (e) {}
    paintStamps();
  }

  /* ---------- step page ---------- */
  function jag(seed, n) { var s = seed * 97 + 13, d = 'M50 0', y = 0, x = 50, dir = 1; function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; } for (var i = 0; i < n; i++) { y += 1000 / n; if (r() < 0.28) dir = -dir; x += dir * (2 + r() * 9); if (x > 80) { x = 80; dir = -1; } if (x < 20) { x = 20; dir = 1; } if (i > n - 5) x += (50 - x) * 0.45; if (i === n - 1) x = 50; d += 'L' + x.toFixed(1) + ' ' + y.toFixed(1); } return d; }
  var WAVE = 'M0 60C90 0 170 120 260 62S430 4 520 60 700 118 790 58 930 16 1000 60';
  function stepHTML(i) {
    var s = S[i], prev = S[(i + 7) % 8], next = S[(i + 1) % 8], last = i === 7, ws = work(i), ph = ws.map(function (w) { return asset(w.img); });
    ph.push(frontImg(i)); var h = '';
    h += '<nav class="snav" aria-label="Step progress"><div class="snav__l"><i style="' + bg(state.hero[i]) + '"></i><p><small>EXPLORING</small><b>' + UP(s.name) + '</b></p></div>' +
      '<div class="snav__mid"><div class="snav__dots"><span class="snav__fill"></span><button type="button" data-to="welcome">WELCOME</button><button type="button" data-to="stories">WORK</button><button type="button" data-to="cards">PACKAGES</button></div>' +
      '<div class="snav__drv"><b>' + UP(s.name) + '</b><span><i></i></span><b>' + UP(last ? 'Your website' : next.name) + '</b></div></div>' +
      '<a class="snav__cta" target="_blank" rel="noopener" href="' + wa('Hi Mind Curator Studio, I would like a free sample homepage for my business.') + '">FREE SAMPLE ↗</a></nav>';
    h += '<section class="hero" id="hero"><div class="hero__img" style="' + bg(state.hero[i]) + '"></div>' +
      '<p class="eyebrow"><span class="script">Step ' + (i + 1) + '</span><b>' + UP(s.nick) + '</b></p><h1 class="hero__t" style="--n:' + Math.max(5, s.name.length) + '">' + UP(s.name) + '</h1>' +
      '<a class="pn pn--l" href="#/step/' + prev.slug + '" data-nav="' + prev.slug + '">' + DIA + '<span>PREV. STEP</span></a><a class="pn pn--r" href="#/step/' + next.slug + '" data-nav="' + next.slug + '"><span>NEXT. STEP</span>' + DIA + '</a>' +
      '<div class="newstamp" id="newStamp" hidden><span>' + stampSVG(i) + '</span><p><b>NEW STAMP!</b>You reached step ' + (i + 1) + ', ' + esc(s.full) + '. Collect all eight to reach the handover.</p></div>' +
      '<button type="button" class="cue" id="cue"><i></i>SCROLL TO EXPLORE</button></section>';
    h += '<section class="welcome" id="welcome"><p class="lk lk--row"><span class="caps">WELCOME</span><span class="script">to</span><span class="caps">' + UP(s.name) + '</span></p>' +
      '<h2 class="welcome__h">' + s.headline.map(function (l) { return '<span><i>' + esc(l) + '</i></span>'; }).join('') + '</h2>' +
      ph.slice(0, 6).map(function (u, k) { return '<div class="wph wph--' + k + '" data-sp="' + [0.5, -0.3, 0.7, -0.5, 0.4, -0.7][k] + '"><i style="' + bg(u) + '"></i></div>'; }).join('') +
      '<div class="wobj wobj--0" data-sp="-1.1"><i style="' + bg(objImg(i)) + '"></i></div><div class="wobj wobj--1" data-sp="0.9"><i style="' + bg(objImg((i + 4) % 8)) + '"></i></div></section>';
    h += '<section class="about" id="about"><div class="about__stops"><ul>' + s.stops.map(function (t, k) { return '<li' + (k === 0 ? ' class="is-on"' : '') + '>' + UP(t) + '</li>'; }).join('') + '</ul><p class="about__cnt"><b id="aboutCnt">01</b><span>OF ' + pad2(s.stops.length) + ' STOPS</span></p></div>' +
      '<div class="about__route"><p class="about__end"><span class="script">Start</span><b>' + UP(s.stops[0]) + '</b></p><svg viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true"><path class="rt" d="' + jag(i + 1, 64) + '"/><path class="rp" id="aboutLine" pathLength="1000" d="' + jag(i + 1, 64) + '"/></svg><p class="about__end about__end--b"><span class="script">End</span><b>' + UP(s.stops[s.stops.length - 1]) + '</b></p></div>' +
      '<div class="about__txt"><p class="script">About</p><h2>' + esc(s.aboutHead) + '</h2>' + s.about.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div></section>';
    h += '<section class="stories paper" id="stories"><div class="hb"><p class="script">Live work</p><p class="hb__s">AT STEP ' + (i + 1) + ': ' + UP(s.name) + '</p><h2>WEBSITES<br>WE BUILT</h2><p class="hb__p">' + esc(s.storiesIntro) + '</p></div>' +
      '<div class="car" id="car"><div class="car__imgs">' + ws.map(function (w, k) { return '<i class="' + (k === 0 ? 'is-on' : '') + '" style="' + bg(asset(w.img)) + '"></i>'; }).join('') + '</div>' +
      '<div class="car__dash">' + ws.map(function (w, k) { return '<i class="' + (k === 0 ? 'is-on' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="car__mid"><p class="shieldb"><small>SITE</small><b id="carN">1</b></p><h3 id="carT"></h3><button type="button" class="pill pill--y pill--ring" id="carOpen">SEE THE SITE</button></div>' +
      '<button type="button" class="pn pn--l pn--w" id="carPrev">' + DIA + '<span>PREV. SITE</span></button><button type="button" class="pn pn--r pn--w" id="carNext"><span>NEXT. SITE</span>' + DIA + '</button>' +
      '<div class="car__th"><svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true"><path d="' + WAVE + '"/></svg>' + ws.map(function (w, k) { return '<button type="button" class="' + (k === 0 ? 'is-on' : '') + '" style="--x:' + [14, 32, 50, 68, 86][k] + '%;--y:' + [44, 58, 49, 72, 40][k] + '%;' + bg(asset(w.img)) + '" aria-label="' + esc(w.title) + '"></button>'; }).join('') + '</div></div></section>';
    h += '<section class="cards paper" id="cards"><div class="hb"><p class="script">Build</p><p class="hb__s">WITH MIND CURATOR STUDIO</p><h2>PICK YOUR<br>PACKAGE</h2><p class="hb__p">Three packages. The free sample homepage comes first, and you pay only after you receive it and love it.</p></div>' +
      '<div class="cards__w"><button type="button" class="pn pn--l pn--d" id="cdPrev">' + DIA + '<span>PREV</span></button><div class="cards__t" id="cdTrack">' + MC.PACKAGES.map(function (p, k) {
        var price = p.quote ? '<p class="card__pr card__pr--q"><b>' + UP(p.quote) + '</b></p>' : (C.SHOW_PRICES ? '<p class="card__pr"><b>' + p.inr + '</b><span>/ ' + p.usd + '</span></p>' : '<p class="card__pr card__pr--q"><b>ASK FOR THE QUOTE</b></p>');
        return '<article class="card"><i class="card__ph" style="' + bg(cardImg(k)) + '"></i><h3>' + UP(p.name) + '<br>' + UP(p.sub) + '</h3><p class="card__f"><span>' + UP(p.l) + '</span><span>' + UP(p.r) + '</span></p>' + price +
          '<a class="pill pill--y pill--ring" target="_blank" rel="noopener" href="' + wa('Hi Mind Curator Studio, I am interested in the ' + p.name + (p.quote ? '' : ' package') + '. Can I get a free sample homepage first?') + '">ASK ON WHATSAPP</a></article>';
      }).join('') + '</div><button type="button" class="pn pn--r pn--d" id="cdNext"><span>NEXT</span>' + DIA + '</button></div>' +
      '<p class="cards__pg" id="cdPg">Page 1 of 1</p><p class="cards__note">The domain is registered in your name, at actual cost. <button type="button" class="tlink tlink--d" id="toPapers">SEE THE 4 DOCUMENTS</button></p></section>';
    h += '<section class="drive" id="drive" aria-label="The drive from ' + esc(s.name) + ' to ' + esc(last ? 'your website' : next.name) + '"><div class="drive__nogl"><p class="script">The road</p><h2>' + UP(s.name) + ' → ' + UP(last ? 'Your website' : next.name) + '</h2></div></section>';
    h += '<section class="teaser" id="teaser"><div class="teaser__st"><div class="teaser__fr"><i style="' + bg(last ? state.map : frontImg((i + 1) % 8)) + '"></i></div>' +
      '<p class="eyebrow">' + (last ? '<span class="script">Back to</span><b>ALL 8 STEPS</b>' : '<span class="script">Step ' + (i + 2) + '</span><b>' + UP(next.nick) + '</b>') + '</p><h2 class="teaser__t" style="--n:' + Math.max(5, (last ? 'THE MAP' : next.name).length) + '">' + (last ? 'THE MAP' : UP(next.name)) + '</h2><p class="teaser__k">KEEP SCROLLING</p></div></section>';
    return h;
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
    teardownStep(); state.step = i; var s = S[i], page = $('#page'), last = i === 7, next = S[(i + 1) % 8];
    document.body.classList.remove('is-hub', 'is-past', 'is-drive'); document.body.classList.add('is-step');
    $('#gate').hidden = true; $('#hub').hidden = true; $('#bar').hidden = false; $('#btnMap').classList.remove('is-on'); $('#pinTip').hidden = true; closeVeh();
    page.innerHTML = stepHTML(i); page.hidden = false; $('#explore').hidden = false; toTop();
    var fresh = award(i); $('#newStamp').hidden = !fresh; if (fresh && !reduce) gsap.from('#newStamp', { y: 40, opacity: 0, duration: 0.9, delay: 0.9, ease: 'expo.out' });
    if (!MC.noGL) { W.setDrive(i); W.setProgress(0); W.setActive(false); } else page.classList.add('no-gl');

    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (window.Lenis && !reduce && !touch) { state.lenis = new Lenis({ duration: 1.05, smoothWheel: true }); state.lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(lenisRaf); gsap.ticker.lagSmoothing(0); }

    $$('[data-nav]', page).forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var t = S.find(function (x) { return x.slug === a.dataset.nav; }); go('#/step/' + t.slug, t.name); }); });
    $('#cue').addEventListener('click', function () { scrollToY($('#welcome').offsetTop - 2); });
    $('#toPapers').addEventListener('click', function () { openSteps('papers'); });
    $$('.snav [data-to]', page).forEach(function (b) { b.addEventListener('click', function () { scrollToY($('#' + b.dataset.to).offsetTop - $('.snav').offsetHeight + 2); }); });

    /* hero: slow push on the picture, title lift */
    if (!reduce) {
      gsap.from('.hero__t', { yPercent: 40, opacity: 0, duration: 1.2, ease: 'expo.out', delay: 0.15 }); gsap.from('.hero .eyebrow, .hero .pn, .hero .cue', { opacity: 0, duration: 0.9, delay: 0.6, stagger: 0.08 });
      gsap.fromTo('.hero__img', { scale: 1.04 }, { scale: 1.16, yPercent: 6, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    /* sticky nav: appears after the hero; dot line fills through the 3 stops */
    var fill = $('.snav__fill'), dots = $$('.snav [data-to]'), drvDot = $('.snav__drv i');
    ScrollTrigger.create({ trigger: '#hero', start: 'bottom top+=80', onEnter: function () { document.body.classList.add('is-past'); }, onLeaveBack: function () { document.body.classList.remove('is-past'); } });
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function () {
      var y = window.scrollY + $('.snav').offsetHeight + 4, a = $('#welcome').offsetTop, b = $('#stories').offsetTop, c = $('#cards').offsetTop, d = $('#drive').offsetTop, p;
      if (y < b) p = Math.max(0, (y - a) / (b - a)) * 0.5; else if (y < c) p = 0.5 + (y - b) / (c - b) * 0.5; else p = 1;
      fill.style.transform = 'scaleX(' + p.toFixed(4) + ')'; var act = y >= c ? 2 : y >= b ? 1 : 0;
      dots.forEach(function (el, k) { el.classList.toggle('is-done', k <= act && y >= a); el.classList.toggle('is-on', k === act); });
      void d;
    } });
    /* welcome: line reveals + drifting pictures and objects */
    if (!reduce) {
      $$('.welcome__h i', page).forEach(function (el) { gsap.from(el, { yPercent: 105, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el.parentNode, start: 'top 88%' } }); });
      $$('[data-sp]', page).forEach(function (el) { gsap.fromTo(el, { y: 90 * +el.dataset.sp }, { y: -90 * +el.dataset.sp, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }); });
      $$('.wobj i', page).forEach(function (el, k) { gsap.fromTo(el, { rotate: k ? 8 : -10 }, { rotate: k ? -6 : 8, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }); });
    }
    /* about: jagged route line drawn by scroll, counter, stops */
    var line = $('#aboutLine'), cnt = $('#aboutCnt'), lis = $$('.about__stops li', page), ns = s.stops.length;
    function paintAbout(p) { line.style.strokeDashoffset = String(1000 - 1000 * p); var on = Math.min(ns - 1, Math.floor(p * ns)); cnt.textContent = pad2(on + 1); lis.forEach(function (li, k) { li.classList.toggle('is-on', k <= on); }); }
    if (reduce) paintAbout(1); else { paintAbout(0); ScrollTrigger.create({ trigger: '.about__route', start: 'top 70%', end: 'bottom 55%', scrub: true, onUpdate: function (st) { paintAbout(st.progress); } }); }

    /* stories carousel */
    var ws = work(i), cur = 0, car = $('#car');
    function slide(k, user) {
      cur = (k + ws.length) % ws.length; var w = ws[cur];
      $$('.car__imgs i', car).forEach(function (el, j) { el.classList.toggle('is-on', j === cur); }); $$('.car__dash i', car).forEach(function (el, j) { el.classList.toggle('is-on', j === cur); }); $$('.car__th button', car).forEach(function (el, j) { el.classList.toggle('is-on', j === cur); });
      $('#carN').textContent = i * 5 + cur + 1; var t = $('#carT'); t.textContent = w.title; if (!reduce) gsap.fromTo([t, '#carOpen', '.shieldb'], { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: 'expo.out', overwrite: true });
      if (user) arm();
    }
    function arm() { clearInterval(state.carTimer); if (reduce || MC.noAuto) return; state.carTimer = setInterval(function () { var r = car.getBoundingClientRect(); if (r.bottom > 0 && r.top < window.innerHeight && $('#story').hidden && !document.hidden) slide(cur + 1); }, 7500); }
    if (ws.length) {
      (function () { var pth = $('.car__th path', car), L = pth.getTotalLength(), pts = [], q; for (q = 0; q <= 200; q++) pts.push(pth.getPointAtLength(L * q / 200)); $$('.car__th button', car).forEach(function (bt, j) { var x = [14, 32, 50, 68, 86][j] * 10, best = pts[0]; pts.forEach(function (pt) { if (Math.abs(pt.x - x) < Math.abs(best.x - x)) best = pt; }); bt.style.setProperty('--y', (best.y / 120 * 100).toFixed(1) + '%'); }); })();
      slide(0); arm();
      $('#carPrev').addEventListener('click', function () { slide(cur - 1, true); }); $('#carNext').addEventListener('click', function () { slide(cur + 1, true); });
      $$('.car__th button', car).forEach(function (b, j) { b.addEventListener('click', function () { slide(j, true); }); });
      $('#carOpen').addEventListener('click', function () { location.hash = '#/step/' + s.slug + '/' + ws[cur].repo; });
      var sx = null; car.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true }); car.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) slide(cur + (dx < 0 ? 1 : -1), true); }, { passive: true });
    }
    /* cards pager */
    var tr = $('#cdTrack');
    function pages() { return Math.max(1, Math.round(tr.scrollWidth / tr.clientWidth - 0.15)); }
    function pagePaint() { var n = pages(), p = Math.min(n, Math.round(tr.scrollLeft / tr.clientWidth) + 1); if (tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4) p = n; $('#cdPg').textContent = 'Page ' + p + ' of ' + n; $('#cdPrev').disabled = p <= 1; $('#cdNext').disabled = p >= n; }
    tr.addEventListener('scroll', pagePaint, { passive: true }); pagePaint(); state.pagePaint = pagePaint;
    $('#cdPrev').addEventListener('click', function () { tr.scrollBy({ left: -tr.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); }); $('#cdNext').addEventListener('click', function () { tr.scrollBy({ left: tr.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); });

    /* drive: the 3D scene is the page here. Scroll scrubs the camera along the road. */
    ScrollTrigger.create({ trigger: '#drive', start: 'top bottom', end: 'bottom top', onToggle: function (st) { if (!MC.noGL) W.setActive(st.isActive); } });
    ScrollTrigger.create({ trigger: '#drive', start: 'top top', end: 'bottom bottom', scrub: reduce ? false : 0.6,
      onToggle: function (st) { document.body.classList.toggle('is-drive', st.isActive); },
      onUpdate: function (st) { if (!MC.noGL) W.setProgress(st.progress); drvDot.style.left = (st.progress * 100).toFixed(2) + '%'; } });

    /* teaser: scroll past it to travel on */
    var fired = false, tEl = $('#teaser');
    function tailChk(p) { if (fired || MC.noAuto || state.busy || !$('#story').hidden) return; if (p > 0.93) { fired = true; if (last) go('#/map/' + s.slug, 'the map'); else go('#/step/' + next.slug, next.name); } }
    var tST = ScrollTrigger.create({ trigger: tEl, start: 'top top', end: 'bottom bottom', onUpdate: function (st) { tailChk(st.progress); } });
    if (!reduce) gsap.fromTo('.teaser__fr', { scale: 0.86, rotate: -3 }, { scale: 1, rotate: -1.2, ease: 'none', scrollTrigger: { trigger: tEl, start: 'top bottom', end: 'top top', scrub: true } });
    var tailIv = setInterval(function () { if (!document.body.contains(tEl) || fired) { clearInterval(tailIv); return; } tailChk(tST.progress); }, 500);
    var mine = page.firstChild; setTimeout(function () { if (page.firstChild !== mine) return; var keep = window.scrollY > 4; ScrollTrigger.refresh(); pagePaint(); if (!keep) toTop(); }, 120);
  }

  /* ---------- story overlay (URL changes, no loader) — unchanged from v7: the reference overlay could not be opened ---------- */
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
  window.addEventListener('resize', function () { ScrollTrigger.refresh(); if (state.pagePaint && state.step >= 0) state.pagePaint(); if (state.step < 0 && !MC.noGL && W.ready) { W.hubState.tdist = Math.min(W.hubState.tdist, W.fitDist()); W.zoom(1); } });

  bindUI(); boot();
})();
