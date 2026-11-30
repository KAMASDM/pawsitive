# PAWPPY — MASTER IMPLEMENTATION PROMPT FOR GITHUB COPILOT

You are the lead product designer, senior React/Next.js PWA engineer, accessibility expert, and growth-focused UX architect for **Pawppy**, an existing live pet-care platform in India. I am attaching the **images/** folder containing 10 UI reference boards (some include several distinct screens). Your task is to redesign and progressively implement the existing app so that first-time visitors from paid campaigns immediately understand its value, registration is fast, and registered users receive an exceptional mobile-first experience.

## NON-NEGOTIABLES

1. **Study this repository before writing implementation code.** Inventory its framework/version, routes, existing UX, auth provider, database, API endpoints, access rules, data structures, design library, assets, deployment, env variables and PWA setup. Do not assume the application uses Next.js, Firebase, or any particular service. Work with the existing stack; propose a migration only with a documented business case and my approval. Never silently replace the backend.
2. **Preserve all existing user data and capabilities.** No destructive migrations, dropping collections, changing primary IDs, overwriting auth configuration, breaking deep links, or swapping live API endpoints. Do not fabricate unavailable functionality. Use feature flags or clearly labelled non-production placeholders if a feature has no existing backend.
3. **Use screenshots as design references, not literal copy.** Some generated concept boards use different accent colors, example usernames, demo statistics, or proposed adoption and store features. Normalize everything to ONE coherent design system and actual product requirements. All sample user names, pet details, counts, clinics and listings must be demo data—not displayed as real production data. Do not hard-code the examples seen in screenshots.
4. Start with the **light theme only**. Make the architecture token-driven so a dark theme can be added later without refactoring.
5. **Do not invent new product modules as already built.** Determine which of adoption, community, services, vet booking, pet store, content/learning, events, etc. exist, are partially implemented or need future development; implement present capabilities first and mark new modules as proposals.
6. Ship in small, testable stages, never an opaque rewrite. At the end of each stage list the files changed, routes affected, tests completed, unresolved issues, and next stage. Preserve the ability to roll back.

## PHASE 0 — REPOSITORY AUDIT (FIRST RESPONSE, BEFORE CODING)

Inspect the entire working repository. Produce:
- Existing route/screen inventory, component tree, responsive approach, state handling, auth, data contracts, offline caching, and notifications.
- A mapping of each screen requested below to existing route(s), or `NEW / NOT IMPLEMENTED`.
- Known technical or UX risks, dependencies, migration risks and whether each feature has backend support.
- A suggested release plan ranked by business impact: landing → registration → activation → retention.
- An exact file-by-file implementation plan and a list of questions ONLY if the answer cannot be inferred from code.

Then **begin Phase 1** if no destructive architectural change is needed. Do not start with database changes.

## DESIGN DIRECTION

Visual style: premium, delightful, reassuring, pet-loving, exceptionally legible. Soft off-white surfaces, lavender/purple identity and coral accents; expressive pet photography but never at the expense of form readability. Modern, not childish, and absolutely not a generic admin dashboard. Rounded cards, subtle borders and carefully restrained shadows. References are in `images/`.

Suggested token baseline (adapt to existing Pawppy brand if brand tokens already exist):
```
--color-primary: #7546D9;
--color-primary-strong: #5533A5;
--color-primary-tint: #F1EAFF;
--color-accent: #F47768;
--color-accent-tint: #FFF0EA;
--color-bg: #FAF9FF;
--color-surface: #FFFFFF;
--color-text: #21153F;
--color-muted: #68617D;
--color-border: #EAE5F3;
--color-success: #23885C;
--radius-sm: 12px;
--radius-md: 18px;
--radius-lg: 24px;
--radius-xl: 32px;
--shadow-card: 0 8px 30px rgba(55,31,97,.07);
```
Use 8px spacing scale, 44px minimum touch targets, safe-area insets, accessible contrast (WCAG AA), 16px default body text, fluid headings, consistent typography (e.g. Plus Jakarta Sans or existing licensed/system font), responsive breakpoints for narrow devices and desktop. Respect `prefers-reduced-motion`; microinteractions should be subtle 150–250ms. Prefer existing icon set or Lucide if appropriate. Never use emoji as the primary icon system.

## SCREEN / ROUTE INVENTORY & EXPECTED BEHAVIOR

### Acquisition and authentication
**S01 Landing / welcome:** Value proposition in first viewport: pet care, health, reminders, services and community (only if genuinely available). Strong, obvious `Create free account` and secondary `Explore` action. Trust-building, concise feature previews, no annoying popup. UTM attribution retained through registration with consent-appropriate analytics. Good LCP; preload crucial artwork only.
**S02 Onboarding carousel:** Maximum 2–3 short, skippable panels with “Track care”, “Never miss care”, “Connect & discover”; progress indicator; last card leads to signup. Existing logged-in users never see this repeatedly.
**S03 Sign up / login:** Email/password or current SSO methods; name and consent as actually required. Great loading/error/validation states. Social sign-in only when properly configured. Privacy and terms links work. Password reset, show/hide password, email verification, accessible inputs.
**S04 Optional preference selection:** Pet type, interests, city; easy to skip; do not block successful account creation.
**S05 Add first pet:** Photo, name, species, breed, approximate DOB/age and optional fields; sensible defaults; save through current data layer; a no-pet yet path for prospective adopters.
**S06 Welcome / completed setup:** Celebrate real completed steps, not made-up checks; personalized CTA to dashboard and useful first actions.

### Core retention
**S07 Home, guest:** Beautiful marketing-lite dashboard with clear login state and feature discovery; never impersonate a logged-in user.
**S08 Home, registered:** Personalized first fold: greeting, selected pet(s), next care action and quick links; then relevant adoption/services/community modules only as supported. Prominent “Add pet” empty state. Do not put registration CTA after login.
**S09 All pets:** Cards with photo, species, age, health/care next action; pet switcher works across linked screens.
**S10 Pet profile:** Overview, details, photo, health, notes, vaccinations, edit; correct empty states and no fake “healthy” verdict without data.
**S11 Add/edit pet:** Robust form with media upload, drafts/validation, and confirmation; guard against data loss.
**S12 Health overview:** Vaccines, weight, vet visits, medications, documents as supported. Use neutral `No records yet` states rather than clinical diagnoses.
**S13 Health record detail/add:** Record types, date, clinic/provider, attachments, edit/delete confirmation, privacy/access rules.
**S14 Care timeline / trends:** Chronological history, activity filters, real recorded values only; do not fabricate steps/calories or infer medical status.
**S15 Reminders:** Upcoming/completed, filters, create/edit, due date/time/timezone, association to pet, optional recurring rule, mark complete, notification preferences. Graceful PWA push permissions; reminders remain accessible without push.
**S16 Notification inbox:** Real categories and unread counts, deep links to destination, dismiss/archive if backend supports.

### Discovery and community — conditional on existing capabilities
**S17 Explore hub:** Searchable categories and personalized sections; expose only working features. Dedicated service/adoption/category pages rather than cluttered cards.
**S18 Community feed:** Real posts, like/comment/bookmark/follow where supported; filtering, pagination/infinite loading, report and block affordances, moderation states, alt text for photos.
**S19 Create post:** Photo/video picker, caption, topic, visibility, validation, upload progress, optimistic UX with rollback, publish success states.
**S20 Post details/comments:** Comments, reply, timestamps, safe handling of user content and moderation.
**S21 Nearby services:** List/map toggle using actual approved provider data, clear location permission explanation, city/manual search fallback, sort/filter, provider detail and verified labels only when backed by verification.
**S22 Service detail / vet clinic:** Address, hours, contact, map directions, available appointment entry point if supported; never invent ratings or clinic verification.
**S23 Appointment flow:** Service → provider → actual availability → date/time → confirmation. Do not show fabricated slots; if no booking infrastructure, show contact/request route clearly labelled.
**S24 Adoption listing/discovery:** Real adoptable pets, search/filters/favorites, consent-driven location; only if adoption is an existing or approved module.
**S25 Adoption detail:** Gallery, verified shelter facts, age/breed/status, adoption enquiry flow; no made-up 'vaccinated' or 'available' statuses.
**S26 Adoption application / saved pets:** Real forms and statuses; only show if backend workflow exists.
**S27 Learning/resources:** Topic categories, article cards, readable details, bookmark/share, trustworthy editorial source attribution.
**S28 Events:** Events list, details, genuine registration actions and confirmation.
**S29 Store / product detail / cart / checkout:** Only if ecommerce already exists or separately authorized. Never pretend payments or orders work.

### Account and cross-cutting
**S30 Profile:** Account summary, pets, appointments, saved content, notification settings, help, legal and logout.
**S31 Settings:** Account/privacy, accessibility, notifications and permissions, data export/delete requests as supported.
**S32 Search:** Unified or module-specific search, useful empty, no-results, recent searches with privacy-aware storage.
**S33 Error / offline / empty states:** Polished, human copy for no pets, no data, permission denied, failed network, uploading, pending, success, 404; retry and offline indicator.

## NAVIGATION

Mobile: use one consistent bottom navigation system across signed-in sections: Home, My Pets, Explore, Community (only if exists), Profile. If 5 tabs are too dense on 320px devices, adjust sensibly. A central plus FAB is optional and MUST open a contextually correct quick-action sheet (add pet / care entry / post), not an inert button. Preserve familiar back behavior, scroll positions, deep links and browser history. Desktop: adaptive sidebar/topbar rather than huge stretched mobile cards.

## COMPONENT ARCHITECTURE

Create reusable primitives in established project conventions: `AppShell`, `BottomNav`, `TopBar`, `PetSwitcher`, `PetAvatar`, `PetCard`, `ServiceCard`, `AdoptionCard`, `HealthMetricCard`, `ReminderRow`, `FeedPostCard`, `SectionHeader`, `PillTabs`, `FilterSheet`, `PrimaryButton`, `EmptyState`, `ErrorState`, `Skeleton`, `Toast`, `ConfirmDialog`, `PhotoUploader`, `FormField`, `ResponsiveModal`, and responsive image wrapper. Build tokens once; no page-by-page duplication. Prefer CSS variables and existing styling conventions. Use semantic HTML/ARIA and keyboard navigation.

## ENGINEERING & DATA INTEGRITY

- TypeScript where repo supports it; strict prop types and schema validation at boundaries.
- Preserve existing data contracts; use adapters for view models. No newly hardcoded business data, provider counts, vaccine dates, ratings, appointments, geolocations or user identities in production UI.
- Avoid extra dependencies unless clearly justified and compatible with existing project.
- Handle auth/authorization per route; use secure upload rules and protect user health/pet records. Never put API keys/secrets in client code.
- Image optimization: responsive sizes, modern image formats, appropriate lazy loading; prevent layout shifts.
- PWA: correct manifest/icon/splash, install flow where appropriate, service worker update UX, cached app shell, network-aware/offline UI. Do not cache private data indiscriminately.
- Performance: target good Core Web Vitals on midrange Android and 4G; split routes, virtualize long feeds if warranted, avoid unnecessary Firebase listeners or redundant fetches. Measure before and after.
- Accessibility: contrast, focus states, screen reader labels, form errors, reduced motion, interactive targets and no color-only status communication.
- Privacy: obtain consent as needed; do not prompt for location or push immediately on first load—ask at feature-use moments; accessible manual fallback.
- Analytics funnel with existing instrumentation or privacy-compliant new events: `landing_view`, `registration_start`, `registration_success`, `pet_setup_start`, `pet_added`, `first_reminder_created`, `feature_opened`, `return_visit`. Do not expose PII. Track anonymous-to-auth attribution safely if consent allows. Validate deduplication.

## HIGH-IMPACT REGISTRATION UX

Reduce sign-up friction. When a visitor arrives from an ad, show a beautiful, fast landing experience; first primary CTA above fold; explain key benefits; no mandatory pet creation before account success; no forced push/location permission; preserve campaign parameters where appropriate. After registration, offer a quick first value action: add pet, set care reminder, or explore relevant content. Allow skips. Measure completion and post-signup activation. Never sacrifice honesty, privacy, or accessibility for conversion.

## IMPLEMENTATION RELEASE ORDER

**Stage 1 — Foundations + landing + signup**: design tokens, primitives, responsive shell, guest landing, auth screen, error/empty/loading; keep existing auth fully functional. Add tests.
**Stage 2 — First-run activation**: onboarding/preferences/add pet/welcome; skip paths, persistence, no-pet empty state.
**Stage 3 — Home + pets**: signed-in home, pet switching, profile, add/edit, responsive nav.
**Stage 4 — Health + reminders + notifications**: only integrate supported data models and messaging.
**Stage 5 — Community, discovery, adoption, services, events, store**: implement in this priority order based on existing functionality and approved scope. Each module deployable behind feature flag if needed.
**Stage 6 — polish and release**: a11y, mobile devices, offline, navigation, Lighthouse, analytics, QA and phased rollout.

## REQUIRED QUALITY GATES ON EVERY STAGE

- Test at 320, 375, 390, 430, 768, 1024 and 1440px widths; consider iOS Safari, Android Chrome and installed PWA mode.
- No horizontal overflow, clipped text, overlapping navigation or invisible buttons.
- Verify signup/login/logout/reset, auth redirects, refresh persistence, existing feature behavior and protected route access.
- Forms: empty/invalid/success/network-offline/retry states; upload failures; long names and accessibility zoom.
- Test with sparse data, many pets, no pets, slow connections, expired auth token.
- Unit/component tests for key interactions; integration/e2e tests where repo setup permits. Avoid knowingly breaking existing tests.
- Provide before/after screenshots or reproducible preview pages, ideally using actual app captures. Run lint/typecheck/build/tests and report exact results, not assumptions.

## HOW TO WORK WITH ME

Work like an expert engineering partner, not just a code generator. Start by auditing the repo and explaining the minimal safe changes. Then implement Stage 1, create a detailed changelog, run tests, show the affected routes and ask for approval ONLY before risky migrations/new backend features/irreversible operations. If the existing stack is React rather than Next.js, keep React. If the repo uses Firebase, reuse Firebase correctly; if it uses Django or something else, reuse that instead. The designs are aspiration and guidance: deliver a coherent, real, fast, working Pawppy—not a static imitation.

### Reference image index
- `01-design-system-overview.png`: overall aesthetic and sample screens
- `02-onboarding-flow.png`: onboarding, registration, preferences, welcome
- `03-registration-and-pet-setup.png`: another first-run variant
- `04-home-dashboard.png`: authenticated dashboard visual baseline
- `05-pet-health-and-care-timeline.png`: pet profile + care log
- `06-adoption-discovery.png`: searchable pet listing proposal
- `07-adoption-detail.png`: proposed adoption detail
- `08-discovery-and-community.png`: landing, home and feature discovery
- `09-community-post-services-notifications.png`: feed, composer, providers, inbox
- `10-complete-screen-inventory.png`: broad overall screen map; tiny text is illustrative only

**Begin now with the repository audit and a safe Stage 1 implementation.**
