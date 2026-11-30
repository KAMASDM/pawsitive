import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { get, ref, update } from 'firebase/database';
import { ArrowLeft, ArrowRight, Bell, Check, Heart, MapPin, PawPrint, ShieldCheck, Users } from 'lucide-react';
import { auth, database } from '../../firebase';
import { createFirstPet } from '../../services/careService';
import useDraft from '../../hooks/useDraft';
import useOwnPets from '../../hooks/useOwnPets';
import { authDestination } from '../Login/authNavigation.mjs';
import { PawppyBrand, PublicButton, PublicNotice } from '../UI/PublicUI';
import { PetAvatar, PageLoading } from '../UI/AppUI';
import hero from '../../assets/landing/pawppy-companions-v2.webp';
import './Onboarding.css';
import { trackProductEvent } from '../../services/productAnalytics';
import { careDate } from '../../domain/care.mjs';

const INTRO = [
  [MapPin, 'Their world, right nearby.', 'Find pet walkers, hospitals and groomers, and meet pets in your neighbourhood. Start on Home.'],
  [Heart, 'Their care. All together.', 'Keep everyday routines and health records in one happy place. Choose reminders when you’re ready.'],
  [Users, 'Good care takes a team.', 'Invite family or a trusted caregiver, with access you control.'],
];
const INTERESTS = ['Nearby services', 'Daily care', 'Health records', 'Family care', 'Adoption', 'Learning', 'Community'];

export default function Onboarding() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const destination = authDestination(`?next=${encodeURIComponent(params.get('next') || '/today')}`, window.location.origin);
  const uid = auth.currentUser.uid;
  const { list: pets, loading } = useOwnPets();
  const [slide, setSlide] = useState(0);
  const [draft, setDraft, clearDraft] = useDraft(`pawppy:onboarding:${uid}`, { city: '', interests: [], name: '', type: 'Dog', breed: '', dateOfBirth: '', petId: '', step: 'intro' });
  const [step, setStep] = useState(() => ['intro', 'preferences', 'pet', 'done'].includes(draft.step) ? draft.step : 'intro');
  useEffect(() => setDraft(previous => ({ ...previous, step })), [step]);
  const [savedPet, setSavedPet] = useState(null);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const guard = useRef(false);
  const heading = useRef(null);
  useEffect(() => { trackProductEvent('onboarding_started', 'login'); get(ref(database, `users/${uid}/onboarding`)).then(snapshot => {
    if (snapshot.val()?.status === 'complete' || snapshot.val()?.status === 'skipped') setStep('preferences');
  }).catch(() => {}); }, [uid]);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [step, slide]);

  const run = async action => {
    if (guard.current) return;
    if (!navigator.onLine) { setError('Reconnect to save your setup. Your draft is still here.'); return; }
    guard.current = true; setBusy(true); setError('');
    try { await action(); } catch (err) { setError(err.message || 'Could not save. Please try again.'); }
    finally { guard.current = false; setBusy(false); }
  };
  const finish = status => run(async () => {
    await update(ref(database, `users/${uid}/onboarding`), { status, version: 1, completedAt: Date.now() });
    trackProductEvent(status === 'skipped' ? 'onboarding_skipped' : 'onboarding_completed', 'login');
    clearDraft(); navigate(destination, { replace: true });
  });
  const intro = INTRO[slide];
  const Icon = intro[0];
  const pet = savedPet || pets.find(item => item.id === draft.petId);

  return <div className="setup-page public-surface">
    <header className="setup-header"><PawppyBrand /><button className="auth-text-button" disabled={busy} onClick={() => finish('skipped')}>Skip setup</button></header>
    <div className="setup-layout">
      <aside className="setup-art"><img src={hero} alt="" width="1254" height="1254" /><p>A little care.<br /><strong>A whole lot of love.</strong></p></aside>
      <section className="setup-panel" aria-labelledby="setup-title">
        {step !== 'intro' && <ol className="setup-progress" aria-label="Setup progress">{['Preferences', 'Your pet', 'Welcome'].map((label, index) => <li key={label} aria-current={['preferences', 'pet', 'done'].indexOf(step) === index ? 'step' : undefined}><span>{['preferences', 'pet', 'done'].indexOf(step) > index ? <Check size={16} /> : index + 1}</span>{label}</li>)}</ol>}
        <PublicNotice error>{error}</PublicNotice>
        {step === 'intro' ? <>
          <span className="setup-step-icon"><Icon size={32} /></span><p className="app-eyebrow">WELCOME TO PAWPPY</p>
          <h1 id="setup-title" tabIndex={-1} ref={heading}>{intro[1]}</h1><p className="setup-description">{intro[2]}</p>
          <div className="setup-dots" role="group" aria-label="Introduction pages">{INTRO.map((item, index) => <button key={index} aria-label={`Introduction ${index + 1}`} aria-pressed={slide === index} onClick={() => setSlide(index)} />)}</div>
          <PublicButton onClick={() => slide < 2 ? setSlide(slide + 1) : setStep('preferences')}>{slide < 2 ? 'Continue' : 'Make yourself at home'}</PublicButton><button className="auth-text-button" onClick={() => setStep('preferences')}>Skip introduction</button>
        </> : step === 'preferences' ? <>
          <p className="app-eyebrow">A LITTLE ABOUT YOU · OPTIONAL</p><h1 id="setup-title" tabIndex={-1} ref={heading}>What brings you here?</h1><p className="setup-description">Choose what matters to you. You can change these later.</p>
          <form onSubmit={event => { event.preventDefault(); run(async () => {
            await update(ref(database, `users/${uid}/onboarding`), { version: 1, interests: draft.interests, city: draft.city.trim() });
            trackProductEvent('preferences_saved', 'login'); setPrefsSaved(true); setStep('pet');
          }); }}>
            <fieldset disabled={busy}><legend className="app-field">I’m interested in</legend><div className="setup-interests">{INTERESTS.map(interest => <label key={interest}><input type="checkbox" checked={draft.interests.includes(interest)} onChange={event => setDraft({ ...draft, interests: event.target.checked ? [...draft.interests, interest] : draft.interests.filter(item => item !== interest) })} /><span>{interest}</span></label>)}</div>
              <label className="app-field">City (optional)<input className="app-input" value={draft.city} onChange={event => setDraft({ ...draft, city: event.target.value })} autoComplete="address-level2" maxLength={80} placeholder="Your city" /></label>
              <PublicButton type="submit" busy={busy} disabled={busy}>Save and continue</PublicButton>
            </fieldset>
          </form><button className="auth-text-button" disabled={busy} onClick={() => setStep('pet')}>Skip for now</button>
        </> : step === 'pet' ? <>
          <p className="app-eyebrow">YOUR LITTLE COMPANION</p><h1 id="setup-title" tabIndex={-1} ref={heading}>Who makes your world better?</h1><p className="setup-description">A name and pet type are enough. Add photos and more details later.</p>
          {loading ? <PageLoading /> : pets.length ? <><div className="setup-existing">{pets.map(item => <div key={item.id}><PetAvatar pet={item} /><strong>{item.name}</strong><span>{item.type}</span></div>)}</div><PublicButton onClick={() => { setSavedPet(pets[0]); setStep('done'); }}>Continue with my pets</PublicButton><Link to="/my-pets?picker=true&add=1" className="auth-text-button">Add another pet</Link></> : <form onSubmit={event => { event.preventDefault(); run(async () => {
            // Reuse a saved ID on a retry rather than creating another pet.
            let id = draft.petId;
            if (!id) { id = await createFirstPet(draft.name, draft.type, { breed: draft.breed, dateOfBirth: draft.dateOfBirth }); setDraft({ ...draft, petId: id }); }
            setSavedPet({ id, name: draft.name.trim(), type: draft.type });
            await update(ref(database, `users/${uid}/onboarding`), { petId: id }); setStep('done');
          }); }}><fieldset disabled={busy}>
            <label className="app-field">Pet’s name<input className="app-input" value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} maxLength={60} required placeholder="Your pet’s name" /></label>
            <label className="app-field">Pet type<select className="app-input" value={draft.type} onChange={event => setDraft({ ...draft, type: event.target.value })}><option>Dog</option><option>Cat</option><option>Other</option></select></label>
            <label className="app-field">Breed (optional)<input className="app-input" value={draft.breed} onChange={event => setDraft({ ...draft, breed: event.target.value })} maxLength={80} /></label>
            <label className="app-field">Date of birth (optional)<input className="app-input" type="date" value={draft.dateOfBirth} onChange={event => setDraft({ ...draft, dateOfBirth: event.target.value })} max={careDate(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)} /></label>
            <p className="app-caption"><ShieldCheck size={15} className="inline" /> Their profile starts private.</p><PublicButton type="submit" busy={busy} disabled={busy}>Save my pet</PublicButton>
          </fieldset></form>}
          <button className="auth-text-button" disabled={busy} onClick={() => setStep('done')}>I don’t have a pet yet / do this later</button>
        </> : <>
          <span className="setup-step-icon"><PawPrint size={34} /></span><p className="app-eyebrow">YOU’RE RIGHT AT HOME</p><h1 id="setup-title" tabIndex={-1} ref={heading}>{pet ? `${pet.name}’s next chapter starts here.` : 'A little more room for love.'}</h1><p className="setup-description">Your account is ready. Choose your first little moment with Pawppy.</p>
          <ul className="setup-completed"><li><Check size={18} />Account ready</li>{prefsSaved && <li><Check size={18} />Your preferences saved</li>}{pet && <li><Check size={18} />{pet.name}’s profile saved</li>}</ul>
          <PublicButton busy={busy} disabled={busy} onClick={() => finish('complete')}>Go to my day</PublicButton>
          <button className="auth-text-button" disabled={busy} onClick={() => run(async () => { await update(ref(database, `users/${uid}/onboarding`), { status: 'complete', version: 1, completedAt: Date.now() }); trackProductEvent('onboarding_completed', 'login'); clearDraft(); navigate(pet ? `/care/${pet.id}/start` : '/discover'); })}>{pet ? 'Choose a care starter plan' : 'Explore Pawppy'}<ArrowRight size={17} /></button>
        </>}
        {['preferences', 'pet'].includes(step) && <button className="auth-text-button setup-back" disabled={busy} onClick={() => setStep(step === 'pet' ? 'preferences' : 'intro')}><ArrowLeft size={16} />Back</button>}
      </section>
    </div>
  </div>;
}
