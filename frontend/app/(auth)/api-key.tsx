import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  Pressable,
  Linking,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { testGeminiApiKey } from '../../src/ai/geminiClient';
import { config } from '../../src/constants/config';
import {
  Button,
  NotebookCard,
  StickyNote,
  WashiTape,
  StampBadge,
  Badge,
} from '../../src/components/ui';
import { FadeInView } from '../../src/components/ui/Animated';
import { showAlert } from '../../src/utils/alert';
import { colors, spacing, typography, radius, shadows } from '../../src/constants/theme';

function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 10) return '••••••••';
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`;
}

export default function ApiKeySetupScreen() {
  const profile = useAuthStore((s) => s.profile);
  const user = useAuthStore((s) => s.user);
  const storedKey = useSettingsStore((s) => s.geminiApiKey);
  const setGeminiApiKey = useSettingsStore((s) => s.setGeminiApiKey);
  const setApiKeyStepDone = useSettingsStore((s) => s.setApiKeyStepDone);

  const [apiKeyInput, setApiKeyInput] = useState(storedKey || '');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (storedKey && !apiKeyInput) {
      setApiKeyInput(storedKey);
    }
  }, [storedKey]);

  const hasBuiltInEnvKey = Boolean(config.geminiApiKey);
  const studentName = profile?.displayName || user?.displayName || 'Scholar';

  const proceedNext = () => {
    setApiKeyStepDone(true);
    router.replace('/');
  };

  const handleVerifyAndSave = async () => {
    const clean = apiKeyInput.trim();
    if (!clean) {
      setStatusMsg({
        type: 'err',
        text: 'Please paste your Gemini API key above, or tap "Skip for Now" below.',
      });
      return;
    }

    setTesting(true);
    setStatusMsg(null);
    try {
      const result = await testGeminiApiKey(clean);
      if (result.valid) {
        setGeminiApiKey(clean);
        setStatusMsg({ type: 'ok', text: result.message });
        showAlert('API Key Connected!', 'Your personal Gemini API key is verified and saved.');
        proceedNext();
      } else if (result.message.toLowerCase().includes('network error')) {
        // Save offline if user knows it is valid and internet/proxy blocked verification check
        setGeminiApiKey(clean);
        setStatusMsg({ type: 'ok', text: 'Saved locally! Verification skipped due to offline check.' });
        proceedNext();
      } else {
        setStatusMsg({ type: 'err', text: result.message });
      }
    } finally {
      setTesting(false);
    }
  };

  const handleSaveWithoutVerify = () => {
    const clean = apiKeyInput.trim();
    if (!clean) {
      setStatusMsg({ type: 'err', text: 'Paste a Gemini API key first or choose Skip for Now.' });
      return;
    }
    setGeminiApiKey(clean);
    showAlert('Key Saved', 'Your personal Gemini API key has been saved for this device.');
    proceedNext();
  };

  const handleClearKey = () => {
    setApiKeyInput('');
    setGeminiApiKey('');
    setStatusMsg({ type: 'ok', text: 'Cleared personal key.' });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <FadeInView>
              <View style={styles.headerBlock}>
                <WashiTape color="mint" width={96} height={18} tilt={-2} style={styles.washiTop} />
                <View style={styles.titleRow}>
                  <Text style={styles.title}>Connect Your AI Key 🔑</Text>
                  <StampBadge label="STEP 2" variant="teal" tilt={2} />
                </View>
                <Text style={styles.subtitle}>
                  Welcome, <Text style={styles.boldName}>{studentName}</Text>! Add your own Google Gemini API key so Paper Predictor, Doubt Solver, Concept Master & Schedule AI run smoothly on your personal quota.
                </Text>

                <View style={styles.statusRow}>
                  {storedKey ? (
                    <Badge label={`✅ Personal Key Saved (${maskApiKey(storedKey)})`} variant="mint" />
                  ) : hasBuiltInEnvKey ? (
                    <Badge label="⚡ App Default Key Available (Optional to Override)" variant="teal" />
                  ) : (
                    <Badge label="🔑 Personal API Key Recommended" variant="coral" />
                  )}
                </View>
              </View>
            </FadeInView>

            <FadeInView delay={90}>
              <NotebookCard
                paperType="ruled"
                hasPaperClip
                clipColor="cyan"
                clipPosition="right"
                style={styles.card}
              >
                <View style={styles.cardWashi}>
                  <WashiTape color="yellow" width={82} height={18} tilt={1.5} />
                </View>

                <Text style={styles.cardHeading}>Your Google Gemini API Key</Text>
                <Text style={styles.cardCaption}>
                  Stored securely on your device only. You can update or remove it anytime from Edit Vibe → AI Command.
                </Text>

                <View style={styles.inputShell}>
                  <Ionicons name="key-outline" size={18} color={colors.teal} style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={apiKeyInput}
                    onChangeText={(val) => {
                      setApiKeyInput(val);
                      if (statusMsg) setStatusMsg(null);
                    }}
                    secureTextEntry={!showKey}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder="Paste your key here (AIzaSy...)"
                    placeholderTextColor={colors.textMuted}
                  />
                  <Pressable onPress={() => setShowKey((prev) => !prev)} style={styles.iconBtn}>
                    <Ionicons
                      name={showKey ? 'eye-off-outline' : 'eye-outline'}
                      size={19}
                      color={colors.textSecondary}
                    />
                  </Pressable>
                  {apiKeyInput ? (
                    <Pressable onPress={handleClearKey} style={styles.iconBtn}>
                      <Ionicons name="close-circle-outline" size={19} color={colors.textMuted} />
                    </Pressable>
                  ) : null}
                </View>

                {statusMsg ? (
                  <View
                    style={[
                      styles.feedbackBox,
                      statusMsg.type === 'ok' ? styles.feedbackOk : styles.feedbackErr,
                    ]}
                  >
                    <Ionicons
                      name={statusMsg.type === 'ok' ? 'checkmark-circle' : 'alert-circle'}
                      size={18}
                      color={statusMsg.type === 'ok' ? '#059669' : '#DC2626'}
                    />
                    <Text
                      style={[
                        styles.feedbackText,
                        { color: statusMsg.type === 'ok' ? '#065F46' : '#991B1B' },
                      ]}
                    >
                      {statusMsg.text}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.primaryActions}>
                  <Button
                    label="Verify & Launch Study Desk"
                    variant="teal"
                    icon="sparkles"
                    loading={testing}
                    onPress={handleVerifyAndSave}
                  />
                  <View style={styles.secondaryRow}>
                    <Button
                      label="Save Without Checking"
                      variant="outline"
                      size="sm"
                      flex={1}
                      onPress={handleSaveWithoutVerify}
                    />
                    <Button
                      label={storedKey || hasBuiltInEnvKey ? 'Continue / Skip' : 'Skip for Now'}
                      variant="ghost"
                      size="sm"
                      flex={1}
                      onPress={proceedNext}
                    />
                  </View>
                </View>
              </NotebookCard>
            </FadeInView>

            <FadeInView delay={170}>
              <StickyNote
                color="yellow"
                tilt={-1.1}
                tape
                title="📌 HOW TO GET A FREE GEMINI KEY (30 SECONDS)"
                footer="Free tier works for Paper Predictor, Doubt Solver & Concept Master"
              >
                <View style={styles.stepsList}>
                  <Text style={styles.stepItem}>1. Tap "Open Google AI Studio" below and sign in with Google.</Text>
                  <Text style={styles.stepItem}>2. Click "Create API key" (select or create any project).</Text>
                  <Text style={styles.stepItem}>3. Copy the key starting with AIza... and paste it above!</Text>
                </View>
                <Button
                  label="Open Google AI Studio ↗"
                  variant="purple"
                  size="sm"
                  icon="open-outline"
                  onPress={() => Linking.openURL('https://aistudio.google.com/apikey')}
                  style={{ marginTop: spacing.md }}
                />
              </StickyNote>
            </FadeInView>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingVertical: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 640,
    gap: spacing.xl,
  },
  headerBlock: {
    position: 'relative',
    paddingTop: 10,
  },
  washiTop: {
    marginBottom: -4,
    marginLeft: -4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 14.5,
    color: colors.textSecondary,
    lineHeight: 21,
    marginTop: 6,
  },
  boldName: {
    color: colors.text,
    fontWeight: '800',
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.md,
  },
  card: {
    padding: spacing.xl,
    ...shadows.card,
  },
  cardWashi: {
    alignSelf: 'center',
    marginTop: -28,
    marginBottom: 10,
  },
  cardHeading: {
    ...typography.h3,
    color: colors.text,
    fontWeight: '800',
  },
  cardCaption: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 14.5,
    color: colors.text,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  iconBtn: {
    padding: 6,
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    marginBottom: spacing.md,
  },
  feedbackOk: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  feedbackErr: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  feedbackText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  primaryActions: {
    gap: spacing.sm,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  stepsList: {
    gap: 6,
    marginTop: 4,
  },
  stepItem: {
    fontSize: 13.5,
    color: '#1E293B',
    fontWeight: '600',
    lineHeight: 19,
  },
});
