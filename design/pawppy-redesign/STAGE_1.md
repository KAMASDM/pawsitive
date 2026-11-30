> Historical Stage 1 checkpoint. See [IMPLEMENTATION.md](IMPLEMENTATION.md) for the completed stages and current validation/release status.

# Stage 1: foundations, landing and authentication

Stage 1 follows the supplied handoff after the repository audit in `AUDIT.md`.
The redesign is implemented locally; production has not been redeployed.

## Result

- One shared light palette: lavender primary, coral accent, off-white canvas,
  accessible text, reusable spacing/radius foundations and platform typography.
- New responsive landing with a clear signup action, real supported benefits,
  existing optimized artwork, the working sample-care demo, setup steps and FAQs.
- Consistent sign-in/signup, password visibility, loading/error feedback, offline
  input retention, readable verification/resend and persistent reset confirmation.
- Existing email/Google auth, password minimum, protected destinations, user
  profiles and registration conversion IDs preserved. Google profile creation
  completes before navigating, avoiding the previous auth-listener race.
- Campaign parameters flow through signup links and auth mode changes without
  adding tracking requests or persistent attribution storage.
- Terms, Privacy, Cookies and Contact work without an account. Signup legal links
  open separately so entered form values remain in place.

## Routes and source files

| Files | Purpose |
| --- | --- |
| `src/styles/app-system.css` | Shared colors, radius/spacing tokens and shell colors |
| `src/components/UI/PublicUI.jsx`, `PublicUI.css` | Brand, buttons, labelled auth fields and status/error feedback |
| `src/components/Landing/Landing.jsx`, `Landing.css` | Public landing at `/` |
| `src/components/Login/Login.jsx`, `Login.css` | `/login`, signup, verification and reset states |
| `src/components/Login/authNavigation.mjs` | Campaign query propagation, safe return destinations and readable auth errors |
| `src/App.js` | Public legal/support routes; existing private guards preserved |
| `src/components/Header/Header.jsx` | Guest header on legal/support pages |
| `index.html`, `vite.config.js` | Matching startup canvas and PWA theme/background |
| `tests/browser/acquisition.spec.js` | Auth, conversion, legal, attribution and responsive coverage |
| `tests/pwa/chunks.spec.cjs`, `startup.spec.cjs`, `update.spec.cjs` | Existing recovery assertions updated for the new headings |
| `DESIGN_SYSTEM.md`, `LANDING_DESIGN.md` | Current foundations and acquisition documentation |
| `design/pawppy-redesign/` | Audit, original handoff references and real app previews |

Direct route changes: `/`, `/login`, `/contact-us`, `/privacy-policy`,
`/terms-and-conditions`, `/cookie-policy`. Shared palette changes also reach
existing signed-in screens through their current tokens. Navigation destinations,
Firebase configuration, backend contracts, IDs and database rules are unchanged.
Existing advertising implementation changes from the earlier task are preserved.

## Preview

Actual app captures, without production account data:

- [Mobile landing](previews/landing-390.png)
- [Desktop landing](previews/landing-1440.png)
- [Mobile signup](previews/signup-390.png)
- [Desktop signup](previews/signup-1440.png)

Run `npm run dev` and visit `/` or `/login?signup=1` to review interactively.
Normal local development uses the existing Firebase configuration. The browser
suite explicitly uses only the demo Firebase Auth/Database emulators for data.
The Google popup test also loads Google's static iframe SDK; real account and
profile requests remain local to the emulators.

## Validation

| Check | Result |
| --- | --- |
| `npm run build` | Passed, including final safe-area CSS changes |
| `npm test` | 42/42 passed |
| `npm run test:browser` | 34/34 passed, including the eight new acquisition tests |
| Acquisition suite after strengthening popup request isolation | 8/8 passed |
| Acquisition checks with `--browser=webkit` | 5/5 passed |
| `npx playwright test --config playwright.pwa.config.cjs` | 40/42 passed; see details below |
| Safe redirect/campaign helper checks | Passed, including external and malformed return destinations |
| `git diff --check` | Passed |
| Server key scan of final build | Conversions API key absent |

Responsive captures cover 320, 375, 390, 430, 768, 1024 and 1440px in both
Chromium and WebKit. Tests use reduced motion. The broader browser suite covers
saved care, caregiver access, notification preferences, pet editing/deletion,
Copilot consent, import/sharing, routine times, search and navigation.

PWA details: all 14 desktop Chrome and 14 Android Chrome cases passed. Two
iPhone/WebKit cases failed on the first full run. Missing-route recovery after a
failed dynamic import also failed on the original `HEAD` code in an isolated
baseline build, confirming that it predates this redesign. Traces show WebKit
reusing the failed module after reload without a fresh chunk request. Track a
dedicated recovery fix before claiming complete Safari PWA reliability.

The release-announcement/readiness check passed three isolated repetitions and
passed on the baseline build; its initial failure remains an intermittent test
or startup-timing issue. PWA update/recovery application code was not changed.
The PWA assertions were updated only for the new landing/auth headings.

Logs for this run are in `/tmp/pawppy-redesign-browser-final.log`,
`/tmp/pawppy-redesign-acquisition-final.log`, `/tmp/pawppy-redesign-webkit.log`,
`/tmp/pawppy-redesign-pwa.log`, `/tmp/pawppy-redesign-pwa-recheck.log`,
`/tmp/pawppy-baseline-pwa.log` and `/tmp/pawppy-redesign-build-release.log`.

## Remaining scope

Physical iPhone/Android keyboard, accessibility zoom and installed-app usability
still need real-device review. Production OAuth and inbox email delivery are not
validated by emulator tests. Full performance/a11y profiling belongs to Stage 6.
The existing build warns about large chunks and old Browserslist data; this
stage does not change dependency versions.

Next: Stage 2 first-run activation, with optional preferences, pet setup/skip
paths and a completion state backed by real saved steps. Keep the current care
service and pet IDs. Booking, standalone social feeds, formal adoption
applications and meetup registration remain proposals until backend support and
scope are established. No migration is required for Stage 1.
