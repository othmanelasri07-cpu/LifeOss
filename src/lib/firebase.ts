import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  type Auth,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

// Firebase web public config (keys are public by design, safe to hardcode)
const firebaseConfig = {
  apiKey: 'AIzaSyB-I09e6gbqMs-grtBwdJiooSC-Ood9l0E',
  authDomain: 'lifeos-76407.firebaseapp.com',
  projectId: 'lifeos-76407',
  storageBucket: 'lifeos-76407.firebasestorage.app',
  messagingSenderId: '47424744666',
  appId: '1:47424744666:web:42cb2c47a23bf5e39649e3',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { app, auth, db, googleProvider };
