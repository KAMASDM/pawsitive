import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import SplashScreen from './SplashScreen';

export default function LaunchSplash() {
  const [show, setShow] = useState(true);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.dataset.pawppyLaunching = 'true';
    const frame = document.querySelector('.app-frame');
    const wasInert = frame?.inert;
    if (frame) frame.inert = true;
    const finish = () => {
      setShow(false);
      delete document.documentElement.dataset.pawppyLaunching;
      if (frame) frame.inert = wasInert || false;
      window.dispatchEvent(new Event('pawppy:launch-ready'));
    };
    const fade = setTimeout(() => setLeaving(true), reduced ? 120 : 1550);
    const end = setTimeout(finish, reduced ? 180 : 1850);
    return () => { clearTimeout(fade); clearTimeout(end); delete document.documentElement.dataset.pawppyLaunching; if (frame) frame.inert = wasInert || false; };
  }, []);
  return show ? createPortal(<SplashScreen launch leaving={leaving} />, document.body) : null;
}
