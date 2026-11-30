import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { onValue, ref } from 'firebase/database';
import { Activity, CalendarDays, FileHeart, Heart, Plus, Scale, ShieldCheck, Stethoscope } from 'lucide-react';
import { auth, database } from '../../firebase';
import useOwnPets from '../../hooks/useOwnPets';
import { latestWeight, petHistory, records, savedHealthDates } from '../../domain/petHistory.mjs';
import { ActionRow, EmptyState, PageHeader, PageLoading, PetAvatar } from '../UI/AppUI';
import { FeatureLinks, FilterChips, PetSwitcher, RetryNotice } from '../UI/FeatureUI';
const WeightTracker = lazy(() => import('../PetProfile/WeightTracker'));

export default function CareWorkspace() {
  const navigate = useNavigate();
  const { petId } = useParams();
  const [params, setParams] = useSearchParams();
  const { pets, list, loading, error, retry } = useOwnPets();
  const [events, setEvents] = useState({});
  const [eventError, setEventError] = useState('');
  const [kind, setKind] = useState('all');
  const tab = ['overview', 'timeline', 'weight'].includes(params.get('tab')) ? params.get('tab') : 'overview';
  const pet = pets[petId];
  useEffect(() => {
    setEvents({}); setEventError('');
    if (!pet) return;
    return onValue(ref(database, `petEvents/${petId}`), snapshot => setEvents(snapshot.val() || {}), () => setEventError('Care entries could not be loaded. Reopen this page to try again.'));
  }, [petId, Boolean(pet)]);
  const history = petHistory(pet, events);
  const dates = savedHealthDates(pet ? { [petId]: pet } : {});
  return <div className="app-page">
    <PageHeader eyebrow="A little peace of mind" title="Health & care" description="Their records and real little milestones. No guesswork." action={<Link className="app-text-button" to="/care">All pets</Link>} />
    {error && <RetryNotice onRetry={retry}>{error}</RetryNotice>}
    {loading ? <PageLoading /> : !pet ? <EmptyState title="This pet record is unavailable" action={<Link className="app-button" to="/care">Back to care</Link>}>Choose a pet you own to view their private health records.</EmptyState> : <>
      <PetSwitcher pets={list} value={petId} onChange={id => navigate(`/care/${encodeURIComponent(id)}`)} />
      <div className="feature-pet-detail-header"><PetAvatar pet={pet} /><div><h2>{pet.name}</h2><p>{[pet.type, pet.breed].filter(Boolean).join(' · ')}</p></div><Link to={`/my-pets/${petId}`} className="app-text-button">Profile & edit</Link></div>
      <FilterChips label="Care sections" value={tab} options={[{ value: 'overview', label: 'Overview' }, { value: 'timeline', label: 'Timeline' }, { value: 'weight', label: 'Weight' }]} onChange={value => setParams({ tab: value })} />
      {tab === 'overview' ? <>
        <div className="feature-stat-grid"><div className="feature-stat"><Scale size={24} /><strong>{latestWeight(pet) ? `${latestWeight(pet)} kg` : 'No entry'}</strong><span>Latest saved weight</span></div><div className="feature-stat"><ShieldCheck size={24} /><strong>{records(pet.vaccinations).length}</strong><span>Vaccination records</span></div><div className="feature-stat"><FileHeart size={24} /><strong>{records(pet.medications).length}</strong><span>Medication records</span></div></div>
        <FeatureLinks items={[{ to: `/pet-details/${petId}`, icon: Plus, title: 'Add or edit records', tone: 'coral' }, { to: `/care/${petId}/import`, icon: FileHeart, title: 'Read a care card' }, { to: `/care/${petId}/visit`, icon: Stethoscope, title: 'Prepare a vet visit', tone: 'green' }, { to: `/care/${petId}/safety`, icon: ShieldCheck, title: 'QR safety card' }]} />
        <div className="feature-two-columns"><section className="app-panel"><h2 className="app-section-title">Saved care dates</h2>{dates.length ? <div className="feature-timeline">{dates.slice(0, 5).map(item => <article key={item.id}><span><CalendarDays size={20} /></span><div><h3>{item.title}</h3><p>{item.kind}</p><time dateTime={new Date(item.time).toISOString()}>{new Date(item.time).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</time></div></article>)}</div> : <EmptyState icon={CalendarDays} title="No care dates saved">Add dates from your pet’s records. Missing records don’t tell us their health status.</EmptyState>}<Link to={`/pet-details/${petId}`} className="app-text-button">Manage records</Link></section><section className="app-panel"><h2 className="app-section-title">A little more care</h2><div className="app-action-list"><ActionRow to={`/care/${petId}/start`} icon={Heart} title="Care starter plan" detail="Choose routines that work for your pet" /><ActionRow to={`/copilot?pet=${encodeURIComponent(petId)}`} icon={FileHeart} title="Review an AI summary" detail="Optional · preview and approve your records" /><ActionRow to="/reminders" icon={CalendarDays} title="Reminders & daily care" detail="Your saved dates and routines" /></div></section></div>
      </> : tab === 'timeline' ? <section className="app-panel"><div className="app-section-top"><h2 className="app-section-title">Care timeline</h2><Link className="app-text-button" to={`/my-pets/${petId}`}>Add a care entry</Link></div><FilterChips label="Timeline filters" value={kind} onChange={setKind} options={[{ value: 'all', label: 'All records' }, { value: 'vaccinations', label: 'Vaccinations' }, { value: 'medications', label: 'Medications' }, { value: 'weight', label: 'Weight' }, { value: 'events', label: 'Care entries' }]} />{eventError && <RetryNotice>{eventError}</RetryNotice>}{history.filter(item => kind === 'all' || item.kind === kind).length ? <div className="feature-timeline">{history.filter(item => kind === 'all' || item.kind === kind).map(item => <article key={item.id}><span><Activity size={20} /></span><div><h3>{item.title}</h3><p>{item.detail}</p><time dateTime={new Date(item.time).toISOString()}>{new Date(item.time).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</time></div></article>)}</div> : <EmptyState icon={Activity} title="A story waiting to be recorded">Saved dates and care entries will appear here. Only recorded values are shown.</EmptyState>}</section> : <section className="app-panel"><Suspense fallback={<PageLoading />}><WeightTracker pet={{ ...pet, id: petId }} /></Suspense></section>}
    </>}
  </div>;
}
