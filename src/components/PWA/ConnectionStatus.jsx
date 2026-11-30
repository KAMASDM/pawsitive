import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
export default function ConnectionStatus() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update); window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);
  return online ? null : <div role="status" className="app-connection-status"><WifiOff size={18} aria-hidden="true" /><p>You’re offline. Saved screens may open; reconnect to load and save care.</p></div>;
}
