import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Pressable,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useAuthStore } from '../../src/stores/authStore';
import { useConceptMasterStore } from '../../src/stores/conceptMasterStore';
import { GlassCard, Button, Badge, Chip } from '../../src/components/ui';
import { colors, spacing, typography, getThemeColors } from '../../src/constants/theme';
import { showAlert } from '../../src/utils/alert';
import type { ConceptMasterSession, MasteryStage, MasteryLevel } from '../../src/types/conceptMaster';
import { STAGE_ASSISTANCE_MATRIX } from '../../src/conceptMaster/progressionEngine';

const SUGGESTED_CONCEPTS = [
  'Integration',
  'Definite Integrals',
  'Electrostatics',
  'Organic Mechanisms',
  'Thermodynamics',
  'Recursion',
  'Probability',
  'Limits & Continuity',
];

export default function ConceptMasterModal() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  
  const themeColors = getThemeColors(profile?.colorTheme ?? 'bright_notebook', 'light');

  const {
    activeSession,
    activeView,
    loading,
    loadingMessage,
    userAnswer,
    currentEvaluation,
    hintLevelRequested,
    formulaVisible,
    uploadedFiles,
    recentSessions,
    setView,
    setUserAnswer,
    toggleFormula,
    requestNextHint,
    addUploadedFile,
    clearUploadedFiles,
    startJourney,
    submitAnswer,
    nextQuestion,
    completeMicroLesson,
    resumeSession,
    loadUserSessions,
    resetJourney,
  } = useConceptMasterStore();

  const [inputTopic, setInputTopic] = useState('Integration');
  const [inputSubject, setInputSubject] = useState('Mathematics');

  useEffect(() => {
    if (user?.uid) {
      loadUserSessions(user.uid);
    }
  }, [user?.uid]);

  const handleUploadMaterial = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) return;

      const asset = result.assets[0];
      const fileName = asset.name;
      const mimeType = asset.mimeType || 'application/pdf';

      if (asset.file) {
        const fileObj = asset.file;
        const reader = new FileReader();
        reader.onload = () => {
          const base64Data = (reader.result as string).split(',')[1];
          addUploadedFile({ name: fileName, mimeType, data: base64Data });
          showAlert('Material Uploaded!', `Indexed "${fileName}" for Concept Master.`);
        };
        reader.readAsDataURL(fileObj);
      } else {
        const FileSystem = require('expo-file-system');
        const base64Data = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        addUploadedFile({ name: fileName, mimeType, data: base64Data });
        showAlert('Material Uploaded!', `Indexed "${fileName}".`);
      }
    } catch (err: any) {
      showAlert('Upload Error', err.message || 'Failed to select study document.');
    }
  };

  const handleStart = (fromFundamentals: boolean) => {
    if (!inputTopic.trim()) {
      showAlert('Topic Required', 'Please enter a concept you want to master (e.g. Integration).');
      return;
    }
    startJourney(inputSubject, inputTopic, {
      userId: user?.uid || 'guest_user',
      profile: profile || undefined,
      startFromFundamentals: fromFundamentals,
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.bg }]}>
      {/* Header Bar */}
      <View style={[styles.header, { borderBottomColor: themeColors.border }]}>
        <View style={styles.headerTitleRow}>
          <Ionicons name="school" size={24} color={themeColors.teal} />
          <View>
            <Text style={[styles.title, { color: themeColors.text }]}>CONCEPT MASTER</Text>
            <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
              Adaptive Mastery Engine & Persona Tutor
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {activeSession ? (
            <View style={styles.tabSwitcher}>
              <Pressable
                onPress={() => setView('learning')}
                style={[styles.tabBtn, activeView === 'learning' && { backgroundColor: themeColors.teal }]}
              >
                <Text style={[styles.tabText, activeView === 'learning' && { color: '#000' }]}>Session</Text>
              </Pressable>
              <Pressable
                onPress={() => setView('dashboard')}
                style={[styles.tabBtn, activeView === 'dashboard' && { backgroundColor: themeColors.purple }]}
              >
                <Text style={[styles.tabText, activeView === 'dashboard' && { color: '#FFF' }]}>Mastery</Text>
              </Pressable>
            </View>
          ) : null}

          <Button label="Close" variant="ghost" size="sm" onPress={() => router.back()} />
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={themeColors.teal} />
          <Text style={[styles.loadingText, { color: themeColors.text }]}>{loadingMessage}</Text>
        </View>
      ) : null}

      {/* VIEW 1: SETUP SCREEN */}
      {activeView === 'setup' ? (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <GlassCard glow="teal" style={styles.heroCard}>
            <View style={styles.heroHeader}>
              <Ionicons name="sparkles" size={22} color={themeColors.teal} />
              <Text style={[styles.heroTitle, { color: themeColors.text }]}>
                What do you want to master today?
              </Text>
            </View>
            <Text style={[styles.heroDesc, { color: themeColors.textSecondary }]}>
              Take any concept from basic fundamentals up to JEE Advanced & competitive mastery with adaptive AI coaching.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: themeColors.textSecondary }]}>Subject</Text>
              <TextInput
                style={[styles.input, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                value={inputSubject}
                onChangeText={setInputSubject}
                placeholder="Mathematics / Physics / Chemistry / CS"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.label, { color: themeColors.textSecondary }]}>Target Concept</Text>
              <TextInput
                style={[styles.input, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                value={inputTopic}
                onChangeText={setInputTopic}
                placeholder="e.g. Integration, Electrostatics, Recursion..."
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <Text style={[styles.label, { color: themeColors.textSecondary, marginTop: spacing.sm }]}>Popular Concepts</Text>
            <View style={styles.chipsRow}>
              {SUGGESTED_CONCEPTS.map((c) => (
                <Chip
                  key={c}
                  label={c}
                  selected={inputTopic === c}
                  onPress={() => setInputTopic(c)}
                />
              ))}
            </View>

            {/* Optional Study Material Upload */}
            <View style={styles.uploadBox}>
              <Text style={[styles.sectionLabel, { color: themeColors.text }]}>Optional: Upload Study Material</Text>
              <Text style={[styles.uploadCaption, { color: themeColors.textSecondary }]}>
                Upload PDFs, notes, or scanned question papers. Buddy will index and extract practice questions.
              </Text>

              {uploadedFiles.length > 0 ? (
                <View style={styles.uploadedList}>
                  {uploadedFiles.map((f, i) => (
                    <View key={i} style={[styles.fileRow, { backgroundColor: themeColors.surface }]}>
                      <Ionicons name="document-text" size={16} color={themeColors.teal} />
                      <Text style={[styles.fileName, { color: themeColors.text }]}>{f.name}</Text>
                    </View>
                  ))}
                  <Pressable onPress={clearUploadedFiles}>
                    <Text style={{ color: themeColors.pink, fontSize: 12, marginTop: 4 }}>Clear uploaded files</Text>
                  </Pressable>
                </View>
              ) : (
                <Button
                  label="Upload PDF / Notes"
                  icon="cloud-upload"
                  variant="outline"
                  size="sm"
                  onPress={handleUploadMaterial}
                  style={{ marginTop: spacing.sm }}
                />
              )}
            </View>

            {/* Launch Actions */}
            <View style={styles.actionRow}>
              <Button
                label="Start From Fundamentals"
                variant="outline"
                size="sm"
                onPress={() => handleStart(true)}
                style={{ flex: 1 }}
              />
              <Button
                label="START MASTERY JOURNEY"
                variant="teal"
                icon="rocket"
                size="md"
                onPress={() => handleStart(false)}
                style={{ flex: 1.5 }}
              />
            </View>
          </GlassCard>

          {/* Active Previous Sessions Resume */}
          {recentSessions.length > 0 ? (
            <View style={{ marginTop: spacing.xl }}>
              <Text style={[styles.sectionHeaderTitle, { color: themeColors.text }]}>Continue Previous Journeys</Text>
              {recentSessions.map((s) => (
                <GlassCard key={s.id} style={styles.resumeCard} onPress={() => resumeSession(s)}>
                  <View style={styles.resumeHeader}>
                    <View>
                      <Text style={[styles.resumeTopic, { color: themeColors.text }]}>{s.topic}</Text>
                      <Text style={[styles.resumeSub, { color: themeColors.textSecondary }]}>
                        {s.subject} • Stage: {s.currentStage} (Level {s.currentLevel})
                      </Text>
                    </View>
                    <Badge label={`${s.masteryScores.overallScore}% Mastery`} variant="purple" />
                  </View>
                </GlassCard>
              ))}
            </View>
          ) : null}
        </ScrollView>
      ) : null}

      {/* VIEW 2: LEARNING SESSION SCREEN */}
      {activeView === 'learning' && activeSession ? (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Progress Header */}
          <GlassCard style={styles.progressCard} glow="purple">
            <View style={styles.progressTopRow}>
              <View>
                <Text style={[styles.sessionTopic, { color: themeColors.text }]}>{activeSession.topic}</Text>
                <Text style={[styles.sessionSub, { color: themeColors.textSecondary }]}>
                  {activeSession.subject} • Target: {activeSession.targetExam || 'General'}
                </Text>
              </View>

              <View style={styles.stageBadges}>
                <Badge label={`Level ${activeSession.currentLevel}`} variant="teal" />
                <Badge label={activeSession.currentStage} variant="purple" />
              </View>
            </View>

            {/* Master Bar */}
            <View style={styles.masteryBarTrack}>
              <View
                style={[
                  styles.masteryBarFill,
                  { width: `${activeSession.masteryScores.overallScore}%`, backgroundColor: themeColors.teal },
                ]}
              />
            </View>
            <Text style={[styles.masteryBarText, { color: themeColors.textSecondary }]}>
              {`Overall Mastery: ${activeSession.masteryScores.overallScore}% • Question ${activeSession.history.length + 1}`}
            </Text>
          </GlassCard>

          {/* Micro-Lesson Intervention Alert */}
          {Boolean(activeSession.microLessonActive && activeSession.activeMicroLesson) ? (
            <GlassCard style={styles.microLessonCard} glow="teal">
              <View style={styles.microHeader}>
                <Ionicons name="build" size={20} color={themeColors.teal} />
                <Text style={[styles.microTitle, { color: themeColors.teal }]}>
                  {activeSession.activeMicroLesson?.title ?? 'Concept Refresh'}
                </Text>
              </View>
              <Text style={[styles.microDesc, { color: themeColors.text }]}>
                {activeSession.activeMicroLesson?.explanation ?? ''}
              </Text>
              <View style={[styles.exampleBox, { backgroundColor: themeColors.surface }]}>
                <Text style={[styles.exampleLabel, { color: themeColors.purple }]}>Demonstration Problem:</Text>
                <Text style={[styles.exampleText, { color: themeColors.text }]}>
                  {activeSession.activeMicroLesson?.exampleQuestion ?? ''}
                </Text>
                <Text style={[styles.exampleSol, { color: themeColors.teal }]}>
                  {`Solution: ${activeSession.activeMicroLesson?.exampleSolution ?? ''}`}
                </Text>
              </View>

              <Button
                label="I Understand - Continue Journey"
                variant="teal"
                size="sm"
                onPress={() => completeMicroLesson(profile || undefined)}
                style={{ marginTop: spacing.md }}
              />
            </GlassCard>
          ) : null}

          {/* Active Question Card */}
          {Boolean(activeSession.activeQuestion && !activeSession.microLessonActive) ? (
            <GlassCard style={styles.questionCard}>
              <View style={styles.qHeader}>
                <Text style={[styles.qTypeTag, { color: themeColors.purple }]}>
                  {`${activeSession.activeQuestion?.subtopic || activeSession.topic} • Level ${activeSession.activeQuestion?.difficultyLevel ?? 1}`}
                </Text>
                {Boolean(activeSession.activeQuestion?.repeatedYears) ? (
                  <Badge label={`[${activeSession.activeQuestion?.repeatedYears}]`} variant="muted" />
                ) : null}
              </View>

              <Text style={[styles.questionText, { color: themeColors.text }]}>
                {activeSession.activeQuestion?.text ?? ''}
              </Text>

              {/* Formula Assistance Box (Controlled by Stage Policy) */}
              {Boolean(formulaVisible && activeSession.activeQuestion?.formulaHint) ? (
                <View style={[styles.formulaBox, { backgroundColor: themeColors.surface, borderColor: themeColors.teal }]}>
                  <Ionicons name="key" size={16} color={themeColors.teal} />
                  <Text style={[styles.formulaText, { color: themeColors.teal }]}>
                    {`Formula Support: ${activeSession.activeQuestion?.formulaHint ?? ''}`}
                  </Text>
                </View>
              ) : null}

              {/* Progressive Hints Accordion */}
              {Boolean(hintLevelRequested > 0 && activeSession.activeQuestion?.hints && activeSession.activeQuestion.hints.length > 0) ? (
                <View style={styles.hintsBox}>
                  {activeSession.activeQuestion?.hints?.slice(0, hintLevelRequested).map((h, i) => (
                    <View key={i} style={[styles.hintItem, { backgroundColor: themeColors.surface }]}>
                      <Ionicons name="bulb" size={14} color={themeColors.purple} />
                      <Text style={[styles.hintText, { color: themeColors.text }]}>{h}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {/* Answer Input */}
              {Boolean(activeSession.activeQuestion?.questionType === 'mcq' && activeSession.activeQuestion?.options && activeSession.activeQuestion.options.length > 0) ? (
                <View style={styles.optionsList}>
                  {activeSession.activeQuestion?.options?.map((opt, idx) => {
                    const optLetter = String.fromCharCode(65 + idx);
                    const isSelected = userAnswer.startsWith(optLetter) || userAnswer === opt;
                    return (
                      <Pressable
                        key={idx}
                        onPress={() => setUserAnswer(`${optLetter}. ${opt}`)}
                        style={[
                          styles.optionBtn,
                          { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                          isSelected && { borderColor: themeColors.teal, backgroundColor: themeColors.surface },
                        ]}
                      >
                        <Text style={[styles.optionText, { color: isSelected ? themeColors.teal : themeColors.text }]}>
                          {`${optLetter}. ${opt}`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <TextInput
                  style={[styles.answerInput, { backgroundColor: themeColors.surface, borderColor: themeColors.border, color: themeColors.text }]}
                  placeholder="Type your answer, steps, or numerical value..."
                  placeholderTextColor={colors.textMuted}
                  value={userAnswer}
                  onChangeText={setUserAnswer}
                  multiline
                />
              )}

              {/* Assistance Buttons */}
              <View style={styles.assistanceRow}>
                {STAGE_ASSISTANCE_MATRIX[activeSession.currentStage].formulaMode !== 'none' ? (
                  <Button
                    label={formulaVisible ? 'Hide Formula' : 'Formula Support'}
                    icon="key-outline"
                    variant="ghost"
                    size="sm"
                    onPress={toggleFormula}
                  />
                ) : null}

                {STAGE_ASSISTANCE_MATRIX[activeSession.currentStage].maxHints > 0 ? (
                  <Button
                    label={`Get Hint (${hintLevelRequested}/${STAGE_ASSISTANCE_MATRIX[activeSession.currentStage].maxHints})`}
                    icon="bulb-outline"
                    variant="ghost"
                    size="sm"
                    onPress={requestNextHint}
                  />
                ) : null}
              </View>

              {!currentEvaluation ? (
                <Button
                  label="Submit Answer"
                  variant="teal"
                  icon="checkmark-circle"
                  onPress={() => submitAnswer(profile || undefined)}
                  style={{ marginTop: spacing.md }}
                />
              ) : (
                <View style={styles.evaluationBox}>
                  <View style={styles.evalHeader}>
                    <Ionicons
                      name={currentEvaluation.isCorrect ? 'checkmark-circle' : 'close-circle'}
                      size={24}
                      color={currentEvaluation.isCorrect ? '#10B981' : themeColors.pink}
                    />
                    <Text style={[styles.evalStatus, { color: currentEvaluation.isCorrect ? '#10B981' : themeColors.pink }]}>
                      {currentEvaluation.isCorrect ? 'Correct!' : 'Not Quite'}
                    </Text>
                  </View>

                  <Text style={[styles.evalFeedback, { color: themeColors.text }]}>
                    {currentEvaluation.feedbackReasoning}
                  </Text>

                  {Boolean(currentEvaluation.detectedMistakeCategory) ? (
                    <Badge
                      label={`Issue: ${(currentEvaluation.detectedMistakeCategory || '').replace(/_/g, ' ')}`}
                      variant="purple"
                    />
                  ) : null}

                  <Button
                    label="Continue to Next Question"
                    variant="teal"
                    icon="arrow-forward"
                    onPress={() => nextQuestion(profile || undefined)}
                    style={{ marginTop: spacing.md }}
                  />
                </View>
              )}
            </GlassCard>
          ) : null}
        </ScrollView>
      ) : null}

      {/* VIEW 3: MASTERY DASHBOARD SCREEN */}
      {activeView === 'dashboard' && activeSession ? (
        <ScrollView contentContainerStyle={styles.container}>
          <GlassCard style={styles.dashCard} glow="teal">
            <Text style={[styles.dashTitle, { color: themeColors.text }]}>Mastery Score Breakdown</Text>
            <Text style={[styles.dashSub, { color: themeColors.textSecondary }]}>
              Calculated deterministically from speed, hint dependence, difficulty, and consistency.
            </Text>

            <View style={styles.scoreCircle}>
              <Text style={[styles.scoreNumber, { color: themeColors.teal }]}>
                {activeSession.masteryScores.overallScore}%
              </Text>
              <Text style={[styles.scoreLabel, { color: themeColors.textSecondary }]}>Overall Mastery</Text>
            </View>

            {/* 5 Dimensions Progress */}
            <View style={styles.dimensionList}>
              <DimensionItem
                label="Concept Understanding (Levels 0-2)"
                score={activeSession.masteryScores.conceptUnderstanding}
                color={themeColors.teal}
                textColor={themeColors.text}
              />
              <DimensionItem
                label="Problem Solving (Levels 3-4)"
                score={activeSession.masteryScores.problemSolving}
                color={themeColors.purple}
                textColor={themeColors.text}
              />
              <DimensionItem
                label="Independent Solving (0 Hints Used)"
                score={activeSession.masteryScores.independentSolving}
                color="#10B981"
                textColor={themeColors.text}
              />
              <DimensionItem
                label="Advanced Performance (Levels 5-7)"
                score={activeSession.masteryScores.advancedPerformance}
                color={themeColors.pink}
                textColor={themeColors.text}
              />
              <DimensionItem
                label="Consistency & Accuracy Streak"
                score={activeSession.masteryScores.consistency}
                color="#F59E0B"
                textColor={themeColors.text}
              />
            </View>

            <Button
              label="Return to Practice Session"
              variant="teal"
              onPress={() => setView('learning')}
              style={{ marginTop: spacing.xl }}
            />
          </GlassCard>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}

function DimensionItem({ label, score, color, textColor }: { label: string; score: number; color: string; textColor: string }) {
  return (
    <View style={styles.dimRow}>
      <View style={styles.dimTextRow}>
        <Text style={[styles.dimLabel, { color: textColor }]}>{label}</Text>
        <Text style={[styles.dimScore, { color }]}>{score}%</Text>
      </View>
      <View style={styles.dimTrack}>
        <View style={[styles.dimFill, { width: `${score}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: spacing.lg, paddingBottom: 60 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { ...typography.h3, fontWeight: '700' },
  subtitle: { fontSize: 11 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tabSwitcher: { flexDirection: 'row', borderRadius: 8, padding: 2, backgroundColor: 'rgba(255,255,255,0.1)' },
  tabBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  tabText: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  loadingOverlay: {
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  loadingText: { fontSize: 13, fontWeight: '600' },
  heroCard: { padding: spacing.lg },
  heroHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  heroTitle: { ...typography.h2 },
  heroDesc: { ...typography.caption, marginBottom: spacing.md, lineHeight: 18 },
  inputGroup: { gap: spacing.xs, marginBottom: spacing.md },
  label: { fontSize: 12, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 10, padding: spacing.md, fontSize: 14 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.lg },
  uploadBox: { marginTop: spacing.sm, marginBottom: spacing.lg },
  sectionLabel: { fontSize: 13, fontWeight: '700' },
  uploadCaption: { fontSize: 11, marginTop: 2 },
  uploadedList: { marginTop: 6, gap: 4 },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.xs, borderRadius: 6 },
  fileName: { fontSize: 12 },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  sectionHeaderTitle: { ...typography.h3, marginBottom: spacing.md },
  resumeCard: { padding: spacing.md, marginBottom: spacing.sm },
  resumeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resumeTopic: { fontSize: 15, fontWeight: '700' },
  resumeSub: { fontSize: 12 },
  progressCard: { padding: spacing.md, marginBottom: spacing.md },
  progressTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionTopic: { fontSize: 18, fontWeight: '700' },
  sessionSub: { fontSize: 12 },
  stageBadges: { flexDirection: 'row', gap: 6 },
  masteryBarTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: spacing.md, overflow: 'hidden' },
  masteryBarFill: { height: '100%', borderRadius: 4 },
  masteryBarText: { fontSize: 11, marginTop: 4, fontStyle: 'italic' },
  microLessonCard: { padding: spacing.md, marginBottom: spacing.md, borderColor: colors.teal, borderWidth: 1 },
  microHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  microTitle: { fontSize: 15, fontWeight: '700' },
  microDesc: { fontSize: 13, lineHeight: 18, marginBottom: spacing.sm },
  exampleBox: { padding: spacing.sm, borderRadius: 8, gap: 4 },
  exampleLabel: { fontSize: 11, fontWeight: '700' },
  exampleText: { fontSize: 13 },
  exampleSol: { fontSize: 12, fontWeight: '600' },
  questionCard: { padding: spacing.lg },
  qHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  qTypeTag: { fontSize: 12, fontWeight: '700' },
  questionText: { fontSize: 16, fontWeight: '600', lineHeight: 24, marginBottom: spacing.md },
  formulaBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.sm, borderRadius: 8, borderWidth: 1, marginBottom: spacing.md },
  formulaText: { fontSize: 13, fontWeight: '600' },
  hintsBox: { gap: 6, marginBottom: spacing.md },
  hintItem: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: spacing.sm, borderRadius: 8 },
  hintText: { fontSize: 13, flex: 1 },
  optionsList: { gap: spacing.sm, marginVertical: spacing.md },
  optionBtn: { padding: spacing.md, borderRadius: 10, borderWidth: 1 },
  optionText: { fontSize: 14, fontWeight: '500' },
  answerInput: { borderWidth: 1, borderRadius: 10, padding: spacing.md, fontSize: 14, minHeight: 80, textAlignVertical: 'top', marginVertical: spacing.md },
  assistanceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  evaluationBox: { padding: spacing.md, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.05)', marginTop: spacing.md },
  evalHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  evalStatus: { fontSize: 16, fontWeight: '700' },
  evalFeedback: { fontSize: 14, lineHeight: 20, marginBottom: spacing.sm },
  dashCard: { padding: spacing.xl, alignItems: 'center' },
  dashTitle: { ...typography.h2, marginBottom: 4 },
  dashSub: { fontSize: 12, textAlign: 'center', marginBottom: spacing.xl },
  scoreCircle: { width: 120, height: 120, borderRadius: 60, borderWidth: 4, borderColor: colors.teal, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  scoreNumber: { fontSize: 32, fontWeight: '800' },
  scoreLabel: { fontSize: 10, textTransform: 'uppercase', fontWeight: '700' },
  dimensionList: { width: '100%', gap: spacing.md },
  dimRow: { gap: 4 },
  dimTextRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dimLabel: { fontSize: 12, fontWeight: '600' },
  dimScore: { fontSize: 12, fontWeight: '700' },
  dimTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  dimFill: { height: '100%', borderRadius: 4 },
});
