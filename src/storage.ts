import AsyncStorage from '@react-native-async-storage/async-storage';
import { sanitizeBudgets, sanitizeExpenses, type Budgets, type Expense } from './lib/expenses';

const KEY = 'masroufi:expenses:v1';
const BUDGET_KEY = 'masroufi:budgets:v1';

export async function loadExpenses(): Promise<Expense[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? sanitizeExpenses(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export async function saveExpenses(expenses: Expense[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(expenses));
}

export async function loadBudgets(): Promise<Budgets> {
  try {
    const raw = await AsyncStorage.getItem(BUDGET_KEY);
    return raw ? sanitizeBudgets(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export async function saveBudgets(budgets: Budgets): Promise<void> {
  await AsyncStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
}
