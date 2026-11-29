import { roundMoney } from './analytics.js';

export function newEntryId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function walletChanges(transaction) {
  const amount = Number(transaction.amount);
  const deltas = [[transaction.wallet_id, transaction.type === 'income' ? amount : -amount]];
  if (transaction.type === 'transfer' && transaction.to_wallet_id) {
    deltas.push([transaction.to_wallet_id, amount]);
  }
  return deltas.filter(([accountId]) => accountId);
}

export function applyChanges(wallets, deltas) {
  return wallets.map((wallet) => {
    const delta = deltas.get(wallet.id);
    return delta ? { ...wallet, balance: roundMoney(Number(wallet.balance) + delta) } : wallet;
  });
}

export function withPendingEntries(wallets, transactions, queue) {
  const persistedIds = new Set(transactions.map((transaction) => transaction.id));
  const pendingItems = queue.filter((item) => !persistedIds.has(item.payload.id));
  const pendingDeltas = new Map();

  for (const { payload } of pendingItems) {
    for (const [accountId, delta] of walletChanges(payload)) {
      pendingDeltas.set(accountId, (pendingDeltas.get(accountId) || 0) + delta);
    }
  }

  return {
    wallets: applyChanges(wallets, pendingDeltas),
    transactions: [
      ...transactions,
      ...pendingItems.map(({ tempId, payload }) => ({ ...payload, id: tempId, pendingSync: true }))
    ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  };
}

async function readBalances(db, deltas) {
  const accountIds = [...deltas].map(([accountId]) => accountId);
  if (!accountIds.length) return {};

  const { data, error } = await db.from('wallets').select('id,balance').in('id', accountIds);
  if (error) throw error;
  if (data.length !== accountIds.length) {
    throw new Error('An account referenced by this transaction is no longer available.');
  }
  return Object.fromEntries(data.map((account) => [account.id, account.balance]));
}

async function commitBalanceUpdates(db, balancesBefore, deltas, onAccountApplied) {
  for (const [accountId, delta] of deltas) {
    const previousBalance = balancesBefore[accountId];
    const query = db
      .from('wallets')
      .update({ balance: roundMoney(Number(previousBalance) + delta) })
      .eq('id', accountId);
    const result = await (previousBalance == null
      ? query.is('balance', null)
      : query.eq('balance', previousBalance));
    if (result.error) throw result.error;
    onAccountApplied?.(accountId);
  }
}

export async function writeTransactionChange(db, changes, executeMutation) {
  const nonZeroDeltas = [...changes].filter(([, delta]) => delta);
  const balancesBefore = await readBalances(db, nonZeroDeltas);
  const { error } = await executeMutation().select('id').single();
  if (error) throw error;

  try {
    await commitBalanceUpdates(db, balancesBefore, nonZeroDeltas);
    return true;
  } catch {
    return false;
  }
}

// Supports schemas both with and without an insert balance trigger by persisting
// pre-insert balances alongside the queued UUID so retries finish pending transfer legs safely.
export async function sendQueuedEntry(db, entry, checkpoint) {
  const payload = { ...entry.payload, id: entry.payload.id || newEntryId() };
  const deltas = walletChanges(payload);
  let balancesBefore = entry.balancesBefore;

  if (!balancesBefore) {
    balancesBefore = await readBalances(db, deltas);
    checkpoint({ ...entry, payload, balancesBefore });
  }

  const { data: insertedRow, error } = await db
    .from('transactions')
    .upsert(payload, { onConflict: 'id', ignoreDuplicates: true })
    .select()
    .maybeSingle();

  if (error) {
    // Clear pre-insert balance snapshots only on explicit SQLSTATE rejections; preserve on transient transport loss.
    if (/^[0-9A-Z]{5}$/.test(error.code || '')) {
      checkpoint({ ...entry, payload, balancesBefore: null });
    }
    throw error;
  }

  let persistedRow = insertedRow;
  if (!persistedRow) {
    const existing = await db.from('transactions').select('*').eq('id', payload.id).single();
    if (existing.error) throw existing.error;
    persistedRow = existing.data;
  }

  let appliedAccounts = entry.appliedWallets || [];
  const remainingDeltas = deltas.filter(([accountId]) => !appliedAccounts.includes(accountId));
  await commitBalanceUpdates(db, balancesBefore, remainingDeltas, (accountId) => {
    appliedAccounts = [...appliedAccounts, accountId];
    checkpoint({ ...entry, payload, balancesBefore, appliedWallets: appliedAccounts });
  });

  return persistedRow;
}
