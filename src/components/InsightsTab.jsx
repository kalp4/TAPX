import React, { useMemo, useState } from 'react';
import { getContrastInkColor } from '../constants';
import { formatDayGroupLabel, getCategoryAccentColor, getPersonalExpenseAmount, isSplitExpense } from '../analytics';
import { playQuickChip } from '../sounds';
import { EmptyState, ProgressBar, SegmentedControl, SelectionChip } from './Controls';

const RANGE_PRESETS = [
  { id: 'week', label: '7D' },
  { id: 'month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
  { id: 'all', label: 'All' },
  { id: 'custom', label: '📅 Custom' }
];

const INSIGHTS_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'breakdown', label: 'Breakdown' },
  { id: 'habits', label: 'Habits' }
];

function computeNormalizedDonutSlices(breakdown, circumference) {
  const count = breakdown.length;
  if (count === 0) return [];
  if (count === 1) {
    return [{ ...breakdown[0], strokeLength: circumference, dashOffset: 0 }];
  }

  const gap = 3.5;
  const availableArc = Math.max(count * 4, circumference - count * gap);
  const minArc = Math.min(4.5, availableArc / count);
  const rawArcs = breakdown.map((item) => Math.max(minArc, item.exactShare * availableArc));
  const rawTotal = rawArcs.reduce((sum, len) => sum + len, 0);
  const scale = rawTotal > 0 ? availableArc / rawTotal : 1;

  let cumulativeOffset = 0;
  return breakdown.map((item, index) => {
    const strokeLength = rawArcs[index] * scale;
    const slice = { ...item, strokeLength, dashOffset: -cumulativeOffset };
    cumulativeOffset += strokeLength + gap;
    return slice;
  });
}

export function InsightsTab({
  theme,
  isDark,
  privacyMode,
  tabTransitionClass,
  analyticsRange,
  setAnalyticsRange,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
  analyticsData,
  splitSummary,
  currencySymbol,
  selectedDonutCatId,
  setSelectedDonutCatId,
  selectedBarIdx,
  setSelectedBarIdx,
  accounts,
  resolveTxCategory,
  onOpenEditTransaction,
  onExportCsv
}) {
  const [activeSection, setActiveSection] = useState('overview');
  const [selectedWeekday, setSelectedWeekday] = useState(null);
  const [selectedTimeSlotId, setSelectedTimeSlotId] = useState(null);

  const formatAmount = (value, options = { maximumFractionDigits: 0 }) =>
    privacyMode
      ? `${currencySymbol}••••`
      : `${currencySymbol}${Number(value || 0).toLocaleString('en-IN', options)}`;

  const formatCompactNumber = (value) => {
    if (privacyMode) return '••';
    if (value >= 100000) return `${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
    return String(Math.round(value));
  };

  const barCount = analyticsData.trendBars?.length || 0;
  const activeBarIdx =
    selectedBarIdx === null || selectedBarIdx >= barCount
      ? Math.max(0, barCount - 1)
      : Math.max(0, selectedBarIdx);
  const selectedDayBar = analyticsData.trendBars?.[activeBarIdx] || analyticsData.trendBars?.[barCount - 1];

  const activeCategory =
    analyticsData.categoryBreakdown.find((c) => c.id === selectedDonutCatId) ||
    analyticsData.categoryBreakdown[0] ||
    null;

  const activeWeekday =
    analyticsData.dowBreakdown.find((d) => d.dayNum === selectedWeekday) ||
    analyticsData.peakDow ||
    analyticsData.dowBreakdown[0] ||
    null;

  const activeTimeSlot =
    analyticsData.timeOfDayBreakdown.find((slot) => slot.id === selectedTimeSlotId) ||
    analyticsData.peakTimeSlot ||
    analyticsData.timeOfDayBreakdown[0] ||
    null;

  const donutRadius = 44;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutSlices = useMemo(
    () => computeNormalizedDonutSlices(analyticsData.categoryBreakdown, donutCircumference),
    [analyticsData.categoryBreakdown, donutCircumference]
  );

  const totalFlowVolume = analyticsData.totalIncome + analyticsData.totalExpense;
  const incomeFlowWidthPct =
    totalFlowVolume > 0 && analyticsData.totalIncome > 0
      ? Math.min(92, Math.max(8, Math.round((analyticsData.totalIncome / totalFlowVolume) * 100)))
      : 0;
  const expenseFlowWidthPct =
    totalFlowVolume > 0 && analyticsData.totalExpense > 0
      ? analyticsData.totalIncome > 0
        ? Math.max(8, 100 - incomeFlowWidthPct)
        : 100
      : 0;

  const tierEntries = Object.values(analyticsData.ticketBuckets);
  const tierTotalCount = tierEntries.reduce((sum, item) => sum + item.count, 0);
  const maxTimeSlotAmount = Math.max(...analyticsData.timeOfDayBreakdown.map((s) => s.amount), 1);

  const hasActivity = analyticsData.filteredTx.length > 0;
  const scrollPaddingClass = 'pb-[calc(94px+max(10px,env(safe-area-inset-bottom)))] lg:pb-6';
  const subtleWellClass = theme.well;

  return (
    <div className={`flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden ${tabTransitionClass}`}>
      {/* Control Strip */}
      <div className="space-y-2 shrink-0">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center md:items-start lg:items-center gap-2 lg:flex-1 lg:min-w-0">
            <div className="flex-1 min-w-0 flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 py-1.5 md:flex-wrap md:overflow-visible md:mx-0 md:px-0 md:py-0.5">
              {RANGE_PRESETS.map((preset) => (
                <SelectionChip
                  key={preset.id}
                  theme={theme}
                  active={analyticsRange === preset.id}
                  onClick={() => {
                    if (analyticsRange !== preset.id) playQuickChip();
                    setAnalyticsRange(preset.id);
                    setSelectedBarIdx(null);
                  }}
                >
                  {preset.label}
                </SelectionChip>
              ))}
            </div>

            <button
              type="button"
              onClick={onExportCsv}
              aria-label="Export filtered period to CSV"
              title="Export filtered period to CSV"
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-display font-bold flex items-center gap-1 shrink-0 tactile-press ${theme.pillActive}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              CSV
            </button>
          </div>

          <div className="lg:w-[310px] xl:w-[340px] shrink-0">
            <SegmentedControl
              theme={theme}
              ariaLabel="Insights sections"
              options={INSIGHTS_SECTIONS}
              value={activeSection}
              onChange={setActiveSection}
            />
          </div>
        </div>

        {analyticsRange === 'custom' && (
          <div className={`p-3 rounded-3xl grid grid-cols-2 lg:max-w-md gap-2.5 animate-tab ${theme.card}`}>
            {[
              { label: 'From Date', value: customStartDate, onChange: setCustomStartDate },
              { label: 'To Date', value: customEndDate, onChange: setCustomEndDate }
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <label className={`text-[10.5px] font-display font-bold uppercase px-1 ${theme.textMuted}`}>
                  {field.label}
                </label>
                <input
                  type="date"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  className={`w-full rounded-2xl px-3 py-2 text-[16px] leading-snug font-display font-bold focus:outline-none ${theme.input}`}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 1: OVERVIEW */}
      {activeSection === 'overview' && (
        <div key="insights-overview" className={`flex-1 min-h-0 custom-scroll pt-0.5 space-y-3 animate-tab ${scrollPaddingClass}`}>
          {!hasActivity ? (
            <EmptyState
              theme={theme}
              icon="📊"
              title={`No activity in ${analyticsData.windowLabel}`}
              subtitle="Log an expense or income from the Keypad, or switch to a wider timeframe."
            />
          ) : (
            <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 md:gap-4 md:items-stretch xl:grid-cols-12">
              {/* Hero Cashflow Card */}
              <div className={`p-4 rounded-3xl space-y-3.5 md:flex md:flex-col md:justify-between xl:col-span-5 ${theme.heroCard}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-display font-bold uppercase tracking-wider ${subtleWellClass} ${theme.textSecondary}`}>
                    {analyticsData.windowLabel} · {analyticsData.effectiveDays}{' '}
                    {analyticsData.effectiveDays === 1 ? 'Day' : 'Days'}
                  </span>
                  {analyticsData.expenseDeltaPct !== null && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-display font-bold border ${theme.badgeBorder} ${
                        analyticsData.expenseDeltaPct <= 0 ? theme.incomeBadge : theme.expenseBadge
                      }`}
                    >
                      {analyticsData.expenseDeltaPct > 0 ? '▲ +' : '▼ '}
                      {analyticsData.expenseDeltaPct}% vs prev
                    </span>
                  )}
                </div>

                {/* Uncluttered Primary Total + Daily Rate */}
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className={`text-[10.5px] font-display font-bold uppercase tracking-wider ${theme.textMuted}`}>
                        Total Spent
                      </p>
                      {analyticsData.owedCreatedInPeriod > 0 && (
                        <span className={`text-[10px] font-semibold ${theme.textMuted}`}>
                          · personal share
                        </span>
                      )}
                      {splitSummary?.totalPendingOwed > 0 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-display font-bold tabular-nums border ${theme.transferSoft} ${
                            isDark ? 'border-[#FFB800]/30' : 'border-[#F59E0B]/35'
                          }`}
                        >
                          🤝 {formatAmount(splitSummary.totalPendingOwed)} owed
                        </span>
                      )}
                    </div>
                    <p className={`text-[28px] leading-tight font-display font-bold tabular-nums truncate ${theme.textPrimary}`}>
                      {formatAmount(analyticsData.totalExpense)}
                    </p>
                  </div>
                  <div className={`px-3 py-1.5 rounded-2xl text-right shrink-0 ${subtleWellClass}`}>
                    <p className={`text-[10px] font-display font-bold uppercase ${theme.textMuted}`}>Daily Rate</p>
                    <p className={`text-xs font-display font-bold tabular-nums ${theme.textAccent}`}>
                      {formatAmount(analyticsData.dailyAvgExpense)}/d
                    </p>
                  </div>
                </div>

                {/* Tactile 2-Tile Flow Split */}
                <div className="grid grid-cols-2 gap-2">
                  <div className={`p-2.5 rounded-2xl ${subtleWellClass}`}>
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>Income</span>
                      {analyticsData.savingsRate !== null && (
                        <span
                          className={`text-[10px] font-display font-bold ${
                            analyticsData.savingsRate >= 0 ? theme.incomeText : theme.expenseText
                          }`}
                        >
                          {analyticsData.savingsRate >= 0 ? `${analyticsData.savingsRate}% saved` : 'Over income'}
                        </span>
                      )}
                    </div>
                    <p className={`text-sm font-display font-bold tabular-nums mt-0.5 truncate ${theme.incomeText}`}>
                      +{formatAmount(analyticsData.totalIncome)}
                    </p>
                  </div>

                  <div className={`p-2.5 rounded-2xl ${subtleWellClass}`}>
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>
                        {analyticsRange === 'month' ? 'Est. Month' : 'Net Flow'}
                      </span>
                      <span className={`text-[10px] font-semibold ${theme.textMuted}`}>
                        {analyticsRange === 'month' ? 'Run rate' : `${analyticsData.shortcutPct}% Back Tap`}
                      </span>
                    </div>
                    <p
                      className={`text-sm font-display font-bold tabular-nums mt-0.5 truncate ${
                        analyticsRange === 'month'
                          ? theme.textAccent
                          : analyticsData.netFlow >= 0
                          ? theme.incomeText
                          : theme.expenseText
                      }`}
                    >
                      {analyticsRange === 'month' ? (
                        formatAmount(analyticsData.projectedMonthSpend)
                      ) : (
                        <>
                          {analyticsData.netFlow >= 0 ? '+' : '-'}
                          {formatAmount(Math.abs(analyticsData.netFlow))}
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Ratio Split Track */}
                <div className={`w-full h-3 rounded-full overflow-hidden flex p-0.5 gap-0.5 ${theme.trackBg}`}>
                  {incomeFlowWidthPct > 0 && (
                    <div
                      className={`h-full transition-all duration-500 ${theme.incomeBar} ${
                        expenseFlowWidthPct > 0 ? 'rounded-l-full' : 'rounded-full'
                      }`}
                      style={{ width: `${incomeFlowWidthPct}%` }}
                    />
                  )}
                  {expenseFlowWidthPct > 0 && (
                    <div
                      className={`h-full transition-all duration-500 ${theme.expenseBar} ${
                        incomeFlowWidthPct > 0 ? 'rounded-r-full' : 'rounded-full'
                      }`}
                      style={{ width: `${expenseFlowWidthPct}%` }}
                    />
                  )}
                </div>

                <div className={`pt-2 border-t border-dashed flex items-center justify-between text-[11px] font-semibold ${theme.divider}`}>
                  <span className={`font-display font-bold ${theme.incomeText}`}>
                    {analyticsData.noSpendDays}d no-spend
                  </span>
                  <span className={theme.textSecondary}>
                    Avg tx <span className={`font-display font-bold ${theme.textPrimary}`}>{formatAmount(analyticsData.avgTicket)}</span>
                  </span>
                  <span className={theme.textMuted}>
                    <span className={`font-display font-bold ${theme.textPrimary}`}>{analyticsData.expenseCount}</span> out
                  </span>
                </div>
              </div>

              {/* Tactile Spending Rhythm */}
              <div className={`p-4 rounded-3xl space-y-3 md:flex md:flex-col md:justify-between xl:col-span-7 ${theme.card}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Spending Rhythm</h4>
                    {selectedDayBar && (
                      <div className="mt-1 inline-flex items-center gap-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-display font-bold tabular-nums ${subtleWellClass} ${theme.textAccent}`}>
                          {selectedDayBar.fullDateLabel} · {formatAmount(selectedDayBar.amount)}
                        </span>
                      </div>
                    )}
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-display font-bold tabular-nums shrink-0 ${subtleWellClass} ${theme.textSecondary}`}>
                    Avg {formatAmount(Math.round(analyticsData.trendAvg))}
                  </span>
                </div>

                <div
                  className="grid gap-1.5 items-end h-32 pt-2"
                  style={{ gridTemplateColumns: `repeat(${analyticsData.trendBars.length}, minmax(0, 1fr))` }}
                >
                  {analyticsData.trendBars.map((bar, index) => {
                    const isSelected = activeBarIdx === index;
                    const fillPct =
                      bar.amount > 0 ? Math.max(14, Math.round((bar.amount / analyticsData.maxTrendSpend) * 100)) : 0;
                    const labelParts = analyticsData.effectiveDays > 7 ? String(bar.label || '').split(' ') : null;

                    return (
                      <button
                        key={index}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`${bar.fullDateLabel}: ${formatAmount(bar.amount)}`}
                        onClick={() => {
                          playQuickChip();
                          setSelectedBarIdx(index);
                        }}
                        className="group flex flex-col items-center justify-end h-full gap-1.5 min-w-0 cursor-pointer"
                      >
                        <span
                          className={`h-3.5 flex items-center justify-center text-[10px] font-display font-bold tabular-nums leading-none ${
                            isSelected ? theme.textAccent : theme.textMuted
                          }`}
                        >
                          {bar.amount > 0 ? formatCompactNumber(bar.amount) : ''}
                        </span>

                        <div
                          className={`w-full flex-1 flex items-end justify-center pb-1 border-b border-dashed ${theme.divider}`}
                        >
                          {bar.amount > 0 ? (
                            <div
                              style={{ height: `${fillPct}%` }}
                              className={`w-full max-w-[28px] rounded-t-xl rounded-b-lg transition-all duration-300 spring-ease ${
                                isSelected
                                  ? isDark
                                    ? 'bg-[#C8FF2E] border-[1.5px] border-[#07080B] shadow-[0_2px_0_#07080B] -translate-y-0.5'
                                    : 'bg-[#C8FF2E] border-[1.5px] border-[#111318] shadow-[0_2px_0_#111318] -translate-y-0.5'
                                  : bar.isToday
                                  ? `${theme.infoBar} border ${theme.badgeBorder}`
                                  : `${theme.incomeBar} border ${theme.badgeBorder} opacity-90 group-hover:opacity-100`
                              }`}
                            />
                          ) : (
                            <div
                              className={`w-full max-w-[20px] h-1.5 rounded-full transition-colors ${
                                isSelected
                                  ? isDark
                                    ? 'bg-[#C8FF2E] border border-[#07080B]'
                                    : 'bg-[#C8FF2E] border border-[#111318]'
                                  : bar.isToday
                                  ? `${theme.infoBar} opacity-80`
                                  : isDark
                                  ? 'bg-[#32384A]'
                                  : 'bg-[#CBD2DF]'
                              }`}
                            />
                          )}
                        </div>

                        <div className="flex flex-col items-center leading-none min-h-[20px] justify-center">
                          {labelParts && labelParts.length === 2 ? (
                            <>
                              <span
                                className={`text-[10.5px] font-display font-bold tabular-nums ${
                                  isSelected || bar.isToday ? theme.textAccent : theme.textSecondary
                                }`}
                              >
                                {labelParts[0]}
                              </span>
                              <span className={`text-[8.5px] font-semibold uppercase ${theme.textMuted}`}>
                                {labelParts[1]}
                              </span>
                            </>
                          ) : (
                            <span
                              className={`text-[10.5px] font-display font-bold ${
                                isSelected || bar.isToday ? theme.textAccent : theme.textMuted
                              }`}
                            >
                              {bar.label}
                            </span>
                          )}
                          {bar.isToday && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full mt-0.5 ${isDark ? 'bg-[#C8FF2E]' : 'bg-[#111318]'}`}
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Largest Expenses */}
              {analyticsData.topExpenses.length > 0 && (
                <div
                  className={`p-4 rounded-3xl space-y-2.5 md:col-span-2 ${
                    analyticsData.categoryBreakdown.length > 0 ? 'xl:col-span-7' : 'xl:col-span-12'
                  } ${theme.card}`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Largest Expenses</h4>
                    <span className={`text-[11px] font-semibold ${theme.textMuted}`}>Tap to edit</span>
                  </div>
                  <div className="space-y-2 md:space-y-0 md:grid md:grid-cols-2 md:gap-2.5">
                    {analyticsData.topExpenses.map((tx, index) => {
                      const account = accounts.find((item) => item.id === tx.wallet_id);
                      const { category, cleanNote } = resolveTxCategory(tx);
                      const personalAmt = getPersonalExpenseAmount(tx);
                      const isSplit = isSplitExpense(tx);
                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => onOpenEditTransaction(tx)}
                          className={`w-full p-2.5 rounded-2xl flex items-center justify-between text-left cursor-pointer tactile-press ${theme.listRow}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-2xl flex items-center justify-center text-sm shrink-0 ${theme.iconBadge}`}
                              style={{ backgroundColor: getCategoryAccentColor(category, index) }}
                            >
                              {category?.icon || '💸'}
                            </span>
                            <div className="min-w-0">
                              <p className={`text-xs font-display font-bold truncate ${theme.textPrimary}`}>
                                {cleanNote || category?.name || 'Expense'}
                              </p>
                              <p className={`text-[11px] font-semibold truncate ${theme.textMuted}`}>
                                {account?.name || 'Account'} · {formatDayGroupLabel(tx.created_at)}
                                {isSplit ? ` · 🤝 of ${formatAmount(tx.amount)}` : ''}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 pl-2">
                            <span className={`text-xs font-display font-bold tabular-nums ${theme.textPrimary}`}>
                              -{formatAmount(personalAmt)}
                            </span>
                            <span className={`text-sm font-bold opacity-45 ${theme.textMuted}`} aria-hidden="true">›</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {analyticsData.categoryBreakdown.length > 0 && (
                <div
                  className={`hidden xl:flex xl:flex-col p-4 rounded-3xl space-y-3 ${
                    analyticsData.topExpenses.length > 0 ? 'xl:col-span-5' : 'xl:col-span-12'
                  } ${theme.card}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Top Categories</h4>
                    <button
                      type="button"
                      onClick={() => {
                        playQuickChip();
                        setActiveSection('breakdown');
                      }}
                      className={`text-[11px] font-display font-bold tactile-press ${theme.textAccent}`}
                    >
                      Breakdown →
                    </button>
                  </div>
                  <div className="space-y-2.5 flex-1">
                    {analyticsData.categoryBreakdown.slice(0, 5).map((item) => (
                      <div key={item.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs gap-2 tabular-nums">
                          <span className={`font-display font-bold truncate flex items-center gap-1.5 ${theme.textPrimary}`}>
                            <span>{item.icon}</span>
                            <span className="truncate">{item.name}</span>
                          </span>
                          <span className="shrink-0 flex items-center gap-1.5">
                            <span className={`font-display font-bold ${theme.textPrimary}`}>{formatAmount(item.amount)}</span>
                            <span className={`text-[10.5px] font-semibold ${theme.textMuted}`}>({item.pct}%)</span>
                          </span>
                        </div>
                        <div className={`w-full h-1.5 rounded-full overflow-hidden ${theme.trackBg}`}>
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(4, item.pct)}%`, backgroundColor: item.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: BREAKDOWN */}
      {activeSection === 'breakdown' && (
        <div key="insights-breakdown" className={`flex-1 min-h-0 custom-scroll pt-0.5 space-y-3 animate-tab ${scrollPaddingClass}`}>
          {analyticsData.categoryBreakdown.length === 0 ? (
            <EmptyState
              theme={theme}
              icon="🍩"
              title="No expenses to categorize"
              subtitle={`No expenses were logged during ${analyticsData.windowLabel}.`}
            />
          ) : (
            <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 md:gap-4 md:items-start xl:grid-cols-12">
              <div
                className={`p-4 rounded-3xl space-y-3.5 ${
                  analyticsData.budgetedCategories.length > 0 && analyticsData.walletBreakdown.length > 0
                    ? 'xl:col-span-5'
                    : analyticsData.budgetedCategories.length > 0 || analyticsData.walletBreakdown.length > 0
                    ? 'xl:col-span-6'
                    : 'md:col-span-2 xl:col-span-12'
                } ${theme.card}`}
              >
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Category Breakdown</h4>
                  <span className={`text-[11px] font-semibold ${theme.textMuted}`}>Tap slice to focus</span>
                </div>

                <div className="flex items-center gap-4 py-1">
                  <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                    <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112" aria-label="Spending by category chart">
                      <circle cx="56" cy="56" r={donutRadius} fill="none" stroke={theme.wellHex} strokeWidth="15" />
                      {donutSlices.map((item) => {
                        const isFocused = activeCategory?.id === item.id;
                        return (
                          <circle
                            key={item.id}
                            cx="56"
                            cy="56"
                            r={donutRadius}
                            fill="none"
                            stroke={item.color}
                            strokeWidth={isFocused ? '18.5' : '12'}
                            strokeOpacity={isFocused || !activeCategory ? 1 : 0.48}
                            strokeDasharray={`${item.strokeLength} ${donutCircumference}`}
                            strokeDashoffset={item.dashOffset}
                            strokeLinecap={donutSlices.length > 1 ? 'butt' : 'round'}
                            className="transition-all duration-300 cursor-pointer"
                            onClick={() => {
                              playQuickChip();
                              setSelectedDonutCatId(item.id);
                            }}
                          />
                        );
                      })}
                    </svg>
                    {activeCategory && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
                        <span className="text-lg leading-none">{activeCategory.icon}</span>
                        <span className={`text-xs font-display font-bold tabular-nums mt-0.5 ${theme.textPrimary}`}>
                          {activeCategory.pct}%
                        </span>
                      </div>
                    )}
                  </div>

                  {activeCategory && (
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-3 h-3 rounded-full border shrink-0 ${theme.badgeBorder}`}
                          style={{ backgroundColor: activeCategory.color }}
                        />
                        <p className={`text-xs font-display font-bold truncate ${theme.textPrimary}`}>{activeCategory.name}</p>
                      </div>
                      <p className={`text-xl font-display font-bold tabular-nums leading-tight ${theme.textAccent}`}>
                        {formatAmount(activeCategory.amount)}
                      </p>
                      <div className={`text-[11px] font-semibold space-y-1 ${theme.textSecondary}`}>
                        <p>
                          {activeCategory.count} {activeCategory.count === 1 ? 'entry' : 'entries'} · Avg{' '}
                          {formatAmount(activeCategory.avgTicket)}
                        </p>
                        {activeCategory.budget > 0 && (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10.5px] font-display font-bold ${
                              activeCategory.budgetPct > 100 ? theme.expenseSoft : theme.transferSoft
                            }`}
                          >
                            Limit: {formatAmount(activeCategory.budget)} ({activeCategory.budgetPct}%)
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Tactile Share-Indexed Category Rows */}
                <div className="space-y-2 pt-1">
                  {analyticsData.categoryBreakdown.map((item) => {
                    const isFocused = activeCategory?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={isFocused}
                        onClick={() => {
                          playQuickChip();
                          setSelectedDonutCatId(item.id);
                        }}
                        className={`w-full p-2.5 rounded-2xl space-y-1.5 text-left text-xs transition-all tactile-press ${
                          isFocused
                            ? `${theme.cardElevated} ${isDark ? 'border-[#C8FF2E]/55' : 'border-[#111318]'}`
                            : theme.listRow
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-2xl flex items-center justify-center text-xs shrink-0 ${theme.iconBadge}`}
                              style={{ backgroundColor: item.color }}
                            >
                              {item.icon}
                            </span>
                            <span className={`font-display font-bold truncate ${theme.textPrimary}`}>{item.name}</span>
                            <span className={`text-[11px] font-semibold ${theme.textMuted}`}>({item.count})</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            <span className={`font-display font-bold ${theme.textPrimary}`}>{formatAmount(item.amount)}</span>
                            <span
                              className={`text-[10.5px] px-2.5 py-0.5 rounded-full border font-display font-bold ${theme.badgeBorder}`}
                              style={{ backgroundColor: item.color, color: getContrastInkColor(item.color, isDark) }}
                            >
                              {item.pct}%
                            </span>
                          </div>
                        </div>
                        <div className={`w-full h-1.5 rounded-full overflow-hidden ${theme.trackBg}`}>
                          <div
                            className="h-full rounded-full transition-all duration-500 spring-ease"
                            style={{ width: `${Math.max(4, item.pct)}%`, backgroundColor: item.color }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {(analyticsData.budgetedCategories.length > 0 || analyticsData.walletBreakdown.length > 0) && (
                <div className="space-y-3 md:space-y-4 xl:contents">
                  {analyticsData.budgetedCategories.length > 0 && (
                    <div
                      className={`p-4 rounded-3xl space-y-3 ${
                        analyticsData.walletBreakdown.length > 0 ? 'xl:col-span-4' : 'xl:col-span-6'
                      } ${theme.card}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Budget Guardrails · This Month</h4>
                        <span className={`text-[11px] font-display font-bold tabular-nums shrink-0 ${theme.textAccent}`}>
                          {formatAmount(analyticsData.totalBudgetSpent)} / {formatAmount(analyticsData.totalBudgetLimit)}
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {analyticsData.budgetedCategories.map((item) => (
                          <div key={item.id} className={`p-2.5 rounded-2xl space-y-1.5 ${subtleWellClass}`}>
                            <div className="flex items-center justify-between text-xs tabular-nums gap-2">
                              <span className={`font-display font-bold truncate ${theme.textPrimary}`}>
                                {item.icon} {item.name}
                              </span>
                              <span
                                className={`text-[10.5px] px-2 py-0.5 rounded-full font-display font-bold shrink-0 ${
                                  item.overBy > 0 ? theme.expenseSoft : theme.incomeSoft
                                }`}
                              >
                                {item.overBy > 0 ? `Over ${formatAmount(item.overBy)}` : `${formatAmount(item.remaining)} left`}
                              </span>
                            </div>
                            <ProgressBar theme={theme} percentage={item.pct} />
                            <div className={`flex items-center justify-between text-[10.5px] font-semibold tabular-nums ${theme.textMuted}`}>
                              <span>{formatAmount(item.spent)} spent</span>
                              <span>
                                {item.pct}% of {formatAmount(item.limit)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {analyticsData.walletBreakdown.length > 0 && (
                    <div
                      className={`p-4 rounded-3xl space-y-2.5 ${
                        analyticsData.budgetedCategories.length > 0 ? 'xl:col-span-3' : 'xl:col-span-6'
                      } ${theme.card}`}
                    >
                      <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Account Share</h4>
                      <div className="space-y-2.5">
                        {analyticsData.walletBreakdown.map((account) => (
                          <div key={account.id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs tabular-nums">
                              <span className={`font-display font-bold ${theme.textPrimary}`}>
                                {account.icon} {account.name}
                              </span>
                              <span className={`font-display font-bold ${theme.textPrimary}`}>
                                {formatAmount(account.amount)}{' '}
                                <span className={`text-[11px] font-semibold ${theme.textMuted}`}>({account.pct}%)</span>
                              </span>
                            </div>
                            <ProgressBar theme={theme} percentage={Math.max(6, account.pct)} fillColor={account.color} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: HABITS */}
      {activeSection === 'habits' && (
        <div key="insights-habits" className={`flex-1 min-h-0 custom-scroll pt-0.5 space-y-3 animate-tab ${scrollPaddingClass}`}>
          {analyticsData.expenseCount === 0 ? (
            <EmptyState
              theme={theme}
              icon="🧭"
              title="No pattern metrics available"
              subtitle="Log expenses during this period to analyze weekday rhythm, time windows, and spend tiers."
            />
          ) : (
            <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 md:gap-4 md:items-start">
              {/* Concise Non-Duplicated Habit Metrics */}
              <div className="grid grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3 md:col-span-2">
                <div className={`p-3 rounded-3xl flex flex-col justify-between ${theme.card}`}>
                  <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>🎯 Median</span>
                  <p className={`text-base font-display font-bold tabular-nums mt-1 ${theme.textAccent}`}>
                    {formatAmount(analyticsData.medianTicket)}
                  </p>
                  <span className={`text-[10.5px] font-semibold ${theme.textSecondary}`}>Typical tx</span>
                </div>

                <div className={`p-3 rounded-3xl flex flex-col justify-between ${theme.card}`}>
                  <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>⚡ Pace</span>
                  <p className={`text-base font-display font-bold tabular-nums mt-1 ${theme.textPrimary}`}>
                    {(analyticsData.expenseCount / Math.max(1, analyticsData.effectiveDays)).toFixed(1)}/d
                  </p>
                  <span className={`text-[10.5px] font-semibold ${theme.textSecondary}`}>
                    {analyticsData.activeSpendDays} active days
                  </span>
                </div>

                <div className={`p-3 rounded-3xl flex flex-col justify-between ${theme.card}`}>
                  <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>🛡️ Zero-Spend</span>
                  <p className={`text-base font-display font-bold tabular-nums mt-1 ${theme.incomeText}`}>
                    {analyticsData.noSpendPct}%
                  </p>
                  <span className={`text-[10.5px] font-semibold ${theme.textSecondary}`}>
                    {analyticsData.noSpendDays} of {analyticsData.effectiveDays}d
                  </span>
                </div>

                <div className={`hidden lg:flex lg:flex-col lg:justify-between p-3 rounded-3xl ${theme.card}`}>
                  <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>🏆 Peak Day</span>
                  <p className={`text-base font-display font-bold tabular-nums mt-1 truncate ${theme.transferText}`}>
                    {analyticsData.peakDow?.amount > 0 ? analyticsData.peakDow.label : '—'}
                  </p>
                  <span className={`text-[10.5px] font-semibold tabular-nums truncate ${theme.textSecondary}`}>
                    {analyticsData.peakDow?.amount > 0
                      ? `${formatAmount(Math.round(analyticsData.peakDow.amount))} (${analyticsData.peakDow.sharePct}%)`
                      : 'No spend yet'}
                  </span>
                </div>
              </div>

              {/* Tactile Weekday Equalizer (Eliminates narrow cell cramping) */}
              <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Weekday Rhythm</h4>
                    <p className={`text-[11px] font-semibold ${theme.textMuted}`}>Tap a day to inspect</p>
                  </div>
                  {analyticsData.peakDow && analyticsData.peakDow.amount > 0 && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-display font-bold border ${theme.transferBadge} ${theme.badgeBorder}`}
                    >
                      Peak: {analyticsData.peakDow.label} ({analyticsData.peakDow.sharePct}%)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-7 gap-1.5 pt-1 items-end h-28">
                  {analyticsData.dowBreakdown.map((day) => {
                    const isPeak = analyticsData.peakDow?.dayNum === day.dayNum && day.amount > 0;
                    const isSelected = activeWeekday?.dayNum === day.dayNum;
                    const barHeight = day.amount > 0 ? Math.max(16, day.pctOfMax) : 0;

                    return (
                      <button
                        key={day.dayNum}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`${day.label}: ${formatAmount(day.amount)} across ${day.count} entries`}
                        onClick={() => {
                          playQuickChip();
                          setSelectedWeekday(day.dayNum);
                        }}
                        className="flex flex-col items-center justify-end h-full gap-1.5 min-w-0 cursor-pointer"
                      >
                        <span
                          className={`h-3 flex items-center text-[9.5px] font-display font-bold tabular-nums leading-none ${
                            isSelected ? theme.textAccent : theme.textMuted
                          }`}
                        >
                          {day.amount > 0 ? formatCompactNumber(day.amount) : ''}
                        </span>

                        <div
                          className={`w-full max-w-[24px] flex-1 rounded-full p-0.5 flex items-end overflow-hidden transition-all ${
                            isSelected
                              ? isDark
                                ? 'ring-[1.5px] ring-[#C8FF2E] bg-[#C8FF2E]/15'
                                : 'ring-[1.5px] ring-[#111318] bg-[#C8FF2E]/25'
                              : subtleWellClass
                          }`}
                        >
                          {barHeight > 0 && (
                            <div
                              style={{ height: `${barHeight}%` }}
                              className={`w-full rounded-full transition-all duration-300 spring-ease ${
                                isSelected
                                  ? 'bg-[#C8FF2E]'
                                  : isPeak
                                  ? theme.expenseBar
                                  : isDark
                                  ? 'bg-[#38BDF8]/80'
                                  : 'bg-[#111318]/75'
                              }`}
                            />
                          )}
                        </div>

                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-display font-bold leading-none transition-colors ${
                            isSelected
                              ? `${theme.accentBadge} border ${theme.badgeBorder}`
                              : theme.textSecondary
                          }`}
                        >
                          {day.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeWeekday && (
                  <div className={`px-3 py-2 rounded-2xl flex items-center justify-between text-[11px] font-semibold ${subtleWellClass}`}>
                    <span className={`font-display font-bold ${theme.textPrimary}`}>
                      {activeWeekday.label}:{' '}
                      <span className={theme.textAccent}>{formatAmount(Math.round(activeWeekday.amount))}</span>
                    </span>
                    <span className={`tabular-nums ${theme.textSecondary}`}>
                      {activeWeekday.sharePct}% · {activeWeekday.count}{' '}
                      {activeWeekday.count === 1 ? 'entry' : 'entries'}
                      {activeWeekday.count > 0 && !privacyMode
                        ? ` (avg ${currencySymbol}${Math.round(activeWeekday.amount / activeWeekday.count).toLocaleString('en-IN')})`
                        : ''}
                    </span>
                  </div>
                )}
              </div>

              {/* Time Windows */}
              <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Time-of-Day Rhythm</h4>
                  <span className={`text-[11px] font-semibold ${theme.textMuted}`}>Tap window to inspect</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {analyticsData.timeOfDayBreakdown.map((slot) => {
                    const isSelected = activeTimeSlot?.id === slot.id;
                    const barWidthPct = slot.amount > 0 ? Math.max(8, Math.round((slot.amount / maxTimeSlotAmount) * 100)) : 0;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          playQuickChip();
                          setSelectedTimeSlotId(slot.id);
                        }}
                        className={`p-2.5 rounded-2xl space-y-2 text-left transition-all tactile-press ${
                          isSelected
                            ? `${theme.cardElevated} ${isDark ? 'border-[#C8FF2E]/55' : 'border-[#111318]'}`
                            : subtleWellClass
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-2xl flex items-center justify-center text-xs shrink-0 ${theme.iconBadge}`}
                              style={{ backgroundColor: slot.color }}
                            >
                              {slot.icon}
                            </span>
                            <div className="min-w-0">
                              <p className={`text-[11px] font-display font-bold truncate ${theme.textPrimary}`}>{slot.label}</p>
                              <p className={`text-[10px] font-semibold ${theme.textMuted}`}>{slot.sub}</p>
                            </div>
                          </div>
                          <div className="text-right shrink-0 tabular-nums">
                            <p className={`text-[11px] font-display font-bold ${theme.textAccent}`}>{slot.pct}%</p>
                            <p className={`text-[10px] font-semibold ${theme.textMuted}`}>{slot.count}x</p>
                          </div>
                        </div>
                        <div className={`w-full h-1.5 rounded-full overflow-hidden ${theme.trackBg}`}>
                          <div
                            className="h-full rounded-full transition-all duration-500 spring-ease"
                            style={{ width: `${barWidthPct}%`, backgroundColor: slot.color }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeTimeSlot && (
                  <div className={`px-3 py-2 rounded-2xl flex items-center justify-between text-[11px] font-semibold ${subtleWellClass}`}>
                    <span className={`font-display font-bold ${theme.textPrimary}`}>
                      {activeTimeSlot.icon} {activeTimeSlot.label}
                    </span>
                    <span className={`tabular-nums ${theme.textAccent} font-display font-bold`}>
                      {formatAmount(Math.round(activeTimeSlot.amount))}
                      {activeTimeSlot.count > 0 && !privacyMode
                        ? ` · avg ${currencySymbol}${Math.round(activeTimeSlot.amount / activeTimeSlot.count).toLocaleString('en-IN')}`
                        : ''}
                    </span>
                  </div>
                )}
              </div>

              {/* Ticket Size Distribution */}
              <div
                className={`p-4 rounded-3xl space-y-2.5 ${
                  analyticsData.smartInsights.length === 0 ? 'md:col-span-2' : ''
                } ${theme.card}`}
              >
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Spend Tiers</h4>
                  <span className={`text-[11px] font-semibold tabular-nums ${theme.textMuted}`}>
                    {tierTotalCount} total
                  </span>
                </div>

                {tierTotalCount > 0 && (
                  <div className={`w-full h-2.5 rounded-full overflow-hidden flex p-0.5 gap-0.5 ${theme.trackBg}`}>
                    {tierEntries
                      .filter((tier) => tier.count > 0)
                      .map((tier) => (
                        <div
                          key={tier.label}
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            flexGrow: tier.count,
                            flexBasis: 0,
                            minWidth: '10px',
                            backgroundColor: tier.color
                          }}
                        />
                      ))}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  {tierEntries.map((tier) => {
                    const tierTextClass = tier.label.startsWith('Micro')
                      ? theme.incomeText
                      : tier.label.startsWith('Mid')
                      ? theme.transferText
                      : theme.expenseText;
                    return (
                      <div key={tier.label} className={`p-2.5 rounded-2xl text-center space-y-0.5 ${subtleWellClass}`}>
                        <p className={`text-[10px] font-display font-bold ${theme.textSecondary}`}>{tier.label}</p>
                        <p className={`text-sm font-display font-bold tabular-nums ${theme.textPrimary}`}>
                          {tier.count} <span className={`text-[10px] font-normal ${theme.textMuted}`}>txns</span>
                        </p>
                        <p
                          className={`text-[11px] font-display font-bold tabular-nums ${isDark ? '' : tierTextClass}`}
                          style={isDark ? { color: tier.color } : undefined}
                        >
                          {formatAmount(Math.round(tier.amount))}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {analyticsData.smartInsights.length > 0 && (
                <div className={`p-4 rounded-3xl space-y-2.5 ${theme.card}`}>
                  <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Key Highlights</h4>
                  <div className="space-y-2">
                    {analyticsData.smartInsights.map((insight, index) => (
                      <div key={index} className={`p-2.5 rounded-2xl flex items-center gap-2.5 ${subtleWellClass}`}>
                        <span
                          className={`w-8 h-8 rounded-2xl flex items-center justify-center text-sm shrink-0 ${theme.accentBadge} ${theme.iconBadge}`}
                        >
                          {insight.icon}
                        </span>
                        <div className="min-w-0">
                          <p className={`text-xs font-display font-bold truncate ${theme.textPrimary}`}>{insight.title}</p>
                          <p className={`text-[11px] font-medium leading-snug ${theme.textSecondary}`}>{insight.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
