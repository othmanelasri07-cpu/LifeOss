# LifeOS Repair Report

Verification date: 1 Jan 2027 (UTC)
Repository: https://github.com/othmanelasri07-cpu/LifeOss
Repair branch: `lifeos-repair`
Review baseline: `68c683a10621a9edd1c2cd8289a8aeaf9874edc1`
Production branch at start: `main` = `21a4fc17479e9d66851f0eddaa2790f56a02c87b`

## Repairs completed

### 1. Firestore rules syntax and isolation
- Root cause: social rules had been cut in the middle of username regex string literals, and multiple default-deny blocks had been inserted inside those expressions.
- Rebuilt the social rules section as valid rules, restored the username regexes, balanced all braces, and left exactly one default-deny match at the end.
- Kept the existing `users/{uid}` document and its transactions, goals, tasks, and habits subcollections owner-only.
- Public profile writes are owner-only and constrained to `uid`, `username`, `displayName`, `photoURL`, and `updatedAt`.
- Username reservations allow authenticated exact-document reads only (no collection listing); create/update operations must match the caller's public profile.
- Friend requests are readable only by sender or recipient. Missing deterministic pair-document reads are explicitly safe, so the client's transaction can distinguish an absent request from a denied read.
- New requests use one deterministic document per unordered pair, preventing mirrored and racing pending requests. Re-sends after a cancellation or decline reuse that document.
- A 10-second per-sender cooldown is enforced atomically by Firestore Rules through a rate-limit document tied with `getAfter` to the request write; it cannot be bypassed by skipping the UI.
- Friendship records are readable/deletable only by their two members. Creation is tied to an accepted request and the accepting recipient; accepting a legacy mirrored request does not attempt to recreate an existing friendship.
- Firebase Firestore Emulator accepted the rules in CI. No production rules were deployed.

### 2. Quick Add smoke-test race
- Root cause: the test measured the bottom sheet while its entrance animation was still changing its geometry.
- The test now waits for dialog/descendant animations to finish and for two stable animation frames before measuring.
- CI now runs `npm test` twice consecutively after a clean dependency install.

### 3. English Finance translation
- Root cause: the English dictionary inherited the French `budgetSpentPct` function from the base dictionary.
- Added an explicit English value: `<percent>% of <budget> budget spent`.

### 4. Desktop dark sidebar
- Root cause: the desktop sidebar used a hard-coded white surface class rather than the app-shell theme token.
- Added a semantic sidebar class and `--life-app-surface` theme token, with a dark value matching the desktop app shell.
- Added a browser regression assertion for the computed dark sidebar background.

### 5. Hosting target safety
- `firebase.json` retains the existing two Hosting targets.
- Added `DEPLOYMENT.md` documenting the explicit production command:
  `firebase deploy --only hosting:lifeos-hub-site --project lifeos-76407`.
- There is no deploy script in `package.json`. Firestore rules/index deployment is documented as a separate approval-gated command.
- No deployment was run.

### 6. Social rules, indexes, privacy and read cost
- The two composite indexes in `firestore.indexes.json` match the incoming/outgoing friend-request queries (`toUid + status`, `fromUid + status`). Username range search and friendship array-contains use single-field indexes.
- Friend profile reads were changed from one query per friend to batches of up to 30 document IDs, avoiding the previous N+1 read pattern.
- Signed-in users can read these public fields about another user: public profile UID, username, display name, photo URL, and update timestamp. They can perform an exact username-reservation lookup, which returns that username and UID; they cannot list the usernames collection.
- A user can read friend-request fields (sender/recipient UIDs, their usernames, status and timestamps) only when they are the sender or recipient.
- A user can read friendship member UIDs, request ID and creation timestamp only when they are one of the two members.
- Other users' email, budget, transactions, goals, tasks, habits, XP and private profile document remain inaccessible under the owner-only rules.

## Files changed in this repair range

- `.github/workflows/lifeos-ci.yml` — emulator rules validation, two consecutive smoke runs, source/patch artifact packaging, full git history for patch generation.
- `DEPLOYMENT.md` — explicit Hosting target and Firestore deployment gate.
- `firestore.rules` — syntax repair and social access controls.
- `scripts/lifeos-smoke.cjs` — animation-stable Quick Add geometry, desktop dark-sidebar assertion, Friends 320px coverage, and correct route before language test.
- `scripts/lifeos-social-emulator-test.mjs` — authenticated integration tests against the actual TypeScript Social service, including missing reads, pair uniqueness, cooldown and privacy.
- `src/i18n/translations.ts` — Social/Friends translation types and English defaults.
- `src/components/Screens/AuthScreen.tsx`
- `src/components/Screens/ProfileScreen.tsx`
- `src/components/Screens/SettingsScreen.tsx`
- `src/components/Screens/SocialScreen.tsx`
- `src/components/TactileUI.tsx`
- `src/i18n/dictionaries.ts`
- `src/index.css`
- `src/lib/social.ts`

`firestore.indexes.json` was reviewed and did not need changes. `firebase.json` was not changed. No dependency or lockfile changes were needed.

### 7. Step 4 — Social / Friends mobile and authenticated data-flow coverage
- The Friends screen is translated in English, French and Arabic, including its bottom-navigation label and accessible control names. Search now requires three characters, and the username field no longer pre-fills a display name or common placeholder such as `Guest` / `User`; reserved handles such as `admin` and `support` are rejected.
- Social lists refresh on a 20-second interval and when the tab regains focus or visibility, so requests arriving while the screen is open do not remain stale indefinitely.
- Firebase permission, missing-index, and network errors are mapped to user-facing messages instead of exposing raw SDK messages.
- Added keyboard support for the Friends / Requests tabs and Escape plus focus trapping for the remove-friend dialog. Empty avatar names now fall back to the username. The XP chip has readable dark-mode contrast.
- The mobile smoke suite checks the Friends screen at 360px and 320px, including horizontal overflow and bottom-navigation containment. The shared suite also checks Arabic RTL and dark theme layouts.
- Added `scripts/lifeos-social-emulator-test.mjs`; it imports and executes the actual `createSocialService` exported from `src/lib/social.ts` against three authenticated test users on local Auth and Firestore emulators.
- The integration test verifies missing-document transaction reads, sending, mirrored-request prevention, accept, `getFriendRequests`, `getFriends`, sender cooldown, cancel/retry, privacy and removal. It runs only against demo project ID `demo-lifeos` and never connects to production Firebase.

## Commands and actual automated results

Run in GitHub Actions on the repair branch:

- `npm ci` — passed.
- `npx --yes firebase-tools@latest emulators:exec --only firestore --project demo-lifeos "node -e 'console.log(\"Firestore rules parsed by emulator\")'"` — passed; the local Firestore emulator started and accepted `firestore.rules`. This uses the demo project ID, not production.
- `npx --yes firebase-tools@latest emulators:exec --config firebase.emulators.json --only auth,firestore --project demo-lifeos "node --experimental-strip-types scripts/lifeos-social-emulator-test.mjs"` — passed. The workflow creates the temporary emulator config, imports the real `src/lib/social.ts` service, runs authenticated social data-flow and privacy checks, then removes the config file.
- `npx tsc --noEmit -p tsconfig.app.json` — passed with no TypeScript errors.
- `npm run build` — passed; Vite transformed 1,705 modules and produced the production bundle.
- `npx playwright install --with-deps chromium` — passed.
- `npm test && npm test` — both consecutive runs passed. Each printed: `LifeOS smoke test passed: auth routing and validation, guest onboarding, all screens, RTL, dark mode, desktop and mobile Quick Add, mobile 360px screen fit in English, Arabic RTL and dark theme, habit toast, task completion, and ErrorBoundary passed.`
- Mobile QA workflow `npm test` — passed.
- Source ZIP packaging uses `git archive`, so the ZIP contains tracked project files only and excludes `node_modules` and `dist`.
- Patch generation uses `git diff --binary 68c683a...HEAD`. CI checkout is configured with `fetch-depth: 0` because the first packaging attempt correctly exposed that the default shallow checkout did not contain the review baseline. The full-history fix is now in the workflow.

## Step 5 — Firebase integration and final QA hardening (automated checks passed)

- Added an explicit emulator-only switch in `src/lib/firebase.ts`. When `LIFEOS_USE_FIREBASE_EMULATORS=true` is set in Node tests (or `VITE_USE_FIREBASE_EMULATORS=true` in a local Vite environment), the shared Firebase singleton uses the `demo-lifeos` project ID and connects Auth and Firestore to local emulators. Production configuration remains the default when the flag is absent.
- Updated the authenticated emulator workflow to set the emulator-only switch. The integration test asserts that the shared Firebase singleton uses `demo-lifeos`, preventing this test path from initializing the production project.
- Reserved usernames are now enforced in Firestore Rules, not only in `validateUsername`. The server rules reject the reserved set on public profile writes and username reservation creates/updates. An emulator test attempts a paired raw write for `lifeos` and expects permission-denied.
- Expanded the real-service emulator suite to cover owner create/read and cross-user read/write denial for transactions, goals, tasks, and habits, plus rejection of invalid transaction data.
- Fixed the Arabic Friends bottom-navigation label at narrow mobile widths by using a smaller RTL label size and allowing the grid item to shrink.
- The existing application already uses Firebase Auth state observation and Firestore realtime listeners for the private user document and transactions, goals, tasks, and habits. The current implementation does not configure persistent IndexedDB cache, so full offline persistence remains unverified/not implemented by this step.
- The current branch has no Challenges or Leaderboard screen, route, data model, or service. No challenge collections/rules were invented without an existing UI/data contract; that part of the original Step 5 scope remains blocked until the feature contract exists.
- Final Step 5 CI run `53059946382` completed successfully on commit `40aa4c655ec8d8b44bf04bdc1a191e066d80663a` (`https://github.com/othmanelasri07-cpu/LifeOss/actions/runs/53059946382`). Firestore rules validation, authenticated Social/Friends emulator tests, TypeScript, production build, Chromium installation, two clean-install browser smoke runs, source ZIP/patch packaging, and artifact upload all passed. The uploaded `lifeos-repair-deliverables` artifact is available from that workflow run and expires 31 Jan 2027. No production Firebase operation or deployment was performed.

## Remaining review limits

- Username search is no longer available for one- or two-character prefixes, but public-profile search is still an enumerable public directory for signed-in users; there is no server-enforced search-query rate limit.
- Friend-request and friend lists retain the existing query caps (50 per direction and 100 friendships). The UI does not yet expose pagination or a “load more” control.
- The screen still uses one shared action-busy flag, so unrelated action buttons are disabled while a mutation is running.
- Real-account testing remains required for production indexes, Google popup, email verification, and the signed-in production Friends journey. No real credentials or production data were used.

## Not verified (credentials required)

These are not reported as passing:
- Real email/password sign-in and Google popup.
- Signed-in Firestore reads/writes against a real account.
- Real-account signed-in Friends UI flow against production Firebase. The authenticated Firestore lifecycle and access controls are covered against local emulators, but no real user credentials or production data were used.
- Whether Reset Local Data clears every intended storage location.
- Whether a savings-goal creation control exists.

## Safety and production status

- `main` was not modified; its branch head remained `21a4fc17479e9d66851f0eddaa2790f56a02c87b` at the final branch check.
- No secrets were found in the tracked repair tree. The only environment file is the blank-key `.env.example`; no `.env.local`, service-account JSON, or private-key file is tracked.
- No Firebase production configuration, Firestore production data, deployed rules, or indexes were changed.
- Nothing was deployed.
- All work remains on `lifeos-repair`.
