import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, BookOpen, Camera, Heart, MapPin, PawPrint, Search, ShieldCheck, ShoppingBag, Sparkles, Users } from 'lucide-react';
import companions from '../../assets/landing/pawppy-companions-720.webp';
import { PetAvatar } from '../UI/AppUI';
import { FeatureLinks } from '../UI/FeatureUI';
import './DiscoveryHome.css';

export function HomeIntro({ user = {}, now = new Date(), timeZone = 'Asia/Kolkata', pets = [] }) {
  const name = (user.displayName || '').trim().split(/\s+/)[0];
  const hour = Number(new Intl.DateTimeFormat('en', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(now));
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const date = new Intl.DateTimeFormat('en', { timeZone, weekday: 'long', month: 'short', day: 'numeric' }).format(now);
  return <header className="home-intro native-home-intro"><div className="home-intro-copy"><p className="native-eyebrow">{greeting}{name ? `, ${name}` : ''} <span aria-hidden="true">✦</span></p><h1>A good day,<br />together.</h1><p>{pets.length ? 'A little care. A new discovery. More time with your favourite companion.' : 'Find nearby care, meet pet friends and make their everyday a little happier.'}</p><time dateTime={now.toISOString()} className="native-home-date">{date}</time></div><div className="native-companion-art"><img src={companions} alt="A dog and cat, your everyday companions" fetchPriority="high" /><span aria-hidden="true"><Heart size={17} /></span></div></header>;
}

const groups = [
  { number: '01', kicker: 'Their everyday, made easier', title: 'More care. Less keeping track.', description: 'Build little routines and keep the important things together.', items: [
    { to: '/care', icon: Heart, title: 'Health & care', detail: 'Records, weight and vet visits', tone: 'coral' },
    { to: '/reminders', icon: Bell, title: 'Never miss a little thing', detail: 'Daily routines and saved reminders' },
    { to: '/family', icon: Users, title: 'Your circle of care', detail: 'Share the day with family and sitters', tone: 'green' },
    { to: '/copilot', icon: Sparkles, title: 'A helping paw', detail: 'Explore your care questions · AI beta' },
  ] },
  { number: '02', kicker: 'Life is better with a pack', title: 'Find your people. And their pets.', description: 'Share the joyful bits. Lend a helping paw when it matters.', items: [
    { to: '/community', icon: Camera, title: 'Stories worth sharing', detail: 'Real moments from pet parents' },
    { to: '/adopt-pets', icon: PawPrint, title: 'A home. A whole new life.', detail: 'Meet pets looking for their people', tone: 'coral' },
    { to: '/lost-and-found', icon: Search, title: 'Help them get home', detail: 'Report or look for a lost pet', tone: 'green' },
    { to: '/place-tagging', icon: MapPin, title: 'Your next favourite spot', detail: 'Find and share pet-friendly places' },
  ] },
  { number: '03', kicker: 'Make room for a little fun', title: 'New things to wag about.', description: 'A curious mind, a shared adventure, a small treat. Take your pick.', items: [
    { to: '/learn', icon: BookOpen, title: 'Learn a little together', detail: 'Pet care quizzes and useful guides', tone: 'green' },
    { to: '/challenge', icon: Camera, title: 'Show their best side', detail: 'Join a photo challenge', tone: 'coral' },
    { to: '/shop', icon: ShoppingBag, title: 'Little things they’ll love', detail: 'Browse food, toys and essentials' },
    { to: '/saved', icon: ShieldCheck, title: 'Keep the good finds', detail: 'Return to your saved discoveries' },
  ] },
];
export function FeatureSections({ search = '', pet }) {
  const matching = groups.map(group => ({ ...group, items: group.items.filter(item => `${item.title} ${item.detail}`.toLowerCase().includes(search.trim().toLowerCase())) })).filter(group => group.items.length);
  return <div className="home-feature-sections"><section className="native-memory-card"><div className="native-memory-art">{pet ? <PetAvatar pet={pet} /> : <Camera size={34} aria-hidden="true" />}</div><div><p className="native-eyebrow">The good bits deserve a home</p><h2>{pet ? `Today with ${pet.name}.` : 'Every pet has a story.'}</h2><p>A silly face. A favourite spot. Save a moment you’ll love coming back to.</p><Link to={pet ? `/community?compose=1&pet=${encodeURIComponent(pet.id)}` : '/community'} className="app-text-button">{pet ? 'Keep a little memory' : 'Meet the community'}<ArrowRight size={16} /></Link></div></section>{matching.map(group => <section key={group.number} className="home-feature-section"><div className="discovery-section-heading"><div><p className="discovery-kicker">{group.kicker}</p><h2>{group.title}</h2><p>{group.description}</p></div><span className="home-section-number" aria-hidden="true">{group.number}</span></div><FeatureLinks items={group.items} label={group.kicker} /></section>)}{!matching.length && <p className="app-notice" role="status">No features match this search. Try care, reminders, stories or shop.</p>}<aside className="home-closing-note"><PawPrint size={28} aria-hidden="true" /><div><h2>A place for every part of pet life.</h2><p>Start with one little thing. Pawppy grows with you and your pet.</p></div><Link to="/my-pets?picker=true&add=1" className="app-button app-button-secondary">Add your pet <ArrowRight size={16} /></Link></aside></div>;
}
