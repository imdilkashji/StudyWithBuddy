import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  FlatList,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/stores/authStore';
import { useGamificationStore } from '../../src/stores/gamificationStore';
import { ScheduleCard } from '../../src/components/dashboard/ScheduleCard';
import {
  Button,
  Badge,
  GradientBar,
  NotebookCard,
  StickyNote,
  WashiTape,
  StampBadge,
  PaperClip,
  BouncyPressable,
} from '../../src/components/ui';
import {
  FadeInView,
  PulsingOrb,
  FloatingStationery,
  StickerPop,
} from '../../src/components/ui/Animated';
import { useScheduleStore } from '../../src/stores/scheduleStore';
import { MOCK_SCHEDULE_BLOCKS, ACHIEVEMENTS } from '../../src/data/mockData';
import { spacing, typography, getThemeColors, colors, shadows } from '../../src/constants/theme';
import { scheduleBlockReminders } from '../../src/services/notificationService';
import { showAlert } from '../../src/utils/alert';

export default function DashboardScreen() {
  const profile = useAuthStore((s) => s.profile);
  const { xp, streak, level, achievements: userAchievements } = useGamificationStore();
  const name = profile?.displayName ?? 'Alex';
  const stored = useScheduleStore((s) => s.blocks);
  const blocks = stored.length ? stored : MOCK_SCHEDULE_BLOCKS;

  // Always enforce the bright, cool, rich stationery paper palette requested by user
  const themeColors = useMemo(
    () => getThemeColors(profile?.colorTheme ?? 'bright_notebook', 'light'),
    [profile?.colorTheme]
  );

  // Dynamic Weekly Goal calculation
  const { completedBlocks, totalBlocks, weeklyProgress } = useMemo(() => {
    const completed = blocks.filter((b) => b.status === 'completed').length;
    const total = blocks.length || 7;
    const progress = Math.round((completed / total) * 100);
    return { completedBlocks: completed, totalBlocks: total, weeklyProgress: progress };
  }, [blocks]);

  // Dynamic Achievements
  const displayAchievements = useMemo(
    () => (userAchievements && userAchievements.length ? userAchievements : ACHIEVEMENTS),
    [userAchievements]
  );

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

  // Quick Action triggers
  const handleSetAllAlarms = useCallback(async () => {
    try {
      await scheduleBlockReminders(blocks);
      showAlert('Alarms Enabled', 'Notifications auto-scheduled for your study blocks.');
    } catch (e: unknown) {
      showAlert('Alarms Error', (e as Error).message || 'Failed to schedule alarms.');
    }
  }, [blocks]);

  const schoolSubText = useMemo(() => {
    const school = profile?.schoolName ? `${profile.schoolName} • ` : '';
    const grade = profile?.classGrade ?? 'Class 12';
    const board = profile?.board ?? 'CBSE';
    return `${school}${grade} (${board})`;
  }, [profile?.schoolName, profile?.classGrade, profile?.board]);

  const renderScheduleBlock = useCallback(({ item }: { item: (typeof blocks)[0] }) => (
    <ScheduleCard block={item} />
  ), []);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: themeColors.bg }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        
        {/* DESK HEADER WITH WASHI TAPE */}
        <View style={styles.header}>
          <View style={{ position: 'relative' }}>
            <WashiTape color="yellow" width={68} height={16} tilt={-3} style={styles.headerWashi} />
            <Text style={[styles.brand, { color: themeColors.text }]}>StudyWithBuddy</Text>
            <Text style={[styles.schoolSub, { color: themeColors.textSecondary }]}>{schoolSubText}</Text>
          </View>

          <View style={styles.headerRight}>
            <StampBadge label="ACTIVE" color="emerald" size="sm" tilt={2} />
            <Pressable
              onPress={() => router.push('/modals/edit-profile' as any)}
              style={[styles.avatar, { backgroundColor: themeColors.primary }]}
            >
              <Text style={styles.avatarText}>{name[0]?.toUpperCase() ?? 'A'}</Text>
            </Pressable>
          </View>
        </View>

        {/* HERO SECTION AS DESK NOTEBOOK */}
        <FadeInView delay={80}>
          <NotebookCard
            variant="cream"
            paperClip="pink"
            clipCorner="top-right"
            clipTilt={-8}
            glow="teal"
            style={styles.heroCard}
          >
            <View style={styles.heroRow}>
              <View style={styles.heroText}>
                <View style={styles.greetingRow}>
                  <Text style={[styles.greeting, { color: themeColors.text }]}>{`Hey ${name}!`}</Text>
                  <Text style={styles.greetingHandwave}>✏️</Text>
                </View>

                <View style={styles.badgeRow}>
                  <StampBadge label={examTargetLabel} color="indigo" size="sm" tilt={-1.5} />
                  <Badge label="DAILY SPRINT" variant="coral" />
                </View>

                <Text style={[styles.heroSub, { color: themeColors.textSecondary }]}>
                  Your interactive study notebook & AI tutor is synced and ready.
                </Text>

                <View style={styles.heroBtns}>
                  <Button
                    label="Start Session"
                    icon="play"
                    size="sm"
                    variant="teal"
                    onPress={() => router.push('/modals/session' as any)}
                  />
                  <Button
                    label="Ask Buddy"
                    variant="purple"
                    icon="chatbubble"
                    size="sm"
                    onPress={() => router.push('/modals/doubt-solver' as any)}
                  />
                </View>
              </View>

              <FloatingStationery offsetY={5} duration={2600}>
                <PulsingOrb>
                  <LinearGradient
                    colors={[themeColors.teal, themeColors.purple]}
                    style={styles.orb}
                  >
                    <Ionicons name="sparkles" size={28} color="#FFFFFF" />
                  </LinearGradient>
                </PulsingOrb>
              </FloatingStationery>
            </View>
          </NotebookCard>
        </FadeInView>

        {/* CUSTOM AI DIRECTIVE AS A REALISTIC STICKY NOTE */}
        {profile?.customDirectives ? (
          <FadeInView delay={120}>
            <View style={{ marginHorizontal: spacing.lg }}>
              <StickyNote color="yellow" tilt={-1.8} tape={true} title="📌 AI COMMAND DIRECTIVE">
                <Text style={[styles.directiveText, { color: '#0F172A' }]} numberOfLines={3}>
                  {`"${profile.customDirectives}"`}
                </Text>
              </StickyNote>
            </View>
          </FadeInView>
        ) : null}

        {/* WEEKLY GOAL AS A RULED NOTEBOOK CARD */}
        <FadeInView delay={150}>
          <NotebookCard
            variant="ruled"
            paperClip="cyan"
            clipCorner="top-right"
            clipTilt={-6}
            glow="purple"
            style={styles.goalCard}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.cardTitle, { color: themeColors.text }]}>Weekly Study Log</Text>
              <StampBadge label={`${weeklyProgress}% DONE`} color="amber" size="sm" tilt={2} />
            </View>
            <GradientBar progress={weeklyProgress} height={7} variant="progress" />
            <Text style={[styles.goalMeta, { color: themeColors.textSecondary }]}>
              {`✨ ${completedBlocks} of ${totalBlocks} study blocks mastered this week`}
            </Text>
          </NotebookCard>
        </FadeInView>

        {/* TODAY'S SCHEDULE PLANNER */}
        <View style={styles.sectionHead}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionIcon}>📅</Text>
            <Text style={[styles.sectionTitle, { color: themeColors.text }]}>Today's Schedule</Text>
          </View>
          <Pressable onPress={() => router.push('/modals/schedule-all' as any)}>
            <Text style={[styles.viewAll, { color: themeColors.coral }]}>Open Planner →</Text>
          </Pressable>
        </View>

        <FlatList
          horizontal
          data={blocks}
          keyExtractor={(item) => item.id}
          renderItem={renderScheduleBlock}
          showsHorizontalScrollIndicator={false}
          initialNumToRender={4}
          maxToRenderPerBatch={6}
          windowSize={5}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 6 }}
        />

        {/* DESK ACCESSORIES / QUICK ACTIONS */}
        <NotebookCard
          style={styles.quickActions}
          variant="plain"
          washi="yellow"
          washiTilt={-1.5}
        >
          <Text style={[styles.cardTitle, { color: themeColors.text }]}>Desk Accessories</Text>
          <View style={styles.quickGrid}>
            <BouncyPressable style={styles.actionBtn} onPress={() => router.push('/modals/code-visualizer' as any)}>
              <View style={[styles.actionIconBox, { backgroundColor: 'rgba(2,132,199,0.12)' }]}>
                <Ionicons name="code-slash" size={22} color={themeColors.teal} />
              </View>
              <Text style={[styles.actionText, { color: themeColors.text }]}>FLUX Tracer</Text>
            </BouncyPressable>

            <BouncyPressable style={styles.actionBtn} onPress={handleSetAllAlarms}>
              <View style={[styles.actionIconBox, { backgroundColor: 'rgba(139,92,246,0.12)' }]}>
                <Ionicons name="alarm" size={22} color={themeColors.purple} />
              </View>
              <Text style={[styles.actionText, { color: themeColors.text }]}>Set Alarms</Text>
            </BouncyPressable>

            <BouncyPressable style={styles.actionBtn} onPress={() => router.push('/modals/paper-predictor' as any)}>
              <View style={[styles.actionIconBox, { backgroundColor: 'rgba(255,51,102,0.12)' }]}>
                <Ionicons name="sparkles" size={22} color={themeColors.coral} />
              </View>
              <Text style={[styles.actionText, { color: themeColors.text }]}>Predict Paper</Text>
            </BouncyPressable>

            <BouncyPressable style={styles.actionBtn} onPress={() => router.push('/modals/edit-profile' as any)}>
              <View style={[styles.actionIconBox, { backgroundColor: 'rgba(16,185,129,0.12)' }]}>
                <Ionicons name="color-palette" size={22} color={themeColors.mint} />
              </View>
              <Text style={[styles.actionText, { color: themeColors.text }]}>Theme & Bio</Text>
            </BouncyPressable>
          </View>
        </NotebookCard>

        {/* ACHIEVEMENTS STAMP COLLECTION */}
        <NotebookCard
          style={styles.achieve}
          variant="cream"
          paperClip="gold"
          clipCorner="top-left"
          clipTilt={8}
        >
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.cardTitle, { color: themeColors.text }]}>Stamps & Badges</Text>
            <View style={styles.statsRow}>
              <Badge label={`+${xp} XP`} variant="yellow" />
              <Badge label={`🔥 ${streak} Days`} variant="coral" />
              <Badge label={`Lv ${level}`} variant="teal" />
            </View>
          </View>
          <View style={styles.tags}>
            {displayAchievements.map((a, i) => (
              <StickerPop key={a} delay={i * 60}>
                <StampBadge
                  label={a}
                  color={i % 3 === 0 ? 'indigo' : i % 3 === 1 ? 'emerald' : 'violet'}
                  tilt={(i % 2 === 0 ? -1 : 1) * (2 + (i % 3))}
                  size="sm"
                />
              </StickerPop>
            ))}
          </View>
        </NotebookCard>

        {/* AI TOOLKIT NOTEBOOK CHAPTERS */}
        <View style={styles.toolkitHeaderWrap}>
          <Text style={[styles.toolkitTitle, { color: themeColors.text }]}>AI-Powered Study Toolkit</Text>
          <Text style={[styles.toolkitSub, { color: themeColors.textSecondary }]}>
            {`Interactive notebook modules tailored for ${examTargetLabel}.`}
          </Text>
        </View>

        <FeatureCard
          title="FLUX (Code Visualizer)"
          desc="Step-by-step memory & execution tracer for C & Python with live variable grids, call stack & control flow."
          action="Open Tracer"
          variant="teal"
          paperClip={true}
          clipColor="cyan"
          badgeText="TraceWise v2"
          onPress={() => router.push('/modals/code-visualizer' as any)}
        />

        <FeatureCard
          title="CONCEPT MASTER"
          desc="Adaptive Socratic concept progression engine taking you from fundamentals to JEE Advanced & competitive mastery."
          action="Master a Concept"
          variant="purple"
          paperClip={true}
          clipColor="purple"
          badgeText="Socratic ZPD"
          onPress={() => router.push('/modals/concept-master' as any)}
        />

        <FeatureCard
          title="AI Doubt Solver"
          desc="Snap or upload questions and textbook diagrams for step-by-step reasoning powered by multimodal AI."
          action="Solve a Doubt"
          variant="coral"
          washi={true}
          washiColor="pink"
          badgeText="Step-by-Step"
          onPress={() => router.push('/modals/doubt-solver' as any)}
        />

        <FeatureCard
          title="AI Paper Predictor"
          desc="Predict & generate formal mock exam papers from study notes & blueprint PDFs with 98.4% pattern alignment."
          action="Predict Exam"
          variant="yellow"
          paperClip={true}
          clipColor="gold"
          badgeText="98% Blueprint"
          onPress={() => router.push('/modals/paper-predictor' as any)}
        />

        <FeatureCard
          title="AI Study Schedule Builder"
          desc="Smart automated study blocks with circadian alarms, Ebbinghaus spaced-repetition & focus mode."
          action="Build Schedule"
          variant="teal"
          washi={true}
          washiColor="mint"
          badgeText="Spaced Repetition"
          onPress={() => router.push('/modals/schedule-builder' as any)}
        />

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureCard({
  title,
  desc,
  action,
  onPress,
  variant = 'teal',
  paperClip = false,
  clipColor = 'pink',
  washi = false,
  washiColor = 'yellow',
  badgeText,
}: {
  title: string;
  desc: string;
  action: string;
  onPress: () => void;
  variant?: 'teal' | 'purple' | 'coral' | 'yellow';
  paperClip?: boolean;
  clipColor?: any;
  washi?: boolean;
  washiColor?: any;
  badgeText?: string;
}) {
  return (
    <NotebookCard
      style={styles.featureCard}
      variant="plain"
      paperClip={paperClip ? clipColor : false}
      washi={washi ? washiColor : false}
      glow={variant}
      onPress={onPress}
    >
      <View style={styles.cardHeaderRow}>
        <Text style={styles.cardTitle}>{title}</Text>
        {badgeText ? (
          <Badge
            label={badgeText}
            variant={variant === 'coral' ? 'coral' : variant}
          />
        ) : null}
      </View>
      <Text style={styles.featureDesc}>{desc}</Text>
      <View style={{ alignSelf: 'flex-start' }}>
        <Button label={action} variant={variant} size="sm" onPress={onPress} />
      </View>
    </NotebookCard>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingBottom: spacing.xxxl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  headerWashi: {
    position: 'absolute',
    top: -10,
    left: 12,
  },
  brand: { ...typography.h3, fontWeight: '800', letterSpacing: -0.3 },
  schoolSub: { fontSize: 11.5, marginTop: 1, fontWeight: '600' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    ...shadows.pop,
  },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  heroCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroText: { flex: 1 },
  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  greeting: { ...typography.h2, fontWeight: '800' },
  greetingHandwave: { fontSize: 20 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap', alignItems: 'center' },
  heroSub: { ...typography.caption, marginVertical: spacing.sm, lineHeight: 19 },
  heroBtns: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  orb: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  directiveText: { fontSize: 13.5, fontStyle: 'italic', lineHeight: 20, fontWeight: '500' },
  goalCard: { marginHorizontal: spacing.lg, marginBottom: spacing.lg },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  cardTitle: { ...typography.h3, fontWeight: '800', color: colors.text },
  goalMeta: { ...typography.caption, marginTop: spacing.sm, fontWeight: '600' },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionIcon: { fontSize: 18 },
  sectionTitle: { ...typography.h2, fontWeight: '800' },
  viewAll: { fontWeight: '700', fontSize: 13 },
  achieve: { marginHorizontal: spacing.lg, marginBottom: spacing.lg },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing.xs },
  statsRow: { flexDirection: 'row', gap: 6 },
  quickActions: { marginHorizontal: spacing.lg, marginBottom: spacing.lg },
  quickGrid: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
  actionBtn: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  actionIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  actionText: { fontSize: 11, fontWeight: '700', marginTop: 6 },
  toolkitHeaderWrap: { paddingHorizontal: spacing.lg, marginTop: spacing.sm },
  toolkitTitle: { ...typography.h2, fontWeight: '800' },
  toolkitSub: { ...typography.caption, marginBottom: spacing.md, marginTop: 2 },
  featureCard: { marginHorizontal: spacing.lg, marginBottom: spacing.md },
  featureDesc: { ...typography.body, fontSize: 13.5, color: colors.textSecondary, marginBottom: spacing.md, lineHeight: 19 },
});
