import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Info, LoaderCircle } from 'lucide-react';
import type { Translations } from '../../i18n/translations';
import { BrandLogo } from '../TactileUI';
import { GoogleGlyph } from './ProfileScreen';

interface AuthScreenProps {
  t: Translations;
  streak: number;
  isFirebaseConfigured: boolean;
  authLoading: boolean;
  authError: string | null;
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
  canGoBack = false,
  onClearError,
  onBack,
  onContinueAsGuest,
  onGoogleSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onForgotPassword,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [localAuthMessage, setLocalAuthMessage] = useState<string | null>(null);
  const [localAuthIsSuccess, setLocalAuthIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalAuthMessage(null);
    setLocalAuthIsSuccess(false);
    onClearError();
    const normalizedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (mode === 'signup' && !fullName.trim()) {
      setLocalAuthMessage(t.authNameRequired);
      return;
    }
    if (!emailRegex.test(normalizedEmail)) {
      setLocalAuthMessage(t.authInvalidEmail);
      return;
    }
    if (password.length < 6) {
      setLocalAuthMessage(t.authPasswordTooShort);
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
      <div className="md:w-full md:bg-white md:dark:bg-slate-900 md:rounded-[28px] md:border-2 md:border-b-[4px] md:border-border-subtle md:dark:border-slate-700 md:p-4 md:max-w-md mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-3 min-h-[40px]">
          {canGoBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label={t.close}
              className="tactile-btn w-11 h-11 rounded-full border-2 border-b-[3px] border-border-subtle bg-white flex items-center justify-center text-on-surface"
            >
              <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="rounded-full border-2 border-border-subtle bg-surface-subtle px-4 py-2 text-[13px] font-extrabold text-on-surface-muted min-h-[40px]"
          >
            {t.guestMode}
          </button>
        </div>



        {/* Brand Logo + Polish #5 clean "Welcome back!" heading */}
        <div className="text-center space-y-1.5 mb-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-full border-[3px] border-feather-green bg-white flex items-center justify-center p-1.5">
            <BrandLogo size={34} />
          </div>
          <h1 className="text-[24px] sm:text-[28px] leading-[30px] sm:leading-[34px] font-extrabold text-on-surface tracking-tight pt-0.5">
            {mode === 'signin' ? t.welcomeBack : t.createAccountTitle}
          </h1>
          <p className="text-[13px] font-semibold text-on-surface-muted max-w-[300px] mx-auto leading-snug">
            {t.authSubtitle(streak)}
          </p>
        </div>

        {/* Segmented tabs */}
        <div className="grid grid-cols-2 rounded-full border-2 border-border-subtle bg-surface-subtle p-1 mb-3.5">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setLocalAuthMessage(null);
              setLocalAuthIsSuccess(false);
              onClearError();
            }}
            className={`rounded-full py-2.5 text-[14px] font-extrabold transition-colors min-h-[44px] ${
              mode === 'signin' ? 'bg-feather-green text-white' : 'text-on-surface-muted'
            }`}
          >
            {t.signInTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setLocalAuthMessage(null);
              setLocalAuthIsSuccess(false);
              onClearError();
            }}
            className={`rounded-full py-2.5 text-[14px] font-extrabold transition-colors min-h-[44px] ${
              mode === 'signup' ? 'bg-feather-green text-white' : 'text-on-surface-muted'
            }`}
          >
            {t.signUpTab}
          </button>
        </div>

        {/* Notice if Firebase env vars aren't filled yet */}
        {!isFirebaseConfigured && (
          <div className="mb-4 rounded-[16px] border-2 border-bee-gold bg-bee-gold-tint p-3 flex items-start gap-2.5 text-start">
            <Info className="w-5 h-5 text-bee-gold-text shrink-0 mt-0.5" />
            <p className="text-[12px] font-bold text-bee-gold-text leading-relaxed">
              {t.firebaseNotConfigured}
            </p>
          </div>
        )}

        {(localAuthMessage || authError) && (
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

        <form onSubmit={handleSubmit} noValidate className="space-y-2.5 text-start">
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

          <button
            type="submit"
            disabled={authLoading}
            className="tactile-btn w-full rounded-[16px] bg-feather-green border-b-4 border-feather-green-edge py-3 text-[15px] font-extrabold text-white min-h-[44px] mt-2 disabled:opacity-60"
          >
            {authLoading ? <LoaderCircle className="w-5 h-5 mx-auto animate-spin" aria-hidden="true" /> : (mode === 'signin' ? t.signInTab : t.signUpTab)}
          </button>
        </form>

        {/* OR divider */}
        <div className="flex items-center gap-3 my-3">
          <div className="h-[2px] flex-1 bg-border-subtle" />
          <span className="text-[12px] font-extrabold text-on-surface-muted">{t.orDivider}</span>
          <div className="h-[2px] flex-1 bg-border-subtle" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={authLoading}
          className="tactile-btn w-full rounded-[16px] border-2 border-b-4 border-border-subtle bg-white py-3.5 text-[14px] font-extrabold text-on-surface flex items-center justify-center gap-2.5 min-h-[52px] disabled:opacity-60"
        >
          <GoogleGlyph />
          {authLoading ? <LoaderCircle className="w-5 h-5 animate-spin" aria-hidden="true" /> : <span>{t.continueWithGoogle}</span>}
        </button>
      </div>

      <div className="pt-3 text-center">
        <button
          type="button"
          onClick={onContinueAsGuest}
          className="text-[13px] font-extrabold text-macaw-blue-text hover:underline"
        >
          {t.continueAsGuestFooter}
        </button>
      </div>
    </div>
  );
}
