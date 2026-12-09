import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/stores/authStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { updateUserProfile } from '../../src/services/authService';
import { GlassCard, Button } from '../../src/components/ui';
import { spacing, typography, getThemeColors, colors, ColorThemeKey, ColorModeKey } from '../../src/constants/theme';
import { showAlert } from '../../src/utils/alert';

export default function EditProfileModal() {
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);

  const [activeTab, setActiveTab] = useState<'basic' | 'social' | 'academic' | 'ai' | 'theme'>('basic');
  const [saving, setSaving] = useState(false);

  // Form State
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [schoolName, setSchoolName] = useState(profile?.schoolName ?? '');
  const [classGrade, setClassGrade] = useState(profile?.classGrade ?? 'Class 12');
  const [board, setBoard] = useState(profile?.board ?? 'CBSE');

  // Social & Contacts
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber ?? '');
  const [gmail, setGmail] = useState(profile?.gmail ?? profile?.email ?? '');
  const [instaHandle, setInstaHandle] = useState(profile?.instaHandle ?? '');
  const [discordHandle, setDiscordHandle] = useState(profile?.discordHandle ?? '');

  // Academic & Subject Hours
  const [examTargetMode, setExamTargetMode] = useState<string>(profile?.examTargetMode ?? 'jee');
  const [subjectHours, setSubjectHours] = useState<Record<string, number>>(
    profile?.subjectStudyHours ?? { Math: 2, Physics: 1.5, Chemistry: 1.5 }
  );

  // AI Directives & Personal API Key
  const storedGeminiKey = useSettingsStore((s) => s.geminiApiKey);
  const setStoredGeminiKey = useSettingsStore((s) => s.setGeminiApiKey);
  const [customDirectives, setCustomDirectives] = useState(profile?.customDirectives ?? '');
  const [geminiApiKey, setGeminiApiKey] = useState(storedGeminiKey ?? '');

  // Theme & Appearance
  const [colorTheme, setColorTheme] = useState<ColorThemeKey>(profile?.colorTheme ?? 'bright_notebook');
  const [colorMode, setColorMode] = useState<ColorModeKey>(profile?.colorMode ?? 'light');

  const themeColors = getThemeColors(colorTheme, colorMode);

  const handleUpdateSubjectHour = (subject: string, delta: number) => {
    setSubjectHours((prev) => {
      const current = prev[subject] ?? 1.5;
      const nextVal = Math.max(0.5, Math.min(6, Math.round((current + delta) * 10) / 10));
      return { ...prev, [subject]: nextVal };
    });
  };

  const handleSave = async () => {
    if (!profile?.uid) return;
    setSaving(true);
    try {
      const updates = {
        displayName,
        schoolName,
        classGrade,
        board,
        phoneNumber,
        gmail,
        instaHandle,
        discordHandle,
        examTargetMode: examTargetMode as any,
        subjectStudyHours: subjectHours,
        customDirectives,
        colorTheme,
        colorMode,
      };

      await updateUserProfile(profile.uid, updates);
      setStoredGeminiKey(geminiApiKey.trim());

      setProfile({
        ...profile,
        ...updates,
      });

      showAlert('Profile Saved!', 'Your preferences, theme, and AI directives have been updated.');
      router.back();
    } catch (e: any) {
      showAlert('Error Saving', e.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.bg }]}>
      <View style={[styles.header, { borderBottomColor: themeColors.border }]}>
        <View>
          <Text style={[styles.title, { color: themeColors.text }]}>Customize Profile & AI</Text>
          <Text style={[styles.subtitle, { color: themeColors.textSecondary }]}>
            Tailor your theme, social study handles, and AI commands
          </Text>
        </View>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={themeColors.text} />
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          <Pressable
            onPress={() => setActiveTab('basic')}
            style={[styles.tabItem, activeTab === 'basic' ? { backgroundColor: themeColors.primary } : { backgroundColor: colors.surface }]}
          >
            <Ionicons name="person-outline" size={16} color={activeTab === 'basic' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'basic' ? '#FFFFFF' : colors.textSecondary }]}>Basic</Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('social')}
            style={[styles.tabItem, activeTab === 'social' ? { backgroundColor: themeColors.primary } : { backgroundColor: colors.surface }]}
          >
            <Ionicons name="people-outline" size={16} color={activeTab === 'social' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'social' ? '#FFFFFF' : colors.textSecondary }]}>Socials</Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('academic')}
            style={[styles.tabItem, activeTab === 'academic' ? { backgroundColor: themeColors.primary } : { backgroundColor: colors.surface }]}
          >
            <Ionicons name="school-outline" size={16} color={activeTab === 'academic' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'academic' ? '#FFFFFF' : colors.textSecondary }]}>Exam & Hours</Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('ai')}
            style={[styles.tabItem, activeTab === 'ai' ? { backgroundColor: themeColors.primary } : { backgroundColor: colors.surface }]}
          >
            <Ionicons name="sparkles-outline" size={16} color={activeTab === 'ai' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'ai' ? '#FFFFFF' : colors.textSecondary }]}>AI Command</Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('theme')}
            style={[styles.tabItem, activeTab === 'theme' ? { backgroundColor: themeColors.primary } : { backgroundColor: colors.surface }]}
          >
            <Ionicons name="color-palette-outline" size={16} color={activeTab === 'theme' ? '#FFFFFF' : colors.textSecondary} />
            <Text style={[styles.tabText, { color: activeTab === 'theme' ? '#FFFFFF' : colors.textSecondary }]}>Theme & Mode</Text>
          </Pressable>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* TAB 1: BASIC INFO */}
        {activeTab === 'basic' && (
          <GlassCard style={styles.card}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Basic Information</Text>

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Your Full Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="e.g. Dilkash Kumar"
              placeholderTextColor={themeColors.textMuted}
            />

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>School Name</Text>
            <TextInput
              style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
              value={schoolName}
              onChangeText={setSchoolName}
              placeholder="e.g. PM SHRI Kendriya Vidyalaya No. 2"
              placeholderTextColor={themeColors.textMuted}
            />

            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={[styles.label, { color: themeColors.textSecondary }]}>Class / Grade</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
                  value={classGrade}
                  onChangeText={setClassGrade}
                  placeholder="e.g. Class 12"
                  placeholderTextColor={themeColors.textMuted}
                />
              </View>
              <View style={styles.col}>
                <Text style={[styles.label, { color: themeColors.textSecondary }]}>Board</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
                  value={board}
                  onChangeText={setBoard}
                  placeholder="e.g. CBSE / ICSE"
                  placeholderTextColor={themeColors.textMuted}
                />
              </View>
            </View>
          </GlassCard>
        )}

        {/* TAB 2: CONTACTS & SOCIAL HANDLES */}
        {activeTab === 'social' && (
          <GlassCard style={styles.card}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Social Handles & Contact Info</Text>
            <Text style={[styles.cardSub, { color: themeColors.textSecondary }]}>
              Connect with study peers targeting the same exam in the Community Hub!
            </Text>

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Phone Number (Optional)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              placeholder="e.g. +91 9876543210"
              placeholderTextColor={themeColors.textMuted}
            />

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Gmail / Email</Text>
            <TextInput
              style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
              value={gmail}
              onChangeText={setGmail}
              keyboardType="email-address"
              placeholder="e.g. dilkash@gmail.com"
              placeholderTextColor={themeColors.textMuted}
            />

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Instagram Handle</Text>
            <TextInput
              style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
              value={instaHandle}
              onChangeText={setInstaHandle}
              placeholder="e.g. @dilkash_studies"
              placeholderTextColor={themeColors.textMuted}
            />

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Discord Tag / Username</Text>
            <TextInput
              style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
              value={discordHandle}
              onChangeText={setDiscordHandle}
              placeholder="e.g. dilkash#1234 or @dilkash_pro"
              placeholderTextColor={themeColors.textMuted}
            />
          </GlassCard>
        )}

        {/* TAB 3: ACADEMIC TARGET & SUBJECT HOURS */}
        {activeTab === 'academic' && (
          <GlassCard style={styles.card}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Exam Target & Study Hours</Text>
            <Text style={[styles.cardSub, { color: themeColors.textSecondary }]}>
              Customize your exam preparation goal and daily self-study allocations
            </Text>

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Primary Exam Focus</Text>
            <View style={styles.pillGrid}>
              {[
                { id: 'board_only', label: 'Class Boards Only' },
                { id: 'jee', label: 'JEE Main & Advanced' },
                { id: 'neet', label: 'NEET Medical' },
                { id: 'cuet', label: 'CUET Entrance' },
                { id: 'other_competitive', label: 'Other Competitive' },
              ].map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => setExamTargetMode(item.id)}
                  style={[
                    styles.pill,
                    { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                    examTargetMode === item.id && { backgroundColor: themeColors.teal, borderColor: themeColors.teal },
                  ]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: themeColors.text },
                      examTargetMode === item.id && { color: '#0A0A0F', fontWeight: '700' },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { color: themeColors.textSecondary, marginTop: spacing.lg }]}>
              Daily Self-Study Hours (Subject-Wise)
            </Text>
            {['Math', 'Physics', 'Chemistry', 'Biology', 'English'].map((subj) => {
              const val = subjectHours[subj] ?? 1.5;
              return (
                <View key={subj} style={[styles.subjRow, { borderBottomColor: themeColors.border }]}>
                  <Text style={[styles.subjName, { color: themeColors.text }]}>{subj}</Text>
                  <View style={styles.counterRow}>
                    <Pressable
                      onPress={() => handleUpdateSubjectHour(subj, -0.5)}
                      style={[styles.counterBtn, { backgroundColor: themeColors.surface }]}
                    >
                      <Ionicons name="remove" size={16} color={themeColors.text} />
                    </Pressable>
                    <Text style={[styles.counterVal, { color: themeColors.teal }]}>{val} hrs</Text>
                    <Pressable
                      onPress={() => handleUpdateSubjectHour(subj, 0.5)}
                      style={[styles.counterBtn, { backgroundColor: themeColors.surface }]}
                    >
                      <Ionicons name="add" size={16} color={themeColors.text} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </GlassCard>
        )}

        {/* TAB 4: CUSTOM AI DIRECTIVE */}
        {activeTab === 'ai' && (
          <GlassCard style={styles.card}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Personal Gemini API Key</Text>
            <Text style={[styles.cardSub, { color: themeColors.textSecondary }]}>
              Stored locally on your device. Overrides the default key so all AI tools use your quota.
            </Text>
            <TextInput
              style={[styles.input, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
              value={geminiApiKey}
              onChangeText={setGeminiApiKey}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Paste Google Gemini API key (AIzaSy...)"
              placeholderTextColor={themeColors.textMuted}
            />

            <Text style={[styles.cardTitle, { color: themeColors.text, marginTop: spacing.md }]}>Custom AI Commands & Directives</Text>
            <Text style={[styles.cardSub, { color: themeColors.textSecondary }]}>
              Command your AI Study Buddy! Whatever you write here will be directly injected into Gemini's system instructions.
            </Text>

            <TextInput
              style={[styles.textarea, { backgroundColor: themeColors.surface, color: themeColors.text, borderColor: themeColors.border }]}
              multiline
              numberOfLines={6}
              value={customDirectives}
              onChangeText={setCustomDirectives}
              placeholder="e.g., Focus 70% of questions on numerical derivations. Always explain math step-by-step and remind me to solve JEE Previous Year Questions first!"
              placeholderTextColor={themeColors.textMuted}
            />

            <View style={[styles.tipBox, { backgroundColor: 'rgba(45,212,191,0.1)', borderColor: 'rgba(45,212,191,0.3)' }]}>
              <Ionicons name="information-circle" size={18} color={themeColors.teal} />
              <Text style={[styles.tipText, { color: themeColors.teal }]}>
                Buddy will enforce your custom commands across AI Doubt Solver, Paper Predictor, and Schedule Generator!
              </Text>
            </View>
          </GlassCard>
        )}

        {/* TAB 5: THEME & APPEARANCE */}
        {activeTab === 'theme' && (
          <GlassCard style={styles.card}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Stationery & Theme Palettes</Text>
            <Text style={[styles.cardSub, { color: themeColors.textSecondary }]}>
              Pick your bright study vibe! Choose from vibrant notebook palettes with paper & dark mode options.
            </Text>

            <Text style={[styles.label, { color: themeColors.textSecondary }]}>Color Palette Theme</Text>
            <View style={styles.themeGrid}>
              {[
                { id: 'bright_notebook', name: 'Notebook Pro 📓', primary: '#0284C7', secondary: '#FF3366' },
                { id: 'sunshine_stationery', name: 'Sunshine Desk ☀️', primary: '#EAB308', secondary: '#0284C7' },
                { id: 'cyber_pop', name: 'Cyber Pop ⚡', primary: '#8B5CF6', secondary: '#EC4899' },
                { id: 'pastel_candy', name: 'Pastel Candy 🍬', primary: '#F472B6', secondary: '#38BDF8' },
                { id: 'matcha_mint', name: 'Matcha Mint 🍵', primary: '#10B981', secondary: '#F59E0B' },
                { id: 'neon_teal', name: 'Neon Mint ✨', primary: '#2DD4BF', secondary: '#8B5CF6' },
                { id: 'sunset_rose', name: 'Sunset Glow 🌅', primary: '#F43F5E', secondary: '#FB923C' },
              ].map((th) => (
                <Pressable
                  key={th.id}
                  onPress={() => setColorTheme(th.id as ColorThemeKey)}
                  style={[
                    styles.themeCard,
                    { backgroundColor: themeColors.surface, borderColor: themeColors.border },
                    colorTheme === th.id && { borderColor: themeColors.teal, borderWidth: 2 },
                  ]}
                >
                  <View style={styles.colorDotRow}>
                    <View style={[styles.colorDot, { backgroundColor: th.primary }]} />
                    <View style={[styles.colorDot, { backgroundColor: th.secondary }]} />
                  </View>
                  <Text style={[styles.themeName, { color: themeColors.text }]}>{th.name}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.label, { color: themeColors.textSecondary, marginTop: spacing.lg }]}>Display Mode</Text>
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => setColorMode('light')}
                style={[
                  styles.modeBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  colorMode === 'light' && { backgroundColor: themeColors.primary, borderColor: themeColors.primary },
                ]}
              >
                <Ionicons name="sunny" size={18} color={colorMode === 'light' ? '#FFFFFF' : colors.text} />
                <Text style={[styles.modeText, { color: colorMode === 'light' ? '#FFFFFF' : colors.text }]}>Bright Notebook (Light)</Text>
              </Pressable>

              <Pressable
                onPress={() => setColorMode('dark')}
                style={[
                  styles.modeBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                  colorMode === 'dark' && { backgroundColor: themeColors.primary, borderColor: themeColors.primary },
                ]}
              >
                <Ionicons name="moon" size={18} color={colorMode === 'dark' ? '#FFFFFF' : colors.text} />
                <Text style={[styles.modeText, { color: colorMode === 'dark' ? '#FFFFFF' : colors.text }]}>Dark Slate</Text>
              </Pressable>
            </View>
          </GlassCard>
        )}

        <Button
          label={saving ? 'Saving Preferences...' : 'Save Profile & Customization'}
          variant="purple"
          icon="checkmark-circle"
          loading={saving}
          onPress={handleSave}
          style={{ marginTop: spacing.lg }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  title: { ...typography.h2, fontWeight: '700' },
  subtitle: { ...typography.caption, marginTop: 2 },
  closeBtn: { padding: spacing.xs },
  tabBar: { paddingVertical: spacing.sm },
  tabScroll: { paddingHorizontal: spacing.lg, gap: 8 },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  tabText: { fontSize: 13, fontWeight: '600' },
  content: { padding: spacing.lg, paddingBottom: 60 },
  card: { padding: spacing.lg, borderRadius: 16 },
  cardTitle: { ...typography.h3, marginBottom: 4 },
  cardSub: { ...typography.caption, marginBottom: spacing.md },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: spacing.sm },
  input: {
    padding: spacing.md,
    borderRadius: 12,
    fontSize: 14,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  row: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1 },
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillText: { fontSize: 12, fontWeight: '500' },
  subjRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  subjName: { fontSize: 14, fontWeight: '600' },
  counterRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  counterBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterVal: { fontSize: 13, fontWeight: '700', minWidth: 44, textAlign: 'center' },
  textarea: {
    padding: spacing.md,
    borderRadius: 12,
    fontSize: 14,
    borderWidth: 1,
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: spacing.md,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
  },
  tipText: { fontSize: 12, flex: 1, lineHeight: 16 },
  themeGrid: { flexDirection: 'row', gap: spacing.md, marginTop: 4 },
  themeCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  colorDotRow: { flexDirection: 'row', gap: 4, marginBottom: 6 },
  colorDot: { width: 14, height: 14, borderRadius: 7 },
  themeName: { fontSize: 12, fontWeight: '600' },
  modeRow: { flexDirection: 'row', gap: spacing.md, marginTop: 4 },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  modeText: { fontSize: 13, fontWeight: '600' },
});
