import { WALLET_COLORS, CHART_COLORS } from './constants.js';

const MS_PER_DAY = 86400000;
const LEGACY_CATEGORY_HEXES = new Set([
  '#f43f5e', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#06b6d4', '#ec4899',
  '#f26b5b', '#52b788', '#f4b942', '#5c9ead', '#9b7ede', '#e07a5f', '#e56b6f', '#d8cbb3'
]);
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_LABELS = { 0: 'Sun', 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' };

const CATEGORY_COLOR_RULES = [
  [/food|drink|dining/, '#FF5470'],
  [/grocer/, '#22D38A'],
  [/transport|fuel|cab/, '#FFB800'],
  [/shop/, '#A78BFA'],
  [/entertain|movie/, '#F472B6'],
  [/bill|recharge/, '#38BDF8'],
  [/health|fitness/, '#FF7A2F'],
  [/income|allowance|salary/, '#22D38A']
];

const SLIDING_WINDOWS = {
  week: { offsetDays: 6, label: 'Last 7 Days', daysCount: 7 },
  '30d': { offsetDays: 29, label: 'Last 30 Days', daysCount: 30 },
  '90d': { offsetDays: 89, label: 'Last 90 Days', daysCount: 90 }
};

export function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function isSettlementTx(tx) {
  return Boolean(tx?.split_parent_id);
}

export function isSplitExpense(tx) {
  if (tx?.type !== 'expense') return false;
  if (tx.my_share === null || tx.my_share === undefined || tx.my_share === '') return false;
  const amount = Number(tx.amount);
  const share = Number(tx.my_share);
  return Number.isFinite(amount) && Number.isFinite(share) && share >= 0 && share < amount;
}

export function getPersonalExpenseAmount(tx) {
  if (tx?.type !== 'expense') return 0;
  const amount = Math.max(0, Number(tx.amount) || 0);
  if (tx.my_share !== null && tx.my_share !== undefined && tx.my_share !== '') {
    const share = Number(tx.my_share);
    if (Number.isFinite(share)) return roundMoney(Math.max(0, Math.min(amount, share)));
  }
  return roundMoney(amount);
}

export function computeSplitShareFromPreset(amount, splitState) {
  const total = roundMoney(amount);
  if (!splitState?.enabled || total <= 0) {
    return { isSplit: false, myShare: total, owed: 0, invalid: false };
  }

  if (splitState.mode === 'owed') {
    return { isSplit: true, myShare: 0, owed: total, invalid: false };
  }

  if (splitState.mode === 'custom') {
    const raw = String(splitState.customShare ?? '').trim();
    if (raw === '') {
      return { isSplit: false, myShare: total, owed: 0, invalid: true };
    }
    const parsed = Number(raw);
    const rounded = roundMoney(parsed);
    const invalid = !Number.isFinite(parsed) || rounded < 0 || rounded >= total;
    return {
      isSplit: !invalid && rounded < total,
      myShare: invalid ? total : rounded,
      owed: invalid ? 0 : roundMoney(total - rounded),
      invalid
    };
  }

  const divisor = Math.max(2, Math.min(99, Math.floor(Number(splitState.divisor) || 2)));
  const myShare = roundMoney(total / divisor);
  const owed = roundMoney(Math.max(0, total - myShare));
  return {
    isSplit: myShare < total && owed > 0,
    myShare,
    owed,
    invalid: false
  };
}

export function computeSplitSummary(transactions = []) {
  const settlementsByParentId = new Map();
  for (const tx of transactions) {
    if (!isSettlementTx(tx)) continue;
    const parentId = tx.split_parent_id;
    const amount = roundMoney(Number(tx.amount) || 0);
    if (!settlementsByParentId.has(parentId)) {
      settlementsByParentId.set(parentId, { totalSettled: 0, items: [] });
    }
    const bucket = settlementsByParentId.get(parentId);
    bucket.totalSettled = roundMoney(bucket.totalSettled + amount);
    bucket.items.push(tx);
  }

  const splitInfoById = new Map();
  let totalPendingOwed = 0;
  let pendingSplitCount = 0;

  for (const tx of transactions) {
    if (!isSplitExpense(tx)) continue;
    const totalPaid = roundMoney(Number(tx.amount) || 0);
    const myShare = getPersonalExpenseAmount(tx);
    const originalOwed = roundMoney(Math.max(0, totalPaid - myShare));
    const bucket = settlementsByParentId.get(tx.id);
    const settledAmount = roundMoney(bucket?.totalSettled || 0);
    const pendingOwed = roundMoney(Math.max(0, originalOwed - settledAmount));
    const isSettled = pendingOwed <= 0;

    if (pendingOwed > 0) {
      totalPendingOwed = roundMoney(totalPendingOwed + pendingOwed);
      pendingSplitCount += 1;
    }

    splitInfoById.set(tx.id, {
      totalPaid,
      myShare,
      originalOwed,
      settledAmount,
      pendingOwed,
      isSettled,
      settlements: bucket?.items || []
    });
  }

  return {
    settlementsByParentId,
    splitInfoById,
    totalPendingOwed,
    pendingSplitCount
  };
}

export function getInitialSyncSession(cachedData) {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const storageKey = localStorage.key(i);
      if (storageKey && storageKey.startsWith('sb-') && storageKey.endsWith('-auth-token')) {
        const raw = localStorage.getItem(storageKey);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const session = parsed?.currentSession || parsed?.session || parsed;
        if (session?.user?.id) return session;
      }
    }
  } catch {
    // Storage access may be restricted in private browsing contexts.
  }

  if (cachedData?.userId) {
    return {
      user: {
        id: cachedData.userId,
        email: cachedData.userEmail || '',
        user_metadata: cachedData.userMetadata || {}
      }
    };
  }

  return null;
}

export function hasOAuthParamsInUrl() {
  if (typeof window === 'undefined') return false;
  const search = window.location.search || '';
  const hash = window.location.hash || '';
  return (
    search.includes('code=') ||
    hash.includes('access_token=') ||
    hash.includes('error_description=') ||
    new URLSearchParams(search).has('error')
  );
}

export function parseShortcutCategoryTag(rawNote) {
  const text = String(rawNote || '');
  const match = text.match(/\[cat:([^\]]+)\]/i);
  if (!match) return { cleanNote: text, tagCategoryName: null };
  return {
    cleanNote: text.replace(/\[cat:[^\]]+\]/gi, '').replace(/\s+/g, ' ').trim(),
    tagCategoryName: match[1].trim()
  };
}

export function cleanCategoryString(value) {
  return String(value || '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .trim()
    .toLowerCase();
}

export function findMatchingCategoryObj(categoryName, categories) {
  if (!categoryName || !Array.isArray(categories) || categories.length === 0) return null;

  const rawTarget = String(categoryName).trim().toLowerCase();
  const exactRawMatch = categories.find(
    (category) => String(category?.name || '').trim().toLowerCase() === rawTarget
  );
  if (exactRawMatch) return exactRawMatch;

  const normalizedTarget = cleanCategoryString(categoryName);
  if (!normalizedTarget) return null;

  const exactNormalized = categories.find((category) => cleanCategoryString(category.name) === normalizedTarget);
  if (exactNormalized) return exactNormalized;

  return (
    categories.find((category) => {
      const candidate = cleanCategoryString(category.name);
      return candidate && (candidate.includes(normalizedTarget) || normalizedTarget.includes(candidate));
    }) || null
  );
}

export function getCategoryAccentColor(category, index = 0) {
  if (category?.color && !LEGACY_CATEGORY_HEXES.has(String(category.color).toLowerCase())) return category.color;
  const lowerName = String(category?.name || '').toLowerCase();
  const matchedRule = CATEGORY_COLOR_RULES.find(([pattern]) => pattern.test(lowerName));
  return matchedRule ? matchedRule[1] : CHART_COLORS[index % CHART_COLORS.length];
}

export function formatDisplayAmount(rawAmount) {
  if (!rawAmount || rawAmount === '0') return '0';
  const [integerDigits, decimalDigits] = String(rawAmount).split('.');
  const formattedInt = Number(integerDigits || 0).toLocaleString('en-IN');
  return decimalDigits !== undefined ? `${formattedInt}.${decimalDigits}` : formattedInt;
}

export function formatDayGroupLabel(isoTimestamp) {
  if (!isoTimestamp) return 'Recent';
  const date = new Date(isoTimestamp);
  if (isNaN(date.getTime())) return 'Recent';

  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';

  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {})
  });
}

export function formatTimeOnly(isoTimestamp) {
  if (!isoTimestamp) return '';
  const date = new Date(isoTimestamp);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function escapeCsvCell(value) {
  let text = String(value ?? '');
  // Prefix formula-trigger characters to mitigate CSV spreadsheet injection.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function endOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function resolvePeriodWindow(rangeKey, customStartStr, customEndStr) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const sliding = SLIDING_WINDOWS[rangeKey];
  if (sliding) {
    const start = new Date(todayStart);
    start.setDate(start.getDate() - sliding.offsetDays);
    return { start, end: todayEnd, label: sliding.label, daysCount: sliding.daysCount };
  }

  if (rangeKey === 'month') {
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      end: todayEnd,
      label: 'This Month',
      daysCount: Math.max(1, now.getDate())
    };
  }

  if (rangeKey === 'last_month') {
    const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return {
      start: new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0),
      end,
      label: 'Last Month',
      daysCount: Math.max(1, end.getDate())
    };
  }

  if (rangeKey === 'custom') {
    const parsedStart = customStartStr ? new Date(`${customStartStr}T00:00:00`) : null;
    const parsedEnd = customEndStr ? new Date(`${customEndStr}T23:59:59.999`) : null;
    let start = parsedStart && !isNaN(parsedStart.getTime())
      ? parsedStart
      : new Date(now.getFullYear(), now.getMonth(), 1);
    let end = parsedEnd && !isNaN(parsedEnd.getTime()) ? parsedEnd : todayEnd;

    if (start > end) [start, end] = [startOfDay(end), endOfDay(start)];

    return {
      start: startOfDay(start),
      end: endOfDay(end),
      label: 'Custom Range',
      daysCount: Math.max(1, Math.round((endOfDay(end).getTime() - startOfDay(start).getTime()) / MS_PER_DAY))
    };
  }

  return { start: null, end: todayEnd, label: 'All Time', daysCount: null };
}

function resolvePreviousPeriodWindow(rangeKey, activeWindow, now) {
  if (!activeWindow.start) return null;

  if (rangeKey === 'month') {
    const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    const prevMonth = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
    const matchedDay = Math.min(now.getDate(), new Date(prevYear, prevMonth + 1, 0).getDate());
    return {
      start: new Date(prevYear, prevMonth, 1, 0, 0, 0, 0),
      end: new Date(prevYear, prevMonth, matchedDay, 23, 59, 59, 999)
    };
  }

  if (rangeKey === 'last_month') {
    return {
      start: new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0),
      end: new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59, 999)
    };
  }

  const daysSpan = Math.max(1, activeWindow.daysCount || 1);
  const prevEnd = new Date(
    activeWindow.start.getFullYear(),
    activeWindow.start.getMonth(),
    activeWindow.start.getDate() - 1
  );
  const prevStart = new Date(prevEnd.getFullYear(), prevEnd.getMonth(), prevEnd.getDate() - (daysSpan - 1));
  return { start: startOfDay(prevStart), end: endOfDay(prevEnd) };
}

function buildTrendBars(filteredTx, periodStartDate, periodEndDate, effectiveDays, now) {
  const todayStartTs = startOfDay(now).getTime();
  const startAnchor =
    periodStartDate ||
    new Date(startOfDay(periodEndDate).getTime() - (Math.max(7, effectiveDays) - 1) * MS_PER_DAY);

  const sumExpensesInRange = (startMs, endMs) =>
    filteredTx.reduce((total, tx) => {
      if (!tx?.created_at || tx.type !== 'expense') return total;
      const timestamp = new Date(tx.created_at).getTime();
      return timestamp >= startMs && timestamp <= endMs ? total + getPersonalExpenseAmount(tx) : total;
    }, 0);

  if (effectiveDays <= 7) {
    const bars = [];
    for (let i = effectiveDays - 1; i >= 0; i--) {
      const day = new Date(startOfDay(periodEndDate));
      day.setDate(day.getDate() - i);
      bars.push({
        label: day.toLocaleDateString('en-US', { weekday: 'short' }),
        fullDateLabel: day.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
        isToday: day.toDateString() === now.toDateString(),
        amount: roundMoney(sumExpensesInRange(startOfDay(day).getTime(), endOfDay(day).getTime()))
      });
    }
    return bars;
  }

  // Partition periods exceeding 7 days into 7 whole-calendar-day intervals for readable x-axis labels.
  const bars = [];
  const baseDay = startOfDay(startAnchor);
  const totalDays = Math.max(7, effectiveDays);

  for (let i = 0; i < 7; i++) {
    const startOffset = Math.floor((i * totalDays) / 7);
    const endOffset = Math.max(startOffset, Math.floor(((i + 1) * totalDays) / 7) - 1);
    const rangeStart = new Date(baseDay);
    rangeStart.setDate(rangeStart.getDate() + startOffset);
    const rangeEndDay = new Date(baseDay);
    rangeEndDay.setDate(rangeEndDay.getDate() + endOffset);

    const shortLabel = rangeStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const fullDateLabel =
      rangeStart.toDateString() === rangeEndDay.toDateString()
        ? shortLabel
        : `${shortLabel} – ${rangeEndDay.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
    const startMs = rangeStart.getTime();
    const endMs = endOfDay(rangeEndDay).getTime();

    bars.push({
      label: shortLabel,
      fullDateLabel,
      isToday: todayStartTs >= startMs && todayStartTs <= endMs,
      amount: roundMoney(sumExpensesInRange(startMs, endMs))
    });
  }

  return bars;
}

export function computeAnalytics({
  transactions,
  categories,
  wallets,
  analyticsRange,
  customStartDate,
  customEndDate,
  resolveTxCategory
}) {
  const now = new Date();
  const daysInCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const activeWindow = resolvePeriodWindow(analyticsRange, customStartDate, customEndDate);
  const categoryById = new Map(categories.map((item) => [item.id, item]));
  const walletById = new Map(wallets.map((item) => [item.id, item]));

  const filteredTx = [];
  const currentMonthCatTotals = {};

  for (const tx of transactions) {
    if (!tx?.created_at) continue;
    const txDate = new Date(tx.created_at);
    if (isNaN(txDate.getTime())) continue;

    if (!activeWindow.start || (txDate >= activeWindow.start && txDate <= activeWindow.end)) {
      filteredTx.push(tx);
    }

    // Track current-month category totals independently of range selection for budget guardrails.
    if (tx.type === 'expense' && txDate.getMonth() === now.getMonth() && txDate.getFullYear() === now.getFullYear()) {
      const personalAmount = getPersonalExpenseAmount(tx);
      if (personalAmount > 0) {
        const { category } = resolveTxCategory(tx);
        const key = category?.id || tx.category_id;
        if (key) currentMonthCatTotals[key] = roundMoney((currentMonthCatTotals[key] || 0) + personalAmount);
      }
    }
  }

  let effectiveDays = activeWindow.daysCount;
  let periodStartDate = activeWindow.start;
  let periodEndDate = activeWindow.end;

  if (!effectiveDays) {
    const timestamps = filteredTx.map((tx) => new Date(tx.created_at).getTime()).filter((ts) => !isNaN(ts));
    if (timestamps.length > 0) {
      periodStartDate = startOfDay(new Date(Math.min(...timestamps)));
      periodEndDate = endOfDay(new Date(Math.max(...timestamps, now.getTime())));
      effectiveDays = Math.max(1, Math.round((periodEndDate.getTime() - periodStartDate.getTime()) / MS_PER_DAY));
    } else {
      effectiveDays = 1;
      periodStartDate = startOfDay(now);
      periodEndDate = endOfDay(now);
    }
  }

  let totalExpense = 0;
  let totalIncome = 0;
  let totalSettledInPeriod = 0;
  let owedCreatedInPeriod = 0;
  let shortcutCount = 0;
  let expenseCount = 0;
  const categoryTotals = {};
  const categoryCounts = {};
  const walletTotals = {};
  const expenseList = [];
  const expenseAmounts = [];
  const activeDayKeys = new Set();
  const weekdayTotals = Array(7).fill(0);
  const weekdayCounts = Array(7).fill(0);

  const timeOfDayMap = {
    morning: { id: 'morning', label: 'Morning', sub: '6am–12pm', icon: '🌅', amount: 0, count: 0, color: '#FFB800' },
    afternoon: { id: 'afternoon', label: 'Afternoon', sub: '12pm–5pm', icon: '☀️', amount: 0, count: 0, color: '#FF7A2F' },
    evening: { id: 'evening', label: 'Evening', sub: '5pm–10pm', icon: '🌆', amount: 0, count: 0, color: '#FF5470' },
    night: { id: 'night', label: 'Late Night', sub: '10pm–6am', icon: '🌙', amount: 0, count: 0, color: '#A78BFA' }
  };

  const ticketBuckets = {
    micro: { label: 'Micro (< ₹100)', count: 0, amount: 0, color: '#22D38A' },
    medium: { label: 'Mid (₹100–₹500)', count: 0, amount: 0, color: '#FFB800' },
    large: { label: 'Big (> ₹500)', count: 0, amount: 0, color: '#FF5470' }
  };

  for (const tx of filteredTx) {
    const rawAmount = Number(tx.amount) || 0;
    if (tx.source === 'shortcut') shortcutCount++;

    if (tx.type === 'income') {
      if (isSettlementTx(tx)) {
        totalSettledInPeriod += rawAmount;
      } else {
        totalIncome += rawAmount;
      }
      continue;
    }
    if (tx.type !== 'expense') continue;

    const amount = getPersonalExpenseAmount(tx);
    if (isSplitExpense(tx)) {
      owedCreatedInPeriod += roundMoney(Math.max(0, rawAmount - amount));
    }
    // Exclude 100%-reimbursable expenses (my_share === 0) from personal spend averages and active spend days.
    if (amount <= 0) continue;

    totalExpense += amount;
    expenseCount++;
    expenseList.push(tx);
    expenseAmounts.push(amount);

    const txDate = new Date(tx.created_at);
    if (!isNaN(txDate.getTime())) {
      activeDayKeys.add(txDate.toDateString());
      const weekday = txDate.getDay();
      weekdayTotals[weekday] += amount;
      weekdayCounts[weekday]++;

      const hour = txDate.getHours();
      const slotKey =
        hour >= 6 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : hour >= 17 && hour < 22 ? 'evening' : 'night';
      timeOfDayMap[slotKey].amount += amount;
      timeOfDayMap[slotKey].count++;
    }

    const tierKey = amount < 100 ? 'micro' : amount <= 500 ? 'medium' : 'large';
    ticketBuckets[tierKey].count++;
    ticketBuckets[tierKey].amount += amount;

    const { category } = resolveTxCategory(tx);
    const categoryKey = category?.id || tx.category_id || 'uncategorized';
    categoryTotals[categoryKey] = (categoryTotals[categoryKey] || 0) + amount;
    categoryCounts[categoryKey] = (categoryCounts[categoryKey] || 0) + 1;

    if (tx.wallet_id) walletTotals[tx.wallet_id] = (walletTotals[tx.wallet_id] || 0) + amount;
  }

  totalExpense = roundMoney(totalExpense);
  totalIncome = roundMoney(totalIncome);
  totalSettledInPeriod = roundMoney(totalSettledInPeriod);
  owedCreatedInPeriod = roundMoney(owedCreatedInPeriod);

  let prevPeriodExpense = null;
  let prevPeriodIncome = null;
  let expenseDeltaPct = null;
  const previousWindow = resolvePreviousPeriodWindow(analyticsRange, activeWindow, now);

  if (previousWindow) {
    let previousExp = 0;
    let previousInc = 0;
    for (const tx of transactions) {
      if (!tx?.created_at) continue;
      const d = new Date(tx.created_at);
      if (d < previousWindow.start || d > previousWindow.end) continue;
      if (tx.type === 'expense') previousExp += getPersonalExpenseAmount(tx);
      else if (tx.type === 'income' && !isSettlementTx(tx)) previousInc += Number(tx.amount) || 0;
    }
    prevPeriodExpense = roundMoney(previousExp);
    prevPeriodIncome = roundMoney(previousInc);
    if (previousExp > 0) expenseDeltaPct = Math.round(((totalExpense - previousExp) / previousExp) * 100);
  }

  const dailyAvgExpense = totalExpense / Math.max(1, effectiveDays);
  const projectedMonthSpend = Math.round(dailyAvgExpense * daysInCurrentMonth);
  const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : null;

  const sortedAmounts = [...expenseAmounts].sort((a, b) => a - b);
  const avgTicket = expenseCount > 0 ? Math.round(totalExpense / expenseCount) : 0;
  let medianTicket = 0;
  if (sortedAmounts.length > 0) {
    const mid = Math.floor(sortedAmounts.length / 2);
    medianTicket = Math.round(
      sortedAmounts.length % 2 === 1 ? sortedAmounts[mid] : (sortedAmounts[mid - 1] + sortedAmounts[mid]) / 2
    );
  }

  const activeSpendDays = activeDayKeys.size;
  const noSpendDays = Math.max(0, effectiveDays - activeSpendDays);
  const noSpendPct = Math.round((noSpendDays / Math.max(1, effectiveDays)) * 100);

  const trendBars = buildTrendBars(filteredTx, periodStartDate, periodEndDate, effectiveDays, now);
  const maxTrendSpend = Math.max(...trendBars.map((bar) => bar.amount), 1);
  const trendAvg = trendBars.reduce((sum, bar) => sum + bar.amount, 0) / Math.max(1, trendBars.length);

  const maxDowSpend = Math.max(...weekdayTotals, 1);
  const dowBreakdown = WEEKDAY_ORDER.map((dayNum) => ({
    dayNum,
    label: WEEKDAY_LABELS[dayNum],
    amount: roundMoney(weekdayTotals[dayNum]),
    count: weekdayCounts[dayNum],
    pctOfMax: Math.round((weekdayTotals[dayNum] / maxDowSpend) * 100),
    sharePct: totalExpense > 0 ? Math.round((weekdayTotals[dayNum] / totalExpense) * 100) : 0
  }));
  const peakDow = [...dowBreakdown].sort((a, b) => b.amount - a.amount)[0] || null;

  const timeOfDayBreakdown = Object.values(timeOfDayMap).map((slot) => ({
    ...slot,
    amount: roundMoney(slot.amount),
    pct: totalExpense > 0 ? Math.round((slot.amount / totalExpense) * 100) : 0
  }));
  const peakTimeSlot = [...timeOfDayBreakdown].sort((a, b) => b.amount - a.amount)[0] || null;

  const categoryBreakdown = Object.keys(categoryTotals)
    .map((categoryId, index) => {
      const cat = categoryById.get(categoryId);
      const amount = roundMoney(categoryTotals[categoryId]);
      const count = categoryCounts[categoryId] || 0;
      const budget = Number(cat?.monthly_budget) || 0;
      const currentSpent = roundMoney(currentMonthCatTotals[categoryId] || 0);
      return {
        id: categoryId,
        name: cat?.name || 'Other',
        icon: cat?.icon || '💸',
        amount,
        count,
        avgTicket: count > 0 ? Math.round(amount / count) : 0,
        pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
        exactShare: totalExpense > 0 ? amount / totalExpense : 0,
        budget,
        budgetPct: budget > 0 ? Math.round((currentSpent / budget) * 100) : null,
        color: getCategoryAccentColor(cat, index)
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const budgetedCategories = categories
    .filter((cat) => cat.type === 'expense' && Number(cat.monthly_budget) > 0)
    .map((cat, index) => {
      const spent = roundMoney(currentMonthCatTotals[cat.id] || 0);
      const limit = Number(cat.monthly_budget);
      return {
        id: cat.id,
        name: cat.name,
        icon: cat.icon || '💸',
        spent,
        limit,
        remaining: Math.max(0, roundMoney(limit - spent)),
        overBy: Math.max(0, roundMoney(spent - limit)),
        pct: Math.round((spent / limit) * 100),
        color: getCategoryAccentColor(cat, index)
      };
    })
    .sort((a, b) => b.pct - a.pct);

  const walletBreakdown = Object.keys(walletTotals)
    .map((accountId, index) => {
      const account = walletById.get(accountId);
      const amount = roundMoney(walletTotals[accountId]);
      return {
        id: accountId,
        name: account?.name || 'Account',
        icon: account?.icon || '💳',
        color: account?.color || WALLET_COLORS[index % WALLET_COLORS.length],
        amount,
        pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const smartInsights = [];
  if (noSpendDays > 0 && effectiveDays >= 3) {
    smartInsights.push({
      icon: '🛡️',
      title: `${noSpendDays} Zero-Spend ${noSpendDays === 1 ? 'Day' : 'Days'}`,
      detail: `${noSpendPct}% of this ${effectiveDays}-day period recorded zero expenses.`
    });
  }
  if (categoryBreakdown[0] && totalExpense > 0) {
    smartInsights.push({
      icon: categoryBreakdown[0].icon,
      title: `Primary Category: ${categoryBreakdown[0].name}`,
      detail: `Represents ${categoryBreakdown[0].pct}% of expenditure across ${categoryBreakdown[0].count} transactions.`
    });
  }
  if (peakDow && peakDow.amount > 0) {
    smartInsights.push({
      icon: '📅',
      title: `Peak Spending Day: ${peakDow.label}`,
      detail: `${peakDow.sharePct}% of expenditure occurred on ${peakDow.label}.`
    });
  }
  if (peakTimeSlot && peakTimeSlot.amount > 0) {
    smartInsights.push({
      icon: peakTimeSlot.icon,
      title: `Peak Window: ${peakTimeSlot.label}`,
      detail: `${peakTimeSlot.pct}% of expenses occurred during ${peakTimeSlot.sub}.`
    });
  }

  return {
    windowLabel: activeWindow.label,
    effectiveDays,
    filteredTx,
    totalExpense,
    totalIncome,
    totalSettledInPeriod,
    owedCreatedInPeriod,
    netFlow: roundMoney(totalIncome - totalExpense),
    prevPeriodExpense,
    prevPeriodIncome,
    expenseDeltaPct,
    savingsRate,
    dailyAvgExpense,
    projectedMonthSpend,
    avgTicket,
    medianTicket,
    activeSpendDays,
    noSpendDays,
    noSpendPct,
    expenseCount,
    totalTxCount: filteredTx.length,
    shortcutCount,
    shortcutPct: filteredTx.length > 0 ? Math.round((shortcutCount / filteredTx.length) * 100) : 0,
    trendBars,
    maxTrendSpend,
    trendAvg,
    dowBreakdown,
    peakDow,
    timeOfDayBreakdown,
    peakTimeSlot,
    ticketBuckets,
    categoryBreakdown,
    currentMonthCatTotals,
    budgetedCategories,
    totalBudgetLimit: roundMoney(budgetedCategories.reduce((sum, item) => sum + item.limit, 0)),
    totalBudgetSpent: roundMoney(budgetedCategories.reduce((sum, item) => sum + item.spent, 0)),
    walletBreakdown,
    topExpenses: [...expenseList]
      .sort((a, b) => getPersonalExpenseAmount(b) - getPersonalExpenseAmount(a))
      .slice(0, 5),
    smartInsights
  };
}
