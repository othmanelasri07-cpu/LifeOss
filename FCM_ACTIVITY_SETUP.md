# LifeOS free Firebase deployment

LifeOS is configured to deploy without Cloud Functions or the Firebase Blaze billing plan.

## Available on the free setup
- Firebase Hosting for the web app.
- Firebase Authentication and Firestore within their Spark quotas.
- Privacy-safe LifeOS activity feed stored in Firestore.
- In-app social notifications derived from incoming friend requests and joined challenges.
- Existing browser-local reminders while the app is open.

## Not included
- FCM push notifications delivered while the browser/app is closed. The previous implementation depended on Cloud Functions to send messages; this dependency has been removed to keep the project on Firebase Spark.
- No service-account key, VAPID key, or billing upgrade is required for this deployment.

## Deploy
From the repository root on branch `lifeos-repair`:

```powershell
git pull origin lifeos-repair
npm ci
npm run build
firebase deploy --only hosting:lifeos-hub-site,firestore:rules,firestore:indexes --project lifeos-76407
```

This command does not deploy Cloud Functions and does not require Blaze.
