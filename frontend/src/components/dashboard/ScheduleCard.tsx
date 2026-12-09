import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { NotebookCard, Button, ProgressRing, GradientBar } from '../ui';
import { colors, spacing, typography } from '../../constants/theme';
import type { StudyBlock } from '../../types';

interface ScheduleCardProps {
  block: StudyBlock;
}

export const ScheduleCard = React.memo(function ScheduleCard({ block }: ScheduleCardProps) {
  const progress = block.progress ?? 0;

  return (
    <NotebookCard
      style={styles.card}
      variant="plain"
      paperClip={true}
      clipCorner="top-right"
      clipTilt={-8}
      glow="teal"
    >
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.subject} numberOfLines={1}>
            {block.subject} — {block.topic ?? block.title}
          </Text>
          <Text style={styles.time}>{block.startTime} – {block.endTime}</Text>
          <Text style={styles.plan} numberOfLines={2}>{block.aiPlan}</Text>
          <GradientBar progress={progress} height={5} />
        </View>
        <ProgressRing progress={progress} color={colors.primary} />
      </View>
      <View style={styles.actions}>
        <Button
          label="Resume"
          variant="teal"
          size="sm"
          icon="play"
          flex={1}
          onPress={() =>
            router.push({
              pathname: '/modals/session',
              params: {
                blockId: block.id,
                subject: block.subject,
                topic: block.topic || block.title,
                durationMinutes: String(block.durationMinutes),
              },
            })
          }
        />
        <Button
          label="Ask AI"
          variant="purple"
          size="sm"
          icon="chatbubble-ellipses"
          flex={1}
          onPress={() =>
            router.push({
              pathname: '/modals/doubt-solver',
              params: {
                subject: block.subject,
                topic: block.topic || block.title,
              },
            })
          }
        />
      </View>
    </NotebookCard>
  );
});

const styles = StyleSheet.create({
  card: { width: 285, marginRight: spacing.md, padding: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  subject: { ...typography.h3, color: colors.text, fontWeight: '800' },
  time: { ...typography.caption, color: colors.textSecondary, marginVertical: 3, fontWeight: '600' },
  plan: { ...typography.small, color: colors.textMuted, marginBottom: spacing.sm, lineHeight: 16 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});
