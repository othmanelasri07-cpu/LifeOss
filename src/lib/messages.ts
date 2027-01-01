import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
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
}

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
