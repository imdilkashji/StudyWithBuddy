import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScheduleStore } from '../../src/stores/scheduleStore';
import { MOCK_SCHEDULE_BLOCKS } from '../../src/data/mockData';
import { computeWeekSummary, exportScheduleToICS } from '../../src/services/scheduleService';
import { Button, Badge } from '../../src/components/ui';
import { colors, spacing, typography } from '../../src/constants/theme';
import type { StudyBlock } from '../../src/types';
import { showAlert } from '../../src/utils/alert';

export default function ScheduleAllModal() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const blocks = useScheduleStore((s) => s.blocks);
  const display = (blocks.length ? blocks : MOCK_SCHEDULE_BLOCKS).slice().sort((a, b) => {
    return a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
  });
  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');
  const [alertsOn, setAlertsOn] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);

  const visibleBlocks = useMemo(() => {
    let next = display;
    if (viewMode === 'day') {
      next = next.filter((block) => block.date === display[0]?.date);
    }
    if (subjectFilter) next = next.filter((block) => block.subject === subjectFilter);
    return next;
  }, [display, subjectFilter, viewMode]);

  const summary = computeWeekSummary(display);
  const subjectCounts = display.reduce<Record<string, number>>((acc, block) => {
    acc[block.subject] = (acc[block.subject] ?? 0) + 1;
    return acc;
  }, {});

  const handleExport = () => {
    const ics = exportScheduleToICS(display);
    showAlert('Export ready', `Calendar export generated with ${display.length} blocks (${Math.round(ics.length / 1024)} KB).`);
  };

  const handleShare = () => {
    showAlert('Share schedule', 'Your weekly plan is ready to share once native sharing is enabled for the target platform.');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.container, wide && styles.containerWide]}>
        <View style={[styles.shell, wide && styles.shellWide]}>
          <View style={[styles.leftPane, wide && styles.leftPaneWide]}>
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>All Upcoming Blocks</Text>
                <Text style={styles.sub}>Expanded view of your scheduled sessions this week.</Text>
              </View>
              <Badge label={`${display.length} items`} variant="teal" />
            </View>

            <View style={styles.filters}>
              <Button label="Week" variant={viewMode === 'week' ? 'purple' : 'dark'} size="sm" icon="calendar" onPress={() => setViewMode('week')} />
              <Button label="Day" variant={viewMode === 'day' ? 'purple' : 'dark'} size="sm" icon="time-outline" onPress={() => setViewMode('day')} />
              <Button label={subjectFilter ? subjectFilter : 'Filters'} variant={subjectFilter ? 'purple' : 'dark'} size="sm" icon="filter" onPress={() => setSubjectFilter(subjectFilter ? null : 'Math')} />
              <Button label={alertsOn ? 'Alerts On' : 'Alerts Off'} variant={alertsOn ? 'dark' : 'outline'} size="sm" icon="notifications-outline" onPress={() => setAlertsOn((v) => !v)} />
            </View>

            <View style={styles.blockList}>
              {visibleBlocks.map((block) => (
                <BlockRow key={block.id} block={block} alertsOn={alertsOn} />
              ))}
            </View>

            <View style={styles.bottomActions}>
              <Button label="Open Calendar" variant="outline" icon="calendar-outline" onPress={() => router.push('/modals/schedule-builder')} flex={1} />
              <Button label="Share Schedule" variant="purple" icon="share-social-outline" onPress={handleShare} flex={1} />
              <Button label="Export" icon="download-outline" onPress={handleExport} flex={1} />
            </View>
          </View>

          <View style={[styles.rightPane, wide && styles.rightPaneWide]}>
            <View style={styles.insightsHeader}>
              <Text style={styles.titleSmall}>Insights</Text>
              <Badge label="This week" variant="muted" />
            </View>

            <Insight icon="radio-button-on-outline" label="Goal Coverage" value="86%" highlight />
            <Insight icon="hourglass-outline" label="Total Time" value={summary.totalTime} />

            <View style={styles.panel}>
              <Text style={styles.section}>By Subject</Text>
              {Object.entries(subjectCounts).map(([subject, count]) => (
                <View key={subject} style={styles.subjectRow}>
                  <Text style={styles.subject}>{subject}</Text>
                  <Badge label={`${count} ${count === 1 ? 'block' : 'blocks'}`} variant="outline" />
                </View>
              ))}
            </View>

            <View style={styles.tip}>
              <Ionicons name="notifications-outline" size={24} color={colors.text} />
              <Text style={styles.tipTitle}>Tip</Text>
              <Badge label="Batch similar subjects" variant="muted" />
            </View>

            <View style={styles.sideActions}>
              <Button label="Generate Practice Paper" variant="purple" icon="sparkles" onPress={() => router.push('/modals/paper-viewer')} flex={1} />
              <Button label="Close" icon="checkmark" onPress={() => router.back()} flex={1} />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function BlockRow({ block, alertsOn }: { block: StudyBlock; alertsOn: boolean }) {
  return (
    <View style={styles.block}>
      <View style={{ flex: 1 }}>
        <Text style={styles.blockTitle}>{block.title}</Text>
        <Text style={styles.meta}>
          {format(new Date(block.date), 'EEE')} - {block.startTime}-{block.endTime}
          {block.questionCount ? ` - ${block.questionCount} questions` : ''}
        </Text>
      </View>
      <Badge label={block.subject} variant="purple" />
      <Badge label={block.mode === 'pomodoro' ? 'Pomodoro 25/5' : block.mode === 'revision' ? 'Revision' : 'Focus'} variant="outline" />
      <Text style={styles.alertText}>{alertsOn ? 'Start alert' : 'No alerts'}</Text>
    </View>
  );
}

function Insight({ icon, label, value, highlight }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string; highlight?: boolean }) {
  return (
    <View style={[styles.insight, highlight && styles.insightHighlight]}>
      <Ionicons name={icon} size={28} color={colors.textSecondary} />
      <Text style={styles.insightLabel}>{label}</Text>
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
  shellWide: { maxWidth: 900, width: '100%', flexDirection: 'row' },
  leftPane: { padding: spacing.xl, gap: spacing.lg },
  leftPaneWide: { flex: 1.45, borderRightWidth: 1, borderRightColor: colors.border },
  rightPane: { padding: spacing.xl, gap: spacing.lg },
  rightPaneWide: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
  title: { ...typography.h1, color: colors.text },
  titleSmall: { ...typography.h2, color: colors.text },
  sub: { color: colors.textSecondary, marginTop: spacing.lg },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  blockList: { gap: spacing.sm },
  block: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
  },
  blockTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.textSecondary, fontSize: 13, marginTop: 3 },
  alertText: { color: colors.textSecondary, fontSize: 12, width: 76 },
  bottomActions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  insightsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  insight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.lg,
  },
  insightHighlight: { backgroundColor: 'rgba(45,212,191,0.12)', borderColor: 'rgba(45,212,191,0.25)' },
  insightLabel: { color: colors.text, fontSize: 20, flex: 1 },
  panel: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  section: { ...typography.h3, color: colors.text },
  subjectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
  },
  subject: { color: colors.text, fontSize: 18 },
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
