import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, CalendarDays, Check, ChevronDown, Circle, Heart, MapPin, PawPrint, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { auth } from '../../firebase';
import { authUrl } from '../Login/authNavigation.mjs';
import { PawppyBrand, PublicButton } from '../UI/PublicUI';
import heroImage from '../../assets/landing/pawppy-companions-v2.webp';
import heroMobile from '../../assets/landing/pawppy-companions-720.webp';
import './Landing.css';

const SAMPLE = [
  { id: 'breakfast', title: 'Breakfast', petName: 'Milo', time: '08:00', completed: true },
  { id: 'water', title: 'Fresh water', petName: 'Luna', time: '08:30', completed: false },
  { id: 'play', title: 'Play time', petName: 'Milo', time: '18:00', completed: false },
];
const QUESTIONS = [
  ['Do I need to download an app?', 'Start in your browser. When you’re ready, add Pawppy to your home screen. On a supported Android browser, choose Install app. On iPhone, open Pawppy in Safari, tap Share, then Add to Home Screen.'],
  ['Can I use Pawppy with more than one pet?', 'Yes. Bring your pets’ routines together on Home, or filter by pet to focus on one. Each pet has its own care records.'],
  ['Can my family or pet sitter help?', 'Yes. Invite a caregiver to view and record daily care, a viewer to follow along, or a temporary sitter. You can revoke access. Shared daily care includes basic pet profiles and routines, while medical records and expenses stay with the owner.'],
  ['How do reminders work?', 'Opt in to one daily briefing when routines remain open, at a time you choose. Saved health-date reminders and weekly digests have separate settings. Individual activity times organise your daily care list; they do not trigger individual alerts.'],
  ['What does it cost?', 'There is no subscription checkout for the care features in this version. Shop purchases are separate, with prices shown before checkout.'],
  ['Can I make a safety tag for my pet?', 'Yes. Create a printable QR safety card and choose the contact details a finder can see. A finder can call or email you without an account. Turn off the link whenever you like. The card is not a location tracker.'],
  ['Can I share my pet’s memories?', 'Create a weekly card with a favourite photo, a caption and selected milestones. Download the image or share a link friends can open without an account. Private health records are excluded.'],
  ['Does Pawppy have an AI assistant?', 'Pawppy Copilot is an optional beta powered by Google Gemini. Ask general care questions or approve a preview of your own pet’s records for a draft summary. It cannot diagnose, prescribe, or change records. Pawppy does not have a proprietary neural network; veterinary decisions belong with your veterinarian.'],
];

function SampleDay() {
  const [tasks, setTasks] = useState(SAMPLE);
  const [pet, setPet] = useState('All pets');
  const visible = tasks.filter(task => pet === 'All pets' || task.petName === pet);
  const done = visible.filter(task => task.completed).length;
  const complete = done === visible.length;

  return (
    <div className="lp-demo" aria-label="Interactive sample care plan">
      <div className="lp-demo-topline">
        <span className="lp-eyebrow"><span className="lp-dot" />Interactive sample</span>
        <button className="lp-reset" onClick={() => { setTasks(SAMPLE); setPet('All pets'); }}>Reset demo</button>
      </div>
      <div className="lp-demo-heading">
        <div><p className="lp-demo-date">A GOOD DAY STARTS HERE</p><h3>Their day. Sorted.</h3><p>A little care for Milo & Luna.</p></div>
        <div className="lp-progress" style={{ '--progress': `${done / visible.length * 100}%` }} aria-hidden="true"><span>{complete ? <Check size={25} /> : <Heart size={24} />}</span></div>
      </div>
      <div className="lp-demo-filters" role="group" aria-label="Sample pet filter">
        {['All pets', 'Milo', 'Luna'].map(name => (
          <button key={name} aria-pressed={pet === name} onClick={() => setPet(name)}>{name === 'All pets' && <PawPrint size={14} />}{name}</button>
        ))}
      </div>
      <div className="lp-demo-tasks">
        {visible.map(task => (
          <button
            key={task.id}
            className={`lp-demo-task${task.completed ? ' is-complete' : ''}`}
            onClick={() => setTasks(previous => previous.map(item => item.id === task.id ? { ...item, completed: !item.completed } : item))}
            aria-pressed={task.completed}
          >
            <span className="lp-task-check">{task.completed ? <Check size={19} /> : <Circle size={23} strokeWidth={1.3} />}</span>
            <span className="lp-task-info"><strong>{task.title}</strong><span><i className={`lp-pet-dot ${task.petName === 'Luna' ? 'lp-pet-dot-cat' : ''}`} />{task.petName} · Daily care</span></span>
            <span className="lp-task-time">{task.completed ? 'Done' : task.time}</span>
          </button>
        ))}
      </div>
      <div className={`lp-demo-result${complete ? ' is-complete' : ''}`}>
        <Sparkles size={18} aria-hidden="true" />
        <p role="status" aria-live="polite">{done} of {visible.length} sample routines done<span>{complete ? 'A little more peace of mind.' : 'Tap a circle. Feel a little lighter.'}</span></p>
      </div>
      <p className="lp-demo-disclaimer">Fictional pets. Your demo changes reset when you leave.</p>
    </div>
  );
}

const FEATURES = [
  { icon: MapPin, className: 'nearby', title: 'Their world, right nearby.', description: 'Find local walkers, hospitals and groomers. Discover public pet profiles around your neighbourhood.', link: 'Find your neighbourhood pack' },
  { icon: CalendarDays, className: 'care', title: 'A little less “did I?”', description: 'Meals, walks, fresh water. Keep daily routines together and see what’s already done.', link: 'Try a sample day', href: '#try-today' },
  { icon: Heart, className: 'health', title: 'Their story, all together.', description: 'Keep vaccination records, weight updates and visit notes close, for every pet.', link: 'Start their care record' },
  { icon: Users, className: 'family', title: 'Good care takes a team.', description: 'Bring family or a trusted sitter into daily care, with access you stay in control of.', link: 'Bring your people together' },
];

export default function Landing() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const signup = authUrl(search, true);
  useEffect(() => auth.onAuthStateChanged(user => {
    if (user && (user.emailVerified || !user.providerData.some(provider => provider.providerId === 'password'))) navigate('/today', { replace: true });
  }), [navigate]);

  return <div className="pawppy-landing public-surface">
    <a className="lp-skip" href="#landing-content">Skip to content</a>
    <header className="lp-nav lp-shell">
      <PawppyBrand />
      <nav className="lp-nav-links" aria-label="Main"><a href="#how-it-works">Why Pawppy</a><a href="#try-today">Take a look</a><a href="#questions">FAQs</a></nav>
      <div className="lp-nav-actions"><Link to={authUrl(search)} className="lp-sign-in">Sign in</Link><PublicButton to={signup} className="lp-nav-cta" arrow={false}>Get started</PublicButton></div>
    </header>

    <section className="lp-hero lp-shell" id="landing-content" aria-labelledby="landing-title">
      <div className="lp-hero-copy">
        <p className="lp-eyebrow"><PawPrint size={16} aria-hidden="true" /> A little care. A lot of love.</p>
        <h1 id="landing-title">Your pet’s world,<br />in one <span>happy place.</span></h1>
        <p className="lp-hero-description">Nearby care, new pet friends and your everyday routines. Discover a happier pet life, all in one place.</p>
        <div className="lp-hero-actions"><PublicButton to={signup}>Create free account</PublicButton><a href="#how-it-works" className="lp-explore">Explore Pawppy <ArrowRight size={18} aria-hidden="true" /></a></div>
        <p className="lp-hero-note"><ShieldCheck size={17} aria-hidden="true" />Start in your browser. Add your pet whenever you’re ready.</p>
        <div className="lp-hero-benefits"><span><Check size={16} />All your pets</span><span><Check size={16} />Your care team</span><span><Check size={16} />On any device</span></div>
      </div>
      <div className="lp-hero-art">
        <div className="lp-portrait-backdrop" aria-hidden="true" />
        <img className="lp-hero-image" src={heroMobile} srcSet={`${heroMobile} 720w, ${heroImage} 1254w`} sizes="(max-width: 767px) calc(100vw - 64px), 540px" width="1254" height="1254" fetchPriority="high" alt="A golden retriever and a ginger cat sitting side by side" />
        <span className="lp-art-heart" aria-hidden="true"><Heart size={40} strokeWidth={1.6} /></span>
        <div className="lp-art-label"><PawPrint size={17} aria-hidden="true" />Life’s better together.</div>
        <div className="lp-floating-care"><span className="lp-floating-icon"><Check size={21} /></span><div><small>A LITTLE PREVIEW</small><strong>Fresh water. Happy pet.</strong><span>One small moment of care.</span></div><Heart size={20} aria-hidden="true" /></div>
      </div>
    </section>

    <div className="lp-promise-strip"><div className="lp-shell"><span>Pet Parent Operating System</span><p>For the everyday things.<br className="lp-mobile-break" /> And the ones who mean everything.</p><PawPrint size={27} aria-hidden="true" /></div></div>

    <section className="lp-shell lp-section" id="how-it-works" aria-labelledby="features-title">
      <div className="lp-section-heading"><p className="lp-eyebrow">MORE LIFE. LESS MENTAL LOAD.</p><h2 id="features-title">Big love. Little everyday things.</h2><p>From a nearby vet to a new walking buddy, find a home for every part of pet life.</p></div>
      <div className="lp-feature-grid">{FEATURES.map(({ icon: Icon, className, title, description, link, href }) => <article className={`lp-feature lp-feature-${className}`} key={title}>
        <span className="lp-feature-icon"><Icon size={26} aria-hidden="true" /></span><h3>{title}</h3><p>{description}</p>
        {href ? <a href={href}>{link}<ArrowRight size={18} /></a> : <Link to={signup}>{link}<ArrowRight size={18} /></Link>}
      </article>)}</div>
    </section>

    <section className="lp-demo-section" id="try-today" aria-labelledby="demo-title"><div className="lp-shell lp-demo-layout">
      <div className="lp-demo-copy"><p className="lp-eyebrow"><Sparkles size={17} aria-hidden="true" />SMALL MOMENTS. WELL CARED FOR.</p><h2 id="demo-title">Their day, sorted.<br /><span>Your mind, a little lighter.</span></h2><p>Who’s had breakfast? Is their water fresh? Try a sample day with Milo and Luna. A little tap keeps everyone in the loop.</p><div className="lp-demo-footnote"><Bell size={23} aria-hidden="true" /><p>A gentle nudge, when you want one.<span>Optional daily briefings and health-date reminders, with preferences and quiet hours.</span></p></div><PublicButton to={signup}>Make it yours</PublicButton></div>
      <SampleDay />
    </div></section>

    <section className="lp-shell lp-section lp-get-started" aria-labelledby="steps-title"><div><p className="lp-eyebrow">AT YOUR PACE. IN YOUR OWN WAY.</p><h2 id="steps-title">A small start.<br />A lovely routine.</h2><p>No big setup. Just a little more room for what matters.</p><PublicButton to={signup}>Create free account</PublicButton></div>
      <ol>{[['Make yourself at home', 'Create your account with email or Google.'], ['Introduce your pet', 'Add a name and pet type when you’re ready. The rest can come later.'], ['Find your everyday rhythm', 'Choose a routine, record care and invite a trusted helping hand.']].map(([title, description], index) => <li key={title}><span>0{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol>
    </section>

    <section className="lp-faq lp-shell lp-section" id="questions" aria-labelledby="faq-title"><div><p className="lp-eyebrow">A LITTLE MORE CLARITY</p><h2 id="faq-title">Good questions.<br />Honest answers.</h2><p>Everything you need to feel at home.</p></div><div className="lp-faq-list">{QUESTIONS.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={19} aria-hidden="true" /></summary><p>{answer}</p></details>)}</div></section>

    <section className="lp-closing lp-shell"><div><span className="lp-closing-icon"><PawPrint size={30} aria-hidden="true" /></span><p className="lp-eyebrow">FOR THE ONES WHO MAKE YOUR WORLD BETTER</p><h2>Here’s to a life well loved.</h2><p>Care, connect and enjoy more of the everyday, together.</p><PublicButton to={signup}>Create free account</PublicButton></div><Heart className="lp-closing-heart" size={145} strokeWidth={1} aria-hidden="true" /></section>
    <footer className="lp-footer lp-shell"><div><PawppyBrand /><p>A little care. A lot of love.</p></div><nav aria-label="Support and legal"><Link to="/contact-us">Contact</Link><Link to="/privacy-policy">Privacy</Link><Link to="/terms-and-conditions">Terms</Link><Link to={authUrl(search)}>Sign in</Link></nav><p>Made for life together.</p></footer>
  </div>;
}
