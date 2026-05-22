import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Fallback configuration if the configuration file is empty or not yet provisioned
let firebaseConfig: any = null;

try {
  // Try to load the config. Since the file is generated synchronously by AI Studio setup,
  // we attempt to fetch it or use variables if present.
  // @ts-ignore
  firebaseConfig = import.meta.glob('/firebase-applet-config.json', { eager: true });
  if (firebaseConfig && Object.keys(firebaseConfig).length > 0) {
    const key = Object.keys(firebaseConfig)[0];
    firebaseConfig = firebaseConfig[key].default || firebaseConfig[key];
  }
} catch (e) {
  console.log('Firebase config not found, using Local storage fallback.');
}

// Check if we have a valid configuration
const isFirebaseConfigured = firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== 'YOUR_API_KEY';

let app;
let db: any = null;
let auth: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);
  } catch (err) {
    console.error('Failed to initialize Firebase SDK', err);
  }
}

export { db, auth, isFirebaseConfigured };
