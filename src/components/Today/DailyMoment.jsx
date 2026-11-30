import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { onValue, ref } from 'firebase/database';
import { ArrowRight, Check, Heart, RotateCw, Sparkles } from 'lucide-react';
import { auth, database } from '../../firebase';
import catalog from '../../../functions/domain/engagementCatalog.json';
import { dailyActivity } from '../../domain/dailyExperience.mjs';
import { completePetActivity } from '../../services/engagementService';
import { trackProductEvent } from '../../services/productAnalytics';
import { Sheet } from '../UI/AppUI';

export default function DailyMoment({ pet, day }) {
  const [offset, setOffset] = useState(0);
  const [history, setHistory] = useState({ key: '', records: {} });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState('');
  const key = `${pet?.id || ''}:${day}`;
  const current = useRef(key); current.current = key;
  const saving = useRef(false);
  const element = useRef(null);
  const seen = useRef(new Set());
  const idea = dailyActivity(catalog, day, pet, offset);
  const ready = history.key === key;
  const completed = ready && Object.keys(history.records).some(id => catalog.some(item => item.id === id));
  useEffect(() => {
    setOffset(0); setOpen(false); setError(''); setNotice('');
    if (!pet) return;
    return onValue(ref(database, `activityCompletions/${auth.currentUser.uid}/${day}/${pet.id}`), snapshot => setHistory({ key, records: snapshot.val() || {} }), () => { setHistory({ key: '', records: {} }); setError('Your activity history couldn’t load. Try again before saving.'); });
  }, [key, attempt]);
  useEffect(() => {
    if (!idea || !element.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting) && !seen.current.has(key)) { seen.current.add(key); trackProductEvent('activity_viewed', 'home'); }
    }, { threshold: .5 });
    observer.observe(element.current);
    return () => observer.disconnect();
  }, [key, idea?.id]);
  if (!pet || !idea) return null;
  const finish = async () => {
    if (saving.current || completed || !ready) return;
    if (!navigator.onLine) { setError('Reconnect to save your moment. Your idea is still here.'); return; }
    const requestKey = key;
    saving.current = true; setBusy(true); setError('');
    try {
      const result = await completePetActivity(pet.id, idea.id);
      if (current.current !== requestKey) return;
      if (result.date === day) setHistory(previous => ({ key, records: { ...previous.records, [idea.id]: { completedAt: result.completedAt } } }));
      setNotice(result.date === day ? `A moment with ${pet.name}, saved for today.` : 'Your moment was saved for the new day. Your daily idea will refresh shortly.');
      setOpen(false); trackProductEvent('activity_completed', 'home');
    } catch (err) { if (current.current === requestKey) setError(err.message || 'Your moment couldn’t be saved. Please try again.'); }
    finally { saving.current = false; setBusy(false); }
  };
  return <section ref={element} className={`daily-moment native-widget ${completed ? 'is-saved' : ''}`} aria-label="Your daily pet activity">
    <div className="native-widget-top"><span className="native-eyebrow">{completed ? 'A moment made' : `Just for ${pet.name}`}</span><span className="moment-symbol" aria-hidden="true">{completed ? <Check size={22} /> : <Sparkles size={22} />}</span></div>
    <h2>{completed ? `A little closer to ${pet.name}.` : idea.title}</h2><p>{completed ? 'Time together is a win. A fresh idea will be here tomorrow.' : idea.body.replaceAll('{petName}', pet.name || 'your pet')}</p>
    <div className="moment-actions">{completed ? <Link className="native-pill-button" to={`/community?compose=1&pet=${encodeURIComponent(pet.id)}`}><Heart size={16} />Keep the memory</Link> : <><button className="native-pill-button" disabled={!ready || busy} onClick={() => { setError(''); setOpen(true); trackProductEvent('daily_idea_opened', 'home'); }}><span>{ready ? 'Try today’s idea' : 'Loading your activity…'}</span><ArrowRight size={16} /></button><button type="button" className="app-icon-button" disabled={busy} aria-label="Choose another activity idea" onClick={() => { setOffset(value => value + 1); setError(''); }}><RotateCw size={17} /></button></>}</div>
    {error && !open && <div role="alert" className="moment-error">{error}<button className="app-text-button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}
    <p className="sr-only" role="status">{notice}</p>
    <Sheet open={open} onClose={() => setOpen(false)} busy={busy} title={idea.title} description={`A little time with ${pet.name}. Let them set the pace.`}>
      <div className="moment-instructions"><span className="native-eyebrow">Today’s together time</span><ol>{idea.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol><p className="app-caption">Choose what suits your pet’s comfort and existing care instructions. Stop if they seem uncomfortable or uninterested.</p></div>
      {error && <p role="alert" className="app-notice app-notice-error">{error}</p>}
      <div className="app-form-actions"><button className="app-text-button" disabled={busy} onClick={() => setOpen(false)}>Do this later</button><button className="app-button" disabled={busy || !ready} onClick={finish}>{busy ? 'Saving your moment…' : <><Check size={17} />We did this together</>}</button></div>
    </Sheet>
  </section>;
}
