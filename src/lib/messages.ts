import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase.ts';

function requireDb() {
  if (!db) throw new Error('Messaging is unavailable because Firebase is not configured.');
  return db;
}

export interface ChatMessage {
  id: string;
  fromUid: string;
  toUid: string;
  text: string;
  createdAt: unknown;
  expiresAt?: unknown;
  editedAt?: unknown;
  hiddenFor?: string[];
}

// Messages are not kept: every one carries an expiry three days out, and expired
// ones are deleted from the database, not just hidden.
export const MESSAGE_RETENTION_MS = 3 * 24 * 60 * 60 * 1000;
// An edit is allowed for ten minutes after sending, and no longer.
export const MESSAGE_EDIT_WINDOW_MS = 10 * 60 * 1000;

// One deterministic conversation per friend pair, keyed like the friendship record
// so the rules can prove the two writers are actually friends.
export function conversationId(a: string, b: string) {
  return [a, b].sort().join('_');
}

export async function sendFriendMessage(me: string, friendUid: string, raw: string) {
  const text = raw.trim().slice(0, 2000);
  if (!text || !friendUid || me === friendUid) return;
  const id = conversationId(me, friendUid);
  await setDoc(
    doc(requireDb(), 'conversations', id),
    { members: [me, friendUid].sort(), updatedAt: serverTimestamp() },
    { merge: true },
  );
  await addDoc(collection(requireDb(), 'conversations', id, 'messages'), {
    fromUid: me,
    toUid: friendUid,
    text,
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + MESSAGE_RETENTION_MS),
  });
}

export function subscribeFriendMessages(
  me: string,
  friendUid: string,
  onNext: (messages: ChatMessage[]) => void,
  onError?: (error: unknown) => void,
): Unsubscribe {
  const id = conversationId(me, friendUid);
  const messages = query(
    collection(requireDb(), 'conversations', id, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(300),
  );
  return onSnapshot(
    messages,
    (snapshot) => onNext(snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as Omit<ChatMessage, 'id'>) }))),
    (error) => onError?.(error),
  );
}

export async function purgeExpiredMessages(me: string, friendUid: string) {
  const id = conversationId(me, friendUid);
  const expired = query(
    collection(requireDb(), 'conversations', id, 'messages'),
    where('expiresAt', '<=', Timestamp.now()),
    limit(100),
  );
  const snapshot = await getDocs(expired);
  await Promise.all(snapshot.docs.map((item) => deleteDoc(item.ref)));
}

// Read receipts: each member writes only their own marker document, so the other
// side can show a seen tick from a real state rather than a guess.
export async function markConversationRead(me: string, friendUid: string) {
  const id = conversationId(me, friendUid);
  await setDoc(doc(requireDb(), 'conversations', id, 'reads', me), { at: serverTimestamp() }, { merge: true });
}

export function subscribeFriendReadAt(me: string, friendUid: string, onNext: (ms: number) => void): Unsubscribe {
  const id = conversationId(me, friendUid);
  return onSnapshot(doc(requireDb(), 'conversations', id, 'reads', friendUid), (snapshot) => {
    const value = snapshot.exists() ? snapshot.data().at : null;
    const ms = value && typeof value.toMillis === 'function' ? value.toMillis() : 0;
    onNext(ms);
  }, () => onNext(0));
}

export async function editFriendMessage(me: string, friendUid: string, messageId: string, raw: string) {
  const text = raw.trim().slice(0, 2000);
  if (!text) return;
  const id = conversationId(me, friendUid);
  await updateDoc(doc(requireDb(), 'conversations', id, 'messages', messageId), {
    text,
    editedAt: serverTimestamp(),
  });
}

// Gone for both sides, with no placeholder left behind.
export async function deleteMessageForEveryone(me: string, friendUid: string, messageId: string) {
  const id = conversationId(me, friendUid);
  await deleteDoc(doc(requireDb(), 'conversations', id, 'messages', messageId));
}

// Gone only on this side; the other member keeps the message.
export async function hideMessageForMe(me: string, friendUid: string, messageId: string) {
  const id = conversationId(me, friendUid);
  await updateDoc(doc(requireDb(), 'conversations', id, 'messages', messageId), {
    hiddenFor: arrayUnion(me),
  });
}
