import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, type AppCheck } from 'firebase/app-check';
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  type Auth,
} from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

// Firebase web public config (keys are public by design, safe to hardcode)
const firebaseConfig = {
  apiKey: 'AIzaSyB-I09e6gbqMs-grtBwdJiooSC-Ood9l0E',
  authDomain: 'lifeos-76407.firebaseapp.com',
  projectId: 'lifeos-76407',
  storageBucket: 'lifeos-76407.firebasestorage.app',
  messagingSenderId: '47424744666',
  appId: '1:47424744666:web:42cb2c47a23bf5e39649e3',
};

const runtimeEnvironment = (import.meta as ImportMeta & {
  env?: Record<string, string | undefined>;
}).env;
const processEnvironment = (globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
}).process?.env;
const useFirebaseEmulators =
  runtimeEnvironment?.VITE_USE_FIREBASE_EMULATORS === 'true' ||
  processEnvironment?.LIFEOS_USE_FIREBASE_EMULATORS === 'true';
const emulatorHost =
  runtimeEnvironment?.VITE_FIREBASE_EMULATOR_HOST ||
  processEnvironment?.FIREBASE_EMULATOR_HOST ||
  '127.0.0.1';
const activeFirebaseConfig = useFirebaseEmulators
  ? { ...firebaseConfig, authDomain: 'localhost', projectId: 'demo-lifeos' }
  : firebaseConfig;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let appCheck: AppCheck | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = getApps().find((candidate) => candidate.name === '[DEFAULT]') || initializeApp(activeFirebaseConfig);
  const recaptchaSiteKey = runtimeEnvironment?.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY;
  const appCheckDebug = runtimeEnvironment?.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN === 'true';
  if (!useFirebaseEmulators && !recaptchaSiteKey) {
    console.warn('[LifeOS] App Check is not initialized. Set VITE_RECAPTCHA_ENTERPRISE_SITE_KEY and register the matching reCAPTCHA Enterprise site key in Firebase Console before enabling enforcement.');
  }
  if (!useFirebaseEmulators && recaptchaSiteKey) {
    if (appCheckDebug && typeof window !== 'undefined') {
      (globalThis as typeof globalThis & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }
  auth = getAuth(app);
  db = getFirestore(app);
  if (useFirebaseEmulators) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, emulatorHost, 8080);
  }
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, appCheck, auth, db, googleProvider };
