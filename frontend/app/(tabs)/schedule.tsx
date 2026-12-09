import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  Button,
  Badge,
  NotebookCard,
  StickyNote,
  WashiTape,
  StampBadge,
  BouncyPressable,
} from '../../src/components/ui';
import { useScheduleStore } from '../../src/stores/scheduleStore';
import { MOCK_SCHEDULE_BLOCKS } from '../../src/data/mockData';
import { colors, spacing, typography, borderRadius } from '../../src/constants/theme';

export default function ScheduleTab() {
  const blocks = useScheduleStore((s) => s.blocks);
  const display = blocks.length ? blocks : MOCK_SCHEDULE_BLOCKS;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header with Washi Tape */}
        <View style={styles.header}>
          <View>
            <View style={styles.washiContainer}>
              <WashiTape color="cyan" width={110} height={20} tilt={-2} />
            </View>
            <Text style={styles.title}>Study Agenda 📓</Text>
            <Text style={styles.subtitle}>Daily targets, pomodoro slots & smart alarms</Text>
          </View>
          <BouncyPressable onPress={() => router.push('/modals/schedule-builder')}>
            <View style={styles.buildBtn}>
              <Ionicons name="sparkles" size={16} color="#FFFFFF" />
              <Text style={styles.buildBtnText}>Auto-Plan</Text>
            </View>
          </BouncyPressable>
        </View>

        {/* Priority Sticky Note */}
        <View style={styles.stickyWrapper}>
          <StickyNote
            color="yellow"
            tilt={-1.5}
            anchor="pin"
            title="📌 Today's Priority"
            footer="Target: 4.5 hrs Focus Time"
          >
            <Text style={styles.stickyContent}>
              Focus on High-Yield topics today: Finish Electrostatics practice & solve 15 JEE/CBSE PYQs!
            </Text>
          </StickyNote>
        </View>

        {/* Summary Banner Card */}
        <NotebookCard
          paperType="plain"
          hasPaperClip
          clipColor="pink"
          clipPosition="right"
          style={styles.summaryCard}
        >
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryTitle}>Today's Sessions</Text>
              <Text style={styles.summarySubtitle}>{display.length} Scheduled Study Blocks</Text>
            </View>
            <StampBadge label="ON TRACK" variant="teal" icon="checkmark-circle" tilt={-3} />
          </View>
        </NotebookCard>

        {/* Schedule Blocks rendered as Ruled Notebook Cards */}
        <Text style={styles.sectionHeader}>SCHEDULE TIMETABLE</Text>
        {display.map((block, idx) => {
          const clipColors: ('pink' | 'cyan' | 'gold' | 'mint' | 'purple')[] = [
            'cyan',
            'gold',
            'mint',
            'purple',
            'pink',
          ];
          const clipColor = clipColors[idx % clipColors.length];

          return (
            <BouncyPressable key={block.id} onPress={() => router.push('/modals/session')}>
              <NotebookCard
                paperType="ruled"
                hasSpiralRing={false}
                hasPaperClip={idx === 0}
                clipColor={clipColor}
                style={styles.blockCard}
              >
                <View style={styles.blockHeader}>
                  <View style={styles.timeTag}>
                    <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                    <Text style={styles.timeText}>
                      {block.startTime} – {block.endTime}
                    </Text>
                  </View>
                  <StampBadge
                    label={block.subject.toUpperCase()}
                    variant={idx % 2 === 0 ? 'purple' : 'coral'}
                    tilt={idx % 2 === 0 ? 2 : -2}
                  />
                </View>

                <Text style={styles.blockTitle}>{block.title}</Text>
                
                <View style={styles.blockFooter}>
                  <View style={styles.metaRow}>
                    <Ionicons name="document-text-outline" size={14} color={colors.textMuted} />
                    <Text style={styles.metaText}>{block.questionCount} Questions planned</Text>
                  </View>
                  <Badge
                    label={block.mode === 'focus' ? '⚡ Focus Mode' : '🔄 Revision'}
                    variant={block.mode === 'focus' ? 'teal' : 'yellow'}
                  />
                </View>
              </NotebookCard>
            </BouncyPressable>
          );
        })}

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            label="Generate AI Timetable"
            icon="calendar"
            variant="purple"
            size="lg"
            onPress={() => router.push('/modals/schedule-builder')}
          />
          <Button
            label="Start Live Pomodoro Session"
            icon="play"
            variant="teal"
            size="lg"
            onPress={() => router.push('/modals/session')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  container: {
    padding: spacing.lg,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  washiContainer: {
    marginBottom: -6,
    marginLeft: -4,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  buildBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.pink,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    shadowColor: colors.pink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  buildBtnText: {
    ...typography.bodyBold,
    color: '#FFFFFF',
    fontSize: 13,
  },
  stickyWrapper: {
    marginVertical: spacing.sm,
  },
  stickyContent: {
    ...typography.body,
    fontSize: 14,
    color: '#854D0E',
    lineHeight: 20,
    fontWeight: '500',
  },
  summaryCard: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    ...typography.h3,
    color: colors.text,
  },
  summarySubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    ...typography.captionBold,
    color: colors.textMuted,
    letterSpacing: 1.2,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  blockCard: {
    marginBottom: spacing.md,
  },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.03)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  timeText: {
    ...typography.captionBold,
    color: colors.textSecondary,
    fontSize: 12,
  },
  blockTitle: {
    ...typography.h3,
    color: colors.text,
    marginVertical: 4,
  },
  blockFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
});
