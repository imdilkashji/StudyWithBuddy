import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { resetPassword } from '../../src/services/authService';
import { Input, Button, NotebookCard, WashiTape } from '../../src/components/ui';
import { colors, spacing, typography, shadows } from '../../src/constants/theme';
import { showAlert } from '../../src/utils/alert';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) {
      showAlert('Email required', 'Enter your email address first.');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim());
      showAlert('Check your inbox', 'Password reset link sent.');
      router.back();
    } catch (e: unknown) {
      showAlert('Error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.shell}>
          <WashiTape color="yellow" width={86} height={18} tilt={-2} style={{ marginBottom: -4 }} />
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.sub}>We'll send a reset link to your registered email.</Text>
          <NotebookCard paperType="ruled" hasPaperClip clipColor="cyan" style={styles.card}>
            <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@school.com" />
            <Button label="Send Reset Link" variant="teal" onPress={handleReset} loading={loading} />
            <Button label="Back to Login" variant="ghost" onPress={() => router.back()} style={{ marginTop: spacing.sm }} />
          </NotebookCard>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, padding: spacing.lg, justifyContent: 'center', alignItems: 'center' },
  shell: { width: '100%', maxWidth: 460 },
  title: { ...typography.h1, color: colors.text },
  sub: { ...typography.caption, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.lg },
  card: { padding: spacing.xl, ...shadows.card },
});
