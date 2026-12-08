'use strict';
const C = require('../core.js');
let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  tol = tol || 0;
  const ok = typeof got === 'number' && typeof want === 'number'
    ? (Number.isNaN(got) && Number.isNaN(want) ? true : Math.abs(got - want) <= (tol || 1e-9))
    : got === want;
  if (ok) { pass++; console.log('PASS ' + name); }
  else { fail++; console.log('FAIL ' + name + ' got=' + got + ' want=' + want); }
}

eq('1 km = 1000 m', C.convertMeasure('length', 1, 'km', 'm'), 1000);
eq('1 mi = 1.609344 km', C.convertMeasure('length', 1, 'mi', 'km'), 1.609344, 1e-9);
eq('1 inch = 2.54 cm', C.convertMeasure('length', 1, 'in', 'cm'), 2.54);
eq('1 lb = 453.59237 g', C.convertMeasure('mass', 1, 'lb', 'g'), 453.59237, 1e-6);
eq('1 kg = 35.27396 oz', C.convertMeasure('mass', 1, 'kg', 'oz'), 35.27396195, 1e-6);
eq('1 gal = 3.785411784 l', C.convertMeasure('volume', 1, 'gal', 'l'), 3.785411784, 1e-9);
eq('1 gb = 1024 mb', C.convertMeasure('data', 1, 'gb', 'mb'), 1024);
eq('1 tb = 1024 gb', C.convertMeasure('data', 1, 'tb', 'gb'), 1024);

eq('100C = 212F', C.convertMeasure('temp', 100, 'c', 'f'), 212);
eq('-40C = -40F', C.convertMeasure('temp', -40, 'c', 'f'), -40);
eq('0C = 273.15K', C.convertMeasure('temp', 0, 'c', 'k'), 273.15);
eq('300K = 26.85C', C.convertMeasure('temp', 300, 'k', 'c'), 26.85, 1e-9);
eq('32F = 0C', C.convertMeasure('temp', 32, 'f', 'c'), 0);

const rates = { valutes: {
  RUB: { nominal: 1, value: 1 },
  USD: { nominal: 1, value: 90 },
  EUR: { nominal: 1, value: 97 },
  JPY: { nominal: 100, value: 60 },
  TRY: { nominal: 10, value: 26 }
}};
eq('100 USD = 9000 RUB', C.convertCurrency(100, 'USD', 'RUB', rates), 9000);
eq('9000 RUB = 100 USD', C.convertCurrency(9000, 'RUB', 'USD', rates), 100, 1e-9);
eq('100 USD = 92.7835 EUR', C.convertCurrency(100, 'USD', 'EUR', rates), 100 * 90 / 97, 1e-9);
eq('cross via RUB symmetric', C.convertCurrency(C.convertCurrency(50, 'EUR', 'USD', rates), 'USD', 'EUR', rates), 50, 1e-9);
eq('JPY nominal 100: 10000 JPY = 6000 RUB', C.convertCurrency(10000, 'JPY', 'RUB', rates), 6000);
eq('TRY nominal 10: 1 unit = 2.6 RUB', C.convertCurrency(1, 'TRY', 'RUB', rates), 2.6);
eq('unitRate USD->EUR', C.unitRate('USD', 'EUR', rates), 90 / 97, 1e-9);

eq('fmt big', C.fmt(1234567.89), '1\u00A0234\u00A0568');
eq('fmt thousands', C.fmt(1234.5), '1\u00A0234,5');
eq('fmt frac', C.fmt(92.78350515463918), '92,7835');
eq('fmt tiny', C.fmt(0.000123), '0,000123');
eq('fmt zero', C.fmt(0), '0');
eq('fmt NaN', C.fmt(NaN), '—');
eq('fmt Infinity', C.fmt(Infinity), '—');

const fb = C.FALLBACK_RATES;
eq('fallback USD->RUB', C.convertCurrency(10, 'USD', 'RUB', fb), 900);
eq('fallback offline flag', fb.offline, true);
eq('popular has 10', C.POPULAR.length, 10);
eq('unknown unit -> NaN', C.convertMeasure('length', 1, 'km', 'zz'), NaN);
eq('unknown currency -> NaN', C.convertCurrency(1, 'USD', 'XYZ', rates), NaN);

console.log('---');
console.log('pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
