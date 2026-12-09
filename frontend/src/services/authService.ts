import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db, isFirebaseReady } from '../lib/firebase';
import { cacheProfile, getCachedProfile } from '../lib/offlineCache';
import { useAuthStore } from '../stores/authStore';
import type { UserProfile } from '../types';

export const LOCAL_USER_KEY = '@swb_local_user';

export async function signInLocally(
  displayName = 'Student',
  email = 'student@studywithbuddy.local'
): Promise<UserProfile> {
  const uid = `local-${email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
  const now = new Date().toISOString();
  const existing = await getCachedProfile();
  const profile: UserProfile =
    existing && existing.uid === uid
      ? existing
      : {
          uid,
          email,
          displayName,
          onboardingComplete: false,
          colorTheme: 'bright_notebook',
          colorMode: 'light',
          createdAt: now,
          updatedAt: now,
        };

  const localUser = { uid, email, displayName: profile.displayName } as unknown as User;
  await AsyncStorage.setItem(LOCAL_USER_KEY, JSON.stringify({ uid, email, displayName: profile.displayName }));
  await cacheProfile(profile);
  useAuthStore.getState().setUser(localUser);
  useAuthStore.getState().setProfile(profile);
  useAuthStore.getState().setLoading(false);
  return profile;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<UserProfile> {
  if (!isFirebaseReady) {
    return signInLocally(displayName, email);
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName });

  const profile: UserProfile = {
    uid: cred.user.uid,
    email,
    displayName,
    onboardingComplete: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await createUserDocument(cred.user.uid, email, displayName);
  } catch {
    // Auth succeeded; Firestore may block until rules are deployed — still let user continue
  }

  return profile;
}

export async function signInWithEmail(email: string, password: string) {
  if (!isFirebaseReady) {
    const inferredName = email.split('@')[0] || 'Student';
    return signInLocally(inferredName, email);
  }
  return signInWithEmailAndPassword(auth, email, password);
}

export async function resetPassword(email: string) {
  if (!isFirebaseReady) {
    throw new Error('Password reset emails require Firebase configuration in frontend/.env. Use Local Study Mode instead.');
  }
  return sendPasswordResetEmail(auth, email);
}

export async function logout() {
  await AsyncStorage.removeItem(LOCAL_USER_KEY).catch(() => {});
  if (isFirebaseReady) {
    return signOut(auth);
  }
}

/** Google sign-in in browser — uses Firebase popup (no extra Client ID in .env) */
export async function signInWithGoogleWeb() {
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  await ensureUserDocument(
    result.user.uid,
    result.user.email ?? '',
    result.user.displayName ?? 'Student'
  );
  return result;
}

/** Google sign-in on phone via ID token from Expo AuthSession */
export async function signInWithGoogleIdToken(idToken: string) {
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  await ensureUserDocument(
    result.user.uid,
    result.user.email ?? '',
    result.user.displayName ?? 'Student'
  );
  return result;
}

async function ensureUserDocument(uid: string, email: string, displayName: string) {
  const existing = await getDoc(doc(db, 'users', uid));
  if (!existing.exists()) {
    try {
      await createUserDocument(uid, email, displayName);
    } catch {
      // Firestore rules — user can still use app
    }
  }
}

export async function createUserDocument(
  uid: string,
  email: string,
  displayName: string
): Promise<UserProfile> {
  const now = new Date().toISOString();
  const profile: UserProfile = {
    uid,
    email,
    displayName,
    onboardingComplete: false,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'users', uid), {
    ...profile,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return profile;
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseReady || uid.startsWith('local-')) {
    return getCachedProfile();
  }
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data() as UserProfile;
  return {
    ...data,
    colorTheme: data.colorTheme || 'bright_notebook',
    colorMode: 'light', // Seamlessly upgrade all accounts to the bright, cool, rich stationery aesthetic
  };
}

export async function updateUserProfile(uid: string, data: Partial<UserProfile>) {
  if (!isFirebaseReady || uid.startsWith('local-')) {
    const existing = await getCachedProfile();
    const updated: UserProfile = {
      ...(existing ?? {
        uid,
        email: 'student@studywithbuddy.local',
        displayName: 'Student',
        createdAt: new Date().toISOString(),
      }),
      ...data,
      uid,
      onboardingComplete: true,
      updatedAt: new Date().toISOString(),
    };
    await cacheProfile(updated);
    return;
  }
  await setDoc(
    doc(db, 'users', uid),
    { ...data, updatedAt: serverTimestamp(), onboardingComplete: true },
    { merge: true }
  );
}
