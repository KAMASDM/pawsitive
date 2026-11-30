import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { get, ref } from 'firebase/database';
import { MapPin, Navigation, Search } from 'lucide-react';
import { auth, database } from '../../firebase';
import { EmptyState, PageHeader, PageLoading } from '../UI/AppUI';
import { FilterChips, RetryNotice } from '../UI/FeatureUI';
import { placesRequest, searchPlace, waitForMaps } from '../../services/placesService.mjs';

import ServiceResultCard from './ServiceResultCard';
import { trackProductEvent } from '../../services/productAnalytics';

const TYPES = [{ value: 'walker', label: 'Pet walkers', term: 'dog walking services' }, { value: 'vet', label: 'Vet clinics', term: 'veterinary clinics' }, { value: 'grooming', label: 'Grooming', term: 'pet grooming' }, { value: 'boarding', label: 'Boarding', term: 'pet boarding' }, { value: 'training', label: 'Training', term: 'pet training' }, { value: 'store', label: 'Pet stores', term: 'pet stores' }];
function PlacesMap({ places, onSelect }) {
  const element = useRef(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const mapped = places.filter(place => place.geometry?.location);
    if (!mapped.length) return;
    const controller = new AbortController();
    let markers = [];
    let mapsApi;
    setError('');
    waitForMaps({ signal: controller.signal }).then(google => {
      if (controller.signal.aborted || !element.current) return;
      const g = google.maps;
      mapsApi = g;
      const map = new g.Map(element.current, { center: mapped[0].geometry.location, zoom: 12, streetViewControl: false, mapTypeControl: false });
      const bounds = new g.LatLngBounds();
      markers = mapped.map(place => {
        bounds.extend(place.geometry.location);
        const marker = new g.Marker({ map, position: place.geometry.location, title: place.name });
        marker.addListener('click', () => onSelect(place));
        return marker;
      });
      if (markers.length > 1) map.fitBounds(bounds);
    }).catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => {
      controller.abort();
      markers.forEach(marker => { mapsApi.event.clearInstanceListeners(marker); marker.setMap(null); });
    };
  }, [places, onSelect, attempt]);
  if (!places.some(place => place.geometry?.location)) return <p className="app-notice" role="status">Map locations are unavailable for these listings. You can still view their details below.</p>;
  return <>{error && <RetryNotice onRetry={() => setAttempt(value => value + 1)}>{error}</RetryNotice>}<div ref={element} className="services-map" role="region" aria-label="Map of service search results" /></>;
}
export default function Resources() {
  const navigate = useNavigate();
  const location = useLocation();
  const restored = useRef(location.state?.resourceSearch?.uid === auth.currentUser?.uid ? location.state.resourceSearch : {} ).current;
  const requestedService = new URLSearchParams(location.search).get('service');
  const [category, setCategory] = useState(restored.category || (TYPES.some(type => type.value === requestedService) ? requestedService : 'vet'));
  const [city, setCity] = useState(restored.city ?? new URLSearchParams(location.search).get('city') ?? '');
  const [position, setPosition] = useState(restored.position ?? null);
  const [places, setPlaces] = useState(restored.places ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(restored.searched ?? false);
  const [view, setView] = useState(restored.view ?? 'list');
  const [sort, setSort] = useState(restored.sort ?? 'relevance');
  const [openOnly, setOpenOnly] = useState(restored.openOnly ?? false);
  const activeRequest = useRef(null);
  const edited = useRef(Boolean(restored.city || restored.position || new URLSearchParams(location.search).get('city')));
  useEffect(() => {
    let live = true;
    get(ref(database, `users/${auth.currentUser.uid}`)).then(s => {
      if (!live || edited.current) return;
      const user = s.val() || {};
      setCity(user.onboarding?.city || user.city || '');
    }).catch(() => {});
    return () => { live = false; activeRequest.current?.abort(); };
  }, []);
  useEffect(() => {
    if (!['/resource', '/services'].includes(location.pathname)) return;
    navigate(location.pathname + location.search, { replace: true, state: { resourceSearch: { uid: auth.currentUser.uid, category, city, position, places, searched, view, sort, openOnly } } });
  }, [category, city, position, places, searched, view, sort, openOnly, navigate, location.pathname, location.search]);
  const cancelSearch = () => { activeRequest.current?.abort(); setBusy(false); };
  const search = async (coordinates = position, selectedCategory = category) => {
    activeRequest.current?.abort();
    if (!coordinates && !city.trim()) { setBusy(false); setError('Enter a city or choose Use my location.'); return; }
    if (!navigator.onLine) { setBusy(false); setError('Reconnect to search for places. Your city and filters are still here.'); return; }
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true); setError(''); setPlaces([]); setSearched(false);
    try {
      const google = await waitForMaps({ signal: controller.signal });
      const service = new google.maps.places.PlacesService(document.createElement('div'));
      const type = TYPES.find(item => item.value === selectedCategory);
      const found = await placesRequest(done => service.textSearch({ query: `${type.term}${coordinates ? '' : ` in ${city.trim()}`}`, ...(coordinates ? { location: coordinates, radius: 10000 } : {}) }, done), { signal: controller.signal });
      if (!controller.signal.aborted) { trackProductEvent(`service_${selectedCategory}_searched`, 'services'); setPlaces((found || []).filter(place => place.place_id).map(searchPlace)); setSearched(true); }
    } catch (err) { if (!controller.signal.aborted) setError(err.message); }
    finally { if (!controller.signal.aborted) setBusy(false); }
  };
  const requestLocation = () => {
    if (!navigator.geolocation) { setError('Location isn’t supported here. Enter a city instead.'); return; }
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    edited.current = true;
    setBusy(true); setError('');
    navigator.geolocation.getCurrentPosition(result => {
      if (controller.signal.aborted) return;
      const coordinates = { lat: result.coords.latitude, lng: result.coords.longitude };
      setPosition(coordinates); setCity(''); search(coordinates);
    }, () => { if (!controller.signal.aborted) { setBusy(false); setError('Your location is unavailable. You can search by city instead.'); } }, { timeout: 10000, maximumAge: 60000 });
  };
  const visible = places.filter(place => !openOnly || place.opening_hours?.open_now === true).slice().sort((a, b) => sort === 'rating' ? (b.rating || 0) - (a.rating || 0) : 0);
  const openPlace = useCallback(place => navigate(`/resources/${encodeURIComponent(place.place_id)}`, { state: { resource: place, searchPath: location.pathname } }), [navigate, location.pathname]);
  const mapsQuery = `${TYPES.find(item => item.value === category).term}${city ? ` in ${city}` : position ? ` near ${position.lat},${position.lng}` : ''}`;
  return <div className="app-page"><PageHeader eyebrow="Good care, closer to you" title="Places & services" description="Search real provider listings. Choose a city or share your location when you’re ready." />
    <form className="services-search app-panel" onSubmit={event => { event.preventDefault(); search(); }}><label className="app-field">City or area<input className="app-input" value={city} placeholder="e.g. your city or neighbourhood" autoComplete="address-level2" onChange={event => { edited.current = true; cancelSearch(); setCity(event.target.value); setPosition(null); setPlaces([]); setSearched(false); setError(''); }} /></label><button className="app-button" disabled={busy}><Search size={18} />Search</button><button type="button" className="app-button app-button-secondary" disabled={busy} onClick={requestLocation}><Navigation size={17} />Use my location</button><p className="app-caption">Location is optional. We use it for this search; no location is saved to your profile.</p></form>
    <FilterChips label="Service category" value={category} onChange={value => { if (value === category) return; cancelSearch(); setCategory(value); setPlaces([]); setSearched(false); setError(''); if (city.trim() || position) search(position, value); }} options={TYPES} />
    {error && <RetryNotice onRetry={() => search()}>{error}</RetryNotice>}
    <div className="feature-toolbar"><FilterChips label="Service view" value={view} onChange={setView} options={[{ value: 'list', label: 'List' }, { value: 'map', label: 'Map' }]} /><div className="services-filters"><label><input type="checkbox" checked={openOnly} onChange={event => setOpenOnly(event.target.checked)} />Open now</label><label>Sort<select value={sort} onChange={event => setSort(event.target.value)}><option value="relevance">Relevance</option><option value="rating">Google rating</option></select></label></div></div>
    {busy ? <PageLoading label="Finding places for your pet…" /> : !searched ? <section className="app-panel"><EmptyState icon={MapPin} title="Where would you like to look?">Enter a city or choose Use my location. We’ll show available Google Places listings.</EmptyState></section> : !visible.length ? <section className="app-panel"><EmptyState icon={Search} title="No places matched this search">Try a different area or turn off Open now.</EmptyState></section> : <>
      <p className="app-caption mb-5" role="status">{visible.length} listings in this search · Google Places</p>{view === 'map' && <PlacesMap places={visible} onSelect={openPlace} />}
      <div className="service-results">{visible.map(place => <ServiceResultCard key={place.place_id} place={place} category={TYPES.find(item => item.value === category)?.label} onSelect={openPlace} />)}</div>
    </>}
    <p className="app-caption feature-section">Provider details and hours can change. Contact the provider to confirm services or availability. <a className="underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}>Search in Google Maps</a></p>
  </div>;
}
