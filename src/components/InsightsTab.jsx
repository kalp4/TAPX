import React, { useState } from 'react';
import { formatDayGroupLabel, getCategoryAccentColor } from '../analytics';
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
    privacyMode ? `${currencySymbol}••••` : `${currencySymbol}${Number(value || 0).toLocaleString('en-IN', options)}`;

  const barCount = analyticsData.trendBars?.length || 0;
  const activeBarIdx =
    selectedBarIdx === null || selectedBarIdx >= barCount ? Math.max(0, barCount - 1) : Math.max(0, selectedBarIdx);
  const selectedDayMetrics = analyticsData.trendBars?.[activeBarIdx] || analyticsData.trendBars?.[barCount - 1];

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

  const donutRadius = 45;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const hasMultipleSlices = analyticsData.categoryBreakdown.length > 1;
  const sliceGap = hasMultipleSlices ? 2.5 : 0;

  const donutSlices = analyticsData.categoryBreakdown.reduce(
    (acc, item) => {
      const arcLength = hasMultipleSlices
        ? Math.max(2.5, item.exactShare * donutCircumference - sliceGap)
        : donutCircumference;
      acc.slices.push({ ...item, strokeLength: arcLength, dashOffset: -acc.cumulativeShare * donutCircumference });
      acc.cumulativeShare += item.exactShare;
      return acc;
    },
    { cumulativeShare: 0, slices: [] }
  ).slices;

  const hasActivity = analyticsData.filteredTx.length > 0;
  const scrollPadding = { paddingBottom: 'calc(94px + max(10px, env(safe-area-inset-bottom)))' };

  return (
    <div className={`flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden ${tabTransitionClass}`}>
      <div className="space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5 pb-1.5">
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

        {analyticsRange === 'custom' && (
          <div className={`p-3 rounded-3xl grid grid-cols-2 gap-2.5 animate-tab ${theme.card}`}>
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

        <SegmentedControl
          theme={theme}
          ariaLabel="Insights sections"
          options={INSIGHTS_SECTIONS}
          value={activeSection}
          onChange={setActiveSection}
        />
      </div>

      {activeSection === 'overview' && (
        <div key="insights-overview" className="flex-1 min-h-0 custom-scroll pt-0.5 space-y-3 animate-tab" style={scrollPadding}>
          {!hasActivity ? (
            <EmptyState
              theme={theme}
              icon="📊"
              title={`No activity in ${analyticsData.windowLabel}`}
              subtitle="Record an expense or income from the Keypad, or choose another date range."
            />
          ) : (
            <>
              {/* Cashflow Summary Card */}
              <div className={`p-4 rounded-3xl space-y-3.5 ${theme.heroCard}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-display font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                    {analyticsData.windowLabel} · {analyticsData.effectiveDays}{' '}
                    {analyticsData.effectiveDays === 1 ? 'Day' : 'Days'}
                  </span>
                  {analyticsData.expenseDeltaPct !== null && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-display font-bold border ${theme.badgeBorder} ${
                        analyticsData.expenseDeltaPct <= 0 ? 'bg-[#52B788] text-[#1e1e1c]' : 'bg-[#F26B5B] text-[#1e1e1c]'
                      }`}
                    >
                      {analyticsData.expenseDeltaPct > 0 ? '▲ +' : '▼ '}
                      {analyticsData.expenseDeltaPct}% vs prev
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <p className={`text-[10.5px] font-display font-bold uppercase tracking-wider ${theme.textMuted}`}>Spent</p>
                    <p className={`text-base font-display font-bold tabular-nums mt-0.5 truncate ${theme.textPrimary}`}>
                      {formatAmount(analyticsData.totalExpense)}
                    </p>
                    <p className={`text-[10.5px] font-semibold tabular-nums ${theme.textMuted}`}>
                      {formatAmount(analyticsData.dailyAvgExpense)}/day
                    </p>
                  </div>

                  <div>
                    <p className={`text-[10.5px] font-display font-bold uppercase tracking-wider ${theme.textMuted}`}>Income</p>
                    <p className="text-base font-display font-bold tabular-nums text-[#52B788] mt-0.5 truncate">
                      +{formatAmount(analyticsData.totalIncome)}
                    </p>
                    <p
                      className={`text-[10.5px] font-semibold tabular-nums ${
                        analyticsData.savingsRate !== null && analyticsData.savingsRate < 0 ? 'text-[#F26B5B]' : theme.textMuted
                      }`}
                    >
                      {analyticsData.savingsRate !== null
                        ? analyticsData.savingsRate >= 0
                          ? `${analyticsData.savingsRate}% saved`
                          : 'Over income'
                        : `${analyticsData.expenseCount} entries`}
                    </p>
                  </div>

                  <div>
                    <p className={`text-[10.5px] font-display font-bold uppercase tracking-wider ${theme.textMuted}`}>
                      {analyticsRange === 'month' ? 'Est. Month' : 'Net Flow'}
                    </p>
                    <p
                      className={`text-base font-display font-bold tabular-nums mt-0.5 truncate ${
                        analyticsRange === 'month'
                          ? theme.textAccent
                          : analyticsData.netFlow >= 0
                          ? 'text-[#52B788]'
                          : 'text-[#F26B5B]'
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
                    <p className={`text-[10.5px] font-semibold ${theme.textMuted}`}>
                      {analyticsRange === 'month' ? 'Monthly pace' : `${analyticsData.shortcutPct}% Back Tap`}
                    </p>
                  </div>
                </div>

                <div className={`w-full h-3 rounded-full overflow-hidden flex p-0.5 gap-0.5 ${theme.trackBg}`}>
                  {analyticsData.totalIncome > 0 && (
                    <div
                      className={`h-full bg-[#52B788] transition-all duration-500 ${
                        analyticsData.totalExpense > 0 ? 'rounded-l-full' : 'rounded-full'
                      }`}
                      style={{
                        width: `${Math.max(
                          8,
                          Math.round((analyticsData.totalIncome / (analyticsData.totalIncome + analyticsData.totalExpense)) * 100)
                        )}%`
                      }}
                    />
                  )}
                  {analyticsData.totalExpense > 0 && (
                    <div
                      className={`h-full bg-[#F26B5B] transition-all duration-500 ${
                        analyticsData.totalIncome > 0 ? 'rounded-r-full' : 'rounded-full'
                      }`}
                      style={{
                        width: `${Math.max(
                          8,
                          Math.round((analyticsData.totalExpense / (analyticsData.totalIncome + analyticsData.totalExpense)) * 100)
                        )}%`
                      }}
                    />
                  )}
                </div>

                <div className={`pt-2.5 border-t border-dashed grid grid-cols-3 gap-2 text-center ${theme.divider}`}>
                  <div>
                    <p className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>No-Spend</p>
                    <p className="text-xs font-display font-bold tabular-nums text-[#52B788] mt-0.5">
                      {analyticsData.noSpendDays}d ({analyticsData.noSpendPct}%)
                    </p>
                  </div>
                  <div>
                    <p className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>Avg Spend</p>
                    <p className={`text-xs font-display font-bold tabular-nums mt-0.5 ${theme.textAccent}`}>
                      {formatAmount(analyticsData.avgTicket)}
                    </p>
                  </div>
                  <div>
                    <p className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>Entries</p>
                    <p className={`text-xs font-display font-bold tabular-nums mt-0.5 ${theme.textPrimary}`}>
                      {analyticsData.expenseCount} out
                    </p>
                  </div>
                </div>
              </div>

              {/* Spending Rhythm Chart */}
              <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Spending Rhythm</h4>
                    {selectedDayMetrics && (
                      <p className={`text-[11px] font-semibold tabular-nums ${theme.textSecondary}`}>
                        {selectedDayMetrics.fullDateLabel}:{' '}
                        <span className={`font-bold ${theme.textAccent}`}>{formatAmount(selectedDayMetrics.amount)}</span>
                      </p>
                    )}
                  </div>
                  <span className={`text-[11px] font-display font-bold tabular-nums ${theme.textMuted}`}>
                    Avg: {formatAmount(Math.round(analyticsData.trendAvg))}
                  </span>
                </div>

                <div
                  className="grid gap-1.5 items-end h-28 pt-2"
                  style={{ gridTemplateColumns: `repeat(${analyticsData.trendBars.length}, minmax(0, 1fr))` }}
                >
                  {analyticsData.trendBars.map((bar, index) => {
                    const isSelected = activeBarIdx === index;
                    const fillHeightPct =
                      bar.amount > 0 ? Math.max(16, Math.round((bar.amount / analyticsData.maxTrendSpend) * 100)) : 8;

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
                        className="flex flex-col items-center justify-end h-full gap-1 tactile-press min-w-0"
                      >
                        <span className={`text-[10.5px] font-display font-bold tabular-nums truncate max-w-full ${isSelected ? theme.textAccent : theme.textMuted}`}>
                          {privacyMode
                            ? bar.amount > 0 ? '••' : ''
                            : bar.amount > 0
                            ? bar.amount >= 1000 ? `${(bar.amount / 1000).toFixed(1)}k` : Math.round(bar.amount)
                            : ''}
                        </span>
                        <div
                          className={`w-full rounded-full h-16 flex items-end p-0.5 transition-all ${
                            isSelected
                              ? 'ring-[1.5px] ring-[#F4B942]/85 bg-[#F4B942]/18'
                              : isDark
                              ? 'bg-[#161614]/85'
                              : 'bg-[#E2D9C6]/85'
                          }`}
                        >
                          <div
                            className={`w-full rounded-full transition-all duration-500 spring-ease ${
                              isSelected
                                ? 'bg-[#F4B942]'
                                : bar.isToday
                                ? 'bg-[#D8CBB3]'
                                : bar.amount > 0
                                ? 'bg-[#52B788]'
                                : 'bg-transparent'
                            }`}
                            style={{ height: `${fillHeightPct}%` }}
                          />
                        </div>
                        <span className={`text-[10.5px] font-display font-bold truncate max-w-full ${isSelected || bar.isToday ? theme.textAccent : theme.textMuted}`}>
                          {bar.isToday && analyticsData.effectiveDays <= 14 ? 'Today' : bar.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {analyticsData.topExpenses.length > 0 && (
                <div className={`p-4 rounded-3xl space-y-2.5 ${theme.card}`}>
                  <div className="flex items-center justify-between">
                    <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Largest Expenses</h4>
                    <span className={`text-[11px] font-semibold ${theme.textMuted}`}>Tap to edit</span>
                  </div>
                  <div className="space-y-2">
                    {analyticsData.topExpenses.map((tx, index) => {
                      const account = accounts.find((item) => item.id === tx.wallet_id);
                      const { category, cleanNote } = resolveTxCategory(tx);
                      return (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => onOpenEditTransaction(tx)}
                          className={`w-full p-2.5 rounded-2xl flex items-center justify-between text-left cursor-pointer tactile-press ${theme.cardSubtle}`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-2xl flex items-center justify-center text-xs shrink-0 ${theme.iconBadge}`}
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
                              </p>
                            </div>
                          </div>
                          <span className={`text-xs font-display font-bold tabular-nums shrink-0 ${theme.textAccent}`}>
                            -{formatAmount(tx.amount)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeSection === 'breakdown' && (
        <div key="insights-breakdown" className="flex-1 min-h-0 custom-scroll space-y-3 animate-tab" style={scrollPadding}>
          {analyticsData.categoryBreakdown.length === 0 ? (
            <EmptyState
              theme={theme}
              icon="🍩"
              title="No expenses to categorize"
              subtitle={`No expenses were logged during ${analyticsData.windowLabel}.`}
            />
          ) : (
            <>
              <div className={`p-4 rounded-3xl space-y-3.5 ${theme.card}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Category Breakdown</h4>
                  <span className={`text-[11px] font-semibold ${theme.textMuted}`}>Tap segment to inspect</span>
                </div>

                <div className="flex items-center gap-4 py-1">
                  <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                    <svg className="w-28 h-28 -rotate-90" viewBox="0 0 112 112" aria-label="Spending by category chart">
                      <circle cx="56" cy="56" r={donutRadius} fill="none" stroke={isDark ? '#181816' : '#E2D9C6'} strokeWidth="14" />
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
                            strokeWidth={isFocused ? '16' : '12.5'}
                            strokeDasharray={`${item.strokeLength} ${donutCircumference}`}
                            strokeDashoffset={item.dashOffset}
                            strokeLinecap={hasMultipleSlices ? 'butt' : 'round'}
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
                      <p className={`text-lg font-display font-bold tabular-nums leading-tight ${theme.textAccent}`}>
                        {formatAmount(activeCategory.amount)}
                      </p>
                      <div className={`text-[11px] font-semibold space-y-0.5 ${theme.textSecondary}`}>
                        <p>
                          {activeCategory.count} {activeCategory.count === 1 ? 'entry' : 'entries'} · Avg{' '}
                          {formatAmount(activeCategory.avgTicket)}
                        </p>
                        {activeCategory.budget > 0 && (
                          <p className="text-[#F4B942]">
                            Month Limit: {formatAmount(activeCategory.budget)} ({activeCategory.budgetPct}%)
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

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
                        className={`w-full p-2.5 rounded-2xl flex items-center justify-between text-xs transition-all tactile-press ${
                          isFocused ? theme.cardElevated : theme.cardSubtle
                        }`}
                      >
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
                            className={`text-[10.5px] px-2.5 py-0.5 rounded-full border font-display font-bold text-[#1e1e1c] ${theme.badgeBorder}`}
                            style={{ backgroundColor: item.color }}
                          >
                            {item.pct}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {analyticsData.budgetedCategories.length > 0 && (
                <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Budget Guardrails · This Month</h4>
                    <span className={`text-[11px] font-display font-bold tabular-nums shrink-0 ${theme.textAccent}`}>
                      {formatAmount(analyticsData.totalBudgetSpent)} / {formatAmount(analyticsData.totalBudgetLimit)}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {analyticsData.budgetedCategories.map((item) => (
                      <div key={item.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className={`font-display font-bold ${theme.textPrimary}`}>
                            {item.icon} {item.name}
                          </span>
                          <span className={`font-display font-bold ${item.overBy > 0 ? 'text-[#F26B5B]' : theme.textPrimary}`}>
                            {formatAmount(item.spent)} / {formatAmount(item.limit)} ({item.pct}%)
                          </span>
                        </div>
                        <ProgressBar theme={theme} percentage={item.pct} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analyticsData.walletBreakdown.length > 0 && (
                <div className={`p-4 rounded-3xl space-y-2.5 ${theme.card}`}>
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
            </>
          )}
        </div>
      )}

      {activeSection === 'habits' && (
        <div key="insights-habits" className="flex-1 min-h-0 custom-scroll space-y-3 animate-tab" style={scrollPadding}>
          {analyticsData.expenseCount === 0 ? (
            <EmptyState
              theme={theme}
              icon="🧭"
              title="No pattern metrics available"
              subtitle="Log expenses during this period to analyze peak days, time windows, and ticket distribution."
            />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className={`p-3 rounded-3xl flex flex-col justify-between ${theme.card}`}>
                  <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>🛡️ No-Spend</span>
                  <p className="text-base font-display font-bold tabular-nums text-[#52B788] mt-1">
                    {analyticsData.noSpendDays} {analyticsData.noSpendDays === 1 ? 'Day' : 'Days'}
                  </p>
                  <span className={`text-[10.5px] font-semibold ${theme.textSecondary}`}>{analyticsData.noSpendPct}% of period</span>
                </div>

                <div className={`p-3 rounded-3xl flex flex-col justify-between ${theme.card}`}>
                  <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>🎯 Avg Spend</span>
                  <p className={`text-base font-display font-bold tabular-nums mt-1 ${theme.textAccent}`}>
                    {formatAmount(analyticsData.avgTicket)}
                  </p>
                  <span className={`text-[10.5px] font-semibold tabular-nums ${theme.textSecondary}`}>
                    Med {formatAmount(analyticsData.medianTicket)}
                  </span>
                </div>

                <div className={`p-3 rounded-3xl flex flex-col justify-between ${theme.card}`}>
                  <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>⚡ Frequency</span>
                  <p className={`text-base font-display font-bold tabular-nums mt-1 ${theme.textPrimary}`}>
                    {(analyticsData.expenseCount / Math.max(1, analyticsData.effectiveDays)).toFixed(1)}/d
                  </p>
                  <span className={`text-[10.5px] font-semibold ${theme.textSecondary}`}>
                    {analyticsData.activeSpendDays} active days
                  </span>
                </div>
              </div>

              <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Day-of-Week Heatmap</h4>
                    <p className={`text-[11px] font-semibold ${theme.textMuted}`}>Select a day for details</p>
                  </div>
                  {analyticsData.peakDow && analyticsData.peakDow.amount > 0 && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-display font-bold bg-[#F4B942] text-[#1e1e1c] border ${theme.badgeBorder}`}
                    >
                      Peak: {analyticsData.peakDow.label} ({analyticsData.peakDow.sharePct}%)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-7 gap-1 pt-0.5">
                  {analyticsData.dowBreakdown.map((day) => {
                    const isPeak = analyticsData.peakDow?.dayNum === day.dayNum && day.amount > 0;
                    const isSelected = activeWeekday?.dayNum === day.dayNum;
                    const heatAlpha =
                      day.amount > 0
                        ? (isDark ? 0.07 + (day.pctOfMax / 100) * 0.17 : 0.09 + (day.pctOfMax / 100) * 0.25).toFixed(2)
                        : 0;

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
                        style={
                          !isSelected && day.amount > 0
                            ? {
                                backgroundColor: `rgba(244, 185, 66, ${heatAlpha})`,
                                borderColor: isPeak
                                  ? 'rgba(244, 185, 66, 0.7)'
                                  : `rgba(244, 185, 66, ${(0.16 + (day.pctOfMax / 100) * 0.32).toFixed(2)})`
                              }
                            : undefined
                        }
                        className={`py-2 px-1 rounded-[18px] border flex flex-col items-center gap-1 transition-all duration-150 tactile-press ${
                          isSelected
                            ? 'bg-[#F4B942] text-[#1e1e1c] border-[#111110]/80 shadow-[0_2px_0_#111110]'
                            : day.amount > 0
                            ? theme.textPrimary
                            : isDark
                            ? 'bg-white/[0.035] border-transparent text-[#968C7C]'
                            : 'bg-[#1e1e1c]/[0.045] border-transparent text-[#6E675C]'
                        }`}
                      >
                        <span className={`text-[10.5px] font-display font-bold ${isSelected ? 'text-[#1e1e1c]' : theme.textSecondary}`}>
                          {day.label}
                        </span>
                        <span className={`text-[10.5px] font-display font-bold tabular-nums ${isSelected ? 'text-[#1e1e1c]' : theme.textPrimary}`}>
                          {privacyMode ? '••' : day.amount >= 1000 ? `${(day.amount / 1000).toFixed(1)}k` : Math.round(day.amount)}
                        </span>
                        <span
                          className={`text-[10.5px] font-semibold ${
                            isSelected ? 'text-[#1e1e1c]/80' : day.amount > 0 ? theme.textSecondary : theme.textMuted
                          }`}
                        >
                          {day.count}x
                        </span>
                        <span
                          aria-hidden="true"
                          className={`w-full h-1 rounded-full overflow-hidden ${
                            isSelected ? 'bg-[#1e1e1c]/20' : isDark ? 'bg-white/10' : 'bg-black/10'
                          }`}
                        >
                          <span
                            className={`block h-full rounded-full ${
                              isSelected ? 'bg-[#1e1e1c]' : isPeak ? 'bg-[#F26B5B]' : 'bg-[#F4B942]'
                            }`}
                            style={{ width: `${day.amount > 0 ? Math.max(12, day.pctOfMax) : 0}%` }}
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeWeekday && (
                  <div className={`px-3 py-2 rounded-2xl flex items-center justify-between text-[11px] font-semibold ${theme.cardSubtle}`}>
                    <span className={`font-display font-bold ${theme.textPrimary}`}>
                      {activeWeekday.label} Total:{' '}
                      <span className={theme.textAccent}>{formatAmount(Math.round(activeWeekday.amount))}</span>
                    </span>
                    <span className={`tabular-nums ${theme.textSecondary}`}>
                      {activeWeekday.sharePct}% share · {activeWeekday.count}{' '}
                      {activeWeekday.count === 1 ? 'entry' : 'entries'}
                      {activeWeekday.count > 0 && !privacyMode
                        ? ` (avg ${currencySymbol}${Math.round(activeWeekday.amount / activeWeekday.count).toLocaleString('en-IN')})`
                        : ''}
                    </span>
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Time-of-Day &amp; Ticket Size</h4>
                  <span className={`text-[11px] font-semibold ${theme.textMuted}`}>Select card to inspect</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {analyticsData.timeOfDayBreakdown.map((slot) => {
                    const isSelected = activeTimeSlot?.id === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          playQuickChip();
                          setSelectedTimeSlotId(slot.id);
                        }}
                        className={`p-2.5 rounded-2xl flex items-center justify-between text-left transition-all duration-150 tactile-press ${
                          isSelected ? theme.cardElevated : theme.cardSubtle
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-2xl flex items-center justify-center text-xs shrink-0 ${theme.iconBadge}`}
                            style={{ backgroundColor: slot.color }}
                          >
                            {slot.icon}
                          </span>
                          <div className="min-w-0">
                            <p className={`text-[11px] font-display font-bold truncate ${theme.textPrimary}`}>{slot.label}</p>
                            <p className={`text-[10.5px] font-semibold ${theme.textMuted}`}>{slot.sub}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <p className={`text-[11px] font-display font-bold ${theme.textAccent}`}>{slot.pct}%</p>
                          <p className={`text-[10.5px] font-semibold ${theme.textMuted}`}>{slot.count}x</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeTimeSlot && (
                  <div className={`px-3 py-2 rounded-2xl flex items-center justify-between text-[11px] font-semibold ${theme.cardSubtle}`}>
                    <span className={`font-display font-bold ${theme.textPrimary}`}>
                      {activeTimeSlot.icon} {activeTimeSlot.label} ({activeTimeSlot.sub})
                    </span>
                    <span className={`tabular-nums ${theme.textAccent} font-display font-bold`}>
                      {formatAmount(Math.round(activeTimeSlot.amount))}
                      {activeTimeSlot.count > 0 && !privacyMode
                        ? ` · avg ${currencySymbol}${Math.round(activeTimeSlot.amount / activeTimeSlot.count).toLocaleString('en-IN')}`
                        : ''}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 pt-0.5">
                  {Object.values(analyticsData.ticketBuckets).map((tier) => (
                    <div key={tier.label} className={`p-2.5 rounded-2xl text-center space-y-0.5 ${theme.cardSubtle}`}>
                      <p className={`text-[10.5px] font-display font-bold ${theme.textSecondary}`}>{tier.label}</p>
                      <p className={`text-sm font-display font-bold tabular-nums ${theme.textPrimary}`}>
                        {tier.count} <span className={`text-[10.5px] font-normal ${theme.textMuted}`}>txns</span>
                      </p>
                      <p className="text-[11px] font-display font-bold tabular-nums" style={{ color: tier.color }}>
                        {formatAmount(Math.round(tier.amount))}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {analyticsData.smartInsights.length > 0 && (
                <div className={`p-4 rounded-3xl space-y-2.5 ${theme.card}`}>
                  <h4 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Key Highlights</h4>
                  <div className="space-y-2">
                    {analyticsData.smartInsights.map((insight, index) => (
                      <div key={index} className={`p-2.5 rounded-2xl flex items-center gap-2.5 ${theme.cardSubtle}`}>
                        <span
                          className={`w-8 h-8 rounded-2xl bg-[#D8CBB3] text-[#1e1e1c] flex items-center justify-center text-sm shrink-0 ${theme.iconBadge}`}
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
            </>
          )}
        </div>
      )}
    </div>
  );
}
