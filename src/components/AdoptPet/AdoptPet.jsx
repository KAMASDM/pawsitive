import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, onValue, ref, set } from 'firebase/database';
import { Heart, MapPin, Navigation, PawPrint, Search, SlidersHorizontal } from 'lucide-react';
import { auth, database } from '../../firebase';
import { readPetDirectorySnapshot } from '../../services/profileData';
import { EmptyState, PageHeader, PageLoading, Sheet } from '../UI/AppUI';
import { FilterChips, RetryNotice } from '../UI/FeatureUI';
const MessageDialog = lazy(() => import('./MessageDialogForAdoption'));
const distance = (from, to) => {
  if (![to?.latitude, to?.longitude].every(Number.isFinite)) return null;
  const rad = n => n * Math.PI / 180;
  const a = Math.sin(rad(to.latitude - from.latitude) / 2) ** 2 + Math.cos(rad(from.latitude)) * Math.cos(rad(to.latitude)) * Math.sin(rad(to.longitude - from.longitude) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
export default function AdoptPet() {
  const user = auth.currentUser;
  const navigate = useNavigate();
  const { petId } = useParams();
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [breed, setBreed] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState({});
  const [position, setPosition] = useState(null);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState('');
  const [enquiring, setEnquiring] = useState(false);
  useEffect(() => onValue(ref(database, `users/${user.uid}/savedAdoptions`), s => setSaved(s.val() || {}), () => setError('Saved pets could not be loaded.')), [user.uid]);
  useEffect(() => {
    let live = true; setLoading(true); setError('');
    readPetDirectorySnapshot().then(snapshot => {
      if (!live) return;
      setPets(Object.entries(snapshot.val() || {}).filter(([ownerId]) => ownerId !== user.uid).flatMap(([ownerId, records]) => Object.entries(records).filter(([, pet]) => pet.availableForAdoption && pet.privacy?.isPrivate !== true).map(([id, pet]) => ({ ...pet, id, userId: ownerId }))));
    }).catch(() => { if (live) setError('Adoption listings could not be loaded. Please try again.'); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [user.uid, attempt]);
  const toggleSaved = async pet => {
    if (saving) return;
    if (!navigator.onLine) { setError('Reconnect to update saved pets.'); return; }
    setSaving(pet.id); setError('');
    try { await set(ref(database, `users/${user.uid}/savedAdoptions/${pet.id}`), saved[pet.id] ? null : { ownerId: pet.userId, savedAt: Date.now() }); setNotice(saved[pet.id] ? 'Pet removed from your saved list.' : 'Pet saved. You can find them in Saved pets.'); }
    catch { setError('Could not update saved pets. Try again.'); } finally { setSaving(''); }
  };
  const inquire = async pet => {
    if (enquiring) return;
    if (!navigator.onLine) { setError('Reconnect to message the owner.'); return; }
    setEnquiring(true); setError('');
    try {
      const id = `adopt_${[user.uid, pet.userId].sort().join('_')}`;
      const path = ref(database, `conversations/${id}`);
      if (!(await get(path)).exists()) await set(path, { participants: { [user.uid]: true, [pet.userId]: true }, petId: pet.id, createdAt: Date.now(), lastMessageTimestamp: Date.now(), isAdoption: true });
      setMessage({ pet, id });
    } catch { setError('The enquiry could not be opened. Check your connection and try again.'); }
    finally { setEnquiring(false); }
  };
  const requestLocation = () => {
    if (!navigator.geolocation) { setError('Location isn’t supported. You can still browse all listings.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(result => { setPosition({ latitude: result.coords.latitude, longitude: result.coords.longitude }); setLocating(false); }, () => { setLocating(false); setError('Location is unavailable. You can still browse without distances.'); }, { timeout: 10000 });
  };
  const selected = pets.find(pet => pet.id === petId);
  const visible = pets.filter(pet => (type === 'all' || (type === 'other' ? !['dog', 'cat'].includes(pet.type?.toLowerCase()) : pet.type?.toLowerCase() === type)) && (breed === 'all' || pet.breed === breed) && (!savedOnly || saved[pet.id]) && `${pet.name} ${pet.breed || ''} ${pet.city || ''}`.toLowerCase().includes(search.trim().toLowerCase())).map(pet => ({ ...pet, distance: position ? distance(position, pet.location) : null })).sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  const closeDetails = () => navigate('/adopt-pets');
  return <div className="app-page"><PageHeader eyebrow="A loving home makes all the difference" title="Adopt a pet" description="Meet pets listed by their owners. Ask questions and confirm their details before making plans." />
    <div className="feature-banner"><div><h2>Find a friend for life.</h2><p>A new chapter, a little companionship, a place to belong.</p></div><Heart size={64} aria-hidden="true" /></div>
    <label className="feature-search"><Search size={20} aria-hidden="true" /><span className="sr-only">Search adoption listings</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by name, breed or listed city…" /></label>
    <div className="feature-toolbar"><FilterChips label="Adoption pet type" value={type} onChange={setType} options={[['all','All pets'],['dog','Dogs'],['cat','Cats'],['other','Other']].map(([value,label]) => ({value,label}))} /><button type="button" onClick={() => setSavedOnly(!savedOnly)} aria-pressed={savedOnly} className="app-button app-button-secondary"><Heart size={17} />{savedOnly ? 'Showing saved pets' : 'Saved pets'}</button></div>
    <div className="adoption-controls"><label className="app-field">Breed<select className="app-input" value={breed} onChange={event => setBreed(event.target.value)}><option value="all">All breeds</option>{[...new Set(pets.map(pet => pet.breed).filter(Boolean))].sort().map(value => <option key={value}>{value}</option>)}</select></label><button className="app-text-button" disabled={locating} onClick={requestLocation}><Navigation size={17} />{locating ? 'Finding your location…' : 'Show distances near me'}</button>{position && <button className="app-text-button" onClick={() => setPosition(null)}>Remove location</button>}</div>
    {error && <RetryNotice onRetry={() => setAttempt(value => value + 1)}>{error}</RetryNotice>}<p role="status" className="app-notice">{notice}</p>
    {loading ? <PageLoading label="Loading adoption listings…" /> : !visible.length ? <section className="app-panel"><EmptyState icon={Heart} title={savedOnly ? 'No saved pets in this selection' : 'No listings in this selection'} action={<button className="app-button app-button-secondary" onClick={() => { setSearch(''); setType('all'); setBreed('all'); setSavedOnly(false); }}>Clear filters</button>}>Try another search. Listings come from shared profiles; availability is confirmed with the owner.</EmptyState></section> : <><p className="app-caption mb-6">{visible.length} {visible.length === 1 ? 'listing' : 'listings'} in this selection</p><div className="feature-results">{visible.map(pet => <article key={`${pet.userId}:${pet.id}`}><div className="adoption-image">{pet.image ? <img className="feature-card-image" src={pet.image} alt={pet.name} loading="lazy" /> : <div className="feature-card-placeholder"><PawPrint size={44} /></div>}<button className={`app-icon-button ${saved[pet.id] ? 'is-saved' : ''}`} aria-label={`${saved[pet.id] ? 'Unsave' : 'Save'} ${pet.name}`} aria-pressed={Boolean(saved[pet.id])} disabled={Boolean(saving)} onClick={() => toggleSaved(pet)}><Heart size={22} /></button></div><div className="feature-result-body"><h2><Link to={`/adopt-pets/${pet.id}`}>{pet.name}</Link></h2><p>{[pet.breed, pet.age, pet.gender].filter(Boolean).join(' · ') || pet.type}</p>{pet.distance !== null && <p><MapPin size={14} className="inline" />About {pet.distance.toFixed(1)} km away</p>}<Link className="app-button" to={`/adopt-pets/${pet.id}`}>Meet {pet.name}</Link></div></article>)}</div></>}
    <Sheet open={Boolean(petId) && !message} onClose={closeDetails} title={selected ? `Meet ${selected.name}` : 'Adoption listing'} description="Details shared by the owner. Confirm health, care needs and availability directly.">{loading ? <PageLoading /> : !selected ? <EmptyState title="This listing is unavailable">It may have been removed or made private.</EmptyState> : <div className="adoption-detail">{selected.image && <img src={selected.image} alt={selected.name} />}<h3>{selected.name}</h3><p>{[selected.type, selected.breed, selected.age, selected.gender].filter(Boolean).join(' · ')}</p><p>{selected.description || 'Ask the owner about their personality and everyday care needs.'}</p><div className="app-notice">Listed for adoption. This is an enquiry, not an approved adoption application.</div><div className="app-form-actions"><button className="app-text-button" disabled={Boolean(saving)} onClick={() => toggleSaved(selected)}>{saved[selected.id] ? 'Remove from saved pets' : 'Save pet'}</button><button className="app-button" disabled={enquiring} onClick={() => inquire(selected)}>{enquiring ? 'Opening enquiry…' : 'Message owner'}</button></div></div>}</Sheet>
    {message && <Suspense fallback={<PageLoading />}><MessageDialog open onClose={() => setMessage(null)} conversationId={message.id} recipientId={message.pet.userId} senderPet={message.pet} /></Suspense>}
  </div>;
}
