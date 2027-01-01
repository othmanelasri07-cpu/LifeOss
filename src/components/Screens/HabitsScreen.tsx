import { useMemo } from 'react';
import { Flame, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { AppState } from '../../types';
import type { Translations } from '../../i18n/translations';
import { getTodayIso, getWeekDates } from '../../utils/format';
import { HABIT_COLOR_STYLES, HabitIconView } from '../TactileUI';

interface HabitsScreenProps {
  state: AppState;
  t: Translations;
  onToggleHabit: (id: string) => void;
  onOpenNewHabit: () => void;
  onDeleteHabit: (id: string) => void;
}

export function HabitsScreen({ state, t, onToggleHabit, onOpenNewHabit, onDeleteHabit }: HabitsScreenProps) {
  const today = getTodayIso();
  const weekDates = useMemo(() => getWeekDates(today), [today]);

  const weeklyCompletedCount = useMemo(() => {
    const weekSet = new Set(weekDates);
    return state.habits.reduce(
      (sum, h) => sum + h.completedDates.filter((d) => weekSet.has(d)).length,
      0
    );
  }, [state.habits, weekDates]);

  const weeklyXpTotal = state.stats.weeklyXp.reduce((a, b) => a + b, 0);
  const maxBar = Math.max(20, ...state.stats.weeklyXp);
  const todayIdx = weekDates.indexOf(today);

  return (
    <div className="lifeos-habits-screen px-4 md:px-8 pt-5 pb-[160px] md:pb-10 space-y-5">
      {/* Header */}
      <div className="lifeos-habits-header flex items-center justify-between gap-2">
        <h1 className="text-[28px] leading-[34px] font-extrabold text-on-surface tracking-tight">
          {t.habitsTitle}
        </h1>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="rounded-full border-2 border-b-[3px] border-fox-orange bg-fox-orange-tint px-3 py-1.5 flex items-center gap-1.5 shrink-0">
            <Flame className="w-4 h-4 text-fox-orange fill-fox-orange" />
            <span className="text-[12px] font-extrabold text-fox-orange-text tabular-nums">{t.bestStreakBadge(state.stats.bestStreak)}</span>
          </div>
          <div className="rounded-full border-2 border-b-[3px] border-macaw-blue bg-macaw-blue-tint px-3 py-1.5 flex items-center gap-1.5 shrink-0">
            <ShieldCheck className="w-4 h-4 text-macaw-blue-text"/>
            <span className="text-[11px] font-extrabold text-macaw-blue-text tabular-nums">{t.streakFreezeCount(state.stats.streakFreezes)}</span>
          </div>
        </div>
      </div>

      {/* Weekly XP Momentum Chart Card */}
      <div className="lifeos-habits-momentum rounded-[24px] border-2 border-b-[4px] border-beetle-purple bg-beetle-purple-tint/45 p-4 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="text-start">
            <h2 className="text-[18px] font-extrabold text-beetle-purple-text">{t.weeklyXpMomentum}</h2>
            <p className="text-[13px] font-semibold text-on-surface-muted tabular-nums">
              {t.habitsCompletedWeek(weeklyCompletedCount)}
            </p>
          </div>
          <span className="rounded-full border-2 border-beetle-purple bg-white px-3 py-1 text-[12px] font-extrabold text-beetle-purple-text tabular-nums shrink-0">
            +{weeklyXpTotal} {t.xpUnit}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-[88px] border-b-2 border-border-subtle">
          {state.stats.weeklyXp.map((xp, idx) => {
            const pct = xp === 0 ? 0 : Math.max(18, Math.round((xp / maxBar) * 100));
            const isToday = idx === todayIdx;
            return (
              <div key={idx} className="flex flex-col items-center justify-end h-full gap-1.5">
                <div className="w-full flex-1 flex items-end justify-center">
                  <div
                    className={`w-full max-w-[34px] rounded-t-[10px] transition-[height] duration-300 ease-out ${pct > 0 ? 'border-b-[3px]' : 'border-b-0'} ${
                      isToday
                        ? 'bg-feather-green border-feather-green-edge'
                        : 'bg-beetle-purple/85 border-beetle-purple-edge'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className={`text-[11px] font-extrabold ${isToday ? 'text-feather-green-text' : 'text-on-surface-muted'}`}>
                  {t.daysShort[idx]}
                </span>
              </div>
            );
          })}
        </div>
        <p className="text-[10px] font-bold text-on-surface-muted text-start">0 XP</p>
      </div>

      {/* Habit Cards */}
      {state.habits.length === 0 ? (
        <div className="tactile-card p-6 text-center space-y-2">
          <p className="text-[14px] font-bold text-on-surface-muted">
            {t.noHabits}
          </p>
        </div>
      ) : (
        <div className="lifeos-habits-list grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.habits.map((habit) => {
            const doneToday = habit.completedDates.includes(today);
            const cs = HABIT_COLOR_STYLES[habit.color];
            return (
              <div key={habit.id} className="tactile-card p-4 space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${cs.tint} ${cs.text}`}>
                    <HabitIconView icon={habit.icon} className="w-6 h-6" />
                  </div>

                  <div className="flex-1 min-w-0 text-start">
                    <p className="text-[16px] font-extrabold text-on-surface truncate">{habit.title}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Flame className="w-3.5 h-3.5 text-fox-orange fill-fox-orange" />
                      <span className="text-[12px] font-extrabold text-fox-orange-text tabular-nums">
                        {habit.streak}
                        {t.dayUnit === 'j' ? ' j' : ` ${habit.streak === 1 ? t.dayUnit : t.daysUnit}`}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteHabit(habit.id)}
                    aria-label={t.delete}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-muted/40 hover:text-cardinal-red hover:bg-cardinal-red-tint shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* 7-day dot tracker with Polish #4: subtle centered localized day labels */}
                <div className="flex items-center justify-between gap-2">
                  <div className="grid grid-cols-7 gap-2 flex-1 max-w-[230px]">
                    {weekDates.map((iso, idx) => {
                      const completed = habit.completedDates.includes(iso);
                      const isToday = iso === today;
                      return (
                        <div key={iso} className="flex flex-col items-center gap-1">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-150 ${
                              completed
                                ? 'bg-feather-green border-2 border-feather-green-edge animate-pop-bounce'
                                : isToday
                                  ? 'bg-white border-2 border-dashed border-beetle-purple'
                                  : 'bg-surface-subtle border-2 border-border-subtle'
                            }`}
                          />
                          <span
                            className={`text-[10px] font-extrabold leading-none text-center ${
                              isToday ? 'text-on-surface' : 'text-on-surface-muted'
                            }`}
                          >
                            {t.daysShort[idx]}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleHabit(habit.id)}
                    className={`tactile-btn rounded-full border-b-4 px-5 py-2.5 text-[14px] font-extrabold text-white min-h-[44px] shrink-0 ${
                      doneToday
                        ? 'bg-feather-green-fill border-feather-green-fill-edge'
                        : 'bg-beetle-purple-fill border-beetle-purple-fill-edge'
                      }`}
                  >
                    {doneToday ? t.done : t.checkIn}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create New Habit CTA */}
      <button
        type="button"
        onClick={onOpenNewHabit}
        className="tactile-btn w-full rounded-[16px] bg-beetle-purple-fill border-b-4 border-beetle-purple-fill-edge py-3.5 text-[15px] font-extrabold text-white flex items-center justify-center gap-2 min-h-[52px]"
      >
        <Plus className="w-5 h-5 stroke-[3]" />
        <span>{String(t.createNewHabit || 'Create new habit').replace(/^\+\s*/, '').toUpperCase()}</span>
      </button>
    </div>
  );
}