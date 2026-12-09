/**
 * Read env vars — NEVER use app.json "extra" placeholders like ${EXPO_PUBLIC_*}
 * those stay as literal strings and break Firebase on web.
 */
function readEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (
    !value ||
    value.includes('${') ||
    value.startsWith('your_') ||
    value.includes('your_project') ||
    value.includes('123456789-xxxx')
  ) {
    return '';
  }
  return value;
}

function normalizeFunctionsBaseUrl(url: string): string {
  const trimmed = url.replace(/\/+$/, '');
  // Our Cloud Function is exported as `api`, so all routes live under `/api/*`
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

export const config = {
  firebase: {
    apiKey: readEnv('EXPO_PUBLIC_FIREBASE_API_KEY'),
    authDomain: readEnv('EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'),
    projectId: readEnv('EXPO_PUBLIC_FIREBASE_PROJECT_ID'),
    storageBucket: readEnv('EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: readEnv('EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'),
    appId: readEnv('EXPO_PUBLIC_FIREBASE_APP_ID'),
  },
  google: {
    webClientId: readEnv('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID'),
    androidClientId: readEnv('EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID'),
    iosClientId: readEnv('EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID'),
  },
  geminiApiKey: readEnv('EXPO_PUBLIC_GEMINI_API_KEY'),
  // IMPORTANT: This is the Express API base (…cloudfunctions.net/api)
  functionsBaseUrl: normalizeFunctionsBaseUrl(
    readEnv('EXPO_PUBLIC_FUNCTIONS_URL') ||
      'https://us-central1-studywithbuddy-2.cloudfunctions.net'
  ),
  appName: 'StudyWithBuddy',
  defaultSessionMinutes: 40,
  maxUploadSizeMb: 25,
  streakGraceHours: 2,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(config.firebase.apiKey && config.firebase.projectId);
}

export function isGoogleConfigured(): boolean {
  return Boolean(config.google.webClientId);
}

export function getFirebaseConfigError(): string | null {
  if (!config.firebase.apiKey) {
    return 'Missing EXPO_PUBLIC_FIREBASE_API_KEY in frontend/.env — restart Expo after saving.';
  }
  if (config.firebase.apiKey.includes('${')) {
    return 'Firebase API key is invalid (placeholder). Check frontend/.env file.';
  }
  return null;
}
