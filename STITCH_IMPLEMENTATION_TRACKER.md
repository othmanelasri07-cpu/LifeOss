# Stitch implementation tracker

This tracker is the source-of-truth checklist for translating the canonical Stitch exports into the LifeOS app. Do not delete or modify the source exports under `stitch/`.

## Verified repository inventory

See [`STITCH_DESIGN_MANIFEST.md`](./STITCH_DESIGN_MANIFEST.md) for the exact path of every one of the 144 canonical HTML variants.

- Canonical export set: **24 unique screens × 6 variants = 144 HTML design files** (verified from the 144 canonical screen folders).
- Canonical variant folders use: `*_1` (English light), `*_dark_1` (English dark), `*_2` (Arabic RTL light), `*_dark_2` (Arabic RTL dark), `*_fran_ais` (French light), `*_fran_ais_dark` (French dark).
- There are also **24 additional HTML exports** inside `stitch/stitch_lifeos_gamified_life_organizer/` for the original 8 core screens (3 variants each). They are retained as extra references, not silently discarded.
- Git tree at audit: **609 tracked files** under `stitch/`: 168 HTML exports (144 canonical + 24 legacy references), 438 image assets (434 PNG + 4 JPEG), and 3 Markdown files. The actual design-system file is `stitch/lifeos_design_system.md`; Tailwind tokens are in the root `tailwind.config.js`.
- All 144 canonical design folders are present. No Stitch source files were deleted by this implementation work.

## Screen-by-screen implementation status

| # | Screen | Canonical Stitch key | Current code target | Status |
|---:|---|---|---|---|
| 1 | Auth / Sign in & Sign up | `sign_in_sign_up` | `src/components/Screens/AuthScreen.tsx` | Existing auth UI; Stitch visual audit pending |
| 2 | Today Dashboard | `today_dashboard` | `src/components/Screens/TodayScreen.tsx` | Existing screen; Stitch visual audit pending |
| 3 | Finance | `finance` | `src/components/Screens/FinanceScreen.tsx` | Existing screen; Stitch visual audit pending |
| 4 | Plans & Reminders | `plans_reminders` | `src/components/Screens/PlansScreen.tsx` | Existing screen; Stitch visual audit pending |
| 5 | Habits | `habits` | `src/components/Screens/HabitsScreen.tsx` | Existing screen; Stitch visual audit pending |
| 6 | Quick Add | `quick_add_modal` | `src/components/QuickAddModal.tsx` | Existing modal; Stitch visual audit pending |
| 7 | Profile & Settings | `profile_settings` | `src/components/Screens/ProfileScreen.tsx` | Existing screen; identity/avatar parity pending |
| 8 | Settings | `settings` | `src/components/Screens/SettingsScreen.tsx` | Existing screen; Stitch visual audit pending |
| 9 | Social Home | `social_home` | `src/components/Screens/SocialScreen.tsx + SocialHubPanel.tsx` | First implementation pass committed; visual/functional QA pending |
| 10 | Friends List | `friends_list` | `src/components/Screens/SocialScreen.tsx` | Currently embedded in SocialScreen |
| 11 | Add Friends | `add_friends` | `src/components/Screens/SocialScreen.tsx` | Currently embedded in SocialScreen |
| 12 | Friend Requests | `friend_requests` | `src/components/Screens/SocialScreen.tsx` | Currently embedded in SocialScreen |
| 13 | Public User Profile | `public_user_profile` | `src/components/Screens/SocialScreen.tsx` | Currently modal; dedicated screen parity pending |
| 14 | My Social Profile | `my_social_profile` | `src/components/Screens/SocialHubPanel.tsx` | Existing basic profile tab; visual parity pending |
| 15 | Social Activity Feed | `social_activity_feed` | `src/components/Screens/SocialHubPanel.tsx` | Existing basic feed; reactions/comments parity pending |
| 16 | Activity Details & Comments | `activity_details_comments` | `src/components/Screens/SocialHubPanel.tsx` | Challenge comments exist; activity detail route pending |
| 17 | Social Notifications | `social_notifications` | `src/components/Screens/SocialHubPanel.tsx` | Basic notifications tab; read-state/deep-link parity pending |
| 18 | Friends Challenges | `friends_challenges` | `src/components/Screens/SocialHubPanel.tsx` | Basic challenge list/create in one tab |
| 19 | Create Challenge | `create_challenge` | `src/components/Screens/SocialHubPanel.tsx` | Embedded form; dedicated view parity pending |
| 20 | Challenge Details | `challenge_details` | `src/components/Screens/SocialHubPanel.tsx` | Inline detail/comments; dedicated view parity pending |
| 21 | Friends Leaderboard | `friends_leaderboard` | `src/components/Screens/SocialHubPanel.tsx` | Basic XP ranking; weekly/all-time parity pending |
| 22 | Social Privacy Settings | `social_privacy_settings` | `src/components/Screens/SocialHubPanel.tsx` | Basic visibility/request controls; more privacy switches pending |
| 23 | Blocked Users | `blocked_users` | `src/components/Screens/SocialHubPanel.tsx` | Basic blocked list nested under privacy |
| 24 | Social Empty / Loading / Error States | `social_empty_loading_error_states` | `Shared social components` | Current states partial; shared reusable states pending |

## Non-negotiable QA matrix

For every screen above, verify all six variants (EN light/dark, FR light/dark, AR RTL light/dark), mobile and desktop layouts, loading/empty/error states where applicable, keyboard/focus behavior, and real Firestore actions. A screen is not complete merely because a route or placeholder renders.

## Current work

- [x] Add Stitch-inspired Social Home structure with identity summary, friend strip, request counts, and working shortcuts into existing social panels.
- [x] Split the Social Home, Friends, Friend Requests, and Add Friends into separate in-app views instead of rendering all of them as one long screen.
- [x] Connect Social Notifications to the user's Firestore notifications subcollection, with unread styling and mark-read / mark-all-read actions.
- [x] Fix activity-feed owner IDs so updates from multiple friends remain correctly keyed and replace stale owner snapshots.
- [x] Fix activity actor handles to avoid rendering duplicated `@@username`.
- [x] Add a Social streak nudge card to the Today dashboard.
- [x] Add live Firestore username availability checking and a mandatory new-account avatar + public username step before the rest of onboarding.
- [x] Persist the selected public avatar and unique username through the existing Firestore username-claim transaction and Firebase Auth profile.
- [x] Add a reusable Public Identity editor to both Profile and Settings, including avatar selection and live username availability.
- [x] Add a persisted streak-freeze count (new accounts start with one) and show its indicator on the Habits screen.
- [x] Keep the guest onboarding skip path working while requiring identity setup for signed-in new accounts.
- [x] Wire the actual four-step tutorial after new-account identity setup: Habits, Plans, Finance + Quick Add, and Social + Friends; persist tutorial completion separately.
- [x] Create shared SocialState loading / empty / error UI and reuse it across social views.
- [x] Add real-time cheers, live comment counts, and a dedicated activity detail/comments view for friends' activity events.
- [x] Route social notifications to the matching Requests, Friends, Challenges, or Activity detail view.
- [x] Drive the Social Home notification badge from the actual unread Firestore notification count.
- [x] Add Block User directly to the public profile view and remove an existing friendship when blocking.
- [x] Add social privacy toggles for sharing XP/streak stats and allowing challenge invitations; enforce them in the client and Firestore rules.
- [x] Match Create Challenge fields to the Stitch design: Habits / XP / Streak category, goal, 7 / 14 / 30-day duration, and friend invitations.
- [x] Add participant progress leaderboard and daily check-in action to Challenge Details.
- [x] Show friend online/offline state, last-active time, and streak in Friends List; refresh public presence while an account is active.
- [x] Add weekly / all-time Friends Leaderboard using the user's real weekly XP array and friends' public weekly XP.
- [ ] Complete detailed visual comparison against all six canonical HTML variants.
- [ ] Verify the new mandatory identity flow end-to-end with Email/Password and first-time Google sign-in in the Auth Emulator.
- [ ] Verify profile avatar and username edits end-to-end, including changing an already claimed username and rollback on collision.
- [ ] Finish emulator tests for activity cheers and nested comments, block-user flows, expanded privacy flags, and public presence/streak metadata.
- [ ] Review and deploy the updated Firestore rules before enabling cheers/comments and privacy flags on production; no rules deployment has been performed in this pass.
- [ ] Implement missing dedicated social routes and screen-specific states.
- [ ] Audit all eight core screens against the exact Stitch layouts and copy.
- [ ] Verify responsive layouts, localization, theme persistence, and Firestore behavior.
- [ ] Run CI, browser QA, and final manual review before considering deployment.

**Deployment:** Not performed. Work remains on `lifeos-repair`; `main` and production hosting are untouched.
