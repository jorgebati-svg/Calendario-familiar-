function toNum(v, fallback) {
  var n = parseFloat(v);
  return isFinite(n) ? n : fallback;
}

function fmtGrams(g) {
  if (!isFinite(g) || g <= 0) return '–';
  if (g < 0.1) return '<0.1 g';
  // Small amounts such as yeast need a decimal: whole grams would round them away
  return (g < 10 ? Math.round(g * 10) / 10 : Math.round(g)) + ' g';
}

var BAKE_INFO = {
  '0.45': {
    ovenLabel: '240–250°C (465–480°F)',
    timeLabel: '15–18 min',
    steel: 'recommended',
    steelNote: 'Recommended — preheat it 45–60 min on the lowest rack, then set the pan directly on it. The stored heat crisps this thin base fast, before the crumb dries out.'
  },
  '0.55': {
    ovenLabel: '220–230°C (425–450°F)',
    timeLabel: '20–25 min',
    steel: 'recommended',
    steelNote: 'Recommended — preheat on the lowest rack for 30–45 min. It evens out hot spots in most home ovens and firms up the bottom crust.'
  },
  '0.70': {
    ovenLabel: '200–210°C (400–410°F)',
    timeLabel: '28–35 min',
    steel: 'optional',
    steelNote: 'Optional — the deeper pan already insulates the bottom. A steel mainly helps if your oven runs cool or bakes unevenly; tent with foil if the top browns too fast.'
  }
};

var state = {
  basis: 'flour',
  flourWeight: '500',
  panShape: 'rect',
  panLength: '33',
  panWidth: '23',
  panDiameter: '30',
  panCount: '1',
  doughStyle: '0.55',
  peopleCount: '6',
  servingStyle: '150',
  hydration: '78',
  salt: '2.2',
  oil: '5',
  yeast: '1'
};

var el = {};
document.querySelectorAll('.md3-root [id]').forEach(function (node) { el[node.id] = node; });

function press(id, on) { el[id].setAttribute('aria-pressed', String(on)); }
function text(id, value) { el[id].textContent = value; }

// A tap, not a drag, lights up the results it changed
var tapping = false;
var taps = 0;
function result(id, value) {
  var changed = tapping && el[id].textContent !== value;
  el[id].textContent = value;
  el[id].className = changed ? (taps % 2 ? 'flash-a' : 'flash-b') : '';
}

function slide(key, value, label) {
  var input = el[key + 'Input'];
  input.value = value;
  input.setAttribute('aria-valuetext', label);
  text(key + 'Value', label);
  input.style.setProperty('--range-progress', ((value - input.min) / (input.max - input.min)) * 100);
}

function render() {
  var s = state;
  var basis = s.basis;

  var hydration = toNum(s.hydration, 0);
  var salt = toNum(s.salt, 0);
  var oil = toNum(s.oil, 0);
  var yeast = toNum(s.yeast, 0);
  var totalPercent = 100 + hydration + salt + oil + yeast;

  var isRect = s.panShape === 'rect';
  var lengthBad = isRect && !(toNum(s.panLength, 0) > 0);
  var widthBad = isRect && !(toNum(s.panWidth, 0) > 0);
  var diameterBad = !isRect && !(toNum(s.panDiameter, 0) > 0);
  var panBad = basis === 'pan' && (lengthBad || widthBad || diameterBad);

  var flourWeight = 0;
  var panDough = 0;
  var peopleDough = 0;
  var panCount = Math.max(1, Math.round(toNum(s.panCount, 1)));

  if (basis === 'pan') {
    var area = panBad ? 0 : isRect
      ? toNum(s.panLength, 0) * toNum(s.panWidth, 0)
      : Math.PI * Math.pow(toNum(s.panDiameter, 0) / 2, 2);
    var load = parseFloat(s.doughStyle) || 0.55;
    panDough = area * load * panCount;
    flourWeight = totalPercent > 0 ? (panDough / totalPercent) * 100 : 0;
  } else if (basis === 'people') {
    var people = Math.max(1, Math.round(toNum(s.peopleCount, 1)));
    var perPerson = parseFloat(s.servingStyle) || 150;
    peopleDough = people * perPerson;
    flourWeight = totalPercent > 0 ? (peopleDough / totalPercent) * 100 : 0;
  } else {
    flourWeight = toNum(s.flourWeight, 0);
  }

  var water = (flourWeight * hydration) / 100;
  var saltW = (flourWeight * salt) / 100;
  var oilW = (flourWeight * oil) / 100;
  var yeastW = (flourWeight * yeast) / 100;
  var total = flourWeight + water + saltW + oilW + yeastW;

  var perPersonGrams = parseFloat(s.servingStyle) || 150;
  var feeds = Math.max(1, Math.round(total / perPersonGrams));

  var bake = BAKE_INFO[s.doughStyle] || BAKE_INFO['0.55'];
  var perPan = basis === 'pan' && panCount > 1 && !panBad;

  ['Flour', 'Pan', 'People'].forEach(function (name) {
    var on = basis === name.toLowerCase();
    press('pick' + name, on);
    el['is' + name].hidden = !on;
  });

  press('pickRectShape', isRect);
  press('pickRoundShape', !isRect);
  el.rectFields.hidden = !isRect;
  el.roundField.hidden = isRect;
  var showBad = panBad && panChecked;
  el.showPanError.hidden = !showBad;
  el.panLengthInput.setAttribute('aria-invalid', String(lengthBad && showBad));
  el.panWidthInput.setAttribute('aria-invalid', String(widthBad && showBad));
  el.panDiameterInput.setAttribute('aria-invalid', String(diameterBad && showBad));

  ['4', '6', '8'].forEach(function (n) { press('pickPeople' + n, s.peopleCount === n); });
  press('presetSameDay', s.yeast === '1.2');
  press('presetOvernight', s.yeast === '0.5');
  press('presetColdRetard', s.yeast === '0.2');

  slide('flourWeight', s.flourWeight, s.flourWeight + ' g');
  slide('panCount', panCount, panCount + (panCount === 1 ? ' pan' : ' pans'));
  slide('peopleCount', s.peopleCount, s.peopleCount + (Number(s.peopleCount) === 1 ? ' person' : ' people'));

  result('totalLabel', fmtGrams(total));
  text('yeastHint', yeast === 1 ? 'Using the standard 1% yeast' : 'Using ' + yeast + '% yeast. Tap again for the standard 1%.');
  result('flourLabel', fmtGrams(flourWeight));
  text('hydrationLabel', hydration + '%');
  result('waterLabel', fmtGrams(water));
  text('saltLabel', salt + '%');
  result('saltWLabel', fmtGrams(saltW));
  text('oilLabel', oil + '%');
  result('oilWLabel', fmtGrams(oilW));
  result('yeastLabel', yeast + '%');
  result('yeastWLabel', fmtGrams(yeastW));

  el.startOver.hidden = !undo && isDefault();
  text('startOver', undo ? 'Undo' : 'Start over');

  el.showPerPan.hidden = !perPan;
  text('perPanLabel', fmtGrams(total / panCount));
  text('panCountLabel', panCount);
  el.showFeeds.hidden = !(total > 0);
  text('feedsLabel', feeds);
  text('feedsNoun', feeds === 1 ? 'person' : 'people');
  text('perPersonLabel', perPersonGrams + ' g');

  result('bakeTempLabel', bake.ovenLabel);
  result('bakeTimeLabel', bake.timeLabel);
  result('steelPillLabel', bake.steel === 'recommended' ? 'Recommended' : 'Optional');
  text('steelNoteLabel', bake.steelNote);
  el.showMultiPan.hidden = !perPan;
}

// The pan size is checked when you leave the field, not while you type
var panChecked = false;

var DEFAULTS = {
  flourWeight: '500',
  panShape: 'rect',
  panLength: '33',
  panWidth: '23',
  panDiameter: '30',
  panCount: '1',
  doughStyle: '0.55',
  peopleCount: '6',
  servingStyle: '150',
  yeast: '1'
};
var undo = null;
function isDefault() { return Object.keys(DEFAULTS).every(function (key) { return state[key] === DEFAULTS[key]; }); }

// The last recipe is kept in this browser only
var STORE = 'focaccia-recipe';
function save() {
  var kept = { basis: state.basis };
  Object.keys(DEFAULTS).forEach(function (key) { kept[key] = state[key]; });
  try { localStorage.setItem(STORE, JSON.stringify(kept)); } catch (e) { /* storage is off: carry on without it */ }
}
function oneOf(list) { return function (v) { return list.indexOf(v) >= 0; }; }
function between(min, max) { return function (v) { return Number(v) >= min && Number(v) <= max; }; }
var VALID = {
  basis: oneOf(['flour', 'pan', 'people']),
  flourWeight: between(100, 2000),
  panShape: oneOf(['rect', 'round']),
  panLength: between(0.1, 1000),
  panWidth: between(0.1, 1000),
  panDiameter: between(0.1, 1000),
  panCount: between(1, 6),
  doughStyle: oneOf(['0.45', '0.55', '0.70']),
  peopleCount: between(1, 20),
  servingStyle: oneOf(['90', '150', '250']),
  yeast: oneOf(['1', '1.2', '0.5', '0.2'])
};
function restore() {
  var kept = null;
  try { kept = JSON.parse(localStorage.getItem(STORE)); } catch (e) { /* unreadable: use the defaults */ }
  if (!kept || typeof kept !== 'object') return;
  Object.keys(VALID).forEach(function (key) {
    if (typeof kept[key] === 'string' && VALID[key](kept[key])) state[key] = kept[key];
  });
}

function fillFields() {
  ['panLength', 'panWidth', 'panDiameter'].forEach(function (key) { el[key + 'Input'].value = state[key]; });
  ['servingStyle', 'doughStyle'].forEach(function (key) { el[key + 'Select'].value = state[key]; });
}

function apply(patch, tap) {
  Object.assign(state, patch);
  tapping = !!tap;
  if (tap) taps += 1;
  render();
  tapping = false;
  save();
}
function set(key, value, tap) {
  if (key !== 'basis') undo = null;
  apply({ [key]: value }, tap);
}
function onInput(id, key, tap) { el[id].addEventListener('input', function (e) { set(key, e.target.value, tap); }); }
function onPick(id, key, value) { el[id].addEventListener('click', function () { set(key, value, key !== 'basis'); }); }
// Tapping the selected preset again goes back to the standard amount
function onPreset(id, value) { el[id].addEventListener('click', function () { set('yeast', state.yeast === value ? '1' : value, true); }); }

['flourWeight', 'panCount', 'peopleCount'].forEach(function (key) { onInput(key + 'Input', key); });
['panLength', 'panWidth', 'panDiameter'].forEach(function (key) {
  var input = el[key + 'Input'];
  input.addEventListener('input', function () { panChecked = false; set(key, input.value); });
  input.addEventListener('focus', function () { input.select(); });
  input.addEventListener('blur', function () { panChecked = true; render(); });
});
onInput('servingStyleSelect', 'servingStyle', true);
onInput('doughStyleSelect', 'doughStyle', true);

onPick('pickFlour', 'basis', 'flour');
onPick('pickPan', 'basis', 'pan');
onPick('pickPeople', 'basis', 'people');
onPick('pickRectShape', 'panShape', 'rect');
onPick('pickRoundShape', 'panShape', 'round');
['4', '6', '8'].forEach(function (n) { onPick('pickPeople' + n, 'peopleCount', n); });
onPreset('presetSameDay', '1.2');
onPreset('presetOvernight', '0.5');
onPreset('presetColdRetard', '0.2');

// Resets the values but keeps the current tab; the same button then undoes it
el.startOver.addEventListener('click', function () {
  var next = undo || DEFAULTS;
  var last = {};
  Object.keys(DEFAULTS).forEach(function (key) { last[key] = state[key]; });
  undo = undo ? null : last;
  apply(next, true);
  fillFields();
});

// Dark mode follows the device until the switch is used, and again once it matches the device
var THEME = 'focaccia-theme';
var root = document.getElementById('root');
var device = window.matchMedia('(prefers-color-scheme: dark)');
function isDark() {
  var chosen = root.getAttribute('data-theme');
  return chosen ? chosen === 'dark' : device.matches;
}
function showTheme() {
  el.toggleTheme.setAttribute('aria-pressed', String(isDark()));
  document.querySelector('meta[name="theme-color"]').content = isDark() ? '#111214' : '#F4F5F5';
}
el.toggleTheme.addEventListener('click', function () {
  var dark = !isDark();
  var chosen = dark === device.matches ? null : dark ? 'dark' : 'light';
  if (chosen) root.setAttribute('data-theme', chosen); else root.removeAttribute('data-theme');
  try { if (chosen) localStorage.setItem(THEME, chosen); else localStorage.removeItem(THEME); } catch (e) { /* storage is off: carry on without it */ }
  showTheme();
});
if (device.addEventListener) device.addEventListener('change', showTheme);
showTheme();

restore();
fillFields();
render();
