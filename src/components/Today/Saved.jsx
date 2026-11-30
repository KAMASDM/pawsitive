import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { onValue, ref, set } from 'firebase/database';
import { Bookmark, Heart, MapPin } from 'lucide-react';
import { auth, database } from '../../firebase';
import { publicProfile } from '../../services/profileData';
import { EmptyState, PageHeader, PageLoading } from '../UI/AppUI';
import { FilterChips, RetryNotice } from '../UI/FeatureUI';
export default function Saved() {
  const uid = auth.currentUser.uid;
  const [data, setData] = useState(null);
  const [adoptions, setAdoptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'places' ? 'places' : 'pets';
  const setTab = value => setParams(value === 'places' ? { tab: 'places' } : {});
  const [error, setError] = useState('');
  const [limit, setLimit] = useState(12);
  useEffect(() => onValue(ref(database, `users/${uid}`), snapshot => setData(snapshot.val() || {}), () => setError('Your saved items could not be loaded. Reopen this page to try again.')), [uid]);
  useEffect(() => {
    let live = true;
    if (!data) return;
    const items = Object.entries(data.savedAdoptions || {}).sort(([, a], [, b]) => b.savedAt - a.savedAt).slice(0, limit);
    setLoading(true);
    Promise.all(items.map(async ([id, value]) => {
      try { const bundle = await publicProfile(value.ownerId, id); return { id, pet: bundle.pet?.availableForAdoption ? bundle.pet : null }; }
      catch { return { id, pet: null, failed: true }; }
    })).then(items => { if (live) { setAdoptions(items); setLoading(false); } });
    return () => { live = false; };
  }, [data, limit]);
  const remove = async (kind, id) => {
    if (!navigator.onLine) { setError('Reconnect to remove saved items.'); return; }
    try { await set(ref(database, `users/${uid}/${kind}/${id}`), null); }
    catch { setError('Could not remove this saved item. Please try again.'); }
  };
  return <div className="app-page"><PageHeader eyebrow="A little collection of possibilities" title="Saved places & pets" description="Come back to the pets and places you’ve saved." />
    <FilterChips label="Saved categories" value={tab} onChange={setTab} options={[{ value: 'pets', label: 'Adoption pets' }, { value: 'places', label: 'Places & services' }]} />
    {error && <RetryNotice>{error}</RetryNotice>}
    {!data || loading && tab === 'pets' ? !error && <PageLoading /> : tab === 'pets' ? !adoptions.length ? <section className="app-panel"><EmptyState icon={Heart} title="A friend worth coming back to" action={<Link to="/adopt-pets" className="app-button">Explore adoption</Link>}>Save a pet from the adoption page and find their listing here.</EmptyState></section> : <><div className="feature-results">{adoptions.map(({ id, pet, failed }) => <article key={id}>{pet?.image && <img className="feature-card-image" src={pet.image} alt={pet.name} loading="lazy" />}<div className="feature-result-body"><h2>{pet?.name || (failed ? 'Listing could not be checked' : 'Listing no longer available')}</h2><p>{pet ? [pet.type, pet.breed].filter(Boolean).join(' · ') : 'This listing may have changed or been made private.'}</p>{pet && <Link to={`/adopt-pets/${id}`} className="app-button">View listing</Link>}<button className="app-text-button" onClick={() => remove('savedAdoptions', id)}>Remove saved pet</button></div></article>)}</div>{Object.keys(data.savedAdoptions || {}).length > limit && <button className="app-text-button" onClick={() => setLimit(limit + 12)}>Load more saved pets</button>}</> : !Object.keys(data.savedPlaces || {}).length ? <section className="app-panel"><EmptyState icon={MapPin} title="Good places, close at hand" action={<Link to="/resource" className="app-button">Find places & services</Link>}>Save a provider from their details page.</EmptyState></section> : <div className="feature-results">{Object.entries(data.savedPlaces).map(([id, place]) => <article key={id}><div className="feature-result-body"><MapPin size={24} className="text-violet-600 mb-4" /><h2>{place.name || 'Saved place'}</h2><p>{place.address}</p><Link className="app-button app-button-secondary" to={`/resources/${encodeURIComponent(id)}`}>View current details</Link><button className="app-text-button" onClick={() => remove('savedPlaces', id)}>Remove saved place</button></div></article>)}</div>}
  </div>;
}
