import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  CloudUpload,
  Flame,
  Sprout,
  Wallet,
  Users,
  X,
} from 'lucide-react';
import type { AppState, Language, QuickAddTab, Screen } from '../../types';
import type { Translations } from '../../i18n/translations';
import {
  formatMoney,
  formatPlainNumber,
  formatReadableDate,
  formatShortDateLabel,
  formatTime,
  getMonthKey,
  getTodayIso,
} from '../../utils/format';
import {
  getCategoryMeta,
  HABIT_COLOR_STYLES,
  HabitIconView,
  ProgressRing,
} from '../TactileUI';

interface TodayScreenProps {
  state: AppState;
  t: Translations;
  lang: Language;
  isSignedIn: boolean;
  userName?: string | null;
  onNavigate: (s: Screen) => void;
  onOpenQuickAdd: (tab: QuickAddTab) => void;
  onToggleTask: (id: string) => void;
  onToggleHabit: (id: string) => void;
  onDismissGuestBanner: () => void;
}

export function TodayScreen({
  state,
  t,
  lang,
  isSignedIn,
  userName,
  onNavigate,
  onOpenQuickAdd,
  onToggleTask,
  onToggleHabit,
  onDismissGuestBanner,
}: TodayScreenProps) {
  const today = getTodayIso();
  const currentMonth = getMonthKey(today);
  const { currency, timeFormat } = state.settings;

  const displayName = state.profile.username || userName || '';
  const greeting = t.greetingMorning;

  const todayTasks = state.tasks.filter((task) => task.dueDate === today);
  const completedTodayCount = todayTasks.filter((task) => task.completed).length;
  const dueRemainingCount = todayTasks.filter((task) => !task.completed).length;
  const completionPct =
    todayTasks.length > 0 ? Math.round((completedTodayCount / todayTasks.length) * 100) : 0;

  const monthExpenses = state.transactions
    .filter((tx) => tx.type === 'expense' && getMonthKey(tx.date) === currentMonth)
    .reduce((sum, tx) => sum + tx.amount, 0);
  const monthIncome = state.transactions
    .filter((tx) => tx.type === 'income' && getMonthKey(tx.date) === currentMonth)
    .reduce((sum, tx) => sum + tx.amount, 0);
  const budgetPool = Math.max(state.stats.monthlyBudget, monthIncome);
  const budgetLeft = budgetPool - monthExpenses;

  const upcomingTasks = [...todayTasks]
    .sort((a, b) => Number(a.completed) - Number(b.completed) || (a.time ?? '23:59').localeCompare(b.time ?? '23:59'))
    .slice(0, 3);

  const quickHabits = state.habits.slice(0, 3);
  const recentTxs = [...state.transactions]
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 2);

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div className="lifeos-today-screen px-4 md:px-8 pt-5 pb-[160px] md:pb-10 space-y-5">
      {/* Greeting */}
      <div className="lifeos-today-greeting text-start">
        <h1 className="text-[28px] leading-[34px] font-extrabold tracking-tight text-on-surface">
          {greeting}
        </h1>
        <p className="text-[14px] font-semibold text-on-surface-muted mt-0.5">
          {formatReadableDate(today, lang, true)} • {isSignedIn ? (displayName || t.signedInAs) : t.guestModeLabel}
        </p>
      </div>

      {/* Dismissable Guest Sync Banner */}
      {!isSignedIn && !state.stats.guestBannerDismissed && (
        <div className="relative rounded-[20px] border-2 border-b-[4px] border-macaw-blue bg-macaw-blue-tint dark:bg-slate-800 dark:border-slate-700 p-3.5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="flex items-center gap-3 flex-1 text-start min-w-0"
          >
            <div className="w-10 h-10 rounded-full border-2 border-macaw-blue dark:border-slate-600 bg-white dark:bg-slate-700 flex items-center justify-center text-macaw-blue shrink-0">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-extrabold text-macaw-blue-text whitespace-normal break-words">
                {t.syncWithGoogle}
              </p>
              <p className="text-[12px] font-semibold text-on-surface-muted whitespace-normal break-words">
                {t.syncBannerSub}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={onDismissGuestBanner}
            aria-label={t.close}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-on-surface-muted hover:bg-white/60 dark:hover:bg-slate-700 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Row: Progress Ring + KPIs (2-col on Desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {/* Daily Progress Ring Card */}
        <div className="lifeos-today-progress tactile-card p-4 flex items-center gap-4">
          <ProgressRing percent={completionPct} size={76} />
          <div className="flex-1 min-w-0 text-start">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[18px] leading-[22px] font-extrabold text-on-surface tabular-nums">
                  {completionPct}% {t.ofTodayDone}
                </h2>
                <p className="text-[13px] font-semibold text-on-surface-muted mt-0.5 tabular-nums">
                  {completedTodayCount}/{todayTasks.length} {t.tasksCompletedSuffix} • +{completedTodayCount * 15} {t.xpUnit}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full border-2 border-feather-green bg-feather-green-tint flex items-center justify-center text-feather-green shrink-0">
                <Sprout className="w-5 h-5" />
              </div>
            </div>
            <div className="h-2.5 w-full rounded-full bg-surface-subtle border border-border-subtle mt-2.5 overflow-hidden">
              <div
                className="h-full rounded-full bg-feather-green transition-[width] duration-300 ease-out"
                style={{ width: `${Math.max(4, completionPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 3 KPI Tiles */}
        <div className="lifeos-today-kpis grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className="tactile-btn text-start rounded-[20px] border-2 border-b-[4px] border-feather-green bg-feather-green-tint/45 p-3 min-h-[104px] flex flex-col justify-between"
          >
            <Wallet className="w-5 h-5 text-feather-green" />
            <div>
              <p className="text-[11px] font-bold text-feather-green-text leading-tight">{t.budgetLeft}</p>
              <p className="text-[16px] font-extrabold text-on-surface tabular-nums leading-tight mt-0.5">
                {formatPlainNumber(budgetLeft, currency)}
              </p>
              <p className="text-[11px] font-extrabold text-on-surface-muted">{currency}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="tactile-btn text-start rounded-[20px] border-2 border-b-[4px] border-macaw-blue bg-macaw-blue-tint/45 p-3 min-h-[104px] flex flex-col justify-between"
          >
            <CalendarCheck className="w-5 h-5 text-macaw-blue" />
            <div>
              <p className="text-[11px] font-bold text-macaw-blue-text leading-tight">{t.dueToday}</p>
              <p className="text-[16px] font-extrabold text-on-surface tabular-nums leading-tight mt-0.5">
                {t.tasksCount(dueRemainingCount)}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('habits')}
            className="tactile-btn text-start rounded-[20px] border-2 border-b-[4px] border-fox-orange bg-fox-orange-tint/45 p-3 min-h-[104px] flex flex-col justify-between"
          >
            <Flame className="w-5 h-5 text-fox-orange fill-fox-orange" />
            <div>
              <p className="text-[11px] font-bold text-fox-orange-text leading-tight">{t.streak}</p>
              <p className="text-[16px] font-extrabold text-on-surface tabular-nums leading-tight mt-0.5">
                {t.streakDays(state.stats.streak)}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Bottom Row: Reminders + Habits/Spending (2-col on Desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">

      {/* Up Next Reminders */}
      <section className="lifeos-today-reminders space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-extrabold text-on-surface">{t.upNextReminders}</h2>
          <button
            type="button"
            onClick={() => onNavigate('plans')}
            className="tactile-btn rounded-[16px] p-3 flex items-center gap-2 text-[13px] font-extrabold text-feather-green-text min-h-[44px] min-w-[44px]"
          >
            <span>{t.seeAll}</span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        {upcomingTasks.length === 0 ? (
          <div className="tactile-card flex flex-col items-center gap-2 p-5 text-center" aria-live="polite">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-macaw-blue-tint text-macaw-blue-text"><CalendarCheck className="h-5 w-5" aria-hidden="true" /></span>
            <p className="text-[14px] font-bold text-on-surface-muted">{t.noRemindersFound}</p>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('task')}
              className="mt-2 text-[13px] font-extrabold text-macaw-blue-text"
            >
              + {t.qaTaskTab}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {upcomingTasks.map((task) => {
              const dotColor =
                task.priority === 'high'
                  ? 'bg-cardinal-red'
                  : task.priority === 'medium'
                    ? 'bg-macaw-blue'
                    : 'bg-feather-green';
              const tagStyle =
                task.category === 'bill'
                  ? 'bg-cardinal-red-tint text-cardinal-red-text'
                  : task.category === 'personal'
                    ? 'bg-feather-green-tint text-feather-green-text'
                    : 'bg-macaw-blue-tint text-macaw-blue-text';
              const tagLabel =
                task.category === 'bill'
                  ? t.tagBill
                  : task.category === 'personal'
                    ? t.tagPersonal
                    : task.category === 'work'
                      ? t.tagWork
                      : t.tagPlan;

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className={`tactile-card w-full p-3.5 flex items-center gap-3 text-start transition-colors min-h-[66px] ${
                    task.completed ? 'bg-surface-subtle/70' : 'bg-white'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-[9px] border-2 flex items-center justify-center shrink-0 transition-all duration-150 ${
                      task.completed
                        ? 'bg-feather-green border-feather-green-edge text-white animate-pop-bounce'
                        : 'bg-white border-border-subtle'
                    }`}
                  >
                    {task.completed && <Check className="w-4 h-4 stroke-[3]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                      <p
                        className={`text-[15px] font-bold truncate ${
                          task.completed ? 'line-through text-on-surface-muted' : 'text-on-surface'
                        }`}
                      >
                        {task.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${tagStyle}`}>
                        {tagLabel}
                      </span>
                      <span className="text-[12px] font-semibold text-on-surface-muted tabular-nums">
                        {formatTime(task.time, timeFormat)}
                        {task.amount ? ` • ${formatMoney(task.amount, currency)}` : ''}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Right column wrapper on Desktop for Quick Habits + Recent Spending */}
      <div className="space-y-5">
      {/* Quick Habit Check-in */}
      <section className="lifeos-today-habits space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-extrabold text-on-surface">{t.quickHabitCheckIn}</h2>
          <button
            type="button"
            onClick={() => onNavigate('habits')}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 px-2 text-[13px] font-extrabold text-feather-green-text"
          >
            <span>{t.allHabitsLink}</span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        {quickHabits.length === 0 ? (
          <div className="tactile-card p-4 text-center">
            <button
              type="button"
              onClick={() => onOpenQuickAdd('habit')}
              className="min-h-[44px] min-w-[44px] rounded-full px-3 text-[13px] font-extrabold text-beetle-purple-text"
            >
              {t.createNewHabit}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {quickHabits.map((habit) => {
              const done = habit.completedDates.includes(today);
              const cs = HABIT_COLOR_STYLES[habit.color];
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => onToggleHabit(habit.id)}
                  className={`tactile-btn rounded-[20px] border-2 border-b-[4px] p-3 flex flex-col items-center justify-between gap-2 min-h-[126px] ${
                    done
                      ? 'border-feather-green bg-feather-green-tint/35'
                      : 'border-border-subtle bg-white'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center ${
                      done ? 'bg-feather-green text-white animate-pop-bounce' : `${cs.tint} ${cs.text}`
                    }`}
                  >
                    <HabitIconView icon={habit.icon} className="w-5 h-5" />
                  </div>
                  <span className="text-[12px] font-extrabold text-on-surface text-center leading-tight line-clamp-2">
                    {habit.title}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      done ? 'bg-feather-green text-white' : 'bg-surface-subtle text-on-surface-muted'
                    }`}
                  >
                    {done ? t.done : t.tap}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Spending */}
      <section className="lifeos-today-spending space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-extrabold text-on-surface">{t.recentSpending}</h2>
          <button
            type="button"
            onClick={() => onNavigate('finance')}
            className="tactile-btn rounded-[16px] p-3 flex items-center gap-2 text-[13px] font-extrabold text-feather-green-text min-h-[44px] min-w-[44px]"
          >
            <span>{t.seeAll}</span>
            <ArrowIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
          {recentTxs.length === 0 ? (
            <p className="p-4 text-[14px] font-semibold text-on-surface-muted text-center">
              {t.noTransactionsYet}
            </p>
          ) : (
            recentTxs.map((tx) => {
              const meta = getCategoryMeta(tx.category, t);
              const Icon = meta.altIcon;
              const signedAmt = tx.type === 'income' ? tx.amount : -tx.amount;
              return (
                <div key={tx.id} className="p-3.5 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${meta.bg} ${meta.fg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0 text-start">
                    <p className="text-[14px] font-extrabold text-on-surface truncate">{tx.note?.trim() || meta.label}</p>
                    <p className="text-[12px] font-semibold text-on-surface-muted truncate">
                      {meta.label} • {formatShortDateLabel(tx.date, lang, t.today, t.yesterday)}
                      {tx.time ? `, ${formatTime(tx.time, timeFormat)}` : ''}
                    </p>
                  </div>
                  <span
                    className={`text-[14px] font-extrabold tabular-nums shrink-0 ${
                      tx.type === 'income' ? 'text-feather-green-text' : 'text-on-surface'
                    }`}
                    dir="ltr"
                  >
                    {formatMoney(signedAmt, currency, { signed: tx.type === 'income' })}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Social streak nudge */}
      <button type="button" onClick={() => onNavigate('social')} className="lifeos-today-social flex w-full min-w-0 flex-wrap items-center gap-3 rounded-[22px] border-2 border-macaw-blue bg-macaw-blue-tint/55 p-3.5 text-start transition-transform active:translate-y-[2px] dark:bg-slate-800">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-macaw-blue text-white"><Users className="h-5 w-5"/></span>
        <span className="min-w-0 flex-1 basis-[140px] break-words">
          <span className="block break-words text-sm font-extrabold text-macaw-blue-text [overflow-wrap:anywhere]">{lang === 'ar' ? 'حافظ على سلسلة إنجازك مع أصدقائك' : lang === 'fr' ? 'Gardez votre série avec vos amis' : 'Keep your streak going with friends'}</span>
          <span className="mt-1 block break-words text-xs font-semibold text-on-surface-muted [overflow-wrap:anywhere]">{lang === 'ar' ? 'شجّع أصدقاءك وتابعوا تقدمكم معاً.' : lang === 'fr' ? 'Encouragez vos amis et progressez ensemble.' : 'Cheer on your friends and make progress together.'}</span>
        </span>
        <span className="ms-auto max-w-full shrink-0 whitespace-normal rounded-xl bg-white/80 px-3 py-2 text-xs font-extrabold text-macaw-blue-text dark:bg-slate-700">{t.socialCommunity} ›</span>
      </button>
      </div>
      </div>
    </div>
  );
}
