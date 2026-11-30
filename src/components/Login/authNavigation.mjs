// Carry campaign context through in-app auth links without adding tracking
// requests or persisting identifiers. Keep opaque click references unchanged.
export function authUrl(search = '', signup = false) {
  const params = new URLSearchParams(search);
  const result = new URLSearchParams();
  for (const key of ['next', 'source', 'oppref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    const value = params.get(key);
    if (value) result.set(key, value);
  }
  if (signup) result.set('signup', '1');
  return `/login${result.size ? `?${result}` : ''}`;
}

export function authDestination(search, origin) {
  const next = new URLSearchParams(search).get('next');
  if (next?.startsWith('/')) {
    try {
      const url = new URL(next, origin);
      if (url.origin === origin && !['/', '/login'].includes(url.pathname)) return url.pathname + url.search + url.hash;
    } catch { /* Invalid return URLs fall back to Today. */ }
  }
  return '/today';
}

export function authErrorMessage(error) {
  const messages = {
    'auth/invalid-credential': 'That email and password don’t match. Try again or reset your password.',
    'auth/network-request-failed': 'We couldn’t connect. Check your connection and try again.',
    'auth/too-many-requests': 'There have been a few too many attempts. Please wait a little and try again.',
    'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow popups for Pawppy, then try again.',
    'auth/popup-closed-by-user': 'The Google sign-in window closed before finishing. You can try again or use email.',
    'auth/cancelled-popup-request': 'Please finish signing in in the Google window, or try again.',
    'auth/account-exists-with-different-credential': 'An account already uses this email. Sign in with your original method.',
    'auth/user-disabled': 'This account is unavailable. Please contact Pawppy support for help.',
  };
  return messages[error?.code] || 'We couldn’t finish that. Please try again in a moment.';
}
