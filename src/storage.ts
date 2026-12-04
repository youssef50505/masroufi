import AsyncStorage from '@react-native-async-storage/async-storage';
import { sanitizeExpenses, type Expense } from './lib/expenses';

const KEY = 'masroufi:expenses:v1';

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
