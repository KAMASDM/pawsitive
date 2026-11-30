import { useEffect, useRef, useState } from 'react';
import { useJsApiLoader } from '@react-google-maps/api';
const libraries = ['places'];
function MapsLoader({ onError }) {
  const { loadError } = useJsApiLoader({ googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY, libraries, preventGoogleFontsLoading: true });
  useEffect(() => { if (loadError) onError(); }, [loadError, onError]);
  return null;
}
export default function MapsBootstrap() {
  const [attempt, setAttempt] = useState(0);
  const failed = useRef(false);
  useEffect(() => {
    const retry = () => {
      if (!failed.current || !navigator.onLine) return;
      failed.current = false;
      setAttempt(value => value + 1);
    };
    window.addEventListener('online', retry);
    window.addEventListener('pawppy:retry-maps', retry);
    return () => { window.removeEventListener('online', retry); window.removeEventListener('pawppy:retry-maps', retry); };
  }, []);
  return <MapsLoader key={attempt} onError={() => { failed.current = true; }} />;
}
