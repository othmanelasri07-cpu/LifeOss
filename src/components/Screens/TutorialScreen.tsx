import { useState } from 'react';
import { CalendarDays, Flame, Plus, Sparkles, Users, Wallet } from 'lucide-react';
import type { Language } from '../../types';

interface TutorialScreenProps {
  lang: Language;
  username: string;
  onFinish: () => void;
}

const SLIDES = {
  en: {
    badge: 'YOUR LIFEOS TOUR',
    skip: 'Skip',
    next: 'Next',
    start: 'Start Fresh!',
    slides: [
      { title: 'Build daily habits', body: 'Check in on your habits to grow your streak and earn XP for showing up consistently.', tip: 'Start with one small habit and build from there.' },
      { title: 'Plan your day', body: 'Add tasks, reminders, and recurring plans. Complete them to earn XP and keep your day on track.', tip: 'Your upcoming plans stay together in one place.' },
      { title: 'Stay on top of your money', body: 'Track income, expenses, budgets, and savings goals in MAD, EUR, or USD.', tip: 'Tap the detached green + orb to add an expense or income instantly.' },
      { title: 'Grow with friends', body: 'Add friends, cheer their milestones, join challenges, and compare your weekly progress.', tip: 'Open the Social tab to find friends and keep each other motivated.' },
    ],
  },
  fr: {
    badge: 'DÉCOUVREZ LIFEOS',
    skip: 'Passer',
    next: 'Suivant',
    start: "C'est parti !",
    slides: [
      { title: 'Construisez vos habitudes', body: 'Validez vos habitudes pour faire grandir votre série et gagner des XP chaque jour.', tip: 'Commencez par une petite habitude.' },
      { title: 'Planifiez votre journée', body: 'Ajoutez des tâches, rappels et plans récurrents. Terminez-les pour gagner des XP.', tip: 'Retrouvez vos prochains plans au même endroit.' },
      { title: 'Gardez le contrôle de votre budget', body: "Suivez vos revenus, dépenses, budgets et objectifs d'épargne en MAD, EUR ou USD.", tip: 'Utilisez le bouton + vert pour ajouter rapidement une opération.' },
      { title: 'Progressez avec vos amis', body: 'Ajoutez des amis, encouragez leurs réussites et participez à des défis ensemble.', tip: 'Ouvrez l’onglet Social pour retrouver vos amis.' },
    ],
  },
  ar: {
    badge: 'جولة LIFEOS',
    skip: 'تخطي',
    next: 'التالي',
    start: 'ابدأ الآن!',
    slides: [
      { title: 'ابنِ عاداتك اليومية', body: 'سجّل عاداتك كل يوم لتنمية سلسلة إنجازاتك وكسب نقاط XP.', tip: 'ابدأ بعادة صغيرة واحدة.' },
      { title: 'نظّم يومك', body: 'أضف المهام والتذكيرات والخطط المتكررة، وأكملها لكسب النقاط.', tip: 'ستجد خططك القادمة كلها في مكان واحد.' },
      { title: 'تابع أموالك', body: 'تابع دخلك ومصاريفك وميزانيتك وأهداف التوفير بالدرهم أو اليورو أو الدولار.', tip: 'اضغط على زر + الأخضر لإضافة عملية بسرعة.' },
      { title: 'تقدّم مع أصدقائك', body: 'أضف أصدقاءك وشجّع إنجازاتهم وشاركهم التحديات وتقدّم الأسبوع.', tip: 'افتح تبويب الاجتماعي للعثور على أصدقائك.' },
    ],
  },
} as const;

export function TutorialScreen({ lang, username, onFinish }: TutorialScreenProps) {
  // Never let the tour fall out of the app's language.
  const c = SLIDES[lang] ?? SLIDES.en;
  const [idx, setIdx] = useState(0);
  const slide = c.slides[idx];
  const isLast = idx === c.slides.length - 1;

  const visuals = [
    { icon: <Flame className="w-14 h-14 text-beetle-purple fill-beetle-purple/20" />, wrap: 'bg-beetle-purple-tint border-beetle-purple', accent: 'text-beetle-purple-text bg-beetle-purple-tint', btn: 'bg-beetle-purple border-beetle-purple-edge' },
    { icon: <CalendarDays className="w-14 h-14 text-macaw-blue" />, wrap: 'bg-macaw-blue-tint border-macaw-blue', accent: 'text-macaw-blue-text bg-macaw-blue-tint', btn: 'bg-macaw-blue border-macaw-blue-edge' },
    { icon: <Wallet className="w-14 h-14 text-bee-gold" />, wrap: 'bg-bee-gold-tint border-bee-gold', accent: 'text-bee-gold-text bg-bee-gold-tint', btn: 'bg-bee-gold border-bee-gold-edge' },
    { icon: <Users className="w-14 h-14 text-feather-green" />, wrap: 'bg-feather-green-tint border-feather-green', accent: 'text-feather-green-text bg-feather-green-tint', btn: 'bg-feather-green border-feather-green-edge' },
  ];
  const v = visuals[idx];

  return (
    <div className="lifeos-tour-screen min-h-[100dvh] bg-surface px-5 flex flex-col justify-between pb-safe md:max-w-md mx-auto dark:bg-[#131F24]">
      {/* Top Progress + Skip */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="mb-2 text-[10px] font-extrabold tracking-[.14em] text-on-surface-muted">{c.badge} · {idx + 1}/4</p>
          <div className="flex items-center gap-1.5">
            {c.slides.map((_, i) => <div key={i} className={`h-2.5 flex-1 rounded-full ${i <= idx ? 'bg-feather-green' : 'bg-border-subtle dark:bg-slate-700'}`}/>)}
          </div>
        </div>
        <button type="button" onClick={onFinish} className="shrink-0 rounded-full border-2 border-border-subtle bg-surface-subtle px-3 py-2 text-[12px] font-bold text-on-surface-muted">{c.skip}</button>
      </div>

      {/* Main Slide Content */}
      <div className="tour-slide flex-1 flex flex-col items-center justify-center text-center px-2 gap-4 py-2 animate-fade-in" key={idx}>
        <div className={`tour-card w-28 h-28 rounded-[24px] border-[3px] border-b-[6px] flex items-center justify-center shrink-0 ${v.wrap}`}>
          {v.icon}
        </div>

        <div className="space-y-2 max-w-[310px] overflow-y-auto">
          {idx === 0 && username && (
            <p dir="ltr" className="text-[13px] font-extrabold text-feather-green-text flex items-center justify-center gap-1">
              <Sparkles className="w-4 h-4" />
              @{username}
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
        <div className="flex items-center gap-2 pt-1 pb-2">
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
        className={`tactile-btn mt-2 w-full rounded-[16px] border-b-4 py-4 text-[16px] font-extrabold text-white min-h-[54px] ${v.btn}`}
      >
        {isLast ? c.start : c.next}
      </button>
    </div>
  );
}