import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Info, LoaderCircle, Mail } from 'lucide-react';
import type { Translations } from '../../i18n/translations';
import { BrandLogo } from '../TactileUI';
import { GoogleGlyph } from './ProfileScreen';

interface AuthScreenProps {
  t: Translations;
  streak: number;
  isFirebaseConfigured: boolean;
  authLoading: boolean;
  authError: string | null;
  authErrorCode?: string | null;
  canGoBack?: boolean;
  onClearError: () => void;
  onBack: () => void;
  onContinueAsGuest: () => void;
  onGoogleSignIn: () => Promise<boolean>;
  onEmailSignIn: (email: string, password: string) => Promise<boolean>;
  onEmailSignUp: (name: string, email: string, password: string) => Promise<boolean>;
  onForgotPassword: (email: string) => Promise<boolean>;
}

export function AuthScreen({
  t,
  streak,
  isFirebaseConfigured,
  authLoading,
  authError,
  authErrorCode = null,
  canGoBack = false,
  onClearError,
  onBack,
  onContinueAsGuest,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onForgotPassword,
}: AuthScreenProps) {
  // 'landing' is the choice screen; the form is one step behind it.
  const [mode, setMode] = useState<'landing' | 'signin' | 'signup'>('landing');
  const [lastUsed, setLastUsed] = useState<'google' | 'email' | null>(() => {
    try {
      const v = window.localStorage.getItem('lifeos-auth-last');
      return v === 'google' || v === 'email' ? v : null;
    } catch {
      return null;
    }
  });
  const rememberMethod = (m: 'google' | 'email') => {
    setLastUsed(m);
    try { window.localStorage.setItem('lifeos-auth-last', m); } catch { /* private mode */ }
  };
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [localAuthMessage, setLocalAuthMessage] = useState<string | null>(null);
  const [localAuthIsSuccess, setLocalAuthIsSuccess] = useState(false);

  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // What the password still needs, so the field tells him instead of just refusing.
  const pwRules = [
    { ok: password.length >= 8, label: t.pwRuleLength },
    { ok: /[A-Z]/.test(password), label: t.pwRuleUpper },
    { ok: /[0-9]/.test(password), label: t.pwRuleNumber },
    { ok: /[^A-Za-z0-9]/.test(password), label: t.pwRuleSymbol },
  ];
  const pwScore = pwRules.filter((rule) => rule.ok).length;
  const pwStrength = pwScore >= 4 ? t.pwStrong : pwScore >= 3 ? t.pwMedium : t.pwWeak;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalAuthMessage(null);
    setLocalAuthIsSuccess(false);
    setNameError(null);
    setEmailError(null);
    setPasswordError(null);
    onClearError();
    const normalizedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (mode === 'signup' && !fullName.trim()) {
      setNameError(t.authNameRequired);
      return;
    }
    if (!emailRegex.test(normalizedEmail)) {
      setEmailError(t.authInvalidEmail);
      return;
    }
    if (mode === 'signup') {
      const missing = pwRules.filter((rule) => !rule.ok);
      if (missing.length > 0) {
        setPasswordError(t.pwNeeds + missing.map((rule) => rule.label).join(', '));
        return;
      }
    } else if (password.length < 6) {
      setPasswordError(t.authPasswordTooShort);
      return;
    }
    const ok =
      mode === 'signin'
        ? await onEmailSignIn(normalizedEmail, password)
        : await onEmailSignUp(fullName.trim(), normalizedEmail, password);
    if (ok) onBack();
  };

  const handleForgotPassword = async () => {
    setLocalAuthMessage(null);
    setLocalAuthIsSuccess(false);
    onClearError();
    const normalizedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      setLocalAuthMessage(t.authInvalidEmail);
      return;
    }
    const ok = await onForgotPassword(normalizedEmail);
    if (ok) {
      setLocalAuthMessage(t.authResetSent);
      setLocalAuthIsSuccess(true);
    }
  };

  const handleGoogle = async () => {
    const ok = await onGoogleSignIn();
    if (ok) onBack();
  };

  return (
    <div className="lifeos-auth-screen min-h-[100dvh] bg-white dark:bg-[#131F24] md:bg-transparent px-4 sm:px-5 py-3 md:py-10 flex flex-col justify-start md:justify-center pt-safe pb-safe">
      <div className="md:w-full md:bg-white md:dark:bg-slate-900 md:rounded-[24px] md:border-2 md:border-b-[4px] md:border-border-subtle md:dark:border-slate-700 md:p-4 md:max-w-md mx-auto flex-1 flex flex-col">
        {/* Top bar */}
        <div className="auth-topbar flex items-center justify-between mb-3 min-h-[40px]">
          {(
            <button
              type="button"
              onClick={mode !== 'landing' ? () => { setMode('landing'); onClearError(); } : onBack}
              aria-label={t.close}
              data-can-go-back={canGoBack}
              className="tactile-btn w-11 h-11 rounded-full border-2 border-b-[3px] border-border-subtle bg-white flex items-center justify-center text-on-surface"
            >
              <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
            </button>
          )}
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="rounded-full border-2 border-border-subtle bg-surface-subtle px-4 py-2 text-[13px] font-extrabold text-on-surface-muted min-h-[40px]"
          >
            {t.skipForNow}
          </button>
        </div>



        {/* Brand Logo + Polish #5 clean "Welcome back!" heading */}
        <div className="auth-hero text-center space-y-1.5 mb-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-full border-[3px] border-feather-green bg-white flex items-center justify-center p-1.5">
            <BrandLogo size={34} />
          </div>
          <h1 className="text-[24px] sm:text-[28px] leading-[30px] sm:leading-[34px] font-extrabold text-on-surface tracking-tight pt-0.5">
            {mode === 'signup' ? t.createAccountTitle : t.welcomeBack}
          </h1>
          <p className="text-[13px] font-semibold text-on-surface-muted max-w-[300px] mx-auto leading-snug">
            {t.authSubtitle(streak)}
          </p>
        </div>

        {mode === 'landing' && (
          <div className="flex flex-1 flex-col">
            <div className="flex flex-1 items-center justify-center py-2">
              <img src="/art/auth-hero-light.svg" alt="" aria-hidden="true" className="w-full max-w-[320px] dark:hidden" />
              <img src="/art/auth-hero-dark.svg" alt="" aria-hidden="true" className="hidden w-full max-w-[320px] dark:block" />
            </div>
            <div className="mt-auto space-y-2.5 pb-1">
              <button
                type="button"
                onClick={() => { rememberMethod('google'); void handleGoogle(); }}
                disabled={authLoading}
                className="tactile-btn relative w-full rounded-[16px] border-2 border-b-4 border-border-subtle bg-white py-3.5 text-[15px] font-extrabold text-on-surface flex items-center justify-center gap-2.5 min-h-[52px] disabled:opacity-60"
              >
                {authLoading ? <LoaderCircle className="w-5 h-5 animate-spin" aria-hidden="true" /> : <><GoogleGlyph /><span>{t.continueWithGoogle}</span></>}
                {lastUsed === 'google' && (
                  <span className="absolute end-2 top-2 rounded-full bg-feather-green-tint px-2 py-0.5 text-[10px] font-extrabold text-feather-green-text">Last used</span>
                )}
              </button>
              {/* Same geometry and weight as the Google row, one tone quieter. */}
              <button
                type="button"
                onClick={() => { rememberMethod('email'); setMode('signin'); }}
                className="tactile-btn relative flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-[16px] border-2 border-b-4 border-border-subtle bg-surface px-4 text-[15px] font-extrabold text-on-surface shadow-[0_1px_2px_rgba(15,25,30,0.04)]"
              >
                <Mail className="h-5 w-5 shrink-0 text-feather-green-text" aria-hidden="true" />
                <span>{t.emailLabel}</span>
                {lastUsed === 'email' && (
                  <span className="absolute end-2 top-2 rounded-full bg-feather-green-tint px-2 py-0.5 text-[10px] font-extrabold text-feather-green-text">Last used</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Notice if Firebase env vars aren't filled yet */}
        {!isFirebaseConfigured && (
          <div className="mb-4 rounded-[16px] border-2 border-bee-gold bg-bee-gold-tint p-3 flex items-start gap-2.5 text-start">
            <Info className="w-5 h-5 text-bee-gold-text shrink-0 mt-0.5" />
            <p className="text-[12px] font-bold text-bee-gold-text leading-relaxed">
              {t.firebaseNotConfigured}
            </p>
          </div>
        )}

        {(localAuthMessage || (authError && authErrorCode !== 'auth/email-already-in-use')) && (
          <div
            role={localAuthIsSuccess ? 'status' : 'alert'}
            aria-live="polite"
            className={`mb-4 rounded-[16px] border-2 p-3 text-[13px] font-bold text-start ${
              localAuthIsSuccess
                ? 'border-feather-green bg-feather-green-tint text-feather-green-text'
                : 'border-cardinal-red bg-cardinal-red-tint text-cardinal-red-text'
            }`}
          >
            {localAuthMessage || authError}
          </div>
        )}

        {mode !== 'landing' && (<>
        <form onSubmit={handleSubmit} noValidate className="auth-form space-y-2.5 text-start">
          {mode === 'signup' && (
            <label className="block space-y-1">
              <span className="text-[13px] font-extrabold text-on-surface">{t.fullNameLabel}</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.fullNamePlaceholder}
                className="w-full rounded-[16px] border-2 border-border-subtle bg-surface-subtle dark:bg-[#1B2B32] text-on-surface px-4 py-3 text-[15px] font-semibold outline-none focus:border-feather-green focus:bg-white dark:focus:bg-[#1B2B32] min-h-[48px]"
              />
              {nameError && <span className="block text-[11px] font-bold text-cardinal-red-text">{nameError}</span>}
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-[13px] font-extrabold text-on-surface">{t.emailLabel}</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
              className="w-full rounded-[16px] border-2 border-border-subtle bg-surface-subtle dark:bg-[#1B2B32] text-on-surface px-4 py-3 text-[15px] font-semibold outline-none focus:border-feather-green focus:bg-white dark:focus:bg-[#1B2B32] min-h-[48px]"
            />
            {emailError && <span className="block text-[11px] font-bold text-cardinal-red-text">{emailError}</span>}
            {!emailError && authErrorCode === 'auth/email-already-in-use' && (
              <span className="block text-[11px] font-bold text-cardinal-red-text">{t.authEmailInUse}</span>
            )}
          </label>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-extrabold text-on-surface">{t.passwordLabel}</span>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[12px] font-extrabold text-macaw-blue-text"
                >
                  {t.forgotPassword}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                aria-label={t.passwordLabel}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-[16px] border-2 border-border-subtle bg-surface-subtle dark:bg-[#1B2B32] text-on-surface px-4 pe-12 py-3 text-[15px] font-semibold outline-none focus:border-feather-green focus:bg-white dark:focus:bg-[#1B2B32] min-h-[50px]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Toggle password"
                className="absolute top-1/2 -translate-y-1/2 end-3 w-8 h-8 flex items-center justify-center text-on-surface-muted"
              >
                {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mode === 'signup' && password.length > 0 && (
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3].map((index) => (
                  <span key={index} className={`h-1.5 flex-1 rounded-full ${index < pwScore ? (pwScore >= 4 ? 'bg-feather-green' : pwScore >= 3 ? 'bg-bee-gold' : 'bg-cardinal-red') : 'bg-border-subtle'}`} />
                ))}
                <span className={`shrink-0 text-[11px] font-extrabold ${pwScore >= 4 ? 'text-feather-green-text' : pwScore >= 3 ? 'text-bee-gold-text' : 'text-cardinal-red-text'}`}>{pwStrength}</span>
              </div>
              <p className="text-start text-[11px] font-semibold text-on-surface-muted">
                {pwRules.filter((rule) => !rule.ok).length > 0
                  ? t.pwNeeds + pwRules.filter((rule) => !rule.ok).map((rule) => rule.label).join(', ')
                  : t.pwStrong}
              </p>
            </div>
          )}
          {passwordError && <p className="text-start text-[11px] font-bold text-cardinal-red-text">{passwordError}</p>}
          <button
            type="submit"
            disabled={authLoading}
            className="tactile-btn w-full rounded-[16px] bg-feather-green-fill border-b-4 border-feather-green-fill-edge py-3 text-[15px] font-extrabold text-white min-h-[44px] mt-2 disabled:opacity-60"
          >
            {authLoading ? <LoaderCircle className="w-5 h-5 mx-auto animate-spin" aria-hidden="true" /> : (mode === 'signin' ? t.signInTab : t.signUpTab)}
          </button>
          <button
            type="button"
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setLocalAuthMessage(null); onClearError(); }}
            className="w-full pt-1 text-center text-[13px] font-extrabold text-macaw-blue-text"
          >
            {mode === 'signin' ? t.createAccountTitle : t.signInTab}
          </button>
        </form>

        {/* OR divider */}
        <div className="auth-or flex items-center gap-3 my-3">
          <div className="h-[2px] flex-1 bg-border-subtle" />
          <span className="text-[12px] font-extrabold text-on-surface-muted">{t.orDivider}</span>
          <div className="h-[2px] flex-1 bg-border-subtle" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={authLoading}
          className="auth-google tactile-btn w-full rounded-[16px] border-2 border-b-4 border-border-subtle bg-white py-3.5 text-[14px] font-extrabold text-on-surface flex items-center justify-center gap-2.5 min-h-[52px] disabled:opacity-60"
        >
          {authLoading ? <LoaderCircle className="w-5 h-5 animate-spin" aria-hidden="true" /> : <><GoogleGlyph /><span>{t.continueWithGoogle}</span></>}
        </button>
        </>)}
      </div>

      <p className="auth-footer pt-3 text-center text-[13px] font-semibold text-on-surface-muted">
        {t.continueAsGuestFooter}
      </p>
    </div>
  );
}
