# Stitch implementation tracker

This tracker is the source-of-truth checklist for translating the canonical Stitch exports into the LifeOS app. Do not delete or modify the source exports under `stitch/`.

## Verified repository inventory

- Canonical export set: **24 unique screens × 6 variants = 144 HTML design files**.
- Canonical variant folders use: `*_1` (English light), `*_dark_1` (English dark), `*_2` (Arabic RTL light), `*_dark_2` (Arabic RTL dark), `*_fran_ais` (French light), `*_fran_ais_dark` (French dark).
- There are also **24 additional HTML exports** inside `stitch/stitch_lifeos_gamified_life_organizer/` for the original 8 core screens (3 variants each). They are retained as extra references, not silently discarded.
- Git tree at audit: 168 HTML files, 444 image assets, 874 tracked entries under `stitch/` (including directories and 3 Markdown reference files).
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
- [ ] Complete detailed visual comparison against all six canonical HTML variants.
- [ ] Implement missing dedicated social routes and screen-specific states.
- [ ] Audit all eight core screens against the exact Stitch layouts and copy.
- [ ] Verify responsive layouts, localization, theme persistence, and Firestore behavior.
- [ ] Run CI, browser QA, and final manual review before considering deployment.

**Deployment:** Not performed. Work remains on `lifeos-repair`; `main` and production hosting are untouched.
