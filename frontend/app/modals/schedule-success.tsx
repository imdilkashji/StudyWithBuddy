import React from 'react';
import { View, Text, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScheduleStore } from '../../src/stores/scheduleStore';
import { MOCK_SCHEDULE_BLOCKS } from '../../src/data/mockData';
import { Button, Badge } from '../../src/components/ui';
import { colors, spacing, typography } from '../../src/constants/theme';
import { showAlert } from '../../src/utils/alert';

export default function ScheduleSuccessModal() {
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const params = useLocalSearchParams<{ blocks?: string; time?: string; coverage?: string }>();
  const storeBlocks = useScheduleStore((s) => s.blocks);
  const blocks = storeBlocks.length ? storeBlocks : MOCK_SCHEDULE_BLOCKS;
  const nextBlocks = blocks.slice(0, 2);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.container, wide && styles.containerWide]}>
        <View style={[styles.shell, wide && styles.shellWide]}>
          <View style={[styles.leftPane, wide && styles.leftPaneWide]}>
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>You're Scheduled!</Text>
                <Text style={styles.sub}>We synced your study blocks and turned on notifications.</Text>
              </View>
              <Badge label="Scheduled" variant="teal" />
            </View>

            <StatusRow icon="calendar-outline" label="Calendar" value="Google - This week" success />
            <StatusRow icon="notifications-outline" label="Notifications" value="10 min before - Start alerts" success />

            <View style={styles.panel}>
              <Text style={styles.section}>Block Summary</Text>
              <View style={styles.stats}>
                <StatBox label="Blocks" value={params.blocks ?? String(blocks.length)} />
                <StatBox label="Total Time" value={params.time ?? '3h 20m'} />
              </View>
              <StatusRow icon="time-outline" label="Next session" value="Today - 4:00-4:40 PM" />
              <StatusRow icon="play-outline" label="Focus Mode" value="Auto-start" />
            </View>

            <View style={styles.actions}>
              <Button label="View in Calendar" variant="outline" icon="calendar-outline" onPress={() => router.push('/(tabs)/schedule')} flex={1} />
              <Button label="Start First Block" icon="play-circle-outline" onPress={() => router.push('/modals/session')} flex={1} />
            </View>
          </View>

          <View style={[styles.rightPane, wide && styles.rightPaneWide]}>
            <View style={styles.kickHeader}>
              <Text style={styles.titleSmall}>Kickoff Checklist</Text>
              <Badge label="Today" variant="muted" />
            </View>

            <ChecklistItem icon="sparkles" label="XP Awarded" value="+120 XP" />
            <ChecklistItem icon="flame-outline" label="Streak" value="Day 3" />

            <View style={styles.panel}>
              <Text style={styles.section}>Next Up - Quadratics</Text>
              {nextBlocks.map((block) => (
                <View key={block.id} style={styles.nextBlock}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.blockTitle}>{block.title}</Text>
                    <Text style={styles.meta}>
                      {block.startTime} - {block.endTime}
                      {block.questionCount ? ` - ${block.questionCount} items` : ''}
                    </Text>
                  </View>
                  <Button label="View" size="sm" variant="outline" onPress={() => router.push('/modals/session')} />
                </View>
              ))}
            </View>

            <View style={styles.tip}>
              <Ionicons name="notifications-outline" size={24} color={colors.text} />
              <Text style={styles.tipTitle}>Tip</Text>
              <Badge label="Enable Do Not Disturb" variant="outline" />
            </View>

            <View style={styles.sideActions}>
              <Button label="Got it" icon="checkmark" onPress={() => router.replace('/(tabs)')} flex={1} />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatusRow({ icon, label, value, success }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string; success?: boolean }) {
  return (
    <View style={[styles.statusRow, success && styles.statusSuccess]}>
      <Ionicons name={icon} size={24} color={success ? colors.teal : colors.textSecondary} />
      <Text style={styles.statusLabel}>{label}</Text>
      <Badge label={value} variant={success ? 'outline' : 'muted'} />
    </View>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statLabel}>{label}</Text>
      <Badge label={value} variant="outline" />
    </View>
  );
}

function ChecklistItem({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.checkItem}>
      <Ionicons name={icon} size={26} color={colors.text} />
      <Text style={styles.checkLabel}>{label}</Text>
      <Badge label={value} variant="purple" />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  containerWide: { minHeight: '100%', justifyContent: 'center', alignItems: 'center' },
  shell: {
    overflow: 'hidden',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  shellWide: { maxWidth: 820, width: '100%', flexDirection: 'row' },
  leftPane: { padding: spacing.xl, gap: spacing.md },
  leftPaneWide: { flex: 1.45, borderRightWidth: 1, borderRightColor: colors.border },
  rightPane: { padding: spacing.xl, gap: spacing.md },
  rightPaneWide: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  title: { ...typography.h1, color: colors.text },
  titleSmall: { ...typography.h2, color: colors.text },
  sub: { color: colors.textSecondary, marginTop: spacing.lg, lineHeight: 20 },
  panel: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.md,
  },
  section: { ...typography.h3, color: colors.text },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
  },
  statusSuccess: { backgroundColor: 'rgba(45,212,191,0.12)', borderColor: 'rgba(45,212,191,0.2)' },
  statusLabel: { color: colors.text, fontSize: 19, flex: 1 },
  stats: { flexDirection: 'row', gap: spacing.sm },
  statBox: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
    gap: spacing.sm,
  },
  statLabel: { color: colors.text, fontSize: 18 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  kickHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
  },
  checkLabel: { color: colors.text, fontSize: 20, flex: 1 },
  nextBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
  },
  blockTitle: { color: colors.text, fontWeight: '700', fontSize: 15 },
  meta: { color: colors.textSecondary, marginTop: 3 },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: 'rgba(251,191,36,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.2)',
    borderRadius: 14,
    padding: spacing.md,
  },
  tipTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  sideActions: { flexDirection: 'row', gap: spacing.md },
});
