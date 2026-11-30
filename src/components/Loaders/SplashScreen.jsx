import React from 'react';
import { PawPrint } from 'lucide-react';
import './SplashScreen.css';

export default function SplashScreen({ launch = false, leaving = false }) {
  return <div className={`app-splash pawppy-splash ${launch ? 'is-launch' : ''} ${leaving ? 'is-leaving' : ''}`} role="status" aria-label="Opening Pawppy" data-launch-splash={launch || undefined}>
    <div className="splash-orbit" aria-hidden="true"><span /><span /><div className="splash-logo"><PawPrint size={54} strokeWidth={1.8} /></div></div>
    <div className="splash-brand">pawppy<span aria-hidden="true">.</span></div>
    <p className="splash-tagline">Their world. Always with you.</p>
    <div className="splash-words" aria-label="Care. Track. Communicate."><span>Care</span><i aria-hidden="true" /><span>Track</span><i aria-hidden="true" /><span>Communicate</span></div>
    <div className="splash-progress" aria-hidden="true"><span /></div>
  </div>;
}
