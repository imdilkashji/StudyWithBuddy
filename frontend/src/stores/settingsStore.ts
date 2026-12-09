import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsState {
  theme: 'dark' | 'light';
  notificationIntensity: 'low' | 'medium' | 'high';
  aiResponseStyle: 'concise' | 'detailed' | 'eli12';
  focusModeAutoStart: boolean;
  geminiApiKey: string;
  apiKeyStepDone: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setTheme: (theme: 'dark' | 'light') => void;
  setNotificationIntensity: (v: 'low' | 'medium' | 'high') => void;
  setAiResponseStyle: (v: 'concise' | 'detailed' | 'eli12') => void;
  setFocusModeAutoStart: (v: boolean) => void;
  setGeminiApiKey: (key: string) => void;
  setApiKeyStepDone: (done: boolean) => void;
}

const STORAGE_KEY = '@swb_settings';

export const useSettingsStore = create<SettingsState>((set, get) => ({
  theme: 'light',
  notificationIntensity: 'medium',
  aiResponseStyle: 'detailed',
  focusModeAutoStart: true,
  geminiApiKey: '',
  apiKeyStepDone: false,
  hydrated: false,
  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) set({ ...JSON.parse(raw), hydrated: true });
      else set({ hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },
  setTheme: (theme) => {
    set({ theme });
    persistSettings(get());
  },
  setNotificationIntensity: (notificationIntensity) => {
    set({ notificationIntensity });
    persistSettings(get());
  },
  setAiResponseStyle: (aiResponseStyle) => {
    set({ aiResponseStyle });
    persistSettings(get());
  },
  setFocusModeAutoStart: (focusModeAutoStart) => {
    set({ focusModeAutoStart });
    persistSettings(get());
  },
  setGeminiApiKey: (geminiApiKey) => {
    set({ geminiApiKey: geminiApiKey.trim(), apiKeyStepDone: true });
    persistSettings(get());
  },
  setApiKeyStepDone: (apiKeyStepDone) => {
    set({ apiKeyStepDone });
    persistSettings(get());
  },
}));

async function persistSettings(state: SettingsState) {
  const {
    theme,
    notificationIntensity,
    aiResponseStyle,
    focusModeAutoStart,
    geminiApiKey,
    apiKeyStepDone,
  } = state;
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      theme,
      notificationIntensity,
      aiResponseStyle,
      focusModeAutoStart,
      geminiApiKey,
      apiKeyStepDone,
    })
  );
}
