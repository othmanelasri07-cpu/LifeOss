import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getMessaging, getToken, isSupported, onMessage, type MessagePayload } from 'firebase/messaging';
import { app, db } from './firebase';

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY || '';

async function getTokenDocumentId(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function registerPushNotifications(
  uid: string,
  onForegroundMessage?: (payload: MessagePayload) => void,
) {
  if (!app || !db || !('serviceWorker' in navigator) || !VAPID_KEY) {
    throw new Error('Push notifications need the Firebase Web Push certificate (VAPID key) in VITE_FIREBASE_VAPID_KEY.');
  }
  if (!(await isSupported())) throw new Error('Push notifications are not supported by this browser.');
  const registration = await navigator.serviceWorker.register('/sw.js');
  const messaging = getMessaging(app);
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (!token) throw new Error('Firebase did not issue a push token. Check notification permission and VAPID configuration.');
  const tokenId = await getTokenDocumentId(token);
  await setDoc(doc(db, 'users', uid, 'pushTokens', tokenId), {
    token,
    platform: 'web',
    updatedAt: serverTimestamp(),
  }, { merge: true });
  const unsubscribe = onMessage(messaging, (payload) => onForegroundMessage?.(payload));
  return { tokenId, unsubscribe };
}

export async function unregisterPushNotifications(uid: string) {
  if (!app || !db || !('serviceWorker' in navigator) || !VAPID_KEY) return;
  if (!(await isSupported())) return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  if (!registration) return;
  const messaging = getMessaging(app);
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (!token) return;
  const tokenId = await getTokenDocumentId(token);
  await deleteDoc(doc(db, 'users', uid, 'pushTokens', tokenId));
}
