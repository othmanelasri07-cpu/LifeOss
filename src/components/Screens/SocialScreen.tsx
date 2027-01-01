import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ArrowLeft, Bell, Check, Clock3, MessageCircle, Search, UserPlus, Users, UserRound, X, Sun, Moon } from 'lucide-react';
import type { AuthUserInfo, Screen } from '../../types';
import type { Translations } from '../../i18n/translations';
import { SocialHubPanel, type HubTab } from './SocialHubPanel';
import { NotificationsList, useSocialNotifications, type PanelNotification } from '../SocialNotificationsPanel';
import { SocialState } from '../SocialState';
import { FriendChat } from '../FriendChat';
import {
  blockSocialUser,
  cancelFriendRequest,
  requestSenderLabel,
  profileLabel,
  getFriendRequests,
  getFriends,
  normalizeUsername,
  removeFriend,
  getSocialErrorMessage,
  respondToFriendRequest,
  searchProfiles,
  sendFriendRequest,
  type FriendRequest,
  type SocialProfile,
} from '../../lib/social';

function timestampMs(value: unknown) {
  if (value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') return value.toMillis();
  if (value && typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') return value.seconds * 1000;
  return typeof value === 'number' ? value : 0;
}

interface SocialScreenProps {
  user: AuthUserInfo | null;
  onNavigate: (screen: Screen) => void;
  username: string;
  xp: number;
  streak: number;
  weeklyXp: number[];
  isDark: boolean;
  onToggleTheme: () => void;
  onUsernameUpdated: (username: string) => void;
  onShowToast: (message: string, tone?: 'green' | 'blue' | 'purple' | 'gold' | 'red') => void;
  t: Translations;
}

export function SocialScreen({ user, onNavigate, username, xp, streak, weeklyXp, isDark, onToggleTheme, onShowToast, t }: SocialScreenProps) {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<SocialProfile[]>([]);
  const [friends, setFriends] = useState<SocialProfile[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'friends' | 'requests'>('friends');
  const [hubTab, setHubTab] = useState<HubTab>('activity');
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement | null>(null);
  const [bellAnchor, setBellAnchor] = useState<{ top: number; right: number } | null>(null);
  const openNotifications = () => {
    const rect = bellRef.current?.getBoundingClientRect();
    if (rect) {
      const vw = window.innerWidth;
      // The panel is right-aligned to the bell, but its left edge must never
      // leave the screen, so the offset is clamped against its own width.
      const width = Math.min(340, vw - 16);
      const right = Math.max(8, Math.min(vw - rect.right, vw - 8 - width));
      setBellAnchor({ top: Math.round(rect.bottom + 8), right: Math.round(right) });
    }
    setNotificationsOpen((v) => !v);
  };
  const { items: notifications, loading: notificationsLoading, error: notificationsError, markAllRead, markRead } = useSocialNotifications(user?.uid, setUnreadNotificationCount);
  const notifLang = ((document.documentElement.lang || 'en').slice(0, 2) as 'en' | 'fr' | 'ar');
  const notifLabels = notifLang === 'fr'
    ? { title: 'Notifications', markAll: 'Tout marquer comme lu', empty: 'Vous êtes à jour.', loading: 'Chargement…', failed: 'Impossible de charger les notifications.', read: 'Lu', unread: 'Non lu', seeMore: 'Voir plus' }
    : notifLang === 'ar'
      ? { title: 'الإشعارات', markAll: 'تحديد الكل كمقروء', empty: 'لا توجد إشعارات جديدة.', loading: 'جارٍ التحميل…', failed: 'تعذر تحميل الإشعارات.', read: 'مقروء', unread: 'غير مقروء', seeMore: 'عرض المزيد' }
      : { title: 'Notifications', markAll: 'Mark all as read', empty: 'You are all caught up.', loading: 'Loading…', failed: 'Could not load notifications.', read: 'Read', unread: 'Unread', seeMore: 'See more' };
  const openNotification = (n: PanelNotification) => {
    setNotificationsOpen(false);
    if (n.type === 'friend_request') { setSocialView('requests'); return; }
    if (n.type === 'friend_accepted') { setSocialView('friends'); return; }
    if (n.type === 'challenge_invite') { setHubTab('challenges'); return; }
    setHubTab('activity');
  };
  const [socialView, setSocialView] = useState<'home' | 'friends' | 'requests' | 'add' | 'notifications'>('home');
  const [removeTarget, setRemoveTarget] = useState<SocialProfile | null>(null);
  const [profileTarget, setProfileTarget] = useState<SocialProfile | null>(null);
  const [chatTarget, setChatTarget] = useState<SocialProfile | null>(null);
  // Adding or accepting a friend requires typing the username exactly first.
  const [confirmAction, setConfirmAction] = useState<{ kind: 'send'; profile: SocialProfile } | { kind: 'accept'; request: FriendRequest; username: string } | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const dialogRef = useRef<HTMLElement | null>(null);
  const removeTriggerRef = useRef<HTMLElement | null>(null);
  const friendsTabRef = useRef<HTMLButtonElement | null>(null);
  const requestsTabRef = useRef<HTMLButtonElement | null>(null);


  const refresh = useCallback(async (showLoading = false) => {
    if (!user) { setLoading(false); return; }
    if (showLoading) setLoading(true);
    try {
      const [nextFriends, nextRequests] = await Promise.all([getFriends(user.uid), getFriendRequests(user.uid)]);
      // No filtering here: the list is exactly what the friendships collection says.
      setFriends(nextFriends);
      setRequests(nextRequests);
    } catch (error) {
      onShowToast(getSocialErrorMessage(error, t.socialActionError), 'red');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, onShowToast, t.socialActionError]);

  useEffect(() => { void refresh(true); }, [refresh]);

  // Refresh on focus/visibility only; avoid background Firestore polling on the Spark plan.
  useEffect(() => {
    if (!user) return;
    const refreshOnFocus = () => { if (document.visibilityState === 'visible') void refresh(); };
    window.addEventListener('focus', refreshOnFocus);
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      window.removeEventListener('focus', refreshOnFocus);
      document.removeEventListener('visibilitychange', refreshOnFocus);
    };
  }, [refresh, user?.uid]);

  useEffect(() => {
    const term = normalizeUsername(search);
    if (!user || term.length < 3) {
      setResults([]);
      setSearching(false);
      return;
    }
    let active = true;
    setSearching(true);
    const timer = window.setTimeout(() => {
      void searchProfiles(term, user.uid).then((items) => {
        if (active) setResults(items);
      }).catch((error) => {
        // Searching only filters. A validation sentence here would be about a
        // username being written, which this screen never does.
        if (!active) return;
        const message = getSocialErrorMessage(error, t.socialSearchError);
        if (/username/i.test(message)) return;
        onShowToast(message, 'red');
      }).finally(() => { if (active) setSearching(false); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, user?.uid, onShowToast, t.socialSearchError]);



  const askToSendRequest = (profile: SocialProfile) => {
    setConfirmText('');
    setConfirmError('');
    setConfirmAction({ kind: 'send', profile });
  };

  const askToAccept = (request: FriendRequest) => {
    setConfirmText('');
    setConfirmError('');
    setConfirmAction({ kind: 'accept', request, username: normalizeUsername(request.fromUsername || '') });
  };

  const confirmMatches = () => {
    if (!confirmAction) return false;
    const expected = confirmAction.kind === 'send' ? normalizeUsername(confirmAction.profile.username || '') : confirmAction.username;
    // Exact, character for character: no near-match, no case folding.
    return expected.length > 0 && confirmText.trim() === expected;
  };

  const runConfirmed = async () => {
    if (!confirmAction) return;
    if (!confirmMatches()) {
      setConfirmError(t.socialConfirmMismatch);
      return;
    }
    const action = confirmAction;
    setConfirmAction(null);
    setConfirmText('');
    setConfirmError('');
    if (action.kind === 'send') await sendRequest(action.profile);
    else await respond(action.request, true);
  };

  const sendRequest = async (profile: SocialProfile) => {
    if (!user) return;
    setBusy(true);
    try {
      await sendFriendRequest(user.uid, profile, normalizeUsername(username));
      onShowToast(t.socialRequestSent, 'green');
      setResults((items) => items.filter((item) => item.uid !== profile.uid));
      await refresh();
    } catch (error) {
      const message = getSocialErrorMessage(error, t.socialActionError);
      if (String((error as Error)?.message || '') === 'USERNAME_REQUIRED' || /USERNAME_REQUIRED/.test(message)) {
        onShowToast(t.socialUsernameFirst, 'blue');
        onNavigate('settings');
      } else {
        onShowToast(message, 'red');
      }
    } finally { setBusy(false); }
  };

  const respond = async (request: FriendRequest, accept: boolean) => {
    setBusy(true);
    try {
      await respondToFriendRequest(request, accept);
      onShowToast(accept ? t.socialRequestAccepted : t.socialRequestDeclined, accept ? 'green' : 'blue');
      await refresh();
    } catch (error) {
      onShowToast(getSocialErrorMessage(error, t.socialActionError), 'red');
    } finally { setBusy(false); }
  };

  const cancel = async (request: FriendRequest) => {
    setBusy(true);
    try {
      await cancelFriendRequest(request);
      await refresh();
    } catch (error) {
      onShowToast(getSocialErrorMessage(error, t.socialActionError), 'red');
    } finally { setBusy(false); }
  };

  const confirmRemove = async () => {
    if (!user || !removeTarget) return;
    setBusy(true);
    try {
      await removeFriend(user.uid, removeTarget.uid);
      onShowToast(t.socialFriendRemoved, 'blue');
      setRemoveTarget(null);
      await refresh();
    } catch (error) {
      onShowToast(getSocialErrorMessage(error, t.socialActionError), 'red');
    } finally { setBusy(false); }
  };

  const blockProfile = async () => {
    if (!user || !profileTarget || profileTarget.uid === user.uid) return;
    setBusy(true);
    try {
      await blockSocialUser(user.uid, profileTarget);
      setProfileTarget(null);
      onShowToast(document.documentElement.lang.startsWith('ar') ? 'تم حظر المستخدم.' : document.documentElement.lang.startsWith('fr') ? 'Utilisateur bloqué.' : 'User blocked.', 'green');
      await refresh();
    } catch (error) {
      onShowToast(getSocialErrorMessage(error, t.socialActionError), 'red');
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (!removeTarget) {
      removeTriggerRef.current?.focus();
      return;
    }
    const dialog = dialogRef.current;
    const focusable = () => Array.from(dialog?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ) || []);
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) {
        event.preventDefault();
        setRemoveTarget(null);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [removeTarget, busy]);

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, current: 'friends' | 'requests') => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const next = event.key === 'Home' ? 'friends' : event.key === 'End' ? 'requests' : current === 'friends' ? 'requests' : 'friends';
    setActiveTab(next);
    (next === 'friends' ? friendsTabRef.current : requestsTabRef.current)?.focus();
  };

  const incoming = useMemo(() => requests.filter((item) => item.toUid === user?.uid), [requests, user?.uid]);
  const outgoing = useMemo(() => requests.filter((item) => item.fromUid === user?.uid), [requests, user?.uid]);
  const requestCount = incoming.length + outgoing.length;
  const searchTerm = normalizeUsername(search);

  if (!user) {
    return (
      <section className="lifeos-social-screen lifeos-social-guest mx-auto w-full max-w-2xl px-4 py-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-feather-green-tint text-feather-green-text"><Users className="h-8 w-8" /></div>
        <h1 className="mt-4 text-2xl font-extrabold text-on-surface">{t.socialCommunity}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm font-semibold leading-6 text-on-surface-muted">{t.socialSignInPrompt}</p>
        <button type="button" onClick={() => onNavigate('auth')} className="mt-5 min-h-12 w-full max-w-xs rounded-2xl bg-feather-green-fill px-5 py-3 text-sm font-extrabold text-white">{t.socialSignIn}</button>
      </section>
    );
  }

  return (
    <section className="lifeos-social-screen mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-40 pt-5 md:px-8" style={{ paddingBottom: 'calc(160px + env(safe-area-inset-bottom))' }}>
      <header className="lifeos-social-header flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {socialView !== 'home' && <button type="button" onClick={() => setSocialView('home')} aria-label={t.close} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-border-subtle bg-surface text-on-surface"><ArrowLeft className="h-4 w-4 rtl:rotate-180" /></button>}
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-feather-green-text"><Users className="h-4 w-4" /><p className="text-xs font-extrabold uppercase tracking-[.16em]">{t.socialCommunity}</p></div>
            <h1 className="mt-1 text-2xl font-extrabold text-on-surface">{socialView === 'notifications' ? notifLabels.title : socialView === 'friends' ? t.socialFriends : socialView === 'requests' ? t.socialRequests : socialView === 'add' ? t.socialFindPeople : document.documentElement.lang.startsWith('ar') ? 'الاجتماعي' : document.documentElement.lang.startsWith('fr') ? 'Espace social' : 'Social'}</h1>
            {socialView === 'home' && <p className="mt-1 max-w-lg text-sm font-semibold leading-6 text-on-surface-muted">{document.documentElement.lang.startsWith('ar') ? 'حافظ على تواصلك مع أصدقائك وواصل التقدم معاً.' : document.documentElement.lang.startsWith('fr') ? 'Restez connectés et progressez ensemble.' : 'Stay connected and make progress together.'}</p>}
          </div>
        </div>
        {notificationsOpen && (
          <>
            <div className="fixed inset-0 z-[60]" onClick={() => setNotificationsOpen(false)} aria-hidden="true" />
            <div className="fixed z-[61]" style={{ top: bellAnchor?.top ?? 76, right: bellAnchor?.right ?? 12 }} role="dialog" aria-label={notifLabels.title}>
              <NotificationsList
                items={notifications}
                loading={notificationsLoading}
                error={notificationsError}
                labels={notifLabels}
                lang={notifLang}
                maxItems={2}
                onSeeMore={() => { setNotificationsOpen(false); setSocialView('notifications'); window.scrollTo({ top: 0 }); }}
                onMarkAllRead={() => void markAllRead()}
                onItemClick={(n) => { void markRead(n); openNotification(n); }}
              />
            </div>
          </>
        )}
        <div className="flex shrink-0 gap-2">
          {socialView === 'home' && <button type="button" onClick={onToggleTheme} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-border-subtle bg-surface text-on-surface shadow-sm">{isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>}
          {socialView === 'home' && <button type="button" ref={bellRef} onClick={openNotifications} aria-expanded={notificationsOpen} aria-haspopup="dialog" aria-label={document.documentElement.lang.startsWith('ar') ? 'الإشعارات' : 'Notifications'} className="relative flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-border-subtle bg-surface text-on-surface shadow-sm"><Bell className="h-5 w-5" />{unreadNotificationCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cardinal-red px-1 text-[10px] font-extrabold text-white">{unreadNotificationCount}</span>}</button>}
          {socialView === 'home' && <button type="button" onClick={() => setSocialView('add')} aria-label={t.socialFindPeople} className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-macaw-blue bg-macaw-blue-fill text-white shadow-sm"><UserPlus className="h-5 w-5" /></button>}
        </div>
      </header>

      {socialView === 'home' && <section className="rounded-[24px] border-2 border-border-subtle bg-surface p-3 shadow-sm">
        <div className="flex items-center gap-3 rounded-[20px] bg-surface-subtle p-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-feather-green bg-feather-green-tint text-lg font-extrabold text-feather-green-text">{user.photoURL ? <img src={user.photoURL} alt="" className="h-full w-full object-cover" /> : (user.displayName?.slice(0,1) || 'L').toUpperCase()}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-on-surface">{user.displayName || 'LifeOS'}</p><p dir="ltr" className="truncate text-xs font-bold text-on-surface-muted">@{username || 'username'}</p></div>
          <div className="flex shrink-0 flex-col items-end gap-1"><span className="rounded-xl bg-bee-gold-tint px-2.5 py-1 text-[11px] font-extrabold text-bee-gold-text tabular-nums">XP {xp}</span><span className="flex items-center gap-1 rounded-xl bg-fox-orange-tint px-2 py-1 text-[10px] font-extrabold text-fox-orange-text"><span aria-hidden="true">🔥</span>{streak} {t.streak}</span></div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => { setActiveTab('friends'); setSocialView('friends'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-border-subtle bg-surface-subtle px-3 text-xs font-extrabold text-on-surface"><Users className="h-4 w-4 text-macaw-blue" />{t.socialFriends}<span className="tabular-nums">{friends.length}</span></button>
          <button type="button" onClick={() => { setActiveTab('requests'); setSocialView('requests'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 border-border-subtle bg-surface-subtle px-3 text-xs font-extrabold text-on-surface"><UserPlus className="h-4 w-4 text-macaw-blue" />{t.socialRequests}<span className="tabular-nums">{incoming.length}</span></button>
        </div>
      </section>}

      {socialView === 'home' && <section className="rounded-[24px] border-2 border-border-subtle bg-surface p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-extrabold text-on-surface">{document.documentElement.lang.startsWith('ar') ? 'الأصدقاء الآن' : document.documentElement.lang.startsWith('fr') ? 'Vos amis' : 'Your friends'}</h2><button type="button" onClick={() => { setActiveTab('friends'); setSocialView('friends'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="text-xs font-extrabold text-feather-green-text">{document.documentElement.lang.startsWith('ar') ? 'عرض الكل' : document.documentElement.lang.startsWith('fr') ? 'Tout voir' : 'See all'} ({friends.length})</button></div>
        {loading ? <div className="mt-3 flex gap-3 overflow-hidden">{[0,1,2,3].map(i=><div key={i} className="h-[68px] w-[62px] shrink-0 animate-pulse rounded-2xl bg-surface-subtle" />)}</div> : friends.length === 0 ? <p className="mt-3 rounded-2xl bg-surface-subtle p-4 text-center text-xs font-semibold text-on-surface-muted">{t.socialEmptyFriendsBody}</p> : <div className="mt-3 flex gap-3 overflow-x-auto pb-1">{friends.slice(0,10).map(friend=><button key={friend.uid} type="button" onClick={()=>setProfileTarget(friend)} className="flex w-[64px] shrink-0 flex-col items-center gap-1.5"><span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-feather-green bg-feather-green-tint text-sm font-extrabold text-feather-green-text"><span className="flex h-full w-full items-center justify-center overflow-hidden rounded-[13px]">{friend.photoURL?<img src={friend.photoURL} alt="" className="h-full w-full object-cover"/>:(friend.displayName?.slice(0,1)||friend.username.slice(0,1)||'?').toUpperCase()}</span><span aria-hidden="true" className={`absolute -bottom-0.5 -end-0.5 z-10 h-3.5 w-3.5 rounded-full border-2 border-surface dark:border-[#131F24] ${timestampMs(friend.lastActive) && Date.now()-timestampMs(friend.lastActive)<5*60*1000?'bg-feather-green':'bg-slate-400'}`}/></span><span dir="auto" className="max-w-full truncate text-[10px] font-bold text-on-surface-muted">{profileLabel(friend)}</span></button>)}</div>}
      </section>}

      {socialView === 'home' && <section className="lifeos-social-card rounded-[24px] border-2 border-border-subtle bg-surface p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-on-surface">{document.documentElement.lang.startsWith('ar') ? 'طلبات الصداقة' : document.documentElement.lang.startsWith('fr') ? "Demandes d’amis" : 'Friend Requests'}</h2>
          <button type="button" onClick={() => { setActiveTab('requests'); setSocialView('requests'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="min-h-11 rounded-xl px-3 text-xs font-extrabold text-feather-green-text">{document.documentElement.lang.startsWith('ar') ? 'مراجعة' : document.documentElement.lang.startsWith('fr') ? 'Voir' : 'Review'}</button>
        </div>
        {incoming.length === 0 ? <p className="mt-2 rounded-2xl bg-surface-subtle p-3 text-center text-xs font-semibold text-on-surface-muted">{t.socialNoIncoming}</p> : <div className="mt-2 space-y-2">{incoming.slice(0, 2).map((request) => <div key={request.id} className="flex min-w-0 items-center gap-2 rounded-2xl bg-surface-subtle p-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-feather-green-tint text-feather-green-text"><UserRound className="h-4 w-4" aria-hidden="true" /></span><div className="min-w-0 flex-1"><p dir="auto" className="truncate text-sm font-extrabold text-on-surface">{requestSenderLabel(request)}</p><p className="text-xs text-on-surface-muted">{t.socialWantsConnect}</p></div><button type="button" disabled={busy} onClick={() => askToAccept(request)} className="min-h-10 rounded-xl bg-feather-green-fill px-3 text-xs font-extrabold text-white">{t.socialAccept}</button><button type="button" disabled={busy} onClick={() => void respond(request, false)} className="min-h-10 rounded-xl border border-border-subtle px-3 text-xs font-extrabold text-on-surface">{t.socialDecline}</button></div>)}</div>}
      </section>}

      {socialView === 'add' && <section className="lifeos-social-card rounded-[24px] border-2 border-border-subtle bg-surface p-4 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><Search className="h-5 w-5 text-feather-green" /> {t.socialFindPeople}</h2>
        <div className="mt-3 flex min-h-12 min-w-0 items-center gap-2 rounded-2xl border-2 border-border-subtle bg-surface-subtle px-3">
          <Search className="h-4 w-4 shrink-0 text-on-surface-muted" />
          <input aria-label={t.socialSearchAria} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.socialSearchPlaceholder} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="search-bare min-w-0 flex-1 bg-transparent py-3 text-sm font-semibold text-on-surface outline-none placeholder:text-on-surface-muted focus:outline-none focus:ring-0" />
          {search && <button type="button" aria-label={t.socialClearSearchAria} onClick={() => setSearch('')} className="rounded-lg p-1 text-on-surface-muted"><X className="h-4 w-4" /></button>}
        </div>
        <p className="mt-2 text-[11px] font-semibold text-on-surface-muted">{t.socialSearchMinHint}</p>
        <div className="mt-3 space-y-2" aria-live="polite">
          {searching && <SocialState variant="loading" compact title={t.socialSearching}/>}
          {!searching && results.map((profile) => { const isFriend = friends.some((friend) => friend.uid === profile.uid); const pending = outgoing.some((request) => request.toUid === profile.uid); const incomingRequest = incoming.find((request) => request.fromUid === profile.uid); return <div key={profile.uid} className="lifeos-social-person flex min-w-0 items-center gap-3 rounded-2xl bg-surface-subtle p-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-feather-green-tint text-sm font-extrabold text-feather-green-text">{profile.photoURL ? <img src={profile.photoURL} alt="" className="h-full w-full object-cover" /> : (profile.displayName?.trim().slice(0,1) || profile.username?.slice(0,1) || '?').toUpperCase()}</div><button type="button" onClick={() => setProfileTarget(profile)} className="min-w-0 flex-1 text-start"><p className="truncate text-sm font-extrabold text-on-surface">{profile.displayName}</p><p dir="ltr" className="truncate text-xs font-semibold text-on-surface-muted">@{profile.username}</p></button>{isFriend ? <span aria-label={t.socialFriends} className="flex h-10 min-w-10 items-center justify-center rounded-xl bg-feather-green-tint text-feather-green-text"><Check className="h-4 w-4"/></span> : incomingRequest ? <button type="button" disabled={busy} onClick={()=>askToAccept(incomingRequest)} aria-label={t.socialAccept} className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-xl bg-feather-green-fill px-3 text-white disabled:opacity-50"><Check className="h-4 w-4"/></button> : <button type="button" disabled={busy || pending} onClick={(event) => { event.stopPropagation(); askToSendRequest(profile); }} aria-label={pending ? t.socialRequests : t.socialAdd + ' @' + profile.username} className={`flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-xl px-3 text-xs font-extrabold text-white disabled:opacity-50 ${pending ? 'bg-bee-gold' : 'bg-feather-green-fill'}`}>{pending ? <Clock3 className="h-4 w-4"/> : <UserPlus className="h-4 w-4" />}</button>}</div>})}
          {!searching && searchTerm.length >= 3 && results.length === 0 && <SocialState variant="empty" compact title={t.socialNoResults}/>}
        </div>
      </section>}

      {(socialView === 'friends' || socialView === 'requests') && <section id="social-friends" className="lifeos-social-card rounded-[24px] border-2 border-border-subtle bg-surface p-4 shadow-sm">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface-subtle p-1" role="tablist" aria-label={`${t.socialFriends} and ${t.socialRequests}`}>
          <button ref={friendsTabRef} id="social-friends-tab" type="button" role="tab" aria-controls="social-tab-panel" aria-selected={activeTab === 'friends'} onKeyDown={(event) => handleTabKeyDown(event, 'friends')} onClick={() => setActiveTab('friends')} className={`min-h-11 rounded-xl px-2 py-2 text-sm font-extrabold transition-colors ${activeTab === 'friends' ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-muted'}`}>{t.socialFriends} <span className="tabular-nums">({friends.length})</span></button>
          <button ref={requestsTabRef} id="social-requests-tab" type="button" role="tab" aria-controls="social-tab-panel" aria-selected={activeTab === 'requests'} onKeyDown={(event) => handleTabKeyDown(event, 'requests')} onClick={() => setActiveTab('requests')} className={`min-h-11 rounded-xl px-2 py-2 text-sm font-extrabold transition-colors ${activeTab === 'requests' ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-muted'}`}>{t.socialRequests} <span className="tabular-nums">({requestCount})</span></button>
        </div>
        {loading ? <div className="mt-4"><SocialState variant="loading" title={t.socialLoading}/></div> : activeTab === 'friends' ? (
          <div id="social-tab-panel" role="tabpanel" aria-labelledby="social-friends-tab" className="mt-3 space-y-2">
            {friends.map((friend) => <div key={friend.uid} className="lifeos-social-person flex min-w-0 items-center gap-3 rounded-2xl bg-surface-subtle p-3"><div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-macaw-blue-tint text-sm font-extrabold text-macaw-blue-text"><span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full">{friend.photoURL ? <img src={friend.photoURL} alt="" className="h-full w-full object-cover" /> : (friend.displayName?.trim().slice(0,1) || friend.username?.slice(0,1) || '?').toUpperCase()}</span><span aria-hidden="true" className={`absolute -bottom-0.5 -end-0.5 z-10 h-3 w-3 rounded-full border-2 border-surface dark:border-[#131F24] ${timestampMs(friend.lastActive) && Date.now() - timestampMs(friend.lastActive) < 5 * 60 * 1000 ? 'bg-feather-green' : 'bg-slate-400'}`} /></div><button type="button" onClick={() => setProfileTarget(friend)} className="min-w-0 flex-1 text-start"><p className="truncate text-sm font-extrabold text-on-surface">{friend.displayName}</p><p dir="ltr" className="truncate text-xs font-semibold text-on-surface-muted">{profileLabel(friend)} · {timestampMs(friend.lastActive) && Date.now() - timestampMs(friend.lastActive) < 5 * 60 * 1000 ? t.socialOnline : t.socialOffline}</p>{friend.showStats !== false && <p className="mt-1 text-[10px] font-semibold text-on-surface-muted">{t.socialStreak(friend.streak || 0)}</p>}{timestampMs(friend.lastActive) > 0 && <p className="text-[10px] font-semibold text-on-surface-muted">{t.socialLastActive(new Date(timestampMs(friend.lastActive)).toLocaleString(document.documentElement.lang || 'en', { dateStyle: 'short', timeStyle: 'short' }))}</p>}</button><button type="button" onClick={() => setChatTarget(friend)} aria-label={`${t.socialMessage} ${profileLabel(friend)}`} className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle text-on-surface-muted"><MessageCircle className="h-4 w-4" /></button><button type="button" disabled={busy} onClick={(event) => { event.stopPropagation(); removeTriggerRef.current = event.currentTarget; setRemoveTarget(friend); }} aria-label={`${t.socialRemove} ${profileLabel(friend)}`} className="min-h-10 shrink-0 rounded-xl border border-border-subtle px-3 text-xs font-bold text-on-surface-muted disabled:opacity-50" >{t.socialRemove}</button></div>)}
            {friends.length === 0 && <SocialState variant="empty" title={t.socialEmptyFriendsTitle} description={t.socialEmptyFriendsBody}/>}
          </div>
        ) : (
          <div id="social-tab-panel" role="tabpanel" aria-labelledby="social-requests-tab" className="mt-4 space-y-5">
            <div><h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-on-surface-muted">{t.socialIncoming} · {incoming.length}</h3>{incoming.map((request) => <div key={request.id} className="mb-2 flex min-w-0 items-center gap-2 rounded-2xl bg-surface-subtle p-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-feather-green-tint text-feather-green-text"><UserRound className="h-4 w-4" aria-hidden="true" /></span><div className="min-w-0 flex-1"><p dir="auto" className="truncate text-sm font-extrabold text-on-surface">{requestSenderLabel(request)}</p><p className="text-xs text-on-surface-muted">{t.socialWantsConnect}</p></div><button type="button" disabled={busy} onClick={() => void respond(request,true)} aria-label={`${t.socialAccept} ${requestSenderLabel(request)}`} className="flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-feather-green-fill p-2 text-white disabled:opacity-50"><Check className="h-4 w-4" /></button><button type="button" disabled={busy} onClick={() => void respond(request,false)} aria-label={`${t.socialDecline} ${requestSenderLabel(request)}`} className="flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-border-subtle p-2 text-on-surface-muted disabled:opacity-50"><X className="h-4 w-4" /></button></div>)}{incoming.length === 0 && <SocialState variant="empty" compact title={t.socialNoIncoming}/>}</div>
            <div><h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-on-surface-muted">{t.socialOutgoing} · {outgoing.length}</h3>{outgoing.map((request) => <div key={request.id} className="mb-2 flex min-w-0 items-center gap-2 rounded-2xl bg-surface-subtle p-3"><Clock3 className="h-4 w-4 shrink-0 text-on-surface-muted" /><span className="min-w-0 flex-1 truncate text-sm font-bold text-on-surface">@{request.toUsername}</span><button type="button" disabled={busy} onClick={() => void cancel(request)} className="min-h-10 shrink-0 rounded-xl px-2 text-xs font-extrabold text-cardinal-red-text disabled:opacity-50">{t.socialCancel}</button></div>)}{outgoing.length === 0 && <SocialState variant="empty" compact title={t.socialNoOutgoing}/>}</div>
          </div>
        )}
      </section>}

      {socialView === 'notifications' && (
        <section className="lifeos-social-card rounded-[24px] border-2 border-border-subtle bg-surface p-2 shadow-sm">
          <NotificationsList
            items={notifications}
            loading={notificationsLoading}
            error={notificationsError}
            labels={notifLabels}
            lang={notifLang}
            fill
            onMarkAllRead={() => void markAllRead()}
            onItemClick={(n) => { void markRead(n); openNotification(n); }}
          />
        </section>
      )}

      {socialView === 'home' && <div id="social-hub"><SocialHubPanel user={user} username={username} xp={xp} friends={friends} streak={streak} weeklyXp={weeklyXp} onShowToast={onShowToast} activeTab={hubTab} onTabChange={setHubTab} onOpenRequests={()=>setSocialView('requests')} onOpenFriends={()=>setSocialView('friends')} /></div>}

      {profileTarget && <div className="lifeos-social-confirm fixed inset-0 z-[79] flex items-end justify-center bg-slate-950/45 p-3 sm:items-center" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setProfileTarget(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="social-public-profile-title" className="w-full max-w-sm rounded-[24px] border border-border-subtle bg-surface p-5 shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-[20px] bg-feather-green-tint text-feather-green-text">{profileTarget.photoURL?<img src={profileTarget.photoURL} alt="" className="h-full w-full object-cover"/>:(profileTarget.displayName?.trim().slice(0,1)||profileTarget.username.slice(0,1)||'?').toUpperCase()}</div>
          <h2 id="social-public-profile-title" className="mt-3 text-center text-lg font-extrabold text-on-surface">{profileTarget.displayName}</h2>
          <p className="mt-1 text-center text-sm font-semibold text-on-surface-muted">@{profileTarget.username}</p>
          {(() => { const isFriend = friends.some(friend => friend.uid === profileTarget.uid); const isPending = outgoing.some(request => request.toUid === profileTarget.uid); const online = timestampMs(profileTarget.lastActive) > 0 && Date.now() - timestampMs(profileTarget.lastActive) < 5 * 60 * 1000; return (<>
          <p className={`mt-3 text-center text-sm font-extrabold ${isFriend ? 'text-feather-green-text' : 'text-on-surface-muted'}`}>{isFriend ? t.socialAlreadyFriends : isPending ? t.socialRequests : online ? t.socialOnline : t.socialOffline}</p>
          {profileTarget.showStats !== false && <div className="mt-3 rounded-2xl bg-surface-subtle p-3 text-center"><p className="text-xs font-bold text-on-surface-muted">{t.totalXp}</p><p className="mt-1 text-xl font-extrabold text-on-surface">{profileTarget.xp ?? 0}</p></div>}
          </>) })()}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setProfileTarget(null)} className="min-h-12 rounded-2xl border border-border-subtle px-3 text-sm font-extrabold text-on-surface">{t.close}</button>
            {friends.some(friend=>friend.uid===profileTarget.uid) ? <button type="button" onClick={() => { const target = profileTarget; setProfileTarget(null); setChatTarget(target); }} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-feather-green-fill px-3 text-sm font-extrabold text-white"><MessageCircle className="h-4 w-4" />{t.socialMessage}</button> : outgoing.some(request=>request.toUid===profileTarget.uid) ? <span className="flex min-h-12 items-center justify-center rounded-2xl bg-bee-gold-tint px-3 text-sm font-extrabold text-bee-gold-text">{t.socialRequests}</span> : <button type="button" disabled={busy} onClick={() => { const target = profileTarget; setProfileTarget(null); askToSendRequest(target); }} className="min-h-12 rounded-2xl bg-feather-green-fill px-3 text-sm font-extrabold text-white disabled:opacity-50">{t.socialAdd}</button>}
          </div>
          <button type="button" disabled={busy} onClick={() => void blockProfile()} className="mt-3 min-h-11 w-full rounded-2xl border-2 border-cardinal-red/40 bg-cardinal-red-tint/30 px-3 text-sm font-extrabold text-cardinal-red-text disabled:opacity-50">{document.documentElement.lang.startsWith('ar') ? 'حظر المستخدم' : document.documentElement.lang.startsWith('fr') ? 'Bloquer cet utilisateur' : 'Block user'}</button>
        </section>
      </div>}
      {confirmAction && (
        <div className="lifeos-social-confirm fixed inset-0 z-[86] flex items-end justify-center bg-slate-950/45 p-3 sm:items-center" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) { setConfirmAction(null); setConfirmText(''); setConfirmError(''); } }}>
          <section role="dialog" aria-modal="true" aria-labelledby="social-confirm-title" className="w-full max-w-sm rounded-[24px] border border-border-subtle bg-surface p-5 shadow-2xl">
            <h2 id="social-confirm-title" className="text-center text-lg font-extrabold text-on-surface">{t.socialConfirmTitle}</h2>
            <p className="mt-2 text-center text-sm font-semibold leading-6 text-on-surface-muted">
              {confirmAction.kind === 'send'
                ? t.socialConfirmSendBody(normalizeUsername(confirmAction.profile.username || ''))
                : t.socialConfirmAcceptBody(confirmAction.username)}
            </p>
            <input
              value={confirmText}
              onChange={(event) => { setConfirmText(event.target.value); setConfirmError(''); }}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              dir="ltr"
              aria-label={t.socialUsernameAria}
              className="mt-4 min-h-12 w-full rounded-2xl border border-border-subtle bg-surface-subtle px-3 text-center text-sm font-extrabold text-on-surface outline-none focus:border-feather-green"
            />
            {confirmError && <p role="alert" className="mt-2 text-center text-xs font-extrabold text-cardinal-red-text">{confirmError}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setConfirmAction(null); setConfirmText(''); setConfirmError(''); }} className="min-h-12 rounded-2xl border border-border-subtle px-3 text-sm font-extrabold text-on-surface">{t.socialCancel}</button>
              <button type="button" disabled={busy || !confirmText.trim()} onClick={() => void runConfirmed()} className="min-h-12 rounded-2xl bg-feather-green-fill px-3 text-sm font-extrabold text-white disabled:opacity-40">{t.socialConfirmContinue}</button>
            </div>
          </section>
        </div>
      )}
      {user && chatTarget && <FriendChat me={user.uid} friend={chatTarget} isOnline={timestampMs(chatTarget.lastActive) > 0 && Date.now() - timestampMs(chatTarget.lastActive) < 5 * 60 * 1000} onClose={() => setChatTarget(null)} onShowToast={onShowToast} t={t} />}
      {removeTarget && <div className="lifeos-social-confirm fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/45 p-3 sm:items-center" role="presentation" onClick={(event) => { if (event.target === event.currentTarget && !busy) setRemoveTarget(null); }}><section ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="remove-friend-title" className="w-full max-w-sm rounded-[24px] border border-border-subtle bg-surface p-5 shadow-2xl"><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-cardinal-red/10 text-cardinal-red-text"><Users className="h-5 w-5" /></div><h2 id="remove-friend-title" className="mt-3 text-center text-lg font-extrabold text-on-surface">{t.socialRemoveTitle}</h2><p className="mt-2 text-center text-sm font-semibold leading-6 text-on-surface-muted">{t.socialRemoveBody}</p><div className="mt-5 grid grid-cols-2 gap-2"><button type="button" disabled={busy} onClick={() => setRemoveTarget(null)} className="min-h-12 rounded-2xl border border-border-subtle px-3 text-sm font-extrabold text-on-surface">{t.socialKeepFriend}</button><button type="button" disabled={busy} onClick={() => void confirmRemove()} className="min-h-12 rounded-2xl bg-cardinal-red px-3 text-sm font-extrabold text-white disabled:opacity-50">{busy ? t.socialRemoving : t.socialRemove}</button></div></section></div>}
    </section>
  );
}
