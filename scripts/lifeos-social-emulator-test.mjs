import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
} from 'firebase/auth';
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

const projectId = 'demo-lifeos';
const emulatorHost = '127.0.0.1';
const clients = [];

async function createClient(label) {
  const app = initializeApp({
    apiKey: 'demo-api-key',
    authDomain: 'localhost',
    projectId,
    appId: `1:123456789:web:${label}`,
  }, `lifeos-social-test-${label}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, emulatorHost, 8080);
  const credential = await createUserWithEmailAndPassword(
    auth,
    `${label}@lifeos.test`,
    'test-password-123',
  );
  const client = { app, auth, db, uid: credential.user.uid, label };
  clients.push(client);
  return client;
}

function expectPermissionDenied(promise, description) {
  return assert.rejects(promise, (error) => {
    assert.equal(error.code, 'permission-denied', `${description}: expected permission-denied, got ${error.code}`);
    return true;
  }, description);
}

async function createPublicProfile(client, username) {
  const batch = writeBatch(client.db);
  batch.set(doc(client.db, 'publicProfiles', client.uid), {
    uid: client.uid,
    username,
    displayName: client.label.toUpperCase(),
    photoURL: '',
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(client.db, 'usernames', username), {
    uid: client.uid,
    username,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

async function run() {
  const alice = await createClient('alice');
  const bob = await createClient('bob');
  const charlie = await createClient('charlie');

  await Promise.all([
    createPublicProfile(alice, 'alice_test'),
    createPublicProfile(bob, 'bob_test'),
    createPublicProfile(charlie, 'charlie_test'),
  ]);

  // Signed-in username discovery is allowed; profiles remain self-write-only.
  const profileSearch = await getDocs(query(
    collection(alice.db, 'publicProfiles'),
    where('username', '>=', 'bob'),
    where('username', '<=', 'bob\uf8ff'),
    limit(20),
  ));
  assert(profileSearch.docs.some((item) => item.id === bob.uid), 'Alice can find Bob by public username.');
  await expectPermissionDenied(
    setDoc(doc(alice.db, 'publicProfiles', bob.uid), {
      uid: bob.uid, username: 'changed_name', displayName: 'Changed', photoURL: '', updatedAt: serverTimestamp(),
    }),
    'A user cannot overwrite another public profile',
  );

  const requestId = `${alice.uid}_${bob.uid}_social_test`;
  const requestRef = doc(alice.db, 'friendRequests', requestId);
  await setDoc(requestRef, {
    fromUid: alice.uid,
    toUid: bob.uid,
    fromUsername: 'alice_test',
    toUsername: 'bob_test',
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Only participants may read a request.
  await assert.doesNotReject(getDoc(doc(bob.db, 'friendRequests', requestId)));
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'friendRequests', requestId)),
    'A third user cannot read a friend request',
  );

  // Recipient acceptance atomically updates the request and creates the friendship.
  const friendshipId = [alice.uid, bob.uid].sort().join('_');
  await runTransaction(bob.db, async (transaction) => {
    const current = await transaction.get(doc(bob.db, 'friendRequests', requestId));
    assert.equal(current.data()?.status, 'pending');
    transaction.set(doc(bob.db, 'friendships', friendshipId), {
      members: [alice.uid, bob.uid].sort(),
      friendRequestId: requestId,
      createdAt: serverTimestamp(),
    });
    transaction.update(doc(bob.db, 'friendRequests', requestId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  });

  const aliceFriends = await getDocs(query(
    collection(alice.db, 'friendships'),
    where('members', 'array-contains', alice.uid),
  ));
  assert.equal(aliceFriends.size, 1, 'Accepted friend appears for sender.');
  const bobFriends = await getDocs(query(
    collection(bob.db, 'friendships'),
    where('members', 'array-contains', bob.uid),
  ));
  assert.equal(bobFriends.size, 1, 'Accepted friend appears for recipient.');
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'friendships', friendshipId)),
    'A third user cannot read a friendship',
  );

  // A member can remove the friendship; the other member then sees no record.
  await deleteDoc(doc(alice.db, 'friendships', friendshipId));
  const afterRemoval = await getDocs(query(
    collection(bob.db, 'friendships'),
    where('members', 'array-contains', bob.uid),
  ));
  assert.equal(afterRemoval.size, 0, 'Removed friendship disappears for both members.');

  // Sender cancellation is permitted; recipient-only acceptance/decline is enforced.
  const cancelId = `${alice.uid}_${charlie.uid}_cancel_test`;
  await setDoc(doc(alice.db, 'friendRequests', cancelId), {
    fromUid: alice.uid,
    toUid: charlie.uid,
    fromUsername: 'alice_test',
    toUsername: 'charlie_test',
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await expectPermissionDenied(
    updateDoc(doc(charlie.db, 'friendRequests', cancelId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    }),
    'Recipient cannot cancel a request',
  );
  await updateDoc(doc(alice.db, 'friendRequests', cancelId), {
    status: 'cancelled',
    updatedAt: serverTimestamp(),
  });
  assert.equal((await getDoc(doc(charlie.db, 'friendRequests', cancelId))).data()?.status, 'cancelled');

  // Private user documents remain inaccessible to other signed-in users.
  await setDoc(doc(alice.db, 'users', alice.uid), { username: 'alice_test', updatedAt: new Date().toISOString() });
  await assert.doesNotReject(getDoc(doc(alice.db, 'users', alice.uid)));
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'users', alice.uid)),
    'A third user cannot read private user data',
  );

  process.stdout.write('LifeOS social emulator tests passed: public username discovery, profile write isolation, request privacy, recipient acceptance, friendship visibility/removal, sender-only cancellation, and private user-data isolation.\\n');
}

try {
  await run();
} finally {
  await Promise.all(clients.map(async ({ app, auth }) => {
    await auth.signOut().catch(() => {});
    await deleteApp(app).catch(() => {});
  }));
}
