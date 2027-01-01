import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, ShieldCheck } from 'lucide-react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Translations } from '../i18n/translations';
import { isUsernameAvailable } from '../lib/social';

const AVATARS = [
  'https://api.dicebear.com/9.x/adventurer/svg?seed=LifeOS-A',
  'https://api.dicebear.com/9.x/adventurer/svg?seed=LifeOS-B',
  'https://api.dicebear.com/9.x/adventurer/svg?seed=LifeOS-C',
  'https://api.dicebear.com/9.x/adventurer/svg?seed=LifeOS-D',
  'https://api.dicebear.com/9.x/adventurer/svg?seed=LifeOS-E',
];

interface PublicIdentityCardProps {
  lang?: 'en' | 'fr' | 'ar';
  userId: string;
  username: string;
  displayName: string;
  photoURL: string;
  t: Translations;
  onSave: (username: string, avatar: string) => Promise<void>;
}

export function PublicIdentityCard({ lang: langProp, userId, username, displayName, photoURL, t, onSave }: PublicIdentityCardProps) {
  const [handle, setHandle] = useState(username);
  const [avatar, setAvatar] = useState(photoURL || AVATARS[0]);
  const [status, setStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [privacySaved, setPrivacySaved] = useState(false);
  const [message, setMessage] = useState('');
  const [messageTone, setMessageTone] = useState<'ok' | 'error'>('ok');
  const [visibility, setVisibility] = useState<'public' | 'friends' | 'private'>('public');
  const [showStats, setShowStats] = useState(true);
  const [allowRequests, setAllowRequests] = useState(true);
  const [allowChallenges, setAllowChallenges] = useState(true);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [photoError, setPhotoError] = useState('');

  // A photo from the device is scaled down to 256px and stored as a JPEG data
  // URL, so it fits comfortably in the profile document and loads instantly.
  const useOwnPhoto = (file: File) => {
    setPhotoError('');
    if (!file.type.startsWith('image/')) {
      setPhotoError(lang.startsWith('ar') ? 'اختر صورة.' : lang.startsWith('fr') ? 'Choisissez une image.' : 'Pick an image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const side = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
        setAvatar(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => setPhotoError(lang.startsWith('ar') ? 'تعذر قراءة الصورة.' : lang.startsWith('fr') ? 'Impossible de lire cette image.' : 'Could not read that image.');
      img.src = String(reader.result || '');
    };
    reader.onerror = () => setPhotoError(lang.startsWith('ar') ? 'تعذر قراءة الصورة.' : lang.startsWith('fr') ? 'Impossible de lire cette image.' : 'Could not read that image.');
    reader.readAsDataURL(file);
  };

  useEffect(() => setHandle(username), [username]);

  useEffect(() => {
    if (!db) return;
    let active = true;
    void getDoc(doc(db, 'socialSettings', userId)).then((snapshot) => {
      if (!active || !snapshot.exists()) return;
      const data = snapshot.data();
      if (data.visibility === 'public' || data.visibility === 'friends' || data.visibility === 'private') setVisibility(data.visibility);
      if (typeof data.showStats === 'boolean') setShowStats(data.showStats);
      if (typeof data.allowRequests === 'boolean') setAllowRequests(data.allowRequests);
      if (typeof data.allowChallenges === 'boolean') setAllowChallenges(data.allowChallenges);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [userId]);

  const savePrivacy = async () => {
    if (!db) {
      setMessageTone('error');
      setMessage(lang.startsWith('ar') ? 'تعذر حفظ إعدادات الخصوصية.' : lang.startsWith('fr') ? 'Impossible d’enregistrer la confidentialité.' : 'Could not save privacy settings.');
      return;
    }
    setSavingPrivacy(true);
    setMessage('');
    setPrivacySaved(false);
    const payload = { ownerUid: userId, visibility, showStats, allowRequests, allowChallenges, updatedAt: serverTimestamp() };
    try {
      await Promise.all([
        setDoc(doc(db, 'socialSettings', userId), payload, { merge: true }),
        setDoc(doc(db, 'publicProfiles', userId), {
          visibility, showStats, allowRequests, allowChallenges, updatedAt: serverTimestamp(),
        }, { merge: true }),
      ]);
      setMessageTone('ok');
      setMessage(lang.startsWith('ar') ? 'تم حفظ إعدادات الخصوصية.' : lang.startsWith('fr') ? 'Confidentialité enregistrée.' : 'Privacy settings saved.');
      setPrivacySaved(true);
      window.setTimeout(() => setPrivacySaved(false), 2600);
    } catch {
      setMessageTone('error');
      setMessage(lang.startsWith('ar') ? 'تعذر حفظ إعدادات الخصوصية.' : lang.startsWith('fr') ? 'Impossible d’enregistrer la confidentialité.' : 'Could not save privacy settings.');
    } finally {
      setSavingPrivacy(false);
    }
  };
  useEffect(() => {
    const candidate = handle.trim().replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(candidate)) { setStatus('invalid'); return; }
    setStatus('checking');
    const timer = window.setTimeout(() => {
      void isUsernameAvailable(candidate, userId)
        .then((available) => setStatus(available ? 'available' : 'taken'))
        .catch(() => setStatus('invalid'));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [handle, userId]);

  const save = async () => {
    const candidate = handle.trim().replace(/^@/, '').toLowerCase();
    if (status !== 'available') return;
    setSaving(true);
    setSaved(false);
    setMessage('');
    try {
      // Only after the write resolves does the button claim a save.
      await onSave(candidate, avatar);
      setMessageTone('ok');
      setMessage(t.socialUsernameSaved);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2600);
    } catch {
      setMessageTone('error');
      setMessage(t.socialActionError);
    } finally {
      setSaving(false);
    }
  };

  // Follow the app's language, never the DOM attribute: they can disagree and
  // that is how Arabic leaked into an English screen.
  const lang = (langProp || 'en').toLowerCase();
  const avatarLabel = lang.startsWith('ar') ? 'الصورة الرمزية' : lang.startsWith('fr') ? 'Avatar' : 'Avatar';
  const availableLabel = lang.startsWith('ar') ? 'اسم المستخدم متاح' : lang.startsWith('fr') ? 'Nom disponible' : 'Username available';
  const takenLabel = lang.startsWith('ar') ? 'اسم المستخدم مستخدم بالفعل' : lang.startsWith('fr') ? 'Nom déjà utilisé' : 'Username is taken';
  const checkingLabel = lang.startsWith('ar') ? 'جارٍ التحقق…' : lang.startsWith('fr') ? 'Vérification…' : 'Checking…';
  const invalidLabel = lang.startsWith('ar') ? 'استخدم 3 إلى 20 حرفاً أو رقماً أو شرطة سفلية' : lang.startsWith('fr') ? '3 à 20 lettres minuscules, chiffres ou tirets bas' : 'Use 3–20 lowercase letters, numbers or underscores';

  return (
    <section className="rounded-[20px] border-2 border-b-[4px] border-border-subtle bg-surface p-4 space-y-3">
      <div className="flex items-center gap-3">
        <img src={avatar} alt="" className="h-14 w-14 shrink-0 rounded-2xl border-2 border-feather-green bg-feather-green-tint object-cover" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-extrabold text-on-surface">{displayName || username}</h2>
          <p dir="ltr" className="truncate text-xs font-bold text-on-surface-muted">@{username}</p>
          <p className="mt-1 text-[11px] font-semibold text-on-surface-muted">{visibility === 'private' ? (lang.startsWith('ar') ? 'ملفك خاص' : lang.startsWith('fr') ? 'Profil privé' : 'Private profile') : visibility === 'friends' ? (lang.startsWith('ar') ? 'مرئي للأصدقاء فقط' : lang.startsWith('fr') ? 'Visible par vos amis' : 'Visible to friends') : (lang.startsWith('ar') ? 'ملف عام' : lang.startsWith('fr') ? 'Profil public' : 'Public profile')}{showStats ? (lang.startsWith('ar') ? ' · يظهر في لوحة الصدارة' : lang.startsWith('fr') ? ' · Visible dans le classement' : ' · Shown on leaderboards') : (lang.startsWith('ar') ? ' · مخفي من لوحة الصدارة' : lang.startsWith('fr') ? ' · Masqué du classement' : ' · Hidden from leaderboards')}</p>
        </div>
        <ShieldCheck className="h-5 w-5 shrink-0 text-feather-green-text" />
      </div>
      <div className="space-y-2 border-t border-border-subtle pt-3">
        <p className="text-[11px] font-extrabold tracking-wider text-on-surface-muted">{lang.startsWith('ar') ? 'خصوصية الملف الشخصي' : lang.startsWith('fr') ? 'Visibilité du profil' : 'Profile visibility'}</p>
        {(['public', 'friends', 'private'] as const).map((value) => (
          <label key={value} className="flex min-h-10 items-center gap-2 rounded-xl bg-surface-subtle px-3 text-xs font-bold text-on-surface">
            <input type="radio" name="identity-visibility" checked={visibility === value} onChange={() => setVisibility(value)} />
            {value === 'public' ? (lang.startsWith('ar') ? 'Public' : lang.startsWith('fr') ? 'Public' : 'Public') : value === 'friends' ? (lang.startsWith('ar') ? 'الأصدقاء فقط' : lang.startsWith('fr') ? 'Amis uniquement' : 'Friends only') : (lang.startsWith('ar') ? 'خاص' : lang.startsWith('fr') ? 'Privé' : 'Private')}
          </label>
        ))}
        <label className="flex min-h-10 items-center gap-2 rounded-xl bg-surface-subtle px-3 text-xs font-bold text-on-surface">
          <input type="checkbox" checked={showStats} onChange={(event) => setShowStats(event.target.checked)} />
          {lang.startsWith('ar') ? 'إظهار ملفي في لوحة الصدارة' : lang.startsWith('fr') ? 'Afficher mon profil dans le classement' : 'Show my profile on leaderboards'}
        </label>
        <button type="button" disabled={savingPrivacy} onClick={() => void savePrivacy()} className="min-h-11 w-full rounded-xl bg-feather-green-fill px-3 text-xs font-extrabold text-white disabled:opacity-50">
          {savingPrivacy ? (lang.startsWith('ar') ? 'جارٍ الحفظ…' : lang.startsWith('fr') ? 'Enregistrement…' : 'Saving…') : privacySaved ? (<span className="inline-flex items-center justify-center gap-1.5"><Check className="h-4 w-4" />{lang.startsWith('ar') ? 'تم الحفظ' : lang.startsWith('fr') ? 'Enregistré' : 'Saved'}</span>) : (lang.startsWith('ar') ? 'حفظ الخصوصية' : lang.startsWith('fr') ? 'Enregistrer la confidentialité' : 'Save privacy')}
        </button>
      </div>
      <div>
        <p className="mb-2 text-[11px] font-extrabold tracking-wider text-on-surface-muted">{lang.startsWith('ar') ? 'تغيير الصورة الرمزية' : lang.startsWith('fr') ? 'Changer l’avatar' : 'Change Avatar'}</p>
        <div className="grid grid-cols-5 gap-2">
          {AVATARS.map((src, index) => <button key={src} type="button" onClick={() => setAvatar(src)} aria-pressed={avatar === src} aria-label={avatarLabel + ' ' + (index + 1)} className={`aspect-square overflow-hidden rounded-2xl border-2 p-1 ${avatar === src ? 'border-feather-green bg-feather-green-tint' : 'border-border-subtle bg-surface-subtle'}`}><img src={src} alt="" className="h-full w-full rounded-xl object-cover"/></button>)}
        </div>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label={lang.startsWith('ar') ? 'اختر صورة من جهازك' : lang.startsWith('fr') ? 'Choisir une photo sur votre appareil' : 'Choose a photo from your device'}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) useOwnPhoto(file);
            event.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-border-subtle bg-surface px-4 text-sm font-extrabold text-on-surface"
        >
          <ImagePlus className="h-4 w-4 text-feather-green-text" aria-hidden="true" />
          {lang.startsWith('ar') ? 'استخدم صورة من جهازك' : lang.startsWith('fr') ? 'Utiliser une photo de votre appareil' : 'Use a photo from your device'}
        </button>
        {photoError && <p role="alert" className="mt-1 text-xs font-bold text-cardinal-red-text">{photoError}</p>}
      </div>
      <div className="border-t border-border-subtle pt-3">
        <h3 className="text-sm font-extrabold text-on-surface">{t.socialYourUsername}</h3>
        <p className="mt-0.5 text-[11px] font-semibold text-on-surface-muted">{t.socialUsernameHelp}</p>
      </div>
      <label className="block text-[11px] font-extrabold tracking-wider text-on-surface-muted" htmlFor="public-identity-username">{lang.startsWith('ar') ? 'تغيير اسم المستخدم' : lang.startsWith('fr') ? 'Changer le nom d’utilisateur' : 'Change Username'}</label>
      <div className="field-shell flex min-h-12 items-center gap-2 rounded-2xl border-2 border-border-subtle bg-surface-subtle px-3 focus-within:border-feather-green">
        <span dir="ltr" className="font-extrabold text-on-surface-muted">@</span>
        <input id="public-identity-username" dir="ltr" value={handle} onChange={(event) => { setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0,20)); setMessage(''); }} maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent py-3 text-sm font-extrabold text-on-surface outline-none"/>
      </div>
      <p aria-live="polite" className={`text-xs font-bold ${status === 'available' ? 'text-feather-green-text' : status === 'taken' || status === 'invalid' ? 'text-cardinal-red-text' : 'text-on-surface-muted'}`}>{status === 'checking' ? checkingLabel : status === 'available' ? availableLabel : status === 'taken' ? takenLabel : status === 'invalid' ? invalidLabel : ''}</p>
      {status === 'idle' && <p className="text-[11px] font-semibold text-on-surface-muted">{t.socialLettersOnly}</p>}
      <button type="button" disabled={saving || status !== 'available'} onClick={() => void save()} className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold text-white transition-colors disabled:opacity-50 ${saved ? 'bg-feather-green-fill' : 'bg-feather-green-fill'}`}>{saving ? t.socialSaving : saved ? (<><Check className="h-4 w-4" />{lang.startsWith('ar') ? 'تم الحفظ' : lang.startsWith('fr') ? 'Enregistré' : 'Saved'}</>) : (<><Check className="h-4 w-4"/>{t.socialSave}</>)}</button>
      {message && <p role="status" aria-live="polite" className={`text-xs font-bold ${messageTone === 'error' ? 'text-cardinal-red-text' : 'text-feather-green-text'}`}>{message}</p>}
    </section>
  );
}
