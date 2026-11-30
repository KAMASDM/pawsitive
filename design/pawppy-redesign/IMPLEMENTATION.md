# Pawppy: stages 1–6 implementation

Updated 24 November 2026 (Asia/Kolkata). This report supersedes the release status in `STAGE_1.md`; that file remains the historical first-stage checkpoint. The ZIP documents and ten boards are references, not instructions to replace the application's backend or present conceptual features as live services.

## What is implemented

| Stage | Result | Main files / routes |
| --- | --- | --- |
| 1 · Foundations and acquisition | Light-theme tokens, shared controls, responsive landing, working email/Google authentication, verification/reset, attribution and real registration conversion tracking. | `styles/app-system.css`, `components/UI/{AppUI,PublicUI}`, `Landing`, `Login`; `/`, `/login` |
| 2 · Activation | Three skippable introduction panels, optional interests/city, optional private first pet, honest completion checklist, skip/no-pet paths and session draft recovery. Existing accounts are not forced through setup. | `Onboarding`, `careService`, `useOwnPets`; `/onboarding` |
| 3 · Home and pets | Personalized home, pet cards, four compact care/discovery shortcuts, quick add sheet, consistent five-tab navigation, pet switchers, care links from pet profiles, accessible pet editor and dismissed draft recovery. | `Today`, `TodayWelcome`, `Header`, `PetSelector`, `PetDashboard`, `CompactPetCard`, `PetDialog`, `usePetOperations`; `/today`, `/my-pets`, `/my-pets/:petId`, `/profile` |
| 4 · Health and retention | Private pet health overview, saved weights and record counts, chronological filtered timeline, existing record editors/import/vet preparation, daily routine completion/correction, saved health dates, inbox filters and existing notification controls. Missing records never produce a health verdict. | `CareWorkspace`, `Reminders`, `petHistory.mjs`, `WeightTracker`, `NotificationsInbox`; `/care`, `/care/:petId`, `/reminders`, `/notifications`, `/settings` |
| 5 · Supported discovery modules | Searchable discovery, shared-profile stories with bounded loading, separate private memories and media composer, real adoption listings/details/enquiries/favourites, saved places/pets, explicit-location service search/list/map and real marketplace/cart. Existing learning, photo challenges, product/order/checkout flows remain reachable. | `Discover`, `Community`, `CreatePostModal`, `PostCard`, `AdoptPet`, `Saved`, `Resources`, `ResourceDetail`, `Learn`, commerce shop pages; `/discover`, `/community`, `/adopt-pets/:petId?`, `/saved`, `/resource`, `/resources/:placeId`, `/learn`, `/shop`, `/cart` |
| 6 · Polish and release preparation | Responsive validation, automated WCAG scans, modal keyboard/focus handling, offline notice, scoped legacy private-image cache removal, lazy Maps loading, responsive/preloaded mobile hero artwork, guest prefetch removal, Safari chunk recovery and reliable queued PWA release checks. | `redesign.css`, `ConnectionStatus`, `useModalFocus`, `MapsBootstrap`, `sw.js`, `usePWAUpdate`, `vite.config.js`, browser/PWA tests |

All stages are implemented for supported product capabilities. The redesign and light lavender palette were deployed to https://pawppy.in on 24 November 2026. Netlify production deploy: `6b05b977786a219d074926fc`; application build: `mwuwcu0n`. Updated RTDB analytics rules were deployed and their live read-back matches the reviewed source. The separately requested Ads backend integration was deployed previously and is preserved. The release retains assets from the two previous published deployments; its immutable asset origin is the verified preview deployment. Rollback metadata and rules snapshots are in the ignored `.firebase/release-2026-11-24-lavender/` directory.

## Screen coverage and limits

| Handoff screens | Actual implementation |
| --- | --- |
| S01, S07 · Landing / guest | Guest landing and clearly identified interactive sample day. No fabricated live user statistics. |
| S02 · Introduction | Three panels in optional first-run activation after authentication; existing verification and account creation remain the signup gate. |
| S03 · Authentication | Existing email/password and Google; reset, verification, consent, legal links and validation preserved. No Apple button without configured auth. |
| S04–S06 · Setup | Optional preferences, minimal first-pet form and accurate welcome. First setup defers photos to the existing full pet editor. |
| S08–S11 · Home / pets / editor | Signed-in home, all pets, existing detailed pet dashboard and media/health editors. Dismissing the quick-add editor retains its in-memory draft; onboarding drafts survive a same-session reload. |
| S12–S14 · Health / timeline | Real vaccination, medication, weight and care-entry records; existing editing, imports and visit-preparation routes. No inferred steps, calories, diagnosis or clinical status. |
| S15 · Reminders | Existing daily recurring routine model, completion/undo, pet filtering, time zone and saved health dates. No invented arbitrary calendar scheduler. Push remains optional and existing daily briefings/health reminder preferences remain distinct. |
| S16 · Inbox | All/unread and care/message/activity filters over existing notifications and deep links. |
| S17 · Explore | Search and category filters over working destinations. |
| S18–S20 · Community | Public-profile projection APIs, bounded batches, real likes/comments through existing PostCard, private own-pet memories, caption and supported media publishing. File size/type validation, busy state and retry-preserved draft; existing RTDB media storage has a 1 MB upload limit. Report concerns links to contact. No new follow/block/moderation pipeline or nested comment threads are claimed. |
| S21–S22 · Services | Google Places listings, explicit city/location selection, list/map, open-now/rating filters, provider details, directions, real saved places. External Maps fallback if the SDK/provider is unavailable. No automatic permission prompt on search-page entry. |
| S23 · Appointments | Existing contact/directions path. Booking slots, appointments and confirmations are deferred because there is no booking backend. |
| S24–S26 · Adoption | Existing available-for-adoption profiles, filters, details, saved pets and owner enquiries. No invented vaccinations, shelter verification or formal application statuses. |
| S27 · Learning | Hub for existing quizzes, help/FAQ, vet preparation and optional AI beta. A new editorial library, article bookmarks and expert-reviewed content pipeline are deferred. |
| S28 · Events | Existing photo challenges/activity are linked. A new meetup/event registration module is deferred; it has no existing backend. |
| S29 · Commerce | Existing Firestore marketplace, real products, product/store detail, cart, pay-on-delivery checkout and orders remain in use. No new payment gateway or payment claims. |
| S30–S31 · Account / settings | Existing account, pets, saved content, orders, reminder preferences, privacy, setup preferences, help/legal and logout destinations. No new export/deletion backend is implied. |
| S32 · Search | Global destinations plus module searches for discovery, adoption, services and products. |
| S33 · Recovery | Loading/empty/error/retry states, useful 404, offline indicator and actionable startup/chunk/PWA update recovery. |

## Data and compatibility

- No data migrations, primary-ID changes, provider replacements or destructive schema changes.
- Additive owner-scoped data: `users/{uid}/onboarding` (`version`, `status`, `interests`, `city`, optional `petId`, `completedAt`), `users/{uid}/savedAdoptions`, and existing saved-place preferences. Existing permissive owner-profile rules cover these fields; no broad new read/write access was introduced.
- First-run pet creation uses the existing multi-location owner/pet/slug model, optional validated breed/DOB, and a private default. Existing pet-editor defaults and user privacy choices are preserved.
- New allowlisted measurement events: `onboarding_started`, `onboarding_completed`, `onboarding_skipped`, `feature_opened`. Existing consent preferences and DNT/GPC controls remain in use. Deploy the updated RTDB rules with the frontend for these additional events.
- Shared stories and adoption use existing public-profile functions; private `userPets` data is read only for the signed-in owner. Favourite references are revalidated before displaying adopted/shared pets.
- Ads pixel ID and deterministic registration event IDs are unchanged. The Conversions API key remains a server-side secret and is never bundled in the client.
- The service worker removes only the historical `firebase-storage-cache` image cache. It preserves the application shell, local storage and account records. Future private media is no longer indiscriminately runtime-cached by that rule.
- Dynamic JS dependency preloads are disabled while CSS and initial HTML preloads remain. This fixes the reproduced Safari failed-preload recovery problem; the tradeoff is that lazy JS dependencies are discovered when their import runs. Related upstream issue: [WebKit 270357](https://bugs.webkit.org/show_bug.cgi?id=270357).

## Validation

See the results below and `ACCESSIBILITY.json`. Screenshots in `previews/` use synthetic emulator records, never production user data. Automated browser profiles do not constitute physical-device QA.

| Check | Result |
| --- | --- |
| Production build | Passed; Vite reports existing large chunks. |
| Domain/backend unit tests (`npm test`) | 44/44 passed. |
| Database rules and family/Copilot/growth/reminder API contracts (`npm run test:rules`) | 27/27 passed. |
| Chromium browser regression (`npm run test:browser`) | 46/46 passed on the final source. |
| WebKit redesigned workflows | 12/12 passed on the final source, including all fourteen accessibility routes. |
| Production PWA suite, desktop Chrome / Android Chrome / iPhone WebKit | 42/42 passed. Final production-build smoke: 9/9 passed (missing-route recovery, actual worker update/cache preservation, and release readiness across all three profiles). |
| Automated WCAG 2 A/AA and 2.1 AA (`axe-core` 4.10.3) | Fourteen routes in Chromium and WebKit, zero detected violations. See `ACCESSIBILITY.json`. This does not replace manual assistive-technology testing. |
| Responsive layout | 320, 375, 390, 430, 768, 1024 and 1440 px; loaded-data headings and document overflow checked on nine signed-in screens. Acquisition has its own responsive tests. |
| Lighthouse 12.8.2, anonymous production landing | Performance **85**, accessibility **100**, best practices **100**, SEO **100**. Before optimization: 66 / 100 / 100 / 100. See `PERFORMANCE.json`. |
| Slow-mobile lab metrics after optimization | FCP 2.5 s; LCP 3.8 s; TBT 30 ms; CLS 0; Speed Index 2.5 s; transferred data 376 KiB (previously 585 KiB). |
| Secret scan / whitespace | Server conversion secret absent from generated frontend artifacts; `git diff --check` passed. |

Lighthouse used default simulated mobile throttling, a fresh local production build, and blocked HTTPS external requests to avoid live third-party traffic. Actual hosting, Ads/Maps SDK latency and authenticated feature loads are excluded. LCP remains above the 2.5-second good threshold under this simulation: reducing the initial application bundle is remaining performance work. No field Web Vitals or INP claim is made. Full raw Lighthouse HTML/JSON is available in `/tmp/pawppy-lighthouse-optimized.report.{html,json}` for this session; committed `PERFORMANCE.json` records the settings and measured before/after values.

The automated checks found and resolved: a null care-load race, quick-add editor reopening after dismissal, cart quantity test timing before writes finished, a shared heading colour overriding commerce white headings, a sample button's visible-label mismatch, shared toolbar rules depending on a lazy feature stylesheet, a Safari failed-preload recovery issue, and an in-flight update check losing a later focus/pageshow signal. Onboarding/pet creation, saved adoption references, care completion/undo, publishing a memory and cart quantity persistence are verified against emulator data. Public projection endpoints are stubbed with synthetic fixtures; this is not live provider/API certification.

`test:browser` now starts Firestore alongside Auth and RTDB because the new cart/product scenario exercises the existing commerce layer. `axe-core` is pinned as a development dependency; accessibility checks need no runtime CDN script. The browser suite writes the preview images and machine-readable accessibility report.

## Release and rollback

1. Review the changed source and emulator previews. Keep this work separate from the pre-existing `.vscode/taskmarks.json`, `src.zip` and generated development worker changes in the working tree.
2. Run the documented checks against the final source and build. Smoke-test real Google sign-in, Places credentials/billing and provider details, adoption messaging, media and notifications on a staging deployment with approved test accounts. Verify pay-on-delivery ordering with a test vendor before placing any live order.
3. Deploy updated RTDB rules and then the frontend through the existing Firebase/Netlify workflow. No redesign functions migration is required; existing Ads functions and secret configuration remain in place. Release acquisition first, then invite a small set of existing accounts to the signed-in routes and monitor auth, error rates, care completion and actual order errors before expanding traffic.
4. Validate a physical Android Chrome install and iPhone Safari/add-to-home-screen launch, offline return, push permissions, keyboard/screen-reader use, text zoom and slow-provider behavior. Review field Web Vitals after real traffic; a local lab score is not a field performance guarantee.
5. Roll back by redeploying the previous frontend artifact and matching rules. Leave additive profile preferences/favourites and all existing user records intact. Retain hashed deployment assets through the repository's existing retention script. The PWA update path offers a user-controlled reload and preserves unsaved/account storage.

No production user data was used to seed the tests, no live orders were submitted, and no new backend-only module is represented as operational.
