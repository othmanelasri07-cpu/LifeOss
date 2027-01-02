import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, query, where } from 'firebase/firestore';
import { ShieldOff } from 'lucide-react';
import { db } from '../lib/firebase';
import type { Translations } from '../i18n/translations';

type BlockedUser = { id: string; blockedUid: string; username: string; displayName: string };

/** Blocked people belong to account settings, not to the social feed. */
export function BlockedUsersPanel({ userId, t }: { userId: string; t: Translations }) {
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!db) { setLoading(false); return; }
    let active = true;
    void getDocs(query(collection(db, 'socialBlocks'), where('ownerUid', '==', userId)))
      .then((snapshot) => {
        if (!active) return;
        setBlocked(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as BlockedUser)));
        setLoading(false);
      })
      .catch(() => { if (active) { setError(true); setLoading(false); } });
    return () => { active = false; };
  }, [userId]);

  const unblock = async (item: BlockedUser) => {
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'socialBlocks', item.id));
      setBlocked((old) => old.filter((x) => x.id !== item.id));
    } catch {
      setError(true);
    }
  };

  return (
    <section className="rounded-[20px] border-2 border-b-[4px] border-border-subtle bg-surface p-4">
      <div className="flex items-center gap-2">
        <ShieldOff className="h-5 w-5 text-cardinal-red-text" aria-hidden="true" />
        <h2 className="text-base font-extrabold text-on-surface">{t.blocked}</h2>
      </div>
      {loading ? (
        <p className="mt-3 text-xs font-semibold text-on-surface-muted">{t.socialLoading}</p>
      ) : error ? (
        <p role="alert" className="mt-3 text-xs font-bold text-cardinal-red-text">{t.socialLoadError}</p>
      ) : blocked.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-surface-subtle p-3 text-center text-xs font-semibold text-on-surface-muted">{t.noBlocked}</p>
      ) : (
        <div className="mt-3 space-y-2">
          {blocked.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-xl bg-surface-subtle p-3">
              <span dir="ltr" className="min-w-0 flex-1 truncate text-sm font-bold text-on-surface">@{item.username}</span>
              <button
                type="button"
                onClick={() => void unblock(item)}
                className="min-h-10 shrink-0 rounded-xl border border-border-subtle px-3 text-xs font-extrabold text-on-surface"
              >
                {t.unblock}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
