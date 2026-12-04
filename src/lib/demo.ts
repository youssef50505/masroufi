import { type Expense, type CategoryId } from './expenses';

/** Sample data so a new user can see the app working. Dates are relative to `today`. */
export function demoExpenses(today: Date = new Date()): Expense[] {
  const rows: Array<[number, CategoryId, string, number]> = [
    [4500, 'food', 'غداء مع الأصدقاء', 0],
    [1200, 'transport', 'مترو الأنفاق', 0],
    [85000, 'bills', 'فاتورة الكهرباء', 1],
    [32050, 'health', 'صيدلية', 2],
    [64900, 'shopping', 'ملابس', 3],
    [2500, 'food', 'قهوة', 3],
    [18000, 'fun', 'سينما', 4],
    [9000, 'transport', 'أوبر', 5],
    [12500, 'food', 'سوبر ماركت', 6],
  ];
  return rows.map(([piasters, category, note, daysAgo], i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo);
    const p = (n: number) => String(n).padStart(2, '0');
    return { id: `demo-${i}`, piasters, category, note, date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` };
  });
}

/** Sample budgets matching the demo expenses: one near the limit, one over. */
export const demoBudgets = { food: 20000, bills: 100000, shopping: 60000, health: 50000 } as const;
