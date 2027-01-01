import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  ChevronRight,
  Cookie,
  Clock,
  Download,
  Flame,
  Globe,
  Lock,
  Lock as LockIcon,
  Megaphone,
  SlidersHorizontal,
  RotateCcw,
  Timer,
  User,
  Vibrate,
  Wallet,
} from 'lucide-react';
import type { AppState, AuthUserInfo, Currency, Language, Screen, UserSettings, ReminderItem, CookieConsentState } from '../../types';
import type { Translations } from '../../i18n/translations';
import { BrandLogo, ToggleSwitch } from '../TactileUI';
import { PublicIdentityCard } from '../PublicIdentityCard';
import { BlockedUsersPanel } from '../BlockedUsersPanel';

interface SettingsScreenProps {
  state: AppState;
  t: Translations;
  user: AuthUserInfo | null;
  username: string;
  onUpdatePublicIdentity: (username: string, avatar: string) => Promise<void>;
  onBack: () => void;
  onNavigate: (s: Screen) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onExportCsv: () => void;
  onResetLocalData: () => void;
  onSignOut: () => void;
  reminders: ReminderItem[];
  cookieConsent: CookieConsentState;
  acceptAllCookies: () => void;
  rejectOptionalCookies: () => void;
  customizeCookies: (essential: boolean, functional: boolean, analytics: boolean, marketing: boolean) => void;
}

const CURRENCIES: Currency[] = ['MAD', 'EUR', 'USD'];
const LANG_NAMES: Record<Language, string> = {
  en: 'English',
  fr: 'Français',
  ar: 'العربية',
};

export function SettingsScreen({
  state,
  t,
  user,
  username,
  onUpdatePublicIdentity,
  onBack,
  onNavigate,
  onUpdateSettings,
  onExportCsv,
  onResetLocalData,
  onSignOut,
  reminders,
  cookieConsent,
  acceptAllCookies,
  rejectOptionalCookies,
  customizeCookies,
}: SettingsScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const s = state.settings;
  const language = s.language;
  const [socialOpen, setSocialOpen] = useState(false);

  // Lock the background only while the reset confirmation is open, then restore
  // the exact previous inline styles so another overlay's scroll lock is not lost.
  useEffect(() => {
    if (!confirmReset) return;
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
  return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
    };
  }, [confirmReset]);

  const cycleLanguage = () => {
    const order: Language[] = ['en', 'fr', 'ar'];
    onUpdateSettings({ language: order[(order.indexOf(s.language) + 1) % order.length] });
  };

  const cycleCurrency = () => {
    onUpdateSettings({ currency: CURRENCIES[(CURRENCIES.indexOf(s.currency) + 1) % CURRENCIES.length] });
  };

    // Social settings is its own page: the first Settings screen only carries a row.
  if (socialOpen) {
    return (
      <div className="lifeos-settings-screen min-h-[100dvh] bg-white dark:bg-[#131F24] md:bg-transparent">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border-subtle bg-white px-4 py-3 dark:bg-[#131F24]">
          <button
            type="button"
            onClick={() => setSocialOpen(false)}
            aria-label={t.close}
            className="tactile-btn flex h-11 w-11 items-center justify-center rounded-full border-2 border-b-[3px] border-border-subtle bg-white text-on-surface"
          >
            <ArrowLeft className="h-5 w-5 rtl:rotate-180" />
          </button>
          <h1 className="text-[19px] font-extrabold text-on-surface">{t.socialSettingsSection}</h1>
        </header>
        <div className="space-y-5 px-4 pt-5 pb-[176px] md:px-8 md:pb-10">
          {user ? (
            <>
              <PublicIdentityCard lang={language} userId={user.uid} username={username} displayName={user.displayName || username} photoURL={user.photoURL || ''} t={t} onSave={onUpdatePublicIdentity} />
              <BlockedUsersPanel userId={user.uid} t={t} />
            </>
          ) : (
            <section className="rounded-[20px] border-2 border-b-[4px] border-border-subtle bg-surface-subtle p-4 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-surface text-on-surface-muted">
                <LockIcon className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[14px] font-extrabold text-on-surface">{t.socialSettingsLockedTitle}</p>
              <p className="mt-1 text-[12px] font-semibold text-on-surface-muted">{t.socialSettingsLockedBody}</p>
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="tactile-btn mt-3 min-h-[44px] w-full rounded-[16px] border-b-4 border-feather-green-fill-edge bg-feather-green-fill px-4 text-[14px] font-extrabold text-white"
              >
                {t.signInBtn}
              </button>
            </section>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="lifeos-settings-screen min-w-0 min-h-[100dvh] bg-white dark:bg-[#131F24] pb-32 md:pb-10">
      {/* Settings Header */}
      <header className="lifeos-settings-header sticky top-0 z-30 bg-white dark:bg-[#131F24] border-b-2 border-border-subtle px-4 py-3 flex items-center justify-between pt-safe">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.close}
          className="tactile-btn w-11 h-11 min-w-[44px] min-h-[44px] rounded-full border-2 border-b-[3px] border-border-subtle bg-white flex items-center justify-center text-on-surface"
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <h1 className="text-[19px] font-extrabold text-on-surface">{t.settingsTitle}</h1>
        <div className="w-10 h-10 rounded-full border-2 border-b-[3px] border-feather-green bg-white flex items-center justify-center">
          <BrandLogo size={24} />
        </div>
      </header>

      <div className="px-4 md:px-8 pt-5 pb-[176px] md:pb-10 space-y-5">
        {/* Account */}
        <section className="space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.accountSection}
          </h2>
          <div className="rounded-[20px] border-2 border-b-[4px] border-macaw-blue bg-macaw-blue-tint/45 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full bg-macaw-blue-fill text-white flex items-center justify-center shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1 text-start">
                <p className="truncate text-[16px] font-extrabold text-on-surface" title={(user && (user.displayName || user.email)) || undefined}>
                  {user ? user.displayName || user.email : language === 'ar' ? 'وضع الضيف' : language === 'fr' ? 'Mode invité' : 'Guest Mode'}
                </p>
                <p className="truncate text-[12px] font-semibold text-on-surface-muted" dir="ltr" title={(user && user.email) || undefined}>
                  {user ? user.email : language === 'ar' ? 'سجّل الدخول للمزامنة عبر أجهزتك' : language === 'fr' ? 'Connectez-vous pour synchroniser sur tous vos appareils' : 'Sign in to sync across devices'}
                </p>
              </div>
            </div>
            {user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="tactile-btn rounded-full border-2 border-b-[3px] border-border-subtle bg-white px-4 py-2 text-[13px] font-extrabold text-cardinal-red-text shrink-0 min-h-[40px]"
              >
                {t.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="tactile-btn rounded-full bg-macaw-blue-fill border-b-4 border-macaw-blue-fill-edge px-4 py-2 text-[13px] font-extrabold text-white shrink-0 min-h-[42px]"
              >
                {t.signInBtn}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSocialOpen(true)}
            className="tactile-btn flex w-full items-center justify-between gap-3 rounded-[20px] border-2 border-b-[4px] border-feather-green bg-feather-green-tint/45 p-4 text-start"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-feather-green-fill text-white">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-6 w-6" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1 text-start">
                <span className="block truncate text-[16px] font-extrabold text-on-surface">
                  {user ? (username ? `@${username}` : t.socialYourUsername) : t.socialSettingsSection}
                </span>
                <span className="block truncate text-[12px] font-semibold text-on-surface-muted">
                  {user ? t.socialSettingsSection : t.socialSettingsLockedTitle}
                </span>
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-on-surface-muted rtl:rotate-180" aria-hidden="true" />
          </button>
        </section>


        <h2 className="pt-1 text-[15px] font-extrabold text-on-surface text-start px-1">{t.appSettingsSection}</h2>

        {/* General */}
        <section className="space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.generalSection}
          </h2>
          <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
            <button
              type="button"
              onClick={cycleCurrency}
              className="w-full p-3.5 flex items-center justify-between hover:bg-surface-subtle"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-feather-green-tint text-feather-green-text flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.currencyLabel}</span>
              </div>
              <span className="rounded-full border-2 border-border-subtle bg-surface-subtle px-3 py-1 text-[12px] font-extrabold text-on-surface">
                {s.currency}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSettings({ timeFormat: s.timeFormat === '24h' ? '12h' : '24h' })}
              className="w-full p-3.5 flex items-center justify-between hover:bg-surface-subtle"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-macaw-blue-tint text-macaw-blue-text flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.timeFormatLabel}</span>
              </div>
              <span className="rounded-full bg-macaw-blue-tint px-3 py-1 text-[12px] font-extrabold text-macaw-blue-text tabular-nums">
                {s.timeFormat}
              </span>
            </button>

            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-bee-gold-tint text-bee-gold-text flex items-center justify-center">
                  <Timer className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.dailyReminderLabel}</span>
              </div>
              <input
                type="time"
                value={s.dailyReminderTime}
                onChange={(e) => onUpdateSettings({ dailyReminderTime: e.target.value })}
                className="rounded-full border-2 border-border-subtle bg-surface-subtle px-3 py-1 text-[12px] font-extrabold text-on-surface tabular-nums outline-none"
              />
            </div>

            <div className="p-3.5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={cycleLanguage}
                className="w-full flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-[12px] bg-beetle-purple-tint text-beetle-purple-text flex items-center justify-center">
                    <Globe className="w-4 h-4" />
                  </div>
                  <span className="text-[14px] font-extrabold text-on-surface">{t.languageLabel}</span>
                </div>
                <span className="text-[13px] font-extrabold text-on-surface-muted">{LANG_NAMES[s.language]}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Notifications & Habits */}
        <section className="lifeos-settings-section space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.notificationsHabitsSection}
          </h2>
          <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
            {/* Remote push remains informational on Spark; the in-app notification center stays available. */}
            <div className="p-3.5">
              <p className="text-[13px] font-extrabold text-on-surface">{t.pushNotifications}</p>
              <p className="mt-1 text-[11px] font-semibold text-on-surface-muted">
                {language === 'ar'
                  ? 'الإشعارات داخل LifeOS متاحة. إشعارات Push خارج التطبيق غير مفعّلة في النسخة المجانية.'
                  : language === 'fr'
                    ? 'Les notifications dans LifeOS restent disponibles. Les notifications push hors application sont désactivées sur la configuration gratuite.'
                    : 'In-app notifications remain available. Push notifications outside the app are disabled in the free setup.'}
              </p>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[12px] bg-fox-orange-tint text-fox-orange-text flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.streakFreezeAlerts}</span>
              </div>
              <ToggleSwitch
                checked={s.streakFreezeAlerts}
                onChange={(value) => onUpdateSettings({ streakFreezeAlerts: value })}
                label={t.streakFreezeAlerts}
              />
            </div>
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[12px] bg-feather-green-tint text-feather-green-text flex items-center justify-center shrink-0">
                  <Vibrate className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.soundHaptics}</span>
              </div>
              <ToggleSwitch
                checked={s.soundHaptics}
                onChange={(value) => onUpdateSettings({ soundHaptics: value })}
                label={t.soundHaptics}
              />
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.dataSection}
          </h2>
          <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
            <button
              type="button"
              onClick={onExportCsv}
              className="w-full p-3.5 flex items-center justify-between hover:bg-surface-subtle text-start"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-macaw-blue-tint text-macaw-blue-text flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.exportCsv}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-on-surface-muted rtl:rotate-180" />
            </button>

            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full p-3.5 flex items-center justify-between hover:bg-cardinal-red-tint/40 text-start"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-cardinal-red-tint text-cardinal-red-text flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-cardinal-red-text">{t.resetLocalData}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-cardinal-red-text/70 rtl:rotate-180" />
            </button>
          </div>
        </section>

        <details className="lifeos-settings-advanced group overflow-hidden rounded-[20px] border-2 border-b-[4px] border-border-subtle bg-surface">
          <summary className="flex min-h-[60px] cursor-pointer select-none list-none items-center gap-3 p-3.5 [&::-webkit-details-marker]:hidden">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-feather-green-tint text-feather-green-text">
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 text-[14px] font-extrabold text-on-surface">
              {language === 'ar' ? 'خيارات متقدمة' : language === 'fr' ? 'Options avancées' : 'Advanced options'}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-on-surface-muted transition-transform group-open:rotate-90 rtl:rotate-180 rtl:group-open:-rotate-90" aria-hidden="true" />
          </summary>

          <div className="border-t-2 border-border-subtle">
            {/* Reminders */}
            <div className="flex items-center gap-3 p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bee-gold-tint text-bee-gold-text">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-extrabold text-on-surface">{t.reminderManagementSection}</span>
                <span className="block text-[12px] font-semibold text-on-surface-muted">
                  {reminders.length > 0 ? `${reminders.length} ${t.remindersFound}` : t.noRemindersFound}
                </span>
              </span>
            </div>

            {/* Cookies */}
            <div className="border-t-2 border-border-subtle">
              <div className="flex items-start gap-3 p-3.5 pb-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-macaw-blue-tint text-macaw-blue-text">
                  <Cookie className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-extrabold text-on-surface">{t.cookieConsentSection}</span>
                  <span className="mt-0.5 block text-[12px] font-semibold leading-relaxed text-on-surface-muted">{t.cookieConsentDescription}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 px-3.5 pb-3 min-[360px]:grid-cols-2">
                <button
                  type="button"
                  onClick={() => acceptAllCookies()}
                  className="tactile-btn min-h-[44px] rounded-[16px] border-b-4 border-feather-green-fill-edge bg-feather-green-fill px-3 text-[13px] font-extrabold text-white"
                >
                  {t.acceptAll}
                </button>
                <button
                  type="button"
                  onClick={() => rejectOptionalCookies()}
                  className="tactile-btn min-h-[44px] rounded-[16px] border-2 border-b-4 border-border-subtle bg-surface px-3 text-[13px] font-extrabold text-on-surface"
                >
                  {t.rejectOptional}
                </button>
              </div>

              <div className="divide-y-2 divide-border-subtle border-t-2 border-border-subtle">
                {([
                  { key: 'essential' as const, icon: Lock, tint: 'bg-feather-green-tint text-feather-green-text', label: t.essential },
                  { key: 'functional' as const, icon: SlidersHorizontal, tint: 'bg-beetle-purple-tint text-beetle-purple-text', label: t.functional },
                  { key: 'analytics' as const, icon: BarChart3, tint: 'bg-macaw-blue-tint text-macaw-blue-text', label: t.analytics },
                  { key: 'marketing' as const, icon: Megaphone, tint: 'bg-fox-orange-tint text-fox-orange-text', label: t.marketing },
                ]).map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.key} className="flex min-h-[56px] items-center gap-3 px-3.5 py-2.5">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${row.tint}`}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 text-[13px] font-bold text-on-surface">{row.label}</span>
                      <ToggleSwitch
                        label={row.label}
                        checked={cookieConsent[row.key]}
                        onChange={(v) => {
                          const next = { ...cookieConsent, [row.key]: v };
                          customizeCookies(next.essential, next.functional, next.analytics, next.marketing);
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </details>
      </div>

      {/* Confirm Reset Modal */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 pt-[calc(16px+env(safe-area-inset-top))] pb-[calc(16px+env(safe-area-inset-bottom))] animate-fade-in"
          onClick={() => setConfirmReset(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-full overflow-y-auto overscroll-contain rounded-[24px] border-2 border-b-[4px] border-border-subtle bg-white dark:bg-[#1B2B32] p-5 space-y-4 text-start"
          >
            <h3 className="text-[19px] font-extrabold text-on-surface">{t.resetConfirmTitle}</h3>
            <p className="text-[14px] font-semibold text-on-surface-muted leading-relaxed">{t.resetConfirmBody}</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="tactile-btn rounded-[16px] border-2 border-b-[4px] border-border-subtle bg-white py-3 text-[14px] font-extrabold text-on-surface min-h-[48px]"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetLocalData();
                  setConfirmReset(false);
                }}
                className="tactile-btn rounded-[16px] bg-cardinal-red border-b-4 border-cardinal-red-edge py-3 text-[14px] font-extrabold text-white min-h-[48px]"
              >
                {t.resetConfirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
