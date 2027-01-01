import { useMemo, useState } from 'react';
import {
  ArrowUp,
  Bell,
  Check,
  Repeat,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { AppState, Language, TaskItem, TaskPeriod } from '../../types';
import type { Translations } from '../../i18n/translations';
import { formatMoney, formatTime, getTodayIso, getWeekDates } from '../../utils/format';

type PlanFilter = 'all' | 'today' | 'bills' | 'high' | 'done';

interface PlansScreenProps {
  state: AppState;
  t: Translations;
  lang: Language;
  onToggleTask: (id: string) => void;
  onAddQuickTask: (title: string, dueDate: string) => void;
  onDeleteTask: (id: string) => void;
  onNotifyToast: (msg: string) => void;
  onQuickInputFocusChange: (focused: boolean) => void;
}

export function PlansScreen({
  state,
  t,
  lang,
  onToggleTask,
  onAddQuickTask,
  onDeleteTask,
  onNotifyToast,
  onQuickInputFocusChange,
}: PlansScreenProps) {
  const today = getTodayIso();
  const weekDates = useMemo(() => getWeekDates(today), [today]);
  const [selectedDay, setSelectedDay] = useState<string>(today);
  const [filter, setFilter] = useState<PlanFilter>('all');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickTitle, setQuickTitle] = useState('');

  const { currency, timeFormat } = state.settings;

  const filteredTasks = useMemo(() => {
    return state.tasks.filter((task) => {
      if (searchQuery.trim() && !task.title.toLowerCase().includes(searchQuery.trim().toLowerCase())) {
        return false;
      }
      if (filter === 'today') return task.dueDate === today;
      if (filter === 'bills') return Boolean(task.recurring) || task.category === 'bill' || task.period === 'bills';
      if (filter === 'high') return task.priority === 'high';
      if (filter === 'done') return task.completed;
      // Default 'all' shows selected day + recurring bills
      return task.dueDate === selectedDay || Boolean(task.recurring);
    });
  }, [state.tasks, filter, searchQuery, selectedDay, today]);

  const sections: { key: TaskPeriod; title: string; items: TaskItem[] }[] = (
    [
      { key: 'morning', title: t.periodMorning, items: filteredTasks.filter((i) => i.period === 'morning') },
      { key: 'afternoon', title: t.periodAfternoon, items: filteredTasks.filter((i) => i.period === 'afternoon') },
      { key: 'evening', title: t.periodEvening, items: filteredTasks.filter((i) => i.period === 'evening') },
      { key: 'bills', title: t.periodRecurringBills, items: filteredTasks.filter((i) => i.period === 'bills') },
    ] satisfies { key: TaskPeriod; title: string; items: TaskItem[] }[]
  ).filter((sec) => sec.items.length > 0);

  const filterChips: { id: PlanFilter; label: string }[] = [
    { id: 'all', label: t.filterAll },
    { id: 'today', label: t.filterToday },
    { id: 'bills', label: t.filterBills },
    { id: 'high', label: t.filterHigh },
    { id: 'done', label: t.filterDone },
  ];

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onAddQuickTask(quickTitle.trim(), selectedDay);
    setQuickTitle('');
  };

  const priorityBadge = (p: TaskItem['priority']) => {
    if (p === 'high') return { label: t.priorityHigh, cls: 'bg-cardinal-red-tint text-cardinal-red-text' };
    if (p === 'medium') return { label: t.priorityMedium, cls: 'bg-bee-gold-tint text-bee-gold-text' };
    return { label: t.priorityLow, cls: 'bg-feather-green-tint text-feather-green-text' };
  };

  return (
    <div className="lifeos-plans-screen px-4 md:px-8 pt-5 pb-[160px] md:pb-10 space-y-4">
      {/* Header */}
      <div className="lifeos-plans-header flex items-center justify-between gap-2">
        <h1 className="text-[28px] leading-[34px] font-extrabold text-on-surface tracking-tight">
          {t.plansTitle}
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSearch((v) => !v)}
            aria-label={t.searchPlaceholder}
            className="tactile-btn w-11 h-11 rounded-full border-2 border-b-[3px] border-border-subtle bg-white flex items-center justify-center text-on-surface"
          >
            {showSearch ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => onNotifyToast(t.notificationsEnabledToast)}
            aria-label={t.pushNotifications}
            className="tactile-btn w-11 h-11 rounded-full border-2 border-b-[3px] border-border-subtle bg-white flex items-center justify-center text-on-surface"
          >
            <Bell className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Expandable Search */}
      {showSearch && (
        <input
          type="search"
          autoFocus
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full rounded-[14px] border-2 border-macaw-blue bg-surface-subtle px-4 py-2.5 text-[14px] font-semibold outline-none"
        />
      )}

      {/* 7-Day Horizontal Strip */}
      <div className="lifeos-plans-week grid grid-cols-7 gap-1.5">
        {weekDates.map((iso, idx) => {
          const dayNum = Number(iso.slice(8, 10));
          const active = selectedDay === iso && filter === 'all';
          const dayTasks = state.tasks.filter((task) => task.dueDate === iso);
          const hasHigh = dayTasks.some((d) => d.priority === 'high' && !d.completed);
          const hasAny = dayTasks.length > 0;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => {
                setSelectedDay(iso);
                if (filter !== 'all') setFilter('all');
              }}
              className={`tactile-btn flex flex-col items-center justify-center rounded-[16px] border-2 border-b-[3px] py-2 min-h-[68px] ${
                active
                  ? 'bg-macaw-blue border-macaw-blue-edge text-white'
                  : 'bg-white border-border-subtle text-on-surface'
              }`}
            >
              <span className={`text-[11px] font-bold ${active ? 'text-white/90' : 'text-on-surface-muted'}`}>
                {t.weekdaysShort[idx]}
              </span>
              <span className="text-[16px] font-extrabold tabular-nums mt-0.5">{dayNum}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full mt-1 ${
                  hasAny
                    ? active
                      ? 'bg-white'
                      : hasHigh
                        ? 'bg-fox-orange'
                        : 'bg-macaw-blue'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Filter Chips Row — Polish #2: clean horizontal scroll + right padding + subtle fade edge */}
      <div className="lifeos-plans-filters relative -mx-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar ps-4 pe-10 py-0.5">
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`tactile-btn shrink-0 whitespace-nowrap rounded-full border-2 border-b-[3px] px-4 py-1.5 text-[13px] font-extrabold min-h-[38px] ${
                  active
                    ? 'bg-macaw-blue border-macaw-blue-edge text-white'
                    : 'bg-white border-border-subtle text-on-surface'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
        {/* Subtle fade edge so pills never look clipped */}
        <div
          className={`pointer-events-none absolute top-0 bottom-0 w-8 ${
            lang === 'ar'
              ? 'left-0 bg-gradient-to-r from-white to-transparent'
              : 'right-0 bg-gradient-to-l from-white to-transparent'
          }`}
        />
      </div>

      {/* Grouped Task Sections */}
      {sections.length === 0 ? (
        <div className="tactile-card p-6 text-center text-[14px] font-semibold text-on-surface-muted">
          {state.tasks.length === 0 ? t.noTasksYet : (filter !== 'all' || searchQuery.trim() ? t.noTasksMatch : t.noTasksForDay)}
        </div>
      ) : (
        <div className="lifeos-plans-sections space-y-4">
          {sections.map((section) => (
            <section key={section.key} className="space-y-2">
              <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
                {section.title}
              </h2>
              <div className="space-y-2.5">
                {section.items.map((task) => {
                  const badge = priorityBadge(task.priority);
                  return (
                    <div
                      key={task.id}
                      className={`tactile-card p-3.5 flex items-center gap-3 min-h-[68px] transition-colors ${
                        task.completed ? 'bg-surface-subtle/75' : 'bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={task.title}
                        className={`w-7 h-7 rounded-[9px] border-2 flex items-center justify-center shrink-0 transition-all duration-150 ${
                          task.completed
                            ? 'bg-feather-green border-feather-green-edge text-white animate-pop-bounce'
                            : 'bg-white border-border-subtle'
                        }`}
                      >
                        {task.completed && <Check className="w-4 h-4 stroke-[3]" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className="flex-1 min-w-0 text-start"
                      >
                        <div className="flex items-center gap-1.5">
                          {task.recurring && <Repeat className="w-3.5 h-3.5 text-macaw-blue shrink-0" />}
                          <p
                            className={`text-[15px] font-bold truncate ${
                              task.completed ? 'line-through text-on-surface-muted' : 'text-on-surface'
                            }`}
                          >
                            {task.title}
                            {task.amount ? ` • ${formatMoney(task.amount, currency)}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${badge.cls}`}>
                            {badge.label}
                          </span>
                          <span className="text-[12px] font-semibold text-on-surface-muted tabular-nums">
                            {task.recurring ? `${t.recurringMonthly} • ` : ''}
                            {formatTime(task.time, timeFormat)}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={t.delete}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-muted/50 hover:text-cardinal-red hover:bg-cardinal-red-tint shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Inline Quick-Add — Polish #3: ArrowUp icon (no duplicate "+") & hides floating FAB on focus */}
      <form onSubmit={handleQuickSubmit} className="flex items-center gap-2.5 pt-2">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          onFocus={() => onQuickInputFocusChange(true)}
          onBlur={() => onQuickInputFocusChange(false)}
          placeholder={t.inlineAddPlaceholder}
          className="flex-1 rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-3 text-[14px] font-semibold text-on-surface outline-none focus:border-macaw-blue focus:bg-white min-h-[48px]"
        />
        <button
          type="submit"
          aria-label={t.save}
          className="tactile-btn w-12 h-12 rounded-full bg-macaw-blue border-b-4 border-macaw-blue-edge text-white flex items-center justify-center shrink-0"
        >
          <ArrowUp className="w-5 h-5 stroke-[2.75]" />
        </button>
      </form>
    </div>
  );
}
