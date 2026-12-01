import React, { useState } from 'react';
import { ACCOUNT_COLORS, ACCOUNT_TYPES, CHART_COLORS, getContrastInkColor } from '../constants';
import {
  computeSplitShareFromPreset,
  findMatchingCategoryObj,
  formatDayGroupLabel,
  getCategoryAccentColor,
  isSettlementTx,
  isSplitExpense,
  parseShortcutCategoryTag,
  roundMoney
} from '../analytics';
import { playQuickChip } from '../sounds';
import {
  BottomSheet,
  BrandLogo,
  ColorSwatchPicker,
  IconPicker,
  ProgressBar,
  SegmentedControl,
  SelectionChip,
  SplitSharePicker
} from './Controls';

function formatLocalDateInput(isoTimestamp) {
  const date = isoTimestamp ? new Date(isoTimestamp) : new Date();
  const valid = !isNaN(date.getTime()) ? date : new Date();
  return [
    valid.getFullYear(),
    String(valid.getMonth() + 1).padStart(2, '0'),
    String(valid.getDate()).padStart(2, '0')
  ].join('-');
}

export function AuthScreen({ theme, savedAccounts, loginError, onGoogleLogin, onRemoveSavedAccount }) {
  return (
    <div
      className={`h-full w-full ${theme.bg} custom-scroll select-none relative md:flex md:flex-col md:items-center md:px-6 md:pb-6 md:pt-[max(calc(env(safe-area-inset-top,0px)+22px),48px)]`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-24 md:inset-0 md:m-auto md:max-w-lg md:h-96 h-64 z-0 ${theme.surfaceHalo}`}
      />
      <div
        className={`h-full w-full ${theme.bg} ${theme.appFrame} flex flex-col justify-between gap-3 px-7 max-w-md mx-auto relative z-10 pt-[max(env(safe-area-inset-top,0px),20px)] pb-[max(env(safe-area-inset-bottom,0px),20px)] md:h-auto md:my-auto md:rounded-[36px] md:p-8 md:gap-6 md:border-2 ${
          theme.isDark
            ? 'md:bg-[#171920] md:border-[#32384A] md:shadow-[0_14px_48px_rgba(0,0,0,0.55),0_6px_0_#07080B]'
            : 'md:bg-[#FFFFFF] md:border-[#111318] md:shadow-[0_14px_44px_rgba(17,19,24,0.12),0_6px_0_#111318]'
        }`}
      >
        {loginError && (
          <p role="alert" className={`relative z-10 p-3 rounded-2xl text-sm ${theme.warningBanner}`}>
            {loginError}
          </p>
        )}

      <div className="relative z-10 flex flex-col items-center text-center space-y-3">
        <div
          className={`p-3.5 rounded-[34px] border-2 mb-1 ${theme.outline} ${
            theme.isDark
              ? 'bg-[#171920] shadow-[inset_0_1px_0_rgba(247,248,250,0.08),0_6px_0_#07080B]'
              : 'bg-[#FFFFFF] shadow-[inset_0_1.5px_0_#ffffff,0_6px_0_#111318]'
          }`}
        >
          <BrandLogo className="w-24 h-24" />
        </div>
        <span
          className={`px-3 py-1 rounded-full text-[11px] font-display font-bold uppercase tracking-wider border-2 ${theme.accentBadge} ${theme.outline} ${
            theme.isDark ? 'shadow-[0_2px_0_#07080B]' : 'shadow-[0_2px_0_#111318]'
          }`}
        >
          Personal Finance Tracker
        </span>
        <h1 className={`text-4xl font-display font-bold tracking-tight ${theme.textPrimary}`}>Velo</h1>
        <p className={`text-sm max-w-[260px] font-medium leading-relaxed ${theme.textSecondary}`}>
          Multi-wallet expense tracking with instant iPhone Back Tap logging.
        </p>
      </div>

      <div className="relative z-10 space-y-3">
        {savedAccounts.length > 0 && (
          <div className="space-y-2 pb-1">
            <p className={`text-[11px] font-display font-bold uppercase tracking-wider px-1 ${theme.textMuted}`}>
              Saved Accounts
            </p>
            <div className="space-y-2">
              {savedAccounts.map((profile) => (
                <div
                  key={profile.email}
                  className={`w-full p-3 rounded-3xl flex items-center justify-between gap-2 cursor-pointer tactile-press ${theme.cardElevated}`}
                >
                  <button
                    type="button"
                    onClick={() => onGoogleLogin(profile.email)}
                    className="flex flex-1 items-center gap-3 min-w-0 text-left"
                  >
                    {profile.avatar ? (
                      <img
                        src={profile.avatar}
                        alt={profile.name}
                        className={`w-10 h-10 rounded-full object-cover shrink-0 border-2 ${theme.badgeBorder}`}
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-full border-2 font-display font-bold text-sm flex items-center justify-center shrink-0 ${theme.accentBadge} ${theme.badgeBorder}`}
                      >
                        {String(profile.name || profile.email || 'U').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 text-left">
                      <p className={`text-xs font-bold truncate ${theme.textPrimary}`}>{profile.name}</p>
                      <p className={`text-[11px] truncate ${theme.textSecondary}`}>{profile.email}</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${profile.email} from saved accounts`}
                    onClick={(e) => onRemoveSavedAccount(profile.email, e)}
                    className={`w-8 h-8 flex items-center justify-center text-xs rounded-full font-bold transition-colors ${theme.textMuted} ${theme.expenseHoverText}`}
                    title="Remove saved account"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => onGoogleLogin('')}
          className={`w-full py-4 px-5 font-display font-bold text-base rounded-full flex items-center justify-center gap-3 tactile-press ${theme.primaryBtnExpense}`}
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
          </svg>
          {savedAccounts.length > 0 ? 'Use another Google Account' : 'Continue with Google'}
        </button>

        <p className={`text-[11px] text-center leading-relaxed ${theme.textMuted}`}>
          Google Sign-In is used solely to synchronize your ledger across devices. Read our{' '}
          <a href="/privacy.html" className={`underline font-bold ${theme.textSecondary}`}>
            Privacy Policy
          </a>
          {' · '}
          <a href="mailto:kalppatel132008@gmail.com" className={`underline font-bold ${theme.textSecondary}`}>
            Support
          </a>
        </p>
      </div>
      </div>
    </div>
  );
}

export function AccountModal({ theme, account, pendingDeleteId, busy, onSave, onDelete, onClose }) {
  const isEditing = Boolean(account?.id);
  const initialBalance = Number(account?.balance || 0);
  const [name, setName] = useState(account?.name || '');
  const [accountType, setAccountType] = useState(account?.type || 'UPI / Wallet');
  const [balanceInput, setBalanceInput] = useState(isEditing ? String(account.balance ?? 0) : '');
  const [color, setColor] = useState(account?.color || ACCOUNT_COLORS[0]);
  const [icon, setIcon] = useState(account?.icon || '💳');

  const typeOptions = ACCOUNT_TYPES.includes(accountType)
    ? ACCOUNT_TYPES
    : [accountType, ...ACCOUNT_TYPES].filter(Boolean);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    const fields = { name: name.trim(), type: accountType, color, icon: icon || '💳' };
    const parsedBalance = roundMoney(parseFloat(balanceInput) || 0);
    // Preserve concurrent balance mutations when only metadata (name/color/icon) changes.
    if (!isEditing || parsedBalance !== initialBalance) fields.balance = parsedBalance;
    onSave(fields, account?.id || null);
  };

  return (
    <BottomSheet
      theme={theme}
      title={isEditing ? 'Edit Account' : 'New Account'}
      headerIcon={icon || '💳'}
      headerIconBg={color}
      onClose={onClose}
      busy={busy}
      onSubmit={handleSubmit}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            Account Name
          </label>
          <input
            type="text"
            placeholder="e.g. UPI, Cash"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`w-full rounded-2xl px-3.5 py-2.5 text-[16px] leading-snug font-semibold focus:outline-none ${theme.input}`}
            required
          />
        </div>
        <div className="space-y-1">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            Balance
          </label>
          <input
            type="number"
            step="0.01"
            placeholder="0.00"
            value={balanceInput}
            onChange={(e) => setBalanceInput(e.target.value)}
            className={`w-full rounded-2xl px-3.5 py-2.5 text-[16px] leading-snug font-semibold tabular-nums focus:outline-none ${theme.input}`}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
          Account Type
        </label>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-2 pt-0.5">
          {typeOptions.map((option) => (
            <SelectionChip
              key={option}
              theme={theme}
              active={accountType === option}
              onClick={() => {
                playQuickChip();
                setAccountType(option);
              }}
            >
              {option}
            </SelectionChip>
          ))}
        </div>
      </div>

      <ColorSwatchPicker theme={theme} colors={ACCOUNT_COLORS} value={color} onChange={setColor} />
      <IconPicker selectedIcon={icon} onSelectIcon={setIcon} theme={theme} defaultGroup="Money" />

      <div className="flex items-center gap-2 pt-1">
        {isEditing && (
          <button
            type="button"
            onClick={() => onDelete(account.id)}
            className={`px-4 py-3 rounded-full text-xs font-display font-bold tactile-press ${
              pendingDeleteId === account.id ? theme.dangerBtn : theme.dangerSoftBtn
            }`}
          >
            {pendingDeleteId === account.id ? 'Confirm Delete' : 'Delete'}
          </button>
        )}
        <button
          type="submit"
          className={`flex-1 py-3 rounded-full text-xs font-display font-bold tactile-press ${theme.primaryBtnExpense}`}
        >
          {busy ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Account'}
        </button>
      </div>
    </BottomSheet>
  );
}

export function CategoryModal({
  theme,
  category,
  defaultType = 'expense',
  pendingDeleteId,
  busy,
  onSave,
  onDelete,
  onClose
}) {
  const isEditing = Boolean(category?.id);
  const [name, setName] = useState(category?.name || '');
  const [type, setType] = useState(category?.type || defaultType);
  const [icon, setIcon] = useState(category?.icon || '🍔');
  const [color, setColor] = useState(
    isEditing ? getCategoryAccentColor(category) : CHART_COLORS[0]
  );
  const [budgetInput, setBudgetInput] = useState(
    category?.monthly_budget ? String(category.monthly_budget) : ''
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        name: name.trim(),
        type,
        icon: icon || '🍔',
        color: color || CHART_COLORS[0],
        monthly_budget: Number(budgetInput) > 0 ? roundMoney(budgetInput) : null
      },
      category?.id || null
    );
  };

  return (
    <BottomSheet
      theme={theme}
      title={isEditing ? 'Edit Category' : 'New Category'}
      headerIcon={icon || '🍔'}
      headerIconBg={color || theme.accentHex}
      onClose={onClose}
      busy={busy}
      onSubmit={handleSubmit}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            Category Name
          </label>
          <input
            type="text"
            placeholder="e.g. Dining Out"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`w-full rounded-2xl px-3.5 py-2.5 text-[16px] leading-snug font-semibold focus:outline-none ${theme.input}`}
            required
          />
        </div>
        <div className="space-y-1">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            Monthly Limit
          </label>
          <input
            type="number"
            placeholder="No limit"
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
            className={`w-full rounded-2xl px-3.5 py-2.5 text-[16px] leading-snug font-semibold tabular-nums focus:outline-none ${theme.input}`}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
          Category Type
        </label>
        <SegmentedControl
          theme={theme}
          ariaLabel="Category type"
          soundMode="chip"
          value={type}
          onChange={setType}
          options={[
            { id: 'expense', label: '💸 Expense' },
            { id: 'income', label: '💰 Income' }
          ]}
        />
      </div>

      <ColorSwatchPicker theme={theme} colors={CHART_COLORS} value={color || CHART_COLORS[0]} onChange={setColor} />
      <IconPicker selectedIcon={icon} onSelectIcon={setIcon} theme={theme} defaultGroup="All" />

      <div className="flex items-center gap-2 pt-1">
        {isEditing && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(category.id)}
            className={`px-4 py-3 rounded-full text-xs font-display font-bold tactile-press ${
              pendingDeleteId === category.id ? theme.dangerBtn : theme.dangerSoftBtn
            }`}
          >
            {pendingDeleteId === category.id ? 'Confirm Delete' : 'Delete'}
          </button>
        )}
        <button
          type="submit"
          className={`flex-1 py-3 rounded-full text-xs font-display font-bold tactile-press ${theme.primaryBtnExpense}`}
        >
          {busy ? 'Saving…' : isEditing ? 'Update Category' : 'Save Category'}
        </button>
      </div>
    </BottomSheet>
  );
}

function deriveInitialSplitState(transaction) {
  if (!isSplitExpense(transaction)) {
    return { enabled: false, mode: 'fraction', divisor: 2, isCustomN: false, customShare: '' };
  }
  const total = Number(transaction.amount) || 0;
  const share = Number(transaction.my_share);
  if (share === 0) {
    return { enabled: true, mode: 'owed', divisor: 2, isCustomN: false, customShare: '0' };
  }
  for (let n = 2; n <= 12; n++) {
    if (roundMoney(total / n) === roundMoney(share)) {
      return { enabled: true, mode: 'fraction', divisor: n, isCustomN: n > 4, customShare: String(share) };
    }
  }
  return { enabled: true, mode: 'custom', divisor: 2, isCustomN: false, customShare: String(share) };
}

export function TransactionModal({
  theme,
  transaction,
  currencySymbol,
  wallets,
  categories,
  splitSummary,
  allTransactions = [],
  pendingDeleteId,
  busy,
  onSave,
  onRecordSettlement,
  onSelectTransaction,
  onDelete,
  onClose
}) {
  const isSettlement = isSettlementTx(transaction);
  const parentSplitTx = isSettlement
    ? allTransactions.find((item) => item.id === transaction.split_parent_id) || null
    : null;
  const existingSplitInfo =
    transaction.type === 'expense' ? splitSummary?.splitInfoById?.get(transaction.id) || null : null;
  const existingSettledAmount = existingSplitInfo?.settledAmount || 0;
  const isPendingSync = Boolean(transaction.pendingSync || String(transaction.id).startsWith('temp-'));

  const { cleanNote, tagCategoryName } = parseShortcutCategoryTag(transaction.note);
  const resolvedCategory =
    (tagCategoryName && findMatchingCategoryObj(tagCategoryName, categories)) ||
    categories.find((c) => c.id === transaction.category_id);

  const [amountInput, setAmountInput] = useState(String(transaction.amount ?? ''));
  const [dateInput, setDateInput] = useState(() => formatLocalDateInput(transaction.created_at));
  const [noteInput, setNoteInput] = useState(cleanNote || '');
  const [walletId, setWalletId] = useState(transaction.wallet_id || wallets[0]?.id || '');
  const [toWalletId, setToWalletId] = useState(transaction.to_wallet_id || wallets[1]?.id || '');
  const [categoryId, setCategoryId] = useState(resolvedCategory?.id || transaction.category_id || '');
  const [splitState, setSplitState] = useState(() => deriveInitialSplitState(transaction));
  const [showSettleBox, setShowSettleBox] = useState(false);
  const [settleWalletId, setSettleWalletId] = useState(transaction.wallet_id || wallets[0]?.id || '');
  const [settleAmount, setSettleAmount] = useState(() =>
    existingSplitInfo?.pendingOwed > 0 ? String(existingSplitInfo.pendingOwed) : ''
  );
  const [settleDate, setSettleDate] = useState(() => formatLocalDateInput(null));

  const matchingCategories = categories.filter((c) => c.type === transaction.type);
  const selectedCategoryIdx = matchingCategories.findIndex((c) => c.id === categoryId);
  const selectedCategory = selectedCategoryIdx >= 0 ? matchingCategories[selectedCategoryIdx] : null;
  const headerIcon =
    transaction.type === 'transfer'
      ? '⇄'
      : isSettlement
      ? '🤝'
      : selectedCategory?.icon || (transaction.type === 'income' ? '💰' : '💸');
  const headerIconBg =
    transaction.type === 'transfer'
      ? theme.transferHex
      : isSettlement
      ? theme.infoHex
      : transaction.type === 'income'
      ? theme.incomeHex
      : getCategoryAccentColor(selectedCategory, Math.max(0, selectedCategoryIdx));
  const modalTitle = isSettlement ? 'Edit Payback' : `Edit ${transaction.type}`;
  const parsedAmount = roundMoney(parseFloat(amountInput) || 0);

  const selectSourceAccount = (nextId) => {
    playQuickChip();
    if (transaction.type === 'transfer' && nextId === toWalletId) setToWalletId(walletId);
    setWalletId(nextId);
  };

  const swapTransferAccounts = () => {
    if (!walletId || !toWalletId || walletId === toWalletId) return;
    playQuickChip();
    const prevSource = walletId;
    setWalletId(toWalletId);
    setToWalletId(prevSource);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    let nextMyShare = null;
    if (transaction.type === 'expense' && splitState.enabled) {
      const splitResult = computeSplitShareFromPreset(parsedAmount, splitState);
      nextMyShare = splitResult.invalid ? NaN : splitResult.myShare;
    }

    onSave(transaction, {
      amount: amountInput,
      date: dateInput,
      note: noteInput,
      walletId,
      toWalletId,
      categoryId,
      myShare: nextMyShare
    });
  };

  const handleConfirmSettle = async () => {
    if (!onRecordSettlement) return;
    const saved = await onRecordSettlement(transaction, {
      amount: settleAmount,
      walletId: settleWalletId,
      date: settleDate
    });
    if (saved) setShowSettleBox(false);
  };

  return (
    <BottomSheet
      theme={theme}
      title={modalTitle}
      headerIcon={headerIcon}
      headerIconBg={headerIconBg}
      capitalizeTitle={!isSettlement}
      onClose={onClose}
      busy={busy}
      onSubmit={handleSubmit}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            Amount ({currencySymbol})
          </label>
          <input
            type="number"
            step="0.01"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className={`w-full rounded-2xl px-3.5 py-2.5 text-[16px] leading-snug font-display font-bold tabular-nums focus:outline-none ${theme.input}`}
            required
          />
        </div>
        <div className="space-y-1">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            Date
          </label>
          <input
            type="date"
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            className={`w-full rounded-2xl px-3.5 py-2.5 text-[16px] leading-snug font-semibold focus:outline-none ${theme.input}`}
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            {transaction.type === 'transfer' ? 'From Account' : isSettlement ? 'Received Into' : 'Account'}
          </label>
          {transaction.type === 'transfer' && wallets.length > 1 && (
            <button
              type="button"
              onClick={swapTransferAccounts}
              className={`text-[11px] font-display font-bold tactile-press ${theme.transferText}`}
            >
              ⇄ Swap
            </button>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-2 pt-0.5">
          {wallets.map((w, index) => (
            <SelectionChip
              key={w.id}
              theme={theme}
              active={walletId === w.id}
              accentColor={w.color || ACCOUNT_COLORS[index % ACCOUNT_COLORS.length]}
              onClick={() => selectSourceAccount(w.id)}
            >
              <span>{w.icon}</span>
              <span>{w.name}</span>
            </SelectionChip>
          ))}
        </div>
      </div>

      {isSettlement ? (
        <div className={`p-3 rounded-2xl flex items-center justify-between gap-2 text-xs ${theme.cardSubtle}`}>
          <div className="min-w-0">
            <p className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>Linked Split Expense</p>
            <p className={`font-display font-bold truncate ${theme.textPrimary}`}>
              {parentSplitTx
                ? `${parseShortcutCategoryTag(parentSplitTx.note).cleanNote || 'Split expense'} · ${currencySymbol}${Number(
                    parentSplitTx.amount || 0
                  ).toLocaleString('en-IN')}`
                : 'Original split removed'}
            </p>
          </div>
          {parentSplitTx && onSelectTransaction && (
            <button
              type="button"
              onClick={() => {
                playQuickChip();
                onSelectTransaction(parentSplitTx);
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-display font-bold shrink-0 tactile-press ${theme.pillIdle}`}
            >
              View Split
            </button>
          )}
        </div>
      ) : transaction.type === 'transfer' ? (
        <div className="space-y-1.5">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            To Account
          </label>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-2 pt-0.5">
            {wallets
              .filter((w) => w.id !== walletId)
              .map((w) => (
                <SelectionChip
                  key={w.id}
                  theme={theme}
                  active={toWalletId === w.id}
                  onClick={() => {
                    playQuickChip();
                    setToWalletId(w.id);
                  }}
                >
                  <span>→ {w.icon}</span>
                  <span>{w.name}</span>
                </SelectionChip>
              ))}
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
            Category
          </label>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-2 pt-0.5">
            <SelectionChip
              theme={theme}
              active={!selectedCategory}
              onClick={() => {
                playQuickChip();
                setCategoryId('');
              }}
            >
              Uncategorized
            </SelectionChip>
            {matchingCategories.map((c, index) => (
              <SelectionChip
                key={c.id}
                theme={theme}
                active={categoryId === c.id}
                accentColor={getCategoryAccentColor(c, index)}
                onClick={() => {
                  playQuickChip();
                  setCategoryId(c.id);
                }}
              >
                <span>{c.icon}</span>
                <span>{c.name}</span>
              </SelectionChip>
            ))}
          </div>
        </div>
      )}

      {transaction.type === 'expense' && (
        <div className={`p-3 rounded-2xl space-y-2 ${theme.cardSubtle}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
              Split &amp; Reimburse
            </span>
            <button
              type="button"
              aria-pressed={splitState.enabled}
              disabled={existingSettledAmount > 0 && splitState.enabled}
              onClick={() => {
                playQuickChip();
                setSplitState((prev) => ({ ...prev, enabled: !prev.enabled }));
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-display font-bold tactile-press ${
                splitState.enabled ? `${theme.transferBadge} border ${theme.badgeBorder}` : theme.pillIdle
              } ${existingSettledAmount > 0 && splitState.enabled ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              🤝 {splitState.enabled ? 'Split On' : 'Split'}
            </button>
          </div>

          {splitState.enabled && (
            <SplitSharePicker
              theme={theme}
              totalAmount={parsedAmount}
              currencySymbol={currencySymbol}
              splitState={splitState}
              onChange={setSplitState}
              settledFloor={existingSettledAmount}
            />
          )}

          {existingSplitInfo && (
            <div className={`pt-2 border-t border-dashed space-y-2 ${theme.divider}`}>
              <div className="flex items-center justify-between text-[11px] font-display font-bold">
                <span className={theme.textSecondary}>
                  Settled {currencySymbol}
                  {existingSplitInfo.settledAmount.toLocaleString('en-IN')} / {currencySymbol}
                  {existingSplitInfo.originalOwed.toLocaleString('en-IN')}
                </span>
                <span className={existingSplitInfo.pendingOwed > 0 ? theme.transferText : theme.incomeText}>
                  {existingSplitInfo.pendingOwed > 0
                    ? `${currencySymbol}${existingSplitInfo.pendingOwed.toLocaleString('en-IN')} pending`
                    : '✓ Settled'}
                </span>
              </div>

              <ProgressBar
                theme={theme}
                heightClass="h-2"
                fillColor={existingSplitInfo.pendingOwed > 0 ? theme.transferHex : theme.incomeHex}
                percentage={
                  existingSplitInfo.originalOwed > 0
                    ? Math.round((existingSplitInfo.settledAmount / existingSplitInfo.originalOwed) * 100)
                    : 100
                }
              />

              {existingSplitInfo.settlements.length > 0 && (
                <div className="space-y-1">
                  {existingSplitInfo.settlements.map((item) => {
                    const acct = wallets.find((w) => w.id === item.wallet_id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectTransaction?.(item)}
                        className={`w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between text-[11px] font-semibold tactile-press ${theme.listRow}`}
                      >
                        <span className={`truncate ${theme.textSecondary}`}>
                          {formatDayGroupLabel(item.created_at)} · {acct?.icon} {acct?.name || 'Account'}
                        </span>
                        <span className={`font-display font-bold tabular-nums shrink-0 ${theme.incomeText}`}>
                          +{currencySymbol}
                          {Number(item.amount || 0).toLocaleString('en-IN')} ›
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {existingSplitInfo.pendingOwed > 0 &&
                (isPendingSync ? (
                  <p className={`text-[11px] font-medium ${theme.textMuted}`}>
                    Syncing entry before recording paybacks…
                  </p>
                ) : !showSettleBox ? (
                  <button
                    type="button"
                    onClick={() => {
                      playQuickChip();
                      setSettleAmount(String(existingSplitInfo.pendingOwed));
                      setSettleWalletId(transaction.wallet_id || wallets[0]?.id || '');
                      setSettleDate(formatLocalDateInput(null));
                      setShowSettleBox(true);
                    }}
                    className={`w-full py-2 rounded-full text-xs font-display font-bold tactile-press ${theme.primaryBtnIncome}`}
                  >
                    🤝 Settle {currencySymbol}
                    {existingSplitInfo.pendingOwed.toLocaleString('en-IN')}
                  </button>
                ) : (
                  <div className={`p-2.5 rounded-2xl space-y-2 ${theme.card}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[10.5px] font-display font-bold uppercase ${theme.textMuted}`}>
                        Record Payback
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowSettleBox(false)}
                        className={`text-[11px] font-display font-bold ${theme.textMuted}`}
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1.5 pt-0.5">
                      {wallets.map((w, index) => (
                        <SelectionChip
                          key={w.id}
                          theme={theme}
                          active={settleWalletId === w.id}
                          accentColor={w.color || ACCOUNT_COLORS[index % ACCOUNT_COLORS.length]}
                          onClick={() => {
                            playQuickChip();
                            setSettleWalletId(w.id);
                          }}
                        >
                          <span>{w.icon}</span>
                          <span>{w.name}</span>
                        </SelectionChip>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={existingSplitInfo.pendingOwed}
                        aria-label="Payback amount"
                        value={settleAmount}
                        onChange={(e) => setSettleAmount(e.target.value)}
                        className={`w-full rounded-2xl px-3 py-2 text-[16px] leading-snug font-display font-bold tabular-nums focus:outline-none ${theme.input}`}
                      />
                      <input
                        type="date"
                        aria-label="Payback date"
                        value={settleDate}
                        onChange={(e) => setSettleDate(e.target.value)}
                        className={`w-full rounded-2xl px-3 py-2 text-[16px] leading-snug font-semibold focus:outline-none ${theme.input}`}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmSettle}
                      className={`w-full py-2 rounded-full text-xs font-display font-bold tactile-press ${theme.primaryBtnIncome}`}
                    >
                      Confirm +{currencySymbol}
                      {(roundMoney(parseFloat(settleAmount) || 0)).toLocaleString('en-IN')}
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      <div className="space-y-1">
        <label className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
          Note
        </label>
        <input
          type="text"
          placeholder="Optional note"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          className={`w-full rounded-2xl px-3.5 py-2.5 text-[16px] leading-snug font-semibold focus:outline-none ${theme.input}`}
        />
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onDelete(transaction.id)}
          className={`px-4 py-3 rounded-full text-xs font-display font-bold tactile-press ${
            pendingDeleteId === transaction.id ? theme.dangerBtn : theme.dangerSoftBtn
          }`}
        >
          {pendingDeleteId === transaction.id ? 'Confirm Delete' : 'Delete'}
        </button>
        <button
          type="submit"
          className={`flex-1 py-3 rounded-full text-xs font-display font-bold tactile-press ${theme.primaryBtnExpense}`}
        >
          {busy ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </BottomSheet>
  );
}
