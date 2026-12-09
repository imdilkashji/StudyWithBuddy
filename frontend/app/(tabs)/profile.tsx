import React, { useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/stores/authStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { useGamificationStore } from '../../src/stores/gamificationStore';
import { logout } from '../../src/services/authService';
import {
  Button,
  Badge,
  NotebookCard,
  WashiTape,
  StampBadge,
} from '../../src/components/ui';
import { spacing, typography, getThemeColors, colors, borderRadius } from '../../src/constants/theme';

export default function ProfileTab() {
  const profile = useAuthStore((s) => s.profile);
  const { xp, streak, level, achievements } = useGamificationStore();
  const { notificationIntensity, focusModeAutoStart, setNotificationIntensity, setFocusModeAutoStart } =
    useSettingsStore();

  // Always enforce the bright, cool, rich stationery paper palette
  const themeColors = useMemo(
    () => getThemeColors(profile?.colorTheme ?? 'bright_notebook', 'light'),
    [profile?.colorTheme]
  );

  const handleLogout = useCallback(async () => {
    await logout();
    useAuthStore.getState().reset();
    router.replace('/(auth)/login');
  }, []);

  const examTargetLabel = useMemo(() => {
    switch (profile?.examTargetMode) {
      case 'jee':
        return 'JEE Main & Advanced';
      case 'neet':
        return 'NEET Medical';
      case 'cuet':
        return 'CUET Entrance';
      default:
        return 'Class Board Exams';
    }
  }, [profile?.examTargetMode]);

  const subTextHeader = useMemo(() => {
    const school = profile?.schoolName ? ` • ${profile.schoolName}` : '';
    return `${profile?.classGrade ?? 'Class 12'} • ${profile?.board ?? 'CBSE'}${school}`;
  }, [profile?.classGrade, profile?.board, profile?.schoolName]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header with Washi Tape */}
        <View style={styles.headerRow}>
          <View>
            <View style={styles.washiContainer}>
              <WashiTape color="mint" width={115} height={20} tilt={-2} />
            </View>
            <Text style={styles.title}>
              {profile?.displayName ?? 'Student'} 🎓
            </Text>
            <Text style={styles.sub}>{subTextHeader}</Text>
          </View>

          <Button
            label="Edit Vibe"
            icon="color-palette-outline"
            variant="purple"
            size="sm"
            onPress={() => router.push('/modals/edit-profile' as any)}
          />
        </View>

        {/* Academic Persona Notebook Card */}
        <NotebookCard
          paperType="ruled"
          hasPaperClip
          clipColor="pink"
          clipPosition="right"
          style={styles.card}
        >
          <View style={styles.badgeRow}>
            <StampBadge label={examTargetLabel} variant="teal" icon="school" tilt={-2} />
            <Badge
              label={`${profile?.colorTheme ?? 'bright_notebook'} (Notebook Pro)`}
              variant="coral"
            />
          </View>

          {profile?.customDirectives ? (
            <View style={styles.directiveBox}>
              <View style={styles.directiveHeader}>
                <Ionicons name="sparkles" size={14} color="#0284C7" />
                <Text style={styles.directiveLabel}>
                  Active AI Command Directive:
                </Text>
              </View>
              <Text style={styles.directiveText} numberOfLines={3}>
                {`"${profile.customDirectives}"`}
              </Text>
            </View>
          ) : null}
        </NotebookCard>

        {/* Gamification Stats */}
        <NotebookCard paperType="plain" hasPaperClip clipColor="gold" style={styles.card}>
          <Text style={styles.sectionTitle}>
            Study Performance & Milestones 🏆
          </Text>
          <View style={styles.stats}>
            <StampBadge label={`${xp} XP`} variant="purple" icon="flash" tilt={-2} />
            <StampBadge label={`🔥 ${streak} DAY STREAK`} variant="coral" tilt={2} />
            <StampBadge label={`LVL ${level}`} variant="yellow" tilt={-1} />
          </View>
          <View style={styles.tags}>
            {achievements.map((a) => (
              <Badge key={a} label={`⭐ ${a}`} variant="purple" />
            ))}
          </View>
        </NotebookCard>

        {/* Social Handles for Squad Connection */}
        <NotebookCard paperType="plain" style={styles.card}>
          <Text style={styles.sectionTitle}>Study Squad Handles</Text>
          <Text style={styles.subText}>
            Used to connect with your study buddies and study sessions
          </Text>

          <View style={styles.handleGrid}>
            <View style={styles.handleItem}>
              <View style={[styles.handleIconCircle, { backgroundColor: '#EEF2FF' }]}>
                <Ionicons name="logo-discord" size={18} color="#5865F2" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.handleLabel}>Discord</Text>
                <Text style={styles.handleValue}>
                  {profile?.discordHandle || 'Not linked'}
                </Text>
              </View>
            </View>

            <View style={styles.handleItem}>
              <View style={[styles.handleIconCircle, { backgroundColor: '#FDF2F8' }]}>
                <Ionicons name="logo-instagram" size={18} color="#E4405F" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.handleLabel}>Instagram</Text>
                <Text style={styles.handleValue}>
                  {profile?.instaHandle || 'Not linked'}
                </Text>
              </View>
            </View>

            <View style={styles.handleItem}>
              <View style={[styles.handleIconCircle, { backgroundColor: '#F0FDFA' }]}>
                <Ionicons name="mail" size={18} color="#0D9488" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.handleLabel}>Email</Text>
                <Text style={styles.handleValue}>
                  {profile?.gmail || profile?.email || 'Not set'}
                </Text>
              </View>
            </View>
          </View>
        </NotebookCard>

        {/* Settings */}
        <NotebookCard paperType="plain" style={styles.card}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <View style={styles.settingRow}>
            <Text style={styles.settingText}>Auto-start focus timer</Text>
            <Switch
              value={focusModeAutoStart}
              onValueChange={setFocusModeAutoStart}
              trackColor={{ false: '#CBD5E1', true: themeColors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
          <Text style={styles.intensityLabel}>
            {`Notifications Intensity: ${notificationIntensity.toUpperCase()}`}
          </Text>
          <View style={styles.intensityRow}>
            {(['low', 'medium', 'high'] as const).map((v) => {
              const isActive = notificationIntensity === v;
              return (
                <Button
                  key={v}
                  label={v.toUpperCase()}
                  size="sm"
                  variant={isActive ? 'purple' : 'outline'}
                  onPress={() => setNotificationIntensity(v)}
                  style={{ flex: 1 }}
                />
              );
            })}
          </View>
        </NotebookCard>

        <Button
          label="Sign out"
          variant="outline"
          onPress={handleLogout}
          style={{ marginTop: spacing.md }}
        />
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  sub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 3,
  },
  card: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: spacing.md,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.sm,
  },
  directiveBox: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    marginTop: spacing.sm,
  },
  directiveHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  directiveLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
  },
  directiveText: {
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 18,
    color: colors.text,
  },
  handleGrid: {
    gap: spacing.sm,
  },
  handleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  handleIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  handleValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: 1,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  settingText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  intensityLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  intensityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
