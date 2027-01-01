import type { AppState } from '../types';

export function createEmptyState(): AppState {
  return {
    profile: {
      username: '',
      birthday: '',
      onboardingCompleted: false,
      tutorialCompleted: false,
    },
    settings: {
      currency: 'MAD',
      language: 'en',
      timeFormat: '24h',
      theme: 'light',
      dailyReminderTime: '09:00',
      pushNotifications: true,
      streakFreezeAlerts: true,
      soundHaptics: true,
    },
    stats: {
      xp: 0,
      dailyXp: 0,
      streak: 0,
      bestStreak: 0,
      streakFreezes: 1,
      monthlyBudget: 0,
      weeklyXp: [0, 0, 0, 0, 0, 0, 0],
      guestBannerDismissed: false,
    },
    transactions: [],
    goals: [],
    tasks: [],
    habits: [],
  };
}

export const createSeedState = createEmptyState;
