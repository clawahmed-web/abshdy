import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLedger, summarizeLedger, extractNextAction } from '../scripts/autonomous-engine.mjs';

test('ledger parser preserves verified, partial and open states', () => {
  const items = parseLedger([
    '1. [x] completed item',
    '2. [~] partially verified item',
    '3. [ ] not started item',
    'not a checklist row'
  ].join('\n'));
  assert.deepEqual(items.map(item => item.status), ['verified', 'partial', 'not-started']);
  assert.deepEqual(items.map(item => item.id), [1, 2, 3]);
});

test('ledger summary selects the first item not fully verified', () => {
  const summary = summarizeLedger(parseLedger('1. [x] done\n2. [~] needs review\n3. [ ] open'));
  assert.equal(summary.total, 3);
  assert.equal(summary.verified, 1);
  assert.equal(summary.partial, 1);
  assert.equal(summary.notStarted, 1);
  assert.equal(summary.next.id, 2);
});

test('empty and fully verified ledgers have no next item', () => {
  assert.equal(summarizeLedger([]).next, null);
  assert.equal(summarizeLedger(parseLedger('1. [x] done')).next, null);
});

test('next action is extracted from latest patch note without inventing one', () => {
  assert.equal(extractNextAction('# Patch\nNext: inspect the candidate and rerun checks.'), 'inspect the candidate and rerun checks.');
  assert.equal(extractNextAction('# Patch\nNo follow-up recorded.'), null);
});

test('ledger parser rejects duplicate checklist identifiers instead of double-counting progress', () => {
  assert.throws(
    () => parseLedger('1. [x] first\n1. [ ] duplicate'),
    /Duplicate checklist item ID: 1/
  );
});

test('ledger parser rejects zero and unsafe integer identifiers', () => {
  assert.throws(() => parseLedger('0. [x] zero'), /Invalid checklist item ID: 0/);
  assert.throws(
    () => parseLedger('9007199254740992. [x] unsafe'),
    /Invalid checklist item ID: 9007199254740992/
  );
});


test('ledger parser rejects checklist rows with an empty or whitespace-only title', () => {
  assert.throws(() => parseLedger('1. [ ]'), /Missing checklist item title for ID: 1/);
  assert.throws(() => parseLedger('2. [~]   '), /Missing checklist item title for ID: 2/);
});
