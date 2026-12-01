import React, { useEffect, useState } from 'react';
import { ArrowRight, Cake, Check, Gem, Share2, Sparkles } from 'lucide-react';
import { birthMonthDay, dailyReading, inSeason, petSign, signById, signDates } from '../../domain/petstrology.mjs';
import { savePetBirthday } from '../../services/careService';
import { PetAvatar, Sheet } from '../../components/UI/AppUI';
import { signGlyph } from './SignTag';
import './Petstrology.css';

// One file per sign, fetched only for the signs a parent's pets actually have.
const loaders = import.meta.glob('./data/*.json');
const loaded = new Map();
function loadReadings(signId) {
  if (!loaded.has(signId)) {
    const request = loaders[`./data/${signId}.json`]().then(module => module.default);
    request.catch(() => loaded.delete(signId));
    loaded.set(signId, request);
  }
  return loaded.get(signId);
}

function Constellation({ sign }) {
  return <svg className="petstro-constellation" viewBox="-6 -6 112 112" aria-hidden="true" focusable="false">
    {sign.lines.map(([from, to]) => <line key={`${from}-${to}`} x1={sign.stars[from][0]} y1={sign.stars[from][1]} x2={sign.stars[to][0]} y2={sign.stars[to][1]} />)}
    {sign.stars.map(([x, y], index) => <circle key={`${x}-${y}`} cx={x} cy={y} r={index % 3 === 0 ? 3 : 2.1} style={{ animationDelay: `${index * .45}s` }} />)}
  </svg>;
}

function Vibe({ label, value }) {
  return <div className="petstro-vibe"><span>{label}</span><span className="petstro-dots" role="img" aria-label={`${value} out of 5`}>{[1, 2, 3, 4, 5].map(step => <i key={step} className={step <= value ? 'is-lit' : ''} />)}</span></div>;
}

function PetSwitcher({ pets, activeId, onChoose }) {
  if (pets.length < 2) return null;
  return <div className="petstro-switcher" role="group" aria-label="Choose a pet for Petstrology">{pets.slice(0, 5).map(([id, pet]) => <button type="button" key={id} aria-pressed={id === activeId} aria-label={`${pet.name}’s Petstrology`} onClick={() => onChoose(id)}><PetAvatar pet={pet} /></button>)}</div>;
}

export default function PetstroCard({ pets = [], selectedId = '', day }) {
  const [chosen, setChosen] = useState('');
  const [state, setState] = useState({ key: '', readings: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [birthday, setBirthday] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => { setChosen(''); }, [selectedId]);
  const entry = pets.find(([id]) => id === chosen) || pets.find(([id]) => id === selectedId) || pets[0];
  const petId = entry?.[0];
  const pet = entry?.[1];
  const sign = petSign(pet?.dateOfBirth);
  useEffect(() => { setBirthday(''); setError(''); setNotice(''); setSheet(false); }, [petId]);
  useEffect(() => {
    if (!sign) return;
    let active = true;
    loadReadings(sign.id).then(readings => { if (active) setState({ key: sign.id, readings, failed: false }); }, () => { if (active) setState({ key: sign.id, readings: null, failed: true }); });
    return () => { active = false; };
  }, [sign?.id, attempt]);
  if (!pet) return null;

  const name = pet.name || 'Your pet';
  const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));
  const switcher = <PetSwitcher pets={pets} activeId={petId} onChoose={setChosen} />;

  if (!sign) {
    const reveal = async event => {
      event.preventDefault();
      if (busy) return;
      setBusy(true); setError('');
      try { await savePetBirthday(petId, birthday); }
      catch (err) { setError(err.code === 'PERMISSION_DENIED' ? 'Their birthday couldn’t be saved here. Add it from their profile instead.' : err.message || 'Their birthday couldn’t be saved. Please try again.'); }
      finally { setBusy(false); }
    };
    return <section className="petstro-card petstro-invite" aria-label={`Petstrology for ${name}`}>
      <div className="petstro-sky" aria-hidden="true"><span className="petstro-wheel">{['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'].map((id, index) => <i key={id} style={{ '--turn': `${index * 30}deg` }}>{signGlyph(signById(id))}</i>)}</span></div>
      <header className="petstro-top"><p className="petstro-eyebrow"><Sparkles size={13} aria-hidden="true" />Petstrology</p>{switcher}</header>
      <h2 className="petstro-invite-title">What’s {name}’s star sign?</h2>
      <p className="petstro-text">Add their birthday to reveal their sign, and a fresh, just-for-fun reading of their day, every day.</p>
      <form className="petstro-form" onSubmit={reveal}>
        <label><span>{name}’s birthday</span><input type="date" required value={birthday} max={day} onChange={event => setBirthday(event.target.value)} /></label>
        <button className="petstro-button is-solid" disabled={busy || !birthday}>{busy ? 'Reading the stars…' : <>Reveal their sign<ArrowRight size={16} aria-hidden="true" /></>}</button>
      </form>
      {error && <p role="alert" className="petstro-error">{error}</p>}
    </section>;
  }

  const ready = state.key === sign.id;
  const reading = ready ? dailyReading(state.readings, day, name) : null;
  const birth = birthMonthDay(pet.dateOfBirth);
  const isBirthday = !!birth && Number(day.slice(5, 7)) === birth[0] && Number(day.slice(8, 10)) === birth[1];
  const season = inSeason(sign, day);
  const share = async () => {
    if (!reading) return;
    const text = `${sign.glyph} ${name}’s Petstrology for ${dateLabel}\nMood: ${reading.mood}\n${reading.text}\nLucky charm: ${reading.lucky}\n\nFind your pet’s star sign on Pawppy`;
    try {
      if (navigator.share) await navigator.share({ title: `${name}’s Petstrology`, text, url: window.location.origin });
      else { await navigator.clipboard.writeText(`${text}: ${window.location.origin}`); setNotice('Copied. Ready to share.'); }
    } catch (err) { if (err?.name !== 'AbortError') setNotice('Sharing isn’t available here.'); }
  };

  return <section className={`petstro-card petstro-${sign.element.toLowerCase()}`} aria-label={`${name}’s Petstrology for today`}>
    <div className="petstro-sky" aria-hidden="true"><Constellation sign={sign} /></div>
    <header className="petstro-top"><p className="petstro-eyebrow"><Sparkles size={13} aria-hidden="true" />Petstrology<span> · {dateLabel}</span></p>{switcher}</header>
    <div className="petstro-body">
      <div className="petstro-main">
        <div className="petstro-identity">
          <span className="petstro-medallion"><PetAvatar pet={pet} /><i aria-hidden="true">{signGlyph(sign)}</i></span>
          <div><p className="petstro-name">{name} is a <strong>{sign.name}</strong></p><p className="petstro-title">{sign.title}<span className="petstro-fun"> · just for fun</span>{isBirthday ? <span className="petstro-flag"><Cake size={12} aria-hidden="true" />Birthday stars</span> : season && <span className="petstro-flag">{sign.name} season</span>}</p></div>
        </div>
        {reading ? <div className="petstro-reading" key={`${petId}:${day}`}>
          <p className="petstro-label">Today’s mood</p>
          <h2>{reading.mood}</h2>
          <p className="petstro-text">{reading.text}</p>
        </div> : state.failed && ready ? <div className="petstro-reading"><p className="petstro-text">The stars are behind a cloud right now.</p><button type="button" className="petstro-button" onClick={() => setAttempt(value => value + 1)}>Look again</button></div>
          : <div className="petstro-reading petstro-loading" role="status" aria-label="Reading today’s stars"><i /><i /><i /></div>}
      </div>
      {reading && <div className="petstro-side">
        <div className="petstro-vibes" aria-label="Today’s vibes">{reading.vibes.map(([label, value]) => <Vibe key={label} label={label} value={value} />)}</div>
        <p className="petstro-lucky"><Gem size={15} aria-hidden="true" /><span><small>Lucky charm</small>{reading.lucky}</span></p>
      </div>}
    </div>
    <footer className="petstro-actions">
      <button type="button" className="petstro-button is-solid" disabled={!reading} onClick={share}><Share2 size={15} aria-hidden="true" /><span>Share<span className="petstro-wide"> today’s stars</span></span></button>
      <button type="button" className="petstro-button" onClick={() => setSheet(true)}><span><span className="petstro-wide">About </span>{sign.name} pets</span><ArrowRight size={15} aria-hidden="true" /></button>
      <small>Just for fun · new every day</small>
    </footer>
    <p className="petstro-notice" role="status">{notice && <><Check size={13} aria-hidden="true" />{notice}</>}</p>
    <Sheet open={sheet} onClose={() => setSheet(false)} title={`${name} is a ${sign.name}`} description={`${sign.title} · ${signDates(sign)}`}>
      <div className="petstro-sheet">
        <div className={`petstro-sheet-hero petstro-${sign.element.toLowerCase()}`}><Constellation sign={sign} /><span aria-hidden="true">{signGlyph(sign)}</span><p>{sign.element} sign</p></div>
        <p className="petstro-sheet-blurb">{sign.blurb}</p>
        <ul className="petstro-traits" aria-label={`${sign.name} traits`}>{sign.traits.map(trait => <li key={trait}>{trait}</li>)}</ul>
        <dl className="petstro-facts">
          <div><dt>Loves</dt><dd>{sign.loves}</dd></div>
          <div><dt>Cosmic besties</dt><dd>{sign.besties.map(id => signById(id)).map(bestie => <span key={bestie.id}><i aria-hidden="true">{signGlyph(bestie)}</i>{bestie.name}</span>)}</dd></div>
        </dl>
        <p className="app-caption">Petstrology is just for fun. It is based on {name}’s birthday and isn’t care or health advice. A new reading appears every day.</p>
      </div>
    </Sheet>
  </section>;
}
