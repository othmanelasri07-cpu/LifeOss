import { useMemo, useState } from 'react';
import { Eye, EyeOff, Laptop, Plane, Plus, Shield, Target, Trash2, X } from 'lucide-react';
import type { AppState, Currency, Language, SavingsGoal } from '../../types';
import type { Translations } from '../../i18n/translations';
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber';
import { formatMoney, formatMonthHeading, formatPlainNumber, formatReadableDate, fromDisplayAmount, getMonthKey, getTodayIso } from '../../utils/format';

interface FinanceScreenProps {
  state: AppState;
  t: Translations;
  lang: Language;
  onChangeCurrency: (currency: Currency) => void;
  onOpenAddTransaction: () => void;
  onOpenAddGoal: () => void;
  onTopUpGoal: (goalId: string, amountMad: number) => void;
  onDeleteTransaction: (transactionId: string) => void;
}

const CURRENCIES: Currency[] = ['MAD', 'EUR', 'USD'];

export function FinanceScreen({
  state,
  t,
  lang,
  onChangeCurrency,
  onOpenAddTransaction,
  onOpenAddGoal,
  onTopUpGoal,
  onDeleteTransaction,
}: FinanceScreenProps) {
  const currency = state.settings.currency;
  const currentMonth = getMonthKey(getTodayIso());
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [showBalance, setShowBalance] = useState(true);
  // A row leaves before the data does: it collapses and fades, then the delete
  // runs, so removing something never looks like the list blinking.
  const [exitingIds, setExitingIds] = useState<string[]>([]);
  const requestDelete = (id: string) => {
    if (exitingIds.includes(id)) return;
    setExitingIds((prev) => [...prev, id]);
    window.setTimeout(() => onDeleteTransaction(id), 190);
  };
  const [topUpTarget, setTopUpTarget] = useState<SavingsGoal | null>(null);
  const [topUpInput, setTopUpInput] = useState('200');

  const monthStart = `${selectedMonth}-01`;
  const [year, month] = selectedMonth.split('-').map(Number);
  const monthOptions = Array.from({ length: 13 }, (_, index) => {
    const date = new Date(year, month - 1 - index, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
  const nextMonthStart = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const monthTransactions = useMemo(
    () => state.transactions.filter((tx) => tx.date >= monthStart && tx.date < nextMonthStart),
    [state.transactions, monthStart, nextMonthStart],
  );
  const totalIncome = monthTransactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const totalExpenses = monthTransactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const budgetBase = state.stats.monthlyBudget;
  const remaining = budgetBase - totalExpenses;
  // The month's headline follows money in against money out; the budget line
  // underneath still reports budget usage, which is a different question.
  const hasIncome = totalIncome > 0;
  const net = totalIncome - totalExpenses;
  const inProfit = net >= 0;
  const headline = hasIncome ? net : remaining;
  const animatedRemaining = useAnimatedNumber(headline);
  const spentPct = budgetBase > 0 ? Math.min(100, (totalExpenses / budgetBase) * 100) : 0;
  const incomePct = hasIncome ? Math.min(100, (totalExpenses / totalIncome) * 100) : 0;
  const barPct = hasIncome ? incomePct : spentPct;
  const barPositive = hasIncome ? inProfit : spentPct < 90;
  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    monthTransactions.filter((tx) => tx.type === 'expense').forEach((tx) => {
      totals[tx.category] = (totals[tx.category] || 0) + tx.amount;
    });
    return totals;
  }, [monthTransactions]);

  const handleTopUp = () => {
    const amount = Number(topUpInput);
    if (!topUpTarget || !Number.isFinite(amount) || amount <= 0) return;
    onTopUpGoal(topUpTarget.id, fromDisplayAmount(amount, currency));
    setTopUpTarget(null);
    setTopUpInput('200');
  };

  const categoryLabels: Record<string, string> = {
    food: t.catFood,
    transport: t.catTransport,
    bills: t.catBills,
    shopping: t.catShopping,
    health: t.catHealth,
    income: t.catIncome,
    other: t.catOther,
  };
  const legacyArabicCategoryKeys: Record<string, string> = {
    'الطعام': 'food',
    'النقل': 'transport',
    'الفواتير': 'bills',
    'التسوق': 'shopping',
    'الصحة': 'health',
    'الدخل': 'income',
    'أخرى': 'other',
  };
  const categoryLabel = (category: string) => {
    const stableKey = legacyArabicCategoryKeys[category.trim()] || category.trim();
    return categoryLabels[stableKey] || category;
  };

  return (
    <div className="lifeos-finance-screen px-4 md:px-8 pt-5 pb-[160px] md:pb-10 space-y-5 dark:bg-slate-950">
      <header className="lifeos-finance-header flex items-start justify-between gap-3">
        <div className="text-start">
          <h1 className="text-[28px] leading-[34px] font-extrabold text-on-surface tracking-tight">{t.financeTitle}</h1>
          <label className="mt-1 inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-on-surface-muted">
            <select aria-label={t.a11ySelectMonth} value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} className="max-w-[190px] appearance-none bg-transparent outline-none">
              {monthOptions.map((value) => <option key={value} value={value}>{formatMonthHeading(value, lang)}</option>)}
            </select>
            <span aria-hidden="true">⌄</span>
          </label>
        </div>
        <div className="flex items-center gap-1 rounded-full border-2 border-border-subtle bg-white p-1 dark:bg-slate-800">
          {CURRENCIES.map((item) => (
            <button key={item} type="button" onClick={() => onChangeCurrency(item)} className={`rounded-full px-2.5 py-1.5 text-[11px] font-extrabold ${currency === item ? 'bg-feather-green-fill text-white' : 'text-on-surface-muted'}`}>{item}</button>
          ))}
          <button type="button" onClick={() => setShowBalance((visible) => !visible)} aria-label={showBalance ? t.a11yHideBalances : t.a11yShowBalances} className="p-1.5 text-on-surface-muted">
            {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <section className="lifeos-finance-overview rounded-[24px] border border-feather-green bg-feather-green-tint p-4 space-y-3 dark:bg-slate-800">
        <p className="text-[11px] font-extrabold tracking-wider text-feather-green-text">{hasIncome ? (inProfit ? t.monthProfit : t.monthLoss) : t.remainingThisMonth}</p>
        <p className={`font-heading text-[32px] leading-[38px] font-extrabold tabular-nums ${hasIncome ? (inProfit ? 'text-feather-green-text' : 'text-cardinal-red-text') : 'text-on-surface'}`} dir="ltr">{showBalance ? formatMoney(Math.round(animatedRemaining), currency) : '••••••'}</p>
        <div className="h-3 w-full overflow-hidden rounded-full border border-border-subtle bg-surface-subtle">
          <div className={`h-full rounded-full ${barPositive ? 'bg-feather-green' : 'bg-cardinal-red'}`} style={{ width: `${barPct}%` }} />
        </div>
        {hasIncome && (
          <p className="text-[12px] font-semibold text-on-surface-muted">{t.incomeSpentPct(Math.round(incomePct), formatMoney(totalIncome, currency))}</p>
        )}
        {budgetBase > 0 && (
          <p className="text-[12px] font-semibold text-on-surface-muted">{t.budgetSpentPct(Math.round(spentPct), formatMoney(budgetBase, currency))}</p>
        )}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-2xl border-2 border-border-subtle bg-white/70 p-3 dark:bg-white/5">
            <p className="text-xs font-bold text-on-surface-muted">{t.income}</p>
            <p className="mt-1 font-extrabold text-feather-green-text" dir="ltr">{showBalance ? formatMoney(totalIncome, currency) : '••••••'}</p>
          </div>
          <div className="rounded-2xl border-2 border-border-subtle bg-white/70 p-3 dark:bg-white/5">
            <p className="text-xs font-bold text-on-surface-muted">{t.expenses}</p>
            <p className="mt-1 font-extrabold text-cardinal-red-text" dir="ltr">{showBalance ? formatMoney(totalExpenses, currency) : '••••••'}</p>
          </div>
        </div>
      </section>

      <button type="button" onClick={onOpenAddTransaction} className="tactile-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[16px] border-b-4 border-feather-green-fill-edge bg-feather-green-fill px-5 py-3 text-[14px] font-extrabold text-white">
        <Plus className="h-5 w-5" />
        <span>{t.addTransaction.replace(/^\+\s*/, '')}</span>
      </button>

      <section className="lifeos-finance-panel rounded-[20px] border-2 border-border-subtle bg-white p-4 space-y-3 dark:bg-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="text-[17px] font-extrabold text-on-surface">{t.savingsGoals}</h2>
            <span className="text-xs font-bold text-on-surface-muted">{t.activeCount(state.goals.length)}</span>
          </div>
          <button type="button" onClick={onOpenAddGoal} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-feather-green-fill px-3 py-2 text-xs font-extrabold text-white"><Plus className="h-4 w-4" />{t.addGoal}</button>
        </div>
        {state.goals.length === 0 ? (
          <p className="text-sm font-medium text-on-surface-muted">{t.emptyStateDescription}</p>
        ) : (
          <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2">
            {state.goals.map((goal) => {
              const percent = Math.min(100, Math.round(goal.target > 0 ? goal.saved / goal.target * 100 : 0));
              const GoalIconComponent = goal.icon === 'laptop' ? Laptop : goal.icon === 'shield' ? Shield : goal.icon === 'plane' ? Plane : Target;
              const goalTone = goal.color === 'blue'
                ? { icon: 'bg-macaw-blue-tint text-macaw-blue-text', bar: 'bg-macaw-blue' }
                : goal.color === 'purple'
                  ? { icon: 'bg-beetle-purple-tint text-beetle-purple-text', bar: 'bg-beetle-purple' }
                  : goal.color === 'green'
                    ? { icon: 'bg-feather-green-tint text-feather-green-text', bar: 'bg-feather-green' }
                    : { icon: 'bg-bee-gold-tint text-bee-gold-text', bar: 'bg-bee-gold' };
              return (
                <article key={goal.id} className="flex w-[220px] shrink-0 snap-start flex-col gap-3 rounded-[20px] border-2 border-b-4 border-border-subtle bg-white p-4 dark:bg-slate-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-full ${goalTone.icon}`}><GoalIconComponent className="h-5 w-5" /></span>
                    <span className="rounded-full bg-bee-gold-tint px-2.5 py-1 text-xs font-extrabold tabular-nums text-bee-gold-text">{percent}%</span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-extrabold text-on-surface">{goal.title}</h3>
                    <p className="mt-1 text-xs font-semibold text-on-surface-muted tabular-nums" dir="ltr">{showBalance ? `${formatPlainNumber(goal.saved, currency)} / ${formatMoney(goal.target, currency)}` : '••••••'}</p>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div className={`h-full rounded-full ${goalTone.bar}`} style={{ width: `${percent}%` }} />
                  </div>
                  <button type="button" onClick={() => { setTopUpTarget(goal); setTopUpInput('200'); }} className="min-h-[40px] w-full rounded-full border-b-4 border-bee-gold-edge bg-bee-gold px-3 py-2 text-xs font-extrabold text-on-surface">+ {t.topUp.replace(/^\+\s*/, '')}</button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="lifeos-finance-panel rounded-[20px] border-2 border-border-subtle bg-white p-4 space-y-3 dark:bg-slate-800">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[17px] font-extrabold text-on-surface">{t.spending}</h2>
          
        </div>
        {Object.entries(categoryTotals).length === 0 ? <p className="text-sm text-on-surface-muted">{t.noTransactionsYet}</p> : Object.entries(categoryTotals).map(([category, total]) => (
          <div key={category} className="flex items-center justify-between text-sm"><span className="font-semibold text-on-surface">{categoryLabel(category)}</span><span className="font-extrabold tabular-nums text-on-surface" dir="ltr">{showBalance ? formatMoney(total, currency) : '••••••'}</span></div>
        ))}
      </section>

      <section className="lifeos-finance-panel rounded-[20px] border-2 border-border-subtle bg-white p-4 space-y-3 dark:bg-slate-800">
        <h2 className="text-[17px] font-extrabold text-on-surface">{t.recentSpending}</h2>
        {monthTransactions.length === 0 ? <p className="text-sm text-on-surface-muted">{t.noTransactionsYet}</p> : monthTransactions.map((tx) => (
          <div key={tx.id} className={`lifeos-row-exit flex items-center gap-3 border-b border-border-subtle py-2 last:border-0 ${exitingIds.includes(tx.id) ? 'is-exiting' : ''}`}>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-on-surface">{tx.note?.trim() || categoryLabel(tx.category)}</p><p className="text-xs text-on-surface-muted">{categoryLabel(tx.category)} · {formatReadableDate(tx.date, lang, false)}</p></div>
            <span className={`text-sm font-extrabold tabular-nums ${tx.type === 'income' ? 'text-feather-green-text' : 'text-cardinal-red-text'}`} dir="ltr">{showBalance ? formatMoney(tx.type === 'income' ? tx.amount : -tx.amount, currency) : '••••••'}</span>
            <button type="button" onClick={() => requestDelete(tx.id)} aria-label="Delete transaction" className="p-2 text-cardinal-red-text"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </section>

      {topUpTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={t.topUpModalTitle}>
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl dark:bg-slate-800">
            <div className="mb-4 flex items-center justify-between"><h3 className="font-extrabold text-on-surface">{t.topUpModalTitle}</h3><button type="button" onClick={() => setTopUpTarget(null)} aria-label={t.close}><X className="h-5 w-5" /></button></div>
            <p className="mb-2 text-sm font-semibold text-on-surface-muted">{topUpTarget.title}</p>
            <input type="number" min="1" value={topUpInput} onChange={(event) => setTopUpInput(event.target.value)} className="w-full rounded-xl border-2 border-border-subtle bg-white p-3 text-on-surface dark:bg-slate-900" />
            <button type="button" onClick={handleTopUp} className="mt-4 w-full rounded-xl bg-feather-green-fill p-3 font-extrabold text-white">{t.topUp}</button>
          </div>
        </div>
      )}
    </div>
  );
}
