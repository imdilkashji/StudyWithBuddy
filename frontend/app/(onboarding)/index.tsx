import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuthStore } from '../../src/stores/authStore';
import { updateUserProfile } from '../../src/services/authService';
import { Input, Button, NotebookCard, WashiTape, StampBadge, Chip } from '../../src/components/ui';
import { colors, spacing, typography, shadows } from '../../src/constants/theme';
import type { BuddyPersonality } from '../../src/types';
import { showAlert } from '../../src/utils/alert';

const PERSONALITIES: { id: BuddyPersonality; label: string }[] = [
  { id: 'strict_mentor', label: 'Strict Mentor' },
  { id: 'chill_friend', label: 'Chill Friend' },
  { id: 'anime_sensei', label: 'Anime Sensei' },
  { id: 'motivational_coach', label: 'Coach' },
  { id: 'calm_teacher', label: 'Calm Teacher' },
];

export default function OnboardingScreen() {
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [classGrade, setClassGrade] = useState('');
  const [board, setBoard] = useState('CBSE');
  const [weakSubjects, setWeakSubjects] = useState('Math, Physics');
  const [studyHours, setStudyHours] = useState('4pm - 9pm');
  const [schoolTiming, setSchoolTiming] = useState('8 AM - 2 PM');
  const [sleepTiming, setSleepTiming] = useState('11 PM');
  const [targetExams, setTargetExams] = useState('Board, JEE');
  const [buddyName, setBuddyName] = useState('Buddy');
  const [personality, setPersonality] = useState<BuddyPersonality>('chill_friend');
  const [loading, setLoading] = useState(false);

  const finish = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateUserProfile(user.uid, {
        displayName: name || user.displayName || 'Student',
        classGrade,
        board,
        weakSubjects: weakSubjects.split(',').map((s) => s.trim()),
        preferredStudyHours: studyHours,
        schoolTiming,
        sleepTiming,
        targetExams: targetExams.split(',').map((s) => s.trim()),
        buddyName,
        buddyPersonality: personality,
        dailyGoalMinutes: 120,
        onboardingComplete: true,
      });
      const currentProfile = useAuthStore.getState().profile || {
        uid: user.uid,
        email: user.email || '',
        displayName: name || user.displayName || 'Student',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        onboardingComplete: false,
      };
      useAuthStore.getState().setProfile({
        ...currentProfile,
        displayName: name || user.displayName || 'Student',
        classGrade,
        board,
        weakSubjects: weakSubjects.split(',').map((s) => s.trim()),
        preferredStudyHours: studyHours,
        onboardingComplete: true,
        buddyName,
        buddyPersonality: personality,
        schoolTiming,
        sleepTiming,
        targetExams: targetExams.split(',').map((s) => s.trim()),
        updatedAt: new Date().toISOString(),
      });
      router.replace('/(tabs)');
    } catch (e: unknown) {
      showAlert('Error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.flex}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.shell}>
          <WashiTape color="cyan" width={92} height={18} tilt={-2} style={{ marginBottom: -4 }} />
          <View style={styles.heroRow}>
            <Text style={styles.hero}>Build Your Study Desk</Text>
            <StampBadge label={`STEP ${step + 1}/3`} variant="purple" tilt={2} />
          </View>
          <Text style={styles.sub}>Personalize your timetable, target exams & AI study buddy</Text>

          {step === 0 && (
            <NotebookCard paperType="ruled" hasPaperClip clipColor="pink" style={styles.card}>
              <Input label="Your name" value={name} onChangeText={setName} placeholder="Alex" />
              <Input label="Class / Grade" value={classGrade} onChangeText={setClassGrade} placeholder="Class 12" />
              <Input label="Board" value={board} onChangeText={setBoard} placeholder="CBSE / ICSE" />
              <Input label="Weak subjects" value={weakSubjects} onChangeText={setWeakSubjects} placeholder="Math, Physics" />
              <Button label="Next Step →" variant="teal" onPress={() => setStep(1)} />
            </NotebookCard>
          )}

          {step === 1 && (
            <NotebookCard paperType="ruled" hasPaperClip clipColor="cyan" style={styles.card}>
              <Input label="Preferred study hours" value={studyHours} onChangeText={setStudyHours} />
              <Input label="School timing" value={schoolTiming} onChangeText={setSchoolTiming} placeholder="8 AM - 2 PM" />
              <Input label="Sleep timing" value={sleepTiming} onChangeText={setSleepTiming} placeholder="11 PM" />
              <Input label="Target exams" value={targetExams} onChangeText={setTargetExams} placeholder="Board, JEE..." />
              <View style={styles.row}>
                <Button label="Back" variant="ghost" onPress={() => setStep(0)} flex={1} />
                <Button label="Next Step →" variant="teal" onPress={() => setStep(2)} flex={1} />
              </View>
            </NotebookCard>
          )}

          {step === 2 && (
            <NotebookCard paperType="ruled" hasPaperClip clipColor="gold" style={styles.card}>
              <Input label="Buddy name" value={buddyName} onChangeText={setBuddyName} />
              <Text style={styles.label}>Buddy personality</Text>
              <View style={styles.chips}>
                {PERSONALITIES.map((p) => (
                  <Chip
                    key={p.id}
                    label={p.label}
                    selected={personality === p.id}
                    onPress={() => setPersonality(p.id)}
                  />
                ))}
              </View>
              <View style={styles.row}>
                <Button label="Back" variant="ghost" onPress={() => setStep(1)} flex={1} />
                <Button label="Launch My Desk 🚀" variant="purple" onPress={finish} loading={loading} flex={2} />
              </View>
            </NotebookCard>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, padding: spacing.lg, paddingVertical: spacing.xxl, alignItems: 'center', justifyContent: 'center' },
  shell: { width: '100%', maxWidth: 540 },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  hero: { ...typography.h1, color: colors.text, marginBottom: 4 },
  sub: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.xl },
  card: { padding: spacing.xl, ...shadows.card },
  label: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginBottom: spacing.sm, textTransform: 'uppercase' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.sm },
});
