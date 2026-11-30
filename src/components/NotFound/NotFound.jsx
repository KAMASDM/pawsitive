import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, PawPrint } from 'lucide-react';
import { auth } from '../../firebase';
export default function NotFound() {
  return <div className="app-page app-page-narrow"><section className="app-panel feature-not-found"><span><PawPrint size={44} aria-hidden="true" /></span><p className="app-eyebrow">404 · A LITTLE DETOUR</p><h1>Let’s find your way home.</h1><p>This page may have moved or the link may have changed. Your saved care is still with your account.</p><div><Link className="app-button" to={auth.currentUser ? '/today' : '/'}>Go home</Link><Link className="app-button app-button-secondary" to={auth.currentUser ? '/discover' : '/login'}><Compass size={18} />{auth.currentUser ? 'Explore Pawppy' : 'Sign in'}</Link></div></section></div>;
}
