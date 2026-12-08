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
    cryptoSource: 'none',
    cryptoDate: null,
    cat: 'length'
  };

  var lastCrypto = null;

  function extractCrypto(r) {
    var prices = {};
    C.CRYPTO.forEach(function (c) {
      if (r.valutes[c.code]) prices[c.code] = { nominal: r.valutes[c.code].nominal, value: r.valutes[c.code].value, name: r.valutes[c.code].name };
    });
    return prices;
  }

  function loadRates() {
    try {
      var raw = localStorage.getItem(LS_RATES);
      if (raw) {
        var r = JSON.parse(raw);
        if (r && r.valutes && r.valutes.RUB) {
          state.rates = r;
          state.ratesDate = r.date;
          state.ratesSource = 'cache';
          if (r.valutes.BTC) {
            state.cryptoSource = 'cache';
            state.cryptoDate = r.cryptoDate || r.date;
            lastCrypto = { date: state.cryptoDate, prices: extractCrypto(r) };
          }
          return;
        }
      }
    } catch (e) {}
    state.rates = C.FALLBACK_RATES;
    state.ratesDate = null;
    state.ratesSource = 'demo';
  }

  function saveRates(r) {
    try {
      var copy = JSON.parse(JSON.stringify(r));
      if (!lastCrypto) {
        C.CRYPTO.forEach(function (c) { delete copy.valutes[c.code]; });
      } else {
        copy.cryptoDate = lastCrypto.date;
      }
      localStorage.setItem(LS_RATES, JSON.stringify(copy));
    } catch (e) {}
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

  function normalizeCoinGecko(j) {
    if (!j || !j.bitcoin) return null;
    var out = { date: null, prices: {} };
    out.date = new Date().toLocaleDateString('ru-RU');
    C.CRYPTO.forEach(function (c) {
      var p = j[c.id] && j[c.id].rub;
      if (p > 0) out.prices[c.code] = { nominal: 1, value: p, name: c.name };
    });
    return out.prices.BTC ? out : null;
  }

  function applyCrypto(n) {
    C.CRYPTO.forEach(function (c) {
      if (n.prices[c.code]) {
        state.rates.valutes[c.code] = n.prices[c.code];
      }
    });
    state.cryptoSource = 'coingecko';
    state.cryptoDate = n.date;
    lastCrypto = { date: n.date, prices: n.prices };
  }

  function fetchCrypto() {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : null;
    var ids = C.CRYPTO.map(function (c) { return c.id; }).join(',');
    fetch('https://api.coingecko.com/api/v3/simple/price?ids=' + ids + '&vs_currencies=rub', ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (j) {
        var n = normalizeCoinGecko(j);
        if (!n) throw new Error('bad payload');
        if (!state.rates || !state.rates.valutes) throw new Error('no rates');
        applyCrypto(n);
        saveRates(state.rates);
        buildCurrencySelects();
        renderCurrency();
      })
      .catch(function () {})
      .then(function () { if (timer) clearTimeout(timer); });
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
        if (lastCrypto) {
          C.CRYPTO.forEach(function (c) {
            if (lastCrypto.prices[c.code]) {
              n.valutes[c.code] = lastCrypto.prices[c.code];
            }
          });
          n.cryptoDate = lastCrypto.date;
        }
        saveRates(n);
        buildCurrencySelects();
        renderCurrency();
        fetchCrypto();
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
  function ensureDemoCrypto() {
    var added = false;
    C.CRYPTO.forEach(function (c) {
      if (!state.rates.valutes[c.code]) {
        state.rates.valutes[c.code] = { nominal: 1, value: c.demo, name: c.name };
        added = true;
      }
    });
    if (added && !state.cryptoSource || state.cryptoSource === 'none') state.cryptoSource = 'demo';
  }

  function applyRegionCurrency() {
    var lang = (navigator.languages && navigator.languages[0]) || navigator.language || '';
    var m = /[-_]([a-zA-Z]{2})\b/.exec(lang);
    var reg = m ? m[1].toLowerCase() : (lang ? lang.slice(0, 2).toLowerCase() : null);
    var cur = C.regionCurrency(reg);
    return cur && state.rates.valutes[cur] ? cur : null;
  }

  function buildCurrencySelects() {
    var sel = $('cFrom'), sel2 = $('cTo');
    var have = state.rates && state.rates.valutes ? Object.keys(state.rates.valutes) : [];
    var pop = C.POPULAR.filter(function (c) { return have.indexOf(c) >= 0; });
    var rest = have.filter(function (c) { return pop.indexOf(c) < 0; }).sort();
    curCodes = pop.concat(rest);
    var last = null;
    try { last = JSON.parse(localStorage.getItem(LS_LAST) || 'null'); } catch (e) {}
    var from = last && curCodes.indexOf(last.from) >= 0 ? last.from : (curCodes.indexOf('USD') >= 0 ? 'USD' : curCodes[0]);
    var to = last && curCodes.indexOf(last.to) >= 0 ? last.to : (applyRegionCurrency() || (curCodes.indexOf('RUB') >= 0 ? 'RUB' : curCodes[curCodes.length - 1]));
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
    var crypto = C.CRYPTO.map(function (c) { return c.code; }).filter(function (c) { return curCodes.indexOf(c) >= 0; });
    var list = pop.concat(crypto);
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var info = C.curInfo(list[i]);
      var sym = info ? info.flag : '';
      html += '<button class="chip" data-cur="' + list[i] + '">' + (sym ? sym + ' ' : '') + list[i] + '</button>';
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

  function renderHint(from, to) {
    var el = $('cHint');
    if (!el) return;
    var fi = C.curInfo(from), ti = C.curInfo(to);
    if (!fi && !ti) { el.textContent = ''; return; }
    var html = '';
    if (fi) html += fi.flag + ' <b>' + from + '</b> — ' + fi.countries;
    if (fi && ti) html += ' · ';
    if (ti) html += ti.flag + ' <b>' + to + '</b> — ' + ti.countries;
    el.innerHTML = html;
  }

  function cryptoSourceLabel() {
    if (state.cryptoSource === 'coingecko') return 'крипта: CoinGecko' + (state.cryptoDate ? ' от ' + state.cryptoDate : '');
    if (state.cryptoSource === 'cache') return 'крипта: сохранённые курсы от ' + (state.cryptoDate || '—');
    if (state.cryptoSource === 'demo') return 'крипта: демо-курсы';
    return null;
  }

  function renderSource() {
    var el = $('cSrc');
    var d = state.ratesDate;
    var base;
    if (state.ratesSource === 'cbr') {
      base = 'Курсы ЦБ РФ' + (d ? ' от ' + d : '') + ' · cbr-xml-daily.ru';
      $('cRef').classList.remove('warn');
    } else if (state.ratesSource === 'cache') {
      base = '<span class="warn">Офлайн: курсы ЦБ от ' + (d || '—') + '</span>';
    } else {
      base = '<span class="warn">Демо-курсы — нажмите «Обновить»</span>';
    }
    var cr = cryptoSourceLabel();
    el.innerHTML = cr ? base + ' · ' + cr : base;
  }

  function renderCurrency() {
    var amount = parseNum($('cAmt').value);
    var from = $('cFrom').value, to = $('cTo').value;
    var res = C.convertCurrency(amount, from, to, state.rates);
    $('cOut').textContent = C.fmt(res) + ' ' + to;
    var ur = C.unitRate(from, to, state.rates);
    $('cRate').textContent = '1 ' + from + ' = ' + C.fmt(ur) + ' ' + to;
    renderHint(from, to);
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
  ensureDemoCrypto();
  buildCurrencySelects();
  renderCurrency();
  buildMeasureCats();
  buildMeasureUnits();
  renderMeasure();
  wire();
  fetchRates();
  fetchCrypto();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
