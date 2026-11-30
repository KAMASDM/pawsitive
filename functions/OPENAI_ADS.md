# Registration conversions

`onRegistrationConversion` sends `registration_completed` from Firebase Auth's
account creation trigger for email and Google registrations. Returning sign-ins
do not fire the trigger. It runs independently of `onUserCreate` so tracking
failures cannot interrupt role and profile setup.

The request uses Pixel ID `Xys7HbvNkEhB8txNwFYdqb`, the account's original creation
timestamp, and `https://pawppy.in/login` as the source URL. The event ID is
`registration_<Firebase UID>`, matching the browser pixel call in `Login.jsx`.
Retries reuse that ID and timestamp for deduplication. Events older than seven
days expire rather than being given an incorrect new conversion time.

## Configure and deploy

From the repository root, store the Conversions API key from OpenAI Ads Manager
in Firebase Secret Manager using the interactive prompt:

```sh
firebase functions:secrets:set OPENAI_ADS_CONVERSIONS_API_KEY
firebase deploy --only functions:onRegistrationConversion
```

Use a Conversions API key for the ad account owning this pixel. Never put it in
the browser bundle, a `VITE_` variable, or committed files. Set the secret before
deploying. Deploy the updated frontend too so browser and server events share
the event ID. Existing users are not backfilled.

The trigger retries failed requests, including timeouts and HTTP errors. Firebase
emulator registrations do not send live conversions. No live request has been
verified until a key is configured and the trigger is deployed.

This minimal request sends the supplied event fields only. It does not forward
browser attribution references (`oppref` or `__obref`) or customer matching data;
independent server attribution may therefore be limited when the browser event
is unavailable. Verify receipt and matching in Ads Manager after deployment.

Reference: https://developers.openai.com/ads/conversions-api
