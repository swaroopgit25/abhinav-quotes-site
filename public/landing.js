(function () {
  var landing = document.getElementById('landing');
  var planner = document.getElementById('planner');

  function openPlanner() {
    landing.classList.add('leaving');            // front page fades out
    setTimeout(function () {
      landing.hidden = true;
      landing.classList.remove('leaving');
      planner.hidden = false;
      planner.classList.remove('enter');
      void planner.offsetWidth;                  // restarts the animation
      planner.classList.add('enter');
      document.dispatchEvent(new Event('planner-open'));  // app.js redraws the plate
      window.scrollTo(0, 0);
            try { history.pushState({ planner: true }, '', location.pathname + location.search); } catch (e) {}   // back swipe now closes the planner, not the site
    }, 450);
  }

  function closePlanner() {
    var de = document.documentElement;
    de.style.scrollBehavior = 'auto';            // jump to the top, never glide down from the planner's scroll position
    de.classList.add('cin-snap');                // hero layers appear in their final state, no fade-in from blank
    planner.hidden = true;
    landing.hidden = false;
    window.scrollTo(0, 0);
    void landing.offsetWidth;                    // lay the page out before the soft fade starts
    landing.classList.add('returning');
    requestAnimationFrame(function () { requestAnimationFrame(function () { de.classList.remove('cin-snap'); de.style.scrollBehavior = ''; }); });
    setTimeout(function () { landing.classList.remove('returning'); }, 380);
  }

  document.querySelectorAll('.plan-btn').forEach(function (b) {
    b.addEventListener('click', function () { if (planner.hidden) openPlanner(); });
  });
   document.getElementById('back-btn').addEventListener('click', function () {
    if (history.state && history.state.planner) history.back();   // popstate below closes the planner
    else closePlanner();
  });
  window.addEventListener('popstate', function () { if (!planner.hidden) closePlanner(); });   // phone back swipe / browser back
  document.querySelectorAll('.nav nav a, .nav .brand').forEach(function (a) {
       a.addEventListener('click', function () {
      if (planner.hidden) return;
      try { if (history.state && history.state.planner) history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      closePlanner();
    });
  });

  // phone menu closes after a tap (same as the old site)
  document.querySelector('.nav nav').addEventListener('click', function (e) {
    if (e.target.closest('a, button')) this.classList.remove('open');
  });

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // sections fade in as you scroll (same effect as the old site)
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: .08 });
    document.querySelectorAll('.section, .hero-copy').forEach(function (x) {
      x.classList.add('reveal');
      io.observe(x);
    });
  }
    // gallery videos play only while on screen, so they don't slow down the intro
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: .25 });
       var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;   // reduced motion: videos wait for the visitor
    if (!calm) document.querySelectorAll('.video-tile video').forEach(function (v) { vio.observe(v); });
  }
    // marquee: repeat the text so the strip never runs empty
  var mq = document.querySelector('.marquee div');
  if (mq) {
    var one = mq.innerHTML.trim().replace(/✦/g, '<i>✦</i>');   // stars get their own style
    mq.innerHTML = new Array(13).join('<span>' + one + '</span>');
  }
})();