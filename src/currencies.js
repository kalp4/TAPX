export const CURRENCY_PREFS_KEY = 'tapx_currency_prefs_v1';
export const FX_RATES_CACHE_KEY = 'tapx_fx_rates_v1';

const NON_CIRCULATING_CODES = new Set([
  'BOV',
  'BYR',
  'CHE',
  'CHW',
  'COU',
  'CUC',
  'HRK',
  'MRO',
  'MXV',
  'SLL',
  'STD',
  'USN',
  'UYI',
  'UYW',
  'VED',
  'VEF',
  'XAG',
  'XAU',
  'XBA',
  'XBB',
  'XBC',
  'XBD',
  'XDR',
  'XPD',
  'XPT',
  'XSU',
  'XTS',
  'XUA',
  'XXX',
  'ZMK',
  'ZWL'
]);

const EXTRA_FRIENDLY_NAMES = {
  CLF: 'Chilean Unit of Account',
  CNH: 'Chinese Yuan (Offshore)',
  FOK: 'Faroese Króna',
  GGP: 'Guernsey Pound',
  IMP: 'Isle of Man Pound',
  JEP: 'Jersey Pound',
  KID: 'Kiribati Dollar',
  SLE: 'Sierra Leonean Leone',
  TVD: 'Tuvaluan Dollar',
  ZWG: 'Zimbabwe Gold'
};

// Curated metadata for top currencies where narrow symbols, flags, or local groupings benefit from explicit hints.
const CURATED_CURRENCY_OVERRIDES = [
  { code: 'INR', symbol: '₹', flag: '🇮🇳', name: 'Indian Rupee', locale: 'en-IN', decimals: 2 },
  { code: 'USD', symbol: '$', flag: '🇺🇸', name: 'US Dollar', locale: 'en-US', decimals: 2 },
  { code: 'EUR', symbol: '€', flag: '🇪🇺', name: 'Euro', locale: 'en-IE', decimals: 2 },
  { code: 'GBP', symbol: '£', flag: '🇬🇧', name: 'British Pound', locale: 'en-GB', decimals: 2 },
  { code: 'AED', symbol: 'د.إ', flag: '🇦🇪', name: 'UAE Dirham', locale: 'en-US', decimals: 2 },
  { code: 'SGD', symbol: 'S$', flag: '🇸🇬', name: 'Singapore Dollar', locale: 'en-SG', decimals: 2 },
  { code: 'JPY', symbol: '¥', flag: '🇯🇵', name: 'Japanese Yen', locale: 'ja-JP', decimals: 0 },
  { code: 'CAD', symbol: 'C$', flag: '🇨🇦', name: 'Canadian Dollar', locale: 'en-CA', decimals: 2 },
  { code: 'AUD', symbol: 'A$', flag: '🇦🇺', name: 'Australian Dollar', locale: 'en-AU', decimals: 2 },
  { code: 'CHF', symbol: 'CHF', flag: '🇨🇭', name: 'Swiss Franc', locale: 'de-CH', decimals: 2 },
  { code: 'THB', symbol: '฿', flag: '🇹🇭', name: 'Thai Baht', locale: 'en-US', decimals: 2 },
  { code: 'KRW', symbol: '₩', flag: '🇰🇷', name: 'South Korean Won', locale: 'ko-KR', decimals: 0 },
  { code: 'CNY', symbol: '¥', flag: '🇨🇳', name: 'Chinese Yuan', locale: 'zh-CN', decimals: 2 },
  { code: 'HKD', symbol: 'HK$', flag: '🇭🇰', name: 'Hong Kong Dollar', locale: 'en-HK', decimals: 2 },
  { code: 'MYR', symbol: 'RM', flag: '🇲🇾', name: 'Malaysian Ringgit', locale: 'en-MY', decimals: 2 },
  { code: 'SAR', symbol: 'SAR', flag: '🇸🇦', name: 'Saudi Riyal', locale: 'en-US', decimals: 2 },
  { code: 'QAR', symbol: 'QAR', flag: '🇶🇦', name: 'Qatari Riyal', locale: 'en-US', decimals: 2 },
  { code: 'KWD', symbol: 'KWD', flag: '🇰🇼', name: 'Kuwaiti Dinar', locale: 'en-US', decimals: 3 },
  { code: 'BHD', symbol: 'BHD', flag: '🇧🇭', name: 'Bahraini Dinar', locale: 'en-US', decimals: 3 },
  { code: 'OMR', symbol: 'OMR', flag: '🇴🇲', name: 'Omani Rial', locale: 'en-US', decimals: 3 },
  { code: 'NZD', symbol: 'NZ$', flag: '🇳🇿', name: 'New Zealand Dollar', locale: 'en-NZ', decimals: 2 },
  { code: 'IDR', symbol: 'Rp', flag: '🇮🇩', name: 'Indonesian Rupiah', locale: 'id-ID', decimals: 0 },
  { code: 'VND', symbol: '₫', flag: '🇻🇳', name: 'Vietnamese Dong', locale: 'vi-VN', decimals: 0 },
  { code: 'PHP', symbol: '₱', flag: '🇵🇭', name: 'Philippine Peso', locale: 'en-PH', decimals: 2 },
  { code: 'TWD', symbol: 'NT$', flag: '🇹🇼', name: 'New Taiwan Dollar', locale: 'zh-TW', decimals: 2 },
  { code: 'BRL', symbol: 'R$', flag: '🇧🇷', name: 'Brazilian Real', locale: 'pt-BR', decimals: 2 },
  { code: 'MXN', symbol: 'MX$', flag: '🇲🇽', name: 'Mexican Peso', locale: 'es-MX', decimals: 2 },
  { code: 'ZAR', symbol: 'R', flag: '🇿🇦', name: 'South African Rand', locale: 'en-ZA', decimals: 2 },
  { code: 'TRY', symbol: '₺', flag: '🇹🇷', name: 'Turkish Lira', locale: 'tr-TR', decimals: 2 },
  { code: 'PLN', symbol: 'zł', flag: '🇵🇱', name: 'Polish Zloty', locale: 'pl-PL', decimals: 2 },
  { code: 'SEK', symbol: 'kr', flag: '🇸🇪', name: 'Swedish Krona', locale: 'sv-SE', decimals: 2 },
  { code: 'NOK', symbol: 'kr', flag: '🇳🇴', name: 'Norwegian Krone', locale: 'nb-NO', decimals: 2 },
  { code: 'DKK', symbol: 'kr', flag: '🇩🇰', name: 'Danish Krone', locale: 'da-DK', decimals: 2 },
  { code: 'ILS', symbol: '₪', flag: '🇮🇱', name: 'Israeli New Shekel', locale: 'he-IL', decimals: 2 },
  { code: 'PKR', symbol: '₨', flag: '🇵🇰', name: 'Pakistani Rupee', locale: 'en-PK', decimals: 2 },
  { code: 'BDT', symbol: '৳', flag: '🇧🇩', name: 'Bangladeshi Taka', locale: 'en-BD', decimals: 2 },
  { code: 'LKR', symbol: 'Rs', flag: '🇱🇰', name: 'Sri Lankan Rupee', locale: 'en-LK', decimals: 2 },
  { code: 'NPR', symbol: 'Rs', flag: '🇳🇵', name: 'Nepalese Rupee', locale: 'en-NP', decimals: 2 },
  { code: 'EGP', symbol: 'E£', flag: '🇪🇬', name: 'Egyptian Pound', locale: 'en-EG', decimals: 2 },
  { code: 'NGN', symbol: '₦', flag: '🇳🇬', name: 'Nigerian Naira', locale: 'en-NG', decimals: 2 },
  { code: 'KES', symbol: 'KSh', flag: '🇰🇪', name: 'Kenyan Shilling', locale: 'en-KE', decimals: 2 },
  { code: 'RUB', symbol: '₽', flag: '🇷🇺', name: 'Russian Ruble', locale: 'ru-RU', decimals: 2 },
  { code: 'UAH', symbol: '₴', flag: '🇺🇦', name: 'Ukrainian Hryvnia', locale: 'uk-UA', decimals: 2 }
];

// Fast quick-pick currencies rendered before expanding the full searchable world list.
export const CURRENCIES = CURATED_CURRENCY_OVERRIDES.slice(0, 12);

// Fallback rates anchored at USD = 1.0 when offline before first live fetch.
export const DEFAULT_RATES_USD = {
  USD: 1,
  INR: 84.5,
  EUR: 0.92,
  GBP: 0.79,
  AED: 3.6725,
  SGD: 1.34,
  JPY: 151.0,
  CAD: 1.4,
  AUD: 1.54,
  CHF: 0.88,
  THB: 34.4,
  KRW: 1390,
  CNY: 7.24,
  HKD: 7.78,
  MYR: 4.44,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.307,
  BHD: 0.376,
  OMR: 0.385,
  NZD: 1.69,
  IDR: 15850,
  VND: 25400,
  PHP: 58.6,
  TWD: 32.5,
  BRL: 5.8,
  MXN: 20.3,
  ZAR: 18.1,
  TRY: 34.6,
  PLN: 4.1,
  SEK: 10.9,
  NOK: 11.1,
  DKK: 6.9,
  ILS: 3.72,
  PKR: 278,
  BDT: 119.5,
  LKR: 292,
  NPR: 135.2,
  EGP: 49.6,
  NGN: 1650,
  KES: 129,
  RUB: 98,
  UAH: 41.5
};

const CURATED_BY_CODE = new Map(CURATED_CURRENCY_OVERRIDES.map((c) => [c.code, c]));
const SPECIAL_FLAG_MAP = {
  ANG: '🇨🇼',
  EUR: '🇪🇺',
  XAF: '🌍',
  XCD: '🌴',
  XCG: '🇨🇼',
  XDR: '🌐',
  XOF: '🌍',
  XPF: '🇵🇫',
  XSU: '🌐',
  BTC: '₿'
};

const SYMBOL_TO_CODE = {
  '₹': 'INR',
  rs: 'INR',
  'rs.': 'INR',
  inr: 'INR',
  $: 'USD',
  us$: 'USD',
  usd: 'USD',
  '€': 'EUR',
  eur: 'EUR',
  '£': 'GBP',
  gbp: 'GBP',
  'د.إ': 'AED',
  aed: 'AED',
  s$: 'SGD',
  sgd: 'SGD',
  '¥': 'JPY',
  jpy: 'JPY',
  c$: 'CAD',
  cad: 'CAD',
  a$: 'AUD',
  aud: 'AUD',
  chf: 'CHF',
  '฿': 'THB',
  thb: 'THB',
  '₩': 'KRW',
  krw: 'KRW',
  '₫': 'VND',
  vnd: 'VND',
  '₱': 'PHP',
  php: 'PHP',
  '₺': 'TRY',
  '₪': 'ILS',
  '₦': 'NGN',
  '৳': 'BDT',
  '₴': 'UAH',
  '₽': 'RUB',
  zł: 'PLN'
};

const FX_CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const META_CACHE = new Map();

let currencyDisplayNames = null;
let regionDisplayNames = null;
try {
  if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
    currencyDisplayNames = new Intl.DisplayNames(['en'], { type: 'currency' });
    regionDisplayNames = new Intl.DisplayNames(['en'], { type: 'region' });
  }
} catch {
  currencyDisplayNames = null;
  regionDisplayNames = null;
}

function isoCountryToFlagEmoji(countryCode) {
  if (!/^[A-Z]{2}$/.test(countryCode)) return '';
  const A = 0x1f1e6 - 65;
  return String.fromCodePoint(A + countryCode.charCodeAt(0), A + countryCode.charCodeAt(1));
}

function resolveCurrencyFlag(code) {
  if (SPECIAL_FLAG_MAP[code]) return SPECIAL_FLAG_MAP[code];
  const prefix = code.slice(0, 2);
  if (regionDisplayNames) {
    try {
      const regionName = regionDisplayNames.of(prefix);
      if (regionName && regionName !== prefix) {
        return isoCountryToFlagEmoji(prefix) || '💱';
      }
    } catch {
      // Ignore invalid 2-letter region prefix
    }
  }
  return '💱';
}

function resolveIntlCurrencyMeta(code) {
  if (CURATED_BY_CODE.has(code)) return CURATED_BY_CODE.get(code);
  if (META_CACHE.has(code)) return META_CACHE.get(code);

  let name = EXTRA_FRIENDLY_NAMES[code] || code;
  if (!EXTRA_FRIENDLY_NAMES[code] && currencyDisplayNames) {
    try {
      const rawName = currencyDisplayNames.of(code) || code;
      // Strip historical year suffixes like "(1973–2017)" or "(1964—2022)" returned by ICU/Safari.
      name = rawName.replace(/\s*\([^)]*\d{3,4}[^)]*\)/g, '').replace(/\s+/g, ' ').trim() || code;
    } catch {
      name = code;
    }
  }

  let symbol = code;
  let decimals = 2;
  try {
    const nf = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol'
    });
    decimals = nf.resolvedOptions().maximumFractionDigits ?? 2;
    const part = nf.formatToParts(0).find((p) => p.type === 'currency')?.value;
    if (part) symbol = part;
  } catch {
    // Fallback for custom non-ISO 3-letter codes (e.g. BTC)
    symbol = code;
    decimals = 2;
  }

  const meta = {
    code,
    symbol,
    flag: resolveCurrencyFlag(code),
    name,
    locale: 'en-US',
    decimals
  };
  META_CACHE.set(code, meta);
  return meta;
}

export function roundForCurrency(value, currencyCode = 'INR') {
  const num = Number(value) || 0;
  const decimals = getCurrencyMeta(currencyCode).decimals;
  const factor = 10 ** decimals;
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

export function normalizeCurrencyCode(raw, fallback = 'INR') {
  const safeFallback = /^[A-Z]{3}$/.test(String(fallback || '').trim().toUpperCase())
    ? String(fallback).trim().toUpperCase()
    : 'INR';
  const text = String(raw || '').trim();
  if (!text) return safeFallback;
  const upper = text.toUpperCase();
  if (CURATED_BY_CODE.has(upper)) return upper;
  const lower = text.toLowerCase();
  if (SYMBOL_TO_CODE[lower]) return SYMBOL_TO_CODE[lower];
  if (/^[A-Z]{3}$/.test(upper)) return upper;
  return safeFallback;
}

export function getCurrencyMeta(rawCode = 'INR') {
  const code = normalizeCurrencyCode(rawCode, 'INR');
  return resolveIntlCurrencyMeta(code);
}

export function getCurrencySymbol(rawCode = 'INR') {
  return getCurrencyMeta(rawCode).symbol;
}

export function getAllCurrencies(extraCodes = []) {
  const seen = new Set();
  const popularList = [];
  const restCodes = new Set();

  for (const item of CURATED_CURRENCY_OVERRIDES) {
    seen.add(item.code);
    popularList.push(item);
  }

  if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
    try {
      for (const code of Intl.supportedValuesOf('currency')) {
        const upper = String(code || '').toUpperCase();
        if (!/^[A-Z]{3}$/.test(upper) || NON_CIRCULATING_CODES.has(upper) || seen.has(upper)) continue;
        restCodes.add(upper);
      }
    } catch {
      // Ignore on unsupported environments
    }
  }

  if (Array.isArray(extraCodes)) {
    for (const raw of extraCodes) {
      const upper = String(raw || '').trim().toUpperCase();
      if (/^[A-Z]{3}$/.test(upper) && !NON_CIRCULATING_CODES.has(upper) && !seen.has(upper)) {
        restCodes.add(upper);
      }
    }
  }

  const remaining = Array.from(restCodes)
    .sort()
    .map((code) => resolveIntlCurrencyMeta(code));

  return [...popularList, ...remaining];
}

export function searchCurrencies(query = '', extraCodes = []) {
  const all = getAllCurrencies(extraCodes);
  const trimmed = String(query || '').trim();
  if (!trimmed) return all;

  const qLower = trimmed.toLowerCase();
  const qUpper = trimmed.toUpperCase();

  const exactCode = [];
  const prefixCode = [];
  const nameOrSymbol = [];

  for (const item of all) {
    const codeUpper = item.code.toUpperCase();
    const nameLower = item.name.toLowerCase();
    const symLower = item.symbol.toLowerCase();

    if (codeUpper === qUpper) {
      exactCode.push(item);
    } else if (codeUpper.startsWith(qUpper)) {
      prefixCode.push(item);
    } else if (
      nameLower.includes(qLower) ||
      symLower.includes(qLower) ||
      codeUpper.includes(qUpper)
    ) {
      nameOrSymbol.push(item);
    }
  }

  const results = [...exactCode, ...prefixCode, ...nameOrSymbol];
  if (/^[A-Z]{3}$/.test(qUpper) && !exactCode.some((c) => c.code === qUpper)) {
    // Keep real ISO currency name/code matches first (e.g. "Won" -> KRW, "Yen" -> JPY),
    // appending a custom 3-letter code option at the end (or first when nothing else matched).
    results.push({
      ...resolveIntlCurrencyMeta(qUpper),
      isCustom: true
    });
  }
  return results;
}

export function resolveWalletCurrency(wallet, walletCurrenciesMap = null, homeCurrency = 'INR') {
  const raw = wallet?.currency || walletCurrenciesMap?.[wallet?.id] || homeCurrency;
  return normalizeCurrencyCode(raw, normalizeCurrencyCode(homeCurrency, 'INR'));
}

export function enrichAccountsWithCurrency(accounts, walletCurrenciesMap = null, homeCurrency = 'INR') {
  const baseHome = normalizeCurrencyCode(homeCurrency, 'INR');
  return (Array.isArray(accounts) ? accounts : []).map((wallet) => ({
    ...wallet,
    currency: resolveWalletCurrency(wallet, walletCurrenciesMap, baseHome)
  }));
}

export function formatCurrencyAmount(
  amount,
  currencyCode = 'INR',
  { minimumFractionDigits, maximumFractionDigits, showCode = false } = {}
) {
  const meta = getCurrencyMeta(currencyCode);
  const abs = Math.abs(Number(amount) || 0);
  const maxFrac =
    typeof maximumFractionDigits === 'number'
      ? Math.min(meta.decimals, maximumFractionDigits)
      : meta.decimals;
  const minFrac =
    typeof minimumFractionDigits === 'number' ? Math.min(maxFrac, minimumFractionDigits) : 0;
  const needsSpace = /[A-Za-z0-9\u0600-\u06FF]$/.test(meta.symbol);
  const prefix = needsSpace ? `${meta.symbol} ` : meta.symbol;
  const formatted = abs.toLocaleString(meta.locale, {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac
  });
  const appendCode = showCode && meta.symbol.toUpperCase() !== meta.code;
  return appendCode ? `${prefix}${formatted} ${meta.code}` : `${prefix}${formatted}`;
}

export function convertCurrencyAmount(amount, fromCode, toCode, ratesObj = DEFAULT_RATES_USD) {
  const numeric = Number(amount) || 0;
  const from = normalizeCurrencyCode(fromCode, 'INR');
  const to = normalizeCurrencyCode(toCode, 'INR');
  if (!numeric || from === to) return roundForCurrency(numeric, to);

  const rates = { ...DEFAULT_RATES_USD, ...(ratesObj || {}) };
  const fromRate = Number(rates[from]);
  const toRate = Number(rates[to]);
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate) || toRate <= 0) {
    return roundForCurrency(numeric, to);
  }
  return roundForCurrency((numeric / fromRate) * toRate, to);
}

export function getExchangeRate(fromCode, toCode, ratesObj = DEFAULT_RATES_USD) {
  const from = normalizeCurrencyCode(fromCode, 'INR');
  const to = normalizeCurrencyCode(toCode, 'INR');
  if (from === to) return 1;
  const rates = { ...DEFAULT_RATES_USD, ...(ratesObj || {}) };
  const fromRate = Number(rates[from]);
  const toRate = Number(rates[to]);
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate) || toRate <= 0) {
    return 1;
  }
  return toRate / fromRate;
}

export function loadCachedFxRates() {
  try {
    const raw = localStorage.getItem(FX_RATES_CACHE_KEY);
    if (!raw) return { rates: { ...DEFAULT_RATES_USD }, updatedAt: '', isFresh: false };
    const parsed = JSON.parse(raw);
    const mergedRates = { ...DEFAULT_RATES_USD, ...(parsed?.rates || {}) };
    const ts = Date.parse(parsed?.updatedAt || '') || 0;
    const isFresh = ts > 0 && Date.now() - ts < FX_CACHE_MAX_AGE_MS;
    return { rates: mergedRates, updatedAt: parsed?.updatedAt || '', isFresh };
  } catch {
    return { rates: { ...DEFAULT_RATES_USD }, updatedAt: '', isFresh: false };
  }
}

export function saveCachedFxRates(ratesObj, updatedAt = new Date().toISOString()) {
  const merged = { ...DEFAULT_RATES_USD };
  if (ratesObj && typeof ratesObj === 'object') {
    for (const [k, v] of Object.entries(ratesObj)) {
      const code = String(k).toUpperCase();
      const val = Number(v);
      // Accept all valid 3-letter ISO currency codes so any user-chosen currency gets live conversion.
      if (/^[A-Z]{3}$/.test(code) && Number.isFinite(val) && val > 0) {
        merged[code] = val;
      }
    }
  }
  try {
    localStorage.setItem(FX_RATES_CACHE_KEY, JSON.stringify({ rates: merged, updatedAt }));
  } catch {}
  return { rates: merged, updatedAt };
}

export async function fetchLatestFxRates() {
  const endpoints = ['/api/rates', 'https://open.er-api.com/v6/latest/USD'];
  for (const url of endpoints) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) continue;
      const data = await res.json();
      const rates = data?.rates;
      if (rates && typeof rates === 'object' && Number(rates.INR || rates.EUR) > 0) {
        return saveCachedFxRates(rates, new Date().toISOString());
      }
    } catch {
      // Fall through to next endpoint or local cached rates
    }
  }
  return loadCachedFxRates();
}

export function loadCurrencyPrefs(fallbackHomeCurrency = 'INR') {
  const safeDefault = normalizeCurrencyCode(fallbackHomeCurrency, 'INR');
  try {
    const raw = localStorage.getItem(CURRENCY_PREFS_KEY);
    if (!raw) return { homeCurrency: safeDefault, walletCurrencies: {}, updatedAt: '' };
    const parsed = JSON.parse(raw);
    const walletCurrencies = {};
    if (parsed?.walletCurrencies && typeof parsed.walletCurrencies === 'object') {
      for (const [id, code] of Object.entries(parsed.walletCurrencies)) {
        if (id && code) walletCurrencies[id] = normalizeCurrencyCode(code, safeDefault);
      }
    }
    return {
      homeCurrency: normalizeCurrencyCode(parsed?.homeCurrency, safeDefault),
      walletCurrencies,
      updatedAt: typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : ''
    };
  } catch {
    return { homeCurrency: safeDefault, walletCurrencies: {}, updatedAt: '' };
  }
}

export function saveCurrencyPrefs({ homeCurrency, walletCurrencies = {}, updatedAt = '' }) {
  const cleanedHome = normalizeCurrencyCode(homeCurrency, 'INR');
  const cleanedWallets = {};
  if (walletCurrencies && typeof walletCurrencies === 'object') {
    for (const [id, code] of Object.entries(walletCurrencies)) {
      if (id && code) cleanedWallets[id] = normalizeCurrencyCode(code, cleanedHome);
    }
  }
  const next = {
    homeCurrency: cleanedHome,
    walletCurrencies: cleanedWallets,
    updatedAt: String(updatedAt || '')
  };
  try {
    localStorage.setItem(CURRENCY_PREFS_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function buildCloudCurrencyPayload({
  homeCurrency = 'INR',
  walletCurrencies = {},
  updatedAt = new Date().toISOString()
} = {}) {
  const home = normalizeCurrencyCode(homeCurrency, 'INR');
  const wallets = {};
  if (walletCurrencies && typeof walletCurrencies === 'object') {
    for (const [id, code] of Object.entries(walletCurrencies)) {
      if (id && code) wallets[id] = normalizeCurrencyCode(code, home);
    }
  }
  return {
    v: 1,
    homeCurrency: home,
    walletCurrencies: wallets,
    updatedAt
  };
}

export function mergeCloudCurrencyPayload(localState, remotePayload) {
  const local = localState || {};
  const localWallets = local.walletCurrencies && typeof local.walletCurrencies === 'object'
    ? local.walletCurrencies
    : {};
  const localHome = normalizeCurrencyCode(local.homeCurrency, 'INR');

  if (!remotePayload || typeof remotePayload !== 'object') {
    return {
      homeCurrency: localHome,
      walletCurrencies: { ...localWallets },
      updatedAt: local.updatedAt || '',
      changed: false,
      needsPush: false
    };
  }

  const remoteTs = Date.parse(remotePayload.updatedAt || '') || 0;
  const localTs = Date.parse(local.updatedAt || '') || 0;
  const preferRemote = remoteTs > localTs;

  const remoteHome = normalizeCurrencyCode(remotePayload.homeCurrency, localHome);
  const remoteWallets = remotePayload.walletCurrencies && typeof remotePayload.walletCurrencies === 'object'
    ? remotePayload.walletCurrencies
    : {};

  const mergedWallets = {};
  const allIds = new Set([...Object.keys(localWallets), ...Object.keys(remoteWallets)]);
  for (const id of allIds) {
    const pick = preferRemote
      ? remoteWallets[id] || localWallets[id]
      : localWallets[id] || remoteWallets[id];
    if (pick) mergedWallets[id] = normalizeCurrencyCode(pick, preferRemote ? remoteHome : localHome);
  }

  const finalHome = preferRemote ? remoteHome : localHome;
  const finalUpdatedAt = preferRemote
    ? String(remotePayload.updatedAt || '')
    : String(local.updatedAt || remotePayload.updatedAt || '');

  const walletsChanged =
    Object.keys(mergedWallets).length !== Object.keys(localWallets).length ||
    Object.keys(mergedWallets).some((k) => mergedWallets[k] !== localWallets[k]);

  const changed = walletsChanged || finalHome !== localHome;
  const remoteMissingLocalKeys = Object.keys(mergedWallets).some((k) => remoteWallets[k] !== mergedWallets[k]);

  return {
    homeCurrency: finalHome,
    walletCurrencies: mergedWallets,
    updatedAt: finalUpdatedAt,
    changed,
    needsPush: !preferRemote && (localTs > remoteTs || remoteMissingLocalKeys)
  };
}
