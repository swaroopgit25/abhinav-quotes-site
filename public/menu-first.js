/* Planner: choose one or more MEALS first. For Lunch and Dinner, each one then gets its own
   Standard Menu or All Events Menu choice. Standard Menu = one dish from each section.
   (No prices are shown on the website: the price is finalised with the owner.) EDIT THE SETTINGS BELOW. */
(function () {
  'use strict';

  /* ---------------- SETTINGS: edit here ---------------- */
  var STANDARD_MEALS = ['Lunch', 'Dinner'];  // meals that offer the Standard / All Events choice
  var LIMITS = [                            // [category in menu.js, how many allowed, name used in the message]
    ['Sweets', 1, 'sweet'],
    ['Hot Snacks', 1, 'hot snack'],
    ['Rice', 1, 'rice'],
    ['Biryani Rice', 1, 'biryani rice'],
    ['South Indian Curries', 1, 'South Indian curry'],
    ['North Indian Curries', 1, 'North Indian curry'],
    ['South Indian Fry', 1, 'South Indian fry'],
    ['Dal Items', 1, 'dal'],
    ['South Indian Liquids', 1, 'liquid (sambar, rasam)']
  ];
  var FREE = ['Default Items', 'Water Bottles'];   // can be picked with no limit
  /* ------------------------------------------------------ */

    var OWNER = 'Mrs. Vuppala Jagadeeswari';  // the All Events Menu quotation goes to her

  var meal = document.getElementById('q-meal');
  var form = document.getElementById('quote-form');
  var mealLeg = document.getElementById('qp-meal-l');   // made by quote-picker.js
  var sesLeg = document.getElementById('qp-ses-l');
  var list = document.getElementById('items-list');
  var builder = document.querySelector('.builder');
  var appBox = document.getElementById('app');
  if (!meal || !form || !mealLeg || !list || !builder || !window.setMealFilter || !window.getPicked) return;

   var modes = {};             // per meal: 'standard' or 'all' (missing = not chosen yet)
  function curMode() { return modes[meal.value] || null; }
  function chosenMeals() { return window.selectedMealNames ? window.selectedMealNames() : []; }

    /* CHANGE 1: the page shows ONLY the meal question first. */
  var planner = document.getElementById('planner');
  var opened = false;         // have the steps been shown yet?
  
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function norm(s) { return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function offers(m) { return STANDARD_MEALS.indexOf(m) >= 0; }
 function isStd(m) { return modes[m] === 'standard' && offers(m); }
  function ruleFor(cat) { for (var i = 0; i < LIMITS.length; i++) if (norm(LIMITS[i][0]) === norm(cat)) return LIMITS[i]; return null; }
  function stdCats() { return LIMITS.map(function (l) { return l[0]; }).concat(FREE); }
  function count(cat) { return window.getPicked().filter(function (p) { return norm(p.cat) === norm(cat); }).length; }
  function say(n, word) { return (n === 1 ? 'one' : n) + ' ' + word + (n > 1 ? 's' : ''); }

  /* ---- linked sections: Rice, Biryani Rice, North curry, South curry ----
     Usual plate: 1 rice, 1 biryani rice, 1 North curry, 1 South curry.
     2 rice (no biryani rice)  -> no North curry, up to 2 South curries.
     2 biryani rice (no rice)  -> no South curry, up to 2 North curries. */
  var RICE = 'Rice', BIR = 'Biryani Rice', NORTH = 'North Indian Curries', SOUTH = 'South Indian Curries';
  function same(a, b) { return norm(a) === norm(b); }
  function isCombo(cat) { return same(cat, RICE) || same(cat, BIR) || same(cat, NORTH) || same(cat, SOUTH); }
  function combo(cat, d) {                       // the four counts, after adding d to cat
    var c = { r: count(RICE), b: count(BIR), n: count(NORTH), s: count(SOUTH) };
    if (same(cat, RICE)) c.r += d; else if (same(cat, BIR)) c.b += d;
    else if (same(cat, NORTH)) c.n += d; else if (same(cat, SOUTH)) c.s += d;
    return c;
  }
  function comboOk(c) {
    if (c.r === 2 && c.b === 0) return c.n === 0 && c.s <= 2;
    if (c.b === 2 && c.r === 0) return c.s === 0 && c.n <= 2;
    return c.r <= 1 && c.b <= 1 && c.n <= 1 && c.s <= 1;
  }
  function comboMax(cat) {                       // most dishes allowed in this section right now
    var k = count(cat), c = combo(cat, 0);
    if (c.r + c.b + c.n + c.s === 0) return 1;   // nothing chosen yet: show the usual 1
    var m = k;
    while (m < 2 && comboOk(combo(cat, m + 1 - k))) m++;
    return m;
  }
  function comboWhyNot(cat) {                    // why this pick is not allowed
    var c = combo(cat, 0);
    if (same(cat, RICE)) {
      if (c.r >= 2) return 'You can choose up to two rice.';
      if (c.b === 2) return 'Two biryani rice means no plain rice. Remove one biryani rice first.';
      if (c.b > 0) return 'Two rice cannot go with biryani rice. Remove your biryani rice first, or keep one rice.';
      if (c.n > 0) return 'Two rice means no North Indian curry. Remove your North Indian curry first.';
    } else if (same(cat, BIR)) {
      if (c.b >= 2) return 'You can choose up to two biryani rice.';
      if (c.r === 2) return 'Two rice means no biryani rice. Remove one rice first.';
      if (c.r > 0) return 'Two biryani rice cannot go with plain rice. Remove your rice first, or keep one biryani rice.';
      if (c.s > 0) return 'Two biryani rice means no South Indian curry. Remove your South Indian curry first.';
    } else if (same(cat, NORTH)) {
      if (c.n >= 2) return 'You can choose up to two North Indian curries.';
      if (c.r === 2) return 'Two rice means no North Indian curry. Remove one rice to add one.';
      return 'To choose two North Indian curries, pick two biryani rice and no plain rice.';
    } else if (same(cat, SOUTH)) {
      if (c.s >= 2) return 'You can choose up to two South Indian curries.';
      if (c.b === 2) return 'Two biryani rice means no South Indian curry. Remove one biryani rice to add one.';
      return 'To choose two South Indian curries, pick two rice and no biryani rice.';
    }
    return 'That choice is not available with your current picks.';
  }

  /* ---- 1. the block at the top: meal tiles (pick one or more) + a menu choice for each Lunch / Dinner ---- */
  var sec = el('section', 'quote-form mf'); sec.id = 'mf'; sec.setAttribute('aria-labelledby', 'mf-h');
  sec.appendChild(el('p', 'step-no', 'Start here'));
  var h = el('h3', '', 'What meal is it for?'); h.id = 'mf-h'; sec.appendChild(h);
  sec.appendChild(el('p', 'qf-help', 'Choose one or more meals. We then show the dishes that suit each one.'));

  var grid = el('div', 'qf-grid mf-grid'); sec.appendChild(grid);
  grid.appendChild(mealLeg.parentNode);                        // the meal tiles move here (they keep working)
  if (sesLeg) grid.appendChild(sesLeg.parentNode);             // Breakfast: morning / night

  // one row per chosen Lunch / Dinner: "Which menu would you like?" with two cards
  var typeBox = el('div', 'qf-pick wide mf-type'); typeBox.hidden = true;
  grid.appendChild(typeBox);
  var OPTIONS = [
       { id: 'standard', title: 'Standard Menu', text: 'Our set menu. One dish from each section. Quick and simple to choose.' },
    { id: 'all', title: 'All Events Menu', text: 'Our full menu for weddings and big celebrations. Pick any dishes you like. We call you to confirm the price.' }
  ];
  var need = el('p', 'mf-need'); need.setAttribute('role', 'status'); need.hidden = true;
  typeBox.appendChild(need);
  var rows = el('div', 'mf-rows'); typeBox.insertBefore(rows, need);
  function buildRows() {
    rows.innerHTML = '';
    chosenMeals().filter(offers).forEach(function (m, n) {
      var row = el('div', 'mf-row'); row.dataset.meal = m;
      var lg = el('span', 'qf-legend'); lg.id = 'mf-type-l' + n;
      lg.appendChild(el('b', 'mf-row-meal', window.showMeal ? window.showMeal(m) : m)); lg.appendChild(document.createTextNode(' '));
      lg.appendChild(el('span', '', 'Which menu would you like?'));
      var cards = el('div', 'qp-meals'); cards.setAttribute('role', 'radiogroup'); cards.setAttribute('aria-labelledby', lg.id);
      OPTIONS.forEach(function (o, k) {
        var b = el('button', 'qp-meal'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.id = o.id;
        b.setAttribute('aria-checked', modes[m] === o.id ? 'true' : 'false');
        b.tabIndex = modes[m] === o.id || (!modes[m] && k === 0) ? 0 : -1;
        b.appendChild(el('b', '', o.title)); b.appendChild(el('small', '', o.text));
                b.addEventListener('click', function () { setMode(o.id, m); copyMode(o.id, m); });
        cards.appendChild(b);
      });
      cards.addEventListener('keydown', function (e) {
        var items = Array.prototype.slice.call(cards.querySelectorAll('[role="radio"]')), i = items.indexOf(document.activeElement);
        if (i < 0) return;
        var t = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') t = (i + 1) % items.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') t = (i - 1 + items.length) % items.length;
        if (t === null) return;
        e.preventDefault(); items[t].focus(); items[t].click();
      });
      row.appendChild(lg); row.appendChild(cards);
      rows.appendChild(row);
    });
  }

  form.parentNode.insertBefore(sec, form);

  /* a calm hint under the meal card, shown only while a Lunch / Dinner menu choice is still missing */
  var wait = el('div', 'mf-wait'); wait.setAttribute('aria-hidden', 'true');
  wait.innerHTML = '<svg viewBox="-60 -60 120 120" width="96" height="96" fill="none" stroke="currentColor" stroke-width="1">' +
    '<g><path d="M0-48C13-26 13-11 0 0C-13-11-13-26 0-48Z"/><path d="M0-48C13-26 13-11 0 0C-13-11-13-26 0-48Z" transform="rotate(90)"/>' +
    '<path d="M0-48C13-26 13-11 0 0C-13-11-13-26 0-48Z" transform="rotate(180)"/><path d="M0-48C13-26 13-11 0 0C-13-11-13-26 0-48Z" transform="rotate(270)"/>' +
    '<path d="M0-48C13-26 13-11 0 0C-13-11-13-26 0-48Z" transform="rotate(45) scale(.55)"/><path d="M0-48C13-26 13-11 0 0C-13-11-13-26 0-48Z" transform="rotate(135) scale(.55)"/>' +
    '<path d="M0-48C13-26 13-11 0 0C-13-11-13-26 0-48Z" transform="rotate(225) scale(.55)"/><path d="M0-48C13-26 13-11 0 0C-13-11-13-26 0-48Z" transform="rotate(315) scale(.55)"/></g>' +
    '<circle r="3"/></svg>';
  wait.appendChild(el('p', '', 'Pick a meal above, and your event form opens here.'));
  sec.parentNode.insertBefore(wait, sec.nextSibling);

  /* ---- 2. the notes under the dishes (for the meal that is on screen). No price, no total. ---- */
  var note = el('div', 'mf-std'); note.hidden = true;
  note.appendChild(el('p', 'mf-std-h', 'Standard Menu'));
  note.appendChild(el('p', '', 'One dish from each section'));
  var more = el('button', 'mf-link', 'Want more choices? Switch to the All Events Menu'); more.type = 'button';
  more.addEventListener('click', function () { setMode('all', meal.value); sec.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  note.appendChild(more);
  builder.parentNode.insertBefore(note, builder.nextSibling);
  var noteAll = el('div', 'mf-std'); noteAll.hidden = true;
  noteAll.appendChild(el('p', 'mf-std-h', 'All Events Menu'));
  noteAll.appendChild(el('p', '', 'Choose whatever you prefer from the full menu. When you send your quotation, it goes to ' + OWNER + ', and you can discuss and finalise the price with her.'));
  var fewer = el('button', 'mf-link', 'Switch to the Standard Menu'); fewer.type = 'button';
  fewer.addEventListener('click', function () { setMode('standard', meal.value); sec.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  noteAll.appendChild(fewer);
  note.parentNode.insertBefore(noteAll, note.nextSibling);

  // "You can choose: 1 - Sweet, ..." sits right above the dishes while the Standard Menu is on screen
  var counts = el('div', 'mf-counts'); counts.hidden = true; counts.setAttribute('aria-live', 'polite');
  builder.parentNode.insertBefore(counts, builder);

  /* ---- 3. the small message at the bottom of the screen ---- */
  var toast = el('div', 'mf-toast'); toast.setAttribute('role', 'status'); toast.hidden = true;
  document.body.appendChild(toast);
  var toastTimer = 0;
  function warn(text, noLink) {
    toast.textContent = text + ' ';
    if (!noLink) {
      var sw = el('button', 'mf-link', 'Switch to the All Events Menu'); sw.type = 'button';
      sw.addEventListener('click', function () { setMode('all', meal.value); sec.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      toast.appendChild(sw);
    }
    toast.hidden = false;
    toast.classList.remove('show'); void toast.offsetWidth; toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 7000);
  }

  /* ---- 4. the rules (they apply to the meal that is on screen) ---- */
  var WATER = /bisleri|tata/i;   // water bottles that get the "charged extra" note (write /bisleri|tata|mineral/i to include the can too)
  window.beforePick = function (dish) {                          // app.js asks this before adding a dish
    if (dish && /water/i.test(dish.cat || '') && WATER.test(dish.en || '')) warn('Water bottles are charged extra. The amount will be confirmed in your final quotation.', true);
    if (!isStd(meal.value)) return true;
    var r = ruleFor(dish.cat);
    if (!r) return true;                                         // Default Items and Water Bottles: no limit
    if (isCombo(r[0])) {                                         // rice / biryani / North / South depend on each other
      if (comboOk(combo(r[0], 1))) return true;
      warn(comboWhyNot(r[0])); return false;
    }
    if (count(r[0]) >= r[1]) { warn('Our standard menu serves only ' + say(r[1], r[2]) + '.'); return false; }
    return true;
  };
  window.beforeUnpick = function (dish) {                        // app.js asks this before removing a dish
    if (!isStd(meal.value)) return true;
    var r = ruleFor(dish.cat);
    if (!r || !isCombo(r[0]) || comboOk(combo(r[0], -1))) return true;
    if (same(r[0], RICE)) warn('Remove one South Indian curry first. One rice allows only one South Indian curry.', true);
    else if (same(r[0], BIR)) warn('Remove one North Indian curry first. One biryani rice allows only one North Indian curry.', true);
    else warn('That change is not allowed with your current picks.', true);
    return false;
  };

  window.menuModeOf = function (m) { return offers(m) && modes[m] ? modes[m] : ''; };   // 'standard', 'all' or '' (sent with each meal)
  window.menuModeNeeded = function (m) { return offers(m) && !modes[m]; };                  // quote-form.js: Lunch / Dinner must have a choice
  window.menuModeLabel = function (m) {                          // quote-form.js adds this to the meal name (PDF, email, WhatsApp)
    if (!offers(m)) return '';
    if (modes[m] === 'standard') return ' - Standard Menu';
    if (modes[m] === 'all') return ' - All Events Menu';
    return '';
  };

  var origSet = window.setMealFilter;
  window.setMealFilter = function (cats, m) {                    // the Standard Menu shows only its own sections
    if (isStd(m)) cats = stdCats();
    origSet(cats, m);
    sync();
  };

  function setMode(id, m) {
    if (modes[m] === id) return;
    var had = m === meal.value && window.getPicked().length > 0;
    modes[m] = id;
    if (m === meal.value) {
      window.clearPicked();                                      // start again under the new rules
      window.setMealFilter(window.MEALS[m].cats, m);
      toast.hidden = true;
      if (had) { warn('Menu changed, so your dishes were cleared. Pick again below.', true); }
      else if (id === 'standard') warn('Standard Menu. Pick one dish from each section. Tap a picked dish to change it.', true);
    } else sync();
  }

    // Lunch and Dinner usually share one menu: choosing it for one fills the other if it is still empty
  function copyMode(id, m) {
    chosenMeals().filter(offers).forEach(function (x) { if (x !== m && !modes[x]) setMode(id, x); });
  }

  function sync() {
    var m = meal.value, chosen = chosenMeals();
    buildRows();
    typeBox.hidden = !chosen.some(offers);
    var missing = chosen.filter(function (x) { return window.menuModeNeeded(x); });
    if (!missing.length) need.hidden = true;
    var std = !!active() && isStd(m);
    counts.hidden = !std; note.hidden = !std;
    noteAll.hidden = !(active() && modes[m] === 'all' && offers(m));
    if (!std) toast.hidden = true;
    if (std) paintCounts();
    paintHint();
    openSteps();
  }
  function active() { return chosenMeals().indexOf(meal.value) >= 0; }

  /* open the steps once at least one meal is chosen and every chosen Lunch / Dinner has a menu */
  function ready() { return chosenMeals().length > 0 && chosenMeals().every(function (x) { return !window.menuModeNeeded(x); }); }
  function openSteps() {
    if (opened || !planner || !ready()) return;
    opened = true;
    planner.classList.remove('await-meal');
    planner.classList.add('mf-opening');
    setTimeout(function () { planner.classList.remove('mf-opening'); }, 1000);
    document.dispatchEvent(new Event('planner-open'));   // replays the plate animation
    setTimeout(function () { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150);
  }
  if (planner) planner.classList.add('await-meal');      // start with only the meal question showing

  function paintHint() {
    wait.hidden = opened || !chosenMeals().length || ready();
    wait.lastChild.textContent = 'Now choose the Standard Menu or the All Events Menu, and your event form opens here.';
  }

  function paintCounts() {
    counts.textContent = '';
    counts.appendChild(el('span', 'mf-counts-l', 'You can choose:'));
    LIMITS.forEach(function (r) {
      var max = isCombo(r[0]) ? comboMax(r[0]) : r[1];
      var n = count(r[0]), name = r[2].charAt(0).toUpperCase() + r[2].slice(1);
      var c = el('span', 'mf-chip' + (n >= max ? ' done' : ''), max === 0 ? name + ' not available now' : max + ' - ' + name);
      counts.appendChild(c);
    });
  }
  if (appBox && 'MutationObserver' in window) {
    new MutationObserver(function () { if (isStd(meal.value) && active()) paintCounts(); }).observe(appBox, { childList: true, subtree: true });
  }

  /* quote-form.js asks for the missing menu choice when the customer presses "Get my quotation" */
  document.addEventListener('mealsselect', sync);
  meal.addEventListener('change', sync);
  sync();
})();
