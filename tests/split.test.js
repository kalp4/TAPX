import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnalytics,
  computeSplitShareFromPreset,
  computeSplitSummary,
  formatNoteWithSplitTag,
  getPersonalExpenseAmount,
  isSettlementTx,
  isSplitExpense,
  parseNoteTags,
  parseSplitWithTag
} from '../src/analytics.js';
import { walletChanges } from '../src/ledger.js';

const mockCategories = [
  { id: 'cat-food', name: 'Food & Drinks', type: 'expense', icon: '🍔', monthly_budget: 2000 },
  { id: 'cat-income', name: 'Income & Allowance', type: 'income', icon: '💰', monthly_budget: null }
];

const mockWallets = [
  { id: 'w-upi', name: 'UPI', balance: 5000 },
  { id: 'w-cash', name: 'Cash', balance: 1000 }
];

const resolveTxCategory = (tx) => ({
  category: mockCategories.find((c) => c.id === tx.category_id) || null,
  cleanNote: tx.note || ''
});

test('computes equal 1/2, 1/3, 1/n, owed, and custom split shares accurately', () => {
  assert.deepEqual(computeSplitShareFromPreset(1200, { enabled: true, mode: 'fraction', divisor: 2 }), {
    isSplit: true,
    myShare: 600,
    owed: 600,
    invalid: false
  });

  assert.deepEqual(computeSplitShareFromPreset(100, { enabled: true, mode: 'fraction', divisor: 3 }), {
    isSplit: true,
    myShare: 33.33,
    owed: 66.67,
    invalid: false
  });

  assert.deepEqual(computeSplitShareFromPreset(1000, { enabled: true, mode: 'fraction', divisor: 5, isCustomN: true }), {
    isSplit: true,
    myShare: 200,
    owed: 800,
    invalid: false
  });

  assert.deepEqual(computeSplitShareFromPreset(750, { enabled: true, mode: 'owed' }), {
    isSplit: true,
    myShare: 0,
    owed: 750,
    invalid: false
  });

  assert.deepEqual(computeSplitShareFromPreset(1200, { enabled: true, mode: 'custom', customShare: '400' }), {
    isSplit: true,
    myShare: 400,
    owed: 800,
    invalid: false
  });

  const invalidCustom = computeSplitShareFromPreset(1200, { enabled: true, mode: 'custom', customShare: '1200' });
  assert.equal(invalidCustom.invalid, true);
  assert.equal(invalidCustom.isSplit, false);
});

test('tracks partial and full settlements across wallets via splitSummary', () => {
  const splitTx = {
    id: 'tx-dinner',
    type: 'expense',
    wallet_id: 'w-upi',
    category_id: 'cat-food',
    amount: 1200,
    my_share: 400,
    created_at: new Date().toISOString()
  };
  const payback1 = {
    id: 'tx-settle-1',
    type: 'income',
    wallet_id: 'w-cash',
    amount: 500,
    split_parent_id: 'tx-dinner',
    created_at: new Date().toISOString()
  };
  const payback2 = {
    id: 'tx-settle-2',
    type: 'income',
    wallet_id: 'w-upi',
    amount: 300,
    split_parent_id: 'tx-dinner',
    created_at: new Date().toISOString()
  };

  assert.equal(isSplitExpense(splitTx), true);
  assert.equal(isSettlementTx(payback1), true);
  assert.equal(getPersonalExpenseAmount(splitTx), 400);

  const partialSummary = computeSplitSummary([splitTx, payback1]);
  assert.equal(partialSummary.totalPendingOwed, 300);
  assert.equal(partialSummary.pendingSplitCount, 1);
  assert.equal(partialSummary.splitInfoById.get('tx-dinner')?.isSettled, false);

  const fullSummary = computeSplitSummary([splitTx, payback1, payback2]);
  assert.equal(fullSummary.totalPendingOwed, 0);
  assert.equal(fullSummary.pendingSplitCount, 0);
  assert.equal(fullSummary.splitInfoById.get('tx-dinner')?.isSettled, true);
});

test('uses personal share in Insights and excludes settlements from income', () => {
  const nowIso = new Date().toISOString();
  const transactions = [
    {
      id: 'tx-salary',
      type: 'income',
      wallet_id: 'w-upi',
      category_id: 'cat-income',
      amount: 5000,
      created_at: nowIso
    },
    {
      id: 'tx-dinner',
      type: 'expense',
      wallet_id: 'w-upi',
      category_id: 'cat-food',
      amount: 1200,
      my_share: 400,
      note: 'Team Dinner',
      created_at: nowIso
    },
    {
      id: 'tx-reimburse-only',
      type: 'expense',
      wallet_id: 'w-upi',
      category_id: 'cat-food',
      amount: 600,
      my_share: 0,
      note: 'Office Cab',
      created_at: nowIso
    },
    {
      id: 'tx-payback',
      type: 'income',
      wallet_id: 'w-cash',
      amount: 800,
      split_parent_id: 'tx-dinner',
      note: 'Payback · Team Dinner',
      created_at: nowIso
    }
  ];

  // Wallet balance deltas still reflect actual cash leaving/entering wallets.
  assert.deepEqual(walletChanges(transactions[1]), [['w-upi', -1200]]);
  assert.deepEqual(walletChanges(transactions[3]), [['w-cash', 800]]);

  const analytics = computeAnalytics({
    transactions,
    categories: mockCategories,
    wallets: mockWallets,
    analyticsRange: 'month',
    resolveTxCategory
  });

  assert.equal(analytics.totalExpense, 400);
  assert.equal(analytics.totalIncome, 5000);
  assert.equal(analytics.totalSettledInPeriod, 800);
  assert.equal(analytics.owedCreatedInPeriod, 1400);
  assert.equal(analytics.expenseCount, 1);
  assert.equal(analytics.currentMonthCatTotals['cat-food'], 400);
  assert.equal(analytics.budgetedCategories[0]?.spent, 400);
  assert.equal(analytics.savingsRate, 92);
});

test('note tag helpers parse and format split person tags alongside shortcut category tags', () => {
  assert.deepEqual(parseSplitWithTag('Dinner [with:Alice]'), {
    cleanNote: 'Dinner',
    splitWith: 'Alice'
  });

  assert.deepEqual(parseNoteTags('Sushi [cat:Food & Drinks] [with:Bob Chen]'), {
    cleanNote: 'Sushi',
    tagCategoryName: 'Food & Drinks',
    splitWith: 'Bob Chen',
    receiveAmount: null
  });

  assert.equal(formatNoteWithSplitTag('Coffee [with:OldName]', 'Maya'), 'Coffee [with:Maya]');
  assert.equal(formatNoteWithSplitTag('Coffee [with:Maya]', ''), 'Coffee');
  assert.equal(formatNoteWithSplitTag('   ', 'Sam'), '[with:Sam]');
});

test('computeSplitSummary aggregates per-person balances and maps settlements to parent person', () => {
  const nowIso = new Date().toISOString();
  const transactions = [
    {
      id: 'tx-1',
      type: 'expense',
      wallet_id: 'w-upi',
      amount: 1000,
      my_share: 400,
      note: 'Dinner [with:Alice]',
      created_at: nowIso
    },
    {
      id: 'tx-2',
      type: 'expense',
      wallet_id: 'w-upi',
      amount: 500,
      my_share: 200,
      note: 'Cab [with:alice]',
      created_at: nowIso
    },
    {
      id: 'tx-3',
      type: 'expense',
      wallet_id: 'w-cash',
      amount: 400,
      my_share: 200,
      note: 'Movies [with:Bob]',
      created_at: nowIso
    },
    {
      id: 'tx-settle-1',
      type: 'income',
      wallet_id: 'w-upi',
      amount: 350,
      split_parent_id: 'tx-1',
      note: 'Payback · Alice · Dinner',
      created_at: nowIso
    }
  ];

  const summary = computeSplitSummary(transactions);
  assert.equal(summary.totalPendingOwed, 750);
  assert.equal(summary.splitInfoById.get('tx-1')?.splitWith, 'Alice');
  assert.equal(summary.splitInfoById.get('tx-1')?.pendingOwed, 250);
  assert.equal(summary.splitInfoById.get('tx-2')?.pendingOwed, 300);

  assert.equal(summary.personBalances.length, 2);
  const alice = summary.personBalances.find((p) => p.key === 'alice');
  const bob = summary.personBalances.find((p) => p.key === 'bob');
  assert.ok(alice && bob);
  assert.equal(alice.totalOwed, 900);
  assert.equal(alice.settledAmount, 350);
  assert.equal(alice.pendingOwed, 550);
  assert.equal(alice.pendingCount, 2);
  assert.deepEqual(alice.pendingTxIds.sort(), ['tx-1', 'tx-2']);
  assert.equal(bob.pendingOwed, 200);
  assert.ok(summary.knownSplitPeople.includes('Alice'));
  assert.ok(summary.knownSplitPeople.includes('Bob'));

  const settlement = transactions.find((tx) => tx.id === 'tx-settle-1');
  const linkedPerson = settlement?.split_parent_id
    ? summary.parentPersonByTxId.get(settlement.split_parent_id)
    : '';
  const linkedKey = typeof linkedPerson === 'string' ? linkedPerson.trim().toLowerCase() : linkedPerson?.key;
  assert.equal(linkedKey, 'alice');
});

test('computeSplitSummary keeps pending split totals isolated by source wallet currency', () => {
  const nowIso = new Date().toISOString();
  const multiWallets = [
    { id: 'w-inr', name: 'UPI', balance: 5000, currency: 'INR' },
    { id: 'w-usd', name: 'USD Card', balance: 400, currency: 'USD' }
  ];
  const txs = [
    {
      id: 'tx-inr',
      type: 'expense',
      wallet_id: 'w-inr',
      amount: 1000,
      my_share: 500,
      note: 'Lunch [with:Alex]',
      created_at: nowIso
    },
    {
      id: 'tx-usd',
      type: 'expense',
      wallet_id: 'w-usd',
      amount: 100,
      my_share: 40,
      note: 'Cab [with:Alex]',
      created_at: nowIso
    },
    {
      id: 'tx-usd-settle',
      type: 'income',
      wallet_id: 'w-usd',
      amount: 20,
      split_parent_id: 'tx-usd',
      note: 'Payback · Alex · Cab',
      created_at: nowIso
    }
  ];

  const summary = computeSplitSummary(txs, multiWallets, 'INR');
  assert.equal(summary.splitInfoById.get('tx-inr')?.currency, 'INR');
  assert.equal(summary.splitInfoById.get('tx-usd')?.currency, 'USD');
  assert.equal(summary.splitInfoById.get('tx-usd')?.pendingOwed, 40);

  const alex = summary.personBalances.find((p) => p.key === 'alex');
  assert.ok(alex);
  const alexInr = alex.pendingByCurrency.find((c) => c.currency === 'INR');
  const alexUsd = alex.pendingByCurrency.find((c) => c.currency === 'USD');
  assert.equal(alexInr?.pendingOwed, 500);
  assert.equal(alexUsd?.pendingOwed, 40);
  assert.deepEqual(alexInr?.pendingTxIds, ['tx-inr']);
  assert.deepEqual(alexUsd?.pendingTxIds, ['tx-usd']);
  assert.equal(summary.pendingByCurrency.find((c) => c.currency === 'INR')?.amount, 500);
  assert.equal(summary.pendingByCurrency.find((c) => c.currency === 'USD')?.amount, 40);
});
