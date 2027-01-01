import { useEffect, useState } from 'react';
import {
  Bell,
  ChevronRight,
  Clock,
  Download,
  Flame,
  Gem,
  Globe,
  LogOut,
  Palette,
  Settings,
  ShieldCheck,
  Smartphone,
  Trophy,
  Wallet,
} from 'lucide-react';
import type { AppState, AuthUserInfo, Language, Screen, UserSettings } from '../../types';
import type { Translations } from '../../i18n/translations';
import { formatPlainNumber } from '../../utils/format';
import { APP_VERSION } from '../../version';
import { ToggleSwitch } from '../TactileUI';

interface ProfileScreenProps {
  state: AppState;
  t: Translations;
  user: AuthUserInfo | null;
  username: string;
  onUpdatePublicIdentity: (username: string, avatar: string) => Promise<void>;
  onNavigate: (s: Screen) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onExportCsv: () => void;
  onShowToast: (msg: string, tone?: 'green' | 'blue' | 'purple' | 'gold' | 'red') => void;
  syncError: string | null;
}

const LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية' },
];

export function ProfileScreen({
  state,
  t,
  user,
  onNavigate,
  onUpdateSettings,
  onGoogleSignIn,
  onSignOut,
  onExportCsv,
  onShowToast,
  syncError,
}: ProfileScreenProps) {
  // The version shown is the one stamped into this build, and "up to date" means
  // the served index.html points at the same bundle this page is running.
  const [updateState, setUpdateState] = useState<'idle' | 'checking' | 'current' | 'stale' | 'unknown'>('checking');
  const [updateReason, setUpdateReason] = useState<string | null>(null);

  // Every tap ends in something he can read: the line under the version changes,
  // and a toast repeats the same answer, so a check that finds nothing new is
  // still visibly an answer instead of a silent no-op.
  const checkForUpdate = async (announce = false): Promise<'current' | 'stale' | 'unknown'> => {
    setUpdateState('checking');
    setUpdateReason(null);
    const started = Date.now();
    let next: 'current' | 'stale' | 'unknown' = 'unknown';
    let reason = '';
    try {
      const res = await fetch(`/index.html?ts=${Date.now()}`, { cache: 'no-store' });
      const html = await res.text();
      // Compare bundle identity, not version numbers: the version is a stored
      // value the app displays, so the check can only answer "is this the build
      // the site is serving", never "is some number bigger than another".
      const served = (html.match(/assets\/index-[\w-]+\.js/) || [])[0] || '';
      const running = [...document.querySelectorAll('script[type="module"]')]
        .map((el) => (el as HTMLScriptElement).getAttribute('src') || '')
        .map((src) => (src.match(/assets\/index-[\w-]+\.js/) || [])[0] || '')
        .find(Boolean) || '';
      if (!served || !running) {
        next = 'unknown';
        reason = reason || t.updateCheckNoBuild;
      } else {
        next = served === running ? 'current' : 'stale';
      }
      if (!res.ok && !reason) reason = `HTTP ${res.status}`;
    } catch (err) {
      next = 'unknown';
      reason = (err as Error)?.message || t.updateCheckOffline;
    }
    // Hold "checking" long enough that the tap visibly does something.
    const elapsed = Date.now() - started;
    if (elapsed < 450) await new Promise((resolve) => setTimeout(resolve, 450 - elapsed));
    setUpdateState(next);
    setUpdateReason(next === 'unknown' ? reason : null);
    if (announce) {
      if (next === 'current') onShowToast(t.upToDateToast, 'green');
      else if (next === 'stale') onShowToast(t.updateAvailableBody, 'gold');
      else onShowToast(t.updateCheckFailedReason(reason), 'red');
    }
    return next;
  };

  useEffect(() => {
    void checkForUpdate();
  }, []);

  const { currency, language, dailyReminderTime, pushNotifications } = state.settings;
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );
  const requestNotificationPermission = async (): Promise<NotificationPermission | 'unsupported'> => {
    if (typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    return permission;
  };


  return (
    <div className="lifeos-profile-screen min-w-0 px-3 sm:px-4 md:px-8 pt-4 md:pt-5 pb-32 md:pb-10 space-y-4 md:space-y-5">
      {syncError && (
        <div role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 px-3 py-2 text-start text-xs font-bold text-red-800">
          {language === 'ar'
            ? 'تعذرت مزامنة تغييراتك مع السحابة. تحقق من الاتصال وحاول مجدداً.'
            : language === 'en'
              ? 'Your changes could not sync to the cloud. Check your connection and try again.'
              : 'Échec de la synchronisation cloud. Vérifiez votre connexion puis réessayez.'}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] leading-[34px] font-extrabold text-on-surface tracking-tight">
          {t.profileTitle}
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          aria-label={t.settingsTitle}
          className="tactile-btn w-11 h-11 rounded-full border-2 border-b-[3px] border-border-subtle bg-white dark:bg-[#1B2B32] flex items-center justify-center text-on-surface"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

            {/* Sync / Account Hero Card */}
      <div className="lifeos-profile-hero rounded-[24px] border-2 border-b-[4px] border-macaw-blue bg-white p-5 text-center space-y-3">
        <div className="w-14 h-14 mx-auto rounded-full border-2 border-macaw-blue bg-macaw-blue-tint flex items-center justify-center text-macaw-blue">
          {user?.photoURL ? (
            <img src={user.photoURL} alt={user.displayName ?? 'User'} className="w-full h-full rounded-full object-cover" />
          ) : (
            <ShieldCheck className="w-7 h-7" />
          )}
        </div>

        {user ? (
          <>
            <div>
              <h2 className="text-[20px] font-extrabold text-on-surface">{user.displayName || t.signedInCloudTitle}</h2>
              <p className="text-[13px] font-semibold text-on-surface-muted mt-0.5">{user.email}</p>
              <p className="text-[12px] font-semibold text-feather-green-text mt-1">{t.signedInCloudSub}</p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="tactile-btn w-full rounded-[16px] border-2 border-b-4 border-border-subtle bg-white dark:bg-[#1B2B32] py-3 text-[14px] font-extrabold text-cardinal-red-text flex items-center justify-center gap-2 min-h-[48px]"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.signOut}</span>
            </button>
          </>
        ) : (
          <>
            <div>
              <h2 className="text-[20px] font-extrabold text-on-surface">{t.keepSafeTitle}</h2>
              <p className="text-[13px] font-semibold text-on-surface-muted mt-1 leading-relaxed">{t.keepSafeSub}</p>
            </div>
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="tactile-btn w-full rounded-[16px] border-2 border-b-4 border-border-subtle bg-white dark:bg-[#1B2B32] py-3 text-[14px] font-extrabold text-on-surface flex items-center justify-center gap-2.5 min-h-[48px]"
            >
              <GoogleGlyph />
              <span>{t.continueWithGoogle}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="text-[13px] font-extrabold text-macaw-blue-text block mx-auto pt-0.5"
            >
              {t.signInWithEmail}
            </button>
            <p className="text-[12px] font-semibold text-on-surface-muted">{t.guestLocalHint}</p>
          </>
        )}
      </div>


      {/* 3 Stats Tiles */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        <div className="min-w-0 rounded-[20px] border-2 border-b-[4px] border-bee-gold bg-bee-gold-tint/50 p-2.5 sm:p-3 text-center space-y-1">
          <Trophy className="w-5 h-5 text-bee-gold-edge mx-auto" />
          <p className="text-[18px] font-extrabold text-on-surface tabular-nums leading-tight">
            {state.stats.xp.toLocaleString('en-US')}
          </p>
          <p className="text-[11px] font-bold text-bee-gold-text">{t.totalXp}</p>
        </div>

        <div className="min-w-0 rounded-[20px] border-2 border-b-[4px] border-fox-orange bg-fox-orange-tint/50 p-2.5 sm:p-3 text-center space-y-1">
          <Flame className="w-5 h-5 text-fox-orange fill-fox-orange mx-auto" />
          <p className="text-[18px] font-extrabold text-on-surface tabular-nums leading-tight">
            {state.stats.streak} {state.stats.streak === 1 ? t.dayUnit : t.daysUnit}
          </p>
          <p className="text-[11px] font-bold text-fox-orange-text">{t.activeStreak}</p>
        </div>

        <div className="min-w-0 rounded-[20px] border-2 border-b-[4px] border-feather-green bg-feather-green-tint/50 p-2.5 sm:p-3 text-center space-y-1">
          <Gem className="w-5 h-5 text-feather-green mx-auto" />
          <p className="text-[18px] font-extrabold text-on-surface tabular-nums leading-tight">
            {formatPlainNumber(totalSaved, currency)}
          </p>
          <p className="text-[11px] font-bold text-feather-green-text">
            {currency} {t.savedLabel}
          </p>
        </div>
      </div>

      {/* Preferences */}
      <section className="space-y-2">
        <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
          {t.preferencesSection}
        </h2>
        <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
          {/* Currency */}
          <div className="p-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[12px] bg-feather-green-tint text-feather-green-text flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-[14px] font-extrabold text-on-surface">{t.defaultCurrency}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const order = ['MAD', 'EUR', 'USD'] as const;
                onUpdateSettings({ currency: order[(order.indexOf(currency) + 1) % order.length] });
              }}
              className="rounded-full border-2 border-border-subtle bg-surface-subtle px-3 py-1 text-[12px] font-extrabold text-on-surface"
            >
              {currency}
            </button>
          </div>

          {/* Daily Reminder Time */}
          <div className="p-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[12px] bg-macaw-blue-tint text-macaw-blue-text flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <span className="text-[14px] font-extrabold text-on-surface">{t.dailyReminderTime}</span>
            </div>
            <input
              type="time"
              value={dailyReminderTime}
              onChange={(e) => onUpdateSettings({ dailyReminderTime: e.target.value })}
              className="rounded-full border-2 border-border-subtle bg-surface-subtle px-3 py-1 text-[12px] font-extrabold text-on-surface tabular-nums outline-none"
            />
          </div>

          {/* Push Notifications */}
          <div className="p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-[12px] bg-fox-orange-tint text-fox-orange-text flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[14px] font-extrabold text-on-surface">{t.pushNotifications}</span>
                <span className="block text-[11px] font-semibold text-on-surface-muted">
                  {notificationPermission === 'granted'
                    ? t.notificationsEnabled
                    : notificationPermission === 'denied'
                      ? t.notificationsPermissionDenied
                      : notificationPermission === 'unsupported'
                        ? t.notifications
                        : t.enableNotifications}
                </span>
              </div>
            </div>
            <ToggleSwitch
              checked={pushNotifications && notificationPermission === 'granted'}
              onChange={async (enabled) => {
                if (!enabled) {
                  onUpdateSettings({ pushNotifications: false });
                  return;
                }
                const status = await requestNotificationPermission();
                onUpdateSettings({ pushNotifications: status === 'granted' });
              }}
              label={t.pushNotifications}
            />
          </div>

          {/* Language Switcher */}
          <div className="p-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[12px] bg-beetle-purple-tint text-beetle-purple-text flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <span className="text-[14px] font-extrabold text-on-surface">{t.languageLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {LANG_OPTIONS.map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onUpdateSettings({ language: opt.code })}
                    className={`rounded-full px-3 py-1.5 text-[12px] font-extrabold min-h-[36px] transition-colors ${
                      active
                        ? 'bg-feather-green-fill text-white border-b-2 border-feather-green-fill-edge'
                        : 'bg-surface-subtle text-on-surface-muted border border-border-subtle'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Appearance (Light / Dark Mode) */}
          <div className="p-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[12px] bg-bee-gold-tint text-bee-gold-text flex items-center justify-center">
                <Palette className="w-4 h-4" />
              </div>
              <span className="text-[14px] font-extrabold text-on-surface dark:text-slate-100">{t.appearanceLabel}</span>
            </div>
            <div className="flex items-center gap-1 rounded-full border-2 border-border-subtle bg-surface-subtle p-0.5">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`rounded-full px-3 py-1 text-[12px] font-extrabold transition-colors ${
                  state.settings.theme === 'light' ? 'bg-feather-green-fill text-white' : 'text-on-surface-muted'
                }`}
              >
                {t.lightTheme}
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`rounded-full px-3 py-1 text-[12px] font-extrabold transition-colors ${
                  state.settings.theme === 'dark' ? 'bg-feather-green-fill text-white' : 'text-on-surface-muted'
                }`}
              >
                {t.darkTheme}
              </button>
            </div>
          </div>

          {/* Export CSV */}
          <button
            type="button"
            onClick={onExportCsv}
            className="w-full p-3.5 flex items-center justify-between gap-2 hover:bg-surface-subtle text-start"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[12px] bg-surface-subtle text-on-surface flex items-center justify-center">
                <Download className="w-4 h-4" />
              </div>
              <span className="text-[14px] font-extrabold text-on-surface">{t.exportCsv}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-muted rtl:rotate-180" />
          </button>

          {/* Privacy Policy */}
          <button
            type="button"
            onClick={() => onShowToast(t.privacyNote, 'blue')}
            className="w-full p-3.5 flex items-center justify-between gap-2 hover:bg-surface-subtle text-start"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[12px] bg-surface-subtle text-on-surface flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span className="text-[14px] font-extrabold text-on-surface">{t.privacyPolicy}</span>
            </div>
            <ChevronRight className="w-4 h-4 text-on-surface-muted rtl:rotate-180" />
          </button>
        </div>
      </section>

      {/* App Updates */}
      <section className="space-y-2">
        <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
          {t.appUpdatesSection}
        </h2>
        <div className="tactile-card p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full border-2 border-feather-green bg-feather-green-tint flex items-center justify-center text-feather-green shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="text-start">
              <div className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 whitespace-nowrap text-[14px] font-extrabold text-on-surface">LifeOS v{APP_VERSION}</span>
                {updateState === 'stale' ? (
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-bee-gold-tint px-2 py-0.5 text-[11px] font-extrabold text-bee-gold-text">{t.updateAvailable}</span>
                ) : updateState === 'current' ? (
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-feather-green-tint px-2 py-0.5 text-[11px] font-extrabold text-feather-green-text min-w-[44px] text-center">{t.versionLatest}</span>
                ) : null}
              </div>
              <p className="text-[12px] font-semibold text-on-surface-muted">
                {updateState === 'checking'
                  ? t.updateChecking
                  : updateState === 'current'
                    ? t.upToDate
                    : updateState === 'stale'
                      ? t.updateAvailableBody
                      : updateState === 'unknown' && updateReason
                        ? t.updateCheckFailedReason(updateReason)
                        : t.updateCheckFailed}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              const result = await checkForUpdate(true);
              if (result === 'stale') {
                // Let the toast be read before the new build takes the screen.
                window.setTimeout(() => window.location.reload(), 900);
              }
            }}
            className="tactile-btn shrink-0 whitespace-nowrap rounded-full bg-macaw-blue-fill border-b-[3px] border-macaw-blue-fill-edge px-3 py-2 text-[12px] font-extrabold text-white min-h-[40px]"
          >
            {t.checkBtn}
          </button>
        </div>
      </section>
    </div>
  );
}

export function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
