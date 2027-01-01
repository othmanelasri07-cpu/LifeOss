import { useEffect, useState } from 'react';
import { Calendar, CalendarDays, Flame, Target, Wallet, X } from 'lucide-react';
import type {
  Currency,
  HabitColor,
  HabitIcon,
  GoalColor,
  GoalIcon,
  HabitItem,
  QuickAddTab,
  TaskItem,
  TaskPeriod,
  TaskPriority,
  Transaction,
  TransactionCategory,
  TransactionType,
  SavingsGoal,
} from '../types';
import type { Translations } from '../i18n/translations';
import { fromDisplayAmount, getTodayIso } from '../utils/format';
import { getCategoryMeta, HABIT_COLOR_STYLES, HabitIconView } from './TactileUI';

interface QuickAddModalProps {
  open: boolean;
  initialTab: QuickAddTab;
  currency: Currency;
  t: Translations;
  onClose: () => void;
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  onAddTask: (task: Omit<TaskItem, 'id' | 'createdAt' | 'completed'>) => void;
  onAddHabit: (habit: Omit<HabitItem, 'id' | 'streak' | 'completedDates' | 'createdAt'>) => void;
  onAddGoal: (goal: Omit<SavingsGoal, 'id' | 'updatedAt'>) => void;
}

const EXPENSE_CATEGORIES: TransactionCategory[] = ['food', 'transport', 'bills', 'shopping', 'health', 'other'];
const HABIT_ICONS: HabitIcon[] = ['walk', 'water', 'receipt', 'study', 'book', 'savings', 'sparkles'];
const HABIT_COLORS: HabitColor[] = ['purple', 'green', 'blue', 'orange', 'gold', 'red'];

export function QuickAddModal({
  open,
  initialTab,
  currency,
  t,
  onClose,
  onAddTransaction,
  onAddTask,
  onAddHabit,
  onAddGoal,
}: QuickAddModalProps) {
  const [tab, setTab] = useState<QuickAddTab>(initialTab);

  // Transaction state
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState<TransactionCategory>('food');
  const [txNote, setTxNote] = useState('');
  const [txDate, setTxDate] = useState(getTodayIso());

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDate, setTaskDate] = useState(getTodayIso());
  const [taskTime, setTaskTime] = useState('14:00');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskAmount, setTaskAmount] = useState('');
  const [taskRecurring, setTaskRecurring] = useState(false);

  // Habit state
  const [habitTitle, setHabitTitle] = useState('');
  const [habitIcon, setHabitIcon] = useState<HabitIcon>('walk');
  const [habitColor, setHabitColor] = useState<HabitColor>('purple');

  // Savings goal state
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setTxDate(getTodayIso());
      setTaskDate(getTodayIso());
    }
  }, [open, initialTab]);

  // Keep the page behind the mobile sheet from scrolling while it is open.
  useEffect(() => {
    if (!open || !window.matchMedia('(max-width: 767.98px)').matches) return;
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
    };
  }, [open]);

  // Escape key closes only an open Quick Add dialog.
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSaveTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(txAmount);
    if (!numeric || numeric <= 0) return;
    const madAmount = fromDisplayAmount(numeric, currency);
    const finalCat: TransactionCategory = txType === 'income' ? 'income' : txCategory;
    const catMeta = getCategoryMeta(finalCat, t);
    onAddTransaction({
      type: txType,
      category: finalCat,
      amount: madAmount,
      title: txNote.trim() || catMeta.label,
      note: txNote.trim(),
      date: txDate || getTodayIso(),
      time: new Date().toTimeString().slice(0, 5),
    });
    setTxAmount('');
    setTxNote('');
    onClose();
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const hour = Number((taskTime || '12:00').split(':')[0]);
    const period: TaskPeriod = taskRecurring
      ? 'bills'
      : hour < 12
        ? 'morning'
        : hour < 18
          ? 'afternoon'
          : 'evening';
    const numericAmt = Number(taskAmount);
    onAddTask({
      title: taskTitle.trim(),
      dueDate: taskDate || getTodayIso(),
      time: taskTime || '14:00',
      priority: taskPriority,
      category: taskRecurring ? 'bill' : taskPriority === 'high' ? 'work' : 'plan',
      amount: numericAmt > 0 ? fromDisplayAmount(numericAmt, currency) : undefined,
      recurring: taskRecurring ? 'monthly' : '',
      period,
    });
    setTaskTitle('');
    setTaskAmount('');
    setTaskRecurring(false);
    onClose();
  };

  const handleSaveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;
    onAddHabit({
      title: habitTitle.trim(),
      icon: habitIcon,
      color: habitColor,
    });
    setHabitTitle('');
    onClose();
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    if (!goalTitle.trim() || !Number.isFinite(target) || target <= 0) return;
    onAddGoal({
      title: goalTitle.trim(),
      target: fromDisplayAmount(target, currency),
      saved: 0,
      icon: 'target' as GoalIcon,
      color: 'green' as GoalColor,
    });
    setGoalTitle('');
    setGoalTarget('');
    onClose();
  };

  return (
    <div
      className="lifeos-quick-add-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 animate-fade-in md:items-center md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tab === 'transaction' ? t.qaTransactionTab : tab === 'task' ? t.qaTaskTab : tab === 'habit' ? t.qaHabitTab : t.addGoal}
        className="lifeos-quick-add-dialog relative z-10 w-full max-w-2xl max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] md:max-h-[calc(100dvh-48px)] overflow-y-auto overscroll-contain [scrollbar-gutter:stable] bg-white dark:bg-slate-900 rounded-t-[20px] md:rounded-[20px] border-2 border-border-subtle dark:border-slate-700 px-5 pt-3 pb-[calc(28px+env(safe-area-inset-bottom))] animate-sheet-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet handle and close control */}
        <div className="lifeos-quick-add-mobile-header flex md:hidden items-center justify-between mb-3">
          <div className="w-10" />
          <div className="w-12 h-1.5 rounded-full bg-border-subtle" />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-10 h-10 rounded-full border-2 border-border-subtle bg-surface-subtle flex items-center justify-center text-on-surface-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drag handle + close - hidden on desktop */}
        <div className="hidden md:flex items-center justify-between mb-3">
          <div className="w-9" />
          <div className="w-12 h-1.5 rounded-full bg-border-subtle" />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="tactile-btn w-9 h-9 rounded-full border-2 border-b-[3px] border-border-subtle bg-white flex items-center justify-center text-on-surface-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode selector tiles */}
        <div className="lifeos-quick-add-tabs grid grid-cols-4 gap-1.5 mb-4">
          <button
            type="button"
            onClick={() => setTab('transaction')}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-[16px] border-2 border-b-[4px] p-2 min-h-[78px] transition-colors ${
              tab === 'transaction'
                ? 'border-feather-green bg-feather-green-tint/40'
                : 'border-border-subtle bg-white hover:bg-surface-subtle'
            }`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tab === 'transaction' ? 'bg-feather-green text-white' : 'bg-feather-green-tint text-feather-green'}`}>
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-extrabold text-on-surface text-center leading-tight">{t.qaTransactionTab}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('task')}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-[16px] border-2 border-b-[4px] p-2 min-h-[78px] transition-colors ${
              tab === 'task'
                ? 'border-macaw-blue bg-macaw-blue-tint/40'
                : 'border-border-subtle bg-white hover:bg-surface-subtle'
            }`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tab === 'task' ? 'bg-macaw-blue text-white' : 'bg-macaw-blue-tint text-macaw-blue'}`}>
              <CalendarDays className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-extrabold text-on-surface text-center leading-tight">{t.qaTaskTab}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('habit')}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-[16px] border-2 border-b-[4px] p-2 min-h-[78px] transition-colors ${
              tab === 'habit'
                ? 'border-beetle-purple bg-beetle-purple-tint/40'
                : 'border-border-subtle bg-white hover:bg-surface-subtle'
            }`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tab === 'habit' ? 'bg-beetle-purple text-white' : 'bg-beetle-purple-tint text-beetle-purple'}`}>
              <Flame className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-extrabold text-on-surface text-center leading-tight">{t.qaHabitTab}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('goal')}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-[16px] border-2 border-b-[4px] p-2 min-h-[78px] transition-colors ${
              tab === 'goal'
                ? 'border-feather-green bg-feather-green-tint/40'
                : 'border-border-subtle bg-white hover:bg-surface-subtle'
            }`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tab === 'goal' ? 'bg-feather-green text-white' : 'bg-feather-green-tint text-feather-green'}`}>
              <Target className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-extrabold text-on-surface text-center leading-tight">{t.addGoal}</span>
          </button>
        </div>

        {/* Transaction Form */}
        {tab === 'transaction' && (
          <form onSubmit={handleSaveTransaction} className="space-y-4">
            <div className="flex items-center justify-between rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-3">
              <input
                type="number"
                step="any"
                min="0"
                required
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="120.00"
                className="w-full bg-transparent text-[26px] font-extrabold text-on-surface outline-none tabular-nums placeholder:text-on-surface-muted/50"
              />
              <span className="text-[15px] font-extrabold text-on-surface-muted shrink-0 ms-2">{currency}</span>
            </div>

            <div className="grid grid-cols-2 rounded-full border-2 border-border-subtle bg-surface-subtle p-1">
              <button
                type="button"
                onClick={() => setTxType('expense')}
                className={`rounded-full py-2 text-[14px] font-extrabold transition-colors min-h-[42px] ${
                  txType === 'expense' ? 'bg-cardinal-red text-white' : 'text-on-surface-muted'
                }`}
              >
                {t.qaExpense}
              </button>
              <button
                type="button"
                onClick={() => setTxType('income')}
                className={`rounded-full py-2 text-[14px] font-extrabold transition-colors min-h-[42px] ${
                  txType === 'income' ? 'bg-feather-green text-white' : 'text-on-surface-muted'
                }`}
              >
                {t.qaIncome}
              </button>
            </div>

            {txType === 'expense' && (
              <div>
                <p className="text-[11px] font-extrabold tracking-wider text-on-surface-muted mb-2">{t.qaCategoryLabel}</p>
                <div className="grid grid-cols-3 gap-2">
                  {EXPENSE_CATEGORIES.map((cat) => {
                    const meta = getCategoryMeta(cat, t);
                    const Icon = meta.icon;
                    const active = txCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTxCategory(cat)}
                        className={`flex items-center justify-center gap-1.5 rounded-full border-2 border-b-[3px] px-2.5 py-2 text-[12px] font-extrabold min-h-[40px] transition-colors ${
                          active
                            ? 'border-fox-orange bg-fox-orange-tint text-fox-orange-text'
                            : 'border-border-subtle bg-white text-on-surface'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 min-[400px]:grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input
                type="text"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder={t.qaNotePlaceholder}
                className="w-full min-w-0 rounded-[14px] border-2 border-border-subtle bg-surface-subtle px-3.5 py-3 text-[14px] font-semibold outline-none focus:border-feather-green"
              />
              <label className="relative flex min-w-0 max-w-full items-center gap-1.5 rounded-[14px] border-2 border-border-subtle bg-white px-3 py-2 text-[12px] font-bold text-on-surface shrink-0 cursor-pointer">
                <Calendar className="w-4 h-4 text-macaw-blue shrink-0" />
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="bg-transparent outline-none text-[12px] font-bold w-full min-w-0 min-[400px]:w-[104px]"
                />
              </label>
            </div>

            <button
              type="submit"
              className="tactile-btn w-full rounded-[16px] bg-feather-green border-b-4 border-feather-green-edge py-3.5 text-[15px] font-extrabold text-white min-h-[52px]"
            >
              {t.qaSaveTransaction}
            </button>
          </form>
        )}

        {/* Task Form */}
        {tab === 'task' && (
          <form onSubmit={handleSaveTask} className="space-y-4">
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder={t.qaTaskTitlePlaceholder}
              className="w-full rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-3.5 text-[15px] font-bold outline-none focus:border-macaw-blue"
            />

            <div>
              <p className="text-[11px] font-extrabold tracking-wider text-on-surface-muted mb-2">{t.qaPriorityLabel}</p>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => {
                  const active = taskPriority === p;
                  const style =
                    p === 'high'
                      ? active
                        ? 'border-cardinal-red bg-cardinal-red-tint text-cardinal-red-text'
                        : 'border-border-subtle bg-white text-on-surface-muted'
                      : p === 'medium'
                        ? active
                          ? 'border-bee-gold bg-bee-gold-tint text-bee-gold-text'
                          : 'border-border-subtle bg-white text-on-surface-muted'
                        : active
                          ? 'border-feather-green bg-feather-green-tint text-feather-green-text'
                          : 'border-border-subtle bg-white text-on-surface-muted';
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setTaskPriority(p)}
                      className={`rounded-full border-2 border-b-[3px] py-2 text-[13px] font-extrabold min-h-[42px] ${style}`}
                    >
                      {p === 'high' ? t.priorityHigh : p === 'medium' ? t.priorityMedium : t.priorityLow}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="rounded-[14px] border-2 border-border-subtle bg-surface-subtle px-3 py-3 text-[13px] font-bold outline-none focus:border-macaw-blue"
              />
              <input
                type="time"
                value={taskTime}
                onChange={(e) => setTaskTime(e.target.value)}
                className="rounded-[14px] border-2 border-border-subtle bg-surface-subtle px-3 py-3 text-[13px] font-bold outline-none focus:border-macaw-blue tabular-nums"
              />
            </div>

            <div className="flex items-center gap-3">
              <input
                type="number"
                step="any"
                min="0"
                value={taskAmount}
                onChange={(e) => setTaskAmount(e.target.value)}
                placeholder={`${t.qaAmountOptionalPlaceholder} (${currency})`}
                className="flex-1 rounded-[14px] border-2 border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-[13px] font-semibold outline-none focus:border-macaw-blue tabular-nums"
              />
            </div>

            <label className="flex items-center gap-2.5 rounded-[14px] border-2 border-border-subtle bg-white px-3.5 py-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={taskRecurring}
                onChange={(e) => setTaskRecurring(e.target.checked)}
                className="w-5 h-5 rounded accent-macaw-blue"
              />
              <span className="text-[13px] font-bold text-on-surface">{t.qaRecurringLabel}</span>
            </label>

            <button
              type="submit"
              className="tactile-btn w-full rounded-[16px] bg-macaw-blue border-b-4 border-macaw-blue-edge py-3.5 text-[15px] font-extrabold text-white min-h-[52px]"
            >
              {t.qaSaveTask}
            </button>
          </form>
        )}

        {/* Savings Goal Form */}
        {tab === 'goal' && (
          <form onSubmit={handleSaveGoal} className="space-y-4">
            <input type="text" required maxLength={60} value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} placeholder={t.goalName} className="w-full min-w-0 rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-3.5 text-[15px] font-bold text-on-surface outline-none focus:border-feather-green" />
            <div>
              <label className="mb-2 block text-[11px] font-extrabold tracking-wider text-on-surface-muted">{t.targetAmount} ({currency})</label>
              <input type="number" required min="1" step="any" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} placeholder="5000" className="w-full min-w-0 rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-3.5 text-[15px] font-bold text-on-surface outline-none focus:border-feather-green tabular-nums" />
            </div>
            <button type="submit" className="tactile-btn w-full rounded-[16px] bg-feather-green border-b-4 border-feather-green-edge py-3.5 text-[15px] font-extrabold text-white min-h-[52px]">{t.addGoal}</button>
          </form>
        )}

        {/* Habit Form */}
        {tab === 'habit' && (
          <form onSubmit={handleSaveHabit} className="space-y-4">
            <input
              type="text"
              required
              value={habitTitle}
              onChange={(e) => setHabitTitle(e.target.value)}
              placeholder={t.qaHabitTitlePlaceholder}
              className="w-full rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-3.5 text-[15px] font-bold outline-none focus:border-beetle-purple"
            />

            <div>
              <p className="text-[11px] font-extrabold tracking-wider text-on-surface-muted mb-2">{t.qaIconLabel}</p>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {HABIT_ICONS.map((ic) => {
                  const active = habitIcon === ic;
                  return (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setHabitIcon(ic)}
                      className={`w-12 h-12 shrink-0 rounded-[14px] border-2 border-b-[3px] flex items-center justify-center ${
                        active
                          ? 'border-beetle-purple bg-beetle-purple-tint text-beetle-purple-text'
                          : 'border-border-subtle bg-white text-on-surface-muted'
                      }`}
                    >
                      <HabitIconView icon={ic} className="w-5 h-5" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[11px] font-extrabold tracking-wider text-on-surface-muted mb-2">{t.qaColorLabel}</p>
              <div className="flex items-center gap-2.5">
                {HABIT_COLORS.map((c) => {
                  const active = habitColor === c;
                  const st = HABIT_COLOR_STYLES[c];
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setHabitColor(c)}
                      aria-label={c}
                      className={`w-10 h-10 rounded-full border-2 border-b-[3px] ${st.solid} ${st.edge} ${
                        active ? 'ring-2 ring-offset-2 ring-on-surface scale-105' : 'opacity-75'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="tactile-btn w-full rounded-[16px] bg-beetle-purple border-b-4 border-beetle-purple-edge py-3.5 text-[15px] font-extrabold text-white min-h-[52px]"
            >
              {t.qaSaveHabit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
