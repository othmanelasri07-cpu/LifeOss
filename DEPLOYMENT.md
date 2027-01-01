# Deployment safety

LifeOS has two Firebase Hosting targets configured. The production site is the
`lifeos-hub` Hosting site, mapped to the target `lifeos-hub-site`.

## Hosting deployment

Only when an explicitly approved deployment is requested, build and deploy the
production site with the target pinned:

```sh
npm ci
npm run build
firebase deploy --only hosting:lifeos-hub-site --project lifeos-76407
```

Do not use an unqualified `firebase deploy`: the project has more than one
Hosting target, and an unqualified deploy may publish to the wrong site.

## Firestore safety

Firestore rules and indexes are configured separately in `firebase.json`.
Do not deploy them as part of a Hosting release. A rules or index deployment
requires a separate review and explicit approval:

```sh
firebase deploy --only firestore:rules,firestore:indexes --project lifeos-76407
```

**Pending production review:** the current `lifeos-repair` branch adds Firestore
rules for friend cheers and nested activity comments, and allows the new
`showStats` / `allowChallenges` privacy fields. These rules have only been
validated against the local emulator. Production rules have **not** been
deployed; activity cheers/comments and the expanded privacy controls must not
be considered production-ready until the rules are reviewed and explicitly
deployed.

The commands above are documentation only; no deploy script is provided, and
no deployment is run by the build or test scripts.
