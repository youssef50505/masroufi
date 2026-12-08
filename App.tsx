import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  CATEGORIES, budgetStatuses, categoryById, expensesInMonth, formatDate, formatEGP, monthKey, monthLabel, parseAmountToPiasters,
  shiftMonth, sortNewestFirst, updateExpense, todayISO, totalPiasters, totalsByCategory, type Budgets, type CategoryId, type Expense,
} from './src/lib/expenses';
import { demoBudgets, demoExpenses } from './src/lib/demo';
import { loadBudgets, loadExpenses, saveBudgets, saveExpenses } from './src/storage';

const theme = { bg: '#eef2f5', card: '#ffffff', ink: '#14212b', muted: '#64748b', accent: '#0f766e', accentDark: '#0b5a54', line: '#d7dee6', danger: '#b42318', warn: '#c2740c' };

export default function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [ready, setReady] = useState(false);
  const [month, setMonth] = useState(monthKey(todayISO()));
  const [budgets, setBudgets] = useState<Budgets>({});
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);

  useEffect(() => {
    Promise.all([loadExpenses(), loadBudgets()]).then(([list, b]) => { setExpenses(list); setBudgets(b); setReady(true); });
  }, []);

  const update = useCallback((next: Expense[]) => {
    setExpenses(next);
    saveExpenses(next).catch(() => { /* storage full or unavailable: keep the in-memory list */ });
  }, []);

  const updateBudgets = useCallback((next: Budgets) => {
    setBudgets(next);
    saveBudgets(next).catch(() => { /* storage full or unavailable: keep the in-memory budgets */ });
  }, []);

  const monthList = useMemo(() => sortNewestFirst(expensesInMonth(expenses, month)), [expenses, month]);
  const total = totalPiasters(monthList);
  const byCategory = useMemo(() => totalsByCategory(monthList), [monthList]);
  const statuses = useMemo(() => budgetStatuses(monthList, budgets), [monthList, budgets]);

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.title}>مصروفي</Text>
        <Text style={styles.subtitle}>تابع مصاريفك الشهرية بالجنيه المصري</Text>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.monthRow}>
          <Pressable accessibilityRole="button" focusable accessibilityLabel="الشهر السابق" onPress={() => setMonth(shiftMonth(month, -1))} style={styles.arrow}>
            <Text style={styles.arrowText}>›</Text>
          </Pressable>
          <Text style={styles.monthText}>{monthLabel(month)}</Text>
          <Pressable accessibilityRole="button" focusable accessibilityLabel="الشهر التالي" onPress={() => setMonth(shiftMonth(month, 1))} style={styles.arrow}>
            <Text style={styles.arrowText}>‹</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>إجمالي المصروفات</Text>
          <Text style={styles.total}>{formatEGP(total)}</Text>
          <View style={styles.bar}>
            {byCategory.map((c) => (
              <View key={c.category.id} style={{ flex: Math.max(c.share, 0.02), backgroundColor: c.category.color }} />
            ))}
          </View>
          {byCategory.map((c) => (
            <View key={c.category.id} style={styles.catRow}>
              <View style={[styles.dot, { backgroundColor: c.category.color }]} />
              <Text style={styles.catName}>{c.category.label}</Text>
              <Text style={styles.catPct}>{Math.round(c.share * 100)}%</Text>
              <Text style={styles.catAmount}>{formatEGP(c.piasters)}</Text>
            </View>
          ))}
          {byCategory.length === 0 && <Text style={styles.muted}>لا توجد مصروفات في هذا الشهر</Text>}
        </View>

        <View style={[styles.card, { marginTop: 12 }]}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>الميزانية الشهرية</Text>
            <Pressable accessibilityRole="button" focusable accessibilityLabel="تعديل الميزانية" onPress={() => setBudgetOpen(true)}>
              <Text style={styles.link}>تعديل</Text>
            </Pressable>
          </View>
          {statuses.length === 0 && <Text style={styles.muted}>حدد ميزانية لكل تصنيف لتصلك تنبيهات عند الاقتراب من الحد.</Text>}
          {statuses.map((b) => {
            const color = b.state === 'over' ? theme.danger : b.state === 'warn' ? theme.warn : theme.accent;
            return (
              <View key={b.category.id} style={styles.budgetRow}>
                <View style={styles.rowBetween}>
                  <Text style={styles.catName}>{b.category.label}</Text>
                  <Text style={[styles.budgetNums, b.state !== 'ok' && { color }]}>
                    {formatEGP(b.spent)} من {formatEGP(b.budget)}
                  </Text>
                </View>
                <View style={styles.track}>
                  <View style={{ width: `${Math.min(b.ratio, 1) * 100}%`, backgroundColor: color, height: 8, borderRadius: 4 }} />
                </View>
                {b.state === 'over' && <Text style={[styles.budgetNote, { color }]}>تجاوزت الميزانية بمقدار {formatEGP(b.spent - b.budget)}</Text>}
                {b.state === 'warn' && <Text style={[styles.budgetNote, { color }]}>اقتربت من حد الميزانية</Text>}
              </View>
            );
          })}
        </View>

        <Text style={styles.section}>العمليات</Text>
        {monthList.map((e) => (
          <View key={e.id} style={styles.item}>
            <Pressable
              accessibilityRole="button"
              focusable
              accessibilityLabel={`تعديل ${e.note || categoryById(e.category).label}`}
              onPress={() => setEditing(e)}
              style={styles.itemMain}>
              <View style={[styles.dot, { backgroundColor: categoryById(e.category).color }]} />
              <View style={styles.itemText}>
                <Text style={styles.itemNote}>{e.note || categoryById(e.category).label}</Text>
                <Text style={styles.itemMeta}>{categoryById(e.category).label} · {formatDate(e.date)}</Text>
              </View>
              <Text style={styles.itemAmount}>{formatEGP(e.piasters)}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              focusable
              accessibilityLabel={`حذف ${e.note || categoryById(e.category).label}`}
              onPress={() => update(expenses.filter((x) => x.id !== e.id))}
              style={styles.del}>
              <Text style={styles.delText}>حذف</Text>
            </Pressable>
          </View>
        ))}
        {ready && expenses.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.muted}>لم تسجل أي مصروف بعد. اضغط + لإضافة أول مصروف.</Text>
            <Pressable accessibilityRole="button" focusable style={styles.secondary} onPress={() => { update(demoExpenses()); updateBudgets({ ...demoBudgets }); }}>
              <Text style={styles.secondaryText}>جرّب ببيانات تجريبية</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <Pressable accessibilityRole="button" focusable accessibilityLabel="إضافة مصروف" style={styles.fab} onPress={() => setEditing('new')}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      {editing && (
        <AddSheet
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={(e) => {
            update(editing === 'new' ? [...expenses, e] : updateExpense(expenses, e));
            setMonth(monthKey(e.date));
            setEditing(null);
          }}
        />
      )}
      {budgetOpen && (
        <BudgetSheet budgets={budgets} onClose={() => setBudgetOpen(false)} onSave={(b) => { updateBudgets(b); setBudgetOpen(false); }} />
      )}
    </SafeAreaView>
  );
}

function AddSheet({ initial, onClose, onSave }: { initial: Expense | null; onClose: () => void; onSave: (e: Expense) => void }) {
  const [amount, setAmount] = useState(initial ? piastersToInput(initial.piasters) : '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [category, setCategory] = useState<CategoryId>(initial?.category ?? 'food');
  const piasters = parseAmountToPiasters(amount);
  const invalid = amount.length > 0 && piasters === null;

  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        <Text style={styles.sheetTitle}>{initial ? 'تعديل المصروف' : 'مصروف جديد'}</Text>
        <Text style={styles.label}>المبلغ (ج.م)</Text>
        <TextInput
          style={[styles.input, invalid && { borderColor: theme.danger }]}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
          accessibilityLabel="المبلغ بالجنيه"
          autoFocus
        />
        {invalid && <Text style={styles.error}>اكتب مبلغاً صحيحاً، مثل 125.50</Text>}
        <Text style={styles.label}>التصنيف</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              focusable
              accessibilityState={{ selected: category === c.id }}
              accessibilityLabel={c.label}
              onPress={() => setCategory(c.id)}
              style={[styles.chip, category === c.id && { backgroundColor: c.color }]}>
              <Text style={[styles.chipText, category === c.id && { color: '#fff' }]}>{c.label}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.label}>ملاحظة (اختياري)</Text>
        <TextInput style={styles.input} value={note} onChangeText={setNote} placeholder="مثال: غداء" accessibilityLabel="ملاحظة" />
        <View style={styles.sheetActions}>
          <Pressable
            accessibilityRole="button"
            focusable
            accessibilityState={{ disabled: piasters === null }}
            style={[styles.primary, piasters === null && styles.disabled]}
            disabled={piasters === null}
            onPress={() => piasters !== null && onSave({ id: initial?.id ?? newExpenseId(), piasters, category, note: note.trim(), date: initial?.date ?? todayISO() })}>
            <Text style={styles.primaryText}>حفظ</Text>
          </Pressable>
          <Pressable accessibilityRole="button" focusable accessibilityLabel="إلغاء" style={styles.secondary} onPress={onClose}>
            <Text style={styles.secondaryText}>إلغاء</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

let idCounter = 0;
/** Unique id for a new expense. Date.now() alone can repeat when two saves land in the same millisecond. */
function newExpenseId(): string {
  idCounter += 1;
  return `${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function piastersToInput(p: number): string {
  const pounds = Math.floor(p / 100);
  const frac = p % 100;
  return frac ? `${pounds}.${String(frac).padStart(2, '0')}` : String(pounds);
}

function BudgetSheet({ budgets, onClose, onSave }: { budgets: Budgets; onClose: () => void; onSave: (b: Budgets) => void }) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(CATEGORIES.map((c) => [c.id, budgets[c.id] ? piastersToInput(budgets[c.id] as number) : ''])),
  );
  const parsed = CATEGORIES.map((c) => ({ id: c.id, text: values[c.id], p: values[c.id] ? parseAmountToPiasters(values[c.id]) : null }));
  const anyInvalid = parsed.some((x) => x.text && x.p === null);
  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        <Text style={styles.sheetTitle}>الميزانية الشهرية</Text>
        <Text style={styles.label}>اتركه فارغاً لعدم تحديد ميزانية للتصنيف</Text>
        {CATEGORIES.map((c) => {
          const x = parsed.find((p) => p.id === c.id)!;
          return (
            <View key={c.id} style={styles.budgetEdit}>
              <View style={[styles.dot, { backgroundColor: c.color }]} />
              <Text style={styles.budgetEditName}>{c.label}</Text>
              <TextInput
                style={[styles.smallInput, x.text && x.p === null ? { borderColor: theme.danger } : null]}
                value={values[c.id]}
                onChangeText={(t) => setValues({ ...values, [c.id]: t })}
                keyboardType="decimal-pad"
                placeholder="بدون"
                accessibilityLabel={`ميزانية ${c.label}`}
              />
            </View>
          );
        })}
        {anyInvalid && <Text style={styles.error}>تأكد أن كل المبالغ أرقام صحيحة</Text>}
        <View style={styles.sheetActions}>
          <Pressable
            accessibilityRole="button"
            focusable
            accessibilityState={{ disabled: anyInvalid }}
            style={[styles.primary, anyInvalid && styles.disabled]}
            disabled={anyInvalid}
            onPress={() => {
              const out: Budgets = {};
              for (const x of parsed) if (x.p) out[x.id] = x.p;
              onSave(out);
            }}>
            <Text style={styles.primaryText}>حفظ</Text>
          </Pressable>
          <Pressable accessibilityRole="button" focusable style={styles.secondary} onPress={onClose}>
            <Text style={styles.secondaryText}>إلغاء</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg, direction: 'rtl' },
  header: { backgroundColor: theme.accent, paddingHorizontal: 20, paddingTop: 36, paddingBottom: 18 },
  title: { color: '#fff', fontSize: 26, fontWeight: '700', textAlign: 'right' },
  subtitle: { color: '#d5efec', fontSize: 14, marginTop: 2, textAlign: 'right' },
  body: { padding: 16, paddingBottom: 130 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  monthText: { fontSize: 18, fontWeight: '600', color: theme.ink },
  arrow: { width: 40, height: 40, borderRadius: 20, backgroundColor: theme.card, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 24, color: theme.accent, marginTop: -3 },
  card: { backgroundColor: theme.card, borderRadius: 14, padding: 16 },
  label: { color: theme.muted, fontSize: 13, marginBottom: 6, textAlign: 'right' },
  total: { fontSize: 32, fontWeight: '700', color: theme.ink, textAlign: 'right' },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', marginVertical: 14, backgroundColor: theme.line },
  catRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  dot: { width: 10, height: 10, borderRadius: 5, marginHorizontal: 8 },
  catName: { flex: 1, color: theme.ink, fontSize: 15, textAlign: 'right' },
  catPct: { color: theme.muted, width: 44, textAlign: 'center' },
  catAmount: { color: theme.ink, fontWeight: '600', minWidth: 90, textAlign: 'left' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: theme.ink },
  link: { color: theme.accent, fontWeight: '600', fontSize: 14 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  budgetRow: { marginTop: 14 },
  budgetNums: { color: theme.muted, fontSize: 13 },
  track: { height: 8, borderRadius: 4, backgroundColor: theme.line, marginTop: 6, overflow: 'hidden' },
  budgetNote: { fontSize: 12, marginTop: 4, textAlign: 'right' },
  budgetEdit: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  budgetEditName: { flex: 1, fontSize: 15, color: theme.ink, textAlign: 'right' },
  smallInput: { width: 120, borderWidth: 2, borderColor: theme.line, borderRadius: 10, padding: 7, fontSize: 16, textAlign: 'right', color: theme.ink },
  section: { fontSize: 15, fontWeight: '600', color: theme.muted, marginTop: 20, marginBottom: 8, textAlign: 'right' },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.card, borderRadius: 12, padding: 12, marginBottom: 8 },
  itemMain: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  itemText: { flex: 1 },
  itemNote: { fontSize: 15, color: theme.ink, textAlign: 'right' },
  itemMeta: { fontSize: 12, color: theme.muted, marginTop: 2, textAlign: 'right' },
  itemAmount: { fontWeight: '700', color: theme.ink, marginHorizontal: 8 },
  del: { paddingHorizontal: 8, paddingVertical: 4 },
  delText: { color: theme.danger, fontSize: 13 },
  muted: { color: theme.muted, textAlign: 'right', marginTop: 6 },
  empty: { alignItems: 'center', paddingVertical: 24, gap: 12 },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: theme.accent, alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  fabText: { color: '#fff', fontSize: 34, marginTop: -3 },
  overlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(20,33,43,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: theme.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 28 },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: theme.ink, marginBottom: 14, textAlign: 'right' },
  input: { borderWidth: 2, borderColor: theme.line, borderRadius: 10, padding: 10, fontSize: 18, marginBottom: 12, textAlign: 'right', color: theme.ink },
  error: { color: theme.danger, marginTop: -6, marginBottom: 10, textAlign: 'right' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: '#e6eef2' },
  chipText: { color: theme.ink, fontSize: 14 },
  sheetActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  primary: { flex: 1, backgroundColor: theme.accent, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  disabled: { backgroundColor: '#a9bcba' },
  secondary: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 10, backgroundColor: '#e6f2f1', alignItems: 'center' },
  secondaryText: { color: theme.accentDark, fontSize: 15, fontWeight: '600' },
});
