export type Language = 'en' | 'fr' | 'ar';
export type Currency = 'MAD' | 'EUR' | 'USD';
export type TimeFormat = '24h' | '12h';
export type ThemeMode = 'light' | 'dark';
export type Screen = 'today' | 'finance' | 'plans' | 'habits' | 'social' | 'profile' | 'settings' | 'auth' | 'onboarding' | 'tutorial';
export type QuickAddTab = 'transaction' | 'task' | 'habit' | 'goal';

export type TransactionType = 'expense' | 'income';
export type TransactionCategory = 'food' | 'transport' | 'bills' | 'shopping' | 'health' | 'income' | 'other';

export interface Transaction {
  id: string;
  type: TransactionType;
  category: TransactionCategory;
  amount: number; // stored in MAD base
  title: string;
  note?: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  createdAt: number;
}

export type GoalColor = 'gold' | 'green' | 'blue' | 'purple';
export type GoalIcon = 'laptop' | 'shield' | 'plane' | 'target';

export interface SavingsGoal {
  id: string;
  title: string;
  target: number; // stored in MAD base
  saved: number; // stored in MAD base
  icon: GoalIcon;
  color: GoalColor;
  updatedAt: number;
}

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskPeriod = 'morning' | 'afternoon' | 'evening' | 'bills';

export interface TaskItem {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  time?: string; // HH:mm
  priority: TaskPriority;
  category: string; // e.g. 'bill' | 'plan' | 'personal' | 'work'
  amount?: number; // stored in MAD base
  recurring?: string; // e.g. 'monthly' | ''
  completed: boolean;
  period: TaskPeriod;
  createdAt: number;
}

export type HabitIcon = 'walk' | 'receipt' | 'water' | 'study' | 'book' | 'savings' | 'sparkles';
export type HabitColor = 'green' | 'blue' | 'purple' | 'orange' | 'gold' | 'red';

export interface HabitItem {
  id: string;
  title: string;
  icon: HabitIcon;
  color: HabitColor;
  streak: number;
  completedDates: string[]; // YYYY-MM-DD
  createdAt: number;
}

export interface UserSettings {
  currency: Currency;
  language: Language;
  timeFormat: TimeFormat;
  theme: ThemeMode;
  dailyReminderTime: string; // HH:mm
  pushNotifications: boolean;
  streakFreezeAlerts: boolean;
  soundHaptics: boolean;
}

export interface UserStats {
  xp: number; // total lifetime XP
  dailyXp: number; // today's XP
  streak: number;
  bestStreak: number;
  streakFreezes: number;
  monthlyBudget: number; // in MAD base
  weeklyXp: number[]; // Mon..Sun (7 entries)
  guestBannerDismissed?: boolean;
}

export interface UserProfile {
  username: string;
  birthday: string; // YYYY-MM-DD or ''
  onboardingCompleted: boolean;
  tutorialCompleted: boolean;
}

export interface AppState {
  profile: UserProfile;
  transactions: Transaction[];
  goals: SavingsGoal[];
  tasks: TaskItem[];
  habits: HabitItem[];
  settings: UserSettings;
  stats: UserStats;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'green' | 'blue' | 'purple' | 'gold' | 'red';
}

export interface AuthUserInfo {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

// Permission states
export type PermissionState = 'granted' | 'denied' | 'default' | 'unsupported' | 'restricted';

// Permission management
export interface PermissionManagement {
  notifications: PermissionState;
  push: PermissionState;
  reminders: PermissionState;
  cookie: PermissionState;
  analytics: PermissionState;
  personalization: PermissionState;
}

// Reminder item
export interface ReminderItem {
  id: string;
  title: string;
  type: 'habit' | 'task' | 'goal' | 'daily_quest' | 'weekly_challenge' | 'savings_goal' | 'financial_calendar' | 'recurring_expense';
  dueDate: string; // YYYY-MM-DD
  time?: string; // HH:mm
  repeat?: 'daily' | 'weekly' | 'monthly' | 'none';
  enabled: boolean;
  category?: string;
  note?: string;
}

// Cookie consent state
export type CookieConsentState = {
  essential: boolean;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
};