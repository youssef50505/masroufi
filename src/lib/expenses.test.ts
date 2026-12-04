import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAmountToPiasters, formatEGP, totalsByCategory, totalPiasters, expensesInMonth,
  shiftMonth, monthLabel, sanitizeExpenses, sortNewestFirst, todayISO, type Expense,
} from './expenses.ts';

const e = (id: string, piasters: number, category: Expense['category'], date: string): Expense => ({ id, piasters, category, note: '', date });

test('parses amounts into piasters', () => {
  assert.equal(parseAmountToPiasters('125'), 12500);
  assert.equal(parseAmountToPiasters('125.5'), 12550);
  assert.equal(parseAmountToPiasters('125.75'), 12575);
  assert.equal(parseAmountToPiasters('١٢٥'), 12500);
  assert.equal(parseAmountToPiasters('1,250.75'), 125075);
  assert.equal(parseAmountToPiasters('0.05'), 5);
  assert.equal(parseAmountToPiasters(' 10 '), 1000);
});

test('rejects bad amounts', () => {
  for (const bad of ['', 'abc', '0', '0.00', '-5', '1.234', '12a', '1,2,3']) {
    assert.equal(parseAmountToPiasters(bad), null, bad);
  }
});

test('0.1 + 0.2 style sums stay exact', () => {
  assert.equal(totalPiasters([e('1', 10, 'food', '2026-12-01'), e('2', 20, 'food', '2026-12-01')]), 30);
});

test('formats EGP', () => {
  assert.equal(formatEGP(12500), '125 ج.م');
  assert.equal(formatEGP(125075), '1,250.75 ج.م');
  assert.equal(formatEGP(5), '0.05 ج.م');
  assert.equal(formatEGP(123456789), '1,234,567.89 ج.م');
});

test('totals by category sorted with shares', () => {
  const list = [e('1', 3000, 'food', '2026-12-01'), e('2', 1000, 'bills', '2026-12-02'), e('3', 2000, 'food', '2026-12-03')];
  const t = totalsByCategory(list);
  assert.deepEqual(t.map((x) => [x.category.id, x.piasters]), [['food', 5000], ['bills', 1000]]);
  assert.ok(Math.abs(t[0].share - 5 / 6) < 1e-9);
  assert.deepEqual(totalsByCategory([]), []);
});

test('month helpers', () => {
  const list = [e('1', 100, 'food', '2026-11-30'), e('2', 100, 'food', '2026-12-01')];
  assert.equal(expensesInMonth(list, '2026-12').length, 1);
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(monthLabel('2026-12'), 'ديسمبر 2026');
  assert.equal(todayISO(new Date(2026, 11, 4)), '2026-12-04');
});

test('sorts newest first', () => {
  const s = sortNewestFirst([e('a', 1, 'food', '2026-12-01'), e('b', 1, 'food', '2026-12-03'), e('c', 1, 'food', '2026-12-02')]);
  assert.deepEqual(s.map((x) => x.id), ['b', 'c', 'a']);
});

test('sanitize drops corrupt rows', () => {
  const good = e('1', 500, 'food', '2026-12-01');
  const out = sanitizeExpenses([good, null, { id: 2 }, { ...good, id: '3', category: 'nope' }, { ...good, id: '4', piasters: -5 }, { ...good, id: '5', date: 'x' }]);
  assert.deepEqual(out, [good]);
  assert.deepEqual(sanitizeExpenses('x'), []);
});
