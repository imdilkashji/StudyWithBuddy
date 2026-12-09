import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { addDays, addMonths, format, startOfMonth, subDays } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/stores/authStore';
import { useScheduleStore } from '../../src/stores/scheduleStore';
import { useSchedule } from '../../src/hooks/useSchedule';
import { computeWeekSummary, generateLocalSchedule } from '../../src/services/scheduleService';
import { scheduleBlockReminders } from '../../src/services/notificationService';
import { awardXp } from '../../src/services/gamificationService';
import { MOCK_SCHEDULE_BLOCKS } from '../../src/data/mockData';
import { Button, Badge, GradientBar } from '../../src/components/ui';
import { colors, spacing, typography } from '../../src/constants/theme';
import type { SchedulePreferences, StudyBlock } from '../../src/types';
import { showAlert } from '../../src/utils/alert';

function makePrefs(focus: string, dailyMin: string, autoBalance: boolean): SchedulePreferences {
  return {
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: format(addDays(new Date(), 6), 'yyyy-MM-dd'),
    dailyDurationMinutes: parseInt(dailyMin, 10) || 40,
    difficultyMix: 'mixed',
    autoBalance,
    focusTopic: focus,
    questionTarget: 12,
  };
}

function timeLabel(block: StudyBlock) {
  return `${block.startTime} - ${block.endTime}`;
}

export default function ScheduleBuilderModal() {
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const blocks = useScheduleStore((s) => s.blocks);
  const setBlocks = useScheduleStore((s) => s.setBlocks);
  const addBlock = useScheduleStore((s) => s.addBlock);
  const removeBlock = useScheduleStore((s) => s.removeBlock);
  const setPreferences = useScheduleStore((s) => s.setPreferences);
  const selectedDate = useScheduleStore((s) => s.selectedDate);
  const setSelectedDate = useScheduleStore((s) => s.setSelectedDate);
  const { generate, isGenerating } = useSchedule();
  const [autoBalance, setAutoBalance] = useState(true);
  const [focus, setFocus] = useState('Quadratics');
  const [dailyMin, setDailyMin] = useState('40');
  const [monthCursor, setMonthCursor] = useState(startOfMonth(new Date()));
  const [confirmVisible, setConfirmVisible] = useState(false);

  const displayBlocks = blocks.length ? blocks : MOCK_SCHEDULE_BLOCKS;
  const selectedBlocks = displayBlocks.filter((block) => block.date === selectedDate);
  const summary = computeWeekSummary(displayBlocks);
  const prefs = makePrefs(focus, dailyMin, autoBalance);

  const calendarDays = useMemo(() => {
    const first = startOfMonth(monthCursor);
    const gridStart = subDays(first, Math.max(0, first.getDay() - 1));
    return Array.from({ length: 28 }, (_, i) => addDays(gridStart, i));
  }, [monthCursor]);

  const generateFallback = () => {
    const generated = generateLocalSchedule(user?.uid ?? 'demo', profile ?? {}, prefs);
    const normalized = generated.slice(0, 7).map((block, index) => ({
      ...block,
      id: block.id || `local-${Date.now()}-${index}`,
      status: 'scheduled' as const,
    }));
    setBlocks(normalized.length ? normalized : MOCK_SCHEDULE_BLOCKS);
    setPreferences(prefs);
    return normalized.length ? normalized : MOCK_SCHEDULE_BLOCKS;
  };

  const handleGenerate = async () => {
    let generated: StudyBlock[];
    try {
      if (user) {
        generated = await generate(prefs);
      } else {
        generated = generateFallback();
      }
    } catch {
      generated = generateFallback();
    }

    setBlocks(generated);
    setPreferences(prefs);
    setSelectedDate(generated[0]?.date ?? prefs.startDate);
    setConfirmVisible(true);

    if (user) {
      scheduleBlockReminders(generated).catch(() => undefined);
      awardXp(user.uid, 'schedule_created').catch(() => undefined);
    }
  };

  const handleSuggestSlots = () => {
    const generated = generateFallback();
    setSelectedDate(generated[0]?.date ?? prefs.startDate);
    showAlert('Slots suggested', 'Buddy balanced your week locally. Press Schedule & Notify when it looks good.');
  };

  const handleReset = () => {
    setFocus('Quadratics');
    setDailyMin('40');
    setAutoBalance(true);
    setBlocks(MOCK_SCHEDULE_BLOCKS);
    setSelectedDate(MOCK_SCHEDULE_BLOCKS[0]?.date ?? prefs.startDate);
    setConfirmVisible(false);
  };

  const handleAddTime = () => {
    const id = `custom-${Date.now()}`;
    addBlock({
      id,
      userId: user?.uid ?? 'demo',
      title: `${focus} Practice`,
      subject: 'Math',
      topic: focus,
      date: selectedDate,
      startTime: '18:00',
      endTime: '18:40',
      durationMinutes: 40,
      questionCount: 6,
      mode: 'focus',
      status: 'scheduled',
      aiPlan: `Focused practice on ${focus}.`,
      progress: 0,
    });
  };

  const handleClearDay = () => {
    selectedBlocks.forEach((block) => removeBlock(block.id));
    showAlert('Day cleared', 'All blocks for the selected day were removed.');
  };

  const openSuccess = () => {
    const latest = computeWeekSummary(useScheduleStore.getState().blocks.length ? useScheduleStore.getState().blocks : displayBlocks);
    router.push({
      pathname: '/modals/schedule-success',
      params: {
        blocks: String(latest.blockCount),
        time: latest.totalTime,
        coverage: latest.coverage,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.container, wide && styles.containerWide]}>
        <View style={[styles.shell, wide && styles.shellWide]}>
          <View style={[styles.leftPane, wide && styles.leftPaneWide]}>
            <View style={styles.modalHead}>
              <View>
                <Text style={styles.title}>Schedule Study Blocks</Text>
                <Text style={styles.sub}>Pick dates and time slots. Buddy balances practice, revision, and workload.</Text>
              </View>
              <View style={styles.headActions}>
                <Badge label="Week Plan" variant="muted" />
                <Button label="Close" variant="ghost" size="sm" icon="close" onPress={() => router.back()} />
              </View>
            </View>

            <Panel>
              <View style={styles.panelHead}>
                <Text style={styles.section}>Overview</Text>
                <Badge label="Next Step" variant="teal" />
              </View>
              <View style={styles.overview}>
                <Metric icon="bulb-outline" label="Focus" value={focus} />
                <Metric icon="book-outline" label="Questions" value="12" />
                <Metric icon="time-outline" label="Target" value={`${dailyMin} min/day`} />
              </View>
              <GradientBar progress={68} />
            </Panel>

            <Panel>
              <View style={styles.panelHead}>
                <Text style={styles.section}>Preferences</Text>
                <Pressable style={[styles.pill, autoBalance && styles.pillActive]} onPress={() => setAutoBalance((v) => !v)}>
                  <Text style={[styles.pillText, autoBalance && styles.pillTextActive]}>Auto-Balance</Text>
                </Pressable>
              </View>
              <View style={styles.prefGrid}>
                <Field label="Focus topic" value={focus} onChangeText={setFocus} />
                <Field label="Daily duration" value={dailyMin} onChangeText={setDailyMin} keyboardType="number-pad" suffix="min" />
                <ReadOnly label="Start date" value={format(new Date(prefs.startDate), 'EEE d')} />
                <ReadOnly label="End date" value={format(new Date(prefs.endDate), 'EEE d')} />
                <ReadOnly label="Difficulty mix" value="Mixed" />
              </View>
              <Text style={styles.hint}>You can adjust specific days on the calendar.</Text>
            </Panel>

            <View style={styles.footerButtons}>
              <Button label="Reset" variant="purple" icon="refresh" onPress={handleReset} flex={1} />
              <Button label="Suggest Slots" variant="outline" icon="time-outline" onPress={handleSuggestSlots} flex={1} />
              <Button label="Generate" icon="sparkles" loading={isGenerating} onPress={handleGenerate} flex={1} />
            </View>
          </View>

          <View style={[styles.rightPane, wide && styles.rightPaneWide]}>
            <View style={styles.calendarTop}>
              <Text style={styles.titleSmall}>Open Calendar</Text>
              <Button label="Add Slot" size="sm" variant="dark" icon="add" onPress={handleAddTime} />
            </View>

            <View style={styles.calendarRow}>
              <Panel style={[styles.calendarPanel, wide && styles.calendarPanelWide]}>
                <View style={styles.calendarHeader}>
                  <Text style={styles.month}>{format(monthCursor, 'MMMM yyyy')}</Text>
                  <View style={styles.monthActions}>
                    <Button label="Prev" size="sm" variant="outline" icon="chevron-back" onPress={() => setMonthCursor(addMonths(monthCursor, -1))} />
                    <Button label="Next" size="sm" variant="outline" icon="chevron-forward" onPress={() => setMonthCursor(addMonths(monthCursor, 1))} />
                  </View>
                </View>
                <View style={styles.daysGrid}>
                  {calendarDays.map((day) => {
                    const date = format(day, 'yyyy-MM-dd');
                    const active = date === selectedDate;
                    const hasBlocks = displayBlocks.some((block) => block.date === date);
                    return (
                      <Pressable
                        key={date}
                        style={[styles.dayCell, active && styles.dayCellActive, hasBlocks && styles.dayCellHasBlocks]}
                        onPress={() => setSelectedDate(date)}
                      >
                        <Text style={[styles.dayText, active && styles.dayTextActive]}>{format(day, 'd')}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Panel>

              <Panel style={[styles.dayPanel, wide && styles.dayPanelWide]}>
                <View style={styles.panelHead}>
                  <Text style={styles.section}>Day Details</Text>
                  <Badge label={format(new Date(selectedDate), 'EEE d')} variant="muted" />
                </View>
                {(selectedBlocks.length ? selectedBlocks : displayBlocks.slice(0, 2)).map((block) => (
                  <View key={block.id} style={styles.dayBlock}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.blockTitle}>{block.title}</Text>
                      <Text style={styles.meta}>{timeLabel(block)} - {block.durationMinutes} min</Text>
                    </View>
                    <Button label="Edit" size="sm" variant="outline" onPress={() => showAlert('Edit block', `${block.title} is ready to edit in the next detail pass.`)} />
                  </View>
                ))}
                <View style={styles.dayActions}>
                  <Button label="Clear Day" variant="purple" icon="trash-outline" onPress={handleClearDay} flex={1} />
                  <Button label="Add Time" icon="add" onPress={handleAddTime} flex={1} />
                </View>
              </Panel>
            </View>

            <Panel>
              <View style={styles.panelHead}>
                <Text style={styles.section}>Summary</Text>
                <Badge label="Auto-assign topics" variant="muted" />
              </View>
              <SummaryRow label="Total study time this week" value={summary.totalTime} />
              <SummaryRow label="Coverage" value={summary.coverage} />
            </Panel>

            {confirmVisible ? (
              <Panel style={styles.confirmPanel}>
                <Text style={styles.section}>Confirm Schedule</Text>
                <Text style={styles.successText}>You're set! Schedule generated.</Text>
                <Text style={styles.meta}>XP +120 - Streak Day 3 - Focus {dailyMin} min</Text>
                <View style={styles.confirmGrid}>
                  <SummaryRow label="Week" value={`${format(new Date(prefs.startDate), 'MMM d')} - ${format(new Date(prefs.endDate), 'MMM d')}`} />
                  <SummaryRow label="Total blocks" value={String(summary.blockCount)} />
                  <SummaryRow label="Estimated time" value={summary.totalTime} />
                </View>
                <View style={styles.dayActions}>
                  <Button label="Cancel" variant="outline" icon="close" onPress={() => setConfirmVisible(false)} flex={1} />
                  <Button label="Only Save" variant="purple" icon="calendar-outline" onPress={openSuccess} flex={1} />
                  <Button label="Schedule & Notify" icon="checkmark-circle-outline" onPress={openSuccess} flex={1} />
                </View>
              </Panel>
            ) : (
              <View style={styles.bottomActions}>
                <Button label="Save to Calendar" variant="purple" icon="calendar-outline" onPress={() => setConfirmVisible(true)} flex={1} />
                <Button label="Generate Schedule" icon="sparkles" loading={isGenerating} onPress={handleGenerate} flex={1} />
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Panel({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

function Metric({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Ionicons name={icon} size={22} color={colors.textSecondary} />
      <View>
        <Text style={styles.metricLabel}>{label}</Text>
        <Text style={styles.metricValue}>{value}</Text>
      </View>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType,
  suffix,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'number-pad';
  suffix?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.fieldRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          placeholderTextColor={colors.textMuted}
          style={styles.fieldInput}
        />
        {suffix ? <Text style={styles.fieldSuffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.readOnlyValue}>{value}</Text>
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Badge label={value} variant="outline" />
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
  shellWide: { maxWidth: 1120, width: '100%', flexDirection: 'row' },
  leftPane: { padding: spacing.xl, gap: spacing.lg },
  leftPaneWide: { width: 420, borderRightWidth: 1, borderRightColor: colors.border },
  rightPane: { padding: spacing.xl, gap: spacing.lg },
  rightPaneWide: { flex: 1 },
  modalHead: { gap: spacing.md },
  headActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  title: { ...typography.h1, color: colors.text },
  titleSmall: { ...typography.h2, color: colors.text },
  sub: { color: colors.textSecondary, marginTop: spacing.md, lineHeight: 19 },
  panel: {
    backgroundColor: colors.bgElevated,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: spacing.lg,
    gap: spacing.md,
  },
  panelHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  section: { ...typography.h3, color: colors.text },
  overview: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  metric: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  metricLabel: { color: colors.textMuted, fontSize: 12 },
  metricValue: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  prefGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  field: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.md,
    minHeight: 58,
  },
  fieldLabel: { color: colors.textMuted, fontSize: 11, marginBottom: 4 },
  fieldRow: { flexDirection: 'row', alignItems: 'center' },
  fieldInput: { color: colors.text, fontSize: 15, fontWeight: '600', flex: 1, padding: 0 },
  fieldSuffix: { color: colors.textSecondary, fontSize: 13 },
  readOnlyValue: { color: colors.text, fontWeight: '600', fontSize: 15 },
  hint: { color: colors.textMuted, fontSize: 12 },
  pill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceHover,
    borderRadius: 999,
  },
  pillActive: { backgroundColor: colors.teal },
  pillText: { color: colors.textSecondary, fontWeight: '600', fontSize: 13 },
  pillTextActive: { color: colors.bg },
  footerButtons: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  calendarTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  calendarRow: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  calendarPanel: { flex: 1, minWidth: 280 },
  calendarPanelWide: { flex: 1.4 },
  dayPanel: { flex: 1, minWidth: 260 },
  dayPanelWide: { flex: 1 },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  month: { color: colors.text, fontSize: 20, fontWeight: '700', flex: 1 },
  monthActions: { flexDirection: 'row', gap: spacing.sm },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  dayCell: {
    width: 46,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellActive: { backgroundColor: colors.teal, borderColor: colors.teal },
  dayCellHasBlocks: { borderColor: colors.purple },
  dayText: { color: colors.textSecondary, fontWeight: '700' },
  dayTextActive: { color: colors.bg },
  dayBlock: {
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
  meta: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  dayActions: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
  },
  summaryLabel: { color: colors.text, fontSize: 16 },
  bottomActions: {
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'flex-end',
    backgroundColor: colors.bgElevated,
    borderRadius: 18,
    padding: spacing.lg,
    flexWrap: 'wrap',
  },
  confirmPanel: { borderColor: 'rgba(45,212,191,0.25)' },
  successText: { color: colors.text, fontSize: 18, fontWeight: '700' },
  confirmGrid: { gap: spacing.sm },
});
