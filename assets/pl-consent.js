/* promptlux.app — the consent question and OpenAI's measurement pixel of the ChatGPT-ad page.
   It lives on ONE page only: go/us/ (the page our ChatGPT ads in the USA open). No other page of promptlux.app loads it,
   and no other page links to go/us/: the home, support, troubleshooting, privacy and not-found pages run no script.
   The app and its purchases in the App Store never touch the pixel.

   One tap to the App Store (owner, 22 Nov 2026: "a single click is enough to lead to appstore"):
   - A visitor from a ChatGPT ad (?oppref=… or ?utm_source=openai) — and the pixel test page of OpenAI's Ads Manager
     (?oaiq_test_session_id=…) — sees the question first. Both answers continue straight to the App Store and look
     exactly alike:
       "Open the App Store without measuring" — the link opens at once; nothing of OpenAI's is loaded or stored.
       "Allow and open the App Store" — the pixel starts, the page view and the store tap are sent, and the page goes on
       as soon as a request to OpenAI's event address (CFG.sentUrl) has finished, at the latest after CFG.maxWaitMs
       (1.5 s), and at once if OpenAI's script cannot load.
   - A tap on the clip or picture (or any App Store link) without an answer opens the App Store, with no pixel.
   - The page never moves on by itself: it goes to the App Store only after the visitor's tap.
   - Nothing is requested from an openai.com address and nothing of OpenAI's is stored before "Allow".

   Changing the answer: "Privacy choices" on the page (also go/us/#privacy-choices, or ?privacy_choices=1 — the owner's
   test switch) opens the same question with two answers that keep the visitor on the page, "Don't allow" and "Allow";
   nothing starts before one is tapped. "Don't allow" withdraws: consent false to the pixel, OpenAI's cookies and storage
   on this site deleted, the page reloaded without the pixel. After an answer the trigger leaves the address, so a reload
   does not ask again. A page restored from the back-forward cache, and a store tap, check the stored answer again.

   - Our own record of the answer (localStorage "pl_ads_choice": answer, time, text version) holds no identifier. The
     question comes back after maxAgeDays, or when textVersion is raised — raise it whenever the question or the privacy
     page's text about the pixel changes. textVersion 2 (22 Nov 2026): the one-tap question; an answer given to the
     earlier two-button draft (version 1) no longer counts.
   - A stored "Allow" starts the pixel on the next visit (page view); a store tap is then measured and never held up.
   - Every event we send (page view, store tap) carries opt_out:true; no user data is passed. The pixel's own start-up and
     diagnostic messages are OpenAI's. Debug output only with ?oaiq_debug=1.
   - Timing: after "Allow" the page leaves only from timers set during the tap (one every stepMs up to maxWaitMs). WebKit
     hands a tap on to a timer of at most one second that was set during it; a later timer still leaves. Whether the
     iPhone opens the App Store just as directly without a tap handed on was not tested on an iPhone. */
(function () {
  'use strict';

  var CFG = {
    pixelId: 'HyYm5VXvLvTAR67XNQHQge',
    sdkUrl: 'https://bzrcdn.openai.com/sdk/oaiq.min.js',
    sentUrl: 'https://bzr.openai.com/',           // a finished request to this address: the pixel has sent
    page: { id: 'go-us', name: 'ChatGPT ad page (US)', content_type: 'page' },
    storeKey: 'pl_ads_choice',
    textVersion: 2,
    maxAgeDays: 180,
    maxWaitMs: 1500,
    stepMs: 100,
    askOnlyAdVisitors: true
  };
  var OPENAI_COOKIES = ['__oppref', '__obref', '__oaiq_consent', '__oaiq_domain_probe'];
  var pixelStarted = false;
  var pixelFailed = false;                        // OpenAI's script could not load: nothing to wait for
  var grantSaved = false;                         // the running pixel rests on an answer kept in this browser
  var waitSince = -1;                             // performance time of the "Allow" tap; -1: nobody waits
  var sent = false;
  var observing = false;
  var leaving = false;
  var timers = [];
  var dlg = null;
  var block = null;
  var returnFocus = null;

  function params() {
    try { return new URLSearchParams(window.location.search); } catch (e) { return null; }
  }
  function cameFromChatGPTAd() {
    var p = params();
    return !!p && (p.has('oppref') || String(p.get('utm_source') || '').toLowerCase() === 'openai');
  }
  function isPixelTestPage() {
    var p = params();
    return !!p && p.has('oaiq_test_session_id');
  }
  function choicesAsked() {
    var p = params();
    return window.location.hash === '#privacy-choices' || (!!p && p.get('privacy_choices') === '1');
  }
  function debugAsked() {
    var p = params();
    return !!p && p.get('oaiq_debug') === '1';
  }
  function now() {
    try { return window.performance.now(); } catch (e) { return 0; }
  }

  /* Take "open the question" out of the address once it has done its job, so that a reload (ours after a
     withdrawal, or the visitor's) does not open it again. The other parameters stay exactly as they were. */
  function dropChoicesTrigger() {
    try {
      if (!choicesAsked()) return;
      var h = window.history;
      if (!h || typeof h.replaceState !== 'function') return;
      var loc = window.location;
      var kept = String(loc.search || '').replace(/^\?/, '').split('&').filter(function (pair) {
        if (!pair) return false;
        var k = pair.split('=')[0];
        try { k = decodeURIComponent(k.replace(/\+/g, ' ')); } catch (e) {}
        return k !== 'privacy_choices';
      });
      var hash = loc.hash === '#privacy-choices' ? '' : (loc.hash || '');
      h.replaceState(h.state, '', (loc.pathname || '/') + (kept.length ? '?' + kept.join('&') : '') + hash);
    } catch (e) {}
  }

  /* ---- our own record of the answer: no identifier ---- */
  function readChoice() {
    try {
      var r = JSON.parse(window.localStorage.getItem(CFG.storeKey) || 'null');
      if (!r || r.v !== CFG.textVersion || typeof r.t !== 'number') return null;
      var t = Date.now();
      if (r.t > t + 864e5 || t - r.t > CFG.maxAgeDays * 864e5) return null;   // a future time never ages: not valid
      return (r.s === 'granted' || r.s === 'denied') ? r.s : null;
    } catch (e) { return null; }
  }
  function saveChoice(s) {
    try {
      window.localStorage.setItem(CFG.storeKey, JSON.stringify({ v: CFG.textVersion, s: s, t: Date.now() }));
      return true;
    } catch (e) { return false; /* storage blocked: the answer then holds for this page only */ }
  }
  function storageReadable() {
    try { window.localStorage.getItem(CFG.storeKey); return true; } catch (e) { return false; }
  }
  /* "Don't allow" given meanwhile in another tab, while this page could not hear it (back-forward cache). */
  function answerWithdrawnElsewhere() {
    return pixelStarted && grantSaved && storageReadable() && readChoice() !== 'granted';
  }

  /* ---- everything the pixel can leave on this site ---- */
  function cookieDomains(host) {
    var h = String(host || '');
    if (!h || /^[0-9.]+$/.test(h) || h.indexOf(':') !== -1) return [];
    var parts = h.split('.');
    var out = [];
    for (var i = 0; i + 1 < parts.length; i++) out.push(parts.slice(i).join('.'));
    return out;                                   // www.promptlux.app -> www.promptlux.app, promptlux.app
  }
  function clearOpenAIStorage() {
    var loc = window.location;
    var secure = loc.protocol === 'https:' ? '; Secure' : '';
    var domains = cookieDomains(loc.hostname);
    for (var i = 0; i < OPENAI_COOKIES.length; i++) {
      var base = OPENAI_COOKIES[i] + '=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/';
      document.cookie = base + secure;
      for (var j = 0; j < domains.length; j++) document.cookie = base + '; Domain=' + domains[j] + secure;
    }
    var stores = [];
    try { stores.push(window.localStorage); } catch (e) {}
    try { stores.push(window.sessionStorage); } catch (e) {}
    for (var s = 0; s < stores.length; s++) {
      try {
        var st = stores[s];
        if (!st) continue;
        for (var k = st.length - 1; k >= 0; k--) {
          var key = st.key(k);
          if (key && (key.indexOf('oaiq_') === 0 || key.indexOf('__oaiq') === 0)) st.removeItem(key);
        }
      } catch (e) {}
    }
  }

  /* ---- OpenAI's own loader (their snippet), started only from here ---- */
  function startPixel() {
    if (pixelStarted) return;
    pixelStarted = true;
    var w = window;
    if (typeof w.oaiq !== 'function') {
      var q = function () { q.q.push(arguments); };
      q.q = [];
      w.oaiq = q;
    }
    var s = document.createElement('script');
    s.async = true;
    s.src = CFG.sdkUrl;
    s.onerror = function () { pixelFailed = true; };
    (document.head || document.documentElement).appendChild(s);
    w.oaiq('consent', true);
    w.oaiq('init', { pixelId: CFG.pixelId, debug: debugAsked() });
    w.oaiq('measure', 'page_viewed',
      { type: 'contents', contents: [{ id: CFG.page.id, name: CFG.page.name, content_type: CFG.page.content_type }] },
      { opt_out: true });
  }
  function measureStoreTap() {
    window.oaiq('measure', 'custom', { type: 'custom' },
      { custom_event_name: 'app_store_click', opt_out: true });
  }
  function withdraw() {
    dropChoicesTrigger();
    try { if (typeof window.oaiq === 'function') window.oaiq('consent', false); } catch (e) {}
    clearOpenAIStorage();
    if (pixelStarted) { try { window.location.reload(); } catch (e) {} }
  }

  /* "Has the pixel sent?" — read from the page's own list of finished requests (Resource Timing), nothing else. */
  function watchSent() {
    if (observing) return;
    observing = true;
    try {
      var po = new window.PerformanceObserver(function (list) {
        var es = list.getEntries();
        for (var i = 0; i < es.length; i++) {
          if (waitSince >= 0 && String(es[i].name).indexOf(CFG.sentUrl) === 0 && es[i].startTime >= waitSince) sent = true;
        }
      });
      try { po.observe({ type: 'resource', buffered: true }); } catch (e) { po.observe({ entryTypes: ['resource'] }); }
    } catch (e) { /* no observer: the page goes on after maxWaitMs */ }
  }

  /* ---- leaving for the App Store ---- */
  function goNow(url) {
    if (leaving) return;
    leaving = true;
    for (var i = 0; i < timers.length; i++) { try { window.clearTimeout(timers[i]); } catch (e) {} }
    timers = [];
    try { window.location.assign(url); } catch (e) { try { window.location.href = url; } catch (e2) {} }
  }
  function step(url, last) {
    return function () { if (last || sent || pixelFailed) goNow(url); };
  }
  /* "Allow and open the App Store": the timers come first, set during the tap, so the page leaves whatever happens next. */
  function allowAndGo(url) {
    for (var d = CFG.stepMs; d < CFG.maxWaitMs; d += CFG.stepMs) timers.push(window.setTimeout(step(url, false), d));
    timers.push(window.setTimeout(step(url, true), CFG.maxWaitMs));
    waitSince = now();
    sent = false;
    watchSent();
    grantSaved = record('granted') || grantSaved;
    startPixel();
    measureStoreTap();
  }

  /* A tap on an App Store link (the promotion, the button, the computer's link): measured only with consent, never held up.
     The pixel sends queued events with sendBeacon when the page is hidden. */
  function onStoreClick() {
    if (!pixelStarted || typeof window.oaiq !== 'function') return;
    if (answerWithdrawnElsewhere()) {             // no reload here: the store link must still open
      try { window.oaiq('consent', false); } catch (e) {}
      clearOpenAIStorage();
      return;
    }
    try { measureStoreTap(); } catch (e) {}
  }

  /* ---- the question ---- */
  function pickLanguage() {
    var nav = window.navigator || {};
    var first = '';
    try { first = (nav.languages && nav.languages.length) ? nav.languages[0] : (nav.language || ''); } catch (e) {}
    var lang = /^de\b/i.test(String(first)) ? 'de' : 'en';
    if (!dlg.querySelector('[data-pl-lang="' + lang + '"]')) lang = 'en';
    var blocks = dlg.querySelectorAll('[data-pl-lang]');
    block = null;
    for (var i = 0; i < blocks.length; i++) {
      var mine = blocks[i].getAttribute('data-pl-lang') === lang;
      blocks[i].hidden = !mine;
      if (mine) block = blocks[i];
    }
    if (!block) block = dlg;
    var h = block.querySelector('h2');
    if (h && h.id) dlg.setAttribute('aria-labelledby', h.id);
    var d = document.getElementById('pl-consent-d-' + lang);   // the explanation the answer depends on
    if (d) dlg.setAttribute('aria-describedby', d.id);
  }
  /* "go": the answers of the ad visit, both open the App Store. "stay": the answers of "Privacy choices". */
  function setMode(mode) {
    var rows = dlg.querySelectorAll('[data-when]');
    for (var i = 0; i < rows.length; i++) rows[i].hidden = rows[i].getAttribute('data-when') !== mode;
    dlg.setAttribute('data-mode', mode);
  }
  /* While the bar is open, scrolling a focused page element into view leaves room for it (WCAG 2.4.11). */
  function reserveBarSpace() {
    try {
      var root = document.documentElement;
      root.classList.add('pl-open');
      root.style.setProperty('--pl-bar', dlg.offsetHeight + 'px');
    } catch (e) {}
  }
  function releaseBarSpace() {
    try {
      var root = document.documentElement;
      root.classList.remove('pl-open');
      root.style.removeProperty('--pl-bar');
    } catch (e) {}
  }
  function showDialog(mode, opener) {
    if (!dlg) return;
    setMode(mode);
    pickLanguage();
    var c = mode === 'stay' ? readChoice() : null;
    var states = dlg.querySelectorAll('[data-state]');
    for (var i = 0; i < states.length; i++) {
      states[i].textContent = c === 'granted' ? states[i].getAttribute('data-granted')
        : c === 'denied' ? states[i].getAttribute('data-denied') : '';
    }
    returnFocus = opener || null;
    dlg.hidden = false;
    reserveBarSpace();
    var first = block.querySelector('[data-when="' + mode + '"] [data-choice="denied"]');
    if (first && first.focus) {
      try { first.focus({ preventScroll: true }); } catch (e) { try { first.focus(); } catch (e2) {} }
    }
  }
  function hideDialog() {
    if (!dlg) return;
    var hadFocus = false;
    try { hadFocus = !!document.activeElement && dlg.contains(document.activeElement); } catch (e) {}
    dlg.hidden = true;
    releaseBarSpace();
    if (hadFocus) {                               // the focused answer is gone: put focus somewhere useful
      var to = returnFocus;
      if (!to) {                                  // opened by itself: the start of the content, without scrolling
        to = document.getElementById('main');
        if (to && !to.hasAttribute('tabindex')) to.setAttribute('tabindex', '-1');
      }
      if (to && to.focus) {
        try { to.focus({ preventScroll: !returnFocus }); } catch (e) { try { to.focus(); } catch (e2) {} }
      }
    }
    returnFocus = null;
  }
  function record(s) {
    var saved = saveChoice(s);
    dropChoicesTrigger();
    hideDialog();
    return saved;
  }
  /* "Privacy choices": the visitor stays on the page. */
  function choose(s) {
    var wasGranted = pixelStarted || readChoice() === 'granted';
    var saved = record(s);
    if (s === 'granted') { grantSaved = grantSaved || saved; startPixel(); return; }
    if (wasGranted) withdraw();
  }
  function onDialogClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-choice]') : null;
    if (!t) return;
    var s = t.getAttribute('data-choice');
    if (s !== 'granted' && s !== 'denied') return;
    var row = t.closest('[data-when]');
    if (!row || row.getAttribute('data-when') !== 'go') { choose(s); return; }
    var url = t.href || t.getAttribute('href');
    if (s === 'denied') {                         // the link itself opens the App Store; nothing of OpenAI's is loaded
      try {
        record('denied');
        if (pixelStarted && typeof window.oaiq === 'function') window.oaiq('consent', false);
        clearOpenAIStorage();
      } catch (err) {}
      return;
    }
    e.preventDefault();                           // "Allow": the page leaves once the pixel has sent, or at maxWaitMs
    try { allowAndGo(url); } catch (err) { goNow(url); }
  }

  function init() {
    dlg = document.getElementById('pl-consent');
    var links = document.querySelectorAll('a[data-store]');
    for (var i = 0; i < links.length; i++) links[i].addEventListener('click', onStoreClick);
    var openers = document.querySelectorAll('[data-pl-open]');
    for (var j = 0; j < openers.length; j++) {
      (function (b) { b.addEventListener('click', function () { showDialog('stay', b); }); })(openers[j]);
    }
    var items = document.querySelectorAll('[data-pl-choices]');   // ship hidden: without this script they would do nothing
    for (var k = 0; k < items.length; k++) items[k].hidden = false;
    if (dlg) dlg.addEventListener('click', onDialogClick);
    document.addEventListener('keydown', function (e) {
      if (dlg && !dlg.hidden && (e.key === 'Escape' || e.key === 'Esc')) hideDialog();  // no answer: nothing loads
    });
    window.addEventListener('hashchange', function () {
      if (window.location.hash === '#privacy-choices') showDialog('stay', null);
    });
    window.addEventListener('storage', function (e) {          // "Don't allow" given in another tab
      if ((e.key === null || e.key === CFG.storeKey) && answerWithdrawnElsewhere()) withdraw();
    });
    window.addEventListener('pageshow', function (e) {         // back from the back-forward cache
      if (!e || !e.persisted) return;
      leaving = false;
      if (answerWithdrawnElsewhere()) withdraw();
    });
    window.addEventListener('resize', function () {
      if (dlg && !dlg.hidden) reserveBarSpace();
    });

    var c = readChoice();
    if (choicesAsked()) {                         // come to change the answer: ask first, start nothing
      if (c !== 'granted') clearOpenAIStorage();
      showDialog('stay', null);
      return;
    }
    if (c === 'granted') { grantSaved = true; startPixel(); }
    else clearOpenAIStorage();                    // nothing of OpenAI's may linger without consent
    if (c === null && (!CFG.askOnlyAdVisitors || cameFromChatGPTAd() || isPixelTestPage())) showDialog('go', null);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
