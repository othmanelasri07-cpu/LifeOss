import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs,
  getFirestore, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { createSocialService } from '../src/lib/social.ts';

const projectId = 'demo-lifeos';
const emulatorHost = '127.0.0.1';
const clients = [];

async function createClient(label) {
  const app = initializeApp({
    apiKey: 'demo-api-key', authDomain: 'localhost', projectId,
    appId: `1:123456789:web:${label}`,
  }, `lifeos-social-test-${label}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, emulatorHost, 8080);
  const credential = await createUserWithEmailAndPassword(auth, `${label}@lifeos.test`, 'test-password-123');
  const client = { app, auth, db, uid: credential.user.uid, label, social: createSocialService(db) };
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
  // Exercise the exact username-claim transaction used by the production Friends UI.
  await client.social.claimUsername(client.uid, username, client.label.toUpperCase(), '');
  const profile = await getDoc(doc(client.db, 'publicProfiles', client.uid));
  const reservation = await getDoc(doc(client.db, 'usernames', username));
  const privateProfile = await getDoc(doc(client.db, 'users', client.uid));
  assert.equal(profile.data()?.username, username, 'claimUsername updates the public profile.');
  assert.equal(reservation.data()?.uid, client.uid, 'claimUsername reserves the username.');
  assert.equal(privateProfile.data()?.username, username, 'claimUsername synchronizes the private profile.');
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

  await assert.rejects(
    alice.social.claimUsername(alice.uid, 'bob_test', 'ALICE', ''),
    /already taken/,
    'A user cannot claim another account username.',
  );
  await alice.social.claimUsername(alice.uid, 'alice_test', 'ALICE', '');

  // The imported shared Firebase singleton must also target the demo emulator project.
  const { app: configuredFirebaseApp } = await import('../src/lib/firebase.ts');
  assert.equal(configuredFirebaseApp?.options.projectId, 'demo-lifeos',
    'The emulator test process must never initialize the production Firebase project.');

  // A modified client cannot bypass the reserved-name validator with paired raw writes.
  const reservedBatch = writeBatch(alice.db);
  reservedBatch.set(doc(alice.db, 'publicProfiles', alice.uid), {
    uid: alice.uid, username: 'lifeos', displayName: 'ALICE', photoURL: '', updatedAt: serverTimestamp(),
  });
  reservedBatch.set(doc(alice.db, 'usernames', 'lifeos'), {
    uid: alice.uid, username: 'lifeos', updatedAt: serverTimestamp(),
  });
  await expectPermissionDenied(reservedBatch.commit(),
    'A client cannot claim a reserved username by bypassing validateUsername');
  await createPublicProfile(alice, 'alice_test');

  const found = await alice.social.searchProfiles('bob', alice.uid);
  assert(found.some((item) => item.uid === bob.uid), 'Real client searchProfiles finds a public username.');
  await expectPermissionDenied(
    setDoc(doc(alice.db, 'publicProfiles', bob.uid), {
      uid: bob.uid, username: 'changed_name', displayName: 'Changed', photoURL: '', updatedAt: serverTimestamp(),
    }),
    'A user cannot overwrite another public profile',
  );

  // Exercise the actual shipped client method: both missing-document reads in its transaction.
  await alice.social.sendFriendRequest(alice.uid, {
    uid: bob.uid, username: 'bob_test', displayName: 'BOB', photoURL: '',
  }, 'alice_test');
  const pairId = [alice.uid, bob.uid].sort().join('_');
  const requestRef = doc(alice.db, 'friendRequests', pairId);
  const created = await getDoc(requestRef);
  assert.equal(created.data()?.status, 'pending', 'Real client sendFriendRequest creates the pair request.');

  // A reverse/mirrored request cannot be created while the deterministic pair request is pending.
  await assert.rejects(
    bob.social.sendFriendRequest(bob.uid, {
      uid: alice.uid, username: 'alice_test', displayName: 'ALICE', photoURL: '',
    }, 'bob_test'),
    /already pending/,
    'Reverse request is rejected as already pending.',
  );

  const incoming = await bob.social.getFriendRequests(bob.uid);
  const request = incoming.find((item) => item.id === pairId);
  assert(request, 'Real client getFriendRequests returns the pending request.');
  await bob.social.respondToFriendRequest(request, true);
  assert.equal((await getDoc(requestRef)).data()?.status, 'accepted');

  const friendshipRef = doc(alice.db, 'friendships', pairId);
  assert((await getDoc(friendshipRef)).exists(), 'Real client acceptance creates friendship.');
  const friends = await alice.social.getFriends(alice.uid);
  assert(friends.some((item) => item.uid === bob.uid), 'Real client getFriends resolves the other public profile.');

  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'friendRequests', pairId)),
    'A third user cannot read a friend request',
  );
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'friendships', pairId)),
    'A third user cannot read a friendship',
  );

  // The server-enforced sender cooldown blocks rapid requests to different people too.
  await assert.rejects(
    alice.social.sendFriendRequest(alice.uid, {
      uid: charlie.uid, username: 'charlie_test', displayName: 'CHARLIE', photoURL: '',
    }, 'alice_test'),
    /wait a few seconds/,
    'Sender cooldown blocks a rapid request to a different person.',
  );
  await new Promise((resolve) => setTimeout(resolve, 12_500));

  // Cancellation and re-sending reuses the pair document without allowing two pending records.
  await alice.social.sendFriendRequest(alice.uid, {
    uid: charlie.uid, username: 'charlie_test', displayName: 'CHARLIE', photoURL: '',
  }, 'alice_test');
  const cancelId = [alice.uid, charlie.uid].sort().join('_');
  const cancelRequest = (await alice.social.getFriendRequests(alice.uid)).find((item) => item.id === cancelId);
  assert(cancelRequest, 'Real client request query returns outgoing request.');
  await expectPermissionDenied(
    charlie.social.cancelFriendRequest(cancelRequest),
    'Recipient cannot cancel a request',
  );
  await alice.social.cancelFriendRequest(cancelRequest);
  assert.equal((await getDoc(doc(alice.db, 'friendRequests', cancelId))).data()?.status, 'cancelled');
  await new Promise((resolve) => setTimeout(resolve, 12_500));
  await alice.social.sendFriendRequest(alice.uid, {
    uid: charlie.uid, username: 'charlie_test', displayName: 'CHARLIE', photoURL: '',
  }, 'alice_test');
  assert.equal((await getDoc(doc(alice.db, 'friendRequests', cancelId))).data()?.status, 'pending',
    'A cancelled pair request can be retried through the real client method.');

  // Private user documents remain inaccessible to other signed-in users.
  await setDoc(doc(alice.db, 'users', alice.uid), { username: 'alice_test', updatedAt: new Date().toISOString() });
  await assert.doesNotReject(getDoc(doc(alice.db, 'users', alice.uid)));
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'users', alice.uid)),
    'A third user cannot read private user data',
  );

  // Exercise the existing owner-scoped LifeOS collections and their domain validators.
  const ownedRecords = [
    ['transactions', 'tx-valid', {
      type: 'expense', amount: 15, category: 'food', title: 'Lunch',
      date: '2026-12-31', createdAt: Date.now(),
    }],
    ['goals', 'goal-valid', {
      title: 'Emergency fund', target: 1000, saved: 100, icon: 'target', color: 'green',
    }],
    ['tasks', 'task-valid', {
      title: 'Review notes', dueDate: '2026-12-31', priority: 'medium',
      category: 'plan', completed: false,
    }],
    ['habits', 'habit-valid', {
      title: 'Read', icon: 'book', color: 'blue', streak: 1, completedDates: ['2026-12-31'],
    }],
  ];
  for (const [collectionName, id, data] of ownedRecords) {
    const recordRef = doc(alice.db, 'users', alice.uid, collectionName, id);
    await setDoc(recordRef, data);
    assert((await getDoc(recordRef)).exists(), `Owner can create/read ${collectionName}.`);
    await expectPermissionDenied(
      getDoc(doc(charlie.db, 'users', alice.uid, collectionName, id)),
      `A different user cannot read ${collectionName}.`,
    );
    await expectPermissionDenied(
      setDoc(doc(charlie.db, 'users', alice.uid, collectionName, `intrusion-${id}`), data),
      `A different user cannot write ${collectionName}.`,
    );
  }
  await expectPermissionDenied(
    setDoc(doc(alice.db, 'users', alice.uid, 'transactions', 'tx-invalid'), {
      type: 'expense', amount: -1, category: 'food', title: 'Invalid',
      date: '2026-12-31', createdAt: Date.now(),
    }),
    'Invalid transaction data is rejected by Firestore Rules',
  );

  // A missing pair document must be readable as an empty snapshot for the transaction.
  const missingRequest = await getDoc(doc(charlie.db, 'friendRequests', [charlie.uid, bob.uid].sort().join('_')));
  const missingFriendship = await getDoc(doc(charlie.db, 'friendships', [charlie.uid, bob.uid].sort().join('_')));
  assert.equal(missingRequest.exists(), false);
  assert.equal(missingFriendship.exists(), false);

  // Members can remove friendships; the relationship disappears for both.
  await alice.social.removeFriend(alice.uid, bob.uid);
  assert.equal((await getDoc(friendshipRef)).exists(), false);
  const bobFriends = await getDocs(query(collection(bob.db, 'friendships'), where('members', 'array-contains', bob.uid)));
  assert.equal(bobFriends.size, 0);

  // Removing a friendship must release the deterministic pair request for a new cycle.
  await new Promise((resolve) => setTimeout(resolve, 12_500));
  await alice.social.sendFriendRequest(alice.uid, {
    uid: bob.uid, username: 'bob_test', displayName: 'BOB', photoURL: '',
  }, 'alice_test');
  assert.equal((await getDoc(requestRef)).data()?.status, 'pending',
    'A removed friend can be requested again through the real client method.');
  const reAddRequest = (await bob.social.getFriendRequests(bob.uid)).find((item) => item.id === pairId);
  assert(reAddRequest, 'The re-add request is visible to the former friend.');
  await bob.social.respondToFriendRequest(reAddRequest, true);
  assert((await getDoc(friendshipRef)).exists(), 'The re-added friendship is recreated successfully.');

  process.stdout.write('Social emulator tests passed against src/lib/social.ts: missing pair reads, send, mirrored-request prevention, accept, getFriendRequests/getFriends, sender cooldown, cancel/retry, privacy, removal, and re-add after removal.\\n');
}

try {
  await run();
} finally {
  await Promise.all(clients.map(async ({ app, auth }) => {
    await auth.signOut().catch(() => {});
    await deleteApp(app).catch(() => {});
  }));
}
