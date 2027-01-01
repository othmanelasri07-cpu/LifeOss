import { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Translations } from '../i18n/translations';

export type PanelNotification = {
  id: string;
  type: string;
  fromUid?: string;
  targetId?: string;
  read: boolean;
  createdAt?: unknown;
};

/** Owns the notification subscription so the panel and the badge share one source. */
export function useSocialNotifications(userId: string | undefined, onUnreadChange?: (count: number) => void) {
  const [items, setItems] = useState<PanelNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!db || !userId) { setLoading(false); return; }
    const q = query(collection(db, 'users', userId, 'notifications'), orderBy('createdAt', 'desc'), limit(40));
    return onSnapshot(q, (snapshot) => {
      const next = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as PanelNotification));
      setItems(next);
      onUnreadChange?.(next.filter((n) => !n.read).length);
      setError(false);
      setLoading(false);
    }, () => { setError(true); setLoading(false); onUnreadChange?.(0); });
  }, [userId, onUnreadChange]);

  const markAllRead = async () => {
    if (!db || !userId) return;
    const unread = items.filter((n) => !n.read);
    if (!unread.length) return;
    try {
      const batch = writeBatch(db);
      unread.forEach((n) => batch.update(doc(db!, 'users', userId, 'notifications', n.id), { read: true }));
      await batch.commit();
    } catch { setError(true); }
  };

  const markRead = async (n: PanelNotification) => {
    if (!db || !userId || n.read) return;
    try { await updateDoc(doc(db, 'users', userId, 'notifications', n.id), { read: true }); } catch { setError(true); }
  };

  return { items, loading, error, markAllRead, markRead };
}

const LABELS = {
  en: { title: 'Notifications', markAll: 'Mark all as read', empty: 'You are all caught up.', loading: 'Loading…', failed: 'Could not load notifications.', read: 'Read', unread: 'Unread', seeMore: 'See more' },
  fr: { title: 'Notifications', markAll: 'Tout marquer comme lu', empty: 'Vous êtes à jour.', loading: 'Chargement…', failed: 'Impossible de charger les notifications.', read: 'Lu', unread: 'Non lu', seeMore: 'Voir plus' },
  ar: { title: 'الإشعارات', markAll: 'تحديد الكل كمقروء', empty: 'لا توجد إشعارات جديدة.', loading: 'جارٍ التحميل…', failed: 'تعذر تحميل الإشعارات.', read: 'مقروء', unread: 'غير مقروء', seeMore: 'عرض المزيد' },
};

type Labels = { title: string; markAll: string; empty: string; loading: string; failed: string; read: string; unread: string; seeMore: string };

const TYPES = {
  en: { friend_request: 'Friend request', friend_accepted: 'Friend request accepted', challenge_invite: 'Challenge invite', comment: 'New comment', cheer: 'Someone cheered you on', other: 'Update' },
  fr: { friend_request: 'Demande d’ami', friend_accepted: 'Demande acceptée', challenge_invite: 'Invitation à un défi', comment: 'Nouveau commentaire', cheer: 'Quelqu’un vous encourage', other: 'Mise à jour' },
  ar: { friend_request: 'طلب صداقة', friend_accepted: 'تم قبول الطلب', challenge_invite: 'دعوة لتحدٍ', comment: 'تعليق جديد', cheer: 'شخص شجعك', other: 'تحديث' },
};

function describe(type: string, lang: keyof typeof TYPES) {
  const map = TYPES[lang] ?? TYPES.en;
  return (map as Record<string, string>)[type] ?? map.other;
}

export function NotificationsList({
  items,
  loading,
  error,
  labels,
  lang,
  onMarkAllRead,
  onItemClick,
  maxItems,
  onSeeMore,
  fill,
}: {
  items: PanelNotification[];
  loading: boolean;
  error: boolean;
  labels: Labels;
  lang: keyof typeof TYPES;
  onMarkAllRead: () => void;
  onItemClick: (n: PanelNotification) => void;
  maxItems?: number;
  onSeeMore?: () => void;
  fill?: boolean;
}) {
  const unread = items.filter((n) => !n.read).length;
  const shown = typeof maxItems === 'number' ? items.slice(0, maxItems) : items;
  const hidden = items.length - shown.length;
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[20px] border-2 border-b-[4px] border-border-subtle bg-surface shadow-2xl ${fill ? 'w-full' : 'w-[340px]'}`}
      style={fill ? undefined : { maxWidth: 'calc(100vw - 16px)', maxHeight: '70vh' }}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
        <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-on-surface">
          <Bell className="h-4 w-4 text-macaw-blue" aria-hidden="true" />
          {labels.title}
          {unread > 0 && <span className="rounded-full bg-cardinal-red px-2 py-0.5 text-[10px] font-extrabold text-white tabular-nums">{unread}</span>}
        </h2>
        <button type="button" onClick={onMarkAllRead} disabled={unread === 0} className="text-[11px] font-extrabold text-feather-green-text disabled:opacity-40">
          {labels.markAll}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading ? (
          <p className="p-4 text-center text-xs font-semibold text-on-surface-muted">{labels.loading}</p>
        ) : error ? (
          <p role="alert" className="p-4 text-center text-xs font-bold text-cardinal-red-text">{labels.failed}</p>
        ) : items.length === 0 ? (
          <p className="p-4 text-center text-xs font-semibold text-on-surface-muted">{labels.empty}</p>
        ) : (
          <ul className="space-y-1">
            {shown.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => onItemClick(n)}
                  className={`flex w-full items-start gap-2 rounded-xl px-3 py-2.5 text-start ${n.read ? 'bg-transparent' : 'bg-feather-green-tint/60 dark:bg-white/5'}`}
                >
                  <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-border-subtle' : 'bg-feather-green'}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-extrabold text-on-surface">{describe(n.type, lang)}</span>
                    <span className="block text-[11px] font-semibold text-on-surface-muted">{n.read ? labels.read : labels.unread}</span>
                  </span>
                  {n.read && <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-on-surface-muted" aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {onSeeMore && hidden > 0 && (
        <button
          type="button"
          onClick={onSeeMore}
          className="min-h-[44px] shrink-0 border-t border-border-subtle px-4 text-[13px] font-extrabold text-feather-green-text"
        >
          {labels.seeMore}
        </button>
      )}
    </div>
  );
}

export function SocialNotificationsPanel({
  userId,
  t,
  onUnreadChange,
  onItemClick,
}: {
  userId: string | undefined;
  t: Translations;
  onUnreadChange?: (count: number) => void;
  onItemClick: (n: PanelNotification) => void;
}) {
  void t;
  const lang = (document.documentElement.lang || 'en').slice(0, 2) as keyof typeof LABELS;
  const labels: Labels = LABELS[lang] ?? LABELS.en;
  const { items, loading, error, markAllRead, markRead } = useSocialNotifications(userId, onUnreadChange);
  return (
    <NotificationsList
      items={items}
      loading={loading}
      error={error}
      labels={labels}
      lang={lang}
      onMarkAllRead={() => void markAllRead()}
      onItemClick={(n) => { void markRead(n); onItemClick(n); }}
    />
  );
}
