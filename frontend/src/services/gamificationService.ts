import { doc, getDoc, setDoc, updateDoc, increment } from 'firebase/firestore';
import { db, isFirebaseReady } from '../lib/firebase';
import type { GamificationState } from '../types';
import { format, differenceInCalendarDays, parseISO } from 'date-fns';

const XP_REWARDS = {
  session_complete: 40,
  schedule_created: 120,
  doubt_solved: 25,
  streak_day: 50,
  paper_generated: 80,
};

export async function fetchGamification(userId: string): Promise<GamificationState> {
  const initial: GamificationState = {
    xp: 0,
    level: 1,
    streak: 0,
    longestStreak: 0,
    achievements: [],
  };
  if (!isFirebaseReady || userId.startsWith('local-') || userId === 'demo') return initial;
  const snap = await getDoc(doc(db, 'gamification', userId));
  if (snap.exists()) return snap.data() as GamificationState;
  await setDoc(doc(db, 'gamification', userId), initial);
  return initial;
}

export async function awardXp(userId: string, reason: keyof typeof XP_REWARDS) {
  const amount = XP_REWARDS[reason];
  if (!isFirebaseReady || userId.startsWith('local-') || userId === 'demo') return amount;
  const ref = doc(db, 'gamification', userId);
  await updateDoc(ref, { xp: increment(amount) }).catch(async () => {
    await setDoc(ref, { xp: amount, level: 1, streak: 0, longestStreak: 0, achievements: [] });
  });
  return amount;
}

export async function updateStreak(userId: string): Promise<number> {
  if (!isFirebaseReady || userId.startsWith('local-') || userId === 'demo') return 1;
  const ref = doc(db, 'gamification', userId);
  const snap = await getDoc(ref);
  const data = (snap.data() as GamificationState) ?? {
    xp: 0,
    level: 1,
    streak: 0,
    longestStreak: 0,
    achievements: [],
  };
  const today = format(new Date(), 'yyyy-MM-dd');
  let streak = data.streak;

  if (data.lastStudyDate) {
    const diff = differenceInCalendarDays(parseISO(today), parseISO(data.lastStudyDate));
    if (diff === 1) streak += 1;
    else if (diff > 1) streak = 1;
  } else {
    streak = 1;
  }

  const longestStreak = Math.max(streak, data.longestStreak);
  await setDoc(ref, { ...data, streak, longestStreak, lastStudyDate: today }, { merge: true });
  return streak;
}

export function levelFromXp(xp: number): number {
  return Math.floor(xp / 200) + 1;
}
