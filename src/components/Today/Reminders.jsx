import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { onValue, ref } from 'firebase/database';
import { Bell, CalendarDays, Plus, Settings2 } from 'lucide-react';
import { auth, database } from '../../firebase';
import useOwnPets from '../../hooks/useOwnPets';
import { careDate, careTimeZone, todayTasks } from '../../domain/care.mjs';
import { savedHealthDates } from '../../domain/petHistory.mjs';
import { EmptyState, PageHeader, PageLoading } from '../UI/AppUI';
import { FilterChips, PetSwitcher, RetryNotice } from '../UI/FeatureUI';
import { recordCare } from '../../services/careService';
import CareTask from './CareTask';
import './Today.css';

export default function Reminders() {
  const uid = auth.currentUser.uid;
  const { pets, list, loading, error: petError, retry } = useOwnPets();
  const [user, setUser] = useState({});
  const [routines, setRoutines] = useState(null);
  const [care, setCare] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(new Date());
  const zone = careTimeZone(user);
  const day = careDate(now, zone);
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    const failed = () => setError('Your reminders could not be loaded. Reopen this page to try again.');
    const stops = [onValue(ref(database, `users/${uid}`), s => setUser(s.val() || {}), failed), onValue(ref(database, `careRoutines/${uid}`), s => setRoutines(s.val() || {}), failed)];
    return () => stops.forEach(stop => stop());
  }, [uid]);
  useEffect(() => { setCare(null); return onValue(ref(database, `careDays/${uid}/${day}`), s => setCare(s.val() || {}), () => setError('Completed care could not be loaded.')); }, [uid, day]);
  const tasks = todayTasks(routines, pets, day, care || {}, filter).filter(item => tab === 'completed' ? item.completed : !item.completed).map(item => ({ ...item, recordedBy: 'you' }));
  const dates = savedHealthDates(pets).filter(item => !filter || item.petId === filter);
  return <div className="app-page app-page-narrow"><PageHeader eyebrow="A gentle nudge" title="Reminders" description="Today’s routines and the health dates you’ve saved." action={<Link className="app-text-button" to="/settings"><Settings2 size={17} />Preferences</Link>} />
    {(petError || error) && <RetryNotice onRetry={petError ? retry : undefined}>{petError || error}</RetryNotice>}<p className="app-notice" role="status">{notice}</p>
    {loading || routines === null || care === null ? !error && <PageLoading /> : <><PetSwitcher pets={list} value={filter} onChange={setFilter} all /><div className="feature-toolbar"><FilterChips label="Reminder status" value={tab} onChange={setTab} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'completed', label: 'Completed' }]} /><Link className="app-button" to="/today?add=1"><Plus size={17} />Add routine</Link></div>
      <section className="app-panel"><div className="app-section-top"><h2 className="app-section-title">Today</h2><span className="app-caption">{zone}</span></div>{tasks.length ? tasks.map(task => <CareTask key={task.id} task={task} busy={Boolean(busy)} saving={busy === task.id} onToggle={async () => {
        if (busy) return; if (!navigator.onLine) { setError('Reconnect to record care.'); return; }
        setBusy(task.id); setError('');
        try { const saved = await recordCare(day, task, task.completed ? 'open' : 'done'); setNotice(saved ? task.completed ? 'Completion corrected.' : `${task.title} recorded for ${task.petName}.` : 'This routine changed. Your list has been refreshed.'); }
        catch { setError('Could not save your care. Please try again.'); } finally { setBusy(''); }
      }} />) : <EmptyState icon={Bell} title={tab === 'completed' ? 'No completions recorded today' : 'A little breathing room'}>{tab === 'completed' ? 'Care you mark complete will appear here.' : 'No open routines for this selection. Add one whenever you’re ready.'}</EmptyState>}</section>
      {tab === 'upcoming' && <section className="app-panel feature-section"><h2 className="app-section-title">Saved health dates</h2><p className="app-caption">Dates from your records. Update them after care or a vet visit.</p>{dates.length ? <div className="feature-timeline">{dates.map(item => <article key={item.id}><span><CalendarDays size={20} /></span><div><h3><Link to={`/care/${item.petId}`}>{item.title} · {item.petName}</Link></h3><p>{item.kind}{careDate(new Date(item.time), zone) < day ? ' · Date has passed' : ''}</p><time dateTime={new Date(item.time).toISOString()}>{new Date(item.time).toLocaleDateString('en-IN', { timeZone: zone, dateStyle: 'medium' })}</time></div></article>)}</div> : <EmptyState icon={CalendarDays} title="No health dates saved">Add dates from your veterinarian’s records in Health & care.</EmptyState>}</section>}
      <p className="app-caption feature-section">Routine times organise your day. Push is optional; daily briefings and saved health-date reminders have separate <Link className="underline" to="/settings">notification settings</Link>.</p>
    </>}
  </div>;
}
