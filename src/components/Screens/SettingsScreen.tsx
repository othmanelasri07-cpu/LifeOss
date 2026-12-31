import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Clock,
  Download,
  Flame,
  Globe,
  RotateCcw,
  Timer,
  User,
  Vibrate,
  Wallet,
} from 'lucide-react';
import type { AppState, AuthUserInfo, Currency, Language, Screen, UserSettings, PermissionManagement, ReminderItem, CookieConsentState, PermissionState } from '../../types';
import type { Translations } from '../../i18n/translations';
import { BrandLogo, ToggleSwitch } from '../TactileUI';

interface SettingsScreenProps {
  state: AppState;
  t: Translations;
  user: AuthUserInfo | null;
  onBack: () => void;
  onNavigate: (s: Screen) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onExportCsv: () => void;
  onResetLocalData: () => void;
  onSignOut: () => void;
  permissions: PermissionManagement;
  reminders: ReminderItem[];
  cookieConsent: CookieConsentState;
  requestNotificationPermission: () => Promise<PermissionState>;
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
  onBack,
  onNavigate,
  onUpdateSettings,
  onExportCsv,
  onResetLocalData,
  onSignOut,
  permissions,
  reminders,
  cookieConsent,
  requestNotificationPermission,
  acceptAllCookies,
  rejectOptionalCookies,
  customizeCookies,
}: SettingsScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const s = state.settings;

  // Lock body scroll when confirm reset modal is open
  useEffect(() => {
    if (confirmReset) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [confirmReset]);

  const cycleLanguage = () => {
    const order: Language[] = ['en', 'fr', 'ar'];
    onUpdateSettings({ language: order[(order.indexOf(s.language) + 1) % order.length] });
  };

  const cycleCurrency = () => {
    onUpdateSettings({ currency: CURRENCIES[(CURRENCIES.indexOf(s.currency) + 1) % CURRENCIES.length] });
  };

  return (
    <div className="lifeos-settings-screen min-h-[100dvh] bg-white dark:bg-slate-900 pb-32 md:pb-10">
      {/* Settings Header */}
      <header className="sticky top-0 z-30 bg-white border-b-2 border-border-subtle px-4 py-3 flex items-center justify-between pt-safe">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.close}
          className="tactile-btn w-10 h-10 rounded-full border-2 border-b-[3px] border-border-subtle bg-white flex items-center justify-center text-on-surface"
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>
        <h1 className="text-[19px] font-extrabold text-on-surface">{t.settingsTitle}</h1>
        <div className="w-10 h-10 rounded-full border-2 border-b-[3px] border-feather-green bg-white flex items-center justify-center">
          <BrandLogo size={24} />
        </div>
      </header>

      <div className="px-4 md:px-8 pt-5 space-y-5">
        {/* Account */}
        <section className="space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.accountSection}
          </h2>
          <div className="rounded-[22px] border-2 border-b-[4px] border-macaw-blue bg-macaw-blue-tint/45 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full bg-macaw-blue text-white flex items-center justify-center shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div className="text-start min-w-0">
                <p className="text-[16px] font-extrabold text-on-surface truncate">
                  {user ? user.displayName || user.email : t.guestMode}
                </p>
                <p className="text-[12px] font-semibold text-on-surface-muted truncate">
                  {user ? user.email : t.guestSignInSub}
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
                className="tactile-btn rounded-full bg-macaw-blue border-b-4 border-macaw-blue-edge px-4 py-2 text-[13px] font-extrabold text-white shrink-0 min-h-[42px]"
              >
                {t.signInBtn}
              </button>
            )}
          </div>
        </section>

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
              <div className="grid grid-cols-3 gap-2">
                {(['en', 'fr', 'ar'] as Language[]).map((code) => {
                  const active = s.language === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onUpdateSettings({ language: code })}
                      className={`tactile-btn rounded-full border-2 border-b-[3px] py-1.5 text-[12px] font-extrabold min-h-[38px] ${
                        active
                          ? 'bg-feather-green border-feather-green-edge text-white'
                          : 'bg-white border-border-subtle text-on-surface'
                      }`}
                    >
                      {LANG_NAMES[code]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Notifications & Habits */}
        <section className="space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.notificationsHabitsSection}
          </h2>
          <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-fox-orange-tint text-fox-orange-text flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.pushNotifications}</span>
              </div>
            </div>
            {/* Notification permission state */}
            <div className="p-3.5 flex items-center justify-between">
              {permissions.notifications === 'denied' && (
                <p className="text-[12px] font-semibold text-cardinal-red-text">
                  {t.notificationsPermissionDenied}
                </p>
              )}
              {permissions.notifications === 'default' && (
                <button
                  type="button"
                  onClick={() => requestNotificationPermission()}
                  className="tactile-btn rounded-full border-2 border-border-subtle bg-white px-3 py-1.5 text-[12px] font-extrabold text-on-surface hover:bg-surface-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-feather-green focus-visible:ring-offset-2"
                >
                  {t.enableNotifications}
                </button>
              )}
              {permissions.notifications === 'granted' && (
                <span className="text-[12px] font-semibold text-feather-green-text">
                  {t.notificationsEnabled}
                </span>
              )}
            </div>
            <ToggleSwitch
              checked={s.pushNotifications}
              onChange={async (v) => { if (!v) { onUpdateSettings({ pushNotifications: false }); return; } const status = await requestNotificationPermission(); onUpdateSettings({ pushNotifications: status === 'granted' }); }}
              label={t.pushNotifications}
            />

            {/* Permission status display */}
            <div className="p-3.5 flex items-center justify-between">
              <div className="text-[12px] font-semibold text-on-surface">{t.notifications}</div>
              </div>
              <div className="flex items-center gap-2">
                {permissions.notifications === 'granted' && (
                  <span className="text-[11px] text-feather-green-text">Enabled</span>
                )}
                {permissions.notifications === 'denied' && (
                  <p className="text-[11px] text-cardinal-red-text">Denied</p>
                )}
                {permissions.notifications === 'default' && (
                  <button
                    type="button"
                    onClick={() => requestNotificationPermission()}
                    className="tactile-btn rounded-full border-2 border-border-subtle bg-white px-2 py-1 text-[11px] font-bold text-on-surface hover:bg-surface-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-feather-green focus-visible:ring-offset-2"
                  >
                    {t.enableNotifications}
                  </button>
                )}
              </div>
            </div>

            <ToggleSwitch
              checked={s.pushNotifications}
              onChange={(v) => onUpdateSettings({ pushNotifications: v })}
              label={t.pushNotifications}
            />

            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-fox-orange-tint text-fox-orange-text flex items-center justify-center">
                  <Flame className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.streakFreezeAlerts}</span>
              </div>
              <ToggleSwitch
                checked={s.streakFreezeAlerts}
                onChange={(v) => onUpdateSettings({ streakFreezeAlerts: v })}
                label={t.streakFreezeAlerts}
              />
            </div>

            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[12px] bg-feather-green-tint text-feather-green-text flex items-center justify-center">
                  <Vibrate className="w-4 h-4" />
                </div>
                <span className="text-[14px] font-extrabold text-on-surface">{t.soundHaptics}</span>
              </div>
            </div>
            <div className="p-3.5 flex items-center justify-between">
              <ToggleSwitch
                checked={s.soundHaptics}
                onChange={(v) => onUpdateSettings({ soundHaptics: v })}
                label={t.soundHaptics}
              />
            </div>
        </section>

        {/* Permission Management */}
        <section className="space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.permissionManagementSection}
          </h2>
          <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
            <div className="p-3.5 flex items-center justify-between">
              <span className="text-[12px] font-medium text-on-surface">{t.notifications}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between">
              {permissions.notifications === 'granted' && (
                <span className="text-[11px] text-feather-green-text">Enabled</span>
              )}
              {permissions.notifications === 'denied' && (
                <p className="text-[11px] text-cardinal-red-text">Denied</p>
              )}
              {permissions.notifications === 'default' && (
                <button
                  type="button"
                  onClick={() => requestNotificationPermission()}
                  className="tactile-btn rounded-full border-2 border-border-subtle bg-white px-2 py-1 text-[11px] font-bold text-on-surface hover:bg-surface-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-feather-green focus-visible:ring-offset-2"
                >
                  {t.enableNotifications}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Reminder Management */}
        <section className="space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.reminderManagementSection}
          </h2>
          <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
            <div className="p-3.5 flex items-center justify-between">
              <span className="text-[12px] font-medium text-on-surface">{t.reminders}</span>
            </div>
            <div className="p-3.5 flex items-center justify-between">
              {reminders.length > 0 ? (
                <span className="text-[11px] text-on-surface-muted">
                  {reminders.length} {t.remindersFound}
                </span>
              ) : (
                <p className="text-[11px] text-on-surface-muted">{t.noRemindersFound}</p>
              )}
            </div>
          </div>
        </section>

        {/* Cookie Consent */}
        <section className="space-y-2">
          <h2 className="text-[11px] font-extrabold tracking-wider text-on-surface-muted text-start px-1">
            {t.cookieConsentSection}
          </h2>
          <div className="tactile-card divide-y-2 divide-border-subtle overflow-hidden">
            <p className="text-[11px] text-on-surface-muted">{t.cookieConsentDescription}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => acceptAllCookies()}
                className="tactile-btn rounded-full border-2 border-b-4 border-macaw-blue bg-macaw-blue-tint text-[12px] font-bold text-on-surface py-2 min-h-[44px]">
                {t.acceptAll}
              </button>
              <button
                type="button"
                onClick={() => rejectOptionalCookies()}
                className="tactile-btn rounded-full border-2 border-border-subtle bg-white px-2 py-1 text-[12px] font-bold text-on-surface hover:bg-surface-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-feather-green focus-visible:ring-offset-2">
                {t.rejectOptional}
              </button>
            </div>
            <div className="p-3">
              <label className="text-[11px] font-medium text-on-surface">{t.essential}</label>
              <ToggleSwitch
                checked={cookieConsent.essential}
                onChange={(v) => customizeCookies(v, cookieConsent.functional, cookieConsent.analytics, cookieConsent.marketing)}
              />
              <label className="text-[11px] font-medium text-on-surface">{t.functional}</label>
              <ToggleSwitch
                checked={cookieConsent.functional}
                onChange={(v) => customizeCookies(cookieConsent.essential, v, cookieConsent.analytics, cookieConsent.marketing)}
              />
              <label className="text-[11px] font-medium text-on-surface">{t.analytics}</label>
              <ToggleSwitch
                checked={cookieConsent.analytics}
                onChange={(v) => customizeCookies(cookieConsent.essential, cookieConsent.functional, v, cookieConsent.marketing)}
              />
              <label className="text-[11px] font-medium text-on-surface">{t.marketing}</label>
              <ToggleSwitch
                checked={cookieConsent.marketing}
                onChange={(v) => customizeCookies(cookieConsent.essential, cookieConsent.functional, cookieConsent.analytics, v)}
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
      </div>

      {/* Confirm Reset Modal */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-fade-in"
          onClick={() => setConfirmReset(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] border-2 border-b-[4px] border-border-subtle bg-white p-5 space-y-4 text-start"
          >
            <h3 className="text-[19px] font-extrabold text-on-surface">{t.resetConfirmTitle}</h3>
            <p className="text-[14px] font-semibold text-on-surface-muted leading-relaxed">{t.resetConfirmBody}</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="tactile-btn rounded-[14px] border-2 border-b-[4px] border-border-subtle bg-white py-3 text-[14px] font-extrabold text-on-surface min-h-[48px]"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetLocalData();
                  setConfirmReset(false);
                }}
                className="tactile-btn rounded-[14px] bg-cardinal-red border-b-4 border-cardinal-red-edge py-3 text-[14px] font-extrabold text-white min-h-[48px]"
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
