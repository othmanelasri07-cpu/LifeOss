import { useState } from 'react';
import { Calendar, Sparkles, User, Wallet } from 'lucide-react';
import type { Currency, Language } from '../../types';
import { fromDisplayAmount } from '../../utils/format';
import { BrandLogo } from '../TactileUI';

interface OnboardingScreenProps {
  lang: Language;
  initialUsername: string;
  initialBirthday: string;
  initialCurrency: Currency;
  onComplete: (data: { username: string; birthday: string; currency: Currency; monthlyBudgetMad: number }) => void;
}

const COPY = {
  en: {
    badge: 'STEP 1 OF 2',
    title: "Let's set up your profile!",
    subtitle: 'Pick your username and birthday so LifeOS feels truly yours.',
    usernameLabel: 'Username',
    usernamePlaceholder: 'e.g. Othmane',
    birthdayLabel: 'Birthday',
    currencyLabel: 'Default Currency',
    budgetLabel: 'Monthly Budget (optional)',
    budgetPlaceholder: '0 (set later anytime)',
    cta: 'Continue',
    errName: 'Please enter a username (at least 2 characters).',
  },
  fr: {
    badge: 'ÉTAPE 1 SUR 2',
    title: 'Configurons votre profil !',
    subtitle: "Choisissez votre nom d'utilisateur et votre date de naissance.",
    usernameLabel: "Nom d'utilisateur",
    usernamePlaceholder: 'ex. Othmane',
    birthdayLabel: 'Date de naissance',
    currencyLabel: 'Devise par défaut',
    budgetLabel: 'Budget mensuel (facultatif)',
    budgetPlaceholder: '0 (modifiable plus tard)',
    cta: 'Continuer',
    errName: "Veuillez entrer un nom d'utilisateur (min. 2 caractères).",
  },
  ar: {
    badge: 'الخطوة 1 من 2',
    title: 'لنُعدّ ملفك الشخصي!',
    subtitle: 'اختر اسم المستخدم وتاريخ ميلادك لتخصيص LifeOS لك.',
    usernameLabel: 'اسم المستخدم',
    usernamePlaceholder: 'مثال: عثمان',
    birthdayLabel: 'تاريخ الميلاد',
    currencyLabel: 'العملة الافتراضية',
    budgetLabel: 'الميزانية الشهرية (اختياري)',
    budgetPlaceholder: '0 (يمكن تعديلها لاحقاً)',
    cta: 'متابعة',
    errName: 'المرجو إدخال اسم مستخدم (حرفين على الأقل).',
  },
} as const;

export function OnboardingScreen({
  lang,
  initialUsername,
  initialBirthday,
  initialCurrency,
  onComplete,
}: OnboardingScreenProps) {
  const c = COPY[lang];
  const [username, setUsername] = useState(initialUsername);
  const [birthday, setBirthday] = useState(initialBirthday);
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const [budget, setBudget] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = username.trim();
    if (cleaned.length < 2) {
      setError(c.errName);
      return;
    }
    setError('');
    const numBudget = Number(budget);
    const monthlyBudgetMad = numBudget > 0 ? fromDisplayAmount(numBudget, currency) : 0;
    onComplete({
      username: cleaned,
      birthday: birthday.trim(),
      currency,
      monthlyBudgetMad,
    });
  };

  return (
    <div className="min-h-[calc(100vh-env(safe-area-inset-top))] bg-white dark:bg-slate-950 px-5 py-6 flex flex-col justify-between pt-[env(safe-area-inset-top)] pb-safe">
      <div>
        {/* Step Progress */}
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2 flex-1">
            <div className="h-3 flex-1 rounded-full bg-feather-green" />
            <div className="h-3 flex-1 rounded-full bg-border-subtle" />
          </div>
          <span className="text-[11px] font-extrabold tracking-wider text-feather-green-text dark:text-on-surface shrink-0">
            {c.badge}
          </span>
        </div>

        {/* Brand & Title */}
        <div className="text-center space-y-2 mb-7">
          <div className="w-16 h-16 mx-auto rounded-full border-[3px] border-feather-green bg-feather-green-tint/40 flex items-center justify-center p-2">
            <BrandLogo size={40} />
          </div>
          <h1 className="text-[26px] leading-[32px] font-extrabold text-on-surface dark:text-on-surface tracking-tight pt-1">
            {c.title}
          </h1>
          <p className="text-[14px] font-semibold text-on-surface-dark max-w-[300px] mx-auto leading-relaxed">
            {c.subtitle}
          </p>
        </div>

        <form id="onboarding-form" onSubmit={handleSubmit} className="space-y-4 text-start">
          {/* Username */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-extrabold text-on-surface-dark flex items-center gap-1.5">
              <User className="w-4 h-4 text-feather-green" />
              {c.usernameLabel}
            </span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={40}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError('');
              }}
              placeholder={c.usernamePlaceholder}
              className="w-full rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-3.5 text-[15px] font-bold text-on-surface-dark outline-none focus:border-feather-green focus:bg-white min-h-[52px]"
            />
            {error && <p className="text-[12px] font-bold text-cardinal-red-text">{error}</p>}
          </label>

          {/* Birthday */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-extrabold text-on-surface-dark flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-macaw-blue" />
              {c.birthdayLabel}
            </span>
            <input
              type="date"
              required
              value={birthday}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setBirthday(e.target.value)}
              className="w-full rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-3.5 text-[15px] font-bold text-on-surface-dark outline-none focus:border-macaw-blue focus:bg-white min-h-[52px]"
            />
          </label>

          {/* Currency */}
          <div className="space-y-1.5">
            <span className="text-[13px] font-extrabold text-on-surface-dark flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-bee-gold-edge" />
              {c.currencyLabel}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['MAD', 'EUR', 'USD'] as Currency[]).map((cur) => {
                const active = currency === cur;
                return (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => setCurrency(cur)}
                    className={`tactile-btn rounded-[14px] border-2 border-b-[3px] py-2.5 text-[14px] font-extrabound min-h-[46px] ${active ? 'bg-feather-green border-feather-green-edge text-white' : 'bg-white border-border-subtle text-on-surface-dark'}`}
                  >
                    {cur}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Monthly Budget */}
          <label className="block space-y-1.5">
            <span className="text-[13px] font-extrabold text-on-surface-dark flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-beetle-purple" />
              {c.budgetLabel}
            </span>
            <div className="flex items-center rounded-[16px] border-2 border-border-subtle bg-surface-subtle px-4 py-2.5 focus-within:border-feather-green focus-within:bg-white">
              <input
                type="number"
                min="0"
                step="any"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder={c.budgetPlaceholder}
                className="w-full bg-transparent text-[16px] font-extrabold text-on-surface-dark outline-none tabular-nums"
              />
              <span className="text-[13px] font-extrabold text-on-surface-muted ms-2">{currency}</span>
            </div>
          </label>
        </form>
      </div>

      <button
        type="submit"
        form="onboarding-form"
        className="tactile-btn w-full rounded-[16px] bg-feather-green border-b-4 border-feather-green-edge py-4 text-[16px] font-extrabold text-white min-h-[54px] mt-6"
      >
        {c.cta}
      </button>
    </div>
  );
}