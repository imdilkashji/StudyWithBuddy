import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../stores/authStore';
import { useScheduleStore } from '../stores/scheduleStore';
import {
  fetchBlocks,
  saveBlocks,
  generateLocalSchedule,
  generateAISchedule,
} from '../services/scheduleService';
import { cacheSchedule } from '../lib/offlineCache';
import type { SchedulePreferences } from '../types';

export function useSchedule() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const { blocks, setBlocks } = useScheduleStore();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['schedule', user?.uid],
    queryFn: () => (user ? fetchBlocks(user.uid) : Promise.resolve([])),
    enabled: !!user,
  });

  const generateMutation = useMutation({
    mutationFn: async (prefs: SchedulePreferences) => {
      if (!user) throw new Error('Not authenticated');
      const generated = await generateAISchedule(user.uid, profile ?? {}, prefs);
      await saveBlocks(user.uid, generated);
      return generated;
    },
    onSuccess: async (data) => {
      setBlocks(data);
      await cacheSchedule(data);
      qc.invalidateQueries({ queryKey: ['schedule'] });
    },
  });

  const generateLocal = (prefs: SchedulePreferences) => {
    if (!user) return [];
    const generated = generateLocalSchedule(user.uid, profile ?? {}, prefs);
    setBlocks(generated);
    return generated;
  };

  return {
    blocks: query.data ?? blocks,
    isLoading: query.isLoading,
    generate: generateMutation.mutateAsync,
    generateLocal,
    isGenerating: generateMutation.isPending,
    refetch: query.refetch,
  };
}
