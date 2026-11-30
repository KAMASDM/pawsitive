import { trackProductEvent } from '../../services/productAnalytics';
import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, LockKeyhole, Users, X } from 'lucide-react';
import { push, ref } from 'firebase/database';
import { auth, database } from '../../firebase';
import { Sheet } from '../UI/AppUI';

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];
const readFile = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('That file could not be read. Choose it again.'));
  reader.readAsDataURL(file);
});

export default function CreatePostModal({ isOpen, onClose, pet }) {
  const [caption, setCaption] = useState('');
  const [media, setMedia] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const guard = useRef(false);
  const selection = useRef(0);
  useEffect(() => { if (!isOpen) { selection.current++; setError(''); } }, [isOpen]);
  const select = async event => {
    const file = event.target.files?.[0];
    const token = ++selection.current;
    setError('');
    if (!file) return;
    if (!TYPES.includes(file.type)) { setError('Choose a JPG, PNG, WebP, GIF, MP4 or WebM file.'); return; }
    if (file.size > 1024 * 1024) { setError('Choose a file smaller than 1 MB. Your original file stays on your device.'); return; }
    try { const data = await readFile(file); if (selection.current === token) setMedia({ data, type: file.type.startsWith('video/') ? 'video' : 'image', name: file.name }); }
    catch (err) { setError(err.message); }
    event.target.value = '';
  };
  const publish = async event => {
    event.preventDefault();
    if (guard.current) return;
    if (!media) { setError('Add a photo or video before publishing.'); return; }
    if (!navigator.onLine) { setError('Reconnect to publish. Your draft is still here.'); return; }
    if (!pet?.id || pet.userId && pet.userId !== auth.currentUser?.uid) { setError('Choose one of your own pets.'); return; }
    guard.current = true; setBusy(true); setError('');
    try {
      await push(ref(database, `petPosts/${pet.id}`), { petId: pet.id, caption: caption.trim(), mediaUrl: media.data, mediaType: media.type, timestamp: Date.now(), likes: [], comments: {} });
      trackProductEvent('memory_created', 'community');
      setCaption(''); setMedia(null); onClose();
    } catch { setError('Your memory couldn’t be saved. Try again; your draft is still here.'); }
    finally { guard.current = false; setBusy(false); }
  };
  return <Sheet open={isOpen} onClose={onClose} busy={busy} title="Create a memory" description={`A little moment for ${pet?.name || 'your pet'}. Your pet’s profile privacy controls who can see it.`}>
    {error && <p className="app-notice app-notice-error" role="alert">{error}</p>}
    <form onSubmit={publish} className="memory-form">
      {media ? <div className="memory-preview">{media.type === 'video' ? <video src={media.data} controls playsInline aria-label="Selected video preview" /> : <img src={media.data} alt="Selected memory preview" />}<button type="button" className="app-icon-button" aria-label="Remove selected media" disabled={busy} onClick={() => { selection.current++; setMedia(null); }}><X size={20} /></button></div> : <label className="memory-upload"><ImagePlus size={32} aria-hidden="true" /><strong>Add a photo or video</strong><span>Up to 1 MB · JPG, PNG, WebP, GIF, MP4 or WebM</span><input type="file" accept={TYPES.join(',')} onChange={select} disabled={busy} aria-label="Photo or video" /></label>}
      <label className="app-field">Write a caption<textarea className="app-input" rows={4} value={caption} onChange={event => setCaption(event.target.value)} placeholder="A little moment worth remembering…" maxLength={500} disabled={busy} /><span className="app-caption">{caption.length}/500</span></label>
      <p className="memory-privacy">{pet?.privacy?.isPrivate ? <LockKeyhole size={18} /> : <Users size={18} />}<span>{pet?.privacy?.isPrivate ? 'Private profile · visible to you' : 'Shared profile · visible to people who can view your pet’s profile'}</span></p>
      <div className="app-form-actions"><button type="button" className="app-text-button" disabled={busy} onClick={onClose}>Keep draft & close</button><button className="app-button" disabled={busy}>{busy ? 'Publishing…' : 'Publish memory'}</button></div>
    </form>
  </Sheet>;
}
