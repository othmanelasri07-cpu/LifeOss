import { Glass } from 'glisse';
import type { ReactNode } from 'react';
import {
  BookOpen,
  CalendarDays,
  Car,
  CloudCheck,
  CloudUpload,
  Flame,
  Footprints,
  GraduationCap,
  Heart,
  Home,
  Laptop,
  PiggyBank,
  Plane,
  Plus,
  Receipt,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Target,
  User,
  UserPlus,
  Utensils,
  Wallet,
  Droplets,
  Banknote,
} from 'lucide-react';
import type { GoalIcon, HabitColor, HabitIcon, Language, Screen, TransactionCategory } from '../types';
import type { Translations } from '../i18n/translations';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';

export function BrandLogo({ size = 24 }: { size?: number }) {
  return (
    <img
      src="/logo.png"
      alt="LifeOS"
      width={size}
      height={size}
      className="rounded-[12px] object-cover shrink-0 select-none"
      draggable={false}
    />
  );
}

interface TopBarProps {
  streak: number;
  dailyXp: number;
  isSynced: boolean;
  t: Translations;
  onBrandClick: () => void;
  onSyncClick: () => void;
  onProfileClick: () => void;
}

export function TopBar({ streak, dailyXp, isSynced, t, onBrandClick, onSyncClick, onProfileClick }: TopBarProps) {
  const animatedXp = useAnimatedNumber(dailyXp);
  return (
    <header className="lifeos-mobile-topbar sticky top-0 z-30 bg-white/65 dark:bg-[#131F24]/65 backdrop-blur-[20px] backdrop-saturate-150 border-b border-white/85 dark:border-slate-700/60 shadow-[0_4px_20px_rgba(15,23,42,0.06)] px-4 py-3 flex items-center gap-2 transition-colors duration-300 group">
      <button
        type="button"
        onClick={onBrandClick}
        className="liquid-glass-interactive inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 ps-1.5 pe-3 py-1 rounded-full bg-feather-green-tint/50 border-2 border-feather-green/40 hover:border-feather-green text-feather-green-text hover:bg-feather-green-tint/80 active:bg-feather-green-tint/60 min-h-[44px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-feather-green focus-visible:ring-offset-2"
        aria-label="LifeOS"
      >
        <BrandLogo size={22} />
        <span className="hidden min-[360px]:inline whitespace-nowrap text-[14px] font-extrabold tracking-tight">{t.brand}</span>
      </button>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onProfileClick}
          className="liquid-glass-interactive inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2.5 py-1 rounded-full bg-fox-orange-tint/50 border-2 border-fox-orange/40 hover:border-fox-orange text-fox-orange-text hover:bg-fox-orange-tint/80 active:bg-fox-orange-tint/60 min-h-[44px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fox-orange focus-visible:ring-offset-2"
          aria-label={t.a11yStreak}
        >
          <Flame className="w-4 h-4 text-fox-orange fill-fox-orange" />
          <span>{streak}</span>
        </button>

        <button
          type="button"
          onClick={onProfileClick}
          className="liquid-glass-interactive inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2.5 py-1 rounded-full bg-bee-gold-tint/50 border-2 border-bee-gold/40 hover:border-bee-gold text-bee-gold-text hover:bg-bee-gold-tint/80 active:bg-bee-gold-tint/60 dark:bg-slate-800 dark:border-yellow-700 dark:text-yellow-200 dark:hover:bg-slate-700 min-h-[44px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bee-gold focus-visible:ring-offset-2"
          aria-label={t.a11yXp}
        >
          <Star className="w-4 h-4 text-bee-gold-edge fill-bee-gold" />
          <span className="whitespace-nowrap">
            {Math.round(animatedXp)} {t.xpUnit}
          </span>
        </button>

        <button
          type="button"
          onClick={onSyncClick}
          aria-label={isSynced ? t.synced : t.sync}
          className={`inline-flex shrink-0 liquid-glass-interactive items-center gap-1 px-1.5 py-1 rounded-full border-2 text-[10px] font-extrabold min-h-[44px] ${
            isSynced
              ? 'border-feather-green bg-feather-green-tint/50 text-feather-green-text hover:bg-feather-green-tint/80'
              : 'border-macaw-blue bg-macaw-blue-tint/50 text-macaw-blue-text hover:bg-macaw-blue-tint/80'
          }`}
        >
          {isSynced ? <CloudCheck className="w-4 h-4 shrink-0" /> : <CloudUpload className="w-4 h-4 shrink-0" />}
          <span className="hidden min-[360px]:inline whitespace-nowrap">{isSynced ? t.synced : t.sync}</span>
          <span className="inline min-[360px]:hidden whitespace-nowrap">{isSynced ? t.synced : t.sync}</span>
        </button>
      </div>
    </header>
  );
}

interface BottomNavProps {
  active: Screen;
  t: Translations;
  showOrb: boolean;
  onNavigate: (s: Screen) => void;
  onQuickAdd: () => void;
  lang: Language;
  swipeOffset?: number;
  socialBadge?: boolean;
}

export function BottomNav({ active, t, showOrb, onNavigate, onQuickAdd, lang, swipeOffset = 0, socialBadge = false }: BottomNavProps) {
  const isRtl = lang === 'ar';
  const items: { id: Screen; label: string; shortLabel: string; icon: ReactNode; activeClass: string; iconColor: string }[] = [
    {
      id: 'today',
      label: t.navToday,
      shortLabel: lang === 'fr' ? 'Jour' : lang === 'ar' ? 'اليوم' : 'Today',
      icon: <Home className="w-5 h-5" />,
      activeClass: 'bg-feather-green-tint/90 text-feather-green-text',
      iconColor: 'text-feather-green',
    },
    {
      id: 'finance',
      label: t.navFinance,
      shortLabel: lang === 'fr' ? 'Fin.' : lang === 'ar' ? 'مال' : 'Money',
      icon: <Wallet className="w-5 h-5" />,
      activeClass: 'bg-feather-green-tint/90 text-feather-green-text',
      iconColor: 'text-feather-green',
    },
    {
      id: 'plans',
      label: t.navPlans,
      shortLabel: lang === 'fr' ? 'Plans' : lang === 'ar' ? 'مهام' : 'Plans',
      icon: <CalendarDays className="w-5 h-5" />,
      activeClass: 'bg-macaw-blue-tint/90 text-macaw-blue-text',
      iconColor: 'text-macaw-blue',
    },
    {
      id: 'habits',
      label: t.navHabits,
      shortLabel: lang === 'fr' ? 'Hab.' : lang === 'ar' ? 'عادات' : 'Habits',
      icon: <Flame className="w-5 h-5" />,
      activeClass: 'bg-beetle-purple-tint/90 text-beetle-purple-text',
      iconColor: 'text-beetle-purple',
    },
    {
      id: 'social',
      label: t.navFriends,
      shortLabel: lang === 'fr' ? 'Amis' : lang === 'ar' ? 'أصدقاء' : 'Friends',
      icon: <UserPlus className="w-5 h-5" />,
      activeClass: 'bg-macaw-blue-tint/90 text-macaw-blue-text',
      iconColor: 'text-macaw-blue',
    },
  ];

  return (
    <nav
      aria-label={t.a11yPrimaryNav}
      className="lifeos-mobile-bottom-nav md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[400px] z-40 flex items-center gap-2 max-[359px]:gap-1 pb-safe"
      style={{ direction: isRtl ? 'rtl' : 'ltr' }}
    >
      <Glass className="liquid-glass-bar relative flex-1 grid grid-cols-5 items-center p-1 rounded-full text-center">
        {/* One pill that slides between tabs instead of a background per tab. */}
        <span
          aria-hidden="true"
          className="lifeos-nav-pill pointer-events-none absolute top-1 bottom-1 rounded-full"
          style={{
            width: 'calc((100% - 8px) / 5)',
            insetInlineStart: '4px',
            transform: `translateX(calc(${(isRtl ? -1 : 1) * items.findIndex((i) => i.id === active) * 100}% + ${swipeOffset}px))`,
            // While a swipe is in progress the pill tracks the finger with no easing.
            transition: swipeOffset === 0 ? undefined : 'none',
          }}
        />

        {items.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`liquid-glass-interactive relative z-10 min-w-0 flex flex-col items-center justify-center gap-0.5 py-1.5 px-0 rounded-full min-h-[48px] transition-transform duration-150 ease-out active:scale-95 ${
                isActive ? 'text-on-surface' : 'text-on-surface-muted dark:text-slate-400 hover:bg-surface-subtle/60'
              }`}
            >
              <span className={`lifeos-nav-icon inline-flex transition-transform duration-200 ease-out ${isActive ? `${item.iconColor} -translate-y-0.5 scale-110` : 'text-on-surface-muted dark:text-slate-400'}`}>
                {item.icon}
              </span>
              {/* One name per tab at every width: no short/long swap. */}
              <span className={`text-[9px] leading-[10px] max-[359px]:text-[8px] text-center max-w-full whitespace-nowrap px-0.5 ${isActive ? 'font-extrabold' : 'font-bold'}`}>
                {item.label}
              </span>
              {item.id === 'social' && socialBadge && (
                <span aria-hidden="true" className="absolute end-2 top-1 h-2 w-2 rounded-full bg-feather-green ring-2 ring-white dark:ring-[#131F24]" />
              )}
            </button>
          );
        })}
      </Glass>

      {showOrb && (
        <button
          type="button"
          onClick={onQuickAdd}
          aria-label={t.a11yQuickAdd}
          className="liquid-glass-interactive w-14 h-14 max-[359px]:w-12 max-[359px]:h-12 rounded-full bg-feather-green-fill/95 backdrop-blur-xl border-2 border-white/50 border-b-4 border-b-feather-green-edge text-white flex items-center justify-center shrink-0 shadow-[0_10px_24px_rgba(88,204,2,0.35),inset_0_2px_2px_rgba(255,255,255,0.5)] hover:shadow-[0_10px_30px_rgba(88,204,2,0.45)] transition-shadow duration-200"
        >
          <span className="text-[28px] font-extrabold leading-none">+</span>
        </button>
      )}
    </nav>
  );
}

interface DesktopSidebarProps {
  active: Screen;
  t: Translations;
  isSynced: boolean;
  userLabel: string;
  onNavigate: (s: Screen) => void;
  onQuickAdd: () => void;
}

export function DesktopSidebar({
  active,
  t,
  isSynced,
  userLabel,
  onNavigate,
  onQuickAdd,
}: DesktopSidebarProps) {
  const navItems: { id: Screen; label: string; icon: ReactNode; activeCls: string }[] = [
    { id: 'today', label: t.navToday, icon: <Home className="w-5 h-5" />, activeCls: 'bg-feather-green-tint border-feather-green text-feather-green-text' },
    { id: 'finance', label: t.navFinance, icon: <Wallet className="w-5 h-5" />, activeCls: 'bg-feather-green-tint border-feather-green text-feather-green-text' },
    { id: 'plans', label: t.navPlans, icon: <CalendarDays className="w-5 h-5" />, activeCls: 'bg-macaw-blue-tint border-macaw-blue text-macaw-blue-text' },
    { id: 'habits', label: t.navHabits, icon: <Flame className="w-5 h-5" />, activeCls: 'bg-beetle-purple-tint border-beetle-purple text-beetle-purple-text' },
    { id: 'profile', label: t.profileTitle, icon: <User className="w-5 h-5" />, activeCls: 'bg-bee-gold-tint border-bee-gold text-bee-gold-text' },
    { id: 'settings', label: t.settingsTitle, icon: <Settings className="w-5 h-5" />, activeCls: 'bg-surface-subtle border-on-surface-muted text-on-surface' },
  ];

  return (
    <aside className="lifeos-desktop-sidebar hidden md:flex md:flex-col md:w-64 lg:w-72 md:shrink-0 md:sticky md:top-0 md:h-dvh bg-white dark:bg-slate-900 border-e-2 border-border-subtle dark:border-slate-800 p-4 justify-between">
      <div className="space-y-5">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('today')}
          className="flex items-center gap-2.5 px-2 py-1 text-start"
        >
          <BrandLogo size={34} />
          <span className="text-[22px] font-extrabold tracking-tight text-feather-green-text dark:text-feather-green">
            {t.brand}
          </span>
        </button>

        {/* Primary Quick Add CTA */}
        <button
          type="button"
          onClick={onQuickAdd}
          className="tactile-btn w-full rounded-[16px] bg-feather-green-fill border-b-4 border-feather-green-fill-edge py-3 px-4 text-[15px] font-extrabold text-white flex items-center justify-center gap-2 min-h-[48px]"
        >
          <Plus className="w-5 h-5 stroke-[3]" />
          <span>{t.qaExpense === 'Expense' ? 'Quick Add' : t.qaSaveTransaction}</span>
        </button>

        {/* Nav Links */}
        <nav className="space-y-1.5" aria-label={t.a11ySidebarNav}>
          {navItems.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 rounded-[16px] border-2 px-3.5 py-2.5 text-[14px] font-extrabold transition-colors min-h-[46px] ${
                  isActive
                    ? item.activeCls
                    : 'border-transparent text-on-surface-muted dark:text-slate-300 hover:bg-surface-subtle dark:hover:bg-slate-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sync / Account Footer */}
      <button
        type="button"
        onClick={() => onNavigate(isSynced ? 'profile' : 'auth')}
        className={`tactile-btn w-full rounded-[20px] border-2 border-b-[3px] p-3 flex items-center gap-3 text-start ${
          isSynced
            ? 'border-feather-green bg-feather-green-tint/50 text-feather-green-text'
            : 'border-macaw-blue bg-macaw-blue-tint/50 text-macaw-blue-text'
        }`}
      >
        {isSynced ? <CloudCheck className="w-5 h-5 shrink-0" /> : <CloudUpload className="w-5 h-5 shrink-0" />}
        <div className="min-w-0">
          <p className="text-[13px] font-extrabold truncate">{userLabel}</p>
          <p className="text-[11px] font-bold opacity-80">{isSynced ? t.synced : t.syncWithGoogle}</p>
        </div>
      </button>
    </aside>
  );
}

export function ProgressRing({ percent, size = 76 }: { percent: number; size?: number }) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E5E5E5"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#58CC02"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[16px] font-extrabold text-on-surface tabular-nums">{Math.round(clamped)}%</span>
      </div>
    </div>
  );
}

export function ToggleSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[32px] w-[54px] shrink-0 items-center rounded-full border-2 transition-colors duration-[140ms] ${
        checked ? 'bg-feather-green border-feather-green-edge' : 'bg-border-subtle border-[#CCCCCC]'
      }`}
    >
      <span
        className={`inline-block h-[22px] w-[22px] rounded-full bg-white transition-transform duration-[140ms] ${
          checked ? 'translate-x-[24px] rtl:-translate-x-[24px]' : 'translate-x-[3px] rtl:-translate-x-[3px]'
        }`}
      />
    </button>
  );
}

export function getCategoryMeta(cat: TransactionCategory, t: Translations) {
  switch (cat) {
    case 'food':
      return { label: t.catFood, icon: Utensils, altIcon: ShoppingCart, bg: 'bg-fox-orange-tint', fg: 'text-fox-orange-text', bar: 'bg-fox-orange' };
    case 'transport':
      return { label: t.catTransport, icon: Car, altIcon: Car, bg: 'bg-macaw-blue-tint', fg: 'text-macaw-blue-text', bar: 'bg-macaw-blue' };
    case 'bills':
      return { label: t.catBills, icon: Receipt, altIcon: Receipt, bg: 'bg-cardinal-red-tint', fg: 'text-cardinal-red-text', bar: 'bg-cardinal-red' };
    case 'shopping':
      return { label: t.catShopping, icon: ShoppingBag, altIcon: ShoppingBag, bg: 'bg-beetle-purple-tint', fg: 'text-beetle-purple-text', bar: 'bg-beetle-purple' };
    case 'health':
      return { label: t.catHealth, icon: Heart, altIcon: Heart, bg: 'bg-feather-green-tint', fg: 'text-feather-green-text', bar: 'bg-feather-green' };
    case 'income':
      return { label: t.catIncome, icon: Banknote, altIcon: Banknote, bg: 'bg-feather-green-tint', fg: 'text-feather-green-text', bar: 'bg-feather-green' };
    default:
      return { label: t.catOther, icon: PiggyBank, altIcon: PiggyBank, bg: 'bg-bee-gold-tint', fg: 'text-bee-gold-text', bar: 'bg-bee-gold' };
  }
}

export function GoalIconView({ icon, className }: { icon: GoalIcon; className?: string }) {
  switch (icon) {
    case 'laptop':
      return <Laptop className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'plane':
      return <Plane className={className} />;
    default:
      return <Target className={className} />;
  }
}

export function HabitIconView({ icon, className }: { icon: HabitIcon; className?: string }) {
  switch (icon) {
    case 'walk':
      return <Footprints className={className} />;
    case 'receipt':
      return <Receipt className={className} />;
    case 'water':
      return <Droplets className={className} />;
    case 'study':
      return <GraduationCap className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'savings':
      return <PiggyBank className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export const HABIT_COLOR_STYLES: Record<HabitColor, { tint: string; text: string; solid: string; edge: string; dot: string }> = {
  green: { tint: 'bg-feather-green-tint', text: 'text-feather-green-text', solid: 'bg-feather-green', edge: 'border-feather-green-edge', dot: 'bg-feather-green' },
  blue: { tint: 'bg-macaw-blue-tint', text: 'text-macaw-blue-text', solid: 'bg-macaw-blue', edge: 'border-macaw-blue-edge', dot: 'bg-macaw-blue' },
  purple: { tint: 'bg-beetle-purple-tint', text: 'text-beetle-purple-text', solid: 'bg-beetle-purple', edge: 'border-beetle-purple-edge', dot: 'bg-beetle-purple' },
  orange: { tint: 'bg-fox-orange-tint', text: 'text-fox-orange-text', solid: 'bg-fox-orange', edge: 'border-fox-orange-edge', dot: 'bg-fox-orange' },
  gold: { tint: 'bg-bee-gold-tint', text: 'text-bee-gold-text', solid: 'bg-bee-gold', edge: 'border-bee-gold-edge', dot: 'bg-bee-gold' },
  red: { tint: 'bg-cardinal-red-tint', text: 'text-cardinal-red-text', solid: 'bg-cardinal-red', edge: 'border-cardinal-red-edge', dot: 'bg-cardinal-red' },
};
