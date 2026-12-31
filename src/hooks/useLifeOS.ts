import { useCallback, useEffect, useState } from 'react';
import type {
  AppState,
  AuthUserInfo,
  HabitItem,
  Language,
  SavingsGoal,
  TaskItem,
  ToastMessage,
  Transaction,
  UserSettings,
} from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import type { Translations } from '../i18n/translations';

const STORAGE_KEY = 'lifeos_app_state_v1';

const DEFAULT_SETTINGS: UserSettings = {
  currency: 'MAD',
  language: 'en',
  timeFormat: '24h',
  theme: 'light',
  dailyReminderTime: '09:00',
  pushNotifications: false,
  streakFreezeAlerts: true,
  soundHaptics: true,
};

const DEFAULT_STATE: AppState = {
  profile: {
    username: 'Guest',
    birthday: '',
    onboardingCompleted: false,
  },
  transactions: [],
  goals: [],
  tasks: [],
  habits: [],
  settings: DEFAULT_SETTINGS,
  stats: {
    xp: 0,
    dailyXp: 0,
    streak: 0,
    bestStreak: 0,
    monthlyBudget: 3000,
    weeklyXp: [0, 0, 0, 0, 0, 0, 0],
    guestBannerDismissed: false,
  },
};

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile ?? {}) },
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function getSafeTranslations(lang: Language | undefined): Translations {
  const dict = TRANSLATIONS as unknown as Record<string, Translations | undefined>;
  if (lang && dict[lang] && typeof dict[lang] === 'object' && 'taskAddedToast' in dict[lang]!) {
    return dict[lang] as Translations;
  }
  if (dict['en'] && typeof dict['en'] === 'object' && 'taskAddedToast' in dict['en']!) {
    return dict['en'] as Translations;
  }
  return TRANSLATIONS;
}

export function useLifeOS() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [guestActive, setGuestActive] = useState<boolean>(true);
  const [profileReady, setProfileReady] = useState<boolean>(true);
  const [showMergePrompt, setShowMergePrompt] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const lang: Language = state.settings.language ?? 'en';
  const safeT: Translations = getSafeTranslations(lang);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'green') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 2800);
  }, []);

  const addXp = useCallback((amount: number) => {
    setState((prev) => {
      const todayIndex = (new Date().getDay() + 6) % 7;
      const weeklyXp = [...prev.stats.weeklyXp];
      weeklyXp[todayIndex] = (weeklyXp[todayIndex] ?? 0) + amount;
      return {
        ...prev,
        stats: {
          ...prev.stats,
          xp: prev.stats.xp + amount,
          dailyXp: prev.stats.dailyXp + amount,
          weeklyXp,
        },
      };
    });
  }, []);

  const addTransaction = useCallback(
    (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
      const newTx: Transaction = {
        ...tx,
        id: `tx_${Date.now()}`,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        transactions: [newTx, ...prev.transactions],
      }));
      addXp(10);
      showToast(safeT.txAddedToast || 'Transaction added (+10 XP)', 'green');
    },
    [addXp, showToast, safeT.txAddedToast],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((item) => item.id !== id),
      }));
      showToast(safeT.txDeletedToast || 'Transaction deleted', 'red');
    },
    [showToast, safeT.txDeletedToast],
  );

  const addGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id' | 'updatedAt'>) => {
      const newGoal: SavingsGoal = {
        ...goal,
        id: `goal_${Date.now()}`,
        updatedAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        goals: [newGoal, ...prev.goals],
      }));
      addXp(10);
      showToast(safeT.addGoal || 'Goal added', 'gold');
    },
    [addXp, showToast, safeT.addGoal],
  );

  const topUpGoal = useCallback(
    (id: string, amount: number) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === id ? { ...g, saved: g.saved + amount, updatedAt: Date.now() } : g,
        ),
      }));
      addXp(15);
      const msg =
        typeof safeT.goalToppedUpToast === 'function'
          ? safeT.goalToppedUpToast(amount)
          : `+${amount} saved!`;
      showToast(msg, 'gold');
    },
    [addXp, showToast, safeT],
  );

  const addTask = useCallback(
    (task: Omit<TaskItem, 'id' | 'createdAt' | 'completed'>) => {
      const newTask: TaskItem = {
        ...task,
        id: `task_${Date.now()}`,
        completed: false,
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
      addXp(5);
      showToast(safeT.taskAddedToast || 'Task added (+5 XP)', 'blue');
    },
    [addXp, showToast, safeT.taskAddedToast],
  );

  const toggleTask = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tItem) =>
          tItem.id === id ? { ...tItem, completed: !tItem.completed } : tItem,
        ),
      }));
      addXp(5);
    },
    [addXp],
  );

  const deleteTask = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((tItem) => tItem.id !== id),
      }));
      showToast(safeT.taskDeletedToast || 'Task deleted', 'red');
    },
    [showToast, safeT.taskDeletedToast],
  );

  const addHabit = useCallback(
    (habit: Omit<HabitItem, 'id' | 'createdAt' | 'streak' | 'completedDates'>) => {
      const newHabit: HabitItem = {
        ...habit,
        id: `habit_${Date.now()}`,
        streak: 0,
        completedDates: [],
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        habits: [newHabit, ...prev.habits],
      }));
      addXp(10);
      showToast(safeT.habitAddedToast || 'Habit added (+10 XP)', 'purple');
    },
    [addXp, showToast, safeT.habitAddedToast],
  );

  const toggleHabitDate = useCallback(
    (id: string, dateIso: string) => {
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== id) return h;
          const exists = h.completedDates.includes(dateIso);
          const completedDates = exists
            ? h.completedDates.filter((d) => d !== dateIso)
            : [...h.completedDates, dateIso];
          const streak = exists ? Math.max(0, h.streak - 1) : h.streak + 1;
          return { ...h, completedDates, streak };
        }),
      }));
      addXp(10);
    },
    [addXp],
  );

  const deleteHabit = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== id),
      }));
      showToast(safeT.habitDeletedToast || 'Habit deleted', 'red');
    },
    [showToast, safeT.habitDeletedToast],
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const updateProfile = useCallback((patch: Partial<AppState['profile']>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const completeOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, onboardingCompleted: true },
    }));
  }, []);

  const resetLocalData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    showToast(safeT.dataResetToast || 'Local data reset.', 'red');
  }, [showToast, safeT.dataResetToast]);

  const signOutUser = useCallback(async () => {
    setUser(null);
    setGuestActive(false);
    setShowMergePrompt(false);
    showToast(safeT.logout || 'Signed out', 'blue');
  }, [showToast, safeT.logout]);

  const continueAsGuest = useCallback(() => {
    setGuestActive(true);
    setProfileReady(true);
  }, []);

  return {
    state,
    setState,
    user,
    setUser,
    guestActive,
    setGuestActive,
    profileReady,
    onboarded: state.profile.onboardingCompleted,
    showMergePrompt,
    setShowMergePrompt,
    toast,
    showToast,
    t: safeT,
    safeT,
    addTransaction,
    deleteTransaction,
    addGoal,
    topUpGoal,
    addTask,
    toggleTask,
    deleteTask,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    updateSettings,
    updateProfile,
    completeOnboarding,
    resetLocalData,
    signOutUser,
    continueAsGuest,
  };
}