import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/stores/authStore';
import { askDoubt } from '../../src/services/aiService';
import { extractTextFromImage } from '../../src/services/ocrService';
import { useGamificationStore } from '../../src/stores/gamificationStore';
import { GlassCard, Button, Badge, Chip } from '../../src/components/ui';
import { SUGGESTED_PROMPTS } from '../../src/data/mockData';
import { colors, spacing, typography } from '../../src/constants/theme';
import { showAlert } from '../../src/utils/alert';

export default function DoubtSolverModal() {
  const profile = useAuthStore((s) => s.profile);
  const user = useAuthStore((s) => s.user);
  const addXp = useGamificationStore((s) => s.addXp);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [subject, setSubject] = useState('Math');
  const [mode, setMode] = useState('step-by-step');
  const [attachment, setAttachment] = useState<{ name: string; mimeType: string; data: string } | null>(null);

  const solve = async (overrideMode?: string) => {
    if (!question.trim() && !attachment) {
      showAlert('Buddy says:', 'Please type your doubt or upload an image/PDF first!');
      return;
    }
    const activeMode = typeof overrideMode === 'string' ? overrideMode : mode;
    setLoading(true);
    setAnswer('');
    try {
      const { solveDoubt: solveLocal } = await import('../../src/ai/geminiClient');
      
      // Personality and buddy info
      const personality = profile?.buddyPersonality ?? 'chill_friend';
      const buddyName = profile?.buddyName ?? 'Buddy';
      
      let finalAnswer = '';
      const attachments = attachment ? [{ mimeType: attachment.mimeType, data: attachment.data }] : undefined;
      
      if (user) {
        const result = await askDoubt(user.uid, question || `Please explain the attached file: ${attachment?.name}`, { 
          subject, 
          mode: activeMode, 
          profile: profile ?? {},
          level: profile?.classGrade, // Pass student's grade/level
          attachments,
        });
        finalAnswer = result.answer ?? '';
      } else {
        finalAnswer = await solveLocal(question || `Please explain the attached file: ${attachment?.name}`, {
          subject,
          mode: activeMode,
          personality,
          buddyName,
          attachments,
        });
      }
      
      setAnswer(finalAnswer);
      addXp(50); // Doubts are worth more XP!
    } catch (e: unknown) {
      showAlert('AI Brain Fog', (e as Error).message || 'Something went wrong while thinking.');
    } finally {
      setLoading(false);
    }
  };

  const pickAttachment = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const fileName = asset.name;
      const mimeType = asset.mimeType || 'application/pdf';

      if (asset.file) {
        // Web platform FileReader
        const fileObj = asset.file;
        const reader = new FileReader();
        reader.onload = () => {
          const base64Data = (reader.result as string).split(',')[1];
          setAttachment({ name: fileName, mimeType, data: base64Data });
          showAlert('Attachment Selected!', `Buddy loaded "${fileName}" for your doubt explanation.`);
        };
        reader.readAsDataURL(fileObj);
      } else {
        // Native platform FileSystem
        const FileSystem = require('expo-file-system');
        const base64Data = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        setAttachment({ name: fileName, mimeType, data: base64Data });
        showAlert('Attachment Selected!', `Buddy loaded "${fileName}".`);
      }
    } catch (err: any) {
      showAlert('Selection Error', err.message || 'Failed to select document or image');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>AI Doubt Solver</Text>
          <Button label="Close" variant="ghost" size="sm" onPress={() => router.back()} />
        </View>
        <Text style={styles.sub}>Upload questions and get step-by-step solutions with explanations.</Text>

        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Subject (e.g., Math)"
            placeholderTextColor={colors.textMuted}
            value={subject}
            onChangeText={setSubject}
          />
        </View>

        <TextInput
          style={styles.textarea}
          placeholder="Type a question or paste text..."
          placeholderTextColor={colors.textMuted}
          value={question}
          onChangeText={setQuestion}
          multiline
        />

        <PressableArea onPress={pickAttachment} attachment={attachment} onClear={() => setAttachment(null)} />

        <View style={styles.chips}>
          {['Solve Whole Paper', 'Hints Only', 'ELI12', 'Latex Steps'].map((c) => (
            <Chip key={c} label={c} selected={mode.includes(c.split(' ')[0]!)} onPress={() => setMode(c)} />
          ))}
        </View>

        <View style={styles.actions}>
          <Button 
            label="Ask Buddy" 
            variant="purple" 
            icon="sparkles" 
            onPress={() => solve()} 
            loading={loading} 
            flex={1} 
          />
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={colors.teal} size="large" />
            <Text style={styles.loadingText}>Buddy is thinking...</Text>
          </View>
        )}

        {answer ? (
          <GlassCard glow="purple" style={{ marginTop: spacing.lg }}>
            <View style={styles.answerHeader}>
              <Badge label={`${profile?.buddyName || 'Buddy'}'s Wisdom`} variant="teal" />
            </View>
            <Text style={styles.answer}>{answer}</Text>
            <View style={styles.answerActions}>
              <Button 
                label="Explain Like I'm 12" 
                variant="outline" 
                size="sm" 
                onPress={() => { setMode('ELI12'); solve('ELI12'); }} 
              />
            </View>
          </GlassCard>
        ) : null}

        <Text style={styles.section}>Suggested</Text>
        {SUGGESTED_PROMPTS.map((p) => (
          <Button key={p} label={p.slice(0, 40) + '...'} variant="dark" size="sm" onPress={() => setQuestion(p)} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function PressableArea({ onPress, attachment, onClear }: { onPress: () => void; attachment: { name: string } | null; onClear: () => void }) {
  if (attachment) {
    return (
      <View style={styles.attachmentBadgeContainer}>
        <GlassCard style={styles.attachmentCard} glow="purple">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Ionicons name="document-text-outline" size={20} color={colors.purple} style={{ marginRight: 8 }} />
              <Text style={{ color: colors.text, fontWeight: '500', flex: 1 }} numberOfLines={1}>
                {attachment.name}
              </Text>
            </View>
            <Button label="Remove" variant="ghost" size="sm" onPress={onClear} />
          </View>
        </GlassCard>
      </View>
    );
  }
  return (
    <Button
      label="Upload images or PDFs (multiple supported)"
      variant="outline"
      icon="cloud-upload"
      onPress={onPress}
      style={{ marginVertical: spacing.md }}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...typography.h1, color: colors.text },
  sub: { ...typography.caption, color: colors.textSecondary, marginVertical: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  textarea: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: spacing.lg,
    color: colors.text,
    minHeight: 120,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    textAlignVertical: 'top',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm },
  answer: { color: colors.text, marginTop: spacing.md, lineHeight: 22 },
  answerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  answerActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  section: { ...typography.h3, color: colors.text, marginTop: spacing.xl, marginBottom: spacing.sm },
  loadingContainer: { alignItems: 'center', marginTop: spacing.xl },
  loadingText: { color: colors.teal, marginTop: spacing.sm, ...typography.caption },
  attachmentBadgeContainer: {
    marginVertical: spacing.md,
  },
  attachmentCard: {
    padding: spacing.md,
    borderRadius: 12,
  },
});
