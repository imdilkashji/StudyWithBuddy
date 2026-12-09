import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { signUpWithEmail } from '../../src/services/authService';
import { useGoogleAuth } from '../../src/hooks/useGoogleAuth';
import { isFirebaseReady } from '../../src/lib/firebase';
import { Input, Button, NotebookCard, WashiTape, StampBadge } from '../../src/components/ui';
import { FadeInView } from '../../src/components/ui/Animated';
import { showAlert, getErrorMessage } from '../../src/utils/alert';
import { colors, spacing, typography, radius, shadows } from '../../src/constants/theme';

export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signInWithGoogle, loading: googleLoading } = useGoogleAuth();

  const handleSignup = async () => {
    setError('');
    if (!name.trim() || !email.trim() || !password) {
      const msg = 'Please fill name, email, and password.';
      setError(msg);
      showAlert('Missing fields', msg);
      return;
    }
    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters.';
      setError(msg);
      showAlert('Weak password', msg);
      return;
    }
    setLoading(true);
    try {
      await signUpWithEmail(email.trim(), password, name.trim());
      router.replace('/(auth)/api-key' as any);
    } catch (e: unknown) {
      const msg = getErrorMessage(e);
      setError(msg);
      showAlert('Signup failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    if (!isFirebaseReady) {
      const msg = 'Google Sign-Up requires Firebase config in frontend/.env. Use the form above for Local Study Mode!';
      setError(msg);
      showAlert('Local Mode Active', msg);
      return;
    }
    try {
      const r = await signInWithGoogle();
      if (r && !r.cancelled) router.replace('/(auth)/api-key' as any);
    } catch (e: unknown) {
      const msg = getErrorMessage(e);
      setError(msg);
      showAlert('Google Sign-In', msg);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.shell}>
            <FadeInView>
              <View style={styles.headBlock}>
                <WashiTape color="pink" width={92} height={18} tilt={-2} style={styles.washi} />
                <View style={styles.titleRow}>
                  <Text style={styles.logo}>Join StudyWithBuddy</Text>
                  <StampBadge label="NEW DESK" variant="teal" tilt={2} />
                </View>
                <Text style={styles.sub}>Create your study notebook & connect your Gemini AI key next.</Text>
              </View>
            </FadeInView>

            <FadeInView delay={90}>
              <NotebookCard
                paperType="ruled"
                hasPaperClip
                clipColor="purple"
                clipPosition="right"
                style={styles.card}
              >
                {error ? <Text style={styles.error}>{error}</Text> : null}
                <Input label="Your Name" value={name} onChangeText={setName} placeholder="Alex" />
                <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@school.com" />
                <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Min 6 characters" />
                <Button label="Create Account & Setup AI Key" variant="teal" onPress={handleSignup} loading={loading} />
                <Button
                  label="Sign up with Google"
                  variant="purple"
                  icon="logo-google"
                  onPress={handleGoogle}
                  loading={googleLoading}
                  style={{ marginTop: spacing.sm }}
                />
                <View style={styles.footerRow}>
                  <Text style={styles.footerText}>Already have an account? </Text>
                  <Link href="/(auth)/login" asChild>
                    <Pressable>
                      <Text style={styles.link}>Sign in →</Text>
                    </Pressable>
                  </Link>
                </View>
              </NotebookCard>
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
  container: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingVertical: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shell: { width: '100%', maxWidth: 480, gap: spacing.lg },
  headBlock: { paddingTop: 10 },
  washi: { marginBottom: -4, marginLeft: -4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  logo: { ...typography.h1, color: colors.text },
  sub: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  card: { padding: spacing.xl, ...shadows.card },
  error: {
    color: '#B91C1C',
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    fontSize: 13.5,
    fontWeight: '600',
  },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  footerText: { fontSize: 13.5, color: colors.textSecondary },
  link: { fontSize: 13.5, color: colors.purple, fontWeight: '800' },
});
