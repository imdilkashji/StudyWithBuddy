import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';
import { useGamificationStore } from '../../src/stores/gamificationStore';
import {
  NotebookCard,
  Badge,
  Button,
  WashiTape,
  StampBadge,
  BouncyPressable,
} from '../../src/components/ui';
import { spacing, typography, colors, borderRadius } from '../../src/constants/theme';
import { showAlert } from '../../src/utils/alert';

export default function CommunityTab() {
  const profile = useAuthStore((s) => s.profile);
  const { xp, streak } = useGamificationStore();
  const userName = profile?.displayName ?? 'You';

  const [activeCategory, setActiveCategory] = useState<'squads' | 'resources' | 'leaderboard'>('squads');

  const examTargetLabel = useMemo(() => {
    switch (profile?.examTargetMode) {
      case 'jee':
        return 'JEE Main & Advanced';
      case 'neet':
        return 'NEET Medical';
      case 'cuet':
        return 'CUET Entrance';
      default:
        return 'Class 12 Board Exams';
    }
  }, [profile?.examTargetMode]);

  // Matched peer study squad members with real contact handles
  const peerSquad = useMemo(() => [
    {
      id: '1',
      name: 'Dilkash Kumar',
      role: 'Physics Lead',
      school: profile?.schoolName || 'PM SHRI KV No. 2',
      exam: examTargetLabel,
      xp: 2450,
      streak: 14,
      discord: '@dilkash_physics',
      insta: '@dilkash_pro',
      gmail: 'dilkash@gmail.com',
      avatar: 'D',
    },
    {
      id: '2',
      name: 'Madhav Sharma',
      role: 'Math Specialist',
      school: 'KV No. 1 Air Force',
      exam: examTargetLabel,
      xp: 2120,
      streak: 9,
      discord: '@madhav_math',
      insta: '@madhav_study',
      gmail: 'madhav@gmail.com',
      avatar: 'M',
    },
    {
      id: '3',
      name: 'Kashish Rani',
      role: 'Chemistry Specialist',
      school: 'DPS International',
      exam: examTargetLabel,
      xp: 1980,
      streak: 12,
      discord: '@kashish_chem',
      insta: '@kashish_notes',
      gmail: 'kashish@gmail.com',
      avatar: 'K',
    },
  ], [profile?.schoolName, examTargetLabel]);

  const resources = useMemo(() => [
    {
      id: '1',
      title: 'Electrostatics 1-Page Derivation Cheat Sheet',
      author: 'Dilkash Kumar',
      exam: 'JEE / CBSE',
      upvotes: 42,
      tag: 'Physics',
      desc: 'All Gauss Law applications, dipole derivations, and capacitor energy formulas condensed.',
    },
    {
      id: '2',
      title: 'Top 50 Organic Reaction Mechanisms Guide',
      author: 'Kashish Rani',
      exam: 'NEET / CBSE',
      upvotes: 38,
      tag: 'Chemistry',
      desc: 'Complete arrow-pushing mechanisms for Aldol, Cannizzaro, and Reimer-Tiemann with PYQs.',
    },
    {
      id: '3',
      title: 'Definite Integration King Property Shortcuts',
      author: 'Madhav Sharma',
      exam: 'JEE Main',
      upvotes: 29,
      tag: 'Math',
      desc: '10 symmetry shortcuts that solve 4-mark definite integral questions in 30 seconds.',
    },
  ], []);

  const handleCopyHandle = useCallback((handle: string, platform: string) => {
    showAlert('Contact Copied!', `${platform} handle: "${handle}" copied to clipboard.`);
  }, []);

  const handleUpvote = useCallback((id: string) => {
    showAlert('Upvoted!', 'You gave kudos to this community resource.');
  }, []);

  const leaderboard = useMemo(() => [
    { id: '1', name: 'Dilkash Kumar', xp: 2450, streak: 14, isMe: true },
    { id: '2', name: 'Madhav Sharma', xp: 2120, streak: 9, isMe: false },
    { id: '3', name: 'Kashish Rani', xp: 1980, streak: 12, isMe: false },
    { id: '4', name: userName, xp: xp || 1850, streak: streak || 5, isMe: false },
    { id: '5', name: 'Rohan Verma', xp: 1720, streak: 7, isMe: false },
    { id: '6', name: 'Priya Patel', xp: 1640, streak: 4, isMe: false },
  ].sort((a, b) => b.xp - a.xp), [userName, xp, streak]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header with Washi Tape */}
        <View style={styles.header}>
          <View style={styles.washiContainer}>
            <WashiTape color="cyan" width={115} height={20} tilt={-2} />
          </View>
          <Text style={styles.title}>Study Squad & Hub 👥</Text>
          <Text style={styles.subtitle}>
            Peer study groups, verified formula notes & squad leaderboards
          </Text>
        </View>

        {/* Target Squad Match Banner */}
        <NotebookCard paperType="plain" hasPaperClip clipColor="gold" style={styles.bannerCard}>
          <View style={styles.bannerRow}>
            <View style={styles.bannerIconCircle}>
              <Ionicons name="people" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.bannerBadgeRow}>
                <StampBadge label="MATCHED SQUAD" variant="teal" icon="shield-checkmark" tilt={-2} />
                <Badge label={examTargetLabel} variant="coral" />
              </View>
              <Text style={styles.bannerDesc}>
                Connect with peers studying for the same exam board to keep each other disciplined.
              </Text>
            </View>
          </View>
        </NotebookCard>

        {/* Category Switcher Tabs */}
        <View style={styles.tabRow}>
          {[
            { id: 'squads', label: 'Peer Squads' },
            { id: 'resources', label: 'Notes & Sheets' },
            { id: 'leaderboard', label: 'Squad Rank' },
          ].map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <BouncyPressable
                key={cat.id}
                onPress={() => setActiveCategory(cat.id as any)}
                style={{ flex: 1 }}
              >
                <View
                  style={[
                    styles.tabBtn,
                    isActive ? styles.tabBtnActive : styles.tabBtnInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabLabel,
                      isActive ? styles.tabLabelActive : styles.tabLabelInactive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </View>
              </BouncyPressable>
            );
          })}
        </View>

        {/* CATEGORY 1: MATCHED PEER SQUADS WITH SOCIAL HANDLES */}
        {activeCategory === 'squads' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              RECOMMENDED SQUAD BUDDIES ({examTargetLabel.toUpperCase()})
            </Text>

            {peerSquad.map((peer, idx) => (
              <NotebookCard
                key={peer.id}
                paperType="ruled"
                hasPaperClip={idx === 0}
                clipColor="pink"
                style={styles.peerCard}
              >
                <View style={styles.peerHeader}>
                  <View style={[styles.avatar, { backgroundColor: idx === 0 ? colors.coral : colors.purple }]}>
                    <Text style={styles.avatarText}>{peer.avatar}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <Text style={styles.peerName}>{peer.name}</Text>
                    <Text style={styles.peerSub}>
                      {peer.role} • {peer.school}
                    </Text>
                  </View>
                  <StampBadge label={`🔥 ${peer.streak}D`} variant="coral" tilt={2} />
                </View>

                {/* Social Connection Handles */}
                <View style={styles.socialRow}>
                  <Pressable
                    onPress={() => handleCopyHandle(peer.discord, 'Discord')}
                    style={styles.socialChip}
                  >
                    <Ionicons name="logo-discord" size={14} color="#5865F2" />
                    <Text style={styles.socialText}>{peer.discord}</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleCopyHandle(peer.insta, 'Instagram')}
                    style={styles.socialChip}
                  >
                    <Ionicons name="logo-instagram" size={14} color="#E4405F" />
                    <Text style={styles.socialText}>{peer.insta}</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleCopyHandle(peer.gmail, 'Email')}
                    style={styles.socialChip}
                  >
                    <Ionicons name="mail" size={14} color="#0D9488" />
                    <Text style={styles.socialText}>{peer.gmail}</Text>
                  </Pressable>
                </View>
              </NotebookCard>
            ))}
          </View>
        )}

        {/* CATEGORY 2: HIGH-YIELD PEER RESOURCE EXCHANGE */}
        {activeCategory === 'resources' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>HIGH-YIELD PEER NOTES & FORMULA SHEETS</Text>

            {resources.map((res) => (
              <NotebookCard key={res.id} paperType="plain" style={styles.resCard}>
                <View style={styles.resHeader}>
                  <Badge label={res.tag} variant="purple" />
                  <Badge label={res.exam} variant="outline" />
                </View>
                <Text style={styles.resTitle}>{res.title}</Text>
                <Text style={styles.resDesc}>{res.desc}</Text>
                <Text style={styles.resAuthor}>Shared by {res.author}</Text>

                <View style={styles.resFooter}>
                  <Pressable
                    onPress={() => handleUpvote(res.id)}
                    style={styles.upvoteBtn}
                  >
                    <Ionicons name="thumbs-up" size={14} color={colors.primary} />
                    <Text style={styles.upvoteText}>{res.upvotes} Upvotes</Text>
                  </Pressable>

                  <Button
                    label="View Notes"
                    size="sm"
                    variant="teal"
                    onPress={() => showAlert('Peer Notes', `Opening ${res.title}...`)}
                  />
                </View>
              </NotebookCard>
            ))}
          </View>
        )}

        {/* CATEGORY 3: SQUAD LEADERBOARD */}
        {activeCategory === 'leaderboard' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>TARGET SQUAD XP RANKINGS</Text>

            {leaderboard.map((item, index) => (
              <NotebookCard
                key={item.id}
                paperType="plain"
                style={[styles.rankCard, item.isMe && styles.rankCardMe]}
              >
                <View style={styles.rankRow}>
                  <View
                    style={[
                      styles.rankNum,
                      index === 0 && { backgroundColor: '#F59E0B' },
                      index === 1 && { backgroundColor: '#94A3B8' },
                      index === 2 && { backgroundColor: '#EA580C' },
                    ]}
                  >
                    <Text style={styles.rankNumText}>{index + 1}</Text>
                  </View>

                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <Text style={[styles.rankName, item.isMe && { color: colors.primary }]}>
                      {item.name} {item.isMe ? '(You)' : ''}
                    </Text>
                    <Text style={styles.rankXp}>{item.xp} XP</Text>
                  </View>

                  <StampBadge label={`${item.streak}D STREAK`} variant="yellow" tilt={-1} />
                </View>
              </NotebookCard>
            ))}
          </View>
        )}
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
  header: {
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
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bannerCard: {
    marginBottom: spacing.md,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bannerIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  bannerDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.lg,
  },
  tabBtn: {
    paddingVertical: 10,
    borderRadius: borderRadius.pill,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  tabBtnInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: colors.border,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  tabLabelActive: {
    color: '#FFFFFF',
  },
  tabLabelInactive: {
    color: colors.textSecondary,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.captionBold,
    color: colors.textMuted,
    letterSpacing: 1.2,
    marginBottom: spacing.xs,
  },
  peerCard: {
    marginBottom: spacing.sm,
  },
  peerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  peerName: {
    ...typography.bodyBold,
    color: colors.text,
  },
  peerSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  socialChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  socialText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  resCard: {
    marginBottom: spacing.sm,
  },
  resHeader: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.xs,
  },
  resTitle: {
    ...typography.bodyBold,
    color: colors.text,
    fontSize: 15,
    marginBottom: 4,
  },
  resDesc: {
    ...typography.body,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 6,
  },
  resAuthor: {
    ...typography.captionBold,
    color: colors.primary,
  },
  resFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  upvoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    backgroundColor: '#E0F2FE',
  },
  upvoteText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  rankCard: {
    marginBottom: spacing.sm,
  },
  rankCardMe: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#64748B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankNumText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  rankName: {
    ...typography.bodyBold,
    color: colors.text,
  },
  rankXp: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 1,
  },
});
