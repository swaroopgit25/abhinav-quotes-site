/* Planner: visual meal tiles.
   The original <select id="q-meal"> stays in the page and remains the source of truth,
   so the quotation, WhatsApp message and /api/quote keep working exactly as before.
   (Event time is the plain #q-time dropdown; there are no time slot tiles any more.) */
(function () {
  'use strict';
  var meal = document.getElementById('q-meal');
  var grid = document.querySelector('.qf-grid');
  if (!meal || !grid) return;
  var mealLab = meal.closest('label');
  if (!mealLab) return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function clock(h, m) { return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  function range(name) {
    var r = window.MEALS && window.MEALS[name];
    if (!r) return '';
    var a = r.from.split(':'), b = r.to.split(':');
    return clock(+a[0], +a[1]) + ' to ' + clock(+b[0], +b[1]);
  }
  function fire(select) { select.dispatchEvent(new Event('change', { bubbles: true })); }

  /* roving radio group: arrows move + select, Home/End jump */
  function radios(group, onPick) {
    group.addEventListener('keydown', function (e) {
      var items = Array.prototype.slice.call(group.querySelectorAll('[role="radio"]'));
      var i = items.indexOf(document.activeElement);
      if (i < 0) return;
      var t = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') t = (i + 1) % items.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') t = (i - 1 + items.length) % items.length;
      else if (e.key === 'Home') t = 0;
      else if (e.key === 'End') t = items.length - 1;
      if (t === null) return;
      e.preventDefault();
      items[t].focus();
      onPick(items[t]);
    });
  }
  function mark(group, chosen) {
    var items = group.querySelectorAll('[role="radio"]'), any = false;
    Array.prototype.forEach.call(items, function (b) {
      var on = b === chosen;
      if (on) any = true;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    if (!any && items[0]) items[0].tabIndex = 0;
  }

  /* ---- meal tiles ---- */
  var mealBox = el('div', 'qf-pick wide');
  var mealLeg = el('span', 'qf-legend', 'Meals'); mealLeg.id = 'qp-meal-l';
var mealGrp = el('div', 'qp-meals'); mealGrp.setAttribute('role', 'group'); mealGrp.setAttribute('aria-labelledby', 'qp-meal-l');
  mealBox.appendChild(mealLeg); mealBox.appendChild(mealGrp);
  Array.prototype.forEach.call(meal.options, function (o) {
    var b = el('button', 'qp-meal'); b.type = 'button'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', 'false'); b.dataset.value = o.value;   // tick as many meals as needed
    b.appendChild(el('b', '', o.text));
       var hasSessions = window.MEALS && window.MEALS[o.value] && window.MEALS[o.value].sessions;
    var r = hasSessions ? 'Morning or night' : range(o.value); if (r) b.appendChild(el('small', '', r));
    b.addEventListener('click', function () { pickMeal(b); });
    mealGrp.appendChild(b);
  });
    var keep = el('p', 'qf-help mf-keep', 'Keep at least one meal selected.'); keep.setAttribute('role', 'status'); keep.hidden = true;
  mealBox.appendChild(keep);
  var keepTimer = 0;
  function pickMeal(b) {
    var ok = window.mealSel.toggle(b.dataset.value);
    if (ok === false) {
      keep.hidden = false; clearTimeout(keepTimer); keepTimer = setTimeout(function () { keep.hidden = true; }, 4000);
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    } else keep.hidden = true;
  }
  function syncMeal() {
    Array.prototype.forEach.call(mealGrp.children, function (b) {
      b.setAttribute('aria-checked', window.mealSel.has(b.dataset.value) ? 'true' : 'false');
    });
  }

    /* ---- Breakfast: Morning / Night tabs (shown only when Breakfast is one of the chosen meals) ---- */
  var sesBox = el('div', 'qf-pick wide'); sesBox.hidden = true;
  var sesLeg = el('span', 'qf-legend', 'Breakfast time'); sesLeg.id = 'qp-ses-l';
  var sesGrp = el('div', 'qp-meals'); sesGrp.setAttribute('role', 'radiogroup'); sesGrp.setAttribute('aria-labelledby', 'qp-ses-l');
  sesBox.appendChild(sesLeg); sesBox.appendChild(sesGrp);
  function sesRange(name) {
    var m = window.MEALS && window.MEALS.Breakfast && window.MEALS.Breakfast.sessions;
    if (!m || !m[name]) return '';
    var a = m[name].from.split(':'), b = m[name].to.split(':');
    return clock(+a[0], +a[1]) + ' to ' + clock(+b[0], +b[1]);
  }
  ['Morning', 'Night'].forEach(function (n) {
    var b = el('button', 'qp-meal'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.value = n;   // Morning or Night: only one
    b.appendChild(el('b', '', n)); b.appendChild(el('small', '', sesRange(n)));
    b.addEventListener('click', function () { pickSession(b); });
    sesGrp.appendChild(b);
  });
  function pickSession(b) {
    window.mealSession = b.dataset.value;
    if (window.refillTimes) window.refillTimes();
    syncSession();
  }
  function syncSession() {
    var chosen = null;
    Array.prototype.forEach.call(sesGrp.children, function (b) { if (b.dataset.value === window.mealSession) chosen = b; });
    mark(sesGrp, chosen);
    sesBox.hidden = !window.mealSel.has('Breakfast');
  }
  radios(sesGrp, pickSession);

  /* ---- put them in the form, hide the plain dropdown (kept in the page) ---- */
  grid.insertBefore(mealBox, mealLab);
  grid.insertBefore(sesBox, mealLab);
  mealLab.classList.add('qf-synced');
  grid.classList.add('has-pickers');
  document.addEventListener('mealsselect', function () { syncMeal(); syncSession(); });
  syncMeal();
  syncSession();
})();
