import { useState } from 'react';
import {
  CalendarDays,
  Check,
  Flame,
  Globe,
  Home,
  Info,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { Currency, Language } from '../../types';
import { fromDisplayAmount } from '../../utils/format';
import { BrandLogo } from '../TactileUI';

interface OnboardingWalkthroughProps {
  lang: Language;
  initialCurrency: Currency;
  onChangeLanguage: (lang: Language) => void;
  onChangeCurrency: (currency: Currency) => void;
  onComplete: (monthlyBudgetMad: number) => void;
}

const COPY = {
  en: {
    skip: 'Skip',
    next: 'Next',
    start: 'Go to Today Dashboard',
    step1Title: 'Welcome to LifeOS!',
    step1Sub: 'Pick your language and default currency to get started.',
    langLabel: 'LANGUAGE',
    currencyLabel: 'DEFAULT CURRENCY',
    step2Title: 'Set your monthly budget',
    step2Sub: 'Optional — track how much you have left each month. You can change this anytime.',
    budgetPlaceholder: 'e.g. 6000',
    step3Title: 'Your daily command center',
    step3Sub: 'Everything starts at 0 XP. Tap the green + button anytime to add your first item!',
    tabs: [
      { title: 'Today', desc: 'Daily progress ring, reminders & quick habit check-ins.' },
      { title: 'Finance', desc: 'Monthly budget, savings goals, and spending breakdown.' },
      { title: 'Plans', desc: '7-day calendar, priority tasks & recurring bills.' },
      { title: 'Habits', desc: 'Daily streaks, 7-day dot trackers & weekly XP chart.' },
    ],
    orbTip: 'Tap the floating green + button to add an Expense, Task, or Habit.',
  },
  fr: {
    skip: 'Passer',
    next: 'Suivant',
    start: "Aller à Aujourd'hui",
    step1Title: 'Bienvenue sur LifeOS !',
    step1Sub: 'Choisissez votre langue et votre devise par défaut pour commencer.',
    langLabel: 'LANGUE',
    currencyLabel: 'DEVISE PAR DÉFAUT',
    step2Title: 'Définissez votre budget mensuel',
    step2Sub: 'Facultatif — suivez ce qu’il vous reste chaque mois. Modifiable à tout moment.',
    budgetPlaceholder: 'ex. 6000',
    step3Title: 'Votre tableau de bord',
    step3Sub: 'Tout commence à 0 XP. Appuyez sur le bouton vert + pour ajouter votre premier élément !',
    tabs: [
      { title: "Aujourd'hui", desc: 'Anneau de progrès, rappels et habitudes rapides.' },
      { title: 'Finances', desc: "Budget mensuel, objectifs d'épargne et catégories." },
      { title: 'Plans', desc: 'Agenda 7 jours, priorités et factures récurrentes.' },
      { title: 'Habitudes', desc: 'Séries quotidiennes, suivi 7 jours et graphique XP.' },
    ],
    orbTip: 'Appuyez sur le bouton flottant vert + pour ajouter Dépense, Tâche ou Habitude.',
  },
  ar: {
    skip: 'تخطي',
    next: 'التالي',
    start: 'الذهاب إلى اليوم',
    step1Title: 'مرحباً بك في LifeOS!',
    step1Sub: 'اختر لغتك وعملتك الافتراضية للبدء.',
    langLabel: 'اللغة',
    currencyLabel: 'العملة الافتراضية',
    step2Title: 'حدّد ميزانيتك الشهرية',
    step2Sub: 'اختياري — تتبّع ما يتبقى لك كل شهر. يمكنك تعديلها في أي وقت.',
    budgetPlaceholder: 'مثال: 6000',
    step3Title: 'مركز قيادتك اليومي',
    step3Sub: 'كل شيء يبدأ من 0 XP. اضغط على زر + الأخضر في أي وقت لإضافة أول عنصر!',
    tabs: [
      { title: 'اليوم', desc: 'حلقة التقدم اليومي، التذكيرات وتسجيل العادات السريع.' },
      { title: 'المالية', desc: 'الميزانية الشهرية، أهداف التوفير وتفصيل المصاريف.' },
      { title: 'الخطط', desc: 'تقويم 7 أيام، الأولويات والفواتير المتكررة.' },
      { title: 'العادات', desc: 'السلاسل اليومية، تتبع 7 أيام ومخطط XP الأسبوعي.' },
    ],
    orbTip: 'اضغط على زر + الأخضر العائم لإضافة مصروف أو مهمة أو عادة.',
  },
} as const;

export function OnboardingWalkthrough({
  lang,
  initialCurrency,
  onChangeLanguage,
  onChangeCurrency,
  onComplete,
}: OnboardingWalkthroughProps) {
  const c = COPY[lang];
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const [budget, setBudget] = useState('');

  const finish = (skipBudget = false) => {
    const val = skipBudget ? 0 : Number(budget);
    const mad = val > 0 ? fromDisplayAmount(val, currency) : 0;
    onComplete(mad);
  };

  const tabIcons = [
    { icon: <Home className="w-5 h-5" />, cls: 'bg-feather-green-tint text-feather-green-text' },
    { icon: <Wallet className="w-5 h-5" />, cls: 'bg-feather-green-tint text-feather-green-text' },
    { icon: <CalendarDays className="w-5 h-5" />, cls: 'bg-macaw-blue-tint text-macaw-blue-text' },
    { icon: <Flame className="w-5 h-5" />, cls: 'bg-beetle-purple-tint text-beetle-purple-text' },
  ];

  return (
    <div className="min-h-[100dvh] bg-white dark:bg-slate-900 md:bg-transparent px-4 sm:px-5 py-4 md:py-10 flex flex-col justify-between md:justify-center pt-safe pb-safe">
      <div className="flex-1 flex flex-col justify-between md:flex-none md:w-full md:bg-white md:dark:bg-slate-900 md:rounded-[28px] md:border-2 md:border-b-[4px] md:border-border-subtle md:dark:border-slate-700 md:p-7">
      {/* Top Progress Bar + Skip */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-2.5 flex-1 rounded-full transition-colors duration-200 ${
                i <= step ? 'bg-feather-green' : 'bg-border-subtle dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => finish(step < 2)}
          className="rounded-full border-2 border-border-subtle dark:border-slate-700 bg-surface-subtle dark:bg-slate-800 px-3.5 py-1.5 text-[12px] font-extrabold text-on-surface-muted shrink-0"
        >
          {c.skip}
        </button>
      </div>

      {/* Step Content */}
      <div className="flex-1 flex flex-col justify-center py-6 space-y-6 animate-fade-in" key={step}>
        {step === 0 && (
          <>
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-full border-[3px] border-feather-green bg-feather-green-tint/40 flex items-center justify-center p-2">
                <BrandLogo size={40} />
              </div>
              <h1 className="text-[26px] leading-[32px] font-extrabold text-on-surface dark:text-slate-100">
                {c.step1Title}
              </h1>
              <p className="text-[14px] font-semibold text-on-surface-muted max-w-[300px] mx-auto">
                {c.step1Sub}
              </p>
            </div>

            <div className="space-y-4 text-start">
              <div className="tactile-card p-4 space-y-2.5">
                <p className="text-[11px] font-extrabold tracking-wider text-on-surface-muted flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-beetle-purple" />
                  {c.langLabel}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { code: 'en', label: 'English' },
                      { code: 'fr', label: 'Français' },
                      { code: 'ar', label: 'العربية' },
                    ] as const
                  ).map((item) => {
                    const active = lang === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => onChangeLanguage(item.code)}
                        className={`tactile-btn rounded-[14px] border-2 border-b-[3px] py-2.5 text-[13px] font-extrabold min-h-[44px] ${
                          active
                            ? 'bg-feather-green border-feather-green-edge text-white'
                            : 'bg-white dark:bg-slate-800 border-border-subtle dark:border-slate-700 text-on-surface dark:text-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="tactile-card p-4 space-y-2.5">
                <p className="text-[11px] font-extrabold tracking-wider text-on-surface-muted flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-feather-green" />
                  {c.currencyLabel}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(['MAD', 'EUR', 'USD'] as Currency[]).map((cur) => {
                    const active = currency === cur;
                    return (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => {
                          setCurrency(cur);
                          onChangeCurrency(cur);
                        }}
                        className={`tactile-btn rounded-[14px] border-2 border-b-[3px] py-2.5 text-[14px] font-extrabold min-h-[44px] ${
                          active
                            ? 'bg-macaw-blue border-macaw-blue-edge text-white'
                            : 'bg-white dark:bg-slate-800 border-border-subtle dark:border-slate-700 text-on-surface dark:text-slate-200'
                        }`}
                      >
                        {cur}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="text-center space-y-2">
              <div className="w-20 h-20 mx-auto rounded-[24px] border-2 border-b-[4px] border-feather-green bg-feather-green-tint flex items-center justify-center text-feather-green">
                <Wallet className="w-10 h-10" />
              </div>
              <h1 className="text-[26px] leading-[32px] font-extrabold text-on-surface dark:text-slate-100 pt-1">
                {c.step2Title}
              </h1>
              <p className="text-[14px] font-semibold text-on-surface-muted max-w-[300px] mx-auto leading-relaxed">
                {c.step2Sub}
              </p>
            </div>

            <div className="tactile-card p-4">
              <div className="flex items-center rounded-[16px] border-2 border-border-subtle dark:border-slate-700 bg-surface-subtle dark:bg-slate-800 px-4 py-3 focus-within:border-feather-green">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder={c.budgetPlaceholder}
                  className="w-full bg-transparent text-[26px] font-extrabold text-on-surface dark:text-slate-100 outline-none tabular-nums"
                  dir="ltr"
                />
                <span className="text-[15px] font-extrabold text-on-surface-muted ms-2">{currency}</span>
              </div>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-bee-gold-tint border-2 border-bee-gold px-3 py-1 text-[12px] font-extrabold text-bee-gold-text">
                <Sparkles className="w-3.5 h-3.5" />
                <span>0 XP → Ready</span>
              </div>
              <h1 className="text-[25px] leading-[31px] font-extrabold text-on-surface dark:text-slate-100">
                {c.step3Title}
              </h1>
              <p className="text-[14px] font-semibold text-on-surface-muted max-w-[310px] mx-auto">
                {c.step3Sub}
              </p>
            </div>

            <div className="space-y-2.5 text-start">
              {c.tabs.map((tab, idx) => (
                <div key={tab.title} className="tactile-card p-3 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 ${tabIcons[idx].cls}`}>
                    {tabIcons[idx].icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-extrabold text-on-surface dark:text-slate-100">{tab.title}</p>
                    <p className="text-[12px] font-semibold text-on-surface-muted leading-snug">{tab.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-[18px] border-2 border-feather-green bg-feather-green-tint/60 p-3 flex items-center gap-3 text-start">
              <div className="w-10 h-10 rounded-full bg-feather-green border-b-2 border-feather-green-edge text-white flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5 stroke-[3]" />
              </div>
              <p className="text-[12px] font-extrabold text-feather-green-text leading-snug">{c.orbTip}</p>
            </div>
          </>
        )}
      </div>

      {/* Bottom CTA */}
      <button
        type="button"
        onClick={() => {
          if (step < 2) {
            setStep((s) => (s + 1) as 0 | 1 | 2);
          } else {
            finish(false);
          }
        }}
        className="tactile-btn w-full rounded-[16px] bg-feather-green border-b-4 border-feather-green-edge py-4 text-[16px] font-extrabold text-white flex items-center justify-center gap-2 min-h-[54px]"
      >
        {step === 2 && <Check className="w-5 h-5 stroke-[3]" />}
        <span>{step === 2 ? c.start : c.next}</span>
      </button>
      </div>
    </div>
  );
}

// Keep Info export unused warning away if needed
export { Info };
