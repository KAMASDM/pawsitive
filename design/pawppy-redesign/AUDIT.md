# Pawppy redesign: audit and release plan

The user authorized implementation after reviewing the handoff. The boards are
conceptual references; sample identities, providers, metrics and health claims
are not product data. Original references are preserved in `references/`.

## Existing architecture

- React 18, React Router 6, Vite 7, JavaScript/JSX; Tailwind and scoped CSS.
- Shared foundations: `src/styles/app-system.css`, `components/UI/AppUI.jsx`;
  feature adapters in `styles/feature-theme.css`. Local component state and
  Firebase subscriptions; route modules are mostly lazy loaded.
- Firebase Auth supports email/password, email verification and Google popup.
  `PR` preserves protected destinations through `/login?next=...`. Commerce has
  additional role guards. No Apple provider is configured.
- Realtime Database owns users, pets, health/care, sharing, social content and
  notifications. Firestore owns commerce users/vendors/products/carts/orders.
  Firebase Storage handles uploads; Cloud Functions own privileged operations,
  notification delivery, family APIs and server registration conversions.
  Rules are in `database.rules.json`, `firestore.rules`, `storage.rules`.
- Existing contracts include `users/{uid}`, `userPets/{uid}/{petId}`,
  `petOwners/{petId}`, `careRoutines/{uid}`, `careDays/{uid}/{day}` and
  `productEvents/{uid}`. Existing services and IDs must remain intact.
- Product analytics accepts an allowlist enforced by rules, with measurement
  preferences and DNT/GPC checks. Advertising registration events use the same
  deterministic ID in browser and backend. No new analytics schema in Stage 1.
- Workbox injectManifest service worker: fresh HTML online, cached app shell
  offline, explicit update flow. Push has separate registration and preferences.
  Private image caching exists; review its privacy implications in Stage 6.
- Netlify hosts the frontend; Firebase hosts functions. Secrets remain server
  side. The existing optimized local WebP is reusable hero artwork.

## Requested screen mapping

| Handoff | Existing implementation / status |
| --- | --- |
| S01 Landing | `/`, `Landing` |
| S02 Onboarding carousel | New dedicated flow; optional, Stage 2 |
| S03 Auth | `/login`, `Login`; email/Google, verification/reset |
| S04 Preferences | Settings exist; dedicated first-run selection is new |
| S05 First pet | `/today` no-pet form; profile pet editor |
| S06 Setup complete | New dedicated screen; only celebrate persisted steps |
| S07 Guest home | `/` is the public product introduction |
| S08 Registered home | `/today`; legacy `/dashboard` redirects here |
| S09 All pets | `/my-pets?picker=true`, profile pet management |
| S10 Pet profile | `/my-pets/:petId`, `/pet/:slug`, `/pet-details/:petId` |
| S11 Add/edit pet | Profile pet dialogs, Today first-pet form |
| S12 Health overview | `/care`, pet health center |
| S13 Health records | Existing pet health dialogs; `/care/:petId/import` |
| S14 Timeline/trends | Pet events and weight components; only stored values |
| S15 Reminders | `/today` routines, `/settings` delivery preferences |
| S16 Inbox | `/notifications` |
| S17 Explore | `/discover` |
| S18 Feed | Existing pet-specific `PetPostsFeed`; standalone hub is new |
| S19 Post composer | Existing pet-specific `CreatePostModal` |
| S20 Comments | Existing post/comment components; no standalone route |
| S21 Nearby services | `/resource`, `/place-tagging` |
| S22 Provider detail | `/resources/:id`; inspect available provider fields |
| S23 Appointments | No verified availability/booking backend; proposal |
| S24 Adoption discovery | `/adopt-pets` with existing pet listing data |
| S25 Adoption detail | Existing pet detail/enquiry surfaces; shelter model unverified |
| S26 Applications/saves | Enquiry conversations exist; formal application workflow unverified |
| S27 Learning | FAQ, quizzes and blog components; editorial hub unverified |
| S28 Events | Photo challenges/quizzes exist; meetup registration is new |
| S29 Commerce | `/shop`, `/products/:slug`, `/store/:slug`, `/cart`, `/checkout`, `/orders`; seller/admin routes exist |
| S30 Profile | `/profile` |
| S31 Settings | `/settings`; export/deletion workflows require verification |
| S32 Search | Existing global search sheet and module-specific search |
| S33 States | Shared empty/loading/sheets, route error boundary, 404 and PWA recovery |

Additional preserved routes: family/invitations/handover, public safety and weekly
cards, Copilot, nearby mating connections, lost/found, challenges, quizzes,
activity, vendor/admin management and informational/legal pages. No deep links
are renamed. Signed-in navigation remains Today / Care / Family / Discover /
Profile until the navigation review in Stage 3.

## Risks and decisions

- Do not migrate to Next.js or add Shadcn merely because image 10 suggests it.
- Normalize the boards to lavender primary, coral decoration and light surfaces;
  retain semantic green/red for real success/error states.
- Authentication is conversion-critical. Test real emulator registrations,
  verification, reset, error recovery, existing account login and protected links.
- Preserve the six-character existing Firebase password minimum; the board's
  eight-character/number/symbol checklist is not an existing auth requirement.
- Email account creation and verification are distinct. The verification page
  must not imply verification is complete. Pet creation remains optional.
- Never introduce example distances, reviews, counts, appointments, diagnoses,
  provider verification or Apple sign-in as working features.
- Retain campaign query parameters through auth without adding new tracking
  storage or network calls. Server-side ad attribution enrichment is separate.
- Global token changes affect signed-in pages; run the existing UI regression
  coverage and verify representative pages at mobile and desktop widths.

## Implementation stages and files

1. Foundations/acquisition: shared tokens in `app-system.css`; reusable public
   brand/button/form/status primitives in `components/UI/PublicUI.jsx` and CSS;
   `Landing.jsx`/CSS; `Login.jsx`/CSS; query helpers; auth/responsive browser tests.
   No backend or database changes. Preserve the interactive sample day.
2. Activation: Today first-pet flow and optional preferences/welcome, using the
   current care service. Audit persistence before deciding new file boundaries.
3. Home/pets: Today, pet management/profile and responsive navigation components.
4. Health/reminders: CareHome, existing health editors, timeline, settings/inbox.
5. Discovery/community: supported existing modules first; separately scope missing
   appointments, events and standalone social workflows.
6. Release: accessibility, performance, PWA/offline, real-device QA and rollout.

Each stage records changed files, affected routes, exact checks, limitations and
the next stage. No production deployment is part of this initial redesign stage.
