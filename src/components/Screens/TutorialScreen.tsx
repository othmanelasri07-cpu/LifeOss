import { useState } from 'react';
import { CalendarDays, Flame, Plus, Sparkles, Wallet } from 'lucide-react';
import type { Language } from '../../types';

interface TutorialScreenProps {
  lang: Language;
  username: string;
  onFinish: () => void;
}

const SLIDES = {
  en: {
    badge: 'STEP 2 OF 2',
    skip: 'Skip',
    next: 'Next',
    start: 'Start Fresh!',
    slides: [
      {
        title: 'Track your money',
        body: 'Log expenses, income, and savings goals in seconds with MAD, EUR, or USD.',
        tip: 'Tap the green + button anytime to add one.',
      },
      {
        title: 'Plan your day',
        body: 'Add tasks, reminders, and recurring bills — check them off to earn +15 XP each!',
        tip: 'Everything starts clean and empty so you only track what matters.',
      },
      {
        title: 'Build real habits',
        body: 'Check in daily to grow your streak flame, fill your weekly XP chart, and level up.',
        tip: "You're starting at 0 XP — let's build your first streak!",
      },
    ],
  },
  fr: {
    badge: 'ÉTAPE 2 SUR 2',
    skip: 'Passer',
    next: 'Suivant',
    start: "C'est parti !",
    slides: [
      {
        title: 'Suivez votre budget',
        body: "Ajoutez dépenses, revenus et objectifs d'épargne en quelques secondes (MAD, EUR, USD).",
        tip: 'Appuyez sur le bouton vert + à tout moment.',
      },
      {
        title: 'Planifiez votre journée',
        body: 'Créez des tâches, rappels et factures récurrentes — chaque validation rapporte +15 XP !',
        tip: 'Tout commence à zéro pour une organisation claire.',
      },
      {
        title: 'Créez vos habitudes',
        body: 'Validez chaque jour pour faire grandir votre série et remplir votre graphique XP.',
        tip: 'Vous démarrez à 0 XP — place à votre première série !',
      },
    ],
  },
  ar: {
    badge: 'الخطوة 2 من 2',
    skip: 'تخطي',
    next: 'التالي',
    start: 'ابدأ ahora!',
    slides: [
      {
        title: 'تتبع أموالك بسهولة',
        body: 'سجّل مصاريفك ودخلك وأهداف التوفير في ثوانٍ بالدرهم أو اليورو أو الدولار.',
        tip: 'اضغط على زر + الأخضر في أي وقت للإضافة.',
      },
      {
        title: 'نظّم يومك',
        body: 'أضف مهامك وتذكيراتك والفواتير المتكررة — كل إنجاز يمنحك +15 XP!',
        tip: 'كل شيء يبدأ فارغاً لتضيف فقط ما يهمك.',
      },
      {
        title: 'ابنِ عادات قوية',
        body: 'سجّل عاداتك يومياً لتنمية سلسلتك وملء مخطط XP الأسبوعي.',
        tip: 'تبدأ من 0 XP — لنبدأ سلسلتك الأولى!',
      },
    ],
  },
} as const;

export function TutorialScreen({ lang, username, onFinish }: TutorialScreenProps) {
  const c = SLIDES[lang];
  const [idx, setIdx] = useState(0);
  const slide = c.slides[idx];
  const isLast = idx === c.slides.length - 1;

  const visuals = [
    {
      icon: <Wallet className="w-14 h-14 text-feather-green" />,
      wrap: 'bg-feather-green-tint border-feather-green',
      accent: 'text-feather-green-text bg-feather-green-tint',
      btn: 'bg-feather-green border-feather-green-edge',
    },
    {
      icon: <CalendarDays className="w-14 h-14 text-macaw-blue" />,
      wrap: 'bg-macaw-blue-tint border-macaw-blue',
      accent: 'text-macaw-blue-text bg-macaw-blue-tint',
      btn: 'bg-macaw-blue border-macaw-blue-edge',
    },
    {
      icon: <Flame className="w-14 h-14 text-beetle-purple fill-beetle-purple/20" />,
      wrap: 'bg-beetle-purple-tint border-beetle-purple',
      accent: 'text-beetle-purple-text bg-beetle-purple-tint',
      btn: 'bg-beetle-purple border-beetle-purple-edge',
    },
  ];
  const v = visuals[idx];

  return (
    <div className="min-h-[60vh] bg-white px-5 py-6 flex flex-col justify-between pt-6 pb-safe md:max-w-md mx-auto">
      {/* Top Progress + Skip */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="h-3 flex-1 rounded-full bg-feather-green" />
          <div className="h-3 flex-1 rounded-full bg-feather-green" />
        </div>
        {/* Skip button - fixed position visible throughout tutorial */}
        <button
          type="button"
          onClick={onFinish}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-10 rounded-full border-2 border-border-subtle bg-surface-subtle px-4 py-3 text-[13px] font-bold text-on-surface shadow-sm focus:outline-none focus:ring-2 focus:ring-feather-green focus:ring-offset-2"
          aria-label={c.skip}
        >
          {c.skip}
        </button>
      </div>

      {/* Main Slide Content */}
      <div className="flex-1 flex flex-col items-center justify-center text-center px-2 space-y-5 animate-fade-in" key={idx}>
        <div className={`w-32 h-32 rounded-[32px] border-[3px] border-b-[6px] flex items-center justify-center ${v.wrap}`}>
          {v.icon}
        </div>

        <div className="space-y-2 max-w-[310px] overflow-y-auto">
          {idx === 0 && username && (
            <p className="text-[13px] font-extrabold text-feather-green-text flex items-center justify-center gap-1">
              <Sparkles className="w-4 h-4" />
              {username}
            </p>
          )}
          <h1 className="text-[28px] leading-[34px] font-extrabold text-on-surface tracking-tight">
            {slide.title}
          </h1>
          <p className="text-[15px] font-semibold text-on-surface-muted leading-relaxed">
            {slide.body}
          </p>
        </div>

        <div className={`rounded-[16px] px-4 py-2.5 text-[13px] font-extrabold flex items-center gap-2 max-w-[310px] ${v.accent}`}>
          {idx === 0 ? <Plus className="w-4 h-4 shrink-0" /> : <Sparkles className="w-4 h-4 shrink-0" />}
          <span>{slide.tip}</span>
        </div>

        {/* Slide dots */}
        <div className="flex items-center gap-2 pt-2">
          {c.slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2.5 rounded-full transition-all duration-200 ${
                i === idx ? 'w-8 bg-feather-green' : 'w-2.5 bg-border-subtle'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Bottom CTA */}
      <button
        type="button"
        onClick={() => (isLast ? onFinish() : setIdx((i) => i + 1))}
        className={`tactile-btn w-full rounded-[16px] border-b-4 py-4 text-[16px] font-extrabold text-white min-h-[54px] ${v.btn}`}
      >
        {isLast ? c.start : c.next}
      </button>
    </div>
  );
}