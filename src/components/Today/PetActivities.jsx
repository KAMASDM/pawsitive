import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { onValue, ref } from 'firebase/database';
import { Check, Heart, Sparkles } from 'lucide-react';
import catalog from '../../../functions/domain/engagementCatalog.json';
import { auth, database } from '../../firebase';
import useOwnPets from '../../hooks/useOwnPets';
import { completePetActivity } from '../../services/engagementService';
import { trackProductEvent } from '../../services/productAnalytics';
import { careDate, careTimeZone } from '../../domain/care.mjs';
import { EmptyState, PageHeader, PageLoading } from '../UI/AppUI';
import { PetSwitcher, RetryNotice } from '../UI/FeatureUI';

const speciesFor = pet => ['dog', 'cat'].includes(String(pet?.type).toLowerCase()) ? String(pet.type).toLowerCase() : 'other';
export default function PetActivities() {
  const { activityId } = useParams();
  const [params, setParams] = useSearchParams();
  const { list: pets, loading, error, retry } = useOwnPets();
  const requestedSpecies = ['dog', 'cat', 'other'].includes(params.get('species')) ? params.get('species') : null;
  const selected = params.get('pet') ? pets.find(pet => pet.id === params.get('pet')) : requestedSpecies ? pets.find(pet => speciesFor(pet) === requestedSpecies) : pets[0];
  const [completed, setCompleted] = useState({});
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [date, setDate] = useState('');
  const [timeZone, setTimeZone] = useState('Asia/Kolkata');
  const currentPet = useRef(null);
  currentPet.current = selected?.id;
  useEffect(() => {
    return onValue(ref(database, `users/${auth.currentUser.uid}`), snapshot => {
      const value = snapshot.val() || {};
      setTimeZone(careTimeZone(value));
    });
  }, []);
  useEffect(() => {
    const refresh = () => setDate(careDate(new Date(), timeZone));
    refresh();
    const interval = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', refresh); };
  }, [timeZone]);
  useEffect(() => {
    setCompleted({}); setNotice(''); setSaveError('');
    if (!selected || !date) return;
    return onValue(ref(database, `activityCompletions/${auth.currentUser.uid}/${date}/${selected.id}`), snapshot => setCompleted(snapshot.val() || {}), () => setSaveError('Completed activities could not be loaded. Reopen this page to retry.'));
  }, [selected?.id, date]);
  useEffect(() => { trackProductEvent('activity_viewed', 'learn'); }, [activityId]);
  const activity = catalog.find(item => item.id === activityId);
  const matches = catalog.filter(item => selected ? item.species === speciesFor(selected) : !requestedSpecies || item.species === requestedSpecies);
  const finish = async () => {
    if (!selected || !activity || inFlight.current) return;
    if (!navigator.onLine) { setSaveError('Reconnect to save this activity. Your selection is still here.'); return; }
    inFlight.current = true; setBusy(true); setSaveError('');
    try {
      const result = await completePetActivity(selected.id, activity.id);
      if (currentPet.current !== selected.id) return;
      setDate(result.date);
      setCompleted(previous => ({ ...previous, [activity.id]: { completedAt: result.completedAt } }));
      setNotice('Activity saved for today. A little moment, together.');
      trackProductEvent('activity_completed', 'learn');
    } catch (err) { setSaveError(err.message || 'Could not save this activity. Please try again.'); }
    finally { inFlight.current = false; setBusy(false); }
  };
  return <div className="app-page app-page-narrow">
    <PageHeader eyebrow="A little time together" title={activityId && activity ? activity.title : 'Activities for your pet'} description="Simple ideas for familiar, comfortable moments. Let your pet choose the pace." action={<Link className="app-text-button" to="/learn">Learn together</Link>} />
    {error && <RetryNotice onRetry={retry}>{error}</RetryNotice>}
    {loading ? <PageLoading /> : <>
      {pets.length > 0 && <PetSwitcher pets={pets} value={selected?.id} onChange={id => setParams({ pet: id })} />}
      {params.get('pet') && !selected ? <EmptyState title="Choose a pet you own" action={<Link to="/learn/activities" className="app-button">Choose another pet</Link>}>This pet record is unavailable.</EmptyState> : activityId ? !activity ? <EmptyState title="This activity is unavailable" action={<Link to="/learn/activities" className="app-button">Browse activities</Link>} /> : selected && activity.species !== speciesFor(selected) ? <EmptyState title="Choose an activity for this pet" action={<Link to={`/learn/activities?pet=${encodeURIComponent(selected.id)}`} className="app-button">See their activities</Link>} /> : <section className="app-panel">
        <p className="app-page-description">{activity.body.replaceAll('{petName}', selected?.name || 'your pet')}</p>
        <ol className="list-decimal pl-6 space-y-4 my-6">{activity.steps.map(step => <li key={step}>{step}</li>)}</ol>
        <p className="app-caption">Keep activities suited to your pet’s comfort and any existing care instructions. Stop if they seem uncomfortable or uninterested.</p>
        {selected ? <button className="app-button mt-6" disabled={busy || Boolean(completed[activity.id])} onClick={finish}>{completed[activity.id] ? <><Check size={18} />Saved for today</> : busy ? 'Saving…' : 'Mark this activity done'}</button> : <Link to="/care" className="app-button mt-6">Add a pet to save activities</Link>}
        <Link className="app-text-button mt-4" to={`/learn/activities${selected ? `?pet=${encodeURIComponent(selected.id)}` : ''}`}>More activity ideas</Link>
      </section> : <div className="feature-results">{matches.map(item => <article key={item.id}><div className="feature-result-body"><Sparkles size={24} /><h2>{item.title}</h2><p>{item.body.replaceAll('{petName}', selected?.name || 'your pet')}</p><Link className="app-button app-button-secondary" to={`/learn/activities/${item.id}${selected ? `?pet=${encodeURIComponent(selected.id)}` : ''}`}>Try this activity</Link>{completed[item.id] && <p className="app-caption mt-3"><Heart size={14} className="inline" /> Saved for today</p>}</div></article>)}</div>}
      {saveError && <RetryNotice>{saveError}</RetryNotice>}{notice && <p role="status" className="app-notice mt-4">{notice}</p>}
    </>}
  </div>;
}
