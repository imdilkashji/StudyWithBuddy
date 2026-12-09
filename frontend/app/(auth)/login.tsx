import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  useWindowDimensions,
  TextInput,
} from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { signInWithEmail, signInLocally } from '../../src/services/authService';
import { useGoogleAuth } from '../../src/hooks/useGoogleAuth';
import { isFirebaseReady } from '../../src/lib/firebase';
import {
  Button,
  NotebookCard,
  StickyNote,
  WashiTape,
  StampBadge,
  Badge,
} from '../../src/components/ui';
import { FadeInView } from '../../src/components/ui/Animated';
import { showAlert, getErrorMessage } from '../../src/utils/alert';
import { colors, spacing, typography, radius, shadows } from '../../src/constants/theme';

const FEATURE_HIGHLIGHTS = [
  { icon: 'document-text-outline' as const, color: colors.coral, text: 'AI Paper Predictor with custom blueprints & PDF export' },
  { icon: 'school-outline' as const, color: colors.purple, text: 'Concept Master: 7-stage adaptive tutoring engine' },
  { icon: 'code-slash-outline' as const, color: colors.teal, text: 'FLUX Tracer for visual C & Python execution' },
  { icon: 'calendar-outline' as const, color: colors.mint, text: 'Smart Timetable Builder & Live Pomodoro Desk' },
];

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const isWide = width >= 880;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localLoading, setLocalLoading] = useState(false);
  const [error, setError] = useState('');
  const { signInWithGoogle, loading: googleLoading } = useGoogleAuth();

  const goAfterLogin = () => {
    router.replace('/(auth)/api-key' as any);
  };

  const handleLogin = async () => {
    setError('');
    if (!email.trim() || !password) {
      const msg = 'Please enter both your email and password.';
      setError(msg);
      showAlert('Missing fields', msg);
      return;
    }
    setLoading(true);
    try {
      await signInWithEmail(email.trim(), password);
      goAfterLogin();
    } catch (e: unknown) {
      const msg = getErrorMessage(e);
      setError(msg);
      showAlert('Login failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    if (!isFirebaseReady) {
      const msg = 'Google Sign-In needs Firebase config in frontend/.env. Use Email or Local Guest Mode below!';
      setError(msg);
      showAlert('Local Mode Active', msg);
      return;
    }
    try {
      const result = await signInWithGoogle();
      if (result && !result.cancelled) {
        goAfterLogin();
      }
    } catch (e: unknown) {
      const msg = getErrorMessage(e);
      setError(msg);
      showAlert('Google Sign-In failed', msg);
    }
  };

  const handleGuestMode = async () => {
    setError('');
    setLocalLoading(true);
    try {
      const nameFromEmail = email.trim() ? email.trim().split('@')[0] : 'Student';
      const cleanEmail = email.trim() || 'guest@studywithbuddy.local';
      await signInLocally(nameFromEmail, cleanEmail);
      goAfterLogin();
    } catch (e: unknown) {
      const msg = getErrorMessage(e);
      setError(msg);
      showAlert('Error', msg);
    } finally {
      setLocalLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, isWide && styles.scrollWide]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.deskShell, isWide && styles.deskShellWide]}>
            {/* LEFT / TOP BRAND SHOWCASE */}
            <View style={[styles.leftCol, isWide && styles.leftColWide]}>
              <FadeInView>
              <View style={styles.brandBlock}>
                <WashiTape color="yellow" width={92} height={18} tilt={-3} style={styles.brandWashi} />
                <View style={styles.brandTitleRow}>
                  <Text style={styles.logo}>StudyWithBuddy</Text>
                  <StampBadge label="PRO" variant="coral" tilt={3} />
                </View>
                <Text style={styles.tagline}>
                  Your bright AI study desk, exam predictor & coding companion.
                </Text>
              </View>

              <StickyNote
                color="yellow"
                tilt={isWide ? -1.4 : -0.6}
                tape
                title="📌 INSIDE YOUR STUDY DESK"
                footer={isFirebaseReady ? 'Cloud Sync + Personal AI Key' : 'Offline & Personal AI Key Ready'}
              >
                <View style={styles.featureList}>
                  {FEATURE_HIGHLIGHTS.map((item) => (
                    <View key={item.text} style={styles.featureRow}>
                      <View style={[styles.featureIconBox, { backgroundColor: `${item.color}18` }]}>
                        <Ionicons name={item.icon} size={16} color={item.color} />
                      </View>
                      <Text style={styles.featureText}>{item.text}</Text>
                    </View>
                  ))}
                </View>
              </StickyNote>

              <View style={styles.modePillRow}>
                <Badge
                  label={isFirebaseReady ? '☁️ Firebase Connected' : '💻 Local Desk Ready'}
                  variant={isFirebaseReady ? 'teal' : 'purple'}
                />
                <Badge label="🔑 BYO Gemini Key Supported" variant="yellow" />
              </View>
              </FadeInView>
            </View>

            {/* RIGHT / MAIN LOGIN NOTEBOOK CARD */}
            <View style={[styles.rightCol, isWide && styles.rightColWide]}>
              <FadeInView delay={110}>
              <NotebookCard
                paperType="ruled"
                hasPaperClip
                clipColor="pink"
                clipPosition="right"
                style={styles.card}
              >
                <View style={styles.cardWashiWrap}>
                  <WashiTape color="cyan" width={88} height={18} tilt={-1.5} />
                </View>

                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>Open Your Notebook</Text>
                  <Text style={styles.cardSub}>
                    Sign in to continue — next you can link your own Gemini API key.
                  </Text>
                </View>

                {error ? (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={18} color="#DC2626" />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                <View style={styles.fieldGroup}>
                  <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
                  <View style={styles.inputShell}>
                    <Ionicons name="mail-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      placeholder="you@school.com"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <View style={styles.labelRow}>
                    <Text style={styles.inputLabel}>PASSWORD</Text>
                    <Link href="/(auth)/forgot-password" asChild>
                      <Pressable>
                        <Text style={styles.forgotLink}>Forgot password?</Text>
                      </Pressable>
                    </Link>
                  </View>
                  <View style={styles.inputShell}>
                    <Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.textInput}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      placeholder="Enter your password"
                      placeholderTextColor={colors.textMuted}
                      onSubmitEditing={handleLogin}
                    />
                    <Pressable onPress={() => setShowPassword((prev) => !prev)} style={styles.eyeBtn}>
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={19}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                  </View>
                </View>

                <Button
                  label="Sign In & Setup AI Key"
                  variant="teal"
                  icon="arrow-forward"
                  onPress={handleLogin}
                  loading={loading}
                  style={styles.primaryBtn}
                />

                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>OR</Text>
                  <View style={styles.dividerLine} />
                </View>

                <View style={styles.altButtons}>
                  <Button
                    label="Continue with Google"
                    variant="purple"
                    icon="logo-google"
                    onPress={handleGoogle}
                    loading={googleLoading}
                  />
                  <Button
                    label={isFirebaseReady ? 'Quick Local / Guest Desk' : 'Enter Local Study Desk (No Account Needed)'}
                    variant="outline"
                    icon="laptop-outline"
                    onPress={handleGuestMode}
                    loading={localLoading}
                  />
                </View>

                <View style={styles.footerRow}>
                  <Text style={styles.footerText}>New to StudyWithBuddy? </Text>
                  <Link href="/(auth)/signup" asChild>
                    <Pressable>
                      <Text style={styles.footerLink}>Create account →</Text>
                    </Pressable>
                  </Link>
                </View>
              </NotebookCard>
              </FadeInView>
            </View>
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
    justifyContent: 'center',
  },
  scrollWide: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
  },
  deskShell: {
    width: '100%',
    maxWidth: 520,
    gap: spacing.xl,
  },
  deskShellWide: {
    maxWidth: 1020,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxxl,
  },
  leftCol: {
    gap: spacing.lg,
  },
  leftColWide: {
    flex: 1,
  },
  rightCol: {
    width: '100%',
  },
  rightColWide: {
    flex: 1.05,
    maxWidth: 480,
  },
  brandBlock: {
    position: 'relative',
    paddingTop: 10,
  },
  brandWashi: {
    marginBottom: -4,
    marginLeft: -4,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  logo: {
    fontSize: 34,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.8,
  },
  tagline: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 22,
    marginTop: 6,
    fontWeight: '500',
  },
  featureList: {
    gap: 10,
    marginTop: 4,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    lineHeight: 18,
  },
  modePillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  card: {
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    ...shadows.card,
  },
  cardWashiWrap: {
    alignSelf: 'center',
    marginTop: -30,
    marginBottom: 10,
  },
  cardHead: {
    marginBottom: spacing.lg,
  },
  cardTitle: {
    ...typography.h2,
    color: colors.text,
    fontWeight: '800',
  },
  cardSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
  },
  fieldGroup: {
    marginBottom: spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.textSecondary,
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  forgotLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.teal,
    marginBottom: 6,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  eyeBtn: {
    padding: 4,
  },
  primaryBtn: {
    marginTop: spacing.xs,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1,
  },
  altButtons: {
    gap: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  footerText: {
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  footerLink: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.purple,
  },
});
