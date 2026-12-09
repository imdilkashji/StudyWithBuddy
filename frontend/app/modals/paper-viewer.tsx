import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useAuthStore } from '../../src/stores/authStore';
import { useGamificationStore } from '../../src/stores/gamificationStore';
import { generatePracticePaper } from '../../src/services/aiService';
import { GlassCard, Button, Badge, Chip } from '../../src/components/ui';
import type { PaperQuestion } from '../../src/types';
import { colors, spacing, typography } from '../../src/constants/theme';
import { showAlert } from '../../src/utils/alert';

export default function PaperViewerModal() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const [questions, setQuestions] = useState<PaperQuestion[]>([]);
  const [selected, setSelected] = useState<PaperQuestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'solved' | 'unsolved'>('all');
  
  // Custom predicted paper maker parameters
  const [subject, setSubject] = useState('Math');
  const [topic, setTopic] = useState('Algebra');
  const [count, setCount] = useState('6');
  const [difficulty, setDifficulty] = useState<'easy' | 'mixed' | 'hard'>('mixed');
  const [specialNotes, setSpecialNotes] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; mimeType: string; data: string }[]>([]);
  const [outputStyle, setOutputStyle] = useState<'steps' | 'answer'>('steps');

  const handleUploadMaterial = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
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
          setUploadedFiles((prev) => [...prev, { name: fileName, mimeType, data: base64Data }]);
          showAlert('Uploaded successfully!', `Buddy indexed "${fileName}" to analyze for question prediction.`);
        };
        reader.readAsDataURL(fileObj);
      } else {
        // Native platform FileSystem
        const FileSystem = require('expo-file-system');
        const base64Data = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        setUploadedFiles((prev) => [...prev, { name: fileName, mimeType, data: base64Data }]);
        showAlert('Uploaded successfully!', `Buddy indexed "${fileName}" to analyze.`);
      }
    } catch (err: any) {
      showAlert('Upload Error', err.message || 'Failed to select PDF document');
    }
  };

  const generate = async () => {
    if (!subject.trim() || !topic.trim()) {
      showAlert('Buddy says:', 'Please specify a subject and topic first!');
      return;
    }
    setLoading(true);
    setQuestions([]);
    try {
      const countNum = parseInt(count, 10) || 5;
      const qs = await generatePracticePaper(
        subject, 
        topic, 
        countNum, 
        difficulty,
        {
          board: profile?.board || 'CBSE',
          blueprint: `Output style requested: ${outputStyle}. Special Commands: ${specialNotes}`,
          pastPaperContext: uploadedFiles.length 
            ? `Focus questions on content matching files: ${uploadedFiles.map(f => f.name).join(', ')}`
            : 'Standard syllabus material.',
          attachments: uploadedFiles.map((f) => ({ mimeType: f.mimeType, data: f.data })),
        }
      );
      setQuestions(qs);
      if (qs.length > 0) setSelected(qs[0]);
      showAlert('Paper Generated!', `Buddy predicted ${qs.length} questions matching your upload & notes.`);
    } catch (e: unknown) {
      showAlert('Paper Maker Error', (e as Error).message || 'Buddy got stuck in the printer!');
    } finally {
      setLoading(false);
    }
  };

  const handleELI12 = async () => {
    if (!selected) return;
    setLoading(true);
    try {
      const { solveDoubt } = await import('../../src/ai/geminiClient');
      const explanation = await solveDoubt(
        `Explain this question and answer in simple terms: ${selected.text}. Answer: ${selected.answer}`,
        { mode: 'ELI12', personality: profile?.buddyPersonality ?? 'chill_friend', buddyName: profile?.buddyName ?? 'Buddy' }
      );
      showAlert(`Explain Like I'm 12`, explanation);
    } catch (e: unknown) {
      showAlert('Error', (e as Error).message || 'Could not simplify question.');
    } finally {
      setLoading(false);
    }
  };

  const filtered = questions.filter((q) => {
    if (filter === 'solved') return q.solved;
    if (filter === 'unsolved') return !q.solved;
    return true;
  });

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Practice Paper Maker</Text>
            <Badge label="AI Predicted Papers" variant="teal" />
          </View>
          <Button label="Close" variant="ghost" size="sm" onPress={() => router.back()} />
        </View>

        <Text style={styles.meta}>Upload study materials, assignments, or PYQs. Buddy generates 1-2 predicted custom papers.</Text>

        {/* Configurations Form */}
        <GlassCard style={styles.formCard} glow="teal">
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Subject (e.g. Math)"
              placeholderTextColor={colors.textMuted}
              value={subject}
              onChangeText={setSubject}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Topic (e.g. Algebra)"
              placeholderTextColor={colors.textMuted}
              value={topic}
              onChangeText={setTopic}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Questions count"
              placeholderTextColor={colors.textMuted}
              value={count}
              onChangeText={setCount}
              keyboardType="numeric"
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Difficulty (mixed)"
              placeholderTextColor={colors.textMuted}
              value={difficulty}
              onChangeText={(text) => setDifficulty(text as any)}
            />
          </View>

          {/* Files List */}
          <View style={styles.filesContainer}>
            <Text style={styles.sectionLabel}>Uploaded Materials</Text>
            {uploadedFiles.map((file, idx) => (
              <View key={`${file.name}-${idx}`} style={styles.fileRow}>
                <Ionicons name="document-text-outline" size={16} color={colors.teal} style={{ marginRight: 6 }} />
                <Text style={styles.fileName}>{file.name}</Text>
              </View>
            ))}
            <Button
              label="Upload Assignment/Notes PDF"
              variant="outline"
              icon="cloud-upload"
              size="sm"
              onPress={handleUploadMaterial}
              style={{ marginTop: spacing.sm }}
            />
          </View>

          {/* Special commands/notes */}
          <Text style={styles.sectionLabel}>Special Commands & Blueprint Instructions</Text>
          <TextInput
            style={styles.textarea}
            placeholder="Tell Buddy which topics are most important, specify blueprints (e.g., 5 MCQs, 2 long answers)..."
            placeholderTextColor={colors.textMuted}
            value={specialNotes}
            onChangeText={setSpecialNotes}
            multiline
          />

          {/* Output style */}
          <Text style={styles.sectionLabel}>Output Style</Text>
          <View style={styles.chips}>
            {['Steps + Reason', 'Answer Only'].map((opt) => (
              <Chip
                key={opt}
                label={opt}
                selected={
                  (opt.includes('Steps') && outputStyle === 'steps') ||
                  (opt.includes('Only') && outputStyle === 'answer')
                }
                onPress={() => {
                  if (opt.includes('Steps')) setOutputStyle('steps');
                  else if (opt.includes('Only')) setOutputStyle('answer');
                }}
              />
            ))}
          </View>

          <Button
            label="Generate Predicted Practice Paper"
            icon="sparkles"
            loading={loading}
            onPress={generate}
            style={{ marginTop: spacing.md }}
          />
        </GlassCard>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={colors.teal} size="large" />
            <Text style={styles.loadingText}>Buddy is analyzing documents and predicting questions...</Text>
          </View>
        )}

        {/* Questions list */}
        {questions.length > 0 && (
          <View style={{ marginTop: spacing.xl }}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Predicted Questions</Text>
              <Badge label={`${questions.length} Items`} variant="purple" />
            </View>

            <View style={styles.filters}>
              {(['all', 'solved', 'unsolved'] as const).map((f) => (
                <Button
                  key={f}
                  label={f}
                  size="sm"
                  variant={filter === f ? 'purple' : 'ghost'}
                  onPress={() => setFilter(f)}
                />
              ))}
            </View>

            {filtered.map((q, i) => (
              <GlassCard key={q.id} onPress={() => setSelected(q)} style={styles.qCard}>
                <View style={styles.qRow}>
                  <View style={styles.num}><Text style={styles.numText}>{i + 1}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.qTitle}>{q.title}</Text>
                    <Text style={styles.qSnippet} numberOfLines={1}>{q.text}</Text>
                    <View style={styles.tags}>
                      <Badge label={q.topic} variant="purple" />
                      <Badge label={q.difficulty} variant="muted" />
                    </View>
                  </View>
                  <Button label={q.solved ? 'Review' : 'Open'} size="sm" variant={q.solved ? 'outline' : 'teal'} />
                </View>
              </GlassCard>
            ))}
          </View>
        )}

        {selected && (
          <GlassCard glow="purple" style={{ marginTop: spacing.lg }}>
            <Text style={styles.section}>Selected Question</Text>
            <Text style={styles.qText}>{selected.text}</Text>
            {selected.steps?.map((s, i) => (
              <Text key={i} style={styles.step}>Step {i + 1}: {s}</Text>
            ))}
            <Text style={styles.answerText}>Predicted Answer: {selected.answer}</Text>
            <View style={styles.aiBtns}>
              <Button label="ELI12" variant="teal" size="sm" onPress={handleELI12} flex={1} />
            </View>
          </GlassCard>
        )}

        {questions.length > 0 && (
          <Button
            label="Start Practice Session"
            icon="play"
            onPress={() =>
              router.push({
                pathname: '/modals/session',
                params: {
                  subject,
                  topic,
                  durationMinutes: '30',
                },
              })
            }
            style={{ marginTop: spacing.lg }}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: spacing.lg, paddingBottom: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md },
  title: { ...typography.h1, color: colors.text },
  meta: { color: colors.textSecondary, marginBottom: spacing.lg, lineHeight: 18 },
  formCard: { padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  input: {
    backgroundColor: colors.bgElevated,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  textarea: {
    backgroundColor: colors.bgElevated,
    borderRadius: 12,
    padding: spacing.md,
    color: colors.text,
    minHeight: 80,
    borderWidth: 1,
    borderColor: colors.border,
    textAlignVertical: 'top',
  },
  sectionLabel: { color: colors.textSecondary, fontSize: 13, fontWeight: '600', marginTop: spacing.sm },
  filesContainer: { marginVertical: spacing.xs },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  fileName: { color: colors.teal, fontSize: 13, fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.xs },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { ...typography.h2, color: colors.text },
  filters: { flexDirection: 'row', gap: 8, marginBottom: spacing.md },
  qCard: { marginBottom: spacing.sm },
  qRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  num: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#FFFFFF', fontWeight: '700' },
  qTitle: { color: colors.text, fontWeight: '600' },
  qSnippet: { color: colors.textMuted, fontSize: 12 },
  tags: { flexDirection: 'row', gap: 6, marginTop: 6 },
  section: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  qText: { color: colors.text, fontSize: 16, marginBottom: spacing.md },
  step: { color: colors.textSecondary, marginBottom: 4 },
  answerText: { color: colors.teal, fontWeight: '600', marginTop: spacing.md },
  aiBtns: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  loadingContainer: { alignItems: 'center', marginTop: spacing.xl },
  loadingText: { color: colors.teal, marginTop: spacing.sm, textAlign: 'center', ...typography.caption },
});
