import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  Button,
  Badge,
  NotebookCard,
  WashiTape,
  StampBadge,
  BouncyPressable,
} from '../../src/components/ui';
import { SUGGESTED_PROMPTS } from '../../src/data/mockData';
import { colors, spacing, typography, borderRadius } from '../../src/constants/theme';

const RECENT = [
  { title: 'Graphing complex parabolas & vertex form', subject: 'Math', status: 'answered' as const },
  { title: 'Electromagnetic induction & Lenz law signs', subject: 'Physics', status: 'pending' as const },
  { title: 'Aldol condensation reaction mechanism', subject: 'Chemistry', status: 'answered' as const },
];

export default function DoubtsTab() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header with Washi Tape */}
        <View style={styles.header}>
          <View style={styles.washiContainer}>
            <WashiTape color="purple" width={115} height={20} tilt={-2} />
          </View>
          <Text style={styles.title}>AI Doubt Desk 💡</Text>
          <Text style={styles.subtitle}>Instant step-by-step breakdown with diagrams & voice</Text>
        </View>

        {/* Hero Ask Card */}
        <BouncyPressable onPress={() => router.push('/modals/doubt-solver')}>
          <NotebookCard
            paperType="ruled"
            hasPaperClip
            clipColor="cyan"
            clipPosition="right"
            style={styles.heroCard}
          >
            <View style={styles.inputMock}>
              <Ionicons name="chatbubble-ellipses-outline" size={24} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.inputPrompt}>What are you stuck on right now?</Text>
                <Text style={styles.inputSub}>Snap a photo, paste LaTeX, or type your question...</Text>
              </View>
            </View>

            <View style={styles.chipsRow}>
              <Badge label="📐 Math" variant="purple" />
              <Badge label="⚡ Physics" variant="teal" />
              <Badge label="🧪 Chemistry" variant="yellow" />
              <Badge label="🧬 Biology" variant="mint" />
            </View>

            <Button
              label="Open AI Solver & Camera"
              icon="camera"
              variant="coral"
              size="md"
              onPress={() => router.push('/modals/doubt-solver')}
            />
          </NotebookCard>
        </BouncyPressable>

        {/* Suggested Prompts */}
        <Text style={styles.sectionHeader}>QUICK PROMPTS TO TRY</Text>
        <View style={styles.promptsContainer}>
          {SUGGESTED_PROMPTS.map((p, idx) => (
            <BouncyPressable key={p} onPress={() => router.push('/modals/doubt-solver')}>
              <View style={styles.promptCard}>
                <View style={styles.promptIcon}>
                  <Ionicons
                    name={idx % 2 === 0 ? 'bulb-outline' : 'help-buoy-outline'}
                    size={18}
                    color={idx % 2 === 0 ? colors.coral : colors.teal}
                  />
                </View>
                <Text style={styles.promptText}>{p}</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.textMuted} />
              </View>
            </BouncyPressable>
          ))}
        </View>

        {/* Recent Doubts */}
        <Text style={styles.sectionHeader}>RECENTLY SOLVED</Text>
        {RECENT.map((r, i) => (
          <BouncyPressable key={r.title} onPress={() => router.push('/modals/doubt-solver')}>
            <NotebookCard
              paperType="plain"
              hasPaperClip={i === 0}
              clipColor="mint"
              style={styles.recentCard}
            >
              <View style={styles.recentRow}>
                <View style={{ flex: 1, paddingRight: spacing.sm }}>
                  <Text style={styles.recentTitle}>{r.title}</Text>
                  <Text style={styles.recentSubject}>{r.subject} • Solved with step-by-step reasoning</Text>
                </View>
                <StampBadge
                  label={r.status === 'answered' ? 'SOLVED' : 'IN PROGRESS'}
                  variant={r.status === 'answered' ? 'teal' : 'yellow'}
                  tilt={r.status === 'answered' ? -3 : 2}
                />
              </View>
            </NotebookCard>
          </BouncyPressable>
        ))}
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
  heroCard: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  inputMock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  inputPrompt: {
    ...typography.h3,
    color: colors.text,
    fontSize: 16,
  },
  inputSub: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    ...typography.captionBold,
    color: colors.textMuted,
    letterSpacing: 1.2,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  promptsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  promptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceCard,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: spacing.sm,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  promptIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
    fontSize: 14,
  },
  recentCard: {
    marginBottom: spacing.sm,
  },
  recentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recentTitle: {
    ...typography.bodyBold,
    color: colors.text,
    fontSize: 14,
  },
  recentSubject: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 3,
  },
});
