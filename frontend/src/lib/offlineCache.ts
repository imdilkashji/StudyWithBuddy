import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StudyBlock, UserProfile, Doubt } from '../types';

const KEYS = {
  profile: '@swb_cache_profile',
  schedule: '@swb_cache_schedule',
  doubts: '@swb_cache_doubts',
  lastSync: '@swb_cache_last_sync',
} as const;

export async function cacheProfile(profile: UserProfile | null) {
  if (profile) await AsyncStorage.setItem(KEYS.profile, JSON.stringify(profile));
  else await AsyncStorage.removeItem(KEYS.profile);
}

export async function getCachedProfile(): Promise<UserProfile | null> {
  const raw = await AsyncStorage.getItem(KEYS.profile);
  return raw ? (JSON.parse(raw) as UserProfile) : null;
}

export async function cacheSchedule(blocks: StudyBlock[]) {
  await AsyncStorage.setItem(KEYS.schedule, JSON.stringify(blocks));
  await AsyncStorage.setItem(KEYS.lastSync, new Date().toISOString());
}

export async function getCachedSchedule(): Promise<StudyBlock[]> {
  const raw = await AsyncStorage.getItem(KEYS.schedule);
  return raw ? (JSON.parse(raw) as StudyBlock[]) : [];
}

export async function cacheDoubts(doubts: Doubt[]) {
  await AsyncStorage.setItem(KEYS.doubts, JSON.stringify(doubts));
}

export async function getCachedDoubts(): Promise<Doubt[]> {
  const raw = await AsyncStorage.getItem(KEYS.doubts);
  return raw ? (JSON.parse(raw) as Doubt[]) : [];
}

export async function getLastSyncTime(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.lastSync);
}

export async function clearAllCache() {
  await Promise.all(Object.values(KEYS).map((k) => AsyncStorage.removeItem(k)));
}
