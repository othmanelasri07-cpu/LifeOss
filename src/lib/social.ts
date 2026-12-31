import {
  collection,
  doc,
  documentId,
  getDocs,
  limit,
  query,
  runTransaction,
  where,
  writeBatch,
  serverTimestamp,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firebase';

export interface SocialProfile {
  uid: string;
  username: string;
  displayName: string;
  photoURL: string;
}

export interface FriendRequest {
  id: string;
  fromUid: string;
  toUid: string;
  fromUsername: string;
  toUsername: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt?: unknown;
}

function requireDb() {
  if (!db) throw new Error('Social features are unavailable because Firebase is not configured.');
  return db;
}

export function normalizeUsername(value: string) {
  return value.trim().replace(/^@/, '').toLowerCase();
}

export function validateUsername(value: string) {
  const username = normalizeUsername(value);
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    throw new Error('Username must be 3–20 characters and use only letters, numbers, or underscores.');
  }
  return username;
}

export async function claimUsername(uid: string, value: string, displayName: string, photoURL: string) {
  const firestore = requireDb();
  const username = validateUsername(value);
  const profileRef = doc(firestore, 'publicProfiles', uid);
  const usernameRef = doc(firestore, 'usernames', username);
  const privateRef = doc(firestore, 'users', uid);

  await runTransaction(firestore, async (transaction) => {
    const [profileSnap, usernameSnap] = await Promise.all([
      transaction.get(profileRef),
      transaction.get(usernameRef),
    ]);
    const previous = profileSnap.exists() ? String(profileSnap.data().username || '') : '';
    if (usernameSnap.exists() && usernameSnap.data().uid !== uid) {
      throw new Error('That username is already taken. Try another one.');
    }
    if (previous && previous !== username) {
      const oldRef = doc(firestore, 'usernames', previous);
      const oldSnap = await transaction.get(oldRef);
      if (oldSnap.exists() && oldSnap.data().uid === uid) transaction.delete(oldRef);
    }
    transaction.set(usernameRef, { uid, username, updatedAt: serverTimestamp() });
    transaction.set(profileRef, {
      uid,
      username,
      displayName: displayName.slice(0, 80),
      photoURL: photoURL || '',
      updatedAt: serverTimestamp(),
    }, { merge: true });
    transaction.set(privateRef, { username, updatedAt: new Date().toISOString() }, { merge: true });
  });
  return username;
}

export async function searchProfiles(value: string, currentUid: string): Promise<SocialProfile[]> {
  const firestore = requireDb();
  const username = normalizeUsername(value);
  if (username.length < 2) return [];
  const snap = await getDocs(query(
    collection(firestore, 'publicProfiles'),
    where('username', '>=', username),
    where('username', '<=', username + '\uf8ff'),
    limit(20),
  ));
  return snap.docs
    .map((item) => ({ ...(item.data() as DocumentData), uid: item.id }) as SocialProfile)
    .filter((profile) => profile.uid !== currentUid);
}

export async function getFriendRequests(uid: string): Promise<FriendRequest[]> {
  const firestore = requireDb();
  const [incoming, outgoing] = await Promise.all([
    getDocs(query(collection(firestore, 'friendRequests'), where('toUid', '==', uid), where('status', '==', 'pending'), limit(50))),
    getDocs(query(collection(firestore, 'friendRequests'), where('fromUid', '==', uid), where('status', '==', 'pending'), limit(50))),
  ]);
  return [...incoming.docs, ...outgoing.docs].map((item) => ({ ...(item.data() as Omit<FriendRequest, 'id'>), id: item.id }));
}

export async function getFriends(uid: string): Promise<SocialProfile[]> {
  const firestore = requireDb();
  const snap = await getDocs(query(collection(firestore, 'friendships'), where('members', 'array-contains', uid), limit(100)));
  const friendUids = snap.docs
    .map((item) => (item.data().members as string[]).find((member) => member !== uid))
    .filter((value): value is string => Boolean(value));
  const profiles: SocialProfile[] = [];
  // Firestore "in" queries support up to 30 values; batch profile reads to avoid N+1 reads.
  for (let offset = 0; offset < friendUids.length; offset += 30) {
    const batch = friendUids.slice(offset, offset + 30);
    if (batch.length === 0) continue;
    const profileSnap = await getDocs(query(
      collection(firestore, 'publicProfiles'),
      where(documentId(), 'in', batch),
      limit(30),
    ));
    profiles.push(...profileSnap.docs.map((item) => ({ ...item.data(), uid: item.id } as SocialProfile)));
  }
  return profiles;
}

export async function sendFriendRequest(fromUid: string, to: SocialProfile, fromUsername: string) {
  const firestore = requireDb();
  if (fromUid === to.uid) throw new Error('You cannot add yourself.');
  if (!/^[a-z0-9_]{3,20}$/.test(normalizeUsername(fromUsername))) throw new Error('Save a valid username before sending friend requests.');
  const pendingRequests = await getFriendRequests(fromUid);
  if (pendingRequests.some((item) => item.status === 'pending' && ((item.fromUid === fromUid && item.toUid === to.uid) || (item.fromUid === to.uid && item.toUid === fromUid)))) {
    throw new Error('A friend request is already pending.');
  }
  const id = `${fromUid}_${to.uid}_${Date.now()}`;
  const friendshipId = [fromUid, to.uid].sort().join('_');
  const requestRef = doc(firestore, 'friendRequests', id);
  const friendshipRef = doc(firestore, 'friendships', friendshipId);
  await runTransaction(firestore, async (transaction) => {
    const [requestSnap, friendshipSnap] = await Promise.all([
      transaction.get(requestRef),
      transaction.get(friendshipRef),
    ]);
    if (friendshipSnap.exists()) throw new Error('You are already friends.');
    if (requestSnap.exists() && requestSnap.data().status === 'pending') throw new Error('A request is already pending.');
    transaction.set(requestRef, {
      fromUid,
      toUid: to.uid,
      fromUsername,
      toUsername: to.username,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}

export async function respondToFriendRequest(request: FriendRequest, accept: boolean) {
  const firestore = requireDb();
  const requestRef = doc(firestore, 'friendRequests', request.id);
  await runTransaction(firestore, async (transaction) => {
    const current = await transaction.get(requestRef);
    if (!current.exists() || current.data().status !== 'pending') throw new Error('This request is no longer pending.');
    if (accept) {
      const friendshipId = [request.fromUid, request.toUid].sort().join('_');
      const friendshipRef = doc(firestore, 'friendships', friendshipId);
      transaction.set(friendshipRef, { members: [request.fromUid, request.toUid].sort(), friendRequestId: request.id, createdAt: serverTimestamp() });
      transaction.update(requestRef, { status: 'accepted', updatedAt: serverTimestamp() });
    } else {
      transaction.update(requestRef, { status: 'declined', updatedAt: serverTimestamp() });
    }
  });
}

export async function cancelFriendRequest(request: FriendRequest) {
  const firestore = requireDb();
  const requestRef = doc(firestore, 'friendRequests', request.id);
  await runTransaction(firestore, async (transaction) => {
    const current = await transaction.get(requestRef);
    if (!current.exists() || current.data().status !== 'pending') throw new Error('This request is no longer pending.');
    transaction.update(requestRef, { status: 'cancelled', updatedAt: serverTimestamp() });
  });
}

export async function removeFriend(uid: string, friendUid: string) {
  const firestore = requireDb();
  const id = [uid, friendUid].sort().join('_');
  await writeBatch(firestore).delete(doc(firestore, 'friendships', id)).commit();
}
