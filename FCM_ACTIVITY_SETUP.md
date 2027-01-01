# LifeOS web push and activity feed setup

## What is implemented
- The signed-in LifeOS app records privacy-safe summaries for task, habit, savings-goal and finance actions in `users/{uid}/activityEvents`.
- Activity is visible to the owner and current friends only. It contains no transaction amounts, notes, task names or habit names.
- Firebase Cloud Functions create in-app notifications and send FCM data messages for new/reopened friend requests, challenge invitations and challenge progress.
- Web push tokens are stored under the owning account at `users/{uid}/pushTokens`; notification documents are server-created at `users/{uid}/notifications`.

## One-time Firebase prerequisites
1. In Firebase Console → Project settings → Cloud Messaging → Web Push certificates, generate or copy the Web Push certificate (VAPID) public key.
2. Add it to the local production build environment as `VITE_FIREBASE_VAPID_KEY=YOUR_PUBLIC_VAPID_KEY`. Keep it out of source control. The Firebase web API key and VAPID public key are browser configuration, not service-account secrets.
3. Cloud Functions deployment requires the Firebase project to use the Blaze billing plan. Cloud Functions use the Admin SDK default service identity; do not paste service-account private keys into the app or repository.
4. Rebuild the web app after adding the VAPID key so the browser can register the FCM token.

## Deploy from the repository clone
Run from the repository root after checking out `lifeos-repair` and pulling the latest commit:

```powershell
npm ci
npm run build
node --check functions/index.js
firebase deploy --only firestore:rules,functions,hosting:lifeos-hub-site --project lifeos-76407
```

After deployment, sign in to LifeOS, enable Push Notifications in Settings, and accept the browser permission prompt. Test on HTTPS in a supported browser. If the VAPID key is absent, the app intentionally reports that push setup is incomplete instead of pretending push is active.
