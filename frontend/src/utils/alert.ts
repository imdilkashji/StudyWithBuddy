import { Alert, Platform } from 'react-native';

/** Alert.alert does NOT show on web — use this everywhere instead */
export function showAlert(title: string, message?: string) {
  const text = message ? `${title}\n\n${message}` : title;
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(text);
  } else {
    Alert.alert(title, message);
  }
}

export function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: string }).code;
    const msg = (error as { message?: string }).message;
    switch (code) {
      case 'auth/email-already-in-use':
        return 'This email is already registered. Try logging in instead.';
      case 'auth/invalid-email':
        return 'Invalid email address.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Wrong email or password.';
      case 'auth/popup-closed-by-user':
        return 'Google sign-in was cancelled.';
      case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
      case 'auth/invalid-api-key':
        return 'Invalid Firebase API key. Check frontend/.env has EXPO_PUBLIC_FIREBASE_API_KEY, then restart with: npx expo start --web -c';
      case 'permission-denied':
        return 'Database permission denied. In Firebase Console → Firestore → Rules, deploy rules or use test mode (see FIX below).';
      default:
        return msg ?? code;
    }
  }
  return error instanceof Error ? error.message : 'Something went wrong';
}
