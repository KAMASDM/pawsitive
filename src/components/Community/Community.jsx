import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { limitToLast, onValue, orderByChild, query, ref } from 'firebase/database';
import { httpsCallable } from 'firebase/functions';
import { Camera, Heart, Plus, Users } from 'lucide-react';
import { auth, database, functions } from '../../firebase';
import { storyPosts } from '../../domain/storyData.mjs';
import { publicProfile } from '../../services/profileData';
import useOwnPets from '../../hooks/useOwnPets';
import { EmptyState, PageHeader, PageLoading } from '../UI/AppUI';
import { FeatureLinks, FilterChips, PetSwitcher, RetryNotice } from '../UI/FeatureUI';
const PostCard = lazy(() => import('../PetProfile/PostCard'));
const CreatePostModal = lazy(() => import('../PetProfile/CreatePostModal'));

export default function Community() {
  const [params, setParams] = useSearchParams();
  const own = useOwnPets();
  const [tab, setTab] = useState(params.get('compose') ? 'mine' : 'community');
  const [petId, setPetId] = useState(params.get('pet') || '');
  const [mineState, setMine] = useState({ petId: '', posts: [] });
  const [mineError, setMineError] = useState('');
  const [mineAttempt, setMineAttempt] = useState(0);
  const [feed, setFeed] = useState([]);
  const [busy, setBusy] = useState(false);
  const [feedError, setFeedError] = useState('');
  const [hasMore, setHasMore] = useState(true);
  const [composer, setComposer] = useState(false);
  const next = useRef({ queue: [], cursor: null, started: false, failed: [] });
  const live = useRef(true);
  const loading = useRef(false);
  const selected = own.list.find(pet => pet.id === petId) || own.list[0];
  const mine = mineState.petId === selected?.id ? mineState.posts : [];
  const error = tab === 'community' ? feedError : mineError;
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => {
    setMineError('');
    if (!selected) return;
    return onValue(query(ref(database, `petPosts/${selected.id}`), orderByChild('timestamp'), limitToLast(30)), snapshot => {
      setMine({ petId: selected.id, posts: storyPosts(snapshot.val()) });
    }, () => setMineError('Your memories could not be loaded. Please try again.'));
  }, [selected?.id, mineAttempt]);
  useEffect(() => {
    if (params.get('compose') && selected && !own.loading) { setTab('mine'); setComposer(true); setParams({}, { replace: true }); }
  }, [params, selected?.id, own.loading, setParams]);

  const load = useCallback(async (retryFailed = false) => {
    if (loading.current) return;
    loading.current = true; setBusy(true); setFeedError('');
    try {
      const state = next.current;
      let pages = 0;
      while (!state.queue.length && (!state.started || state.cursor) && pages < 3 && !(retryFailed && state.failed.length)) {
        const { data } = await httpsCallable(functions, 'listPublicPets', { timeout: 20000 })({ cursor: state.cursor });
        if (!live.current) return;
        const cursor = data?.nextCursor || null;
        if (state.started && cursor && cursor === state.cursor) throw new Error('Directory did not advance.');
        state.queue = Object.entries(data?.pets || {}).flatMap(([ownerId, pets]) => Object.entries(pets || {}).filter(([, pet]) => pet && pet.privacy?.isPrivate !== true && ownerId !== auth.currentUser?.uid).map(([id, pet]) => ({ ...pet, id, userId: ownerId })));
        state.cursor = cursor; state.started = true; pages++;
      }
      const batch = retryFailed && state.failed.length ? state.failed.splice(0, 6) : state.queue.splice(0, 6);
      const results = await Promise.allSettled(batch.map(async pet => {
        const bundle = await publicProfile(pet.userId, pet.id);
        if (!bundle?.pet || bundle.pet.privacy?.isPrivate === true) return [];
        return storyPosts(bundle.posts).slice(0, 4).map(post => ({ post, pet: { ...bundle.pet, id: pet.id, userId: pet.userId }, owner: bundle.owner || {} }));
      }));
      if (!live.current) return;
      const failed = batch.filter((_, index) => results[index].status === 'rejected' && !['functions/not-found', 'functions/permission-denied'].includes(results[index].reason?.code));
      state.failed = [...new Map([...state.failed, ...failed].map(pet => [`${pet.userId}:${pet.id}`, pet])).values()];
      const additions = results.filter(result => result.status === 'fulfilled').flatMap(result => result.value);
      setFeed(previous => [...new Map([...previous, ...additions].map(item => [`${item.pet.userId}:${item.pet.id}:${item.post.id}`, item])).values()].sort((a,b) => b.post.timestamp - a.post.timestamp));
      setHasMore(Boolean(state.queue.length || state.cursor || state.failed.length));
      if (failed.length) setFeedError(additions.length ? 'Some stories couldn’t load. You can keep browsing or try them again.' : 'Shared stories couldn’t load right now. Please try again.');
    } catch { if (live.current) setFeedError('Shared stories couldn’t load right now. Check your connection and try again.'); }
    finally { loading.current = false; if (live.current) setBusy(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return <div className="app-page"><PageHeader eyebrow="Life is better together" title="Community & stories" description="Real moments from shared pet profiles, and a home for your own memories." action={<button className="app-button" onClick={() => { setTab('mine'); setComposer(true); }}><Plus size={18} />Create a memory</button>} />
    <section className="native-community-intro"><span aria-hidden="true"><Camera size={30} /></span><div><h2>Little moments. Your kind of people.</h2><p>A window-seat nap. A muddy-paw walk. Share what made you smile today.</p>{selected ? <button className="app-text-button" onClick={() => { setTab('mine'); setComposer(true); }}>Save a moment with {selected.name}</button> : <Link className="app-text-button" to="/my-pets?picker=true&add=1">Introduce your pet</Link>}</div></section>
    <FilterChips label="Story feed" value={tab} onChange={setTab} options={[{ value: 'community', label: 'Shared stories' }, { value: 'mine', label: 'My pets’ memories' }]} />
    {error && <RetryNotice onRetry={tab === 'community' ? () => load(true) : () => setMineAttempt(value => value + 1)}>{error}</RetryNotice>}
    {tab === 'community' ? <>
      {!feed.length && busy ? <PageLoading label="Loading shared stories…" /> : !feed.length && !error ? <section className="app-panel"><EmptyState icon={Users} title="A community story is on its way">Only posts from shared profiles appear here. Your private pet records stay private.</EmptyState></section> : <div className="feature-post-grid"><Suspense fallback={<PageLoading />}>{feed.map(({ post, pet, owner }) => <PostCard key={`${pet.id}:${post.id}`} post={post} pet={pet} owner={owner} currentUser={auth.currentUser} isOwner={false} />)}</Suspense></div>}
      {hasMore && <div className="feature-load-more"><button className="app-button app-button-secondary" disabled={busy} onClick={() => load(!next.current.queue.length && !next.current.cursor && next.current.failed.length > 0)}>{busy ? 'Loading…' : 'Load more shared profiles'}</button></div>}
    </> : own.loading ? <PageLoading /> : own.error ? <RetryNotice onRetry={own.retry}>{own.error}</RetryNotice> : !selected ? <section className="app-panel"><EmptyState icon={Camera} title="Their first memory starts with a profile" action={<Link className="app-button" to="/my-pets?picker=true&add=1">Add a pet</Link>}>You can browse shared stories without adding a pet.</EmptyState></section> : <>
      <PetSwitcher pets={own.list} value={selected.id} onChange={setPetId} />
      <p className="app-caption mb-6">{selected.privacy?.isPrivate ? 'Private profile · these memories are visible to you.' : 'Shared profile · people who can view your pet’s profile can see these memories.'} <Link className="underline" to={`/my-pets/${selected.id}`}>Manage profile</Link></p>
      {!mine.length ? <section className="app-panel"><EmptyState icon={Camera} title={`A little moment for ${selected.name}`} action={<button className="app-button" onClick={() => setComposer(true)}>Create their first memory</button>}>A photo, a video, a day worth remembering.</EmptyState></section> : <div className="feature-post-grid"><Suspense fallback={<PageLoading />}>{mine.map(post => <PostCard key={post.id} post={post} pet={selected} owner={{ displayName: auth.currentUser.displayName || 'You' }} currentUser={auth.currentUser} isOwner />)}</Suspense></div>}
    </>}
    <FeatureLinks items={[{ to: '/challenge', icon: Camera, title: 'Photo challenges', detail: 'Join the current challenge' }, { to: '/adopt-pets', icon: Heart, title: 'Adoption', detail: 'Meet pets looking for a home', tone: 'coral' }, { to: '/family', icon: Users, title: 'Your care team', detail: 'Bring your people together', tone: 'green' }, { to: '/learn', icon: Heart, title: 'Learn together', detail: 'Quizzes and useful guides' }]} />
    <p className="app-caption feature-section">Shared stories are personal experiences. For concerns about a post, <Link className="underline" to="/contact-us?topic=community">contact Pawppy</Link>. Veterinary advice belongs with your vet.</p>
    {selected && <Suspense fallback={null}><CreatePostModal key={selected.id} isOpen={composer} onClose={() => setComposer(false)} pet={selected} /></Suspense>}
  </div>;
}
