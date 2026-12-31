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
    heat: 1,
    ovenLabel: '240–250°C (465–480°F)',
    timeLabel: '15–18 min',
    steel: 'recommended',
    steelNote: 'Recommended — preheat it 45–60 min on the lowest rack, then set the pan directly on it. The stored heat crisps this thin base fast, before the crumb dries out.'
  },
  '0.55': {
    heat: 0.6,
    ovenLabel: '220–230°C (425–450°F)',
    timeLabel: '20–25 min',
    steel: 'recommended',
    steelNote: 'Recommended — preheat on the lowest rack for 30–45 min. It evens out hot spots in most home ovens and firms up the bottom crust.'
  },
  '0.70': {
    heat: 0.2,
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
function slide(key, value, label) {
  var input = el[key + 'Input'];
  input.value = value;
  input.setAttribute('aria-valuetext', label);
  text(key + 'Value', label);
  input.style.setProperty('--range-progress', ((value - input.min) / (input.max - input.min)) * 100 + '%');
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
  el.showPanError.hidden = !panBad;
  el.panLengthInput.setAttribute('aria-invalid', String(lengthBad));
  el.panWidthInput.setAttribute('aria-invalid', String(widthBad));
  el.panDiameterInput.setAttribute('aria-invalid', String(diameterBad));

  ['4', '6', '8'].forEach(function (n) { press('pickPeople' + n, s.peopleCount === n); });
  press('presetSameDay', s.yeast === '1.2');
  press('presetOvernight', s.yeast === '0.5');
  press('presetColdRetard', s.yeast === '0.2');

  slide('flourWeight', s.flourWeight, s.flourWeight + ' g');
  slide('panCount', panCount, panCount + (panCount === 1 ? ' pan' : ' pans'));
  slide('peopleCount', s.peopleCount, s.peopleCount + (Number(s.peopleCount) === 1 ? ' person' : ' people'));

  text('totalLabel', fmtGrams(total));
  text('flourLabel', fmtGrams(flourWeight));
  text('hydrationLabel', hydration + '%');
  text('waterLabel', fmtGrams(water));
  text('saltLabel', salt + '%');
  text('saltWLabel', fmtGrams(saltW));
  text('oilLabel', oil + '%');
  text('oilWLabel', fmtGrams(oilW));
  text('yeastLabel', yeast + '%');
  text('yeastWLabel', fmtGrams(yeastW));

  el.showPerPan.hidden = !perPan;
  text('perPanLabel', fmtGrams(total / panCount));
  text('panCountLabel', panCount);
  el.showFeeds.hidden = !(total > 0);
  text('feedsLabel', feeds);
  text('feedsNoun', feeds === 1 ? 'person' : 'people');
  text('perPersonLabel', perPersonGrams + ' g');

  document.querySelector('.md3-root').style.setProperty('--heat', bake.heat);
  text('bakeTempLabel', bake.ovenLabel);
  text('bakeTimeLabel', bake.timeLabel);
  text('steelPillLabel', bake.steel === 'recommended' ? 'Recommended' : 'Optional');
  text('steelNoteLabel', bake.steelNote);
  el.showMultiPan.hidden = !perPan;
}

function set(key, value) { state[key] = value; render(); }
function onInput(id, key) { el[id].addEventListener('input', function (e) { set(key, e.target.value); }); }
function onPick(id, key, value) { el[id].addEventListener('click', function () { set(key, value); }); }

['flourWeight', 'panLength', 'panWidth', 'panDiameter', 'panCount', 'peopleCount'].forEach(function (key) { onInput(key + 'Input', key); });
onInput('servingStyleSelect', 'servingStyle');
onInput('doughStyleSelect', 'doughStyle');

onPick('pickFlour', 'basis', 'flour');
onPick('pickPan', 'basis', 'pan');
onPick('pickPeople', 'basis', 'people');
onPick('pickRectShape', 'panShape', 'rect');
onPick('pickRoundShape', 'panShape', 'round');
['4', '6', '8'].forEach(function (n) { onPick('pickPeople' + n, 'peopleCount', n); });
onPick('presetSameDay', 'yeast', '1.2');
onPick('presetOvernight', 'yeast', '0.5');
onPick('presetColdRetard', 'yeast', '0.2');

render();
