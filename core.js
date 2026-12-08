(function (global) {
  'use strict';

  var MEASURES = {
    length: { name: 'Длина', units: {
      mm: { name: 'мм', f: 0.001 },
      cm: { name: 'см', f: 0.01 },
      m:  { name: 'м',  f: 1 },
      km: { name: 'км', f: 1000 },
      in: { name: 'дюйм', f: 0.0254 },
      ft: { name: 'фут', f: 0.3048 },
      mi: { name: 'миля', f: 1609.344 }
    }},
    mass: { name: 'Масса', units: {
      g:  { name: 'г',  f: 0.001 },
      kg: { name: 'кг', f: 1 },
      t:  { name: 'т',  f: 1000 },
      oz: { name: 'унция', f: 0.028349523125 },
      lb: { name: 'фунт', f: 0.45359237 }
    }},
    volume: { name: 'Объём', units: {
      ml:  { name: 'мл', f: 0.001 },
      l:   { name: 'л',  f: 1 },
      m3:  { name: 'м³', f: 1000 },
      cup: { name: 'чашка US', f: 0.2365882365 },
      gal: { name: 'галлон US', f: 3.785411784 }
    }},
    data: { name: 'Данные', units: {
      kb: { name: 'КБ', f: 1 },
      mb: { name: 'МБ', f: 1024 },
      gb: { name: 'ГБ', f: Math.pow(1024, 2) },
      tb: { name: 'ТБ', f: Math.pow(1024, 3) }
    }},
    temp: { name: 'Температура', special: 'temp', units: {
      c: { name: '°C' },
      f: { name: '°F' },
      k: { name: 'K' }
    }}
  };

  function toC(v, u) {
    if (u === 'c') return v;
    if (u === 'f') return (v - 32) * 5 / 9;
    return v - 273.15;
  }
  function fromC(c, u) {
    if (u === 'c') return c;
    if (u === 'f') return c * 9 / 5 + 32;
    return c + 273.15;
  }

  function convertMeasure(cat, value, from, to) {
    var m = MEASURES[cat];
    if (!m || !m.units[from] || !m.units[to]) return NaN;
    if (m.special === 'temp') return fromC(toC(value, from), to);
    return value * m.units[from].f / m.units[to].f;
  }

  var POPULAR = ['USD', 'EUR', 'RUB', 'GBP', 'CNY', 'JPY', 'KZT', 'TRY', 'AED', 'GEL'];

  var CRYPTO = [
    { id: 'bitcoin', code: 'BTC', sym: '₿', name: 'Bitcoin', demo: 5800000 },
    { id: 'ethereum', code: 'ETH', sym: 'Ξ', name: 'Ethereum', demo: 310000 },
    { id: 'tether', code: 'USDT', sym: '₮', name: 'Tether', demo: 92 },
    { id: 'the-open-network', code: 'TON', sym: '◈', name: 'Toncoin', demo: 210 }
  ];

  var CUR_INFO = {
    USD: { flag: '🇺🇸', countries: 'США, Эквадор, Сальвадор и др.' },
    EUR: { flag: '🇪🇺', countries: 'Еврозона: Германия, Франция, Италия и др.' },
    RUB: { flag: '🇷🇺', countries: 'Россия' },
    GBP: { flag: '🇬🇧', countries: 'Великобритания' },
    CNY: { flag: '🇨🇳', countries: 'Китай' },
    JPY: { flag: '🇯🇵', countries: 'Япония' },
    KZT: { flag: '🇰🇿', countries: 'Казахстан' },
    TRY: { flag: '🇹🇷', countries: 'Турция' },
    AED: { flag: '🇦🇪', countries: 'ОАЭ' },
    GEL: { flag: '🇬🇪', countries: 'Грузия' },
    AMD: { flag: '🇦🇲', countries: 'Армения' },
    BYN: { flag: '🇧🇾', countries: 'Беларусь' },
    UAH: { flag: '🇺🇦', countries: 'Украина' },
    AZN: { flag: '🇦🇿', countries: 'Азербайджан' },
    KGS: { flag: '🇰🇬', countries: 'Киргизия' },
    UZS: { flag: '🇺🇿', countries: 'Узбекистан' },
    TJS: { flag: '🇹🇯', countries: 'Таджикистан' },
    TMT: { flag: '🇹🇲', countries: 'Туркменистан' },
    MDL: { flag: '🇲🇩', countries: 'Молдова' },
    THB: { flag: '🇹🇭', countries: 'Таиланд' },
    VND: { flag: '🇻🇳', countries: 'Вьетнам' },
    INR: { flag: '🇮🇳', countries: 'Индия' },
    BRL: { flag: '🇧🇷', countries: 'Бразилия' },
    KRW: { flag: '🇰🇷', countries: 'Южная Корея' },
    HKD: { flag: '🇭🇰', countries: 'Гонконг' },
    SGD: { flag: '🇸🇬', countries: 'Сингапур' },
    CAD: { flag: '🇨🇦', countries: 'Канада' },
    AUD: { flag: '🇦🇺', countries: 'Австралия' },
    NZD: { flag: '🇳🇿', countries: 'Новая Зеландия' },
    CHF: { flag: '🇨🇭', countries: 'Швейцария' },
    SEK: { flag: '🇸🇪', countries: 'Швеция' },
    NOK: { flag: '🇳🇴', countries: 'Норвегия' },
    DKK: { flag: '🇩🇰', countries: 'Дания' },
    PLN: { flag: '🇵🇱', countries: 'Польша' },
    CZK: { flag: '🇨🇿', countries: 'Чехия' },
    HUF: { flag: '🇭🇺', countries: 'Венгрия' },
    RON: { flag: '🇷🇴', countries: 'Румыния' },
    BGN: { flag: '🇧🇬', countries: 'Болгария' },
    RSD: { flag: '🇷🇸', countries: 'Сербия' },
    ZAR: { flag: '🇿🇦', countries: 'ЮАР' },
    ILS: { flag: '🇮🇱', countries: 'Израиль' },
    EGP: { flag: '🇪🇬', countries: 'Египет' },
    BTC: { flag: '₿', countries: 'Bitcoin · криптовалюта' },
    ETH: { flag: 'Ξ', countries: 'Ethereum · криптовалюта' },
    USDT: { flag: '₮', countries: 'Tether · криптовалюта' },
    TON: { flag: '◈', countries: 'Toncoin · криптовалюта' }
  };

  var REGION_CURRENCY = {
    ru: 'RUB', by: 'BYN', kz: 'KZT', ua: 'UAH', uz: 'UZS', kg: 'KGS', tj: 'TJS', tm: 'TMT',
    az: 'AZN', ge: 'GEL', am: 'AMD', md: 'MDL', tr: 'TRY', ae: 'AED', th: 'THB', vn: 'VND',
    cn: 'CNY', jp: 'JPY', kr: 'KRW', hk: 'HKD', sg: 'SGD', in: 'INR', gb: 'GBP', us: 'USD',
    ca: 'CAD', au: 'AUD', nz: 'NZD', ch: 'CHF', se: 'SEK', no: 'NOK', dk: 'DKK', pl: 'PLN',
    cz: 'CZK', hu: 'HUF', ro: 'RON', bg: 'BGN', rs: 'RSD', za: 'ZAR', il: 'ILS', eg: 'EGP',
    br: 'BRL', de: 'EUR', fr: 'EUR', it: 'EUR', es: 'EUR', nl: 'EUR', pt: 'EUR', at: 'EUR',
    ie: 'EUR', be: 'EUR', gr: 'EUR', fi: 'EUR', lv: 'EUR', lt: 'EUR', ee: 'EUR', sk: 'EUR', si: 'EUR'
  };

  function curInfo(code) {
    return CUR_INFO[code] ? { flag: CUR_INFO[code].flag, countries: CUR_INFO[code].countries } : null;
  }

  function regionCurrency(region) {
    if (!region) return null;
    var c = REGION_CURRENCY[String(region).toLowerCase()];
    return c || null;
  }

  function isCrypto(code) {
    return CRYPTO.some(function (c) { return c.code === code; });
  }

  var FALLBACK_RATES = {
    date: null,
    offline: true,
    valutes: {
      USD: { nominal: 1, value: 90,    name: 'Доллар США' },
      EUR: { nominal: 1, value: 97,    name: 'Евро' },
      GBP: { nominal: 1, value: 114,   name: 'Фунт стерлингов' },
      CNY: { nominal: 1, value: 12.4,  name: 'Юань' },
      JPY: { nominal: 100, value: 60,  name: 'Иена' },
      KZT: { nominal: 100, value: 18,  name: 'Тенге' },
      TRY: { nominal: 1, value: 2.6,   name: 'Турецкая лира' },
      AED: { nominal: 1, value: 24.5,  name: 'Дирхам ОАЭ' },
      GEL: { nominal: 1, value: 33,    name: 'Лари' },
      RUB: { nominal: 1, value: 1,     name: 'Рубль' }
    }
  };

  function convertCurrency(amount, from, to, rates) {
    if (!rates || !rates.valutes || !rates.valutes[from] || !rates.valutes[to]) return NaN;
    var vf = rates.valutes[from], vt = rates.valutes[to];
    var rub = from === 'RUB' ? amount : amount / vf.nominal * vf.value;
    return to === 'RUB' ? rub : rub / (vt.value / vt.nominal);
  }

  function unitRate(from, to, rates) {
    return convertCurrency(1, from, to, rates);
  }

  function fmt(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    var abs = Math.abs(n);
    var r;
    if (abs >= 1000000) r = Math.round(n);
    else if (abs >= 1000) r = +n.toFixed(2);
    else if (abs >= 1) r = +n.toFixed(4);
    else if (abs === 0) r = 0;
    else if (abs >= 0.0001) r = +n.toFixed(8);
    else r = +n.toPrecision(4);
    var s = r.toLocaleString('ru-RU', { maximumFractionDigits: 10 });
    return s;
  }

  var KonvCore = {
    MEASURES: MEASURES,
    POPULAR: POPULAR,
    CRYPTO: CRYPTO,
    FALLBACK_RATES: FALLBACK_RATES,
    convertMeasure: convertMeasure,
    convertCurrency: convertCurrency,
    unitRate: unitRate,
    curInfo: curInfo,
    regionCurrency: regionCurrency,
    isCrypto: isCrypto,
    fmt: fmt
  };

  global.KonvCore = KonvCore;
  if (typeof module !== 'undefined' && module.exports) module.exports = KonvCore;
})(typeof window !== 'undefined' ? window : globalThis);
