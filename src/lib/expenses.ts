export type CategoryId = 'food' | 'transport' | 'bills' | 'health' | 'shopping' | 'fun' | 'other';

export interface Category {
  id: CategoryId;
  label: string;
  color: string;
}

export interface Expense {
  id: string;
  /** Amount in piasters (integer) to avoid floating point errors. */
  piasters: number;
  category: CategoryId;
  note: string;
  /** ISO date, yyyy-mm-dd */
  date: string;
}

export const CATEGORIES: Category[] = [
  { id: 'food', label: 'أكل وشرب', color: '#e07a1f' },
  { id: 'transport', label: 'مواصلات', color: '#2b7bb9' },
  { id: 'bills', label: 'فواتير', color: '#7a5cc7' },
  { id: 'health', label: 'صحة', color: '#d1435b' },
  { id: 'shopping', label: 'تسوق', color: '#0f9d8a' },
  { id: 'fun', label: 'ترفيه', color: '#c9a21c' },
  { id: 'other', label: 'أخرى', color: '#6b7a89' },
];

export function categoryById(id: CategoryId): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Parse user text such as "125.5", "١٢٥,٥" or "1,250" into piasters. Returns null when invalid or not positive. */
export function parseAmountToPiasters(input: string): number | null {
  const text = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/٬/g, '');
  const m = /^(\d{1,3}(?:,\d{3})+|\d+)(?:[.,](\d{1,2}))?$/.exec(text);
  if (!m) return null;
  const pounds = Number(m[1].replace(/,/g, ''));
  const frac = Number((m[2] ?? '0').padEnd(2, '0'));
  const total = pounds * 100 + frac;
  if (!Number.isSafeInteger(total) || total <= 0) return null;
  return total;
}

/** "1,250.75 ج.م" style text from piasters. */
export function formatEGP(piasters: number): string {
  const sign = piasters < 0 ? '-' : '';
  const abs = Math.abs(piasters);
  const pounds = Math.floor(abs / 100);
  const frac = abs % 100;
  const poundsText = String(pounds).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${poundsText}${frac ? '.' + String(frac).padStart(2, '0') : ''} ج.م`;
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function expensesInMonth(expenses: Expense[], month: string): Expense[] {
  return expenses.filter((e) => monthKey(e.date) === month);
}

export function totalPiasters(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.piasters, 0);
}

export interface CategoryTotal {
  category: Category;
  piasters: number;
  share: number; // 0..1
}

/** Totals per category, largest first, only categories with spending. */
export function totalsByCategory(expenses: Expense[]): CategoryTotal[] {
  const total = totalPiasters(expenses);
  const map = new Map<CategoryId, number>();
  for (const e of expenses) map.set(e.category, (map.get(e.category) ?? 0) + e.piasters);
  return [...map.entries()]
    .map(([id, piasters]) => ({ category: categoryById(id), piasters, share: total ? piasters / total : 0 }))
    .sort((a, b) => b.piasters - a.piasters);
}

export function sortNewestFirst(expenses: Expense[]): Expense[] {
  return [...expenses].sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : b.date.localeCompare(a.date)));
}

const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export function monthLabel(month: string): string {
  const [y, m] = month.split('-');
  return `${MONTHS_AR[Number(m) - 1]} ${y}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`;
}

/** dd/mm/yyyy for display, so the right-to-left layout cannot reorder an ISO date. */
export function formatDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

export function todayISO(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** Validate data read from storage so a corrupt file cannot crash the app. */
export function sanitizeExpenses(raw: unknown): Expense[] {
  if (!Array.isArray(raw)) return [];
  const ids = new Set(CATEGORIES.map((c) => c.id));
  const out: Expense[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const e = r as Record<string, unknown>;
    if (
      typeof e.id === 'string' &&
      typeof e.piasters === 'number' &&
      Number.isSafeInteger(e.piasters) &&
      e.piasters > 0 &&
      typeof e.category === 'string' &&
      ids.has(e.category as CategoryId) &&
      typeof e.note === 'string' &&
      typeof e.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(e.date)
    ) {
      out.push({ id: e.id, piasters: e.piasters, category: e.category as CategoryId, note: e.note, date: e.date });
    }
  }
  return out;
}

// ---- Budgets ----

/** Monthly budget per category, in piasters. A missing key means no budget. */
export type Budgets = Partial<Record<CategoryId, number>>;

export type BudgetState = 'ok' | 'warn' | 'over';

export interface BudgetStatus {
  category: Category;
  budget: number;
  spent: number;
  /** spent / budget, can exceed 1 */
  ratio: number;
  state: BudgetState;
}

export const WARN_RATIO = 0.8;

/** Status for every category that has a budget. Over means spent is greater than the budget. */
export function budgetStatuses(expenses: Expense[], budgets: Budgets): BudgetStatus[] {
  const spentBy = new Map<CategoryId, number>();
  for (const e of expenses) spentBy.set(e.category, (spentBy.get(e.category) ?? 0) + e.piasters);
  const out: BudgetStatus[] = [];
  for (const c of CATEGORIES) {
    const budget = budgets[c.id];
    if (!budget || budget <= 0) continue;
    const spent = spentBy.get(c.id) ?? 0;
    const ratio = spent / budget;
    const state: BudgetState = spent > budget ? 'over' : ratio >= WARN_RATIO ? 'warn' : 'ok';
    out.push({ category: c, budget, spent, ratio, state });
  }
  return out;
}

export function sanitizeBudgets(raw: unknown): Budgets {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const ids = new Set<string>(CATEGORIES.map((c) => c.id));
  const out: Budgets = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (ids.has(k) && typeof v === 'number' && Number.isSafeInteger(v) && v > 0) out[k as CategoryId] = v;
  }
  return out;
}

/** Replace the expense with the same id, keeping its position. Unknown ids leave the list unchanged. */
export function updateExpense(expenses: Expense[], updated: Expense): Expense[] {
  return expenses.map((e) => (e.id === updated.id ? updated : e));
}
