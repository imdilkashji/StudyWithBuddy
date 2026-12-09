import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { config, isFirebaseConfigured } from '../constants/config';

export const isFirebaseReady = isFirebaseConfigured();

if (!isFirebaseReady) {
  console.warn(
    '[StudyWithBuddy] Firebase credentials not found in frontend/.env — running in Local Study Mode.'
  );
}

const firebaseConfig = isFirebaseReady
  ? config.firebase
  : {
      apiKey: 'AIzaSyLocalModeFallbackInitKey0000000000',
      authDomain: 'local-study-mode.firebaseapp.com',
      projectId: 'local-study-mode',
      storageBucket: 'local-study-mode.firebasestorage.app',
      messagingSenderId: '000000000000',
      appId: '1:000000000000:web:0000000000000000000000',
    };

const app = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
