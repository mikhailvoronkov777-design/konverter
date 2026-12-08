(function () {
  'use strict';
  var C = window.KonvCore;
  var LS_RATES = 'konv_rates_v1';
  var LS_LAST = 'konv_last_v1';

  function $(id) { return document.getElementById(id); }
  function parseNum(s) {
    if (typeof s !== 'string') return NaN;
    var v = parseFloat(s.replace(/\s|\u00A0/g, '').replace(',', '.'));
    return isFinite(v) ? v : NaN;
  }

  var state = {
    rates: null,
    ratesDate: null,
    ratesSource: 'none',
    cat: 'length'
  };

  function loadRates() {
    try {
      var raw = localStorage.getItem(LS_RATES);
      if (raw) {
        var r = JSON.parse(raw);
        if (r && r.valutes && r.valutes.RUB) {
          state.rates = r;
          state.ratesDate = r.date;
          state.ratesSource = 'cache';
          return;
        }
      }
    } catch (e) {}
    state.rates = C.FALLBACK_RATES;
    state.ratesDate = null;
    state.ratesSource = 'demo';
  }

  function saveRates(r) {
    try { localStorage.setItem(LS_RATES, JSON.stringify(r)); } catch (e) {}
  }

  function normalizeCbr(j) {
    var out = { date: null, source: 'cbr', valutes: { RUB: { nominal: 1, value: 1, name: 'Рубль' } } };
    var names = { USD: 'Доллар США', EUR: 'Евро', GBP: 'Фунт стерлингов', CNY: 'Юань', JPY: 'Иена',
      KZT: 'Тенге', TRY: 'Турецкая лира', AED: 'Дирхам ОАЭ', GEL: 'Лари' };
    if (!j || !j.Valute) return null;
    var d = j.Date ? new Date(j.Date) : null;
    out.date = d && !isNaN(d) ? d.toLocaleDateString('ru-RU') : null;
    var keys = Object.keys(j.Valute);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], v = j.Valute[k];
      if (v && v.Value > 0 && v.Nominal > 0) {
        out.valutes[k] = { nominal: v.Nominal, value: v.Value, name: v.Name || (names[k] || k) };
      }
    }
    return out.valutes.USD ? out : null;
  }

  var fetching = false;
  function fetchRates() {
    if (fetching) return;
    fetching = true;
    var btn = $('cRef');
    btn.classList.add('busy');
    btn.textContent = '…';
    var done = function () {
      fetching = false;
      btn.classList.remove('busy');
      btn.textContent = 'Обновить';
    };
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : null;
    fetch('https://www.cbr-xml-daily.ru/daily_json.js', ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        var n = normalizeCbr(j);
        if (!n) throw new Error('bad payload');
        state.rates = n;
        state.ratesDate = n.date;
        state.ratesSource = 'cbr';
        saveRates(n);
        buildCurrencySelects();
        renderCurrency();
        done();
      })
      .catch(function () {
        if (state.ratesSource !== 'cbr' && state.rates === C.FALLBACK_RATES) {
          renderCurrency();
        }
        renderSource();
        done();
      })
      .then(function () { if (timer) clearTimeout(timer); });
  }

  var curCodes = [];
  function buildCurrencySelects() {
    var sel = $('cFrom'), sel2 = $('cTo');
    var have = state.rates && state.rates.valutes ? Object.keys(state.rates.valutes) : [];
    var pop = C.POPULAR.filter(function (c) { return have.indexOf(c) >= 0; });
    var rest = have.filter(function (c) { return pop.indexOf(c) < 0; }).sort();
    curCodes = pop.concat(rest);
    var last = null;
    try { last = JSON.parse(localStorage.getItem(LS_LAST) || 'null'); } catch (e) {}
    var from = last && curCodes.indexOf(last.from) >= 0 ? last.from : (curCodes.indexOf('USD') >= 0 ? 'USD' : curCodes[0]);
    var to = last && curCodes.indexOf(last.to) >= 0 ? last.to : (curCodes.indexOf('RUB') >= 0 ? 'RUB' : curCodes[curCodes.length - 1]);
    fillSelect(sel, curCodes);
    fillSelect(sel2, curCodes);
    sel.value = from;
    sel2.value = to;
    buildChips();
  }

  function fillSelect(sel, codes) {
    var html = '';
    for (var i = 0; i < codes.length; i++) {
      html += '<option value="' + codes[i] + '">' + codes[i] + '</option>';
    }
    sel.innerHTML = html;
  }

  function buildChips() {
    var box = $('cChips');
    var pop = C.POPULAR.filter(function (c) { return curCodes.indexOf(c) >= 0; });
    var html = '';
    for (var i = 0; i < pop.length; i++) {
      html += '<button class="chip" data-cur="' + pop[i] + '">' + pop[i] + '</button>';
    }
    box.innerHTML = html;
    box.querySelectorAll('.chip').forEach(function (b) {
      b.addEventListener('click', function () {
        var cur = b.getAttribute('data-cur');
        var from = $('cFrom').value, to = $('cTo').value;
        if (cur === from) { $('cTo').value = to === cur ? $('cFrom').value : to; $('cFrom').value = cur; }
        else if (cur === to) { $('cFrom').value = from === cur ? $('cTo').value : from; $('cTo').value = cur; }
        else { $('cTo').value = cur; }
        renderCurrency();
      });
    });
  }

  function renderSource() {
    var el = $('cSrc');
    var d = state.ratesDate;
    if (state.ratesSource === 'cbr') {
      el.innerHTML = 'Курсы ЦБ РФ' + (d ? ' от ' + d : '') + ' · cbr-xml-daily.ru';
      $('cRef').classList.remove('warn');
    } else if (state.ratesSource === 'cache') {
      el.innerHTML = '<span class="warn">Офлайн: курсы ЦБ от ' + (d || '—') + '</span>';
    } else {
      el.innerHTML = '<span class="warn">Демо-курсы — нажмите «Обновить»</span>';
    }
  }

  function renderCurrency() {
    var amount = parseNum($('cAmt').value);
    var from = $('cFrom').value, to = $('cTo').value;
    var res = C.convertCurrency(amount, from, to, state.rates);
    $('cOut').textContent = C.fmt(res) + ' ' + to;
    var ur = C.unitRate(from, to, state.rates);
    $('cRate').textContent = '1 ' + from + ' = ' + C.fmt(ur) + ' ' + to;
    try { localStorage.setItem(LS_LAST, JSON.stringify({ from: from, to: to })); } catch (e) {}
    renderSource();
  }

  var MEAS_ORDER = ['length', 'mass', 'volume', 'data', 'temp'];
  var CAT_LABEL = { length: 'Длина', mass: 'Масса', volume: 'Объём', data: 'Данные', temp: 'Температура' };

  function buildMeasureCats() {
    var box = $('mCats');
    var html = '';
    for (var i = 0; i < MEAS_ORDER.length; i++) {
      var k = MEAS_ORDER[i];
      html += '<button class="chip' + (k === state.cat ? ' on' : '') + '" data-cat="' + k + '">' + CAT_LABEL[k] + '</button>';
    }
    box.innerHTML = html;
    box.querySelectorAll('.chip').forEach(function (b) {
      b.addEventListener('click', function () {
        state.cat = b.getAttribute('data-cat');
        buildMeasureCats();
        buildMeasureUnits();
        renderMeasure();
      });
    });
  }

  function buildMeasureUnits() {
    var units = C.MEASURES[state.cat].units;
    var codes = Object.keys(units);
    var selF = $('mFrom'), selT = $('mTo');
    var keepF = selF.value, keepT = selT.value;
    fillSelect(selF, codes);
    fillSelect(selT, codes);
    selF.value = codes.indexOf(keepF) >= 0 ? keepF : codes[0];
    selT.value = codes.indexOf(keepT) >= 0 ? keepT : codes[Math.min(1, codes.length - 1)];
  }

  function renderMeasure() {
    var units = C.MEASURES[state.cat].units;
    var amount = parseNum($('mAmt').value);
    var from = $('mFrom').value, to = $('mTo').value;
    var res = C.convertMeasure(state.cat, amount, from, to);
    $('mOut').textContent = C.fmt(res) + ' ' + units[to].name;
    var ur = C.convertMeasure(state.cat, 1, from, to);
    $('mRate').textContent = '1 ' + units[from].name + ' = ' + C.fmt(ur) + ' ' + units[to].name;
  }

  function wire() {
    $('tCur').addEventListener('click', function () { setTab(true); });
    $('tMeas').addEventListener('click', function () { setTab(false); });
    function setTab(cur) {
      $('tCur').classList.toggle('on', cur);
      $('tMeas').classList.toggle('on', !cur);
      $('pCur').classList.toggle('hidden', !cur);
      $('pMeas').classList.toggle('hidden', cur);
    }
    ['cAmt', 'cFrom', 'cTo'].forEach(function (id) {
      $(id).addEventListener('input', renderCurrency);
      $(id).addEventListener('change', renderCurrency);
    });
    $('cSwap').addEventListener('click', function () {
      var f = $('cFrom').value;
      $('cFrom').value = $('cTo').value;
      $('cTo').value = f;
      renderCurrency();
    });
    $('cRef').addEventListener('click', fetchRates);
    ['mAmt', 'mFrom', 'mTo'].forEach(function (id) {
      $(id).addEventListener('input', renderMeasure);
      $(id).addEventListener('change', renderMeasure);
    });
    $('mSwap').addEventListener('click', function () {
      var f = $('mFrom').value;
      $('mFrom').value = $('mTo').value;
      $('mTo').value = f;
      renderMeasure();
    });
  }

  loadRates();
  buildCurrencySelects();
  renderCurrency();
  buildMeasureCats();
  buildMeasureUnits();
  renderMeasure();
  wire();
  fetchRates();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
