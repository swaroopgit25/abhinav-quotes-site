(function () {
  const $ = function (id) { return document.getElementById(id); };
    // Lunch and Dinner share one list (no Fruit Juices, no Saree Items). EDIT HERE.
  const MAIN_MEAL = ['Sweets', 'Hot Snacks', 'Snacks', 'Roti', 'Rice', 'Biryani Rice', 'North Indian Curries',
    'South Indian Curries', 'South Indian Fry', 'South Indian Liquids', 'Dal Items', 'Raitas', 'Chat Items', 'Soups',
    'Pickles & Chutneys', 'Podulu', 'Tiffins', 'Hot Drinks', 'Ice Creams', 'Special Items', 'Default Items', 'Water Bottles'];

  // Meal -> which dish categories to show, and the time range for Event time. EDIT HERE.
  const MEALS = {
    'Welcome Drinks':    { cats: ['Fruit Juices & Fruit Chat'], from: '10:00', to: '21:00' },
    'Breakfast': { cats: ['Sweets', 'South Indian Liquids', 'Pickles & Chutneys', 'Podulu', 'Tiffins', 'Hot Drinks', 'Water Bottles'], from: '06:00', to: '11:00',
      sessions: { Morning: { from: '06:00', to: '11:00' }, Night: { from: '19:00', to: '23:00' } } },
    'Lunch':             { cats: MAIN_MEAL, from: '11:00', to: '15:00' },
    'Snacks / High Tea': { cats: ['Sweets', 'Hot Snacks', 'Chat Items', 'Fruit Juices & Fruit Chat', 'Hot Drinks', 'Special Items', 'Water Bottles'], from: '15:00', to: '19:00' },
    'Dinner':            { cats: MAIN_MEAL, from: '19:00', to: '23:00' },
    'Saree':             { cats: ['Sweets', 'Saree Items', 'Special Items'], from: '09:00', to: '21:00' }
    
  };
    window.MEALS = MEALS;   // read by quote-picker.js for the meal tiles
      const SHOW = { 'Breakfast': 'Tiffins' };
  const show = function (n) { return SHOW[n] || n; };
    window.showMeal = show;
  const EVENTS = ['Wedding / Reception', 'Engagement', 'Birthday Party', 'Housewarming', 'Baby Shower / Seemantham',
    'Saree / Half Saree Function', 'Pooja / Festival', 'Corporate Event', 'Other'];
  const WHATSAPP = '917794093779';

  function fill(sel, values, placeholder) {
    sel.innerHTML = '';
    if (placeholder) sel.appendChild(new Option(placeholder, ''));
    values.forEach(function (v) { sel.appendChild(new Option(v, v)); });
  }
  function label(h, m) { return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  function times(from, to) {
    const out = [];
    let h = +from.split(':')[0], m = +from.split(':')[1];
    const end = +to.split(':')[0] * 60 + +to.split(':')[1];
    while (h * 60 + m <= end) { out.push(label(h, m)); m += 30; if (m >= 60) { m -= 60; h++; } }
    return out;
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // ---- fill the dropdowns ----
  fill($('q-type'), EVENTS);
  fill($('q-meal'), Object.keys(MEALS));
    Array.prototype.forEach.call($('q-meal').options, function (o) { o.text = show(o.value); });

  const today = new Date();
  $('q-date').min = today.toISOString().slice(0, 10);
  $('q-date').value = today.toISOString().slice(0, 10);

    // ---- which meals the customer chose (one or more) ----
  window.mealSession = 'Morning';
  const sel = [];                    // chosen meals, in the order of MEALS above
  const store = {};                  // per meal: { picked, style, plate, time }
  const order = Object.keys(MEALS);
  let active = null;                 // the meal whose dishes are on screen right now
  function rec(n) { return store[n] || (store[n] = { picked: [], style: null, plate: '', time: '', guests: '', staff: 0, boys: 0, girls: 0 }); }
  function mealRange(name) { const m = MEALS[name]; return m.sessions ? (m.sessions[window.mealSession] || m.sessions.Morning) : m; }
  function mealLabel(name) {
   const base = MEALS[name].sessions ? show(name) + ' (' + window.mealSession + ')' : show(name);
    return base + (window.menuModeLabel ? window.menuModeLabel(name) : '');
  }

  // one Event time dropdown for every chosen meal (the plain #q-time stays hidden)
  const timeLab = $('q-time').closest('label');
  timeLab.classList.add('qf-synced');
  $('q-guests').closest('label').classList.add('qf-synced');   // the single guests box is replaced by one box per meal (below)
    // one tidy card per chosen meal: meal name | time | guests (replaces the long list of loose boxes)
  const rowsHead = el('h4', 'qf-sub wide', 'Time and guests for each meal'); rowsHead.id = 'mt-head'; rowsHead.hidden = true;
  const rowsBox = el('div', 'mt-rows wide'); rowsBox.id = 'mt-rows'; rowsBox.hidden = true;
  const guestLab = $('q-guests').closest('label');
  guestLab.parentNode.insertBefore(rowsHead, guestLab.nextSibling);
  rowsHead.parentNode.insertBefore(rowsBox, rowsHead.nextSibling);
  function mirrorTime() {
    if (!active) return;
    const r = mealRange(active);
    fill($('q-time'), times(r.from, r.to), 'Select time');
    $('q-time').value = rec(active).time || '';
  }
    function renderTimes() {
    rowsBox.innerHTML = '';
    rowsHead.hidden = rowsBox.hidden = !sel.length;
    sel.forEach(function (n) {
      const row = el('div', 'mt-row');
      row.appendChild(el('b', 'mt-name', show(n)));

      const tl = el('label', 'mt-field'); tl.appendChild(el('span', '', 'Event time'));
      const s = document.createElement('select'); s.dataset.meal = n;
      const r = mealRange(n);
      fill(s, times(r.from, r.to), 'Select time');
      if (rec(n).time && Array.prototype.some.call(s.options, function (o) { return o.value === rec(n).time; })) s.value = rec(n).time;
      else rec(n).time = '';
      s.addEventListener('change', function () { rec(n).time = s.value; mirrorTime(); });
      tl.appendChild(s);

      const gl = el('label', 'mt-field'); gl.appendChild(el('span', '', 'Number of guests'));
      const gi = document.createElement('input');
      gi.type = 'number'; gi.min = '1'; gi.inputMode = 'numeric'; gi.placeholder = 'e.g. 150'; gi.dataset.meal = n;
      gi.value = rec(n).guests || '';
      gi.addEventListener('input', function () { rec(n).guests = gi.value.trim(); syncGuests(); });
      gl.appendChild(gi);

      row.appendChild(tl); row.appendChild(gl); rowsBox.appendChild(row);
    });
    if (sel.length > 1) {      // one tap copies the guest number to every meal
      const same = el('button', 'mt-same', 'Same number of guests for every meal'); same.type = 'button';
      same.addEventListener('click', function () {
        let v = ''; sel.forEach(function (n) { if (!v && rec(n).guests) v = rec(n).guests; });
        if (!v) { const f = rowsBox.querySelector('input'); if (f) f.focus(); return; }
        sel.forEach(function (n) { rec(n).guests = v; });
        Array.prototype.forEach.call(rowsBox.querySelectorAll('input[data-meal]'), function (i) { i.value = v; });
        syncGuests();
      });
      rowsBox.appendChild(same);
    }
    syncGuests();
  }
  // the hidden #q-guests keeps the biggest crowd, so anything that still reads one guest number gets a sensible one
  function syncGuests() {
    let top = 0; sel.forEach(function (n) { top = Math.max(top, parseInt(rec(n).guests, 10) || 0); });
    $('q-guests').value = top ? String(top) : '';
  }
  window.refillTimes = function () { renderTimes(); mirrorTime(); };

  function onMeal() {
    const n = $('q-meal').value;
    mirrorTime();
    window.setMealFilter(MEALS[n].cats, n);
  }
  $('q-meal').addEventListener('change', onMeal);
  onMeal();

  // ---- tabs in "Pick your dishes": one per chosen meal (shown when there are two or more) ----
  const tabBox = el('div', 'meal-tabs'); tabBox.setAttribute('role', 'tablist'); tabBox.setAttribute('aria-label', 'Meals'); tabBox.hidden = true;
  document.querySelector('.builder').parentNode.insertBefore(tabBox, document.querySelector('.builder'));
  function renderTabs() {
    tabBox.innerHTML = '';
    tabBox.hidden = sel.length < 2;
    sel.forEach(function (n) {
      const b = el('button', 'mt-tab' + (n === active ? ' active' : '')); b.type = 'button'; b.dataset.meal = n;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', n === active ? 'true' : 'false'); b.tabIndex = n === active ? 0 : -1;
      b.appendChild(el('span', 'mt-name', show(n)));
      b.appendChild(el('span', 'mt-n', '0'));
      b.addEventListener('click', function () { activate(n); });
      tabBox.appendChild(b);
    });
    countTabs();
  }
  function countTabs() {
    Array.prototype.forEach.call(tabBox.children, function (b) {
      const n = b.dataset.meal, c = n === active ? window.getPicked().length : rec(n).picked.length;
      b.lastChild.textContent = String(c);
      b.classList.toggle('empty', c === 0);
    });
  }
  document.addEventListener('pickedchange', countTabs);
  tabBox.addEventListener('keydown', function (e) {
    const items = Array.prototype.slice.call(tabBox.children), i = items.indexOf(document.activeElement);
    if (i < 0) return;
    let t = null;
    if (e.key === 'ArrowRight') t = (i + 1) % items.length; else if (e.key === 'ArrowLeft') t = (i - 1 + items.length) % items.length;
    if (t === null) return;
    e.preventDefault(); items[t].click(); tabBox.children[t].focus();
  });

  function leave(name) {
    const r = rec(name);
    r.picked = window.getPicked().slice();
    r.style = window.getPlateStyle ? window.getPlateStyle() : null;
    r.plate = '';
    if (r.picked.length) plateImage().then(function (png) { r.plate = png; });
  }
  function activate(name) {
    if (name === active || !MEALS[name]) return;
    if (active) leave(active);
    active = name;
    $('q-meal').value = name;
    $('q-meal').dispatchEvent(new Event('change', { bubbles: true }));
    const r = store[name];
    if (r) { if (window.setPlateStyle) window.setPlateStyle(r.style); window.setPicked(r.picked); }
    renderTabs();
  }
  function announce() { renderTimes(); mirrorTime(); renderTabs(); renderStaff(); renderStyles(); document.dispatchEvent(new Event('mealsselect')); }

  window.mealSel = {
    has: function (n) { return sel.indexOf(n) >= 0; },
    list: function () { return sel.slice(); },
    activate: activate,
    toggle: function (n) {                       // returns false when the last chosen meal is tapped
      const i = sel.indexOf(n);
      if (i >= 0) {
        if (sel.length === 1) return false;
        sel.splice(i, 1);
        if (active === n) { sel.length && activate(sel[0]); }
      } else {
        sel.push(n); sel.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
        if (!active) activate(n);
      }
      announce();
      return true;
    }
  };
  window.selectedMealNames = window.mealSel.list;

   // ---- service & preferences ----
  const pickedValue = function (name) { const r = document.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; };
  const checkedValues = function (name) { return Array.prototype.map.call(document.querySelectorAll('input[name="' + name + '"]:checked'), function (c) { return c.value; }); };
const listText = function (a) { return a.length ? a.join(', ') : 'None'; };

  const extrasText = function (d) {
    const out = d.extras.map(function (e) { return e === 'Live counter' && d.live.length ? 'Live counter (' + d.live.join(', ') + ')' : e; });
    return out.length ? out.join(', ') : 'None';
  };
  const staffText = function (n) { return +n > 0 ? String(+n) : 'Please suggest'; };
    const staffWord = function (d) { return d.staffType === 'Girls' ? 'girls' : (d.staffType === 'Boys & Girls' ? 'boys and girls' : 'boys'); };

    // service staff: one - / + stepper for EACH chosen meal (e.g. 1 for breakfast, 3 for lunch, 2 for snacks, 5 for dinner).
  // The hidden #q-staff holds the total, which the crew animation and the management system read.
  const staff = $('q-staff'), staffRows = $('staff-rows');
  const needsStaff = function (n) { return window.mealNeedsStaff ? window.mealNeedsStaff(n) : true; };
  const clampStaff = function (n) { n = Math.round(+n); return Math.max(0, Math.min(99, isNaN(n) ? 0 : n)); };
    function staffTotal() {
    let t = 0;
    sel.forEach(function (n) { if (needsStaff(n)) { const r = rec(n); r.staff = clampStaff(r.boys) + clampStaff(r.girls); t += r.staff; } });
    staff.value = String(t);
    staff.dispatchEvent(new Event('input', { bubbles: true }));       // planner-motion.js redraws the crew from this
  }
  // how many boys and girls in total, for every chosen meal (planner-motion.js draws the crew from this)
  function staffCounts() {
    let b = 0, g = 0;
    sel.forEach(function (n) { if (needsStaff(n)) { b += clampStaff(rec(n).boys); g += clampStaff(rec(n).girls); } });
    return { boys: b, girls: g };
  }
  window.staffCounts = staffCounts;
  const staffTypeNow = function () { const c = staffCounts(); return c.boys && c.girls ? 'Boys & Girls' : (c.girls ? 'Girls' : 'Boys'); };

    // Service staff: first the customer taps WHICH MEAL, then a drop-down for boys and one for girls appears for that meal.
  let staffMeal = null, staffAuto = false;   // staffAuto: chosen for them because it is the only meal
  const staffBadge = function (n) { const r = rec(n), t = clampStaff(r.boys) + clampStaff(r.girls); return t ? String(t) : ''; };
  function staffSelect(mealName, title, key) {
    const box = el('label', 'staff-who');
    box.appendChild(el('span', 'staff-who-l', title));
    const s = document.createElement('select');
    const have = clampStaff(rec(mealName)[key]);
    for (let i = 0; i <= Math.max(50, have); i++) s.appendChild(new Option(String(i), String(i)));
    s.value = String(have);
    s.addEventListener('change', function () { rec(mealName)[key] = clampStaff(s.value); staffTotal(); paintBadges(); });
    box.appendChild(s);
    return box;
  }
  let staffChips = null, staffPick = null, staffMeals = [];
  function paintBadges() {   // the gold number on each meal = how many staff it has
    if (!staffChips) return;
    Array.prototype.forEach.call(staffChips.children, function (b, i) {
      const n = staffMeals[i], on = n === staffMeal, t = staffBadge(n);
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.lastChild.textContent = t; b.lastChild.hidden = !t;
    });
  }
  function paintStaffPick() {   // the drop-downs for the chosen meal
    staffPick.innerHTML = '';
    if (!staffMeal) { staffPick.appendChild(el('p', 'staff-empty', 'Choose a meal above to set its service staff.')); return; }
    staffPick.appendChild(el('b', 'staff-for', show(staffMeal)));
    const pair = el('div', 'staff-pair');
    pair.appendChild(staffSelect(staffMeal, 'Boys', 'boys'));
    pair.appendChild(staffSelect(staffMeal, 'Girls', 'girls'));
    staffPick.appendChild(pair);
  }
  function renderStaff() {
    staffRows.innerHTML = '';
    staffMeals = sel.filter(needsStaff);
    if (staffMeals.indexOf(staffMeal) < 0) staffMeal = null;
    if (staffMeals.length === 1) { staffMeal = staffMeals[0]; staffAuto = true; }   // only one meal: nothing to choose
    else if (staffAuto) { staffMeal = null; staffAuto = false; }                    // two or more meals: customer picks
    if (!staffMeals.length) { staffChips = staffPick = null; staffTotal(); return; }
    staffChips = el('div', 'staff-meals'); staffChips.setAttribute('role', 'radiogroup'); staffChips.setAttribute('aria-labelledby', 'qs-staff-l');
    staffPick = el('div', 'staff-pick');
    staffMeals.forEach(function (n) {
      const b = el('button', 'staff-chip'); b.type = 'button'; b.setAttribute('role', 'radio');
     b.appendChild(el('span', '', show(n)));
      const bd = el('em', 'staff-badge'); bd.hidden = true; b.appendChild(bd);
      b.addEventListener('click', function () { staffMeal = n; staffAuto = false; paintBadges(); paintStaffPick(); });
      staffChips.appendChild(b);
    });
    staffRows.appendChild(staffChips); staffRows.appendChild(staffPick);
    paintBadges(); paintStaffPick();
    staffTotal();
  }

    // serving style: every meal has its own (e.g. Buffet for lunch, Banana-leaf sit-down for dinner)
  const STYLE_OPTS = {
    style:  [['Buffet', 'buffet', 'Guests serve themselves'], ['Table service', 'cloche', 'Served at the table'], ['Banana-leaf sit-down', 'leaf', 'Traditional leaf meal']],
    dstyle: [['Tray service', 'tray', 'Our boys carry glasses on trays'], ['Drinks counter', 'drinkbar', 'Guests pick up a glass at a counter'], ['Dispenser station', 'dispenser', 'Chilled dispensers, self-serve']]
  };
  const styleKind = function (n) { return window.mealStyleKind ? window.mealStyleKind(n) : 'style'; };
  const servingOf = function (n) { const k = styleKind(n); return k ? (rec(n).serve || STYLE_OPTS[k][0][0]) : ''; };
  function renderStyles() {
    [['style', 'style-rows'], ['dstyle', 'dstyle-rows']].forEach(function (pair) {
      const box = $(pair[1]); if (!box) return;
      box.innerHTML = '';
      sel.filter(function (n) { return styleKind(n) === pair[0]; }).forEach(function (n) {
        const row = el('div', 'style-row');
        if (sel.length > 1) row.appendChild(el('b', 'style-meal', show(n)));
        const grp = el('div', 'qs-grid'); grp.setAttribute('role', 'radiogroup'); grp.setAttribute('aria-label', show(n));
        STYLE_OPTS[pair[0]].forEach(function (o) {
          const lab = el('label', 'qs-opt');
          const inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'q-' + pair[0] + '-' + order.indexOf(n); inp.value = o[0];
          inp.checked = servingOf(n) === o[0];
          inp.addEventListener('change', function () { rec(n).serve = o[0]; });
          const card = el('span', 'qs-card');
          const ico = el('span', 'ico'); ico.dataset.ico = o[1];
          card.appendChild(ico); card.appendChild(el('b', '', o[0])); card.appendChild(el('small', '', o[2]));
          lab.appendChild(inp); lab.appendChild(card); grp.appendChild(lab);
        });
        row.appendChild(grp); box.appendChild(row);
      });
    });
    if (window.paintIcons) window.paintIcons();
  }

  // pickup or delivery: a short note under the choice. EDIT THE PICKUP ADDRESS HERE.
  const PICKUP_ADDRESS = '5-1-45, Saheb Nagar, Vanasthalipuram, Hyderabad – 500070';
  function fulfilNote() {
    const delivery = pickedValue('q-fulfil') === 'Delivery by us';
    $('qs-fulfil-note').textContent = !delivery ? 'Collect from ' + PICKUP_ADDRESS + '.'
      : ($('q-address').value.trim() ? 'We’ll deliver to the address above.' : 'Please add your delivery address above.');
  }
  Array.prototype.forEach.call(document.querySelectorAll('input[name="q-fulfil"]'), function (r) { r.addEventListener('change', fulfilNote); });
  $('q-address').addEventListener('input', fulfilNote);
  fulfilNote();

  // ---- build the quotation ----
    function readForm() {
    // steps that are hidden for the chosen meal(s) are not sent (meal-steps.js decides)
    const on = window.stepsOn ? window.stepsOn() : { staff: 1, spice: 1, style: 1, extras: 1 };
       const picks = sel.filter(function (n) { return servingOf(n); }).map(function (n) { return [n, servingOf(n)]; });   // serving style of each meal
    const style = !picks.length ? '' : picks.every(function (x) { return x[1] === picks[0][1]; }) ? picks[0][1]
      : picks.map(function (x) { return x[0] + ': ' + x[1]; }).join(' · ');
    return {
      name: $('q-name').value.trim(), phone: $('q-phone').value.trim(), email: $('q-email').value.trim(),
      address: $('q-address').value.trim(), eventType: $('q-type').value, date: $('q-date').value,
      meal: sel[0] || $('q-meal').value, time: sel[0] ? rec(sel[0]).time : '', guests: $('q-guests').value,
      spice: on.spice ? pickedValue('q-spice') : '', sweet: on.sweet ? pickedValue('q-sweet') : '',
      staff: on.staff ? $('q-staff').value : '', staffType: on.staff ? staffTypeNow() : '', fulfil: pickedValue('q-fulfil'), notes: $('q-notes').value.trim(),
      style: style, extras: on.extras ? checkedValues('q-extra') : [], live: on.extras ? checkedValues('q-live') : [],
      lang: window.LANG || 'en'
    };
  }
    function dishLines(picked) {
    const lines = [], order = [];
    picked.forEach(function (p) { const c = p.cat || window.ZONE_LABELS[p.zone]; if (order.indexOf(c) < 0) order.push(c); });
    order.forEach(function (c) {
      lines.push([c, picked.filter(function (p) { return (p.cat || window.ZONE_LABELS[p.zone]) === c; }).map(function (i) { return i.en; }).join(', ')]);
    });
    return lines;
  }

    // ---- a picture of the plate (leaf + dishes) for the quotation PDF ----
  function plateImage() {
    return new Promise(function (resolve) {
      try {
        const svg = $('vessel');
        if (!svg || !svg.firstChild) return resolve('');
        const clone = svg.cloneNode(true);
        const src = svg.querySelectorAll('*'), dst = clone.querySelectorAll('*');
        const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'opacity', 'font-family', 'font-size',
          'font-weight', 'text-anchor', 'paint-order', 'stroke-linejoin', 'dominant-baseline', 'display', 'visibility'];
        const drop = [];
        for (let i = 0; i < src.length; i++) {            // the picture is made outside the page, so copy the look of each part
          const cs = getComputedStyle(src[i]);
          props.forEach(function (p) { dst[i].style.setProperty(p, cs.getPropertyValue(p)); });
          if (cs.display === 'none' || cs.visibility === 'hidden' || src[i].closest('.slots')) drop.push(dst[i]);   // empty-slot guides
        }
        drop.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        const size = 640;
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', size); clone.setAttribute('height', size);
        const img = new Image();
        const giveUp = setTimeout(function () { resolve(''); }, 5000);
        img.onload = function () {
          try {
            clearTimeout(giveUp);
            const c = document.createElement('canvas'); c.width = size; c.height = size;
            const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, size, size);
            const px = ctx.getImageData(0, 0, size, size).data;        // cut away the empty space around the plate
            let x0 = size, y0 = size, x1 = -1, y1 = -1;
            for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
              if (px[(y * size + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            }
            if (x1 < x0) return resolve('');
            const pad = 10; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(size - 1, x1 + pad); y1 = Math.min(size - 1, y1 + pad);
            const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
            out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
            resolve(out.toDataURL('image/png'));
          } catch (e) { resolve(''); }
        };
        img.onerror = function () { clearTimeout(giveUp); resolve(''); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
      } catch (e) { resolve(''); }
    });
  }

      // ---- every chosen meal, with its dishes ----
  function title(m) { return (m.label || m.meal) + (m.time ? ' · ' + m.time : '') + (m.guests ? ' · ' + m.guests + ' guests' : ''); }
  // plate the customer chose for a meal (only the four leaf plates are listed in the quotation)
  const PLATE_IDS = ['banana', 'yellow', 'green', 'leaf'];
      function plateTypeOf(st) {
    if (st && st.drink) {
      const g = (window.GLASSES || []).filter(function (x) { return x.id === st.glass; })[0];
      return g ? g.label : '';
    }
    const id = st && st.vessel;
    if (PLATE_IDS.indexOf(id) < 0) return '';
    const v = (window.VESSELS || []).filter(function (x) { return x.id === id; })[0];
    return v ? v.label : '';
  }
  function collectMeals() {
      const hasMealStaff = function (meals) { return meals.some(function (m) { return m.staff !== '' && m.staff !== undefined; }); };
    if (active) { const r = rec(active); r.picked = window.getPicked().slice(); r.style = window.getPlateStyle ? window.getPlateStyle() : r.style; }
    return sel.map(function (n) {
           const r = rec(n);
      const hasStaff = needsStaff(n) && (window.stepsOn ? !!window.stepsOn().staff : true);
      return { meal: n, label: mealLabel(n), menu: window.menuModeOf ? window.menuModeOf(n) : '', time: r.time,
        guests: r.guests || '', staff: hasStaff ? clampStaff(r.staff) : '', boys: hasStaff ? clampStaff(r.boys) : '', girls: hasStaff ? clampStaff(r.girls) : '', serving: servingOf(n),plateType: plateTypeOf(r.style), plateKind: (r.style && r.style.drink) ? 'Glass type' : 'Plate type', picked: r.picked,lines: dishLines(r.picked), plate: r.plate };
    });
  }

  $('quote-btn').addEventListener('click', function () {
    const msg = $('quote-msg'), d = readForm();
    msg.textContent = '';
    if (!d.name) { msg.textContent = 'Please enter your name.'; $('q-name').focus(); return; }
    if (d.phone.replace(/\D/g, '').length < 10) { msg.textContent = 'Please enter a valid phone number.'; $('q-phone').focus(); return; }
    if (!sel.length) { msg.textContent = 'Please choose at least one meal.'; ($('mf') || $('q-meal')).scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const meals = collectMeals();
    const stop = function (name, text) {
      activate(name); msg.textContent = text;
      const b = document.querySelector('.step-head'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    for (let i = 0; i < meals.length; i++) {
      const n = meals[i].meal;
      if (window.menuModeNeeded && window.menuModeNeeded(n)) return stop(n, 'Please choose the Standard Menu or the All Events Menu for your ' + n.toLowerCase() + '.');
    }
    for (let i = 0; i < meals.length; i++) {
      if (!meals[i].picked.length) return stop(meals[i].meal, 'Please pick at least one dish for ' + show(meals[i].meal) + '.');
    }

    const btn = $('quote-btn');
    btn.disabled = true;
    msg.textContent = 'Sending your quotation…';

    plateImage().then(function (png) {
    const cur = meals.filter(function (m) { return m.meal === active; })[0];
    if (cur) cur.plate = png;
    const payload = Object.assign({}, d, { meals: meals.map(function (m) {
           return { meal: m.meal, label: m.label, menu: m.menu, time: m.time, guests: m.guests, staff: m.staff, boys: m.boys, girls: m.girls, serving: m.serving, plateType: m.plateType || '', plateKind: m.plateKind || '', plate: m.plate || '',
        dishes: m.picked.map(function (p) { return { en: p.en, zone: p.zone, cat: p.cat || window.ZONE_LABELS[p.zone] }; }) };
    }) });

    if (!IS_IOS) downloadPdf(payload);
    fetch('/api/quote', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error('not saved');
        msg.textContent = '';
        lastPayload = payload;
        showSent(d, meals);
        if (IS_IOS) downloadPdf(payload);
      })
          .catch(function (err) {
        console.error('Quotation not sent:', err);
        msg.textContent = 'Sorry, we could not send your quotation. Please try again, or call us on 77940 93779.';
      })
      .then(function () { btn.disabled = false; });
    });
  });

    // PDF download = a normal form post, so it works on desktop, Android, iPhone and iPad alike
  const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let lastPayload = null;
function downloadPdf(payload) {
  if (IS_IOS) {   // iPhone/iPad: a normal form post to the page itself
    const f = document.createElement('form');
    f.method = 'POST'; f.action = '/api/quote-pdf'; f.target = '_self'; f.hidden = true;
    const i = document.createElement('input'); i.type = 'hidden'; i.name = 'data'; i.value = JSON.stringify(payload);
    f.appendChild(i); document.body.appendChild(f); f.submit();
    setTimeout(function () { f.remove(); }, 3000);
    return;
  }
    // Android, tablets, computers: the PDF downloads by itself (no message). One quiet retry if the first try fails.
  function go(tries) {
    fetch('/api/quote-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: JSON.stringify(payload) }) })
      .then(function (r) { if (!r.ok) throw new Error('pdf ' + r.status); return r.blob(); })
      .then(function (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'Abhinav-Caterers-Quotation.pdf'; a.hidden = true;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 10000);
      })
      .catch(function () { if (tries > 0) setTimeout(function () { go(tries - 1); }, 2500); });
  }
  go(1);
}


     function showSent(d, meals) {
    const box = $('quote-result');
    box.innerHTML = '';
    const thanks = el('div', 'qr-thanks');
    thanks.appendChild(el('h4', '', 'Your quotation has been sent ✓'));
        thanks.appendChild(el('p', '', (meals && meals.length === 1)
      ? 'Mrs. Vuppala Jagadeeswari will review your meal details and call you with the final quotation and price.'
      : 'Mrs. Vuppala Jagadeeswari will review all your meal types and call you with the final quotation and price.'));
    thanks.appendChild(el('p', '', 'Thank you for choosing Abhinav Caterers.'));
    box.appendChild(thanks);
    const dl = el('button', 'outline', 'Download PDF'); dl.type = 'button';
    dl.addEventListener('click', function () { if (lastPayload) downloadPdf(lastPayload); });
    box.appendChild(dl);
    box.hidden = false;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
})();