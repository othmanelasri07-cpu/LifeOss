import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import {
  addDoc, arrayUnion, collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs,
  getFirestore, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where, writeBatch,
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
  const dave = await createClient('dave');
  await Promise.all([
    createPublicProfile(alice, 'alice_test'),
    createPublicProfile(bob, 'bob_test'),
    createPublicProfile(charlie, 'charlie_test'),
    createPublicProfile(dave, 'dave_test'),
  ]);

  await assert.rejects(
    alice.social.claimUsername(alice.uid, 'bob_test', 'ALICE', ''),
    /already taken/,
    'A user cannot claim another account username.',
  );
  const aliceAvatar = 'https://api.dicebear.com/9.x/adventurer/svg?seed=LifeOS-A';
  await alice.social.claimUsername(alice.uid, 'alice_test', 'ALICE', aliceAvatar);
  const alicePublicProfile = (await getDoc(doc(alice.db, 'publicProfiles', alice.uid))).data();
  assert.equal(alicePublicProfile?.photoURL, aliceAvatar, 'The selected avatar is saved to the public profile.');
  assert.equal(alicePublicProfile?.showStats, true, 'New public profiles share stats by default.');
  assert.equal(alicePublicProfile?.allowChallenges, true, 'New public profiles allow challenge invitations by default.');
  assert.equal(alicePublicProfile?.streak, 0, 'New public profiles start with a zero-day streak.');
  assert(alicePublicProfile?.lastActive?.seconds, 'New public profiles have a server timestamp for presence.');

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

  // Profile visibility is enforced by both search queries and direct document reads.
  await updateDoc(doc(bob.db, 'publicProfiles', bob.uid), { visibility: 'friends', updatedAt: serverTimestamp() });
  await bob.social.claimUsername(bob.uid, 'bob_test', 'BOB', '');
  assert.equal((await getDoc(doc(bob.db, 'publicProfiles', bob.uid))).data()?.visibility, 'friends',
    'Saving the same username must preserve privacy preferences.');
  assert(!(await alice.social.searchProfiles('bob', alice.uid)).some((item) => item.uid === bob.uid),
    'Friends-only profiles are not discoverable through public username search.');
  assert((await alice.social.getFriends(alice.uid)).some((item) => item.uid === bob.uid),
    'An existing friend can read a friends-only profile.');
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'publicProfiles', bob.uid)),
    'A non-friend cannot read a friends-only profile',
  );
  await updateDoc(doc(bob.db, 'publicProfiles', bob.uid), { visibility: 'private', updatedAt: serverTimestamp() });
  assert(!(await alice.social.getFriends(alice.uid)).some((item) => item.uid === bob.uid),
    'A private profile is not visible even to an existing friend.');
  await updateDoc(doc(bob.db, 'publicProfiles', bob.uid), { visibility: 'public', updatedAt: serverTimestamp() });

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
  await setDoc(doc(alice.db, 'users', alice.uid), {
    displayName: 'ALICE', username: 'alice_test', photoURL: aliceAvatar,
    onboardingCompleted: true, tutorialCompleted: true, email: 'alice@lifeos.test',
    currency: 'MAD', language: 'en', timeFormat: '24h', theme: 'light',
    dailyReminderTime: '09:00', pushNotifications: false, streakFreezeAlerts: true, soundHaptics: true,
    xp: 140, dailyXp: 0, streak: 12, bestStreak: 12, streakFreezes: 0,
    monthlyBudget: 6000, weeklyXp: [10, 20, 30, 40, 50, 20, 10],
    guestBannerDismissed: true, updatedAt: new Date().toISOString(),
  });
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

  // Privacy-safe LifeOS activity is readable by a friend, but never by strangers.
  const activityRef = doc(alice.db, 'users', alice.uid, 'activityEvents', 'activity-valid');
  await setDoc(activityRef, {
    ownerUid: alice.uid, actorName: 'alice_test', type: 'task_completed',
    title: 'Completed a task', createdAt: serverTimestamp(),
  });
  assert((await getDoc(activityRef)).exists(), 'The activity owner can read their event.');
  assert((await getDoc(doc(bob.db, 'users', alice.uid, 'activityEvents', 'activity-valid'))).exists(),
    'A current friend can read privacy-safe activity.');
  const activityHubQuery = await getDocs(query(
    collection(bob.db, 'users', alice.uid, 'activityEvents'),
    orderBy('createdAt', 'desc'),
    limit(15),
  ));
  assert(activityHubQuery.docs.some((item) => item.id === 'activity-valid'),
    'An authenticated friend can read the activity collection queried by the social hub.');
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'users', alice.uid, 'activityEvents', 'activity-valid')),
    'A stranger cannot read another user activity',
  );

  await updateDoc(doc(bob.db, 'users', alice.uid, 'activityEvents', 'activity-valid'), { cheers: arrayUnion(bob.uid) });
  const cheeredEvent = (await getDoc(activityRef)).data();
  assert(cheeredEvent?.cheers?.includes(bob.uid), 'A friend can cheer an activity once.');
  await expectPermissionDenied(
    updateDoc(doc(charlie.db, 'users', alice.uid, 'activityEvents', 'activity-valid'), { cheers: arrayUnion(charlie.uid) }),
    'A stranger cannot cheer another user activity',
  );
  const activityComment = await addDoc(collection(bob.db, 'users', alice.uid, 'activityEvents', 'activity-valid', 'comments'), {
    authorUid: bob.uid, authorName: '@bob_test', body: 'Great work!', createdAt: serverTimestamp(),
  });
  assert((await getDoc(doc(alice.db, 'users', alice.uid, 'activityEvents', 'activity-valid', 'comments', activityComment.id))).exists(),
    'The activity owner can read a friend comment.');
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'users', alice.uid, 'activityEvents', 'activity-valid', 'comments', activityComment.id)),
    'A stranger cannot read activity comments',
  );
  await expectPermissionDenied(
    updateDoc(doc(bob.db, 'users', alice.uid, 'activityEvents', 'activity-valid', 'comments', activityComment.id), { body: 'Edited' }),
    'Activity comments cannot be edited after posting',
  );
  await expectPermissionDenied(
    setDoc(doc(alice.db, 'users', alice.uid, 'activityEvents', 'invalid-activity'), {
      ownerUid: alice.uid, actorName: 'alice_test', type: 'private_finance_details',
      title: 'Sensitive details', createdAt: serverTimestamp(),
    }),
    'Unsupported activity types are rejected',
  );

  // Device tokens are owner-only and cannot be read or overwritten by other users.
  const pushTokenRef = doc(alice.db, 'users', alice.uid, 'pushTokens', 'test-device');
  await setDoc(pushTokenRef, { token: 'fcm-test-token-value-123456789', platform: 'web', updatedAt: serverTimestamp() });
  assert((await getDoc(pushTokenRef)).exists(), 'The device owner can save a push token.');
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'users', alice.uid, 'pushTokens', 'test-device')),
    'Another user cannot read a device token',
  );
  await expectPermissionDenied(
    setDoc(doc(charlie.db, 'users', alice.uid, 'pushTokens', 'intrusion'), {
      token: 'fcm-test-token-value-123456789', platform: 'web', updatedAt: serverTimestamp(),
    }),
    'Another user cannot register a push token for the owner',
  );
  await expectPermissionDenied(
    setDoc(doc(alice.db, 'users', alice.uid, 'notifications', 'client-forged'), {
      title: 'Fake', body: 'Fake', read: false, createdAt: serverTimestamp(),
    }),
    'Clients cannot forge server notifications',
  );

  // Social hub privacy settings are owner-scoped and validated.
  const settingsRef = doc(alice.db, 'socialSettings', alice.uid);
  await setDoc(settingsRef, { ownerUid: alice.uid, visibility: 'friends', allowRequests: false, showStats: false, allowChallenges: false, updatedAt: serverTimestamp() });
  assert.equal((await getDoc(settingsRef)).data()?.visibility, 'friends');
  assert.equal((await getDoc(settingsRef)).data()?.showStats, false);
  assert.equal((await getDoc(settingsRef)).data()?.allowChallenges, false);
  await updateDoc(settingsRef, { visibility: 'private', updatedAt: serverTimestamp() });
  await expectPermissionDenied(
    getDoc(doc(bob.db, 'users', alice.uid, 'activityEvents', 'activity-valid')),
    'A private profile does not share activity with friends',
  );
  await updateDoc(settingsRef, { visibility: 'friends', updatedAt: serverTimestamp() });
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'socialSettings', alice.uid)),
    'A different user cannot read social privacy settings',
  );
  await expectPermissionDenied(
    setDoc(doc(charlie.db, 'socialSettings', alice.uid), { ownerUid: alice.uid, visibility: 'public', allowRequests: true, updatedAt: serverTimestamp() }),
    'A different user cannot change social privacy settings',
  );

  // Block lists are private to their owner and can be removed by that owner.
  const blockRef = doc(alice.db, 'socialBlocks', alice.uid + '_' + charlie.uid);
  await setDoc(blockRef, { ownerUid: alice.uid, blockedUid: charlie.uid, username: 'charlie_test', displayName: 'CHARLIE', createdAt: serverTimestamp() });
  assert((await getDoc(blockRef)).exists(), 'Owner can create a blocked-user record.');
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'socialBlocks', alice.uid + '_' + charlie.uid)),
    'Blocked user cannot read another account block list',
  );
  await deleteDoc(blockRef);
  assert.equal((await getDoc(blockRef)).exists(), false, 'Owner can unblock a user.');

  // Challenges are visible to invited members; only each member can advance their own progress.
  const challengeRef = doc(alice.db, 'socialChallenges', 'challenge-valid');
  await setDoc(challengeRef, {
    title: 'Morning Hydration Sprint', description: 'Build a steady morning routine over seven days.', target: 7, unit: 'days',
    endDate: '2027-01-08', createdBy: alice.uid, createdByName: '@alice_test',
    members: [alice.uid, bob.uid], progress: { [alice.uid]: 0, [bob.uid]: 0 },
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  assert((await getDoc(doc(bob.db, 'socialChallenges', 'challenge-valid'))).exists(),
    'Invited friend can read a challenge.');
  const challengeHubQuery = await getDocs(query(
    collection(bob.db, 'socialChallenges'),
    where('members', 'array-contains', bob.uid),
  ));
  assert(challengeHubQuery.docs.some((item) => item.id === 'challenge-valid'),
    'An authenticated participant can query the challenge collection used by the social hub.');
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'socialChallenges', 'challenge-valid')),
    'A non-member cannot read a challenge',
  );
  await updateDoc(doc(bob.db, 'socialChallenges', 'challenge-valid'), {
    progress: { [alice.uid]: 0, [bob.uid]: 1 }, updatedAt: serverTimestamp(),
  });
  assert.equal((await getDoc(challengeRef)).data()?.progress?.[bob.uid], 1,
    'A participant can update their own progress.');
  const commentRef = await addDoc(collection(alice.db, 'socialChallenges', 'challenge-valid', 'comments'), {
    authorUid: alice.uid, authorName: '@alice_test', body: 'Let us keep going!', createdAt: serverTimestamp(),
  });
  assert((await getDoc(doc(bob.db, 'socialChallenges', 'challenge-valid', 'comments', commentRef.id))).exists(),
    'An invited participant can read challenge comments.');
  await expectPermissionDenied(
    getDoc(doc(charlie.db, 'socialChallenges', 'challenge-valid', 'comments', commentRef.id)),
    'A non-member cannot read challenge comments',
  );
  await expectPermissionDenied(
    addDoc(collection(charlie.db, 'socialChallenges', 'challenge-valid', 'comments'), {
      authorUid: charlie.uid, authorName: '@charlie_test', body: 'Unauthorized', createdAt: serverTimestamp(),
    }),
    'A non-member cannot add challenge comments',
  );
  await expectPermissionDenied(
    updateDoc(doc(bob.db, 'socialChallenges', 'challenge-valid'), {
      progress: { [alice.uid]: 1, [bob.uid]: 1 }, updatedAt: serverTimestamp(),
    }),
    'A participant cannot update another member progress',
  );
  await expectPermissionDenied(
    deleteDoc(doc(bob.db, 'socialChallenges', 'challenge-valid')),
    'A non-creator cannot delete a challenge',
  );
  // Seed realistic incoming requests and challenge progress for the signed-in Social home visual comparison.
  await dave.social.sendFriendRequest(dave.uid, {
    uid: alice.uid, username: 'alice_test', displayName: 'ALICE', photoURL: aliceAvatar,
  }, 'dave_test');
  await updateDoc(challengeRef, {
    [`progress.${alice.uid}`]: 5,
    updatedAt: serverTimestamp(),
  });

  process.stdout.write('Social emulator tests passed: username claims, search, friend requests, cooldown, privacy settings, blocks, challenge membership/progress, and owner isolation.\\n');
}

try {
  await run();
} finally {
  await Promise.all(clients.map(async ({ app, auth }) => {
    await auth.signOut().catch(() => {});
    await deleteApp(app).catch(() => {});
  }));
}
