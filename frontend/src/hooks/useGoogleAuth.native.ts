import { useState, useCallback } from 'react';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { config, isGoogleConfigured } from '../constants/config';
import { signInWithGoogleIdToken } from '../services/authService';

WebBrowser.maybeCompleteAuthSession();

/** Native (phone): Expo AuthSession + optional webClientId in .env */
export function useGoogleAuth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [request, , promptAsync] = Google.useAuthRequest({
    webClientId: config.google.webClientId || 'unused',
    androidClientId: config.google.androidClientId || undefined,
    iosClientId: config.google.iosClientId || undefined,
  });

  const signInWithGoogle = useCallback(async () => {
    if (!isGoogleConfigured()) {
      throw new Error('Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to frontend/.env');
    }
    setError(null);
    setLoading(true);
    try {
      const result = await promptAsync();
      if (result.type !== 'success') {
        if (result.type === 'cancel') return { cancelled: true as const };
        throw new Error('Google sign-in was dismissed');
      }
      const idToken = result.authentication?.idToken;
      if (!idToken) throw new Error('No ID token from Google.');
      await signInWithGoogleIdToken(idToken);
      return { cancelled: false as const };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Google sign-in failed';
      setError(msg);
      throw e;
    } finally {
      setLoading(false);
    }
  }, [promptAsync]);

  return {
    signInWithGoogle,
    loading,
    error,
    ready: !!request && isGoogleConfigured(),
    configured: isGoogleConfigured(),
  };
}
