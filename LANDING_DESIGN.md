# Pawppy landing design

The landing page presents Pawppy as a Pet Parent Operating System through daily routines, organised records, and shared care. Its visual direction follows the supplied UI/UX handoff: lavender/purple, light off-white surfaces, coral decoration, rounded cards, system sans-serif typography and the existing optimized pet portrait. Colors come from the shared app tokens.

The interactive sample supports completing and undoing tasks, filtering pets, and resetting the demo. It uses fictional pets and does not save care. The page includes a clear Create free account action, an Explore anchor, three truthful feature summaries, setup steps and accessible FAQ accordions. Campaign query parameters are carried into the signup URL without adding tracking requests or persistent storage. Terms, Privacy, Cookies and Contact are accessible before signing in. Motion respects `prefers-reduced-motion`; the stylesheet is scoped to the landing page.

Implementation: `src/components/Landing/Landing.jsx` and `Landing.css`.

## Hero image

- Mode: built-in imagegen, single new image.
- Saved project asset: `src/assets/landing/pawppy-companions-v2.webp`.
- Delivery: imported through Vite so the build includes the image and generates a content-hashed URL for cache invalidation.
- Resolution: 1254 × 1254; approximately 121 KB, converted from the generated PNG to WebP for delivery.
- The portrait is generated artwork, not a customer photograph. Interface decorations are implemented in React/CSS.

Exact generation prompt:

> Use case: photorealistic-natural. Asset type: premium pet-care website hero portrait, square image. Create an elegant editorial studio photograph of a joyful golden retriever and a small cream-and-ginger cat sitting closely together. The golden retriever sits behind and slightly left, chest and face visible; the cat sits upright in front on the right. Both look toward the camera, calm and charming, naturally proportioned. Warm golden fur, beautifully detailed whiskers, a simple muted plum fabric collar on the dog. Seamless warm light beige studio backdrop and floor, soft sunlight from upper left, gentle grounded shadows, subtle film-like texture, restrained luxury pet-lifestyle campaign aesthetic. Animals fill the central 75% of the square, ears and heads fully visible with breathing room above, paws visible near the bottom. No people, no lettering, no logo, no watermark, no UI elements, no props, no cartoon or plastic appearance.

## Verification

Responsive review covers 320, 375, 390, 430, 768, 1024 and 1440 pixel widths, plus reduced motion. Actual development-app screenshots are saved in `design/pawppy-redesign/previews/`. Acquisition tests in `tests/browser/acquisition.spec.js` cover registration, verification, password reset, Google popup signup, protected redirects, offline input retention and public legal access. Existing browser tests cover landing navigation, the sample care interaction, and authenticated Today/shared-care regressions. Production build and browser test results are reported separately when run.

This visual redesign does not introduce an AI runtime or guarantee retention improvements. Evaluate signup conversion and repeat care use after release.
