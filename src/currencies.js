export const CURRENCY_PREFS_KEY = 'tapx_currency_prefs_v1';
export const FX_RATES_CACHE_KEY = 'tapx_fx_rates_v1';

export const CURRENCIES = [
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
  { code: 'THB', symbol: '฿', flag: '🇹🇭', name: 'Thai Baht', locale: 'en-US', decimals: 2 }
];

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
  THB: 34.4
};

const CURRENCY_BY_CODE = new Map(CURRENCIES.map((c) => [c.code, c]));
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
  thb: 'THB'
};

const FX_CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000;

export function roundForCurrency(value, currencyCode = 'INR') {
  const num = Number(value) || 0;
  const decimals = getCurrencyMeta(currencyCode).decimals;
  const factor = 10 ** decimals;
  return Math.round((num + Number.EPSILON) * factor) / factor;
}

export function normalizeCurrencyCode(raw, fallback = 'INR') {
  const text = String(raw || '').trim();
  if (!text) return CURRENCY_BY_CODE.has(fallback) ? fallback : 'INR';
  const upper = text.toUpperCase();
  if (CURRENCY_BY_CODE.has(upper)) return upper;
  const lower = text.toLowerCase();
  if (SYMBOL_TO_CODE[lower]) return SYMBOL_TO_CODE[lower];
  if (/^[A-Z]{3}$/.test(upper)) return upper;
  return CURRENCY_BY_CODE.has(fallback) ? fallback : 'INR';
}

export function getCurrencyMeta(rawCode = 'INR') {
  const code = normalizeCurrencyCode(rawCode, 'INR');
  return (
    CURRENCY_BY_CODE.get(code) || {
      code,
      symbol: code,
      flag: '💱',
      name: code,
      locale: 'en-US',
      decimals: 2
    }
  );
}

export function getCurrencySymbol(rawCode = 'INR') {
  return getCurrencyMeta(rawCode).symbol;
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
  const prefix = meta.code === 'AED' || meta.code === 'CHF' ? `${meta.symbol} ` : meta.symbol;
  const formatted = abs.toLocaleString(meta.locale, {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac
  });
  return showCode ? `${prefix}${formatted} ${meta.code}` : `${prefix}${formatted}`;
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
      if (CURRENCY_BY_CODE.has(code) && Number.isFinite(val) && val > 0) {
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
