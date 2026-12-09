import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, User } from 'firebase/auth';
import NetInfo from '@react-native-community/netinfo';
import { auth, isFirebaseReady } from '../lib/firebase';
import { useAuthStore } from '../stores/authStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { fetchUserProfile, LOCAL_USER_KEY } from '../services/authService';
import { fetchBlocks } from '../services/scheduleService';
import { useSettingsStore } from '../stores/settingsStore';
import {
  cacheProfile,
  getCachedProfile,
  cacheSchedule,
  getCachedSchedule,
} from '../lib/offlineCache';
import { OfflineBanner } from '../components/ui/OfflineBanner';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { startDisciplineSync } from '../services/disciplineSync';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failureCount) => {
        return failureCount < 2;
      },
      networkMode: 'offlineFirst',
    },
  },
});

const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: '@swb_react_query',
});

function AppShell({ children }: { children: React.ReactNode }) {
  const { setUser, setProfile, setLoading } = useAuthStore();
  const setBlocks = useScheduleStore((s) => s.setBlocks);
  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const { isOnline, checked } = useNetworkStatus();

  useEffect(() => {
    hydrateSettings();

    (async () => {
      const cachedProfile = await getCachedProfile();
      const cachedBlocks = await getCachedSchedule();
      if (cachedProfile) setProfile(cachedProfile);
      if (cachedBlocks.length) setBlocks(cachedBlocks);
    })();

    let unsubDiscipline: (() => void) | null = null;

    if (!isFirebaseReady) {
      (async () => {
        try {
          const localUserRaw = await AsyncStorage.getItem(LOCAL_USER_KEY);
          if (localUserRaw) {
            const parsed = JSON.parse(localUserRaw);
            setUser(parsed as User);
            const cached = await getCachedProfile();
            if (cached) setProfile(cached);
          }
        } catch {
          // ignore local read failure
        } finally {
          setLoading(false);
        }
      })();
      return undefined;
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        // Start accountability sync listener
        if (!unsubDiscipline) {
          unsubDiscipline = startDisciplineSync(user.uid);
        }

        try {
          const net = await NetInfo.fetch();
          const online = net.isConnected !== false;

          if (online) {
            const profile = await fetchUserProfile(user.uid);
            if (profile) {
              setProfile(profile);
              await cacheProfile(profile);
            }
            const blocks = await fetchBlocks(user.uid);
            if (blocks.length) {
              setBlocks(blocks);
              await cacheSchedule(blocks);
            }
          } else {
            const cached = await getCachedProfile();
            if (cached) setProfile(cached);
          }
        } catch {
          const cached = await getCachedProfile();
          if (cached) setProfile(cached);
        }
      } else {
        setProfile(null);
        if (unsubDiscipline) {
          unsubDiscipline();
          unsubDiscipline = null;
        }
      }
      setLoading(false);
    });
    return () => {
      unsub();
      if (unsubDiscipline) unsubDiscipline();
    };
  }, [setUser, setProfile, setLoading, setBlocks, hydrateSettings]);

  return (
    <View style={styles.shell}>
      {checked && <OfflineBanner visible={!isOnline} />}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
});

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 1000 * 60 * 60 * 24 * 7,
        dehydrateOptions: {
          shouldDehydrateQuery: (query) => query.queryKey[0] === 'schedule',
        },
      }}
    >
      <AppShell>{children}</AppShell>
    </PersistQueryClientProvider>
  );
}
