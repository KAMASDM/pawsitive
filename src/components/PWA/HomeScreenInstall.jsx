import React, { useEffect, useState } from 'react';
import { Download, Plus, Share, Smartphone, X } from 'lucide-react';
import { Sheet } from '../UI/AppUI';
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const hidden = () => { try { return Date.now() - Number(localStorage.getItem('pawppy:install-later')) < 7 * 86400000; } catch { return false; } };
export default function HomeScreenInstall({ eligible = true, always = false }) {
  const [installed, setInstalled] = useState(standalone);
  const [dismissed, setDismissed] = useState(hidden);
  const [prompt, setPrompt] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const mode = window.matchMedia('(display-mode: standalone)');
    const sync = () => setInstalled(standalone());
    const onInstalled = () => { setInstalled(true); setPrompt(null); setOpen(false); };
    const capture = event => { event.preventDefault(); setPrompt(event); };
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', onInstalled);
    mode.addEventListener?.('change', sync);
    return () => { window.removeEventListener('beforeinstallprompt', capture); window.removeEventListener('appinstalled', onInstalled); mode.removeEventListener?.('change', sync); };
  }, []);
  if (installed || !eligible || (!always && dismissed)) return null;
  const install = async () => {
    setError('');
    if (!prompt) { setOpen(true); return; }
    setBusy(true);
    try { await prompt.prompt(); const choice = await prompt.userChoice; if (choice.outcome === 'accepted') setDismissed(true); else setOpen(true); }
    catch { setOpen(true); setError('Your browser couldn’t start installation. You can use its menu instead.'); }
    finally { setPrompt(null); setBusy(false); }
  };
  return <><section className="native-install-card" aria-label="Add Pawppy to your Home Screen"><span><Smartphone size={24} aria-hidden="true" /></span><div><h2>A little closer, every day.</h2><p>Add Pawppy to your Home Screen and open your pet’s world in a tap.</p><button className="app-text-button" disabled={busy} onClick={install}><Plus size={15} />{busy ? 'Opening install options…' : 'Add to Home Screen'}</button></div>{!always && <button className="app-icon-button" aria-label="Remind me about installation later" onClick={() => { setDismissed(true); try { localStorage.setItem('pawppy:install-later', String(Date.now())); } catch { /* Optional preference. */ } }}><X size={16} /></button>}</section>
    <Sheet open={open} onClose={() => setOpen(false)} title="Keep Pawppy close" description="Open Pawppy from your Home Screen, with its own app window on supported browsers.">{error && <p className="app-notice app-notice-error" role="alert">{error}</p>}<div className="app-action-list"><div className="app-action-row"><Share size={23} aria-hidden="true" /><div className="app-row-copy"><strong>On iPhone or iPad</strong><small>Open Pawppy in Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.</small></div></div><div className="app-action-row"><Download size={23} aria-hidden="true" /><div className="app-row-copy"><strong>On Android</strong><small>Open your browser’s menu and choose Install app or Add to Home screen. Follow the browser’s instructions.</small></div></div></div><p className="app-caption mt-5">Your account stays the same. If an install option is unavailable, you can keep using Pawppy in your browser.</p></Sheet></>;
}
