import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { sendQueuedEntry, walletChanges, withPendingEntries, writeTransactionChange } from '../src/ledger.js';

globalThis.crypto ??= webcrypto;

// Simulated PostgREST transport preserving server rows across transient reply failures.
function createMockDatabase({ trigger = false, loseInsertReply = false, failDestination = false } = {}) {
  const balances = new Map([['cash', 100], ['bank', 20]]);
  const transactions = new Map();
  const db = {
    from(table) {
      if (table === 'wallets') {
        return {
          select: () => ({
            in: (_, ids) => ({
              data: ids.filter((id) => balances.has(id)).map((id) => ({ id, balance: balances.get(id) }))
            })
          }),
          update: ({ balance }) => ({
            eq: (_, id) => ({
              eq: (_, previous) => {
                if (id === 'bank' && failDestination) {
                  failDestination = false;
                  return { error: new Error('Connection lost') };
                }
                if (balances.get(id) === previous) balances.set(id, balance);
                return {};
              }
            })
          })
        };
      }

      assert.equal(table, 'transactions');
      return {
        upsert: (row, options) => ({
          select: () => ({
            maybeSingle: () => {
              assert.deepEqual(options, { onConflict: 'id', ignoreDuplicates: true });
              if (transactions.has(row.id)) return { data: null };
              transactions.set(row.id, row);
              if (trigger) {
                balances.set('cash', balances.get('cash') - row.amount);
                balances.set('bank', balances.get('bank') + row.amount);
              }
              if (loseInsertReply) {
                loseInsertReply = false;
                return { error: new Error('Connection lost') };
              }
              return { data: row };
            }
          })
        }),
        select: () => ({ eq: (_, id) => ({ single: () => ({ data: transactions.get(id) }) }) })
      };
    }
  };
  return { db, balances, transactions };
}

const samplePayload = {
  id: 'entry-id',
  user_id: 'owner',
  type: 'transfer',
  amount: 12.5,
  wallet_id: 'cash',
  to_wallet_id: 'bank',
  created_at: '2026-11-01T10:00:00Z'
};
const sampleDraft = { action: 'insert_tx', tempId: 'temp-local', payload: samplePayload };

for (const trigger of [false, true]) {
  test(`retries cleanly after lost insert acknowledgment (trigger=${trigger})`, async () => {
    const { db, balances, transactions } = createMockDatabase({ trigger, loseInsertReply: true });
    let stored = sampleDraft;
    const checkpoint = (next) => { stored = next; };

    await assert.rejects(sendQueuedEntry(db, stored, checkpoint), /Connection lost/);
    const confirmed = await sendQueuedEntry(db, stored, checkpoint);
    assert.equal(confirmed.id, samplePayload.id);
    assert.equal(transactions.size, 1);
    assert.deepEqual([...balances.values()], [87.5, 32.5]);
  });
}

test('completes interrupted transfer without reapplying the completed source leg', async () => {
  const { db, balances, transactions } = createMockDatabase({ failDestination: true });
  let stored = sampleDraft;
  const checkpoint = (next) => { stored = next; };

  await assert.rejects(sendQueuedEntry(db, stored, checkpoint), /Connection lost/);
  assert.deepEqual([...balances.values()], [87.5, 20]);

  // Simulate an external source-account reconciliation prior to reconnect.
  balances.set('cash', 100);
  await sendQueuedEntry(db, stored, checkpoint);
  assert.equal(transactions.size, 1);
  assert.deepEqual([...balances.values()], [100, 32.5]);
});

test('assigns a durable UUID to legacy queued entries prior to initial transmission', async () => {
  const { db, transactions } = createMockDatabase();
  const { id: _id, ...legacyPayload } = samplePayload;
  let assignedId;
  const row = await sendQueuedEntry(db, { ...sampleDraft, payload: legacyPayload }, (next) => {
    if (!assignedId) assert.equal(transactions.size, 0);
    assignedId = next.payload.id;
  });
  assert.ok(assignedId);
  assert.equal(row.id, assignedId);
});

test('overlays only pending entries absent from the server snapshot', () => {
  const wallets = [{ id: 'cash', balance: 100 }, { id: 'bank', balance: 20 }];
  const withPending = withPendingEntries(wallets, [], [sampleDraft]);
  assert.equal(withPending.transactions[0].id, sampleDraft.tempId);
  assert.deepEqual(withPending.wallets.map((w) => w.balance), [87.5, 32.5]);

  const reconciled = withPendingEntries(withPending.wallets, [samplePayload], [sampleDraft]);
  assert.deepEqual(reconciled.transactions, [samplePayload]);
  assert.deepEqual(reconciled.wallets, withPending.wallets);
});

test('preserves account balances when a transaction mutation fails', async () => {
  const { db, balances } = createMockDatabase();
  const failingMutation = () => ({ select: () => ({ single: () => ({ error: new Error('Save failed') }) }) });
  await assert.rejects(writeTransactionChange(db, new Map([['cash', -15]]), failingMutation), /Save failed/);
  assert.equal(balances.get('cash'), 100);
});

test('walletChanges credits cross-currency transfer destination using to_amount or [recv:] note tag', () => {
  assert.deepEqual(
    walletChanges({
      type: 'transfer',
      wallet_id: 'w-usd',
      to_wallet_id: 'w-inr',
      amount: 100,
      note: 'FX transfer [recv:8450]'
    }),
    [
      ['w-usd', -100],
      ['w-inr', 8450]
    ]
  );

  assert.deepEqual(
    walletChanges({
      type: 'transfer',
      wallet_id: 'w-usd',
      to_wallet_id: 'w-inr',
      amount: 100,
      to_amount: 8620,
      note: 'FX transfer [recv:8450]'
    }),
    [
      ['w-usd', -100],
      ['w-inr', 8620]
    ]
  );
});
