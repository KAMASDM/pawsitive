# Pawppy interface system

## Direction

Warm, clear and reassuring. Pawppy uses soft off-white surfaces, a consistent lavender identity, coral accents, readable system typography and expressive pet imagery. The UI/UX handoff is reconciled in `design/pawppy-redesign/AUDIT.md`. Colour identifies an action or state. Motion explains a change. Neither should compete with the task.

## Decisions in this implementation

| Area | Purpose and resulting behaviour |
| --- | --- |
| Home | Nearby search comes first, followed by pets, a daily care plan, a species-specific activity and real weekly progress. Nearby listings and further feature sections follow. Shared plans retain a focused care view. |
| Navigation | Five stable destinations: Home, Care, Community, Discover and Profile. Family and sitter tools are available from Care. The same structure appears on desktop. Add is a contextual action. Scrolling does not hide navigation. |
| Routine creation | A focused sheet keeps the care plan in context. Dismissal preserves the draft. Save errors remain inside the sheet. Medication instructions remain in health records. |
| Care | Each pet has a consistent set of links to health records, visit preparation, an optional AI summary and their profile. |
| Family | Team members, invitations and shared plans have separate sections. Role descriptions explain access before an invitation is created. Removing access requires confirmation. |
| Discover | Nearby services and public pet profiles precede the searchable feature directory. Distances use shared approximate coordinates; ratings and opening state come from provider data. |
| Profile | Identity and pet management replace promotional account panels. Community availability lives in pet editing. Destructive actions live in pet options, followed by confirmation. Pet cards do not infer vaccination status from incomplete records. |
| Settings | Device connection, reminder choices, privacy, app updates and sign-out have distinct sections. Controls have larger hit areas; preferences remain explicitly saved. |
| Search | A labelled, focused sheet searches pets and actual destinations. Escape closes it and focus returns to the invoking control. |
| Updates and loading | Quiet, legible status feedback preserves the PWA update and startup-recovery behaviour. |

## Foundations

`src/styles/app-system.css` owns the shared tokens and patterns.

| Token | Value / role |
| --- | --- |
| Canvas | `#f7f6f2`, warm off-white canvas |
| Surface | `#ffffff` |
| Primary text | `#302340` |
| Secondary text | `#6d627f` |
| Accent | `#6e59ae` |
| Accent surface | `#eee7f8` |
| Completion | `#31725c` |
| Dividers | `#e4dcee` |
| Typography | Platform system font; 30–40px page titles, 19–23px section headings, 14–16px principal content |
| Shape | 22–24px panels, 13–15px controls, circular avatars |
| Touch | Principal controls have at least 44px hit areas |

Tailwind `primary`, `lavender`, and legacy `blue`/`indigo`/`sky`/`cyan` utility palettes share the same lavender ramp, including hover, focus, gradient and portalled-dialog styles. Use pale shades for surfaces and deeper lavender for text and filled controls. Success, warning and error colours retain their meanings.

Public acquisition screens reuse `PawppyBrand`, `PublicButton`, `AuthField` and `PublicNotice` from `src/components/UI/PublicUI.jsx`. They use the same color tokens as the signed-in app. Public typography and layouts are scoped to `.public-surface`; the handoff’s optional modules are not presented as working features.

Use `PageHeader`, `ActionRow`, `PetAvatar`, `EmptyState`, `PageLoading` and `Sheet` from `src/components/UI/AppUI.jsx`. Prefer these patterns to new one-off cards and inline colour values.

## Interaction rules

- Keep the user's next action clear; put maintenance and infrequent actions in secondary positions.
- Give every navigation destination a text label or accessible name. Phone tabs use monochrome icons and a profile circle; desktop navigation retains visible labels. Show the active destination with `aria-current`.
- Use native dialogs for modal isolation. The shared sheet manages Tab traversal, Escape, scroll locking and focus restoration. An explicit initial-focus marker supports search.
- Preserve safe-area padding on phones. Keep the tab bar clear of the software keyboard when the visual viewport reports it.
- Respect reduced motion. Route transitions use opacity so they do not change the positioning of child overlays.
- Retain truthful empty, loading, error, pending and completed states. Do not invent progress or imply absent records mean absent care.
- UI preferences must not silently change notification delivery, privacy, permissions or saved care data.

## Review and validation

Visual previews in `design-review/` use synthetic local emulator data, with an existing Pawppy image as a sample pet photo. They are not production account screenshots.

Browser coverage includes saved routines and corrections, midnight/noon entry, reminder settings, caregiver revocation, Copilot consent, persistent navigation, 320px layouts, modal focus, draft retention and confirmation before access removal. PWA lifecycle tests remain separate and use the production build.

The shared shell applies throughout the app. Manage Pets now uses the same page header, pet cards, loading and empty states, action rows, and responsive spacing as Today and Care. Desktop and mobile use the same management screen. Pet editing, vaccination editing, community availability, discovery, onboarding, and profile navigation retain their existing handlers. Deleting from Manage Pets requires confirmation.

`src/styles/feature-theme.css` maps the existing feature utility classes to shared tokens for neutral surfaces, accent colours, headings, borders, shadows, focus rings, and content widths. Its route boundary excludes the public landing and login layouts. Portalled pet, vaccination, and health editors carry the same theme boundary. Semantic status colours and specialised feature layouts remain intact. Pet profile headers and feed controls use the shared tokens directly; migrate other legacy utility classes to shared components as those screens evolve. Physical-device keyboard, accessibility and long-session checks remain necessary before claiming native-app parity.

Design references: [Apple layout guidance](https://developer.apple.com/design/human-interface-guidelines/layout) and [tab-bar guidance](https://developer.apple.com/design/human-interface-guidelines/tab-bars). This remains a web app, with interaction patterns informed by native mobile conventions.

## Discovery-first home (December 2026)

Home now introduces Pawppy as nearby care, pet connections and everyday care. The stable Home tab keeps `/today` links compatible. Compact search appears before the daily care workspace. Nearby walkers, hospitals, groomers and public pet profiles follow the daily widgets, and a manual search brings its results into view. Three sections then introduce care tools, community and activities. Shared family plans retain their focused care view.

`DiscoveryHome.css` owns the home and discovery layouts: warm canvas, lavender identity, peach/sage/lilac service surfaces, illustrated introduction, provider cards and public profile cards. Shared page headers extend the visual direction to existing feature pages. Existing photo assets are reused. No example providers are presented as real listings.

Nearby search uses Google listings. Home requests browser location permission after the launch splash, once per session if permission has not been granted. Previously denied permission is respected; city entry and an explicit location retry remain available. Granted coordinates initialise search; a saved city can initialise search when location is unavailable. Pet discovery uses the existing public-profile API, excludes private and own profiles, and only computes approximate distance from public shared coordinates. The 25 km pet filter applies to loaded directory pages; more pages can be requested. A public profile without shared location is never presented as nearby. Provider ratings and opening state appear only when returned by Google. The app does not offer walker booking or establish provider verification.

The existing `npm run report:retention -- --input /path/to/productEvents.json` report now includes a seven-day `usage` summary. Counts distinguish feature visits from completed actions and successful service searches, include walker searches, and honour the existing measurement settings. The report needs a real event export or explicit Admin credentials to describe production usage. The subsequent read-only production audit is recorded in `design/pawppy-redesign/ENGAGEMENT_AUDIT.md`; only aggregate results are retained in the repository.

Browser coverage in `tests/browser/home-discovery.spec.js` uses local fixtures and checks home hierarchy, city searches, service intents, approximate pet filtering, error recovery, location denial, handoff to services, and 320/390/1280px widths. Screenshots are local fixture previews, not live listings.

## Daily return experience

The December 2026 redesign is informed by the anonymised Firebase baseline and primary research linked in `design/pawppy-redesign/ENGAGEMENT_AUDIT.md`. `src/styles/native-shell.css` owns the compact shared headings, grouped surfaces, floating mobile tab bar, browser-install help and shared touch patterns. `NativeExperience.css` scopes Home’s daily plan, confirmed completion ring, activity widget, weekly care dots and memory prompt. Phone layouts use a collapsed area editor to keep nearby search accessible while making room for daily actions.

`DailyMoment` uses the existing species-specific catalog and ownership-checked `completePetActivity` callable. Completion is server confirmed and separate per pet and local date; absent activity history is not treated as a completion. The selected pet is remembered for the current browser session and cleared if its record becomes unavailable. Activity prompts can be changed or dismissed, notifications remain optional, and weekly progress never labels an unrecorded day as missed care.

Use `npm run report:engagement -- --project sweekar-af756` to read a fresh aggregate report. Home activity impressions, opens and completions are distinct events. New event and screen allowlists need the updated database rules at deployment. No remote settings or records were changed as part of the audit.

Verification: 43 Chromium browser flow checks, 63 domain/unit checks, 16 database/callable emulator checks, automated WCAG A/AA scans, responsive checks from 320 to 1440px and production startup recovery on Android Chromium and iPhone WebKit. These are browser/emulator checks, not a claim of physical-device or native-app parity.

## Shared page introductions

`PageHeader` in `src/components/UI/AppUI.jsx` now owns the Care-approved introduction layout for standard app pages. `PageHeader.css` styles an icon and eyebrow row, a wrapping title/action row, a separate full-width description and optional shortcut/content area. Descriptions never share a flex row with actions. Long titles and actions wrap without pushing the description into a narrow column. Care uses this component rather than a separate stylesheet.

Use `icon`, `eyebrow`, `title`, `description` and `action` for page context, and `children` for any contextual shortcuts. The same pattern is used by account, care, discovery, community, learning, services, commerce, seller/admin and information pages. Keep product or pet photos and status content in their existing sections. Header controls retain their original handlers. The responsive browser sweep checks shared-header text alignment, description width and separation from actions at 320–1440px.

## Service results, navigation and shared-story recovery

`ServiceResultCard` now renders both Home/Discover providers and the complete services search. Results use two balanced columns at every supported viewport width. Each compact card is square, with a photo/category preview, a two-line provider name, rating and opening status. The whole tile opens full details, including the address and review information. Tile widths are capped by a 640px two-column grid; square sizing and row separation are checked at 320/390/768/1280px. Listing data is only shown when returned by the provider.

The phone tab bar follows the supplied reference: an inset floating pill, fully rounded translucent surface, circular active destination and a circular centre destination. Existing monochrome icons and colours remain. It compacts when scrolling toward the top and expands when scrolling down, reaching the top, changing routes or using keyboard focus. All five destinations remain available, with at least 44px controls, accessible names, safe-area spacing and reduced-motion support. Shrinking the fixed bar does not move page content.

A read-only production log check on 1 December 2026 found repeated `listPublicPets` memory-limit failures at its 256 MiB limit, with reported use around 273–281 MiB. The old handler downloaded the entire `userPets` tree. `publicDirectoryPage` now pages through the ownership index, projects only public fields, skips private profiles early, rechecks sharing settings and bounds concurrency. Oversized legacy inline profile images are omitted from directory payloads; normal image URLs remain supported. Public directory/profile handlers have 512 MB runtime headroom. Deployment must include `listPublicPets`, `getPublicPetProfile`, the related interaction changes and the `petOwners` value index in database rules. No production writes or deployment were performed during this fix.

Community keeps successful stories during partial failures, retries failed profiles, follows empty directory pages within a bounded budget and separates private-memory errors from public-feed errors. Legacy malformed posts, comments and keyed likes are normalised. Post content retains DOM identity while typing, and unavailable clipboard access produces a message instead of an unhandled exception or a false copied confirmation.

Coverage includes two-column location-based results at 320/390/768/1280px, navigation collapse/expansion, directory failure/retry, partial failures, empty pages, malformed stories and comment focus. Server/domain tests cover indexed pagination, ownership, privacy, public-field projection and legacy records. Source logs were kept outside the repository and removed after analysis.


## Home location sheet, launch and AI access

Home provider results now live in a dismissible bottom sheet, with city entry, keyword search, category chips, loading/error states and two compact provider cards per row. Closing keeps results available through “See nearby results”; returning from a provider restores the open search. The native dialog traps focus, supports Escape and backdrop dismissal, and locks background scrolling. Home keeps neighbourhood entry points and public pet discovery visible outside the sheet.

The document launch shows the animated Pawppy mark with Care, Track and Communicate, then fades into the app. It runs once per document load, not on route changes. Reduced-motion settings remove animation and shorten the splash. Home waits for the splash before requesting location. Location is used for search, not written to the profile.

Phone navigation uses the supplied floating-pill reference with five evenly spaced monochrome destinations, circular active/centre treatments, a translucent white background and circular profile avatar. Scroll compaction and safe-area support remain. A persistent “Ask Pawppy AI” shortcut opens the existing Copilot and preserves the originating route for its back action; it stays out of authentication and the Copilot itself. Existing Copilot consent is unchanged.

Validation for this update: 67 domain/unit tests, 25 Chromium browser checks and seven focused WebKit checks passed, including automated WCAG A/AA scans. Additional WebKit checks cover returning to Home after denying location and reusing a successful grant when the Permissions API is unavailable. Production build passed. Browser provider results use local fixtures; production was not deployed.

Production release on 1 December 2026: https://pawppy.in, build `mx3q0gmt`, deployment `6b0ddcfa7422e930b28121a1`. The frontend, three public/community function fixes and reviewed database rules are deployed. Live Chrome/WebKit mobile smoke checks, release/asset checks and callable boundary checks passed. Earlier “not deployed” notes describe the implementation stage; see RELEASE_CHECKLIST.md for this release and protected rollback evidence.

Reference refinement on 1 December 2026: the floating tab bar shrinks in both width and height when scrolling toward the top and returns to normal when scrolling down. Navigation stays available with at least 44px targets. The AI shortcut sits above the expanded pill. Service cards now use two compact columns in both Home’s drawer and the complete results page. Three focused Chromium checks, five WebKit checks (including WCAG A/AA scans) and the production build passed.

The reference refinement is deployed at https://pawppy.in as build `mx3qd60n` (deployment `6b0ddf5709e549bef8fadafe`). Live mobile Chrome/WebKit smoke checks and published JavaScript/CSS byte comparisons passed. This supersedes the earlier edge-to-edge/single-column layout.

Square-card refinement: result tiles have a 1:1 width-based ratio spacer for stable row sizing, including in WebKit. Full-card hit targets keep the reduced tiles easy to open; non-interactive article tiles expose a labelled details button described by their provider heading.

Square tiles are deployed at https://pawppy.in as build `mx3qrol6` (deployment `6b0de1e8b469dcadf994b613`), with the completed source pushed to `main`. Live asset and mobile Chrome/WebKit smoke checks passed.
