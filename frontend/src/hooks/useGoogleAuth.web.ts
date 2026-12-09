import { useState, useCallback } from 'react';
import { signInWithGoogleWeb } from '../services/authService';

/** Web: Firebase popup only — no expo-auth-session (avoids webClientId requirement) */
export function useGoogleAuth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogleWeb();
      return { cancelled: false as const };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Google sign-in failed';
      setError(msg);
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    signInWithGoogle,
    loading,
    error,
    ready: true,
    configured: true,
  };
}
