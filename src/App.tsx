import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CloudUpload } from 'lucide-react';
import { useLifeOS } from './hooks/useLifeOS';
import type { QuickAddTab, Screen } from './types';
import { getTodayIso } from './utils/format';
import { BottomNav, DesktopSidebar, TopBar } from './components/TactileUI';
const QuickAddModal = lazy(() => import('./components/QuickAddModal').then((m) => ({ default: m.QuickAddModal })));
// Load screens on demand so the initial app shell stays small.
const TodayScreen = lazy(() => import('./components/Screens/TodayScreen').then((m) => ({ default: m.TodayScreen })));
const FinanceScreen = lazy(() => import('./components/Screens/FinanceScreen').then((m) => ({ default: m.FinanceScreen })));
const PlansScreen = lazy(() => import('./components/Screens/PlansScreen').then((m) => ({ default: m.PlansScreen })));
const HabitsScreen = lazy(() => import('./components/Screens/HabitsScreen').then((m) => ({ default: m.HabitsScreen })));
const ProfileScreen = lazy(() => import('./components/Screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen })));
const SocialScreen = lazy(() => import('./components/Screens/SocialScreen').then((m) => ({ default: m.SocialScreen })));
const SettingsScreen = lazy(() => import('./components/Screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen })));
const AuthScreen = lazy(() => import('./components/Screens/AuthScreen').then((m) => ({ default: m.AuthScreen })));
const OnboardingWalkthrough = lazy(() => import('./components/Screens/OnboardingWalkthrough').then((m) => ({ default: m.OnboardingWalkthrough })));
const TutorialScreen = lazy(() => import('./components/Screens/TutorialScreen').then((m) => ({ default: m.TutorialScreen })));

const TOAST_TONES = {
  green: 'bg-feather-green border-feather-green-edge text-white',
  blue: 'bg-macaw-blue border-macaw-blue-edge text-white',
  purple: 'bg-beetle-purple border-beetle-purple-edge text-white',
  gold: 'bg-bee-gold border-bee-gold-edge text-on-surface',
  red: 'bg-cardinal-red border-cardinal-red-edge text-white',
};

// Screens that can be reopened from the URL; auth and onboarding are decided by state
const URL_SCREENS = ['today', 'finance', 'plans', 'habits', 'social', 'profile', 'settings'];

export default function App() {
  const app = useLifeOS();
  const hasSession = Boolean(app.user || app.guestActive);

  const [socialSeen, setSocialSeen] = useState(0);
  const [screen, setScreen] = useState<Screen>(() => {
    const hash = window.location.hash.slice(1);
    return URL_SCREENS.includes(hash) ? (hash as Screen) : 'today';
  });
  const [prevScreen, setPrevScreen] = useState<Screen>('today');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddTab, setQuickAddTab] = useState<QuickAddTab>('transaction');
  const [plansQuickFocused, setPlansQuickFocused] = useState(false);

  // URL routing: signed-out visitors must not be sent back to a stale dashboard hash.
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (hasSession && URL_SCREENS.includes(hash)) setScreen(hash as Screen);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [hasSession]);

  useEffect(() => {
    if (!app.profileReady || !hasSession) return;
    // Auth/onboarding are state-driven flow screens, not URL destinations.
    if (screen === 'auth' || screen === 'onboarding' || screen === 'tutorial') return;
    if (window.location.hash.slice(1) !== screen) window.location.hash = screen;
  }, [screen, app.profileReady, hasSession]);

  // Sync auth / onboarding transitions automatically
  useEffect(() => {
    if (!app.profileReady) return;
    if (!hasSession) {
      if (screen !== 'auth') setScreen('auth');
      return;
    }
    // A guest may stay on the auth screen to sign in; a signed-in user moves on
    if (screen === 'auth' && !app.user) return;
    if (!app.onboarded) {
      if (screen !== 'onboarding') setScreen('onboarding');
      return;
    }
    if (app.user && !app.state.profile.tutorialCompleted) {
      if (screen !== 'tutorial') setScreen('tutorial');
      return;
    }
    if (screen === 'auth' || screen === 'onboarding' || screen === 'tutorial') {
      setScreen('today');
    }
  }, [app.profileReady, hasSession, app.user, app.onboarded, screen]);

  // Global modal scroll lock: prevent background scrolling when any modal/overlay is open
  useEffect(() => {
    // Track all modal/overlay states that should lock body scroll
    const modalsOpen = [
      // QuickAdd modal (transaction/task/habit forms)
      quickAddOpen,
      // Merge prompt modal
      app.showMergePrompt,
    ];

    const isAnyModalOpen = modalsOpen.some((s) => s);
    document.body.style.overflow = isAnyModalOpen ? 'hidden' : '';
  }, [quickAddOpen, app.showMergePrompt, screen]);

  const navigate = (next: Screen) => {
    if (next === 'settings' || next === 'auth') {
      setPrevScreen(screen === 'auth' ? 'today' : screen);
    }
    if (next !== 'plans') {
      setPlansQuickFocused(false);
    }
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
    // Update URL hash (the hashchange handler will also fire)
    location.hash = next;
  };

  const openQuickAdd = (tab: QuickAddTab) => {
    setQuickAddTab(tab);
    setQuickAddOpen(true);
  };

  const defaultQuickAddForScreen = (): QuickAddTab => {
    if (screen === 'plans') return 'task';
    if (screen === 'habits') return 'habit';
    return 'transaction';
  };

  const handleSignOut = async () => {
    await app.signOutUser();
    setScreen('auth');
  };

  const isFlowScreen = screen === 'auth' || screen === 'onboarding' || screen === 'tutorial';
  const showChrome = !isFlowScreen;
  const showTopBar = !isFlowScreen && screen !== 'settings';
  const showFab = showChrome && !(screen === 'plans' && plansQuickFocused);

  // Swipe between the five primary tabs. The nav pill follows the finger.
  const PRIMARY_TABS: Screen[] = ['today', 'finance', 'plans', 'habits', 'social'];
  const [dragX, setDragX] = useState(0);
  const dragRef = useRef<{ x: number; y: number; axis: 'h' | 'v' | null }>({ x: 0, y: 0, axis: null });
  const dragDir = app.lang === 'ar' ? -1 : 1;

  const handleTouchStart = (e: React.TouchEvent) => {
    const t0 = e.touches[0];
    dragRef.current = { x: t0.clientX, y: t0.clientY, axis: null };
    setDragX(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const s = dragRef.current;
    const t0 = e.touches[0];
    const dx = t0.clientX - s.x;
    const dy = t0.clientY - s.y;
    if (!s.axis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      s.axis = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'h' : 'v';
    }
    if (s.axis !== 'h') return;
    const i = PRIMARY_TABS.indexOf(screen);
    if (i < 0) return;
    const outward = dragDir * dx;
    const atEdge = (outward > 0 && i === 0) || (outward < 0 && i === PRIMARY_TABS.length - 1);
    // Resist past the first and last tab instead of sliding into nothing.
    setDragX(Math.max(-56, Math.min(56, atEdge ? dx * 0.22 : dx * 0.5)));
  };

  const handleTouchEnd = () => {
    const s = dragRef.current;
    dragRef.current = { x: 0, y: 0, axis: null };
    const dx = dragX;
    setDragX(0);
    if (s.axis !== 'h' || Math.abs(dx) < 56) return;
    const i = PRIMARY_TABS.indexOf(screen);
    if (i < 0) return;
    const next = PRIMARY_TABS[dragDir * dx < 0 ? i + 1 : i - 1];
    if (next) navigate(next);
  };

  // Opening Social counts as seeing the pending requests, so the dot clears.
  useEffect(() => {
    if (screen === 'social') setSocialSeen(app.pendingRequestCount);
  }, [screen, app.pendingRequestCount]);

  const userLabel = app.user
    ? app.user.displayName || app.user.email || app.state.profile.username || app.t.guestLabel
    : app.t.guestLabel;

  // A restored session must never flash the sign-in screen: hold the first paint
  // until Firebase has answered whether there is a user, and until the profile is
  // loaded. useLifeOS caps both waits with its own fallback timer.
  if (app.authLoading || !app.profileReady) {
    return (
      <div className="flex h-[100dvh] min-h-[100dvh] w-full flex-col items-center justify-center gap-4 bg-white dark:bg-[#131F24]">
        <img src="/logo.png" alt="" className="h-14 w-14 rounded-2xl" />
        <div aria-label="Loading" role="status" className="h-9 w-9 animate-spin rounded-full border-[3px] border-feather-green-tint border-t-feather-green-fill" />
      </div>
    );
  }

  return (
    <div className="h-[100dvh] min-h-[100dvh] overflow-hidden bg-white md:bg-[#F2F4F2] dark:bg-[#0F191E] md:dark:bg-[#0F191E] flex w-full md:h-auto md:overflow-visible">
      <div className="relative w-full h-full min-h-0 bg-white dark:bg-[#131F24] md:dark:bg-[#131F24] md:h-auto md:min-h-[100dvh] md:flex md:border-x-2 md:border-border-subtle dark:md:border-slate-800">
        {/* Desktop Sidebar (Left in LTR, Right in Arabic RTL) */}
        {showChrome && (
          <DesktopSidebar
            active={screen}
            t={app.t}
            isSynced={Boolean(app.user)}
            userLabel={userLabel}
            onNavigate={navigate}
            onQuickAdd={() => openQuickAdd(defaultQuickAddForScreen())}
          />
        )}

        <div className="flex-1 min-w-0 flex flex-col h-full min-h-0 md:h-auto">
        {/* Top Bar */}
        {showTopBar && (
          <TopBar
            streak={app.state.stats.streak}
            dailyXp={app.state.stats.dailyXp}
            isSynced={Boolean(app.user)}
            t={app.t}
            onBrandClick={() => navigate('profile')}
            onProfileClick={() => navigate('profile')}
            onSyncClick={() => navigate(app.user ? 'profile' : 'auth')}
          />
        )}

        {app.toast && (
          <div className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 78px)' }} aria-live="polite">
            <div key={app.toast.id} role="status" className={`w-fit max-w-full rounded-full border-b-4 px-4 py-2 text-center text-[13px] font-extrabold whitespace-normal break-words animate-toast-in pointer-events-none ${TOAST_TONES[app.toast.tone]}`}>
              {app.toast.text}
            </div>
          </div>
        )}

        {/* Screens */}
        <Suspense fallback={<div aria-busy="true" className="min-h-[40vh]" />}>
        <main className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain md:overflow-visible" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
          {screen === 'today' && (
            <TodayScreen
              state={app.state}
              t={app.t}
              lang={app.lang}
              isSignedIn={Boolean(app.user)}
              userName={app.user?.displayName}
              onNavigate={navigate}
              onOpenQuickAdd={openQuickAdd}
              onToggleTask={app.toggleTask}
              onToggleHabit={app.toggleHabitToday}
              onDismissGuestBanner={app.dismissGuestBanner}
            />
          )}

          {screen === 'finance' && (
            <FinanceScreen
              state={app.state}
              t={app.t}
              lang={app.lang}
              onChangeCurrency={(currency) => app.updateSettings({ currency })}
              onOpenAddTransaction={() => openQuickAdd('transaction')}
              onOpenAddGoal={() => openQuickAdd('goal')}
              onTopUpGoal={app.topUpGoal}
              onDeleteTransaction={app.deleteTransaction}
            />
          )}

          {screen === 'plans' && (
            <PlansScreen
              state={app.state}
              t={app.t}
              lang={app.lang}
              onToggleTask={app.toggleTask}
              onAddQuickTask={(title, dueDate) =>
                app.addTask({
                  title,
                  dueDate: dueDate || getTodayIso(),
                  time: '15:00',
                  priority: 'medium',
                  category: 'plan',
                  period: 'afternoon',
                })
              }
              onDeleteTask={app.deleteTask}
              onNotifyToast={(msg) => app.showToast(msg, 'blue')}
              onQuickInputFocusChange={setPlansQuickFocused}
            />
          )}

          {screen === 'habits' && (
            <HabitsScreen
              state={app.state}
              t={app.t}
              onToggleHabit={app.toggleHabitToday}
              onOpenNewHabit={() => openQuickAdd('habit')}
              onDeleteHabit={app.deleteHabit}
            />
          )}

          {screen === 'social' && (
            <SocialScreen
              user={app.user}
              onNavigate={navigate}
              username={app.state.profile.username}
              xp={app.state.stats.xp}
              streak={app.state.stats.streak}
              weeklyXp={app.state.stats.weeklyXp}
              isDark={app.state.settings.theme === 'dark'}
              onToggleTheme={() => app.updateSettings({ theme: app.state.settings.theme === 'dark' ? 'light' : 'dark' })}
              onUsernameUpdated={(username) => app.updateProfile({ username })}
              onShowToast={app.showToast}
              t={app.t}
            />
          )}

          {screen === 'profile' && (
            <ProfileScreen
              state={app.state}
              t={app.t}
              user={app.user}
              username={app.state.profile.username}
              onUpdatePublicIdentity={app.updatePublicIdentity}
              onNavigate={navigate}
              onUpdateSettings={app.updateSettings}
              onGoogleSignIn={() => {
                void app.signInWithGoogle().then((ok) => {
                  if (!ok) navigate('auth');
                });
              }}
              onSignOut={handleSignOut}
              onExportCsv={app.exportCsv}
              onShowToast={app.showToast}
              syncError={app.syncError}
            />
          )}

          {screen === 'settings' && (
            <SettingsScreen
              state={app.state}
              t={app.t}
              user={app.user}
              username={app.state.profile.username}
              onUpdatePublicIdentity={app.updatePublicIdentity}
              onBack={() => navigate(prevScreen === 'settings' ? 'profile' : prevScreen)}
              onNavigate={navigate}
              onUpdateSettings={app.updateSettings}
              onExportCsv={app.exportCsv}
              onResetLocalData={app.resetLocalData}
              onSignOut={handleSignOut}
              reminders={app.reminders}
              cookieConsent={app.cookieConsent}
              acceptAllCookies={app.acceptAllCookies}
              rejectOptionalCookies={app.rejectOptionalCookies}
              customizeCookies={app.customizeCookies}
            />
          )}

          {screen === 'auth' && (
            <AuthScreen
              t={app.t}
              streak={app.state.stats.streak}
              isFirebaseConfigured={app.isFirebaseConfigured}
              authLoading={app.authLoading}
              authError={app.authError}
              authErrorCode={app.authErrorCode}
              canGoBack={hasSession}
              onClearError={() => app.setAuthError(null)}
              onBack={() => navigate(prevScreen)}
              onContinueAsGuest={() => {
                app.enterGuestSession();
                navigate(app.state.profile.onboardingCompleted ? 'today' : 'onboarding');
              }}
              onGoogleSignIn={app.signInWithGoogle}
              onEmailSignIn={app.signInWithEmail}
              onEmailSignUp={app.signUpWithEmail}
              onForgotPassword={app.resetPassword}
            />
          )}

          {screen === 'onboarding' && (
            <OnboardingWalkthrough
              lang={app.lang}
              initialCurrency={app.state.settings.currency}
              requiresIdentity={Boolean(app.user)}
              userId={app.user?.uid}
              initialUsername={app.state.profile.username}
              initialAvatar={app.user?.photoURL || ''}
              onChangeLanguage={(language) => void app.updateSettings({ language })}
              onChangeCurrency={(currency) => void app.updateSettings({ currency })}
              onComplete={async (monthlyBudgetMad, identity) => {
                if (identity) await app.updatePublicIdentity(identity.username, identity.avatar);
                app.updateProfileInfo({
                  monthlyBudget: monthlyBudgetMad,
                  onboardingCompleted: true,
                  tutorialCompleted: !identity,
                });
                navigate(identity ? 'tutorial' : 'today');
              }}
            />
          )}

          {screen === 'tutorial' && (
            <TutorialScreen
              lang={app.lang}
              username={app.state.profile.username}
              onFinish={() => {
                app.updateProfileInfo({ tutorialCompleted: true });
                navigate('today');
              }}
            />
          )}
        </main>
        </Suspense>
        </div>

        {/* Bottom Navigation Bar + Detached Green "+" Orb */}
        {showChrome && (
          <BottomNav
            active={screen}
            t={app.t}
            showOrb={showFab}
            onNavigate={navigate}
            onQuickAdd={() => openQuickAdd(defaultQuickAddForScreen())}
            lang={app.lang}
            swipeOffset={dragX}
            socialBadge={app.pendingRequestCount > socialSeen}
          />
        )}

        {/* Quick-Add Bottom Sheet */}
        <Suspense fallback={null}>
          <QuickAddModal
            open={quickAddOpen}
            initialTab={quickAddTab}
            currency={app.state.settings.currency}
            t={app.t}
            onClose={() => setQuickAddOpen(false)}
            onAddTransaction={app.addTransaction}
            onAddTask={app.addTask}
            onAddHabit={app.addHabit}
            onAddGoal={app.addGoal}
          />
        </Suspense>

        {/* Guest-to-Cloud Merge Prompt Modal */}
        {app.showMergePrompt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-fade-in">
            <div className="w-full max-w-sm rounded-[24px] border-2 border-b-[4px] border-macaw-blue bg-white p-5 space-y-4 text-start">
              <div className="w-12 h-12 rounded-full bg-macaw-blue-tint text-macaw-blue flex items-center justify-center">
                <CloudUpload className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-[19px] font-extrabold text-on-surface">{app.t.mergePromptTitle}</h3>
                <p className="text-[14px] font-semibold text-on-surface-muted mt-1 leading-relaxed">
                  {app.t.mergePromptBody}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={app.dismissMergeGuest}
                  className="tactile-btn rounded-[16px] border-2 border-b-4 border-border-subtle bg-white py-3 text-[13px] font-extrabold text-on-surface min-h-[48px]"
                >
                  {app.t.skipMergeBtn}
                </button>
                <button
                  type="button"
                  onClick={app.confirmMergeGuest}
                  className="tactile-btn rounded-[16px] bg-macaw-blue-fill border-b-4 border-macaw-blue-fill-edge py-3 text-[13px] font-extrabold text-white min-h-[48px]"
                >
                  {app.t.mergeBtn}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}