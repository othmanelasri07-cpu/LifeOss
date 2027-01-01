const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { onDocumentCreated, onDocumentUpdated, onDocumentWritten } = require('firebase-functions/v2/firestore');

initializeApp();
const db = getFirestore();

async function notifyUser(uid, notificationId, title, body, data = {}) {
  if (!uid) return;
  const notificationRef = db.doc('users/' + uid + '/notifications/' + notificationId);
  await notificationRef.set({
    title: String(title).slice(0, 100),
    body: String(body).slice(0, 240),
    data,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });

  const userSnapshot = await db.collection('users').doc(uid).get();
  if (!userSnapshot.exists || userSnapshot.get('pushNotifications') !== true) return;

  const tokenSnapshot = await db.collection('users').doc(uid).collection('pushTokens').get();
  if (tokenSnapshot.empty) return;
  const tokenDocs = tokenSnapshot.docs.filter((item) => {
    const token = item.get('token');
    return typeof token === 'string' && token.length > 20;
  });
  const tokens = tokenDocs.map((item) => item.get('token'));
  if (!tokens.length) return;
  const response = await getMessaging().sendEachForMulticast({
    tokens,
    data: Object.fromEntries(Object.entries({ ...data, title, body, notificationId }).map(([key, value]) => [key, String(value)])),
    webpush: { headers: { TTL: '86400' } },
  });
  const removals = [];
  response.responses.forEach((result, index) => {
    if (!result.success && ['messaging/invalid-registration-token', 'messaging/registration-token-not-registered'].includes(result.error && result.error.code)) {
      removals.push(tokenDocs[index].ref.delete());
    }
  });
  if (removals.length) await Promise.all(removals);
}

exports.notifyFriendRequest = onDocumentWritten({ document: 'friendRequests/{requestId}', region: 'europe-west1' }, async (event) => {
  const after = event.data && event.data.after;
  const request = after && after.exists ? after.data() : null;
  if (!request || request.status !== 'pending' || !request.toUid || !request.fromUsername) return;
  await notifyUser(
    request.toUid,
    'friend_' + event.params.requestId,
    'New friend request',
    '@' + request.fromUsername + ' sent you a friend request.',
    { type: 'friend_request', requestId: event.params.requestId },
  );
});

exports.notifyChallengeInvites = onDocumentCreated({ document: 'socialChallenges/{challengeId}', region: 'europe-west1' }, async (event) => {
  const challenge = event.data && event.data.data();
  if (!challenge || !Array.isArray(challenge.members)) return;
  const recipients = challenge.members.filter((uid) => uid && uid !== challenge.createdBy);
  await Promise.all(recipients.map((uid) => notifyUser(
    uid,
    'challenge_' + event.params.challengeId,
    'You were invited to a challenge',
    String(challenge.createdByName || 'A friend') + ' invited you to “' + String(challenge.title || 'a challenge') + '”.',
    { type: 'challenge_invite', challengeId: event.params.challengeId },
  )));
});

exports.notifyChallengeProgress = onDocumentUpdated({ document: 'socialChallenges/{challengeId}', region: 'europe-west1' }, async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (!before || !after || !after.progress || !Array.isArray(after.members)) return;
  const changedUid = after.members.find((uid) => Number(before.progress && before.progress[uid] || 0) !== Number(after.progress[uid] || 0));
  if (!changedUid) return;
  const value = Number(after.progress[changedUid] || 0);
  const recipients = after.members.filter((uid) => uid && uid !== changedUid);
  await Promise.all(recipients.map((uid) => notifyUser(
    uid,
    'progress_' + event.params.challengeId + '_' + event.id,
    'Challenge progress updated',
    String(after.title || 'A challenge') + ': a participant made progress (' + value + '/' + Number(after.target || 0) + ').',
    { type: 'challenge_progress', challengeId: event.params.challengeId },
  )));
});


exports.notifyFriendRequestResponse = onDocumentUpdated({ document: 'friendRequests/{requestId}', region: 'europe-west1' }, async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (!before || !after || before.status !== 'pending' || after.status !== 'accepted' || !after.fromUid) return;
  await notifyUser(
    after.fromUid,
    'accepted_' + event.params.requestId,
    'Friend request accepted',
    '@' + String(after.toUsername || 'Your friend') + ' accepted your friend request.',
    { type: 'friend_request_accepted', requestId: event.params.requestId },
  );
});
