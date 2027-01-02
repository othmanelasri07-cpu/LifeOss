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
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber';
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
  const animatedPct = useAnimatedNumber(completionPct);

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
          <ProgressRing percent={animatedPct} size={76} />
          <div className="flex-1 min-w-0 text-start">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[18px] leading-[22px] font-extrabold text-on-surface tabular-nums">
                  {Math.round(animatedPct)}% {t.ofTodayDone}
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

        {/* 3 KPI Tiles - one component, one rhythm, value is the loudest thing */}
        <div className="lifeos-today-kpis grid grid-cols-3 gap-2.5">
          {[
            {
              id: 'finance' as Screen,
              label: t.budgetLeft,
              value: formatPlainNumber(budgetLeft, currency),
              unit: currency,
              icon: <Wallet className="w-4 h-4" />,
              accent: 'var(--life-feather-green, #58cc02)',
              accentText: 'text-feather-green-text',
              accentBg: 'bg-feather-green-tint',
              accentBorder: 'border-feather-green',
              accentIcon: 'text-feather-green',
            },
            {
              id: 'plans' as Screen,
              label: t.dueToday,
              value: t.tasksCount(dueRemainingCount),
              unit: '',
              icon: <CalendarCheck className="w-4 h-4" />,
              accent: 'var(--life-macaw-blue, #1cb0f6)',
              accentText: 'text-macaw-blue-text',
              accentBg: 'bg-macaw-blue-tint',
              accentBorder: 'border-macaw-blue',
              accentIcon: 'text-macaw-blue',
            },
            {
              id: 'habits' as Screen,
              label: t.streak,
              value: state.stats.streak > 0 ? t.streakDays(state.stats.streak) : 'No streak yet',
              unit: '',
              icon: <Flame className="w-4 h-4" />,
              accent: 'var(--life-fox-orange, #ff9600)',
              accentText: 'text-fox-orange-text',
              accentBg: 'bg-fox-orange-tint',
              accentBorder: 'border-fox-orange',
              accentIcon: 'text-fox-orange fill-fox-orange',
            },
          ].map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => onNavigate(tile.id)}
              style={{
                backgroundColor: `color-mix(in srgb, ${tile.accent} 5%, var(--life-surface, #ffffff))`,
              }}
              className={`lifeos-kpi-tile tactile-btn text-start rounded-[var(--life-radius-card)] border-2 border-b-[4px] ${tile.accentBorder} p-3 h-[116px] flex flex-col items-start overflow-hidden`}
            >
              <span className={`w-7 h-7 shrink-0 rounded-full ${tile.accentBg} ${tile.accentIcon} flex items-center justify-center`}>
                {tile.icon}
              </span>
              <span className={`mt-1.5 h-[10px] text-[10px] font-bold uppercase tracking-wide leading-none ${tile.accentText}`}>
                {tile.label}
              </span>
              {/* Fixed value row so all three values share a baseline. */}
              <span className="mt-auto w-full h-[36px] flex items-end">
                <span className="w-full text-[15px] leading-[18px] font-extrabold text-on-surface tabular-nums line-clamp-2">
                  {tile.value}
                  {tile.unit ? <span className="ms-1 text-[10px] font-bold text-on-surface-muted">{tile.unit}</span> : null}
                </span>
              </span>
            </button>
          ))}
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
          <div className="tactile-card flex flex-col items-center gap-3 p-5 text-center" aria-live="polite">
            <span className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-macaw-blue-tint text-macaw-blue-text"><CalendarCheck className="h-6 w-6" aria-hidden="true" /></span>
            <p className="text-[15px] font-bold text-on-surface-muted">{t.noRemindersFound}</p>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('task')}
              className="tactile-btn mt-1 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-[16px] border-b-4 border-macaw-blue-fill-edge bg-macaw-blue-fill px-4 text-[15px] font-extrabold text-white"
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
                    className={`w-7 h-7 rounded-[12px] border-2 flex items-center justify-center shrink-0 transition-all duration-150 ${
                      task.completed
                        ? 'bg-feather-green-fill border-feather-green-fill-edge text-white animate-pop-bounce'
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
          <div className="tactile-card flex flex-col items-center gap-3 p-5 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-beetle-purple-tint text-beetle-purple-text"><Flame className="h-6 w-6" aria-hidden="true" /></span>
            <p className="text-[15px] font-bold text-on-surface-muted">{t.noHabits}</p>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('habit')}
              className="tactile-btn flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-[16px] border-b-4 border-beetle-purple-fill-edge bg-beetle-purple-fill px-4 text-[15px] font-extrabold text-white"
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
                      done ? 'bg-feather-green-fill text-white animate-pop-bounce' : `${cs.tint} ${cs.text}`
                    }`}
                  >
                    <HabitIconView icon={habit.icon} className="w-5 h-5" />
                  </div>
                  <span className="text-[12px] font-extrabold text-on-surface text-center leading-tight line-clamp-2">
                    {habit.title}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      done ? 'bg-feather-green-fill text-white' : 'bg-surface-subtle text-on-surface-muted'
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
            <p className="px-4 py-6 text-[15px] font-semibold text-on-surface-muted text-center">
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
      <button type="button" onClick={() => onNavigate('social')} className="lifeos-today-social flex w-full min-w-0 flex-wrap items-center gap-3 rounded-[20px] border-2 border-macaw-blue bg-macaw-blue-tint/55 p-3.5 text-start transition-transform active:translate-y-[2px] dark:bg-slate-800">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-macaw-blue-fill text-white"><Users className="h-5 w-5"/></span>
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
