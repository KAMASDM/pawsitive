import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageCircle, Search, UserRound } from 'lucide-react';
import { auth } from '../../firebase';
import { APP_TABS, activeTab } from './navigation';

export default function BottomNavigation() {
  const { pathname } = useLocation();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [user, setUser] = useState(auth.currentUser);
  const [avatarFailed, setAvatarFailed] = useState(false);
  useEffect(() => auth.onAuthStateChanged(setUser), []);
  useEffect(() => setAvatarFailed(false), [user?.photoURL]);
  useEffect(() => {
    let previousY = Math.max(0, window.scrollY);
    let frame;
    setCompact(false);
    const update = () => {
      frame = undefined;
      const y = Math.max(0, window.scrollY);
      const difference = y - previousY;
      if (y < 48) { setCompact(false); previousY = y; }
      else if (Math.abs(difference) >= 10) { setCompact(difference > 0); previousY = y; }
    };
    const scroll = () => { if (frame === undefined) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', scroll, { passive: true });
    return () => { window.removeEventListener('scroll', scroll); if (frame !== undefined) cancelAnimationFrame(frame); };
  }, [pathname]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const sync = () => {
      const editing = document.activeElement?.matches('input, textarea, [contenteditable="true"]');
      setKeyboardOpen(Boolean(editing && viewport && window.innerHeight - viewport.height > 150));
    };
    viewport?.addEventListener('resize', sync);
    document.addEventListener('focusin', sync);
    document.addEventListener('focusout', sync);
    return () => { viewport?.removeEventListener('resize', sync); document.removeEventListener('focusin', sync); document.removeEventListener('focusout', sync); };
  }, []);
  return <nav className={`app-tabbar ${compact ? 'is-compact' : ''} ${keyboardOpen ? 'is-keyboard-open' : ''}`} aria-label="Main navigation" onFocusCapture={() => setCompact(false)}><ul>{APP_TABS.map(({ label, path, icon }) => {
    const Icon = path === '/discover' ? Search : path === '/community' ? MessageCircle : icon;
    return <li key={path}><Link to={path} aria-label={label} title={label} aria-current={activeTab(pathname) === path ? 'page' : undefined}>{path === '/profile' ? <span className="tab-profile-avatar">{user?.photoURL && !avatarFailed ? <img src={user.photoURL} alt="" onError={() => setAvatarFailed(true)} /> : <UserRound size={19} aria-hidden="true" />}</span> : <Icon aria-hidden="true" />}<span className="tab-label">{label}</span></Link></li>;
  })}</ul></nav>;
}
