import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  where,
  writeBatch,
  serverTimestamp,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore';
import { db } from './firebase.ts';

export interface SocialProfile {
  uid: string;
  username: string;
  displayName: string;
  photoURL: string;
  xp?: number;
  visibility?: 'public' | 'friends' | 'private';
  allowRequests?: boolean;
  showStats?: boolean;
  allowChallenges?: boolean;
  streak?: number;
  lastActive?: unknown;
  weeklyXp?: number[];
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

export async function isUsernameAvailable(value: string, currentUid: string) {
  // Partial typing is not an error: anything that does not match the pattern is
  // simply not available yet, so the field never shows the format rule mid-word.
  const username = normalizeUsername(value);
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return false;
  const snapshot = await getDoc(doc(requireDb(), 'usernames', username));
  return !snapshot.exists() || snapshot.data().uid === currentUid;
}

export async function blockSocialUser(ownerUid: string, target: Pick<SocialProfile, 'uid' | 'username' | 'displayName'>) {
  const firestore = requireDb();
  const blockRef = doc(firestore, 'socialBlocks', ownerUid + '_' + target.uid);
  const friendshipRefs = [
    doc(firestore, 'friendships', ownerUid + '_' + target.uid),
    doc(firestore, 'friendships', target.uid + '_' + ownerUid),
  ];
  const [blockSnapshot, ...friendshipSnapshots] = await Promise.all([getDoc(blockRef), ...friendshipRefs.map((ref) => getDoc(ref))]);
  const batch = writeBatch(firestore);
  if (!blockSnapshot.exists()) {
    batch.set(blockRef, {
      ownerUid,
      blockedUid: target.uid,
      username: target.username,
      displayName: target.displayName,
      createdAt: serverTimestamp(),
    });
  }
  friendshipSnapshots.forEach((snapshot, index) => { if (snapshot.exists()) batch.delete(friendshipRefs[index]); });
  if (!blockSnapshot.exists() || friendshipSnapshots.some((snapshot) => snapshot.exists())) await batch.commit();
}

export const ANONYMOUS_SENDER = 'A LifeOS user';

/** What any list shows for a person. Never an empty handle. */
export function profileLabel(profile: { username?: string | null; displayName?: string | null }) {
  const handle = normalizeUsername(String(profile.username || ''));
  if (handle) return '@' + handle;
  const name = String(profile.displayName || '').trim();
  return name || ANONYMOUS_SENDER;
}

/** What a recipient sees for the person who sent a request. Never an empty handle. */
export function requestSenderLabel(request: { fromUsername?: string | null }) {
  const handle = normalizeUsername(String(request.fromUsername || ''));
  return handle ? '@' + handle : ANONYMOUS_SENDER;
}

export function normalizeUsername(value: string) {
  // Strip what a username can never contain (spaces, punctuation) instead of
  // leaving it in and failing the pattern later on.
  return value.trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '');
}

const RESERVED_USERNAMES = new Set([
  'admin', 'administrator', 'support', 'help', 'lifeos', 'official',
  'moderator', 'mod', 'system', 'security', 'billing', 'null', 'undefined',
]);

export function validateUsername(value: string) {
  const username = normalizeUsername(value);
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    throw new Error('Username must be 3–20 characters and use only letters, numbers, or underscores.');
  }
  if (RESERVED_USERNAMES.has(username)) {
    throw new Error('That username is reserved. Please choose another one.');
  }
  return username;
}

export function getSocialErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && !('code' in error)) return error.message;
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  if (code === 'permission-denied') return 'This action is not allowed. Refresh the screen and try again.';
  if (code === 'failed-precondition') return 'Social data is not ready yet. Please try again later.';
  if (code === 'unavailable' || code === 'deadline-exceeded') return 'Connection problem. Check your internet and try again.';
  return fallback;
}

export function createSocialService(firestore: Firestore) {
  async function claimUsername(uid: string, value: string, displayName: string, photoURL: string) {
    const username = validateUsername(value);
    const profileRef = doc(firestore, 'publicProfiles', uid);
    const usernameRef = doc(firestore, 'usernames', username);
    const privateRef = doc(firestore, 'users', uid);

    await runTransaction(firestore, async (transaction) => {
      const [profileSnap, usernameSnap] = await Promise.all([
        transaction.get(profileRef),
        transaction.get(usernameRef),
      ]);
      const existingProfile = profileSnap.exists() ? profileSnap.data() : {};
      const previous = String(existingProfile.username || '');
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
        uid, username, displayName: displayName.slice(0, 80),
        photoURL: photoURL || '',
        visibility: existingProfile.visibility === 'friends' || existingProfile.visibility === 'private' ? existingProfile.visibility : 'public',
        allowRequests: typeof existingProfile.allowRequests === 'boolean' ? existingProfile.allowRequests : true,
        showStats: typeof existingProfile.showStats === 'boolean' ? existingProfile.showStats : true,
        allowChallenges: typeof existingProfile.allowChallenges === 'boolean' ? existingProfile.allowChallenges : true,
        streak: typeof existingProfile.streak === 'number' ? Math.max(0, existingProfile.streak) : 0,
        weeklyXp: Array.isArray(existingProfile.weeklyXp) ? existingProfile.weeklyXp : [0, 0, 0, 0, 0, 0, 0],
        lastActive: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
      transaction.set(privateRef, { username, updatedAt: new Date().toISOString() }, { merge: true });
    });
    return username;
  }

  async function searchProfiles(value: string, currentUid: string): Promise<SocialProfile[]> {
    const username = normalizeUsername(value);
    if (username.length < 3) return [];
    const snap = await getDocs(query(
      collection(firestore, 'publicProfiles'),
      where('username', '>=', username),
      where('username', '<=', username + '\uf8ff'),
      where('visibility', '==', 'public'),
      limit(20),
    ));
    return snap.docs
      .map((item) => ({ ...(item.data() as DocumentData), uid: item.id }) as SocialProfile)
      .filter((profile) => profile.uid !== currentUid);
  }

  async function getFriendRequests(uid: string): Promise<FriendRequest[]> {
    const [incoming, outgoing] = await Promise.all([
      getDocs(query(collection(firestore, 'friendRequests'), where('toUid', '==', uid), where('status', '==', 'pending'), limit(50))),
      getDocs(query(collection(firestore, 'friendRequests'), where('fromUid', '==', uid), where('status', '==', 'pending'), limit(50))),
    ]);
    return [...incoming.docs, ...outgoing.docs].map((item) => ({ ...(item.data() as Omit<FriendRequest, 'id'>), id: item.id }));
  }

  async function getFriends(uid: string): Promise<SocialProfile[]> {
    const snap = await getDocs(query(collection(firestore, 'friendships'), where('members', 'array-contains', uid), limit(100)));
    const friendUids = snap.docs
      .map((item) => (item.data().members as string[]).find((member) => member !== uid))
      .filter((value): value is string => Boolean(value));
    const profileSnaps = await Promise.all(friendUids.map(async (friendUid) => {
      try {
        return await getDoc(doc(firestore, 'publicProfiles', friendUid));
      } catch (error) {
        if (error && typeof error === 'object' && 'code' in error && error.code === 'permission-denied') return null;
        throw error;
      }
    }));
    // A friend whose public profile is missing or unreadable still belongs in the list;
    // dropping them is why an accepted request could leave the Friends list empty.
    return friendUids.map((friendUid, index) => {
      const snapshot = profileSnaps[index];
      const data = (snapshot && snapshot.exists() ? snapshot.data() : {}) as Record<string, unknown>;
      return {
        ...data,
        uid: friendUid,
        username: typeof data.username === 'string' ? data.username : '',
        displayName: typeof data.displayName === 'string' ? data.displayName : '',
        photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
      } as SocialProfile;
    });
  }

  async function sendFriendRequest(fromUid: string, to: SocialProfile, fromUsername: string) {
    if (fromUid === to.uid) throw new Error('You cannot add yourself.');
    const targetUsername = validateUsername(to.username);
    // The sender's own handle is not a reason to block an invite: take it from the
    // public profile when the local value is missing or malformed.
    const givenHandle = normalizeUsername(fromUsername);
    const givenSenderUsername = /^[a-z0-9_]{3,20}$/.test(givenHandle) ? givenHandle : '';
    if (to.allowRequests === false) throw new Error('This user is not accepting friend requests.');
    const pendingRequests = await getFriendRequests(fromUid);
    if (pendingRequests.some((item) =>
      (item.fromUid === fromUid && item.toUid === to.uid) ||
      (item.fromUid === to.uid && item.toUid === fromUid)
    )) throw new Error('A friend request is already pending.');

    // One deterministic request document per unordered pair prevents mirrored/racing requests.
    const pairId = [fromUid, to.uid].sort().join('_');
    const requestRef = doc(firestore, 'friendRequests', pairId);
    const friendshipRef = doc(firestore, 'friendships', pairId);
    const rateLimitRef = doc(firestore, 'socialRequestRateLimits', fromUid);
    await runTransaction(firestore, async (transaction) => {
      const [requestSnap, friendshipSnap, rateLimitSnap] = await Promise.all([
        transaction.get(requestRef),
        transaction.get(friendshipRef),
        transaction.get(rateLimitRef),
      ]);
      let senderUsername = givenSenderUsername;
      if (!senderUsername) {
        const senderSnap = await transaction.get(doc(firestore, 'publicProfiles', fromUid));
        const profileHandle = normalizeUsername(String(senderSnap.data()?.username || ''));
        senderUsername = /^[a-z0-9_]{3,20}$/.test(profileHandle) ? profileHandle : '';
      }
      // A request that arrives anonymous is worse than no request: stop here and let
      // the screen send the sender to pick a username.
      if (!senderUsername) throw new Error('USERNAME_REQUIRED');
      if (friendshipSnap.exists()) throw new Error('You are already friends.');
      if (requestSnap.exists() && requestSnap.data().status === 'pending') {
        throw new Error('A friend request is already pending.');
      }
      const lastRequestAt = rateLimitSnap.data()?.lastRequestAt;
      if (lastRequestAt && typeof lastRequestAt.toMillis === 'function' && Date.now() - lastRequestAt.toMillis() < 10_000) {
        throw new Error('Please wait a few seconds before sending another friend request.');
      }
      const nextRequest = {
        fromUid, toUid: to.uid, fromUsername: senderUsername,
        toUsername: targetUsername, status: 'pending',
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      };
      transaction.set(rateLimitRef, { requestId: pairId, lastRequestAt: serverTimestamp() });
      if (requestSnap.exists()) transaction.update(requestRef, nextRequest);
      else transaction.set(requestRef, nextRequest);
    });
  }

  async function respondToFriendRequest(request: FriendRequest, accept: boolean) {
    const requestRef = doc(firestore, 'friendRequests', request.id);
    await runTransaction(firestore, async (transaction) => {
      const current = await transaction.get(requestRef);
      if (!current.exists() || current.data().status !== 'pending') throw new Error('This request is no longer pending.');
      const friendshipId = [request.fromUid, request.toUid].sort().join('_');
      const friendshipRef = doc(firestore, 'friendships', friendshipId);
      const friendship = accept ? await transaction.get(friendshipRef) : null;
      if (accept && !friendship?.exists()) {
        transaction.set(friendshipRef, {
          members: [request.fromUid, request.toUid].sort(),
          friendRequestId: request.id, createdAt: serverTimestamp(),
        });
      }
      transaction.update(requestRef, { status: accept ? 'accepted' : 'declined', updatedAt: serverTimestamp() });
    });
  }

  async function cancelFriendRequest(request: FriendRequest) {
    const requestRef = doc(firestore, 'friendRequests', request.id);
    await runTransaction(firestore, async (transaction) => {
      const current = await transaction.get(requestRef);
      if (!current.exists() || current.data().status !== 'pending') throw new Error('This request is no longer pending.');
      transaction.update(requestRef, { status: 'cancelled', updatedAt: serverTimestamp() });
    });
  }

  async function removeFriend(uid: string, friendUid: string) {
    const id = [uid, friendUid].sort().join('_');
    await writeBatch(firestore).delete(doc(firestore, 'friendships', id)).commit();
  }

  return { claimUsername, searchProfiles, getFriendRequests, getFriends, sendFriendRequest, respondToFriendRequest, cancelFriendRequest, removeFriend };
}

export const claimUsername = (...args: Parameters<ReturnType<typeof createSocialService>['claimUsername']>) => createSocialService(requireDb()).claimUsername(...args);
export const searchProfiles = (...args: Parameters<ReturnType<typeof createSocialService>['searchProfiles']>) => createSocialService(requireDb()).searchProfiles(...args);
export const getFriendRequests = (...args: Parameters<ReturnType<typeof createSocialService>['getFriendRequests']>) => createSocialService(requireDb()).getFriendRequests(...args);
export const getFriends = (...args: Parameters<ReturnType<typeof createSocialService>['getFriends']>) => createSocialService(requireDb()).getFriends(...args);
export const sendFriendRequest = (...args: Parameters<ReturnType<typeof createSocialService>['sendFriendRequest']>) => createSocialService(requireDb()).sendFriendRequest(...args);
export const respondToFriendRequest = (...args: Parameters<ReturnType<typeof createSocialService>['respondToFriendRequest']>) => createSocialService(requireDb()).respondToFriendRequest(...args);
export const cancelFriendRequest = (...args: Parameters<ReturnType<typeof createSocialService>['cancelFriendRequest']>) => createSocialService(requireDb()).cancelFriendRequest(...args);
export const removeFriend = (...args: Parameters<ReturnType<typeof createSocialService>['removeFriend']>) => createSocialService(requireDb()).removeFriend(...args);
