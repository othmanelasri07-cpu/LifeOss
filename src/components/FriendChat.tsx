import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Send } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { profileLabel, type SocialProfile } from '../lib/social';
import { purgeExpiredMessages, sendFriendMessage, subscribeFriendMessages, type ChatMessage } from '../lib/messages';

function messageMs(value: unknown) {
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') return (value as { toMillis: () => number }).toMillis();
  if (value && typeof value === 'object' && 'seconds' in value && typeof (value as { seconds: number }).seconds === 'number') return (value as { seconds: number }).seconds * 1000;
  return typeof value === 'number' ? value : 0;
}

interface FriendChatProps {
  me: string;
  friend: SocialProfile;
  isOnline: boolean;
  onClose: () => void;
  onShowToast: (message: string, tone?: 'green' | 'blue' | 'purple' | 'gold' | 'red') => void;
  t: Translations;
}

export function FriendChat({ me, friend, isOnline, onClose, onShowToast, t }: FriendChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMessages([]);
    setLoaded(false);
    const unsubscribe = subscribeFriendMessages(
      me,
      friend.uid,
      (next) => {
        setMessages(next);
        setLoaded(true);
      },
      () => {
        setLoaded(true);
        onShowToast(t.socialActionError, 'red');
      },
    );
    // Deleting is the retention, not just hiding: anything past three days goes.
    purgeExpiredMessages(me, friend.uid).catch(() => {});
    return unsubscribe;
  }, [me, friend.uid]);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await sendFriendMessage(me, friend.uid, body);
      setText('');
      inputRef.current?.focus();
    } catch {
      onShowToast(t.socialActionError, 'red');
    } finally {
      setSending(false);
    }
  };

  const name = friend.displayName?.trim() || friend.username || '?';

  return (
    <div className="lifeos-friend-chat fixed inset-0 z-[88] flex flex-col bg-surface" role="dialog" aria-modal="true" aria-label={t.socialMessage}>
      <header className="flex items-center gap-3 border-b border-border-subtle px-3 pb-2 pt-[calc(env(safe-area-inset-top,0px)+10px)]">
        <button type="button" onClick={onClose} aria-label={t.close} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle text-on-surface">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-feather-green-tint text-sm font-extrabold text-feather-green-text">
          <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full">
            {friend.photoURL ? <img src={friend.photoURL} alt="" className="h-full w-full object-cover" /> : (friend.displayName?.trim().slice(0, 1) || friend.username?.slice(0, 1) || '?').toUpperCase()}
          </span>
          <span aria-hidden="true" className={`absolute -bottom-0.5 -end-0.5 z-10 h-3 w-3 rounded-full border-2 border-surface ${isOnline ? 'bg-feather-green' : 'bg-slate-400'}`} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-on-surface">{name}</p>
          <p dir="ltr" className="truncate text-[11px] font-semibold text-on-surface-muted">@{friend.username || profileLabel(friend)} · {isOnline ? t.socialOnline : t.socialOffline}</p>
          <p className="truncate text-[10px] font-bold text-on-surface-muted">{t.chatRetention}</p>
        </div>
      </header>

      <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain px-3 py-3">
        {!loaded ? null : messages.length === 0 ? (
          <p className="mx-auto mt-6 max-w-xs rounded-2xl bg-surface-subtle p-4 text-center text-xs font-semibold text-on-surface-muted">{t.chatEmpty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {messages.filter((message) => messageMs(message.expiresAt) === 0 || messageMs(message.expiresAt) > Date.now()).map((message) => {
              const mine = message.fromUid === me;
              const stamp = messageMs(message.createdAt);
              return (
                <li key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[78%] rounded-2xl px-3 py-2 text-sm font-semibold leading-5 ${mine ? 'bg-feather-green-fill text-white' : 'bg-surface-subtle text-on-surface'}`}>
                    <p dir="auto" className="whitespace-pre-wrap break-words">{message.text}</p>
                    {stamp > 0 && <p className={`mt-1 text-[10px] font-bold ${mine ? 'text-white/75' : 'text-on-surface-muted'}`}>{new Date(stamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form onSubmit={(event) => void submit(event)} className="flex items-end gap-2 border-t border-border-subtle px-3 pb-[calc(env(safe-area-inset-bottom,0px)+10px)] pt-2">
        <input
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t.chatPlaceholder}
          aria-label={t.chatPlaceholder}
          maxLength={2000}
          dir="auto"
          className="min-h-11 min-w-0 flex-1 rounded-2xl border border-border-subtle bg-surface-subtle px-3 text-sm font-semibold text-on-surface outline-none focus:border-feather-green"
        />
        <button type="submit" disabled={!text.trim() || sending} aria-label={t.chatSend} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-feather-green-fill text-white disabled:opacity-40">
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
