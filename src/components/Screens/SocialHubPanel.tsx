import { useEffect, useMemo, useState } from 'react';
import { addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { Activity, Bell, Flag, LockKeyhole, Medal, MessageCircle, Shield, ShieldOff, Trophy, UserRound } from 'lucide-react';
import type { AuthUserInfo } from '../../types';
import { blockSocialUser, type SocialProfile } from '../../lib/social';
import { SocialState } from '../SocialState';
import { db } from '../../lib/firebase';

type Challenge = { id: string; title: string; description: string; target: number; unit: string; createdBy: string; createdByName: string; members: string[]; progress: Record<string, number>; createdAt?: unknown; endDate: string };
type BlockedUser = { id: string; blockedUid: string; username: string; displayName: string };
type ChallengeComment = { id: string; authorUid: string; authorName: string; body: string; createdAt?: unknown };
type ActivityItem = { id: string; ownerUid: string; actorName: string; type: string; title: string; cheers?: string[]; createdAt?: unknown };
type ActivityComment = { id: string; authorUid: string; authorName: string; body: string; createdAt?: unknown };
type SocialNotification = { id: string; type: string; fromUid?: string; targetId?: string; read: boolean; createdAt?: unknown };
const timestampMs = (value: unknown) => {
  if (value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') return value.toMillis();
  if (value && typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') return value.seconds * 1000;
  return typeof value === 'number' ? value : 0;
};
export type HubTab = 'activity' | 'notifications' | 'challenges' | 'leaderboard' | 'profile' | 'privacy' | 'blocked';
type Props = { user: AuthUserInfo; username: string; xp: number; streak: number; weeklyXp: number[]; friends: SocialProfile[]; onShowToast: (message: string, tone?: 'green' | 'blue' | 'purple' | 'gold' | 'red') => void; activeTab?: HubTab; onTabChange?: (tab: HubTab) => void; onOpenRequests?: () => void; onOpenFriends?: () => void; onUnreadCountChange?: (count: number) => void };

const copy = {
  en: { activity:'Activity', notifications:'Notifications', challenges:'Challenges', leaderboard:'Leaderboard', profile:'My profile', privacy:'Privacy', recent:'LifeOS activity', emptyActivity:'Your LifeOS activity and your friends’ updates will appear here.', markRead:'Mark read', create:'Create challenge', title:'Challenge name', description:'Description (optional)', target:'Target', unit:'Unit', category:'Category', duration:'Duration', endDate:'End date', invite:'Invite friends', save:'Create challenge', joined:'Joined', progress:'Progress', addProgress:'+1 progress', noChallenges:'No challenges yet. Create one and invite friends.', rank:'Rank', you:'You', friendRequest:'Friend request', pending:'Pending', challenge:'Challenge', block:'Block', close:'Close', socialLoading:'Loading…', details:'Details & comments', comments:'Comments', writeComment:'Write a comment…', sendComment:'Post comment', noComments:'No comments yet.', commentSent:'Comment posted.', xp:'XP', noFriends:'Add friends to build your leaderboard.', public:'Public profile', friendsOnly:'Friends only', private:'Private', allowRequests:'Allow friend requests', showStats:'Show streak and XP', allowChallenges:'Allow challenge invites', blocked:'Blocked users', noBlocked:'No blocked users.', unblock:'Unblock', savePrivacy:'Save privacy', profileSub:'This is how people in LifeOS see you.', yourHandle:'Your username', currentXp:'Total XP', markAllRead:'Mark all as read', unread:'Unread', notificationEmpty:'You are all caught up.', challengeCreated:'Challenge created!', progressSaved:'Progress updated.', privacySaved:'Privacy settings saved.', blockedUser:'User blocked.', unblocked:'User unblocked.', error:'Could not load social hub. Try again.', targetRequired:'Enter a challenge name and a target greater than zero.' },
  fr: { activity:'Activité', notifications:'Notifications', challenges:'Défis', leaderboard:'Classement', profile:'Mon profil', privacy:'Confidentialité', recent:'Activité LifeOS', emptyActivity:'Votre activité LifeOS et les mises à jour de vos amis apparaîtront ici.', markRead:'Marquer comme lu', create:'Créer un défi', title:'Nom du défi', description:'Description (facultatif)', target:'Objectif', unit:'Unité', category:'Catégorie', duration:'Durée', endDate:'Date de fin', invite:'Inviter des amis', save:'Créer le défi', joined:'Participants', progress:'Progression', addProgress:'+1 progression', noChallenges:'Aucun défi. Créez-en un et invitez vos amis.', rank:'Rang', you:'Vous', friendRequest:'Demande d’ami', pending:'En attente', challenge:'Défi', block:'Bloquer', close:'Fermer', socialLoading:'Chargement…', details:'Détails et commentaires', comments:'Commentaires', writeComment:'Écrire un commentaire…', sendComment:'Publier', noComments:'Aucun commentaire.', commentSent:'Commentaire publié.', xp:'XP', noFriends:'Ajoutez des amis pour créer votre classement.', public:'Profil public', friendsOnly:'Amis uniquement', private:'Privé', allowRequests:'Autoriser les demandes', showStats:'Afficher série et XP', allowChallenges:'Autoriser les invitations aux défis', blocked:'Utilisateurs bloqués', noBlocked:'Aucun utilisateur bloqué.', unblock:'Débloquer', savePrivacy:'Enregistrer', profileSub:'Voici comment les autres membres de LifeOS vous voient.', yourHandle:'Votre nom d’utilisateur', currentXp:'XP total', markAllRead:'Tout marquer comme lu', unread:'Non lu', notificationEmpty:'Vous êtes à jour.', challengeCreated:'Défi créé !', progressSaved:'Progression mise à jour.', privacySaved:'Confidentialité enregistrée.', blockedUser:'Utilisateur bloqué.', unblocked:'Utilisateur débloqué.', error:'Impossible de charger le hub social.', targetRequired:'Saisissez un nom et un objectif supérieur à zéro.' },
  ar: { activity:'النشاط', notifications:'الإشعارات', challenges:'التحديات', leaderboard:'لوحة الصدارة', profile:'ملفي الشخصي', privacy:'الخصوصية', recent:'نشاط LifeOS', emptyActivity:'سيظهر نشاطك في LifeOS وتحديثات أصدقائك هنا.', markRead:'تحديد كمقروء', create:'إنشاء تحدٍ', title:'اسم التحدي', description:'الوصف (اختياري)', target:'الهدف', unit:'الوحدة', category:'الفئة', duration:'المدة', endDate:'تاريخ الانتهاء', invite:'دعوة الأصدقاء', save:'إنشاء التحدي', joined:'المشاركون', progress:'التقدم', addProgress:'+1 تقدم', noChallenges:'لا توجد تحديات بعد. أنشئ تحدياً وادعُ أصدقاءك.', rank:'الترتيب', you:'أنت', friendRequest:'طلب صداقة', pending:'قيد الانتظار', challenge:'تحدٍ', block:'حظر', close:'إغلاق', socialLoading:'جارٍ التحميل…', details:'التفاصيل والتعليقات', comments:'التعليقات', writeComment:'اكتب تعليقاً…', sendComment:'نشر التعليق', noComments:'لا توجد تعليقات بعد.', commentSent:'تم نشر التعليق.', xp:'نقطة', noFriends:'أضف أصدقاء لإنشاء لوحة الصدارة.', public:'ملف عام', friendsOnly:'الأصدقاء فقط', private:'خاص', allowRequests:'السماح بطلبات الصداقة', showStats:'إظهار سلسلة الإنجاز والنقاط', allowChallenges:'السماح بدعوات التحديات', blocked:'المستخدمون المحظورون', noBlocked:'لا يوجد مستخدمون محظورون.', unblock:'إلغاء الحظر', savePrivacy:'حفظ الخصوصية', profileSub:'هكذا يراك مستخدمو LifeOS الآخرون.', yourHandle:'اسم المستخدم', currentXp:'مجموع النقاط', markAllRead:'تحديد الكل كمقروء', unread:'غير مقروء', notificationEmpty:'لا توجد إشعارات جديدة.', challengeCreated:'تم إنشاء التحدي!', progressSaved:'تم تحديث التقدم.', privacySaved:'تم حفظ إعدادات الخصوصية.', blockedUser:'تم حظر المستخدم.', unblocked:'تم إلغاء الحظر.', error:'تعذر تحميل المركز الاجتماعي.', targetRequired:'أدخل اسم التحدي وهدفاً أكبر من صفر.' },
};

export function SocialHubPanel({ user, username, xp, streak, weeklyXp, friends, onShowToast, activeTab, onTabChange, onOpenRequests, onOpenFriends, onUnreadCountChange }: Props) {
  const lang = (document.documentElement.lang || 'en').toLowerCase().startsWith('ar') ? 'ar' : (document.documentElement.lang || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  const t = copy[lang];
  const [internalTab, setInternalTab] = useState<HubTab>('activity');
  const tab = activeTab ?? internalTab;
  const setTab = (next: HubTab) => { setInternalTab(next); onTabChange?.(next); };
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);
  const [visibility, setVisibility] = useState<'public'|'friends'|'private'>('public');
  const [allowRequests, setAllowRequests] = useState(true);
  const [showStats, setShowStats] = useState(true);
  const [allowChallenges, setAllowChallenges] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('7');
  const [unit, setUnit] = useState('XP');
  const [durationDays, setDurationDays] = useState<7 | 14 | 30>(7);
  const [invited, setInvited] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [creatingChallenge, setCreatingChallenge] = useState(false);
  const [leaderboardMode, setLeaderboardMode] = useState<'weekly' | 'allTime'>('weekly');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(null);
  const [comments, setComments] = useState<ChallengeComment[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [activityEvents, setActivityEvents] = useState<ActivityItem[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<ActivityItem | null>(null);
  const [activityComments, setActivityComments] = useState<ActivityComment[]>([]);
  const [activityCommentCounts, setActivityCommentCounts] = useState<Record<string, number>>({});
  const [activityCommentsLoading, setActivityCommentsLoading] = useState(false);
  const [activityCommentDraft, setActivityCommentDraft] = useState('');
  const [notifications, setNotifications] = useState<SocialNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState(false);

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, 'socialChallenges'), where('members', 'array-contains', user.uid));
    const unsub = onSnapshot(q, snap => setChallenges(snap.docs.map(d => ({ id:d.id, ...d.data() } as Challenge)).sort((a,b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))), () => onShowToast(t.error, 'red'));
    return unsub;
  }, [user.uid]);

  useEffect(() => {
    if (!db) return;
    void Promise.all([
      getDocs(query(collection(db,'socialBlocks'), where('ownerUid','==',user.uid))),
      getDoc(doc(db,'socialSettings',user.uid)),
    ]).then(([blocks, settings]) => {
      setBlocked(blocks.docs.map(d => ({id:d.id,...d.data()} as BlockedUser)));
      const data=settings.exists() ? settings.data() : undefined;
      if(data?.visibility==='friends'||data?.visibility==='private'||data?.visibility==='public') setVisibility(data.visibility);
      if(typeof data?.allowRequests==='boolean') setAllowRequests(data.allowRequests);
      if(typeof data?.showStats==='boolean') setShowStats(data.showStats);
      if(typeof data?.allowChallenges==='boolean') setAllowChallenges(data.allowChallenges);
    }).catch(() => onShowToast(t.error,'red'));
  }, [user.uid]);

  useEffect(() => {
    if (!db) { setNotificationsLoading(false); return; }
    const notificationsQuery = query(collection(db, 'users', user.uid, 'notifications'), orderBy('createdAt', 'desc'), limit(40));
    return onSnapshot(notificationsQuery, (snapshot) => {
      const nextNotifications = snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as SocialNotification));
      setNotifications(nextNotifications);
      onUnreadCountChange?.(nextNotifications.filter((item) => !item.read).length);
      setNotificationsError(false);
      setNotificationsLoading(false);
    }, () => { onUnreadCountChange?.(0); setNotificationsError(true); setNotificationsLoading(false); onShowToast(t.error, 'red'); });
  }, [user.uid, onShowToast, onUnreadCountChange, t.error]);

  useEffect(() => {
    if (!db || activityEvents.length === 0) { setActivityCommentCounts({}); return; }
    const unsubscribers = activityEvents.map((item) => {
      const key = item.ownerUid + '_' + item.id;
      return onSnapshot(collection(db!, 'users', item.ownerUid, 'activityEvents', item.id, 'comments'), (snapshot) => {
        setActivityCommentCounts((previous) => ({ ...previous, [key]: snapshot.size }));
      }, () => undefined);
    });
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [activityEvents]);

  useEffect(() => {
    if (!db || !selectedActivity) { setActivityComments([]); return; }
    setActivityCommentsLoading(true);
    const commentsQuery = query(collection(db, 'users', selectedActivity.ownerUid, 'activityEvents', selectedActivity.id, 'comments'), orderBy('createdAt', 'asc'), limit(100));
    return onSnapshot(commentsQuery, (snapshot) => {
      setActivityComments(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as ActivityComment)));
      setActivityCommentsLoading(false);
    }, () => { setActivityCommentsLoading(false); onShowToast(t.error, 'red'); });
  }, [selectedActivity?.ownerUid, selectedActivity?.id, onShowToast, t.error]);

  const toggleCheer = async (item: ActivityItem) => {
    if (!db || item.ownerUid === user.uid || (item.cheers || []).includes(user.uid)) return;
    try {
      await updateDoc(doc(db, 'users', item.ownerUid, 'activityEvents', item.id), { cheers: arrayUnion(user.uid) });
    } catch { onShowToast(t.error, 'red'); }
  };

  const postActivityComment = async () => {
    if (!db || !selectedActivity || !activityCommentDraft.trim()) return;
    try {
      await addDoc(collection(db, 'users', selectedActivity.ownerUid, 'activityEvents', selectedActivity.id, 'comments'), {
        authorUid: user.uid,
        authorName: '@' + username,
        body: activityCommentDraft.trim().slice(0, 500),
        createdAt: serverTimestamp(),
      });
      setActivityCommentDraft('');
      onShowToast(t.commentSent, 'green');
    } catch { onShowToast(t.error, 'red'); }
  };

  const markNotificationRead = async (notification: SocialNotification) => {
    if (!db || notification.read) return;
    try { await updateDoc(doc(db, 'users', user.uid, 'notifications', notification.id), { read: true }); }
    catch { onShowToast(t.error, 'red'); }
  };

  const openNotification = async (notification: SocialNotification) => {
    await markNotificationRead(notification);
    if (notification.type === 'friend_request') { onOpenRequests?.(); return; }
    if (notification.type === 'friend_accepted') { onOpenFriends?.(); return; }
    if (notification.type === 'challenge_invite') {
      const challenge = challenges.find((item) => item.id === notification.targetId);
      setTab('challenges');
      if (challenge) setSelectedChallengeId(challenge.id);
      return;
    }
    if (notification.type === 'comment' || notification.type === 'cheer') {
      const activity = activityEvents.find((item) => item.id === notification.targetId);
      setTab('activity');
      if (activity) setSelectedActivity(activity);
    }
  };

  const markAllNotificationsRead = async () => {
    if (!db) return;
    const unread = notifications.filter((item) => !item.read);
    if (!unread.length) return;
    setSaving(true);
    try {
      const batch = writeBatch(db);
      unread.forEach((item) => batch.update(doc(db!, 'users', user.uid, 'notifications', item.id), { read: true }));
      await batch.commit();
    } catch { onShowToast(t.error, 'red'); }
    finally { setSaving(false); }
  };

  // Subscribe to this user's and their friends' privacy-safe LifeOS activity.
  useEffect(() => {
    if (!db) return;
    const owners = [user.uid, ...friends.slice(0, 20).map((friend) => friend.uid)];
    const unsubscribers = owners.map((ownerUid) => onSnapshot(
      query(collection(db!, 'users', ownerUid, 'activityEvents'), orderBy('createdAt', 'desc'), limit(15)),
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({ id: item.id, ownerUid, ...item.data() } as ActivityItem));
        setActivityEvents((previous) => [
          ...previous.filter((item) => item.ownerUid !== ownerUid),
          ...items,
        ].sort((a, b) => timestampMs(b.createdAt) - timestampMs(a.createdAt)).slice(0, 60));
      },
      () => undefined,
    ));
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [user.uid, friends.map((friend) => friend.uid).join('|')]);

  useEffect(() => {
    if (!db || !username) return;
    void setDoc(doc(db,'publicProfiles',user.uid), {
      displayName: user.displayName || 'LifeOS user',
      photoURL: user.photoURL || '',
      xp: Math.max(0, Math.floor(xp)),
      streak: Math.max(0, Math.floor(streak)),
      weeklyXp: weeklyXp.map((value) => Math.max(0, Math.floor(value))),
      lastActive: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, {merge:true}).catch(() => undefined);
  }, [user.uid, user.displayName, user.photoURL, username, xp, streak, weeklyXp]);

  const leaderboard = useMemo(() => {
    const myWeeklyXp = weeklyXp.reduce((sum, value) => sum + value, 0);
    const score = (profile: SocialProfile) => leaderboardMode === 'weekly' ? (profile.weeklyXp || []).reduce((sum, value) => sum + Number(value || 0), 0) : Number((profile as SocialProfile & { xp?: number }).xp) || 0;
    const rows = [{uid:user.uid,username,displayName:t.you,xp:leaderboardMode==='weekly'?myWeeklyXp:xp}, ...friends.filter((friend) => friend.showStats !== false).map(friend=>({uid:friend.uid,username:friend.username,displayName:friend.displayName,xp:score(friend)}))];
    return rows.sort((a,b)=>b.xp-a.xp);
  },[friends,user.uid,username,xp,weeklyXp,leaderboardMode,t.you]);

  const createChallenge = async () => {
    if (!db) return;
    const amount=Number(target);
    if(!title.trim() || !Number.isFinite(amount) || amount<=0) { onShowToast(t.targetRequired,'red'); return; }
    const end = new Date(); end.setDate(end.getDate() + durationDays);
    const endDate = [end.getFullYear(), String(end.getMonth()+1).padStart(2,'0'), String(end.getDate()).padStart(2,'0')].join('-');
    setSaving(true);
    try {
      const members=[...new Set([user.uid,...invited])];
      const progress=Object.fromEntries(members.map(uid=>[uid,0]));
      await addDoc(collection(db,'socialChallenges'),{title:title.trim().slice(0,80),description:description.trim().slice(0,240),target:amount,unit:unit.trim().slice(0,20)||'days',endDate,createdBy:user.uid,createdByName:'@'+username,members,progress,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
      setTitle('');setDescription('');setTarget('7');setUnit('XP');setDurationDays(7);setInvited([]);setCreatingChallenge(false);onShowToast(t.challengeCreated,'green');
    } catch { onShowToast(t.error,'red'); } finally { setSaving(false); }
  };

  const updateProgress = async (challenge:Challenge) => {
    if(!db) return;
    const current=Number(challenge.progress?.[user.uid]||0);
    try { await updateDoc(doc(db,'socialChallenges',challenge.id),{progress:{...challenge.progress,[user.uid]:Math.min(challenge.target,current+1)},updatedAt:serverTimestamp()}); onShowToast(t.progressSaved,'green'); }
    catch { onShowToast(t.error,'red'); }
  };

  const selectedChallenge = challenges.find(challenge => challenge.id === selectedChallengeId) ?? null;

  const openChallengeDetails = async (challenge: Challenge) => {
    if (!db) return;
    setSelectedChallengeId(challenge.id);
    setCommentsLoading(true);
    try {
      const snapshot = await getDocs(collection(db,'socialChallenges',challenge.id,'comments'));
      const items = snapshot.docs.map(item=>({id:item.id,...item.data()} as ChallengeComment));
      items.sort((a,b)=>{
        const at=(a.createdAt as {seconds?:number}|undefined)?.seconds ?? 0;
        const bt=(b.createdAt as {seconds?:number}|undefined)?.seconds ?? 0;
        return at-bt;
      });
      setComments(items);
    } catch { onShowToast(t.error,'red'); }
    finally { setCommentsLoading(false); }
  };

  const postComment = async () => {
    if (!db || !selectedChallengeId || !commentDraft.trim()) return;
    const body=commentDraft.trim().slice(0,400);
    try {
      const created=await addDoc(collection(db,'socialChallenges',selectedChallengeId,'comments'),{
        authorUid:user.uid, authorName:'@'+username, body, createdAt:serverTimestamp(),
      });
      setComments(old=>[...old,{id:created.id,authorUid:user.uid,authorName:'@'+username,body}]);
      setCommentDraft('');
      onShowToast(t.commentSent,'green');
    } catch { onShowToast(t.error,'red'); }
  };

  const savePrivacy = async () => {
    if(!db) return;
    setSaving(true);
    try {
      await setDoc(doc(db,'socialSettings',user.uid),{ownerUid:user.uid,visibility,allowRequests,showStats,allowChallenges,updatedAt:serverTimestamp()},{merge:true});
      await setDoc(doc(db,'publicProfiles',user.uid),{visibility,allowRequests,showStats,allowChallenges,updatedAt:serverTimestamp()},{merge:true});
      onShowToast(t.privacySaved,'green');
    } catch { onShowToast(t.error,'red'); } finally {setSaving(false);}
  };

  const blockFriend = async (friend:SocialProfile) => {
    if(!db) return;
    try {
      await blockSocialUser(user.uid, friend);
      setBlocked(old=>[...old,{id:user.uid+'_'+friend.uid,blockedUid:friend.uid,username:friend.username,displayName:friend.displayName}]);
      onShowToast(t.blockedUser,'blue');
    }
    catch { onShowToast(t.error,'red'); }
  };
  const unblock = async (item:BlockedUser) => {
    if(!db) return;
    try { await deleteDoc(doc(db,'socialBlocks',item.id)); setBlocked(old=>old.filter(x=>x.id!==item.id)); onShowToast(t.unblocked,'green'); }
    catch { onShowToast(t.error,'red'); }
  };

  const card='lifeos-social-card rounded-[24px] border-2 border-border-subtle bg-surface p-4 shadow-sm';
  const button='min-h-10 rounded-xl px-3 text-xs font-extrabold transition-colors disabled:opacity-50';
  return <section className="lifeos-social-hub mt-1 space-y-4">
    <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Social tools">
      {(['activity','notifications','challenges','leaderboard','profile','privacy','blocked'] as HubTab[]).map((item)=>{
        const Icon=item==='activity'?Activity:item==='notifications'?Bell:item==='challenges'?Flag:item==='leaderboard'?Trophy:item==='profile'?UserRound:item==='blocked'?ShieldOff:Shield;
        return <button key={item} type="button" onClick={()=>setTab(item)} aria-pressed={tab===item} className={`flex min-h-11 items-center justify-center gap-2 rounded-2xl border-2 px-2 text-xs font-extrabold ${tab===item?'border-feather-green bg-feather-green-tint text-feather-green-text':'border-border-subtle bg-surface text-on-surface-muted'}`}><Icon className="h-4 w-4"/>{t[item]}</button>;
      })}
    </nav>

    {tab==='activity' && <section className={card}>
      <h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><Activity className="h-5 w-5 text-feather-green"/>{t.recent}</h2>
      {activityEvents.length===0 ? <p className="mt-4 rounded-2xl bg-surface-subtle p-4 text-center text-sm font-semibold text-on-surface-muted">{t.emptyActivity}</p> : <div className="mt-3 space-y-2">
        {activityEvents.map((item) => {
          const labels: Record<string,string> = {
            transaction_added: lang==='ar'?'حدّث نشاطه المالي':lang==='fr'?'a mis à jour son activité financière':'updated finance activity',
            goal_created: lang==='ar'?'أنشأ هدف ادخار':lang==='fr'?'a créé un objectif d’épargne':'created a savings goal',
            goal_progress: lang==='ar'?'أضاف إلى هدف ادخار':lang==='fr'?'a ajouté à un objectif':'added to a savings goal',
            task_created: lang==='ar'?'أضاف مهمة':lang==='fr'?'a ajouté une tâche':'added a task',
            task_completed: lang==='ar'?'أكمل مهمة':lang==='fr'?'a terminé une tâche':'completed a task',
            task_reopened: lang==='ar'?'أعاد فتح مهمة':lang==='fr'?'a rouvert une tâche':'reopened a task',
            habit_created: lang==='ar'?'أنشأ عادة':lang==='fr'?'a créé une habitude':'created a habit',
            habit_completed: lang==='ar'?'أكمل عادة':lang==='fr'?'a terminé une habitude':'completed a habit',
          };
          const date = timestampMs(item.createdAt) ? new Date(timestampMs(item.createdAt)).toLocaleString(lang==='ar'?'ar':lang==='fr'?'fr':'en',{dateStyle:'medium',timeStyle:'short'}) : '';
          return <article key={item.ownerUid+'_'+item.id} className="rounded-2xl bg-surface-subtle p-3">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-feather-green-tint text-feather-green"><Activity className="h-4 w-4"/></span>
              <div className="min-w-0 flex-1"><p dir="ltr" className="text-sm font-extrabold text-on-surface">{item.actorName.startsWith('@') ? item.actorName : '@' + item.actorName}</p><p className="mt-1 text-xs font-semibold text-on-surface-muted">{labels[item.type] || item.title}</p>{date&&<time className="mt-1 block text-[10px] font-semibold text-on-surface-muted">{date}</time>}</div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-2">
              <button type="button" disabled={item.ownerUid===user.uid || (item.cheers||[]).includes(user.uid)} onClick={()=>void toggleCheer(item)} className={`flex min-h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold ${(item.cheers||[]).includes(user.uid)?'bg-feather-green-tint text-feather-green-text':'border border-border-subtle text-on-surface'} disabled:opacity-70`}>👏 {lang==='ar'?'تشجيع':lang==='fr'?'Encourager':'Cheer'} <span className="tabular-nums">{item.cheers?.length||0}</span></button>
              <button type="button" onClick={()=>setSelectedActivity(item)} className="flex min-h-9 items-center gap-1.5 rounded-xl border border-border-subtle px-3 text-xs font-extrabold text-on-surface"><MessageCircle className="h-3.5 w-3.5"/>{lang==='ar'?'التعليقات':lang==='fr'?'Commentaires':'Comments'} <span className="tabular-nums">{activityCommentCounts[item.ownerUid+'_'+item.id] ?? 0}</span></button>
            </div>
          </article>;
        })}
      </div>}
    </section>}

    {tab==='activity' && selectedActivity && <section className={card}>
      <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><MessageCircle className="h-5 w-5 text-feather-green"/>{t.details}</h2><button type="button" onClick={()=>setSelectedActivity(null)} className={button+' border border-border-subtle text-on-surface'}>{t.close}</button></div>
      <p dir="ltr" className="mt-2 text-sm font-extrabold text-on-surface">{selectedActivity.actorName.startsWith('@')?selectedActivity.actorName:'@'+selectedActivity.actorName}</p>
      <p className="mt-1 text-xs font-semibold text-on-surface-muted">{selectedActivity.title}</p>
      {activityCommentsLoading ? <div className="mt-3"><SocialState variant="loading" title={t.socialLoading}/></div> : activityComments.length===0 ? <div className="mt-3"><SocialState variant="empty" compact title={t.noComments}/></div> : <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">{activityComments.map(comment=><article key={comment.id} className="rounded-xl bg-surface-subtle p-3"><p dir="ltr" className="text-xs font-extrabold text-on-surface">{comment.authorName}</p><p className="mt-1 break-words text-sm font-semibold text-on-surface-muted">{comment.body}</p></article>)}</div>}
      <div className="mt-3 flex items-end gap-2"><textarea value={activityCommentDraft} onChange={event=>setActivityCommentDraft(event.target.value)} maxLength={500} rows={2} placeholder={t.writeComment} className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-border-subtle bg-surface-subtle p-3 text-sm font-semibold text-on-surface"/><button type="button" disabled={!activityCommentDraft.trim()} onClick={()=>void postActivityComment()} className={button+' bg-feather-green text-white'}>{t.sendComment}</button></div>
    </section>}

    {tab==='activity' && <section className={card}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><Flag className="h-5 w-5 text-beetle-purple"/>{t.challenges}</h2>
        <button type="button" onClick={()=>{setTab('challenges');setCreatingChallenge(true);}} className="text-xs font-extrabold text-feather-green-text">{t.create}</button>
      </div>
      {challenges.length===0 ? <div className="mt-3"><SocialState variant="empty" compact title={t.noChallenges}/></div> : <div className="mt-3 space-y-2">
        {challenges.slice(0,2).map(challenge=>{const value=Number(challenge.progress?.[user.uid]||0);const percent=Math.min(100,Math.round(value/Math.max(1,challenge.target)*100));return <article key={challenge.id} className="rounded-2xl border-2 border-beetle-purple bg-beetle-purple-tint/40 p-3 dark:bg-slate-800/70 dark:border-beetle-purple/70">
          <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-extrabold text-on-surface">{challenge.title}</h3><p className="mt-1 text-[11px] font-bold text-on-surface-muted">{challenge.members.length} {t.joined} · {challenge.target} {challenge.unit}</p></div><span className="rounded-full bg-beetle-purple px-2.5 py-1 text-[10px] font-extrabold text-white">{percent}%</span></div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-border-subtle"><div className="h-full rounded-full bg-beetle-purple" style={{width:percent+'%'}}/></div>
          <div className="mt-2 flex items-center justify-between gap-2"><span className="text-[10px] font-bold text-on-surface-muted">{value}/{challenge.target} {challenge.unit}</span><button type="button" onClick={()=>setTab('challenges')} className="text-[11px] font-extrabold text-beetle-purple-text">{t.details}</button></div>
        </article>})}
      </div>}
    </section>}

    {tab==='activity' && <section className={card}>
      <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><Trophy className="h-5 w-5 text-bee-gold"/>{t.leaderboard}</h2><button type="button" onClick={()=>setTab('leaderboard')} className="text-xs font-extrabold text-feather-green-text">{t.details}</button></div>
      {leaderboard.length===1 ? <p className="mt-3 rounded-2xl bg-surface-subtle p-4 text-center text-xs font-semibold text-on-surface-muted">{t.noFriends}</p> : <div className="mt-3 space-y-2">{leaderboard.slice(0,3).map((person,index)=><div key={person.uid} className="flex items-center gap-3 rounded-2xl bg-surface-subtle p-3"><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${index===0?'bg-bee-gold text-bee-gold-text':index===1?'bg-slate-300 text-slate-700':'bg-fox-orange-tint text-fox-orange-text'}`}>{index+1}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-extrabold text-on-surface">{person.displayName}</p><p dir="ltr" className="truncate text-[10px] font-semibold text-on-surface-muted">@{person.username}</p></div><strong className="text-xs font-extrabold text-on-surface tabular-nums">{person.xp} {t.xp}</strong></div>)}</div>}
    </section>}
    {tab==='notifications' && <section className={card}>
      <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><Bell className="h-5 w-5 text-macaw-blue"/>{t.notifications}</h2><button type="button" disabled={saving || notifications.every((item) => item.read)} onClick={() => void markAllNotificationsRead()} className="text-xs font-extrabold text-feather-green-text disabled:opacity-40">{t.markAllRead}</button></div>
      {notificationsLoading ? <div className="mt-3"><SocialState variant="loading" title={t.socialLoading}/></div> : notificationsError ? <div className="mt-3"><SocialState variant="error" title={t.error}/></div> : notifications.length===0 ? <div className="mt-4"><SocialState variant="empty" title={t.notificationEmpty}/></div> : <div className="mt-3 space-y-2">{notifications.map((item)=>{const labels:Record<string,[string,string,string]>={friend_request:['Friend request','Demande d’ami','طلب صداقة'],friend_accepted:['Friend request accepted','Demande acceptée','تم قبول طلب الصداقة'],cheer:['Someone cheered you','Un ami vous encourage','أرسل لك صديق تشجيعاً'],comment:['New comment','Nouveau commentaire','تعليق جديد'],challenge_invite:['Challenge invitation','Invitation à un défi','دعوة إلى تحدٍ'],streak_nudge:['Streak reminder','Rappel de série','تذكير بسلسلة الإنجاز']};const label=labels[item.type]?.[lang==='en'?0:lang==='fr'?1:2]||item.type.replaceAll('_',' ');return <button key={item.id} type="button" onClick={()=>void openNotification(item)} className={`flex w-full items-start gap-3 rounded-2xl p-3 text-start ${item.read?'bg-surface-subtle':'border border-macaw-blue/30 bg-macaw-blue-tint/40'}`}><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" /><span className="min-w-0 flex-1"><span className="block text-sm font-extrabold text-on-surface">{label}</span>{item.fromUid&&<span className="mt-1 block text-xs font-semibold text-on-surface-muted">{lang==='ar'?'من أحد أصدقائك':lang==='fr'?'De la part d’un ami':'From a friend'}</span>}<span className="mt-1 block text-[10px] font-semibold text-on-surface-muted">{item.read?'':t.unread}</span></span></button>})}</div>}
    </section>}

    {tab==='challenges' && <>
      {creatingChallenge && <section className={card}>
        <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><Flag className="h-5 w-5 text-feather-green"/>{t.create}</h2><button type="button" onClick={()=>setCreatingChallenge(false)} className={`${button} border border-border-subtle text-on-surface`}>{t.close}</button></div>
        <div className="mt-3 space-y-3">
          <input value={title} onChange={e=>setTitle(e.target.value)} maxLength={80} placeholder={t.title} className="min-h-12 w-full rounded-2xl border-2 border-border-subtle bg-surface-subtle px-3 text-sm font-bold text-on-surface"/>
          <textarea value={description} onChange={e=>setDescription(e.target.value)} maxLength={240} placeholder={t.description} className="min-h-20 w-full rounded-2xl border-2 border-border-subtle bg-surface-subtle p-3 text-sm font-semibold text-on-surface"/>
          <div className="grid grid-cols-2 gap-2"><label className="text-xs font-bold text-on-surface-muted">{t.target}<input type="number" min="1" value={target} onChange={e=>setTarget(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border-2 border-border-subtle bg-surface-subtle px-3 text-sm font-bold text-on-surface"/></label><label className="text-xs font-bold text-on-surface-muted">{t.category}<select value={unit} onChange={e=>setUnit(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border-2 border-border-subtle bg-surface-subtle px-3 text-sm font-bold text-on-surface"><option value="Habits">{lang==='ar'?'العادات':lang==='fr'?'Habitudes':'Habits'}</option><option value="XP">XP</option><option value="Streak">{lang==='ar'?'سلسلة الإنجاز':lang==='fr'?'Série':'Streak'}</option></select></label></div>
          <div><p className="mb-2 text-xs font-bold text-on-surface-muted">{t.duration}</p><div className="grid grid-cols-3 gap-2">{([7,14,30] as const).map(days=><button key={days} type="button" aria-pressed={durationDays===days} onClick={()=>setDurationDays(days)} className={`min-h-11 rounded-xl border-2 text-sm font-extrabold ${durationDays===days?'border-feather-green bg-feather-green-tint text-feather-green-text':'border-border-subtle bg-surface-subtle text-on-surface-muted'}`}>{days} {lang==='ar'?'يوم':lang==='fr'?'jours':'days'}</button>)}</div></div>
          {friends.length>0 && <div><p className="mb-2 text-xs font-extrabold text-on-surface-muted">{t.invite}</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{friends.filter(friend=>friend.allowChallenges !== false).map(friend=><label key={friend.uid} className="flex items-center gap-2 rounded-xl bg-surface-subtle p-2 text-sm font-bold text-on-surface"><input type="checkbox" checked={invited.includes(friend.uid)} onChange={e=>setInvited(old=>e.target.checked?[...old,friend.uid]:old.filter(id=>id!==friend.uid))}/><span className="truncate">@{friend.username}</span></label>)}</div></div>}
          <button type="button" disabled={saving} onClick={()=>void createChallenge()} className="min-h-12 w-full rounded-2xl bg-feather-green px-4 text-sm font-extrabold text-white disabled:opacity-50">{saving?t.save+'…':t.save}</button>
        </div>
      </section>}
      <section className={card}><div className="flex items-center justify-between gap-2"><h2 className="text-base font-extrabold text-on-surface">{t.challenges}</h2><button type="button" onClick={()=>setCreatingChallenge(true)} className={`${button} bg-feather-green text-white`}>{t.create}</button></div>
        {challenges.length===0?<p className="mt-3 rounded-2xl bg-surface-subtle p-4 text-center text-sm font-semibold text-on-surface-muted">{t.noChallenges}</p>:<div className="mt-3 space-y-3">{challenges.map(c=>{const value=Number(c.progress?.[user.uid]||0);return <article key={c.id} className="rounded-2xl border border-border-subtle bg-surface-subtle p-3"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-sm font-extrabold text-on-surface">{c.title}</h3><p className="mt-1 text-xs text-on-surface-muted">{c.members.length} {t.joined} · {c.target} {c.unit}</p></div><span className="rounded-xl bg-bee-gold-tint px-2 py-1 text-xs font-extrabold text-bee-gold-text">{value}/{c.target}</span></div>{c.description&&<p className="mt-2 text-xs font-semibold text-on-surface-muted">{c.description}</p>}<div className="mt-3 h-2 overflow-hidden rounded-full bg-border-subtle"><div className="h-full rounded-full bg-feather-green" style={{width:`${Math.min(100,value/c.target*100)}%`}}/></div><div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" disabled={value>=c.target} onClick={()=>void updateProgress(c)} className={`${button} bg-feather-green text-white`}>{t.addProgress}</button><button type="button" onClick={()=>void openChallengeDetails(c)} className={`${button} border border-border-subtle text-on-surface`}><MessageCircle className="mr-1 inline h-4 w-4"/>{t.details}</button></div></article>})}</div>}
      </section>
      {selectedChallenge && <section className={card}>
        <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><MessageCircle className="h-5 w-5 text-feather-green"/>{selectedChallenge.title}</h2><button type="button" onClick={()=>setSelectedChallengeId(null)} className={button+' border border-border-subtle text-on-surface'}>{t.close}</button></div>
        <p className="mt-2 text-xs font-semibold text-on-surface-muted">{selectedChallenge.description || selectedChallenge.target+' '+selectedChallenge.unit}</p>
        <div className="mt-4 rounded-2xl bg-surface-subtle p-3">
          <h3 className="text-sm font-extrabold text-on-surface">{t.joined} · {selectedChallenge.members.length}</h3>
          <div className="mt-3 space-y-3">{selectedChallenge.members.map((memberUid)=>{const friend=friends.find(item=>item.uid===memberUid);const value=Number(selectedChallenge.progress?.[memberUid]||0);return <div key={memberUid}><div className="mb-1 flex items-center justify-between gap-2"><span dir={friend?'ltr':'auto'} className="truncate text-xs font-bold text-on-surface">{memberUid===user.uid?'@'+username:friend?'@'+friend.username:lang==='ar'?'صديق':'Friend'}</span><span className="text-[10px] font-extrabold text-on-surface-muted tabular-nums">{value}/{selectedChallenge.target}</span></div><div className="h-2 overflow-hidden rounded-full bg-border-subtle"><div className="h-full rounded-full bg-feather-green" style={{width:Math.min(100,value/selectedChallenge.target*100)+'%'}}/></div></div>})}</div>
        </div>
        <button type="button" disabled={Number(selectedChallenge.progress?.[user.uid]||0)>=selectedChallenge.target} onClick={()=>void updateProgress(selectedChallenge)} className="mt-3 min-h-11 w-full rounded-xl bg-feather-green px-3 text-xs font-extrabold text-white disabled:opacity-50">{t.addProgress}</button>
        <h3 className="mt-4 text-sm font-extrabold text-on-surface">{t.comments} · {comments.length}</h3>
        {commentsLoading ? <p className="mt-2 text-xs text-on-surface-muted">{t.socialLoading}</p> : comments.length===0 ? <p className="mt-2 rounded-xl bg-surface-subtle p-3 text-center text-xs font-semibold text-on-surface-muted">{t.noComments}</p> : <div className="mt-2 max-h-56 space-y-2 overflow-y-auto">{comments.map(comment=><article key={comment.id} className="rounded-xl bg-surface-subtle p-3"><p className="text-xs font-extrabold text-on-surface">{comment.authorName}</p><p className="mt-1 break-words text-sm font-semibold text-on-surface-muted">{comment.body}</p></article>)}</div>}
        <div className="mt-3 flex items-end gap-2"><textarea value={commentDraft} onChange={event=>setCommentDraft(event.target.value)} maxLength={400} rows={2} placeholder={t.writeComment} className="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-border-subtle bg-surface-subtle p-3 text-sm font-semibold text-on-surface"/><button type="button" disabled={!commentDraft.trim()} onClick={()=>void postComment()} className={button+' bg-feather-green text-white'}>{t.sendComment}</button></div>
      </section>}
    </>}

    {tab==='leaderboard' && <section className={card}>
      <h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><Trophy className="h-5 w-5 text-bee-gold"/>{t.leaderboard}</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-surface-subtle p-1">
        <button type="button" onClick={()=>setLeaderboardMode('weekly')} className={`min-h-10 rounded-xl text-xs font-extrabold ${leaderboardMode==='weekly'?'bg-surface text-on-surface shadow-sm':'text-on-surface-muted'}`}>{lang==='ar'?'زخم XP الأسبوعي':lang==='fr'?'Élan XP de la semaine':'Weekly XP momentum'}</button>
        <button type="button" onClick={()=>setLeaderboardMode('allTime')} className={`min-h-10 rounded-xl text-xs font-extrabold ${leaderboardMode==='allTime'?'bg-surface text-on-surface shadow-sm':'text-on-surface-muted'}`}>{lang==='ar'?'إجمالي XP':lang==='fr'?'XP total':'Total XP'}</button>
      </div>
      {leaderboard.length===1?<div className="mt-4"><SocialState variant="empty" title={t.noFriends}/></div>:<div className="mt-3 space-y-2">{leaderboard.map((person,i)=><div key={person.uid} className="flex items-center gap-3 rounded-2xl bg-surface-subtle p-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-bee-gold-tint text-sm font-extrabold text-bee-gold-text">{i+1}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-on-surface">{person.displayName}</p><p className="text-xs text-on-surface-muted">@{person.username}</p></div><strong className="text-sm font-extrabold text-on-surface">{person.xp} {t.xp}</strong></div>)}</div>}
    </section>}

    {tab==='profile' && <section className={card}>
      <div className="flex items-center gap-3"><div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-feather-green-tint text-feather-green-text">{user.photoURL?<img src={user.photoURL} alt="" className="h-full w-full object-cover"/>:<UserRound className="h-7 w-7"/>}</div><div className="min-w-0 flex-1"><h2 className="truncate text-lg font-extrabold text-on-surface">@{username||'user'}</h2><p className="text-xs font-semibold text-on-surface-muted">{t.profileSub}</p></div><Medal className="h-6 w-6 text-bee-gold"/></div>
      <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-2xl bg-surface-subtle p-3"><p className="text-xs font-bold text-on-surface-muted">{t.currentXp}</p><p className="mt-1 text-2xl font-extrabold text-on-surface">{xp}</p></div><div className="rounded-2xl bg-surface-subtle p-3"><p className="text-xs font-bold text-on-surface-muted">{t.joined}</p><p className="mt-1 text-2xl font-extrabold text-on-surface">{friends.length}</p></div></div>
    </section>}

    {tab==='blocked' && <section className={card}>
      <div className="flex items-center gap-2"><ShieldOff className="h-5 w-5 text-cardinal-red-text"/><h2 className="text-base font-extrabold text-on-surface">{t.blocked}</h2></div>
      {blocked.length===0 ? <div className="mt-3"><SocialState variant="empty" compact title={t.noBlocked}/></div> : <div className="mt-3 space-y-2">{blocked.map(item=><div key={item.id} className="flex items-center gap-2 rounded-xl bg-surface-subtle p-3"><span dir="ltr" className="min-w-0 flex-1 truncate text-sm font-bold text-on-surface">@{item.username}</span><button type="button" onClick={()=>void unblock(item)} className={`${button} border border-border-subtle text-on-surface`}>{t.unblock}</button></div>)}</div>}
      <div className="mt-5 border-t border-border-subtle pt-4"><h3 className="text-sm font-extrabold text-on-surface">{lang==='ar'?'حظر صديق':lang==='fr'?'Bloquer un ami':'Block a friend'}</h3><div className="mt-2 space-y-2">{friends.filter(friend=>!blocked.some(item=>item.blockedUid===friend.uid)).map(friend=><button key={friend.uid} type="button" onClick={()=>void blockFriend(friend)} className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-border-subtle px-3 text-xs font-bold text-on-surface"><ShieldOff className="h-4 w-4 text-cardinal-red-text"/><span dir="ltr">@{friend.username}</span></button>)}</div></div>
    </section>}

    {tab==='privacy' && <section className={card}>
      <h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><LockKeyhole className="h-5 w-5 text-feather-green"/>{t.privacy}</h2>
      <div className="mt-3 space-y-2">{(['public','friends','private'] as const).map(value=><label key={value} className="flex min-h-12 items-center gap-3 rounded-2xl bg-surface-subtle px-3 text-sm font-bold text-on-surface"><input type="radio" name="social-visibility" checked={visibility===value} onChange={()=>setVisibility(value)}/>{value==='public'?t.public:value==='friends'?t.friendsOnly:t.private}</label>)}</div>
      <label className="mt-3 flex min-h-12 items-center gap-3 rounded-2xl bg-surface-subtle px-3 text-sm font-bold text-on-surface"><input type="checkbox" checked={allowRequests} onChange={e=>setAllowRequests(e.target.checked)}/>{t.allowRequests}</label>
      <label className="mt-2 flex min-h-12 items-center gap-3 rounded-2xl bg-surface-subtle px-3 text-sm font-bold text-on-surface"><input type="checkbox" checked={showStats} onChange={e=>setShowStats(e.target.checked)}/>{t.showStats}</label>
      <label className="mt-2 flex min-h-12 items-center gap-3 rounded-2xl bg-surface-subtle px-3 text-sm font-bold text-on-surface"><input type="checkbox" checked={allowChallenges} onChange={e=>setAllowChallenges(e.target.checked)}/>{t.allowChallenges}</label>
      <button type="button" disabled={saving} onClick={()=>void savePrivacy()} className="mt-3 min-h-12 w-full rounded-2xl bg-feather-green px-4 text-sm font-extrabold text-white">{t.savePrivacy}</button>
      <button type="button" onClick={()=>setTab('blocked')} className="mt-4 flex min-h-11 w-full items-center justify-between rounded-xl border border-border-subtle px-3 text-xs font-extrabold text-on-surface"><span className="flex items-center gap-2"><ShieldOff className="h-4 w-4 text-cardinal-red-text"/>{t.blocked}</span><span className="tabular-nums">{blocked.length} ›</span></button>
    </section>}
  </section>;
}
