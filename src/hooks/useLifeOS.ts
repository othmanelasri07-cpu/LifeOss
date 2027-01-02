import { useCallback, useEffect, useRef, useState } from 'react';
import { createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut as firebaseSignOut, updateProfile as updateFirebaseProfile } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import type {
  AppState,
  AuthUserInfo,
  Currency,
  HabitItem,
  Language,
  SavingsGoal,
  TaskItem,
  ToastMessage,
  Transaction,
  UserSettings,
  PermissionManagement,
  ReminderItem,
  CookieConsentState,
  PermissionState,
  ThemeMode,
} from '../types';
import { getLocaleTranslations } from '../i18n/dictionaries';
import type { Translations } from '../i18n/translations';
import { exportDataToCsv, getTodayIso } from '../utils/format';
import { recordLifeOSActivity } from '../lib/activity';
import { claimUsername } from '../lib/social';

const STORAGE_KEY = 'lifeos_app_state_v1';
const REMINDERS_KEY = 'lifeos_reminders_v1';
const COOKIE_CONSENT_KEY = 'lifeos_cookie_consent_v1';
const GUEST_SESSION_KEY = 'lifeos_guest_session_v1';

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
    tutorialCompleted: false,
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
    streakFreezes: 1,
    monthlyBudget: 3000,
    weeklyXp: [0, 0, 0, 0, 0, 0, 0],
    guestBannerDismissed: false,
  },
};

function loadGuestSession(): boolean {
  try {
    return localStorage.getItem(GUEST_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadInitialState(): AppState {
  try {
    const currentRaw = localStorage.getItem(STORAGE_KEY);
    // Migrate the previous guest cache without deleting the original until the new copy is written.
    const legacyRaw = localStorage.getItem('lifeos_state_v4');
    const raw = currentRaw || legacyRaw;
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const migrated: AppState = {
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile ?? {}) },
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats ?? {}) },
    };
    if (!currentRaw && legacyRaw) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated)); } catch { /* keep migrated data in memory */ }
    }
    return migrated;
  } catch {
    return DEFAULT_STATE;
  }
}


function loadReminders(): ReminderItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(REMINDERS_KEY) || '[]') as unknown;
    return Array.isArray(value) ? value as ReminderItem[] : [];
  } catch {
    return [];
  }
}

function loadCookieConsent(): CookieConsentState {
  try {
    const value = JSON.parse(localStorage.getItem(COOKIE_CONSENT_KEY) || 'null') as Partial<CookieConsentState> | null;
    return {
      essential: true,
      functional: value?.functional === true,
      analytics: value?.analytics === true,
      marketing: value?.marketing === true,
    };
  } catch {
    return { essential: true, functional: false, analytics: false, marketing: false };
  }
}

/**
 * Missing translations must remain visible during QA without crashing a screen.
 * Function-valued labels get a callable fallback as well as string labels.
 */
const FUNCTION_TRANSLATION_KEYS = new Set([
  'streakDays',
  'tasksCount',
  'budgetSpentPct',
  'activeCount',
  'goalToppedUpToast',
  'authSubtitle',
  'bestStreakBadge',
  'habitsCompletedWeek',
]);

const ARRAY_TRANSLATION_KEYS = new Set(['daysShort', 'weekdaysShort']);

function getSafeTranslations(_lang: Language | undefined): Translations {
  return new Proxy(getLocaleTranslations(_lang === 'fr' || _lang === 'ar' ? _lang : 'en'), {
    get(target, property, receiver) {
      if (typeof property !== 'string') return Reflect.get(target, property, receiver);
      const value = Reflect.get(target, property, receiver) as unknown;
      if (value !== undefined && value !== null) return value;
      if (import.meta.env.DEV) console.warn(`[LifeOS i18n] Missing translation: ${property}`);
      if (FUNCTION_TRANSLATION_KEYS.has(property)) {
        return (..._args: unknown[]) => `[missing: ${property}]`;
      }
      if (ARRAY_TRANSLATION_KEYS.has(property)) return ['?'];
      return `[missing: ${property}]`;
    },
  });
}

export function useLifeOS() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [user, setUser] = useState<AuthUserInfo | null>(null);
  const [guestActive, setGuestActive] = useState<boolean>(() => loadGuestSession());
  const [profileReady, setProfileReady] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingRequestCount, setPendingRequestCount] = useState(0);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const guestSessionRef = useRef(loadGuestSession());
  const cloudSyncEnabledRef = useRef(false);
  // The account whose data is currently on screen. A change means a different
  // person signed in, and nothing from the previous account may stay visible.
  const signedInUidRef = useRef<string | null>(null);
  // Keep deliberate local theme/language choices until Firestore confirms those exact values.
  const localThemeOverrideRef = useRef<ThemeMode | null>(null);
  const localLanguageOverrideRef = useRef<Language | null>(null);
  const localCurrencyOverrideRef = useRef<Currency | null>(null);
  const lastSyncedStateRef = useRef<{ uid: string; state: AppState } | null>(null);
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);
  const [permissions, setPermissions] = useState<PermissionManagement>(() => {
    const permission: PermissionState = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
    return { notifications: permission, push: permission, reminders: permission, cookie: 'default', analytics: 'default', personalization: 'default' };
  });
  const [reminders, setReminders] = useState<ReminderItem[]>(() => loadReminders());
  const [cookieConsent, setCookieConsent] = useState<CookieConsentState>(() => loadCookieConsent());
  const [showMergePrompt, setShowMergePrompt] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);


  // Firebase authentication is the source of truth for signed-in sessions.
  useEffect(() => {
    const firebaseAuth = auth;
    const firestore = db;
    if (!firebaseAuth || !firestore) {
      setAuthLoading(false);
      setProfileReady(true);
      return;
    }
    const authReadyFallback = window.setTimeout(() => {
      setAuthLoading(false);
      setProfileReady(true);
    }, 4000);
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      setAuthLoading(false);
      setAuthError(null);
      if (!firebaseUser) {
        window.clearTimeout(authReadyFallback);
        setUser(null);
        cloudSyncEnabledRef.current = false;
        // A late initial auth callback must not cancel an explicit guest choice.
        if (guestSessionRef.current) {
          setGuestActive(true);
          setProfileReady(true);
          return;
        }
        setGuestActive(false);
        setProfileReady(true);
        return;
      }

      // A different account must not inherit the previous one's screen: drop the
      // in-memory state and the local copy before any read for the new uid starts,
      // so a slow or failed read leaves an empty app, never someone else's data.
      if (signedInUidRef.current !== firebaseUser.uid) {
        signedInUidRef.current = firebaseUser.uid;
        try {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem('lifeos_state_v4');
        } catch { /* storage is optional */ }
        setState(DEFAULT_STATE);
        setReminders([]);
        setShowMergePrompt(false);
      }
      setUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
      });
      setGuestActive(false);
      setProfileReady(false);
      try {
        const userRef = doc(firestore, 'users', firebaseUser.uid);
        const currentState = stateRef.current;
        const guestHasData = guestSessionRef.current &&
          (currentState.transactions.length > 0 || currentState.goals.length > 0 || currentState.tasks.length > 0 || currentState.habits.length > 0);
        // One round trip instead of two: the profile document and the four
        // collections are requested together, which is where boot time was going.
        const collectionsPromise = guestHasData ? null : Promise.all([
          getDocs(collection(firestore, 'users', firebaseUser.uid, 'transactions')),
          getDocs(collection(firestore, 'users', firebaseUser.uid, 'goals')),
          getDocs(collection(firestore, 'users', firebaseUser.uid, 'tasks')),
          getDocs(collection(firestore, 'users', firebaseUser.uid, 'habits')),
        ]);
        const userSnap = await getDoc(userRef);
        if (guestHasData) {
          cloudSyncEnabledRef.current = false;
          setShowMergePrompt(true);
        } else {
          cloudSyncEnabledRef.current = true;
          const [txSnap, goalSnap, taskSnap, habitSnap] = await collectionsPromise!;
          const profile = userSnap.exists() ? userSnap.data() : {};
          // The account document is the name he set inside the app; the auth
          // display name can lag behind it (or be empty for older accounts).
          const accountName = typeof profile.username === 'string' && profile.username.trim()
            ? profile.username.trim()
            : typeof profile.displayName === 'string' && profile.displayName.trim()
              ? profile.displayName.trim()
              : firebaseUser.displayName || '';
          if (accountName && accountName !== firebaseUser.displayName) {
            setUser((previous) => (previous ? { ...previous, displayName: accountName } : previous));
          }
          setState({
            profile: {
              ...DEFAULT_STATE.profile,
              username: typeof profile.username === 'string' ? profile.username : firebaseUser.displayName || 'User',
              birthday: typeof profile.birthday === 'string' ? profile.birthday : '',
              onboardingCompleted: profile.onboardingCompleted === true || localStorage.getItem(`lifeos_onboarded_v4:${firebaseUser.uid}`) === 'true',
              tutorialCompleted: typeof profile.tutorialCompleted === 'boolean' ? profile.tutorialCompleted : profile.onboardingCompleted === true,
            },
            settings: {
              ...DEFAULT_SETTINGS,
              currency: profile.currency === 'EUR' || profile.currency === 'USD' ? profile.currency : 'MAD',
              language: profile.language === 'fr' || profile.language === 'ar' ? profile.language : 'en',
              timeFormat: profile.timeFormat === '12h' ? '12h' : '24h',
              theme: profile.theme === 'dark' ? 'dark' : 'light',
              dailyReminderTime: typeof profile.dailyReminderTime === 'string' ? profile.dailyReminderTime : '09:00',
              pushNotifications: profile.pushNotifications === true,
              streakFreezeAlerts: profile.streakFreezeAlerts !== false,
              soundHaptics: profile.soundHaptics !== false,
            },
            stats: {
              ...DEFAULT_STATE.stats,
              xp: Number(profile.xp) || 0,
              dailyXp: Number(profile.dailyXp) || 0,
              streak: Number(profile.streak) || 0,
              bestStreak: Number(profile.bestStreak) || 0,
              streakFreezes: typeof profile.streakFreezes === 'number' ? Math.max(0, profile.streakFreezes) : 1,
              monthlyBudget: Number(profile.monthlyBudget) || 3000,
              weeklyXp: Array.isArray(profile.weeklyXp) && profile.weeklyXp.length === 7 ? profile.weeklyXp : DEFAULT_STATE.stats.weeklyXp,
              guestBannerDismissed: profile.guestBannerDismissed === true,
            },
            transactions: txSnap.docs.map((item) => ({ ...item.data(), id: item.id }) as Transaction),
            goals: goalSnap.docs.map((item) => ({ ...item.data(), id: item.id }) as SavingsGoal),
            tasks: taskSnap.docs.map((item) => ({ ...item.data(), id: item.id }) as TaskItem),
            habits: habitSnap.docs.map((item) => ({ ...item.data(), id: item.id }) as HabitItem),
          });
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              displayName: firebaseUser.displayName || '',
              username: firebaseUser.displayName || 'User',
              email: firebaseUser.email || '',
              onboardingCompleted: false,
              tutorialCompleted: false,
              currency: DEFAULT_SETTINGS.currency,
              language: DEFAULT_SETTINGS.language,
              timeFormat: DEFAULT_SETTINGS.timeFormat,
              theme: DEFAULT_SETTINGS.theme,
              dailyReminderTime: DEFAULT_SETTINGS.dailyReminderTime,
              pushNotifications: false,
              streakFreezeAlerts: true,
              soundHaptics: true,
              xp: 0, dailyXp: 0, streak: 0, bestStreak: 0, streakFreezes: 1,
              monthlyBudget: DEFAULT_STATE.stats.monthlyBudget,
              weeklyXp: DEFAULT_STATE.stats.weeklyXp,
              updatedAt: new Date().toISOString(),
            });
          }
        }
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : 'Could not load cloud data.');
      } finally {
        window.clearTimeout(authReadyFallback);
        setProfileReady(true);
      }
    });
    return () => {
      window.clearTimeout(authReadyFallback);
      unsubscribe();
    };
  }, []);


  // Listen for remote edits so changes made on another signed-in device appear here.
  useEffect(() => {
    const firestore = db;
    if (!user || !firestore || !profileReady || !cloudSyncEnabledRef.current) return;
    const userRef = doc(firestore, 'users', user.uid);
    const unsubscribeUser = onSnapshot(userRef, (snapshot) => {
      if (!snapshot.exists()) return;
      const profile = snapshot.data();
      setState((prev) => {
        const next: AppState = {
          ...prev,
          profile: {
            ...prev.profile,
            username: typeof profile.username === 'string' ? profile.username : prev.profile.username,
            birthday: typeof profile.birthday === 'string' ? profile.birthday : prev.profile.birthday,
            onboardingCompleted: typeof profile.onboardingCompleted === 'boolean' ? profile.onboardingCompleted : prev.profile.onboardingCompleted,
            tutorialCompleted: typeof profile.tutorialCompleted === 'boolean' ? profile.tutorialCompleted : prev.profile.tutorialCompleted,
          },
          settings: {
            ...prev.settings,
            currency: localCurrencyOverrideRef.current ?? (profile.currency === 'EUR' || profile.currency === 'USD' ? profile.currency : profile.currency === 'MAD' ? 'MAD' : prev.settings.currency),
            language: localLanguageOverrideRef.current ?? (profile.language === 'fr' || profile.language === 'ar' ? profile.language : profile.language === 'en' ? 'en' : prev.settings.language),
            timeFormat: profile.timeFormat === '12h' ? '12h' : profile.timeFormat === '24h' ? '24h' : prev.settings.timeFormat,
            theme: localThemeOverrideRef.current ?? (profile.theme === 'dark' ? 'dark' : profile.theme === 'light' ? 'light' : prev.settings.theme),
            dailyReminderTime: typeof profile.dailyReminderTime === 'string' ? profile.dailyReminderTime : prev.settings.dailyReminderTime,
            pushNotifications: typeof profile.pushNotifications === 'boolean' ? profile.pushNotifications : prev.settings.pushNotifications,
            streakFreezeAlerts: typeof profile.streakFreezeAlerts === 'boolean' ? profile.streakFreezeAlerts : prev.settings.streakFreezeAlerts,
            soundHaptics: typeof profile.soundHaptics === 'boolean' ? profile.soundHaptics : prev.settings.soundHaptics,
          },
          stats: {
            ...prev.stats,
            xp: typeof profile.xp === 'number' ? profile.xp : prev.stats.xp,
            dailyXp: typeof profile.dailyXp === 'number' ? profile.dailyXp : prev.stats.dailyXp,
            streak: typeof profile.streak === 'number' ? profile.streak : prev.stats.streak,
            bestStreak: typeof profile.bestStreak === 'number' ? profile.bestStreak : prev.stats.bestStreak,
            streakFreezes: typeof profile.streakFreezes === 'number' ? Math.max(0, profile.streakFreezes) : prev.stats.streakFreezes,
            monthlyBudget: typeof profile.monthlyBudget === 'number' ? profile.monthlyBudget : prev.stats.monthlyBudget,
            weeklyXp: Array.isArray(profile.weeklyXp) && profile.weeklyXp.length === 7 ? profile.weeklyXp : prev.stats.weeklyXp,
            guestBannerDismissed: typeof profile.guestBannerDismissed === 'boolean' ? profile.guestBannerDismissed : prev.stats.guestBannerDismissed,
          },
        };
        return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
      });
      // Release the optimistic override only after the cloud echoes the selected language.
      if (!snapshot.metadata.hasPendingWrites && localLanguageOverrideRef.current && profile.language === localLanguageOverrideRef.current) {
        localLanguageOverrideRef.current = null;
      }
      // Keep the selected currency until Firestore echoes the same value.
      if (localCurrencyOverrideRef.current && profile.currency === localCurrencyOverrideRef.current) {
        localCurrencyOverrideRef.current = null;
      }
    }, (error) => setAuthError(error.message));

    const unsubscribeTransactions = onSnapshot(collection(firestore, 'users', user.uid, 'transactions'), (snapshot) => {
      const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as Transaction);
      setState((prev) => JSON.stringify(prev.transactions) === JSON.stringify(items) ? prev : { ...prev, transactions: items });
    }, (error) => setAuthError(error.message));

    const unsubscribeGoals = onSnapshot(collection(firestore, 'users', user.uid, 'goals'), (snapshot) => {
      const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as SavingsGoal);
      setState((prev) => JSON.stringify(prev.goals) === JSON.stringify(items) ? prev : { ...prev, goals: items });
    }, (error) => setAuthError(error.message));

    const unsubscribeTasks = onSnapshot(collection(firestore, 'users', user.uid, 'tasks'), (snapshot) => {
      const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as TaskItem);
      setState((prev) => JSON.stringify(prev.tasks) === JSON.stringify(items) ? prev : { ...prev, tasks: items });
    }, (error) => setAuthError(error.message));

    const unsubscribeHabits = onSnapshot(collection(firestore, 'users', user.uid, 'habits'), (snapshot) => {
      const items = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as HabitItem);
      setState((prev) => JSON.stringify(prev.habits) === JSON.stringify(items) ? prev : { ...prev, habits: items });
    }, (error) => setAuthError(error.message));

    return () => {
      unsubscribeUser();
      unsubscribeTransactions();
      unsubscribeGoals();
      unsubscribeTasks();
      unsubscribeHabits();
    };
  }, [user?.uid, profileReady, showMergePrompt]);

  // Persist only changed Firestore documents. This avoids rewriting every collection
  // for a single check-in, XP tick, or settings change.
  useEffect(() => {
    const firestore = db;
    if (!user || !firestore || !profileReady || !cloudSyncEnabledRef.current) return;
    const timer = window.setTimeout(() => {
      syncQueueRef.current = syncQueueRef.current.then(async () => {
        try {
          const previous = lastSyncedStateRef.current?.uid === user.uid
            ? lastSyncedStateRef.current.state
            : null;
          const batch = writeBatch(firestore);
          let hasWrites = false;
          const userPayload = {
            displayName: user.displayName || '',
            username: state.profile.username,
            photoURL: user.photoURL || '',
            birthday: state.profile.birthday,
            onboardingCompleted: state.profile.onboardingCompleted,
            tutorialCompleted: state.profile.tutorialCompleted,
            email: user.email || '',
            currency: state.settings.currency,
            language: state.settings.language,
            timeFormat: state.settings.timeFormat,
            theme: state.settings.theme,
            dailyReminderTime: state.settings.dailyReminderTime,
            pushNotifications: state.settings.pushNotifications,
            streakFreezeAlerts: state.settings.streakFreezeAlerts,
            soundHaptics: state.settings.soundHaptics,
            xp: state.stats.xp,
            dailyXp: state.stats.dailyXp,
            streak: state.stats.streak,
            bestStreak: state.stats.bestStreak,
            streakFreezes: state.stats.streakFreezes,
            monthlyBudget: state.stats.monthlyBudget,
            weeklyXp: state.stats.weeklyXp,
            guestBannerDismissed: state.stats.guestBannerDismissed === true,
          };
          const previousUserPayload = previous ? {
            displayName: user.displayName || '',
            username: previous.profile.username,
            photoURL: user.photoURL || '',
            birthday: previous.profile.birthday,
            onboardingCompleted: previous.profile.onboardingCompleted,
            tutorialCompleted: previous.profile.tutorialCompleted,
            email: user.email || '',
            currency: previous.settings.currency,
            language: previous.settings.language,
            timeFormat: previous.settings.timeFormat,
            theme: previous.settings.theme,
            dailyReminderTime: previous.settings.dailyReminderTime,
            pushNotifications: previous.settings.pushNotifications,
            streakFreezeAlerts: previous.settings.streakFreezeAlerts,
            soundHaptics: previous.settings.soundHaptics,
            xp: previous.stats.xp,
            dailyXp: previous.stats.dailyXp,
            streak: previous.stats.streak,
            bestStreak: previous.stats.bestStreak,
            streakFreezes: previous.stats.streakFreezes,
            monthlyBudget: previous.stats.monthlyBudget,
            weeklyXp: previous.stats.weeklyXp,
            guestBannerDismissed: previous.stats.guestBannerDismissed === true,
          } : null;
          const userPatch = previousUserPayload
            ? Object.fromEntries(Object.entries(userPayload).filter(([key, value]) =>
                JSON.stringify(value) !== JSON.stringify(previousUserPayload[key as keyof typeof previousUserPayload]),
              ))
            : userPayload;
          if (Object.keys(userPatch).length > 0) {
            batch.set(doc(firestore, 'users', user.uid), {
              ...userPatch,
              updatedAt: serverTimestamp(),
            }, { merge: true });
            hasWrites = true;
          }

          if (state.profile.onboardingCompleted && /^[a-z0-9_]{3,20}$/.test(state.profile.username)) {
            const publicPayload = {
              uid: user.uid,
              username: state.profile.username,
              displayName: user.displayName || state.profile.username,
              photoURL: user.photoURL || '',
              xp: Math.max(0, Math.floor(state.stats.xp)),
              streak: Math.max(0, Math.floor(state.stats.streak)),
              weeklyXp: state.stats.weeklyXp.map((value) => Math.max(0, Math.floor(value))),
            };
            const previousPublicPayload = previous && previous.profile.onboardingCompleted
              ? {
                  uid: user.uid,
                  username: previous.profile.username,
                  displayName: user.displayName || previous.profile.username,
                  photoURL: user.photoURL || '',
                  xp: Math.max(0, Math.floor(previous.stats.xp)),
                  streak: Math.max(0, Math.floor(previous.stats.streak)),
                  weeklyXp: previous.stats.weeklyXp.map((value) => Math.max(0, Math.floor(value))),
                }
              : null;
            const publicPatch = previousPublicPayload
              ? Object.fromEntries(Object.entries(publicPayload).filter(([key, value]) =>
                  JSON.stringify(value) !== JSON.stringify(previousPublicPayload[key as keyof typeof previousPublicPayload]),
                ))
              : publicPayload;
            if (Object.keys(publicPatch).length > 0) {
              batch.set(doc(firestore, 'publicProfiles', user.uid), {
                ...publicPatch,
                lastActive: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }, { merge: true });
              hasWrites = true;
            }
          }

          const syncItems = <T extends { id: string }>(name: string, items: T[], previousItems: T[] = []) => {
            const oldById = new Map(previousItems.map((item) => [item.id, item]));
            const currentIds = new Set(items.map((item) => item.id));
            for (const item of items) {
              const oldItem = oldById.get(item.id);
              if (!oldItem || JSON.stringify(oldItem) !== JSON.stringify(item)) {
                const { id, ...data } = item;
                batch.set(doc(firestore, 'users', user.uid, name, id), data, { merge: true });
                hasWrites = true;
              }
            }
            for (const oldItem of previousItems) {
              if (!currentIds.has(oldItem.id)) {
                batch.delete(doc(firestore, 'users', user.uid, name, oldItem.id));
                hasWrites = true;
              }
            }
          };
          syncItems('transactions', state.transactions, previous?.transactions);
          syncItems('goals', state.goals, previous?.goals);
          syncItems('tasks', state.tasks, previous?.tasks);
          syncItems('habits', state.habits, previous?.habits);

          if (hasWrites) await batch.commit();
          setSyncError(null);
          lastSyncedStateRef.current = { uid: user.uid, state };
          if (localThemeOverrideRef.current === state.settings.theme) {
            localThemeOverrideRef.current = null;
          }
        } catch (error) {
          setSyncError(error instanceof Error ? error.message : 'Cloud sync failed.');
        }
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [state, user, profileReady, showMergePrompt]);

  const lang: Language = state.settings.language ?? 'en';
  const safeT: Translations = getSafeTranslations(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    // The guest slot holds guest data only. A signed-in account's data belongs to
    // the account (Firestore), so writing it here would hand it to the guest the
    // moment the account signs out.
    if (user) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, user]);

  useEffect(() => {
    try { localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders)); } catch { /* storage is optional */ }
  }, [reminders]);

  useEffect(() => {
    try { localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(cookieConsent)); } catch { /* storage is optional */ }
  }, [cookieConsent]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    // The glass library themes off data-theme; keep it in step with our class.
    root.dataset.theme = state.settings.theme === 'dark' ? 'dark' : 'light';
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
      void recordLifeOSActivity(user?.uid, stateRef.current.profile.username, 'transaction_added');
      addXp(10);
      showToast(safeT.txAddedToast || 'Transaction added (+10 XP)', 'green');
    },
    [addXp, showToast, safeT.txAddedToast, user?.uid],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((item) => item.id !== id),
      }));
      if (user && db) void deleteDoc(doc(db, 'users', user.uid, 'transactions', id));
      showToast(safeT.txDeletedToast || 'Transaction deleted', 'red');
    },
    [showToast, safeT.txDeletedToast, user],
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
      void recordLifeOSActivity(user?.uid, stateRef.current.profile.username, 'goal_created');
      addXp(10);
      showToast(safeT.addGoal || 'Goal added', 'gold');
    },
    [addXp, showToast, safeT.addGoal, user?.uid],
  );

  const topUpGoal = useCallback(
    (id: string, amount: number) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === id ? { ...g, saved: g.saved + amount, updatedAt: Date.now() } : g,
        ),
      }));
      void recordLifeOSActivity(user?.uid, stateRef.current.profile.username, 'goal_progress');
      addXp(15);
      const msg =
        typeof safeT.goalToppedUpToast === 'function'
          ? safeT.goalToppedUpToast(amount)
          : `+${amount} saved!`;
      showToast(msg, 'gold');
    },
    [addXp, showToast, safeT, user?.uid],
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
      void recordLifeOSActivity(user?.uid, stateRef.current.profile.username, 'task_created');
      addXp(5);
      showToast(safeT.taskAddedToast || 'Task added (+5 XP)', 'blue');
    },
    [addXp, showToast, safeT.taskAddedToast, user?.uid],
  );

  const toggleTask = useCallback(
    (id: string) => {
      const task = stateRef.current.tasks.find((item) => item.id === id);
      if (task) void recordLifeOSActivity(user?.uid, stateRef.current.profile.username, task.completed ? 'task_reopened' : 'task_completed');
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tItem) =>
          tItem.id === id ? { ...tItem, completed: !tItem.completed } : tItem,
        ),
      }));
      addXp(5);
    },
    [addXp, user?.uid],
  );

  const deleteTask = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((tItem) => tItem.id !== id),
      }));
      if (user && db) void deleteDoc(doc(db, 'users', user.uid, 'tasks', id));
      showToast(safeT.taskDeletedToast || 'Task deleted', 'red');
    },
    [showToast, safeT.taskDeletedToast, user],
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
      void recordLifeOSActivity(user?.uid, stateRef.current.profile.username, 'habit_created');
      addXp(10);
      showToast(safeT.habitAddedToast || 'Habit added (+10 XP)', 'purple');
    },
    [addXp, showToast, safeT.habitAddedToast, user?.uid],
  );

  const toggleHabitDate = useCallback(
    (id: string, dateIso: string) => {
      const habit = stateRef.current.habits.find((item) => item.id === id);
      if (habit && !habit.completedDates.includes(dateIso)) void recordLifeOSActivity(user?.uid, stateRef.current.profile.username, 'habit_completed');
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
    [addXp, user?.uid],
  );

  const deleteHabit = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== id),
      }));
      if (user && db) void deleteDoc(doc(db, 'users', user.uid, 'habits', id));
      showToast(safeT.habitDeletedToast || 'Habit deleted', 'red');
    },
    [showToast, safeT.habitDeletedToast, user],
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    if (patch.theme === 'light' || patch.theme === 'dark') {
      localThemeOverrideRef.current = patch.theme;
    }
    if (patch.language === 'en' || patch.language === 'fr' || patch.language === 'ar') {
      localLanguageOverrideRef.current = patch.language;
    }
    if (patch.currency === 'MAD' || patch.currency === 'EUR' || patch.currency === 'USD') {
      localCurrencyOverrideRef.current = patch.currency;
    }
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, [user?.uid]);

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


  const toggleHabitToday = useCallback((id: string) => toggleHabitDate(id, getTodayIso()), [toggleHabitDate]);

  const updateProfileInfo = useCallback((patch: Partial<AppState['profile']> & { monthlyBudget?: number }) => {
    const { monthlyBudget, ...profilePatch } = patch;
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...profilePatch },
      stats: monthlyBudget === undefined ? prev.stats : { ...prev.stats, monthlyBudget },
    }));
  }, []);

  const updatePublicIdentity = useCallback(async (username: string, avatar: string) => {
    if (!user || !auth?.currentUser) throw new Error('Sign in to set up your public identity.');
    const normalized = username.trim().replace(/^@/, '').toLowerCase();
    await claimUsername(user.uid, normalized, user.displayName || normalized, avatar);
    await updateFirebaseProfile(auth.currentUser, { photoURL: avatar });
    setUser((current) => current ? { ...current, photoURL: avatar } : current);
    setState((prev) => ({ ...prev, profile: { ...prev.profile, username: normalized } }));
  }, [user?.uid, user?.displayName]);

  const dismissGuestBanner = useCallback(() => {
    setState((prev) => ({ ...prev, stats: { ...prev.stats, guestBannerDismissed: true } }));
  }, []);

  const enterGuestSession = useCallback(() => {
    // Coming from a signed-in account, the guest slot starts empty: an account's
    // data is never carried into guest mode.
    if (signedInUidRef.current !== null) {
      signedInUidRef.current = null;
      try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem('lifeos_state_v4');
      } catch { /* storage is optional */ }
      setState(DEFAULT_STATE);
      setReminders([]);
      setShowMergePrompt(false);
    }
    guestSessionRef.current = true;
    try { localStorage.setItem(GUEST_SESSION_KEY, 'true'); } catch { /* session can continue in memory */ }
    cloudSyncEnabledRef.current = false;
    setGuestActive(true);
    setProfileReady(true);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    const t = getLocaleTranslations(stateRef.current.settings.language);
    if (!auth || !googleProvider) {
      setAuthError(t.authErrorGeneric);
      return false;
    }
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      // Closing the sign-in window is not a failure: say nothing, leave the form as it was.
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') {
        setAuthErrorCode(null);
        setAuthError(null);
        return false;
      }
      // The same code also fires when a popup is closed mid-request, so only blame the
      // network when the device is actually offline.
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
      setAuthErrorCode(code || null);
      setAuthError(
        code === 'auth/popup-blocked'
          ? t.authPopupBlocked
          : code === 'auth/network-request-failed' && offline
            ? t.authNetworkError
            : code === 'auth/network-request-failed'
              ? t.authSignInIncomplete
              : t.authErrorGeneric,
      );
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<boolean> => {
    if (!auth) { setAuthError(getLocaleTranslations(stateRef.current.settings.language).authErrorGeneric); return false; }
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const t = getLocaleTranslations(stateRef.current.settings.language);
      const message = code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password'
        ? t.authInvalidCredentials
        : code === 'auth/invalid-email'
          ? t.authInvalidEmail
          : code === 'auth/network-request-failed'
            ? t.authNetworkError
            : t.authErrorGeneric;
      setAuthErrorCode(code || null);
      setAuthError(message);
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string): Promise<boolean> => {
    if (!auth) { setAuthError('Firebase authentication is unavailable.'); return false; }
    setAuthLoading(true);
    setAuthError(null);
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const displayName = name.trim();
      await updateFirebaseProfile(credential.user, { displayName });
      setUser({
        uid: credential.user.uid,
        email: credential.user.email,
        displayName,
        photoURL: credential.user.photoURL,
      });
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, username: displayName || prev.profile.username },
      }));
      if (db) {
        await setDoc(doc(db, 'users', credential.user.uid), {
          displayName,
          username: displayName || 'User',
          email: credential.user.email || '',
          onboardingCompleted: false,
          tutorialCompleted: false,
          currency: DEFAULT_SETTINGS.currency,
          language: DEFAULT_SETTINGS.language,
          timeFormat: DEFAULT_SETTINGS.timeFormat,
          theme: DEFAULT_SETTINGS.theme,
          dailyReminderTime: DEFAULT_SETTINGS.dailyReminderTime,
          pushNotifications: false,
          streakFreezeAlerts: true,
          soundHaptics: true,
          xp: 0, dailyXp: 0, streak: 0, bestStreak: 0, streakFreezes: 1,
          monthlyBudget: DEFAULT_STATE.stats.monthlyBudget,
          weeklyXp: DEFAULT_STATE.stats.weeklyXp,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }
      return true;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const t = getLocaleTranslations(stateRef.current.settings.language);
      const message = code === 'auth/email-already-in-use'
        ? t.authEmailInUse
        : code === 'auth/weak-password'
          ? t.authWeakPassword
          : code === 'auth/invalid-email'
            ? t.authInvalidEmail
            : code === 'auth/network-request-failed'
              ? t.authNetworkError
              : t.authErrorGeneric;
      setAuthErrorCode(code || null);
      setAuthError(message);
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<boolean> => {
    const t = getLocaleTranslations(stateRef.current.settings.language);
    if (!auth) { setAuthError(t.authErrorGeneric); return false; }
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      const message = code === 'auth/invalid-email'
        ? t.authInvalidEmail
        : code === 'auth/network-request-failed'
          ? t.authNetworkError
          : t.authErrorGeneric;
      setAuthErrorCode(code || null);
      setAuthError(message);
      return false;
    }
  }, []);


  const requestNotificationPermission = useCallback(async (): Promise<PermissionState> => {
    if (typeof Notification === 'undefined') {
      setPermissions((prev) => ({ ...prev, notifications: 'unsupported', push: 'unsupported' }));
      return 'unsupported';
    }
    const permission = await Notification.requestPermission();
    const status: PermissionState = permission;
    setPermissions((prev) => ({ ...prev, notifications: status, push: status }));
    return status;
  }, []);

  const togglePushNotification = useCallback((enabled: boolean) => {
    updateSettings({ pushNotifications: enabled });
    if (enabled && permissions.notifications === 'default') void requestNotificationPermission();
  }, [updateSettings, permissions.notifications, requestNotificationPermission]);

  const toggleReminder = useCallback((id: string, enabled: boolean) => {
    setReminders((prev) => prev.map((item) => item.id === id ? { ...item, enabled } : item));
  }, []);

  const deleteReminder = useCallback((id: string) => {
    setReminders((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addReminder = useCallback((reminder: Omit<ReminderItem, 'id'>) => {
    setReminders((prev) => [...prev, { ...reminder, id: `reminder_${Date.now()}` }]);
  }, []);

  const saveReminders = useCallback((items: ReminderItem[]) => setReminders(items), []);
  const acceptAllCookies = useCallback(() => setCookieConsent({ essential: true, functional: true, analytics: true, marketing: true }), []);
  const rejectOptionalCookies = useCallback(() => setCookieConsent({ essential: true, functional: false, analytics: false, marketing: false }), []);
  const customizeCookies = useCallback((essential: boolean, functional: boolean, analytics: boolean, marketing: boolean) => {
    setCookieConsent({ essential: true || essential, functional, analytics, marketing });
  }, []);

  const exportCsv = useCallback(() => {
    exportDataToCsv(state.transactions, state.tasks, state.settings.currency);
    showToast(safeT.csvExportedToast, 'green');
  }, [state.transactions, state.tasks, state.settings.currency, showToast, safeT.csvExportedToast]);

  const dismissMergeGuest = useCallback(() => {
    setShowMergePrompt(false);
    guestSessionRef.current = false;
    try { localStorage.removeItem(GUEST_SESSION_KEY); } catch { /* storage is optional */ }
    cloudSyncEnabledRef.current = false;
  }, []);

  const confirmMergeGuest = useCallback(async () => {
    setShowMergePrompt(false);
    guestSessionRef.current = false;
    try { localStorage.removeItem(GUEST_SESSION_KEY); } catch { /* storage is optional */ }
    cloudSyncEnabledRef.current = true;
    const firestore = db;
    if (user && firestore) {
      try {
        const batch = writeBatch(firestore);
        const writeItems = <T extends { id: string }>(name: string, items: T[]) => {
          for (const item of items) {
            const { id, ...data } = item;
            batch.set(doc(firestore, 'users', user.uid, name, id), data, { merge: true });
          }
        };
        writeItems('transactions', state.transactions);
        writeItems('goals', state.goals);
        writeItems('tasks', state.tasks);
        writeItems('habits', state.habits);
        await batch.commit();
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : 'Could not merge guest data.');
      }
    }
  }, [user, state, setShowMergePrompt]);

  const resetLocalData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('lifeos_state_v4');
    localStorage.removeItem(REMINDERS_KEY);
    localStorage.removeItem(COOKIE_CONSENT_KEY);
    localStorage.removeItem(GUEST_SESSION_KEY);
    guestSessionRef.current = false;
    setGuestActive(false);
    setState(DEFAULT_STATE);
    setReminders([]);
    setCookieConsent({ essential: true, functional: false, analytics: false, marketing: false });
    showToast(safeT.dataResetToast || 'Local data reset.', 'red');
  }, [showToast, safeT.dataResetToast]);

  const signOutUser = useCallback(async () => {
    try { if (auth) await firebaseSignOut(auth); } catch (error) { setAuthError(error instanceof Error ? error.message : 'Sign out failed.'); }
    guestSessionRef.current = false;
    cloudSyncEnabledRef.current = false;
    try { localStorage.removeItem(GUEST_SESSION_KEY); } catch { /* storage is optional */ }
    // Signing out must not leave the account's data sitting in the guest slot.
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('lifeos_state_v4');
    } catch { /* storage is optional */ }
    setUser(null);
    setGuestActive(false);
    setShowMergePrompt(false);
    setState(DEFAULT_STATE);
    setReminders([]);
    // No confirmation toast here: the landing screen after a logout stays quiet.
  }, [showToast, safeT.logout, user?.uid]);

  // Pending friend requests, so the nav can show a dot before the social screen is opened.
  useEffect(() => {
    const firestore = db;
    if (!firestore || !user?.uid) { setPendingRequestCount(0); return; }
    const unsubscribe = onSnapshot(
      query(collection(firestore, 'friendRequests'), where('toUid', '==', user.uid)),
      (snapshot) => setPendingRequestCount(snapshot.docs.filter((item) => item.data().status === 'pending').length),
      () => setPendingRequestCount(0),
    );
    return () => unsubscribe();
  }, [user?.uid]);

  const continueAsGuest = enterGuestSession;

  return {
    state,
    setState,
    user,
    setUser,
    guestActive,
    setGuestActive,
    profileReady,
    lang,
    authLoading,
    authError,
    authErrorCode,
    pendingRequestCount,
    setAuthError,
    syncError,
    permissions,
    notificationPermission: permissions.notifications,
    reminders,
    cookieConsent,
    requestNotificationPermission,
    togglePushNotification,
    toggleReminder,
    deleteReminder,
    addReminder,
    saveReminders,
    acceptAllCookies,
    rejectOptionalCookies,
    customizeCookies,
    isFirebaseConfigured,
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
    toggleHabitToday,
    deleteHabit,
    updateSettings,
    updateProfile,
    updateProfileInfo,
    updatePublicIdentity,
    completeOnboarding,
    dismissGuestBanner,
    enterGuestSession,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    exportCsv,
    dismissMergeGuest,
    confirmMergeGuest,
    resetLocalData,
    signOutUser,
    continueAsGuest,
  };
}