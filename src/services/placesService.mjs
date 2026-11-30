// Bound external callbacks so a dropped mobile connection never leaves a spinner forever.
export function placesRequest(run, { signal, timeout = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', aborted);
      error ? reject(error) : resolve(value);
    };
    const aborted = () => finish(new DOMException('Search cancelled', 'AbortError'));
    const timer = setTimeout(() => finish(new Error('The provider search timed out. Please try again or search in Google Maps.')), timeout);
    signal?.addEventListener('abort', aborted, { once: true });
    if (signal?.aborted) { aborted(); return; }
    try { run((value, status) => {
      if (status === 'OK' || status === 'ZERO_RESULTS') finish(null, value);
      else finish(new Error('The provider search is unavailable right now. Please try again or search in Google Maps.'));
    }); } catch (error) { finish(error); }
  });
}

export function waitForMaps({ signal, places = true, timeout = 15000 } = {}) {
  return new Promise((resolve, reject) => {
    let poll;
    const finish = error => {
      clearInterval(poll);
      clearTimeout(timer);
      signal?.removeEventListener('abort', aborted);
      error ? reject(error) : resolve(window.google);
    };
    const aborted = () => finish(new DOMException('Search cancelled', 'AbortError'));
    const timer = setTimeout(() => finish(new Error('Maps could not load. Check your connection, or open a search in Google Maps below.')), timeout);
    const check = () => { if (typeof window.google?.maps?.Map === 'function' && (!places || typeof window.google.maps.places?.PlacesService === 'function')) finish(); };
    signal?.addEventListener('abort', aborted, { once: true });
    if (signal?.aborted) { aborted(); return; }
    if (typeof window.google?.maps?.Map !== 'function') window.dispatchEvent?.(new Event('pawppy:retry-maps'));
    poll = setInterval(check, 100);
    check();
  });
}

// History state must contain plain values; Places objects contain methods that cannot be cloned.
export function searchPlace(place) {
  const location = place.geometry?.location;
  let photoUrl = '';
  try { photoUrl = place.photos?.[0]?.getUrl({ maxWidth: 500 }) || ''; } catch { /* Photos are optional. */ }
  return {
    place_id: place.place_id, name: place.name || 'Place',
    formatted_address: place.formatted_address || place.vicinity || '',
    rating: place.rating ?? null, user_ratings_total: place.user_ratings_total ?? null,
    opening_hours: typeof place.opening_hours?.open_now === 'boolean' ? { open_now: place.opening_hours.open_now } : null,
    geometry: location ? { location: { lat: typeof location.lat === 'function' ? location.lat() : location.lat, lng: typeof location.lng === 'function' ? location.lng() : location.lng } } : null,
    photoUrl,
  };
}
