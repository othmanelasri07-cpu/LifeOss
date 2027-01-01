import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, CheckCheck, Send } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { profileLabel, type SocialProfile } from '../lib/social';
import {
  MESSAGE_EDIT_WINDOW_MS,
  deleteMessageForEveryone,
  editFriendMessage,
  hideMessageForMe,
  markConversationRead,
  purgeExpiredMessages,
  sendFriendMessage,
  subscribeFriendMessages,
  subscribeFriendReadAt,
  type ChatMessage,
} from '../lib/messages';

function messageMs(value: unknown) {
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis: () => number }).toMillis === 'function') return (value as { toMillis: () => number }).toMillis();
  if (value && typeof value === 'object' && 'seconds' in value && typeof (value as { seconds: number }).seconds === 'number') return (value as { seconds: number }).seconds * 1000;
  return typeof value === 'number' ? value : 0;
}

const GROUP_WINDOW_MS = 5 * 60 * 1000;

function dayKey(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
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
  const [friendReadAt, setFriendReadAt] = useState(0);
  const [actionTarget, setActionTarget] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastMarkRef = useRef(0);

  useEffect(() => {
    setMessages([]);
    setLoaded(false);
    const unsubscribe = subscribeFriendMessages(
      me,
      friend.uid,
      (next) => {
        setMessages(next);
        setLoaded(true);
        // Reading the conversation is what sets the seen marker, at most every 4s.
        if (Date.now() - lastMarkRef.current > 4000) {
          lastMarkRef.current = Date.now();
          markConversationRead(me, friend.uid).catch(() => {});
        }
      },
      () => {
        setLoaded(true);
        onShowToast(t.socialActionError, 'red');
      },
    );
    const unsubscribeRead = subscribeFriendReadAt(me, friend.uid, setFriendReadAt);
    // Deleting is the retention, not just hiding: anything past three days goes.
    purgeExpiredMessages(me, friend.uid).catch(() => {});
    markConversationRead(me, friend.uid).catch(() => {});
    return () => { unsubscribe(); unsubscribeRead(); };
  }, [me, friend.uid]);

  const visible = useMemo(
    () => messages.filter((message) =>
      (messageMs(message.expiresAt) === 0 || messageMs(message.expiresAt) > Date.now()) &&
      !(message.hiddenFor || []).includes(me)),
    [messages, me],
  );

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [visible.length]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      if (editing) {
        await editFriendMessage(me, friend.uid, editing.id, body);
        setEditing(null);
      } else {
        await sendFriendMessage(me, friend.uid, body);
      }
      setText('');
      inputRef.current?.focus();
    } catch {
      onShowToast(t.socialActionError, 'red');
    } finally {
      setSending(false);
    }
  };

  const runAction = async (action: 'edit' | 'hide' | 'delete') => {
    const target = actionTarget;
    setActionTarget(null);
    if (!target) return;
    try {
      if (action === 'edit') {
        setEditing(target);
        setText(target.text);
        inputRef.current?.focus();
        return;
      }
      if (action === 'hide') await hideMessageForMe(me, friend.uid, target.id);
      if (action === 'delete') await deleteMessageForEveryone(me, friend.uid, target.id);
    } catch {
      onShowToast(t.socialActionError, 'red');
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
          <p dir="auto" className="truncate text-[10px] font-bold text-on-surface-muted">{t.chatRetention}</p>
        </div>
      </header>

      <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain bg-[#EDF1EA] px-[18px] py-3 dark:bg-[#0F191E]">
        {!loaded ? null : visible.length === 0 ? (
          <p className="mx-auto mt-6 max-w-xs rounded-2xl bg-surface-subtle p-4 text-center text-xs font-semibold text-on-surface-muted">{t.chatEmpty}</p>
        ) : (
          <ul className="flex flex-col">
            {visible.map((message, index) => {
              const mine = message.fromUid === me;
              const stamp = messageMs(message.createdAt);
              const previous = index > 0 ? visible[index - 1] : null;
              const previousStamp = previous ? messageMs(previous.createdAt) : 0;
              const sameSender = previous?.fromUid === message.fromUid;
              const closeInTime = previous ? stamp - previousStamp < GROUP_WINDOW_MS : false;
              const grouped = Boolean(previous) && sameSender && closeInTime;
              const newDay = !previous || dayKey(stamp) !== dayKey(previousStamp);
              const seen = friendReadAt > 0 && friendReadAt >= stamp;
              const dayLabel = stamp > 0 ? (dayKey(stamp) === dayKey(Date.now()) ? t.chatToday : dayKey(stamp) === dayKey(Date.now() - 86400000) ? t.chatYesterday : new Date(stamp).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })) : '';
              return (
                <li key={message.id} className="flex flex-col">
                  {newDay && stamp > 0 && (
                    <div className="my-3 flex justify-center">
                      <span className="rounded-full border border-[#E1E7DE] bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-on-surface-muted dark:border-slate-700 dark:bg-[#1F2C33]">{dayLabel}</span>
                    </div>
                  )}
                  <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${grouped ? 'mt-0.5' : 'mt-2'}`}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setActionTarget(message)}
                      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setActionTarget(message); }}
                      className={`relative max-w-[80%] cursor-pointer px-2.5 py-1.5 text-sm font-semibold leading-5 shadow-sm ${
                        mine
                          ? 'lifeos-bubble-mine bg-feather-green-fill text-white rounded-2xl rounded-br-none'
                          : 'lifeos-bubble-theirs border border-[#E1E7DE] bg-white text-on-surface rounded-2xl rounded-bl-none dark:border-slate-700 dark:bg-[#1F2C33]'
                      }`}
                    >
                      <p dir="auto" className="whitespace-pre-wrap break-words">{message.text}</p>
                      <div className={`mt-0.5 flex items-center justify-end gap-1.5 ${mine ? 'text-white/85' : 'text-on-surface-muted'}`}>
                        {messageMs(message.editedAt) > 0 && <span className="text-[10px] font-bold italic leading-none">{t.chatEdited}</span>}
                        <span dir="ltr" className="text-[10px] font-bold leading-none">{stamp > 0 ? new Date(stamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                        {mine && stamp > 0 && (
                          seen
                            ? <CheckCheck aria-label={t.chatSeen} className="h-[15px] w-[15px] shrink-0 text-[#8FE3FF]" strokeWidth={3} />
                            : <Check aria-label={t.chatSent} className="h-[15px] w-[15px] shrink-0 text-white/85" strokeWidth={3} />
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {editing && (
        <div className="flex items-center justify-between gap-2 border-t border-border-subtle bg-surface-subtle px-3 py-2">
          <span className="min-w-0 truncate text-xs font-extrabold text-on-surface-muted">{t.chatEditing}</span>
          <button type="button" onClick={() => { setEditing(null); setText(''); }} className="shrink-0 rounded-lg px-2 py-1 text-xs font-extrabold text-on-surface">{t.socialCancel}</button>
        </div>
      )}
      <form onSubmit={(event) => void submit(event)} className="flex items-end gap-2 border-t border-border-subtle px-3 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] pt-3">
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

      {actionTarget && (
        <div className="absolute inset-0 z-[90] flex items-end bg-slate-950/40" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setActionTarget(null); }}>
          <div role="dialog" aria-modal="true" aria-label={t.chatActions} className="w-full rounded-t-[24px] bg-surface p-3 pb-[calc(env(safe-area-inset-bottom,0px)+14px)]">
            {actionTarget.fromUid === me && messageMs(actionTarget.createdAt) > 0 && Date.now() - messageMs(actionTarget.createdAt) < MESSAGE_EDIT_WINDOW_MS && (
              <button type="button" onClick={() => void runAction('edit')} className="mb-2 w-full rounded-2xl bg-surface-subtle px-4 py-3 text-start text-sm font-extrabold text-on-surface">{t.chatEdit}</button>
            )}
            <button type="button" onClick={() => void runAction('hide')} className="mb-2 w-full rounded-2xl bg-surface-subtle px-4 py-3 text-start text-sm font-extrabold text-on-surface">{t.chatDeleteMe}</button>
            {actionTarget.fromUid === me && (
              <button type="button" onClick={() => void runAction('delete')} className="mb-2 w-full rounded-2xl bg-cardinal-red-tint/40 px-4 py-3 text-start text-sm font-extrabold text-cardinal-red-text">{t.chatDeleteAll}</button>
            )}
            <button type="button" onClick={() => setActionTarget(null)} className="w-full rounded-2xl border border-border-subtle px-4 py-3 text-sm font-extrabold text-on-surface">{t.socialCancel}</button>
          </div>
        </div>
      )}
    </div>
  );
}
