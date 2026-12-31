import { useCallback, useEffect, useState } from 'react';
import { Check, Clock3, Search, UserPlus, Users, X } from 'lucide-react';
import type { AuthUserInfo, Screen } from '../../types';
import {
  cancelFriendRequest,
  claimUsername,
  getFriendRequests,
  getFriends,
  normalizeUsername,
  removeFriend,
  respondToFriendRequest,
  searchProfiles,
  sendFriendRequest,
  type FriendRequest,
  type SocialProfile,
} from '../../lib/social';

interface SocialScreenProps {
  user: AuthUserInfo | null;
  onNavigate: (screen: Screen) => void;
  username: string;
  onUsernameUpdated: (username: string) => void;
  onShowToast: (message: string, tone?: 'green' | 'blue' | 'purple' | 'gold' | 'red') => void;
}

export function SocialScreen({ user, onNavigate, username, onUsernameUpdated, onShowToast }: SocialScreenProps) {
  const [handle, setHandle] = useState(username);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<SocialProfile[]>([]);
  const [friends, setFriends] = useState<SocialProfile[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'friends' | 'requests'>('friends');

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [nextFriends, nextRequests] = await Promise.all([getFriends(user.uid), getFriendRequests(user.uid)]);
      setFriends(nextFriends);
      setRequests(nextRequests);
    } catch (error) {
      onShowToast(error instanceof Error ? error.message : 'Could not load social data.', 'red');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, onShowToast]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const term = normalizeUsername(search);
    if (!user || term.length < 2) { setResults([]); return; }
    let active = true;
    const timer = window.setTimeout(() => {
      void searchProfiles(term, user.uid).then((items) => { if (active) setResults(items); })
        .catch((error) => { if (active) onShowToast(error instanceof Error ? error.message : 'Search failed.', 'red'); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, user?.uid, onShowToast]);

  const saveUsername = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const next = await claimUsername(user.uid, handle, user.displayName || 'LifeOS user', user.photoURL || '');
      setHandle(next);
      onUsernameUpdated(next);
      onShowToast('Username saved!', 'green');
    } catch (error) {
      onShowToast(error instanceof Error ? error.message : 'Could not save username.', 'red');
    } finally { setBusy(false); }
  };

  const sendRequest = async (profile: SocialProfile) => {
    if (!user) return;
    setBusy(true);
    try {
      await sendFriendRequest(user.uid, profile, normalizeUsername(username));
      onShowToast('Friend request sent.', 'green');
      setResults((items) => items.filter((item) => item.uid !== profile.uid));
      await refresh();
    } catch (error) {
      onShowToast(error instanceof Error ? error.message : 'Could not send request.', 'red');
    } finally { setBusy(false); }
  };

  const respond = async (request: FriendRequest, accept: boolean) => {
    setBusy(true);
    try {
      await respondToFriendRequest(request, accept);
      onShowToast(accept ? 'Friend request accepted.' : 'Request declined.', accept ? 'green' : 'blue');
      await refresh();
    } catch (error) {
      onShowToast(error instanceof Error ? error.message : 'Could not update request.', 'red');
    } finally { setBusy(false); }
  };

  const cancel = async (request: FriendRequest) => {
    setBusy(true);
    try { await cancelFriendRequest(request); await refresh(); }
    catch (error) { onShowToast(error instanceof Error ? error.message : 'Could not cancel request.', 'red'); }
    finally { setBusy(false); }
  };

  const incoming = requests.filter((item) => item.toUid === user?.uid);
  const outgoing = requests.filter((item) => item.fromUid === user?.uid);

  if (!user) {
    return <section className="lifeos-social-screen mx-auto w-full max-w-2xl px-4 py-8 text-center"><Users className="mx-auto h-10 w-10 text-feather-green" /><h1 className="mt-3 text-2xl font-extrabold text-on-surface">Your LifeOS community</h1><p className="mt-2 text-sm font-semibold text-on-surface-muted">Sign in to create a username, find friends, and manage requests.</p><button type="button" onClick={() => onNavigate('auth')} className="mt-4 rounded-2xl bg-feather-green px-5 py-3 text-sm font-extrabold text-white">Sign in</button></section>;
  }

  return (
    <section className="lifeos-social-screen mx-auto w-full max-w-2xl space-y-5 px-4 pb-28 pt-5 md:px-8">
      <header className="space-y-1"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-feather-green-text">LifeOS community</p><h1 className="text-2xl font-extrabold text-on-surface">Friends</h1><p className="text-sm font-semibold text-on-surface-muted">Connect using a public username. Your email and private LifeOS data stay private.</p></header>

      <section className="rounded-[24px] border-2 border-border-subtle bg-surface p-4 shadow-sm">
        <h2 className="text-base font-extrabold text-on-surface">Your public username</h2>
        <p className="mt-1 text-xs font-semibold text-on-surface-muted">3–20 characters · letters, numbers, underscores</p>
        <div className="mt-3 flex gap-2">
          <div className="flex min-w-0 flex-1 items-center rounded-2xl border-2 border-border-subtle bg-surface-subtle px-3"><span className="font-bold text-on-surface-muted">@</span><input aria-label="Username" value={handle} onChange={(event) => setHandle(event.target.value)} maxLength={20} autoCapitalize="none" className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm font-bold text-on-surface outline-none" /></div>
          <button type="button" disabled={busy || !handle.trim()} onClick={() => void saveUsername()} className="rounded-2xl bg-feather-green px-4 text-sm font-extrabold text-white disabled:opacity-50">Save</button>
        </div>
      </section>

      <section className="rounded-[24px] border-2 border-border-subtle bg-surface p-4 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-on-surface"><Search className="h-5 w-5 text-feather-green" /> Find people</h2>
        <div className="mt-3 flex items-center gap-2 rounded-2xl border-2 border-border-subtle bg-surface-subtle px-3"><Search className="h-4 w-4 text-on-surface-muted" /><input aria-label="Search username" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by username..." className="min-w-0 flex-1 bg-transparent py-3 text-sm font-semibold text-on-surface outline-none" /></div>
        <div className="mt-3 space-y-2">
          {results.map((profile) => <div key={profile.uid} className="flex items-center gap-3 rounded-2xl bg-surface-subtle p-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-feather-green-tint text-sm font-extrabold text-feather-green-text">{profile.photoURL ? <img src={profile.photoURL} alt="" className="h-full w-full object-cover" /> : profile.displayName.slice(0,1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-on-surface">{profile.displayName}</p><p className="text-xs font-semibold text-on-surface-muted">@{profile.username}</p></div><button type="button" disabled={busy} onClick={() => void sendRequest(profile)} aria-label={`Add ${profile.username}`} className="rounded-xl bg-feather-green px-3 py-2 text-xs font-extrabold text-white disabled:opacity-50"><UserPlus className="h-4 w-4" /></button></div>)}
          {search.trim().length >= 2 && results.length === 0 && <p className="py-2 text-center text-xs font-semibold text-on-surface-muted">No matching users found yet.</p>}
        </div>
      </section>

      <section className="rounded-[24px] border-2 border-border-subtle bg-surface p-4 shadow-sm">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface-subtle p-1">
          <button type="button" onClick={() => setActiveTab('friends')} className={`rounded-xl py-2.5 text-sm font-extrabold ${activeTab === 'friends' ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-muted'}`}>Friends ({friends.length})</button>
          <button type="button" onClick={() => setActiveTab('requests')} className={`rounded-xl py-2.5 text-sm font-extrabold ${activeTab === 'requests' ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-muted'}`}>Requests ({incoming.length + outgoing.length})</button>
        </div>
        {activeTab === 'friends' ? <div className="mt-3 space-y-2">{friends.map((friend) => <div key={friend.uid} className="flex items-center gap-3 rounded-2xl bg-surface-subtle p-3"><div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-macaw-blue-tint text-sm font-extrabold text-macaw-blue-text">{friend.photoURL ? <img src={friend.photoURL} alt="" className="h-full w-full object-cover" /> : friend.displayName.slice(0,1).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-on-surface">{friend.displayName}</p><p className="text-xs font-semibold text-on-surface-muted">@{friend.username}</p></div><button type="button" disabled={busy} onClick={async () => { if (window.confirm('Remove this friend?')) { await removeFriend(user.uid, friend.uid); await refresh(); } }} className="rounded-xl border border-border-subtle px-3 py-2 text-xs font-bold text-on-surface-muted">Remove</button></div>)}{!loading && friends.length === 0 && <p className="py-6 text-center text-sm font-semibold text-on-surface-muted">Your friends will appear here.</p>}</div> : <div className="mt-3 space-y-4"><div><h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-on-surface-muted">Incoming</h3>{incoming.map((request) => <div key={request.id} className="mb-2 flex items-center gap-2 rounded-2xl bg-surface-subtle p-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-on-surface">@{request.fromUsername}</p><p className="text-xs text-on-surface-muted">Wants to connect</p></div><button type="button" disabled={busy} onClick={() => void respond(request,true)} aria-label="Accept request" className="rounded-xl bg-feather-green p-2 text-white"><Check className="h-4 w-4" /></button><button type="button" disabled={busy} onClick={() => void respond(request,false)} aria-label="Decline request" className="rounded-xl border border-border-subtle p-2 text-on-surface-muted"><X className="h-4 w-4" /></button></div>)}{incoming.length === 0 && <p className="text-xs font-semibold text-on-surface-muted">No incoming requests.</p>}</div><div><h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-on-surface-muted">Sent</h3>{outgoing.map((request) => <div key={request.id} className="mb-2 flex items-center gap-2 rounded-2xl bg-surface-subtle p-3"><Clock3 className="h-4 w-4 text-on-surface-muted" /><span className="min-w-0 flex-1 truncate text-sm font-bold text-on-surface">@{request.toUsername}</span><button type="button" disabled={busy} onClick={() => void cancel(request)} className="text-xs font-extrabold text-cardinal-red-text">Cancel</button></div>)}{outgoing.length === 0 && <p className="text-xs font-semibold text-on-surface-muted">No sent requests.</p>}</div></div>}
      </section>
    </section>
  );
}
