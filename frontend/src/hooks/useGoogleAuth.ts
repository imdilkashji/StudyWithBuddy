import { Platform } from 'react-native';
import { useGoogleAuth as useGoogleAuthWeb } from './useGoogleAuth.web';
import { useGoogleAuth as useGoogleAuthNative } from './useGoogleAuth.native';

/**
 * Cross-platform hook entrypoint.
 * TypeScript does not automatically resolve `.native.ts` / `.web.ts` the same way Metro does,
 * so we expose a single stable module path: `src/hooks/useGoogleAuth`.
 */
export const useGoogleAuth = Platform.OS === 'web' ? useGoogleAuthWeb : useGoogleAuthNative;

