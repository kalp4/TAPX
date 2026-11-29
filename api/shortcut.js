import { createClient } from '@supabase/supabase-js';

const DEFAULT_CATEGORIES = [
  'Food & Drinks',
  'Groceries',
  'Transport',
  'Shopping',
  'Entertainment',
  'Bills & Recharge',
  'Health & Fitness',
  'Income & Allowance'
];

const AMOUNT_KEYS = ['amount', 'amt', 'price', 'value', 'input', 'provided input', 'providedinput', 'number'];
const ACCOUNT_KEYS = ['wallet', 'selectedwallet', 'selected_wallet', 'account', 'selectedaccount', 'selected_account', 'wallets'];
const CATEGORY_KEYS = [
  'category', 'selectedcategory', 'selected_category', 'chosencategory', 'chosen_category', 'cat',
  'subcategory', 'expense_category', 'income_category', 'chosenitem', 'chosen item',
  'menuresult', 'menu result', 'item', 'categories'
];
const INCOME_CATEGORY_PATTERN = /income|allowance|salary/i;
const EXPENSE_TOKEN_PATTERN = /^(expense|spent|spend|debit|-)$/i;
const INCOME_TOKEN_PATTERN = /^(income|earned|earn|credit|\+)$/i;

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeForComparison(value) {
  return String(value || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .trim()
    .toLowerCase();
}

function unwrapSingleElement(value) {
  return Array.isArray(value) && value.length === 1 ? unwrapSingleElement(value[0]) : value;
}

function isScalarCandidate(value) {
  const scalar = unwrapSingleElement(value);
  if (scalar === undefined || scalar === null || Array.isArray(scalar)) return false;
  const text = String(scalar).trim();
  if (!text || text.includes('\n')) return false;
  // Reject concatenated menu list dumps when the full category catalog is passed as text.
  return !(text.includes('Food & Drinks') && text.includes('Groceries'));
}

async function readRequestBody(req) {
  if (req.body !== undefined && req.body !== null) {
    return Buffer.isBuffer(req.body) ? req.body.toString('utf-8') : req.body;
  }
  if (
    req.readableEnded ||
    req.destroyed ||
    (req.method === 'GET' && !req.headers['content-length'] && !req.headers['transfer-encoding'])
  ) {
    return '';
  }

  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => resolve(body));
    req.on('error', () => resolve(''));
  });
}

function parseNormalizedPayload(rawBody, query = {}) {
  let parsed = {};
  if (typeof rawBody === 'object' && rawBody !== null && !Buffer.isBuffer(rawBody)) {
    parsed = { ...rawBody };
  } else if (typeof rawBody === 'string') {
    const trimmed = rawBody.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try { parsed = JSON.parse(trimmed); } catch { parsed = {}; }
    } else if (trimmed.includes('=')) {
      try { parsed = Object.fromEntries(new URLSearchParams(trimmed).entries()); } catch { parsed = {}; }
    } else if (/^\d+(\.\d+)?$/.test(trimmed)) {
      parsed = { amount: trimmed };
    }
  }

  const normalized = {};
  for (const [key, val] of Object.entries({ ...query, ...parsed })) {
    normalized[String(key).trim().toLowerCase()] = unwrapSingleElement(val);
  }
  return normalized;
}

function extractAmount(payload) {
  for (const key of AMOUNT_KEYS) {
    const raw = payload[key];
    if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
      const value = Number(String(raw).replace(/[^0-9.]/g, ''));
      if (!isNaN(value) && value > 0) return value;
    }
  }

  for (const [key, val] of Object.entries(payload)) {
    if (key === 'token' || key === 'q') continue;
    const text = String(val ?? '').trim();
    if (/^[₹$€£]?\s*\d+(\.\d+)?$/.test(text)) {
      const value = Number(text.replace(/[^0-9.]/g, ''));
      if (!isNaN(value) && value > 0) return value;
    }
  }
  return 0;
}

function extractShorthandAmount(rawQuery) {
  const tokens = String(rawQuery || '').trim().split(/\s+/).filter(Boolean);
  const candidates = [];

  for (const token of tokens) {
    const match = token.match(/^([+-]?[₹$€£]?)(\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3}|\d+)(\.\d+)?$/);
    if (!match) continue;
    const value = Number(match[2].replace(/,/g, '') + (match[3] || ''));
    if (Number.isFinite(value) && value > 0) {
      candidates.push({ rawToken: token, value, hasPrefix: Boolean(match[1]) });
    }
  }

  if (candidates.length === 0) {
    if (/\d,\d/.test(rawQuery)) return null;
    const fallback = String(rawQuery || '').match(/(\d+(?:\.\d+)?)/);
    if (!fallback) return null;
    const value = Number(fallback[1]);
    return value > 0 ? { rawToken: fallback[0], value } : null;
  }

  const explicit = candidates.find((candidate) => candidate.hasPrefix);
  if (explicit) return explicit;
  return candidates.length > 1 ? [...candidates].sort((a, b) => b.value - a.value)[0] : candidates[0];
}

function normalizeTransactionType(rawType, queryText = '') {
  const scalar = unwrapSingleElement(rawType);
  if (Array.isArray(scalar)) return 'expense';

  const text = String(scalar || '').trim().toLowerCase();
  if (text.includes('expense') && text.includes('income')) return 'expense';
  if (EXPENSE_TOKEN_PATTERN.test(text) || text.startsWith('expense') || text.startsWith('spent')) return 'expense';
  if (INCOME_TOKEN_PATTERN.test(text) || text.startsWith('income') || text.startsWith('earn')) return 'income';

  const queryLower = String(queryText || '').trim().toLowerCase();
  return queryLower.startsWith('+') || /\b(income|earned|earn|received|salary|allowance)\b/.test(queryLower)
    ? 'income'
    : 'expense';
}

function mergeKnownCategories(metaCategories) {
  const list = Array.isArray(metaCategories)
    ? metaCategories.map((c) => (typeof c === 'object' && c !== null ? c.name : String(c))).filter(Boolean)
    : [];
  const seen = new Set(list.map(normalizeForComparison));

  for (const fallback of DEFAULT_CATEGORIES) {
    const key = normalizeForComparison(fallback);
    if (!seen.has(key)) {
      list.push(fallback);
      seen.add(key);
    }
  }
  return list;
}

function findExactOrPartialMatch(candidate, items) {
  if (!Array.isArray(items) || items.length === 0) return '';
  const rawCandidate = String(candidate || '').trim().toLowerCase();
  if (!rawCandidate) return '';

  const exactRaw = items.find((item) => String(item || '').trim().toLowerCase() === rawCandidate);
  if (exactRaw) return exactRaw;

  const cleanCandidate = normalizeForComparison(candidate);
  if (!cleanCandidate) return '';

  const exactClean = items.find((item) => normalizeForComparison(item) === cleanCandidate);
  if (exactClean) return exactClean;

  return (
    items.find((item) => {
      const cleanItem = normalizeForComparison(item);
      if (!cleanItem) return false;
      const firstWord = cleanItem.split(/[\s&/]+/)[0];
      return (
        cleanItem.includes(cleanCandidate) ||
        cleanCandidate.includes(cleanItem) ||
        (firstWord.length >= 3 && cleanCandidate === firstWord)
      );
    }) || ''
  );
}

function resolveAccount(payload, payloadValues, dbAccounts) {
  for (const key of ACCOUNT_KEYS) {
    if (!isScalarCandidate(payload[key])) continue;
    return findExactOrPartialMatch(payload[key], dbAccounts) || String(unwrapSingleElement(payload[key])).trim();
  }
  for (const val of payloadValues) {
    if (!isScalarCandidate(val)) continue;
    const match = findExactOrPartialMatch(val, dbAccounts);
    if (match) return match;
  }
  return dbAccounts[0] || 'UPI';
}

function resolveCategory(payload, payloadValues, dbCategories, matchedAccount, type) {
  const isIgnoredToken = (text) =>
    normalizeForComparison(text) === normalizeForComparison(matchedAccount) ||
    EXPENSE_TOKEN_PATTERN.test(text) ||
    INCOME_TOKEN_PATTERN.test(text);

  for (const key of CATEGORY_KEYS) {
    if (!isScalarCandidate(payload[key])) continue;
    const text = String(unwrapSingleElement(payload[key])).trim();
    if (isIgnoredToken(text)) continue;
    return findExactOrPartialMatch(text, dbCategories) || text;
  }

  for (const val of payloadValues) {
    if (!isScalarCandidate(val)) continue;
    const text = String(unwrapSingleElement(val)).trim();
    if (isIgnoredToken(text) || /^[₹$€£]?\s*\d+(\.\d+)?$/.test(text)) continue;
    const match = findExactOrPartialMatch(text, dbCategories);
    if (match) return match;
  }

  if (type === 'income') {
    return dbCategories.find((c) => INCOME_CATEGORY_PATTERN.test(String(c))) || 'Income & Allowance';
  }
  return dbCategories.find((c) => !INCOME_CATEGORY_PATTERN.test(String(c))) || dbCategories[0] || 'Food & Drinks';
}

function formatSummaryBanner(data, fallbackAmount, fallbackAccount, selectedCategory, type = 'expense') {
  let result = data;
  if (typeof result === 'string') {
    try { result = JSON.parse(result); } catch { return result; }
  }
  if (result?.error) return `⚠️ ${result.error}`;

  const currency = result?.currency || '₹';
  const amount = Number(result?.amount ?? fallbackAmount ?? 0);
  const formattedAmt = amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  });
  const accountName = String(result?.wallet_name || result?.wallet || fallbackAccount || 'Account').trim();
  const categoryName = String(selectedCategory || result?.category_name || result?.category || '').trim();
  const newBalance = result?.new_balance ?? result?.balance;
  const isIncome = normalizeTransactionType(result?.type || type) === 'income';
  const sign = isIncome ? '+' : '-';
  const badge = isIncome ? '💰' : '✅';
  const categorySuffix = categoryName ? ` • ${categoryName}` : '';

  if (newBalance !== undefined && newBalance !== null && !isNaN(Number(newBalance))) {
    const formattedBalance = Number(newBalance).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${badge} ${sign}${currency}${formattedAmt}${categorySuffix}\n💳 ${accountName}: ${currency}${formattedBalance}`;
  }
  return `${badge} ${sign}${currency}${formattedAmt} logged to ${accountName}${categorySuffix}`;
}

async function fetchShortcutMetadata(supabase, token) {
  const { data, error } = await supabase.rpc('shortcut_get_meta', { p_token: token });
  if (error) return { status: 500, error: error.message };
  if (data?.error) return { status: 401, error: data.error };

  const accounts = Array.isArray(data?.wallets) && data.wallets.length > 0 ? data.wallets : ['UPI', 'Cash'];
  const categories = mergeKnownCategories(data?.categories);
  return { status: 200, raw: data, accounts, categories };
}

async function commitShortcutEntry(supabase, res, { token, amount, account, category, type, note }) {
  // Embed [cat:Name] so client synchronization heals category_id if SQL RPC uses a fallback.
  const taggedNote = category ? (note ? `${note} [cat:${category}]` : `[cat:${category}]`) : note;
  const { data, error } = await supabase.rpc('shortcut_quick_log', {
    p_token: token,
    p_amount: amount,
    p_wallet_name: account,
    p_category_name: category,
    p_type: type,
    p_note: taggedNote
  });

  if (error) return res.status(500).send(`⚠️ ${error.message}`);
  return res.status(200).send(formatSummaryBanner(data, amount, account, category, type));
}

export default async function handler(req, res) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(500).send('⚠️ Missing Supabase environment configuration');
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const payload = parseNormalizedPayload(await readRequestBody(req), req.query || {});
  const token = req.headers['x-shortcut-token'] || payload.token;

  if (!token) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(401).send('⚠️ Missing Shortcut API Token');
  }

  const cleanToken = String(token).trim();
  const extractedAmount = extractAmount(payload);
  const rawTypeArg = payload.type ?? payload.selectedtype ?? payload.selected_type ?? payload.kind ?? payload.types ?? '';
  const payloadValues = Object.entries(payload)
    .filter(([k]) => k !== 'token' && k !== 'q')
    .map(([, v]) => v);

  // Mode 1: Structured POST payload or explicit amount query parameter.
  if (req.method === 'POST' || extractedAmount > 0) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    if (!extractedAmount || extractedAmount <= 0) {
      return res.status(400).send('⚠️ Enter a valid amount greater than 0');
    }

    const meta = await fetchShortcutMetadata(supabase, cleanToken);
    if (meta.error) return res.status(meta.status).send(`⚠️ ${meta.error}`);

    let resolvedType = normalizeTransactionType(rawTypeArg);
    if (!isScalarCandidate(rawTypeArg)) {
      if (payloadValues.some((v) => isScalarCandidate(v) && /^(expense|spent|spend|-)$/i.test(String(unwrapSingleElement(v)).trim()))) {
        resolvedType = 'expense';
      } else if (payloadValues.some((v) => isScalarCandidate(v) && /^(income|earned|earn|\+)$/i.test(String(unwrapSingleElement(v)).trim()))) {
        resolvedType = 'income';
      }
    }

    const account = resolveAccount(payload, payloadValues, meta.accounts);
    const category = resolveCategory(payload, payloadValues, meta.categories, account, resolvedType);
    return commitShortcutEntry(supabase, res, {
      token: cleanToken,
      amount: extractedAmount,
      account,
      category,
      type: resolvedType,
      note: String(payload.note || '').trim()
    });
  }

  // Mode 2: Natural-language single-line query via GET (?q=...).
  if (req.method === 'GET' && payload.q !== undefined && String(payload.q).trim() !== '') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    const rawQuery = String(payload.q).trim();
    const amountPick = extractShorthandAmount(rawQuery);

    if (!amountPick) {
      return res.status(400).send('⚠️ Enter an amount (e.g. 150 cash food or +500 cash)');
    }

    const meta = await fetchShortcutMetadata(supabase, cleanToken);
    if (meta.error) return res.status(meta.status).send(`⚠️ ${meta.error}`);

    const resolvedType = normalizeTransactionType(rawTypeArg, rawQuery);
    let remaining = rawQuery
      .replace(new RegExp(`(^|\\s)${escapeRegex(amountPick.rawToken)}(?=\\s|$)`), '$1')
      .replace(/^[+-]\s*/, '')
      .replace(/\b(spent|spend|expense|earned|earn|income)\b/gi, '')
      .trim();

    const sortedAccounts = [...meta.accounts].sort((a, b) => String(b).length - String(a).length);
    const matchedAccount =
      sortedAccounts.find((acct) => {
        const raw = String(acct || '').trim().toLowerCase();
        const clean = normalizeForComparison(acct);
        return (
          (raw && new RegExp(`(^|\\s)${escapeRegex(raw)}(?=\\s|$)`, 'i').test(remaining.toLowerCase())) ||
          (clean && new RegExp(`(^|\\s)${escapeRegex(clean)}(?=\\s|$)`, 'i').test(normalizeForComparison(remaining)))
        );
      }) || meta.accounts[0];

    if (sortedAccounts.includes(matchedAccount) && matchedAccount) {
      const stripTarget = normalizeForComparison(matchedAccount) || String(matchedAccount).trim();
      remaining = remaining
        .replace(new RegExp(`(^|\\s)${escapeRegex(String(matchedAccount).trim())}(?=\\s|$)`, 'ig'), '$1')
        .replace(new RegExp(`(^|\\s)${escapeRegex(stripTarget)}(?=\\s|$)`, 'ig'), '$1')
        .trim();
    }

    const sortedCategories = [...meta.categories].sort((a, b) => String(b).length - String(a).length);
    let matchedFull = false;
    const foundCategory = sortedCategories.find((cat) => {
      const fullClean = normalizeForComparison(cat);
      if (!fullClean) return false;
      const firstWord = fullClean.split(/[\s&/]+/)[0];
      if (remaining.toLowerCase().includes(fullClean)) {
        matchedFull = true;
        return true;
      }
      if (firstWord.length >= 3 && new RegExp(`\\b${escapeRegex(firstWord)}\\b`, 'i').test(remaining)) {
        matchedFull = false;
        return true;
      }
      return false;
    });

    let matchedCategory;
    if (foundCategory) {
      matchedCategory = foundCategory;
      const tokenPattern = matchedFull
        ? new RegExp(escapeRegex(String(foundCategory).trim()), 'ig')
        : new RegExp(`\\b${escapeRegex(normalizeForComparison(foundCategory).split(/[\s&/]+/)[0])}\\b`, 'i');
      remaining = remaining.replace(tokenPattern, '').trim();
    } else {
      matchedCategory =
        resolvedType === 'income'
          ? meta.categories.find((c) => INCOME_CATEGORY_PATTERN.test(String(c))) || 'Income & Allowance'
          : meta.categories[0];
    }

    return commitShortcutEntry(supabase, res, {
      token: cleanToken,
      amount: amountPick.value,
      account: matchedAccount,
      category: matchedCategory,
      type: resolvedType,
      note: remaining.replace(/\s+/g, ' ').trim()
    });
  }

  // Mode 3: Expose account and category dictionaries for Apple Shortcuts menu prompts.
  if (req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const meta = await fetchShortcutMetadata(supabase, cleanToken);
    if (meta.error) return res.status(meta.status).json({ error: meta.error });

    const expenseCategories = meta.categories.filter((c) => !INCOME_CATEGORY_PATTERN.test(String(c)));
    const incomeCategories = meta.categories.filter((c) => INCOME_CATEGORY_PATTERN.test(String(c)));
    const resolvedExpenses = expenseCategories.length > 0 ? expenseCategories : meta.categories;
    const resolvedIncome = incomeCategories.length > 0 ? incomeCategories : ['Income & Allowance', ...meta.categories];

    return res.status(200).json({
      ...(typeof meta.raw === 'object' && meta.raw !== null ? meta.raw : {}),
      types: ['Expense', 'Income'],
      Types: ['Expense', 'Income'],
      wallets: meta.accounts,
      Wallets: meta.accounts,
      categories: meta.categories,
      Categories: meta.categories,
      category: meta.categories,
      Category: meta.categories,
      Expense: resolvedExpenses,
      expense: resolvedExpenses,
      Income: resolvedIncome,
      income: resolvedIncome
    });
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
