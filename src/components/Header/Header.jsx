import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { onValue, ref } from 'firebase/database';
import { Bell, PawPrint, Search, Settings2, Plus, Heart, Camera } from 'lucide-react';
import { auth, database } from '../../firebase';
import { triggerSearch } from '../Search/GlobalSearch';
import { APP_TABS, activeTab } from './navigation';
import BottomNavigation from './BottomNavigation';
import { PawppyBrand, PublicButton } from '../UI/PublicUI';
import { ActionRow, Sheet } from '../UI/AppUI';

export default function Header() {
  const { pathname } = useLocation();
  const [user, setUser] = useState(auth.currentUser);
  const [unread, setUnread] = useState(0);
  const [quickAdd, setQuickAdd] = useState(false);
  useEffect(() => setQuickAdd(false), [pathname]);
  useEffect(() => auth.onAuthStateChanged(setUser), []);
  useEffect(() => {
    if (!user) { setUnread(0); return; }
    return onValue(ref(database, `users/${user.uid}/unreadNotifications`), snapshot => setUnread(Number(snapshot.val()) || 0), () => setUnread(0));
  }, [user]);
  if (pathname === '/' || pathname === '/login' || pathname === '/onboarding') return null;
  if (!user) return ['/privacy-policy', '/terms-and-conditions', '/cookie-policy', '/contact-us'].includes(pathname)
    ? <header className="app-toolbar public-surface"><div className="app-toolbar-inner"><PawppyBrand /><PublicButton to="/login?signup=1" arrow={false}>Get started</PublicButton></div></header>
    : null;
  return <>
    <header className="app-toolbar"><div className="app-toolbar-inner">
      <Link to="/today" className="app-wordmark" aria-label="Pawppy Home"><PawPrint aria-hidden="true" strokeWidth={2.2} />pawppy</Link>
      <nav className="app-desktop-nav" aria-label="Main navigation">{APP_TABS.map(({ label, path }) => <Link key={path} to={path} aria-current={activeTab(pathname) === path ? 'page' : undefined}>{label}</Link>)}</nav>
      <div className="app-toolbar-actions"><button type="button" onClick={() => setQuickAdd(true)} className="app-icon-button app-quick-add" aria-label="Add to Pawppy"><Plus size={21} /></button><button type="button" onClick={triggerSearch} className="app-icon-button" aria-label="Search Pawppy"><Search size={21} /></button><Link to="/notifications" className="app-icon-button app-notification-link" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}><Bell size={21} />{unread > 0 && <span className="app-unread" aria-hidden="true">{unread > 9 ? '9+' : unread}</span>}</Link><Link to="/settings" className="app-icon-button" aria-label="Settings" data-toolbar-settings><Settings2 size={21} /></Link></div>
    </div></header>
    <BottomNavigation />
    <Sheet open={quickAdd} onClose={() => setQuickAdd(false)} title="A little more for your pet" description="Choose what you’d like to add."><div onClick={() => setQuickAdd(false)} className="app-action-list"><ActionRow to="/my-pets?picker=true&add=1" icon={PawPrint} title="Add a pet" detail="A place for another little companion" /><ActionRow to="/today?add=1" icon={Heart} title="Add a daily routine" detail="Meals, water, walks and more" /><ActionRow to="/community?compose=1" icon={Camera} title="Share a memory" detail="Add a photo or video to your pet’s story" /></div></Sheet>
  </>;
}
