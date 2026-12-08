import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAmountToPiasters, formatEGP, totalsByCategory, totalPiasters, expensesInMonth,
  shiftMonth, monthLabel, sanitizeExpenses, sortNewestFirst, todayISO, monthKey, formatDate, type Expense,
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

import { budgetStatuses, sanitizeBudgets, updateExpense } from './expenses.ts';

test('budget statuses: ok, warn at 80%, over only above budget', () => {
  const list = [e('1', 7000, 'food', '2026-12-01'), e('2', 9000, 'bills', '2026-12-01'), e('3', 12000, 'fun', '2026-12-01')];
  const s = budgetStatuses(list, { food: 10000, bills: 10000, fun: 10000, health: 5000 });
  const by = Object.fromEntries(s.map((x) => [x.category.id, x]));
  assert.equal(by.food.state, 'ok');
  assert.equal(by.bills.state, 'warn');
  assert.equal(by.fun.state, 'over');
  assert.equal(by.health.spent, 0);
  assert.equal(by.health.state, 'ok');
  assert.equal(budgetStatuses(list, {}).length, 0);
});

test('exactly at budget is warn, not over', () => {
  const s = budgetStatuses([e('1', 10000, 'food', '2026-12-01')], { food: 10000 });
  assert.equal(s[0].state, 'warn');
  assert.equal(s[0].ratio, 1);
});

test('exactly 80% is warn, just below is ok', () => {
  assert.equal(budgetStatuses([e('1', 8000, 'food', '2026-12-01')], { food: 10000 })[0].state, 'warn');
  assert.equal(budgetStatuses([e('1', 7999, 'food', '2026-12-01')], { food: 10000 })[0].state, 'ok');
});

test('sanitizeBudgets drops bad entries', () => {
  assert.deepEqual(sanitizeBudgets({ food: 5000, nope: 1, bills: -1, fun: 'x', health: 1.5 }), { food: 5000 });
  assert.deepEqual(sanitizeBudgets(null), {});
  assert.deepEqual(sanitizeBudgets([1]), {});
});

test('updateExpense replaces by id and keeps order', () => {
  const a = e('a', 100, 'food', '2026-12-01');
  const b = e('b', 200, 'food', '2026-12-02');
  const out = updateExpense([a, b], { ...a, piasters: 999, note: 'x' });
  assert.deepEqual(out.map((x) => [x.id, x.piasters]), [['a', 999], ['b', 200]]);
  assert.deepEqual(updateExpense([a, b], e('zzz', 1, 'food', '2026-12-01')), [a, b]);
});

import { demoBudgets, demoExpenses } from './demo.ts';

test('parseAmountToPiasters handles separators and rejects overflow', () => {
  assert.equal(parseAmountToPiasters('1,250.75'), 125075);
  assert.equal(parseAmountToPiasters('1,250,000'), 125000000);
  assert.equal(parseAmountToPiasters('١٢٥٫٥'), 12550);
  assert.equal(parseAmountToPiasters('999999999999999999999'), null);
  assert.equal(parseAmountToPiasters('.'), null);
});

test('formatEGP keeps paasters exact and pads the fraction', () => {
  assert.equal(formatEGP(0), '0 ج.م');
  assert.equal(formatEGP(100), '1 ج.م');
  assert.equal(formatEGP(105), '1.05 ج.م');
  assert.equal(formatEGP(-150), '-1.50 ج.م');
});

test('shiftMonth crosses years in both directions', () => {
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(shiftMonth('2026-12', 13), '2028-01');
  assert.equal(shiftMonth('2026-06', -18), '2024-12');
});

test('sanitizeBudgets drops unknown keys and bad values', () => {
  assert.deepEqual(sanitizeBudgets({ food: 1000, nope: 500, bills: -3, fun: 'x', health: 1.5 }), { food: 1000 });
  assert.deepEqual(sanitizeBudgets(null), {});
  assert.deepEqual(sanitizeBudgets([]), {});
});

test('updateExpense replaces in place and ignores unknown ids', () => {
  const list = [e('a', 100, 'food', '2026-12-01'), e('b', 200, 'bills', '2026-12-02')];
  const out = updateExpense(list, { ...list[0], piasters: 999 });
  assert.deepEqual(out.map((x) => x.piasters), [999, 200]);
  assert.equal(out[1], list[1], 'other rows keep their identity');
  assert.deepEqual(updateExpense(list, e('zz', 1, 'fun', '2026-12-03')), list);
});

test('budget status at exactly the limit is warn, above it is over', () => {
  const list = [e('1', 10000, 'food', '2026-12-01')];
  assert.equal(budgetStatuses(list, { food: 10000 })[0].state, 'warn');
  assert.equal(budgetStatuses([e('1', 10001, 'food', '2026-12-01')], { food: 10000 })[0].state, 'over');
  assert.equal(budgetStatuses(list, { food: 0 }).length, 0);
});

test('demo data stays inside the current month and is valid', () => {
  const today = new Date(2026, 11, 20);
  const rows = demoExpenses(today);
  assert.ok(rows.length >= 5);
  assert.deepEqual(sanitizeExpenses(rows), rows);
  assert.ok(rows.every((r) => monthKey(r.date) === '2026-12'));
  assert.ok(Object.keys(demoBudgets).length > 0);
});

test('formatDate renders an ISO date as dd/mm/yyyy', () => {
  assert.equal(formatDate('2026-12-08'), '08/12/2026');
  assert.equal(formatDate('2026-01-31'), '31/01/2026');
});

test('demo data stays inside the current month on the first days of a month', () => {
  for (const day of [1, 3, 6]) {
    const today = new Date(2026, 11, day);
    const rows = demoExpenses(today);
    assert.equal(rows.length, 9, `day ${day}`);
    assert.ok(rows.every((r) => monthKey(r.date) === '2026-12'), `day ${day} spilled into another month: ${rows.map((r) => r.date).join(',')}`);
    assert.ok(rows.every((r) => r.date <= `2026-12-0${day}`), `day ${day}: a sample dated in the future`);
    // the sample is supposed to show a budget that is close and one that is over
    const states = budgetStatuses(rows, demoBudgets).map((s) => s.state);
    assert.ok(states.includes('over'), `day ${day}: no over-budget category`);
    assert.ok(states.includes('warn'), `day ${day}: no near-limit category`);
  }
});

test('every Pressable is an announced button and every input has a label', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8');

  // Opening tags of `<name ...>`, brace aware so `onPress={() => x}` does not end the tag.
  const openingTags = (name: string): string[] => {
    const tags: string[] = [];
    let i = 0;
    for (;;) {
      i = source.indexOf('<' + name, i);
      if (i === -1) break;
      let depth = 0;
      let j = i + name.length + 1;
      for (; j < source.length; j++) {
        const ch = source[j];
        if (ch === '{') depth++;
        else if (ch === '}') depth--;
        else if (ch === '>' && depth === 0) break;
      }
      tags.push(source.slice(i, j + 1));
      i = j;
    }
    return tags;
  };

  const buttons = openingTags('Pressable');
  assert.ok(buttons.length >= 10, `found only ${buttons.length} Pressable tags`);
  for (const tag of buttons) {
    assert.match(tag, /accessibilityRole="button"/, `not an announced button: ${tag.slice(0, 90)}`);
    assert.match(tag, /\bfocusable\b/, `not keyboard focusable: ${tag.slice(0, 90)}`);
  }

  const inputs = openingTags('TextInput');
  assert.ok(inputs.length >= 3, `found only ${inputs.length} TextInput tags`);
  for (const tag of inputs) {
    assert.match(tag, /accessibilityLabel=/, `input without a screen-reader label: ${tag.slice(0, 90)}`);
  }
});
