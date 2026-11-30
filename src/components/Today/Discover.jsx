import React, { useEffect, useState } from 'react';
import { Camera, Compass, Heart, MapPin, Search, ShoppingBag, Sparkles, Users, BookOpen, Bell, PawPrint, ShieldCheck } from 'lucide-react';
import { EmptyState, PageHeader } from '../UI/AppUI';
import { FeatureLinks, FilterChips } from '../UI/FeatureUI';
import { onValue, ref } from 'firebase/database';
import { auth, database } from '../../firebase';
import NearbyDiscovery from './NearbyDiscovery';

const destinations = [
  { to: '/care', icon: Heart, title: 'Health & care', detail: 'Records, weight and saved dates', category: 'care', tone: 'coral' },
  { to: '/reminders', icon: Bell, title: 'Reminders', detail: 'Your everyday care, organised', category: 'care' },
  { to: '/resource', icon: MapPin, title: 'Places & services', keywords: 'resources resource veterinary veterinarian walker walkers walking grooming boarding training pet stores nearby', detail: 'Find vets, groomers and more', category: 'places', tone: 'green' },
  { to: '/place-tagging', icon: Compass, title: 'Pet-friendly places', detail: 'Discover and share a favourite spot', category: 'places' },
  { to: '/adopt-pets', icon: PawPrint, title: 'Adoption', detail: 'Pets looking for their people', category: 'connect', tone: 'coral' },
  { to: '/community', icon: Users, title: 'Community & stories', detail: 'Real memories from shared profiles', category: 'connect' },
  { to: '/lost-and-found', icon: Search, title: 'Lost & found', detail: 'Help a pet find their way home', category: 'connect', tone: 'green' },
  { to: '/nearby-mates', icon: Users, title: 'Breeding connections', detail: 'Pets listed as available for mating', category: 'connect' },
  { to: '/learn', icon: BookOpen, title: 'Learn together', detail: 'Quizzes, care guidance and help', category: 'learn' },
  { to: '/challenge', icon: Camera, title: 'Photo challenges', detail: 'Share a favourite little moment', category: 'connect', tone: 'coral' },
  { to: '/quiz', icon: Sparkles, title: 'Pet quizzes', detail: 'Learn something new together', category: 'learn', tone: 'green' },
  { to: '/shop', icon: ShoppingBag, title: 'Shop for your pet', detail: 'Food, toys and everyday essentials', category: 'shop' },
];
export default function Discover() {
  const [user, setUser] = useState({});
  useEffect(() => onValue(ref(database, `users/${auth.currentUser.uid}`), snapshot => setUser(snapshot.val() || {}), () => setUser({})), []);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const matches = destinations.filter(item => (category === 'all' || item.category === category) && `${item.title} ${item.detail} ${item.keywords || ''}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <div className="app-page"><PageHeader eyebrow="Beyond the everyday" title="Discover their world" description="Nearby care, new friends and little adventures. Start in your neighbourhood." />
    <NearbyDiscovery user={user} expanded />
    <div className="home-care-heading"><p className="discovery-kicker">There’s more to their world</p><h2>Find your next little thing.</h2><p>Explore every part of Pawppy, from daily care to new adventures.</p></div>
    <label className="feature-search"><Search size={21} aria-hidden="true" /><span className="sr-only">Search Pawppy features</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Care, adoption, places, stories…" type="search" /></label>
    <FilterChips label="Discovery categories" value={category} onChange={setCategory} options={[['all','All'],['care','Care'],['places','Places'],['connect','Connect'],['learn','Learn'],['shop','Shop']].map(([value,label]) => ({value,label}))} />
    <p className="feature-section-label" role="status">{matches.length} {matches.length === 1 ? 'place' : 'places'} to start</p>
    {matches.length ? <FeatureLinks items={matches} label="Discover Pawppy features" /> : <section className="app-panel"><EmptyState icon={Search} title="No matches just yet" action={<button className="app-button app-button-secondary" onClick={() => { setSearch(''); setCategory('all'); }}>Clear filters</button>}>Try another word or explore a different category.</EmptyState></section>}
    <div className="app-notice"><ShieldCheck size={18} className="inline mr-2" />Your location and push permissions are only requested when you choose to use them.</div>
  </div>;
}
