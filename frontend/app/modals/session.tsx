import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, useWindowDimensions, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSessionStore } from '../../src/stores/sessionStore';
import { useScheduleStore } from '../../src/stores/scheduleStore';
import { useGamificationStore } from '../../src/stores/gamificationStore';
import { MOCK_SESSION_QUESTIONS } from '../../src/data/mockData';
import { generateSessionQuestions } from '../../src/services/aiService';
import { Button, Badge, GradientBar } from '../../src/components/ui';
import { FadeInView } from '../../src/components/ui/Animated';
import { colors, spacing, typography } from '../../src/constants/theme';
import type { StudySession } from '../../src/types';
import { showAlert } from '../../src/utils/alert';

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function SessionModal() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const params = useLocalSearchParams<{
    blockId?: string;
    subject?: string;
    topic?: string;
    durationMinutes?: string;
  }>();

  const blockId = params.blockId || 'b1';
  const subject = params.subject || 'Math';
  const topic = params.topic || 'Algebra';
  const durationMinutes = parseInt(params.durationMinutes || '40', 10);

  const {
    session,
    setSession,
    selectedAnswer,
    selectAnswer,
    markedForReview,
    toggleReview,
    notes,
    setNotes,
    hintVisible,
    setHintVisible,
    timerSeconds,
    tickTimer,
    submitAnswer,
    nextQuestion,
  } = useSessionStore();
  
  const addXp = useGamificationStore((s) => s.addXp);
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [flags, setFlags] = useState(0);
  const [paused, setPaused] = useState(false);
  const [questionsLoading, setQuestionsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setQuestionsLoading(true);
      try {
        const generated = await generateSessionQuestions(subject, topic, 3);
        const initial: StudySession = {
          id: `sess-${Date.now()}`,
          blockId: blockId,
          userId: 'demo',
          questions: generated.length ? generated : MOCK_SESSION_QUESTIONS,
          currentIndex: 0,
          answered: 0,
          correct: 0,
          flags: 0,
          startedAt: new Date().toISOString(),
          status: 'active',
        };
        setSession(initial);
        useSessionStore.getState().setTimer(durationMinutes * 60);
      } catch (err) {
        console.error(err);
        const initial: StudySession = {
          id: 'sess-1',
          blockId: 'b1',
          userId: 'demo',
          questions: MOCK_SESSION_QUESTIONS,
          currentIndex: 0,
          answered: 0,
          correct: 0,
          flags: 0,
          startedAt: new Date().toISOString(),
          status: 'active',
        };
        setSession(initial);
      } finally {
        setQuestionsLoading(false);
      }
    })();
  }, [blockId, subject, topic, durationMinutes, setSession]);

  useEffect(() => {
    if (paused || questionsLoading) return undefined;
    const interval = setInterval(() => tickTimer(), 1000);
    return () => clearInterval(interval);
  }, [paused, questionsLoading, tickTimer]);

  if (questionsLoading || !session || !session.questions || session.questions.length === 0 || !session.questions[session.currentIndex]) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.teal} />
          <Text style={styles.loadingText}>Generating practice questions on {topic}...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const q = session.questions[session.currentIndex]!;
  const progress = ((session.currentIndex + 1) / session.questions.length) * 100;

  const completeSession = () => {
    // Complete study block and update Weekly Goal
    useScheduleStore.getState().updateBlock(blockId, { status: 'completed', progress: 100 });
    showAlert('Session complete', `Answered ${answered} with ${correct} correct. Block progress updated!`);
    setSession(null);
    router.back();
  };

  const handleSubmit = () => {
    if (selectedAnswer === null) {
      showAlert('Select an answer', 'Pick one option before submitting.');
      return;
    }

    const { correct: isCorrect } = submitAnswer();
    const nextAnswered = answered + 1;
    const nextCorrect = correct + (isCorrect ? 1 : 0);
    setAnswered(nextAnswered);
    setCorrect(nextCorrect);
    if (isCorrect) addXp(40);

    const hasNext = nextQuestion();
    if (!hasNext) {
      useScheduleStore.getState().updateBlock(blockId, { status: 'completed', progress: 100 });
      showAlert('Session complete', `Score: ${nextCorrect}/${nextAnswered}. Block progress updated!`);
      setSession(null);
      router.back();
    }
  };

  const handleSkip = () => {
    const hasNext = nextQuestion();
    if (!hasNext) completeSession();
  };

  const handleReview = () => {
    toggleReview();
    setFlags((current) => (markedForReview ? Math.max(0, current - 1) : current + 1));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.container, wide && styles.containerWide]}>
        <View style={[styles.shell, wide && styles.shellWide]}>
          <View style={[styles.leftPane, wide && styles.leftPaneWide]}>
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>Session In Progress</Text>
                <Text style={styles.meta}>{subject} • {topic} - {session.questions.length} questions - {durationMinutes} min</Text>
              </View>
              <Badge label={formatTime(timerSeconds)} variant="muted" />
              <Badge label={paused ? 'Paused' : 'Focus Mode'} variant={paused ? 'purple' : 'muted'} />
            </View>
            <GradientBar progress={progress} />

            <FadeInView key={q.id} delay={0}>
              <View style={styles.questionCard}>
                <View style={styles.qHead}>
                  <Badge label={`Q${session.currentIndex + 1} / ${session.questions.length}`} variant="purple" />
                  <Badge label={`${q.subject} - ${q.topic}`} variant="outline" />
                </View>
                <Text style={styles.qText}>{q.text}</Text>
                <Text style={styles.instruction}>Select the correct pair of roots.</Text>
                {q.options.map((opt, i) => (
                  <Pressable
                    key={opt}
                    style={[styles.option, selectedAnswer === i && styles.optionSelected]}
                    onPress={() => selectAnswer(i)}
                  >
                    <Text style={styles.optText}>{opt}</Text>
                    <View style={[styles.radio, selectedAnswer === i && styles.radioOn]}>
                      <Text style={styles.radioText}>{String.fromCharCode(65 + i)}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </FadeInView>

            <View style={styles.actions}>
              <Button label={markedForReview ? 'Unmark' : 'Mark for Review'} variant="outline" icon="flag-outline" onPress={handleReview} flex={1} />
              <Button label="Skip" variant="purple" icon="play-skip-forward-outline" onPress={handleSkip} flex={1} />
              <Button label="Submit Answer" icon="checkmark" onPress={handleSubmit} flex={1} />
            </View>
          </View>

          <View style={[styles.rightPane, wide && styles.rightPaneWide]}>
            <View style={styles.toolsHead}>
              <Text style={styles.titleSmall}>Session Tools</Text>
              <Badge label="AI Assist" variant="teal" />
            </View>

            <View style={styles.panel}>
              <Text style={styles.section}>Hint</Text>
              <View style={styles.hintBox}>
                <Ionicons name="sparkles-outline" size={24} color={colors.teal} />
                <Text style={styles.hintText}>{hintVisible ? q.hint ?? 'Try isolating the unknown step by step.' : 'Use factorization: find two numbers that multiply to 6 and add to -5.'}</Text>
              </View>
              <View style={styles.toolBtns}>
                <Button label="Show Step" variant="purple" icon="bulb-outline" onPress={() => setHintVisible(true)} flex={1} />
                <Button label="Ask AI" variant="outline" icon="chatbubble-outline" onPress={() => router.push('/modals/doubt-solver')} flex={1} />
              </View>
            </View>

            <View style={styles.panel}>
              <Text style={styles.section}>Notes</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Type your scratch notes here..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={styles.notes}
              />
              <View style={styles.notesFooter}>
                <Badge label="Auto-saved" variant="outline" />
                <Badge label="Keyboard: N" variant="purple" />
              </View>
            </View>

            <View style={styles.panel}>
              <Text style={styles.section}>Session Summary</Text>
              <SummaryPill label="Answered" value={`${answered} / ${session.questions.length}`} />
              <SummaryPill label="Correct" value={String(correct)} />
              <SummaryPill label="Flags" value={String(flags)} />
            </View>

            <View style={styles.sessionActions}>
              <Button label={paused ? 'Resume' : 'Pause'} variant="purple" icon={paused ? 'play' : 'pause'} onPress={() => setPaused((v) => !v)} flex={1} />
              <Button label="End Session" icon="stop-circle-outline" onPress={completeSession} flex={1} />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillLabel}>{label}</Text>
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
  shellWide: { maxWidth: 880, width: '100%', flexDirection: 'row' },
  leftPane: { padding: spacing.xl, gap: spacing.lg },
  leftPaneWide: { flex: 1.35, borderRightWidth: 1, borderRightColor: colors.border },
  rightPane: { padding: spacing.xl, gap: spacing.lg },
  rightPaneWide: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { ...typography.h1, color: colors.text },
  titleSmall: { ...typography.h2, color: colors.text },
  meta: { color: colors.textSecondary, marginTop: 3 },
  questionCard: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: spacing.lg,
  },
  qHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.lg },
  qText: { ...typography.h2, color: colors.text, marginBottom: spacing.sm },
  instruction: { color: colors.textSecondary, marginBottom: spacing.lg },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.purple,
    padding: spacing.lg,
    borderRadius: 14,
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionSelected: { borderColor: colors.teal },
  optText: { color: colors.bg, fontSize: 18, fontWeight: '600' },
  radio: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.7,
  },
  radioOn: { backgroundColor: colors.teal, opacity: 1 },
  radioText: { color: colors.textMuted, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  toolsHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  panel: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.md,
  },
  section: { ...typography.h3, color: colors.text },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.lg,
  },
  hintText: { color: colors.text, fontSize: 18, lineHeight: 24, flex: 1 },
  toolBtns: { flexDirection: 'row', gap: spacing.sm },
  notes: {
    minHeight: 120,
    color: colors.text,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.lg,
    textAlignVertical: 'top',
  },
  notesFooter: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: spacing.md,
  },
  pillLabel: { color: colors.text, fontSize: 18 },
  sessionActions: { flexDirection: 'row', gap: spacing.sm },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  loadingText: { color: colors.teal, fontSize: 15, marginTop: spacing.md, fontWeight: '600' },
});
