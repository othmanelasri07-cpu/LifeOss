import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { AppState, Currency, Language, SavingsGoal, TransactionCategory } from '../../types';
import type { Translations } from '../../i18n/translations';
import {
  formatMoney,
  formatMonthHeading,
  formatShortDateLabel,
  fromDisplayAmount,
  getMonthKey,
  getTodayIso,
} from '../../utils/format';
import { getCategoryMeta, GoalIconView } from '../TactileUI';

interface FinanceScreenProps {
  state: AppState;
  t: Translations;
  lang: Language;
  onChangeCurrency: (c: Currency) => void;
  onOpenAddTransaction: () => void;
  onTopUpGoal: (goalId: string, amountMad: number) => void;
  onDeleteTransaction: (txId: string) => void;
}

const CURRENCIES: Currency[] = ['MAD', 'EUR', 'USD'];
const SPEND_CATS: TransactionCategory[] = ['food', 'transport', 'bills', 'shopping', 'health', 'other'];

export function FinanceScreen({
  state,
  t,
  lang,
  onChangeCurrency,
  onOpenAddTransaction,
  onTopUpGoal,
  onDeleteTransaction,
}: FinanceScreenProps) {
  const { currency } = state.settings;
  const currentMonth = getMonthKey(getTodayIso());
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [topUpTarget, setTopUpTarget] = useState<SavingsGoal | null>(null);
  const [topUpInput, setTopUpInput] = useState('200');
  const [showBalance, setShowBalance] = useState<boolean>(true);

  // Derived state
  const today = getTodayIso();
  const monthKey = selectedMonth || currentMonth;
  const daysInMonth = new Date(
    monthKey.slice(0, 4), parseInt(monthKey.slice(5, 7), 10) - 1, 0
  ).getDate();
  const firstDayOfMonth = new Date(
    monthKey.slice(0, 4), parseInt(monthKey.slice(5, 7), 10) - 1, 1
  ).toISOString().slice(0, 10);

  const txs = state.transactions.filter(
    (tx) => tx.date >= firstDayOfMonth && tx.date < new Date(
      monthKey.slice(0, 4), parseInt(monthKey.slice(5, 7), 10), 0
    ).toISOString().slice(0, 10)
  );

  const totalIncome = txs
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpenses = txs
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const remaining = totalIncome - totalExpenses;

  // Savings goals
  const savingsGoals = state.savingsGoals || [];

  // Category totals
  const categoryTotals = useMemo(() => {
    const sums: Record<TransactionCategory, number> = {
      food: 0,
      transport: 0,
      bills: 0,
      shopping: 0,
      health: 0,
      other: 0,
    };
    txs.forEach((tx) => {
      if (tx.category && sums[tx.category] !== undefined) {
        sums[tx.category] += tx.amount;
      }
    });
    return sums;
  }, [txs]);

  const spentPct = totalIncome > 0 ? (totalExpenses / totalIncome) * 100 : 0;

  // Lock body scroll when top-up modal is open
  useEffect(() => {
    if (topUpTarget) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [topUpTarget]);

  return (
    <div className="px-4 md:px-8 pt-5 pb-32 md:pb-10 space-y-5 dark:bg-slate-950">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="text-start">
          <h1 className="text-[28px] leading-[34px] font-extrabold text-on-surface dark:text-on-surface tracking-tight">
            {t.financeTitle}
          </h1>
          <button
            type="button"
            onClick={handleCycleMonth}
            className="flex items-center gap-1 text-[14px] font-semibold text-on-surface-muted mt-0.5 dark:text-on-surface-muted"
          >
            <span>{formatMonthHeading(selectedMonth, lang)}</span>
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center rounded-full border-2 border-border-subtle bg-white/50 p-0.5 shrink-0 dark:bg-white/50 dark:border-border-subtle">
          {CURRENCIES.map((c) => {
            const active = currency === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => onChangeCurrency(c)}
                className={`rounded-full px-2.5 py-1.5 text-[11px] font-extrabold min-h-[34px] transition-colors ${active ? 'bg-feather-green text-white' : 'text-on-surface-muted/80'}`}
              >
                {c}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowBalance((v) => !v)}
            className="liquid-glass-interactive rounded-full p-1.5 hover:bg-surface-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-feather-green focus-visible:ring-offset-2 dark:focus-visible:ring-feather-green"
            aria-label={showBalance ? 'Hide balances' : 'Show balances'}
          >
            {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Top 2-Col Grid on Desktop: Budget Overview + Spending by Category */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        <div className="space-y-4">
          {/* Hero Budget Card */}
          <div className="rounded-[24px] border-2 border-b-[4px] border-feather-green bg-white p-4 space-y-3.5 text-start dark:bg-slate-800">
            <div>
              <p className="text-[11px] font-extrabold tracking-wider text-feather-green-text">
                {t.remainingThisMonth}
              </p>
              <p className="text-[32px] leading-[38px] font-extrabold text-on-surface dark:text-on-surface tabular-nums mt-0.5" dir="ltr">
                {showBalance ? formatMoney(remaining, currency) : '••••••'}
              </p>
            </div>
            <div className="h-3 w-full rounded-full bg-surface-subtle border border-border-subtle mt-2.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${spentPct >= 90 ? 'bg-cardinal-red' : 'bg-feather-green'}`}
                style={{ width: `${spentPct}%` }}
              />
            </div>
            <p className="text-[12px] font-semibold text-on-surface-muted mt-1.5 tabular-nums">
              {t.budgetSpentPct(spentPct, formatMoney(budgetBase, currency))}
            </p>
          </div>

          {/* Income Section */}
          <div className="rounded-[16px] border border-border-subtle bg-white p-3.5 space-y-2.5 dark:bg-slate-800 dark:border-border-subtle">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-on-surface-dark">{t.income}</p>
              <p className="text-[11px] font-bold text-feather-green-text">{formatMoney(totalIncome, currency, { signed: true })}</p>
            </div>
            <p className="text-[14px] font-extrabold text-feather-green-text tabular-nums dark:text-feather-green-text truncate" dir="ltr">
              {showBalance ? formatMoney(totalIncome, currency, { signed: true }) : '••••••'}
            </p>
          </div>

          {/* Expenses Section */}
          <div className="rounded-[16px] border border-border-subtle bg-white p-3.5 space-y-2.5 dark:bg-slate-800 dark:border-border-subtle">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold text-on-surface-dark">{t.expenses}</p>
              <p className="text-[11px] font-bold text-on-surface-muted">{formatMoney(-totalExpenses, currency)}</p>
            </div>
            <p className="text-[14px] font-extrabold text-on-surface-dark tabular-nums dark:text-on-surface-dark truncate" dir="ltr">
              {showBalance ? formatMoney(-totalExpenses, currency) : '••••••'}
            </p>
          </div>
        </div>

        {/* Spending by Category on Desktop */}
        <div className="space-y-4">
          {SPEND_CATS.map((category) => {
            const meta = getCategoryMeta(category, t);
            const categoryTotal = categoryTotals[category] || 0;
            const tintClass = meta.tintClass || '';
            return (
              <div key={category} className="p-2 rounded-[8px] bg-surface-subtle">
                <div className="flex items-center justify-between">
                  <span>{category}</span>
                  <small>{categoryTotal}</small>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}