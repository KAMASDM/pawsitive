import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { httpsCallable } from 'firebase/functions';
import { ArrowRight, Dog, HeartPulse, MapPin, Navigation, PawPrint, Scissors, Search } from 'lucide-react';
import { auth, functions } from '../../firebase';
import { placesRequest, searchPlace, waitForMaps } from '../../services/placesService.mjs';
import { trackProductEvent } from '../../services/productAnalytics';
import { PetAvatar, Sheet } from '../UI/AppUI';
import { FilterChips } from '../UI/FeatureUI';
import ServiceResultCard from '../Resources/ServiceResultCard';
import './DiscoveryHome.css';
const MapsBootstrap = lazy(() => import('../Resources/MapsBootstrap'));
const services = [
  { id: 'walker', title: 'A walking buddy, close by', label: 'Pet walkers', term: 'dog walkers', icon: Dog, tone: 'peach', description: 'Find a little help with their daily adventures.' },
  { id: 'vet', title: 'Care around the corner', label: 'Pet hospitals', term: 'veterinary hospitals', icon: HeartPulse, tone: 'sage', description: 'Explore local hospitals and veterinary clinics.' },
  { id: 'grooming', title: 'Fresh looks. Happy tails.', label: 'Groomers', term: 'pet grooming', icon: Scissors, tone: 'lilac', description: 'Make their next pamper day a little easier.' },
];
export function distanceKm(a, b) {
  const rad = value => value * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}
function SectionHeading({ kicker, title, description, to, state }) {
  return <div className="discovery-section-heading"><div><p className="discovery-kicker">{kicker}</p><h2>{title}</h2><p>{description}</p></div><Link to={to} state={state} className="app-text-button">View all <ArrowRight size={16} aria-hidden="true" /></Link></div>;
}
// The automatic nearby search runs once per day and sign-in. Its results are kept
// here so returning to the page reuses them instead of calling Maps again.
const dailyStamp = () => `${new Date().toDateString()}|${auth.currentUser?.metadata?.lastSignInTime || ''}`;
const dailyKey = () => `pawppy:nearby-daily:${auth.currentUser?.uid}`;
function readDailySearch() {
  try {
    const saved = JSON.parse(localStorage.getItem(dailyKey()) || 'null');
    return saved?.stamp === dailyStamp() && saved.search?.area ? saved.search : {};
  } catch { return {}; }
}
function saveDailySearch(search) {
  try { localStorage.setItem(dailyKey(), JSON.stringify({ stamp: dailyStamp(), search })); } catch { /* Optional cache. */ }
}
export default function NearbyDiscovery({ user = {}, expanded = false, children, homeMode = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const restored = useRef(location.state?.nearbySearch?.uid === auth.currentUser?.uid ? location.state.nearbySearch : readDailySearch()).current;
  const savedCity = user.onboarding?.city || user.city || '';
  const [city, setCity] = useState(restored.city ?? savedCity);
  const [keyword, setKeyword] = useState(restored.keyword ?? '');
  const [category, setCategory] = useState(new URLSearchParams(location.search).get('view') === 'pets' ? 'pets' : restored.category ?? 'all');
  const [origin, setOrigin] = useState(restored.origin ?? null);
  const [coordinates, setCoordinates] = useState(restored.coordinates ?? null);
  const [area, setArea] = useState(restored.area ?? '');
  const [results, setResults] = useState(restored.results ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mapsNeeded, setMapsNeeded] = useState(false);
  const [areaEditor, setAreaEditor] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(Boolean(restored.resultsOpen));
  const [autoLocationResolved, setAutoLocationResolved] = useState(!homeMode);
  const locateRef = useRef(null);
  const autoRequested = useRef(false);
  const keywordRef = useRef(keyword); keywordRef.current = keyword;
  const [petState, setPetState] = useState({ pets: [], loading: true, error: '', cursor: null });
  const active = useRef(null);
  const edited = useRef(Boolean(restored.city || restored.coordinates));
  const initialized = useRef(Boolean(restored.area));
  const mounted = useRef(true);
  useEffect(() => { if (new URLSearchParams(location.search).get('view') === 'pets') { setCategory('pets'); setKeyword(''); } }, [location.search]);
  useEffect(() => {
    navigate(location.pathname + location.search + location.hash, { replace: true, state: { ...location.state, nearbySearch: { uid: auth.currentUser?.uid, city, keyword, category, origin, coordinates, area, results, resultsOpen } } });
  }, [city, keyword, category, origin, coordinates, area, results, resultsOpen, navigate, location.pathname, location.search, location.hash]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; active.current?.abort(); }; }, []);
  const loadPets = useCallback(async (cursor = null) => {
    setPetState(previous => ({ ...previous, loading: true, error: '' }));
    try {
      const { data } = await httpsCallable(functions, 'listPublicPets')({ cursor });
      const pets = Object.entries(data.pets || {}).flatMap(([owner, entries]) => owner === auth.currentUser?.uid ? [] : Object.entries(entries).filter(([, pet]) => pet.privacy?.isPrivate !== true).map(([id, pet]) => ({ ...pet, id, userId: owner })));
      if (mounted.current) setPetState(previous => ({ pets: cursor ? [...new Map([...previous.pets, ...pets].map(pet => [`${pet.userId}:${pet.id}`, pet])).values()] : pets, loading: false, error: '', cursor: data.nextCursor }));
    } catch { if (mounted.current) setPetState(previous => ({ ...previous, loading: false, error: 'Pet profiles couldn’t load. Please try again.' })); }
  }, []);
  useEffect(() => { loadPets(); }, [loadPets]);
  const search = useCallback(async (coordinates, searchCity, term = '') => {
    const intent = /\b(walkers?|walking)\b/i.test(term) ? 'walker' : /\b(vets?|veterinary|hospitals?|clinics?)\b/i.test(term) ? 'vet' : /\b(groomers?|grooming)\b/i.test(term) ? 'grooming' : null;
    if (intent) { setCategory(intent); term = ''; }
    active.current?.abort();
    if (!coordinates && !searchCity.trim()) { setError('Add your city or use your location to find nearby services.'); setBusy(false); return; }
    initialized.current = true;
    if (homeMode) setResultsOpen(true);
    const controller = new AbortController(); active.current = controller;
    setMapsNeeded(true); setBusy(true); setError(''); setResults({}); setOrigin(null); setArea('');
    try {
      const google = await waitForMaps({ signal: controller.signal });
      let centre = coordinates;
      if (!centre) {
        const locations = await placesRequest(done => new google.maps.Geocoder().geocode({ address: searchCity.trim() }, done), { signal: controller.signal });
        if (!locations?.length) throw new Error('We couldn’t find that area. Try a city and country.');
        const point = locations[0].geometry.location;
        centre = { lat: point.lat(), lng: point.lng() };
      }
      if (controller.signal.aborted) return;
      setOrigin(centre); setArea(coordinates ? 'your location' : searchCity.trim());
      const provider = new google.maps.places.PlacesService(document.createElement('div'));
      const responses = await Promise.allSettled(services.map(service => placesRequest(done => provider.textSearch({ query: `${term.trim()} ${service.term}${coordinates ? '' : ` in ${searchCity.trim()}`}`.trim(), location: centre, radius: 10000 }, done), { signal: controller.signal })));
      if (controller.signal.aborted) return;
      const found = Object.fromEntries(responses.map((response, index) => [services[index].id, response.status === 'fulfilled' ? { places: (response.value || []).filter(place => place.place_id).map(searchPlace).filter(place => !place.geometry?.location || distanceKm(centre, place.geometry.location) <= 25) } : { error: true, places: [] }]));
      setResults(found);
      if (!term.trim() && responses.some(response => response.status === 'fulfilled')) saveDailySearch({ city: coordinates ? '' : searchCity.trim(), origin: centre, coordinates: coordinates || null, area: coordinates ? 'your location' : searchCity.trim(), results: found });
      services.forEach((service, index) => { if (responses[index].status === 'fulfilled') trackProductEvent(`service_${service.id}_searched`, 'services'); });
    } catch (err) { if (!controller.signal.aborted) setError(err.message || 'Nearby search is unavailable. Please try again.'); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  }, [homeMode]);
  useEffect(() => {
    if ((!homeMode || autoLocationResolved) && savedCity && !initialized.current && !edited.current) { initialized.current = true; setCity(savedCity); search(null, savedCity); }
  }, [savedCity, search, homeMode, autoLocationResolved]);
  const locate = (automatic = false) => {
    if (!automatic) { edited.current = true; if (homeMode) setResultsOpen(true); }
    active.current?.abort();
    if (!navigator.geolocation) { setError('Location isn’t available here. Enter your city instead.'); setAreaEditor(true); setAutoLocationResolved(true); setBusy(false); return; }
    const controller = new AbortController(); active.current = controller;
    setBusy(true); setError('');
    navigator.geolocation.getCurrentPosition(position => {
      if (controller.signal.aborted) return;
      const point = { lat: position.coords.latitude, lng: position.coords.longitude };
      initialized.current = true; setAutoLocationResolved(true); setCoordinates(point); setCity(''); setAreaEditor(false);
      try { sessionStorage.setItem(`pawppy:location-attempt:${auth.currentUser?.uid}`, 'granted'); } catch { /* Optional session preference. */ }
      search(point, '', keywordRef.current);
    }, () => {
      if (controller.signal.aborted) return;
      setBusy(false); setAutoLocationResolved(true); setAreaEditor(true);
      setError('Your location couldn’t be accessed. You can still search by city.');
      try { sessionStorage.setItem(`pawppy:location-attempt:${auth.currentUser?.uid}`, 'unavailable'); } catch { /* Optional preference. */ }
    }, { timeout: 10000, maximumAge: 60000 });
  };
  locateRef.current = locate;
  useEffect(() => {
    if (!homeMode) return;
    let cancelled = false;
    let timer;
    const begin = () => { timer = setTimeout(async () => {
      if (autoRequested.current || cancelled) return;
      if (restored.origin || restored.city) { setAutoLocationResolved(true); return; }
      let permission;
      try { permission = (await navigator.permissions?.query({ name: 'geolocation' }))?.state; } catch { /* Some browsers expose geolocation without Permissions API support. */ }
      if (cancelled) return;
      if (edited.current) { setAutoLocationResolved(true); return; }
      let attempted;
      try { attempted = sessionStorage.getItem(`pawppy:location-attempt:${auth.currentUser?.uid}`); } catch { /* Browsing can continue without storage. */ }
      if (permission === 'denied' || (attempted && attempted !== 'granted' && permission !== 'granted')) { setAutoLocationResolved(true); return; }
      autoRequested.current = true;
      try { sessionStorage.setItem(`pawppy:location-attempt:${auth.currentUser?.uid}`, 'requested'); } catch { /* Optional marker. */ }
      locateRef.current(true);
    }, 0); };
    if (document.documentElement.dataset.pawppyLaunching === 'true') window.addEventListener('pawppy:launch-ready', begin, { once: true });
    else begin();
    return () => { cancelled = true; clearTimeout(timer); window.removeEventListener('pawppy:launch-ready', begin); };
  }, [homeMode, restored]);
  const changeCity = value => { edited.current = true; active.current?.abort(); setBusy(false); setCoordinates(null); setCity(value); setError(''); };
  const submitSearch = event => {
    event.preventDefault();
    if (homeMode) setResultsOpen(true);
    if (!coordinates && !city.trim()) { setAreaEditor(true); setError('Choose a city or use your location to find services.'); return; }
    edited.current = true; search(coordinates, city, keyword);
  };
  const petMatches = petState.pets.filter(pet => `${pet.name} ${pet.breed} ${pet.type}`.toLowerCase().includes(keyword.trim().toLowerCase())).map(pet => ({ ...pet, distance: origin && Number.isFinite(pet.location?.latitude) && Number.isFinite(pet.location?.longitude) ? distanceKm(origin, { lat: pet.location.latitude, lng: pet.location.longitude }) : null })).filter(pet => !origin || (pet.distance !== null && pet.distance <= 25)).sort((a,b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  const petSection = (<section className="discovery-section" id="neighbourhood-pets">
      <SectionHeading kicker="Your pet’s next hello" title={origin ? 'Little neighbours. Big friendships.' : 'Meet the Pawppy pack'} description={origin ? 'Public profiles within about 25 km of your search area. Locations are approximate.' : 'A world of wagging tails and curious whiskers. Choose your location to find nearby pets.'} to="/discover?view=pets" state={{ nearbySearch: { uid: auth.currentUser?.uid, city, keyword: '', category: 'pets', origin, coordinates, area, results, resultsOpen } }} />
      {petState.loading && !petState.pets.length ? <p role="status" className="app-caption">Loading public pet profiles…</p> : petState.error ? <div className="app-notice app-notice-error" role="alert">{petState.error}<button className="app-text-button" onClick={() => loadPets(petState.cursor)}>Try again</button></div> : petMatches.length ? <div className="discovery-pet-grid">{petMatches.slice(0, expanded ? 12 : 4).map(pet => <Link key={`${pet.userId}:${pet.id}`} to={pet.slug ? `/pet/${encodeURIComponent(pet.slug)}` : `/pet-detail/${encodeURIComponent(pet.id)}`}  state={{ pet }} className="discovery-pet-card"><PetAvatar pet={pet} /><div><h3>{pet.name}</h3><p>{[pet.type, pet.breed].filter(Boolean).join(' · ')}</p><small>{pet.distance === null ? 'Public profile' : `About ${pet.distance.toFixed(1)} km away`}</small></div><ArrowRight size={17} aria-hidden="true" /></Link>)}</div> : <div className="discovery-invitation"><span className="discovery-invitation-icon"><PawPrint size={30} /></span><div><h3>{origin ? 'Your local pack is still growing' : 'The next hello is on its way'}</h3><p>{origin ? 'No matching nearby profiles in the loaded results. Only pets whose parents share their location appear here.' : 'No matching public profiles yet. Try another search or share a memory in the community.'}</p></div><Link className="app-text-button" to="/community">Community <ArrowRight size={17} /></Link></div>}
      {petState.cursor && <button className="app-text-button" disabled={petState.loading} onClick={() => loadPets(petState.cursor)}>{petState.loading ? 'Loading…' : 'Search more public profiles'}</button>}
    </section>);
  const resultsBody = <>
    {homeMode && <form className={`nearby-drawer-search ${coordinates && !areaEditor ? 'is-located' : ''}`} onSubmit={submitSearch}>
      <label className="app-field">Looking for<input className="app-input" type="search" value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="Vets, walkers, grooming…" aria-label="Search services in results" /></label>
      {(!coordinates || areaEditor) && <label className="app-field">City or area<input className="app-input" value={city} onChange={event => changeCity(event.target.value)} placeholder={coordinates ? 'Using your current location' : 'Enter a city or neighbourhood'} aria-label="City or area" autoComplete="address-level2" /></label>}
      <div><button className="app-button" disabled={busy}><Search size={17} />{busy ? 'Searching…' : 'Find nearby'}</button>{(!coordinates || areaEditor) && <button type="button" className="app-text-button" disabled={busy} onClick={() => locate(false)}><Navigation size={15} />Use my location</button>}</div>
      {coordinates && !areaEditor && <p className="nearby-drawer-location"><span><MapPin size={14} aria-hidden="true" /> Using your location</span><button type="button" className="app-text-button" onClick={() => setAreaEditor(true)}>Change area</button></p>}
    </form>}
    {error && <p className="app-notice app-notice-error" role="alert">{error}</p>}
    {!homeMode && <div className="native-nearby-heading"><span className="native-eyebrow">Your neighbourhood, a little closer</span><h2>Good things around you</h2></div>}
    <FilterChips label="Explore nearby" value={category} onChange={setCategory} options={[{ value: 'all', label: 'Explore all' }, ...services.map(service => ({ value: service.id, label: service.label })), { value: 'pets', label: 'Pet profiles' }]} />
    {services.filter(service => category === 'all' || category === service.id).map(({ id, title, label, description, icon: Icon, tone }) => <section className={`discovery-section discovery-${tone}`} key={id}>
      <SectionHeading kicker={label} title={title} description={description} to={`/resource?service=${id}${city ? `&city=${encodeURIComponent(city)}` : ''}`} />
      {busy ? <div className="discovery-loading" role="status">Finding {label.toLowerCase()}…<div className="discovery-skeletons" aria-hidden="true"><span /><span /><span /></div></div> : results[id]?.places.length ? <div className="service-results">{results[id].places.slice(0, expanded ? 6 : 3).map(place => <ServiceResultCard key={place.place_id} place={place} category={label} icon={Icon} interactive onSelect={resource => navigate(`/resources/${encodeURIComponent(resource.place_id)}`, { state: { resource, searchPath: expanded ? '/discover' : '/today' } })} />)}</div> : <div className="discovery-invitation"><span className="discovery-invitation-icon"><Icon size={30} aria-hidden="true" /></span><div><h3>{results[id]?.error ? 'These listings couldn’t load' : results[id] ? 'No listings found in this search' : `Find ${label.toLowerCase()} in your neighbourhood`}</h3><p>{results[id] ? 'Try another area, or browse more providers.' : 'Enter your area above to see real local listings here.'}</p></div><Link className="app-text-button" to={`/resource?service=${id}${city ? `&city=${encodeURIComponent(city)}` : ''}`}>Explore <ArrowRight size={17} aria-hidden="true" /></Link></div>}
    </section>)}

    {(category === 'all' || category === 'pets') && petSection}
    <p className="discovery-attribution">Service listings from Google Maps. Confirm availability directly with the provider. Location is used for this search and isn’t saved to your profile.</p>
  </>;
  return <div className={`nearby-discovery ${homeMode ? 'native-home-discovery' : ''}`}>
    {mapsNeeded && <Suspense fallback={null}><MapsBootstrap /></Suspense>}
    <section className={`discovery-search-panel ${areaEditor ? 'is-editing-area' : ''}`} aria-label="Find nearby pet services">
      <form onSubmit={submitSearch}>
        <label className="discovery-search-field"><Search size={21} aria-hidden="true" /><span><span className="discovery-field-label">What are you looking for?</span><input type="search" value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="Walkers, vets, grooming, pets…" aria-label="Search nearby services and pets" /></span></label>
        {!homeMode && <label className="discovery-area-field"><MapPin size={20} aria-hidden="true" /><span><span className="discovery-field-label">Your neighbourhood</span><input value={city} onChange={event => changeCity(event.target.value)} placeholder="Enter a city or area" aria-label="City or area" autoComplete="address-level2" /></span></label>}
        <button className="app-button" disabled={busy}><Search size={18} aria-hidden="true" /><span>{busy ? 'Searching…' : 'Find nearby'}</span></button>
      </form>
      <div className="discovery-location-note">{homeMode && <button type="button" className="native-area-toggle" aria-haspopup="dialog" onClick={() => { setAreaEditor(true); setResultsOpen(true); }}><MapPin size={14} aria-hidden="true" />{area || city || 'Choose area'}</button>}<button type="button" onClick={() => locate(false)} disabled={busy}><Navigation size={14} aria-hidden="true" />Use my location</button><span>{area ? `Exploring ${area} · approximate distances` : 'Choose an area to make this space yours.'}</span></div>
      {homeMode && Object.keys(results).length > 0 && <button type="button" className="nearby-reopen" onClick={() => setResultsOpen(true)}>See nearby results<ArrowRight size={15} /></button>}
    </section>
    {homeMode && error && !resultsOpen && <p className="app-notice" role="status">{error} <button className="app-text-button" onClick={() => setResultsOpen(true)}>Search by city</button></p>}
    {children}
    {homeMode ? <>
      <section className="home-discovery-gateway" aria-label="Explore your neighbourhood"><div><span className="native-eyebrow">Good things, closer to home</span><h2>What do they need today?</h2></div><div>{services.map(({ id,label,icon:Icon }) => <button key={id} type="button" onClick={() => { setCategory(id); setKeyword(''); setResultsOpen(true); }}><Icon size={24} aria-hidden="true" /><span>{label}</span><ArrowRight size={16} aria-hidden="true" /></button>)}</div></section>
      {!resultsOpen && petSection}
      <Sheet open={resultsOpen} onClose={() => setResultsOpen(false)} title="Nearby services" description={area ? `Exploring ${area}. Find a little help for your pet.` : 'Choose your area to discover care close by.'} className="nearby-results-sheet">{resultsBody}</Sheet>
    </> : resultsBody}
  </div>;
}
