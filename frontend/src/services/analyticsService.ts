import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { AnalyticsSnapshot } from '../types';
import { generateMemoryInsights } from './aiService';

export async function fetchAnalytics(userId: string): Promise<AnalyticsSnapshot> {
  const snap = await getDoc(doc(db, 'analytics', userId));
  if (snap.exists()) return snap.data() as AnalyticsSnapshot;

  const defaultSnapshot: AnalyticsSnapshot = {
    studyHoursWeek: 3.33,
    consistencyScore: 86,
    productivityScore: 72,
    subjectBreakdown: {
      Math: { blocks: 2, minutes: 80 },
      Chemistry: { blocks: 2, minutes: 70 },
      Physics: { blocks: 1, minutes: 45 },
    },
    procrastinationTrend: 'improving',
  };
  await setDoc(doc(db, 'analytics', userId), defaultSnapshot);
  return defaultSnapshot;
}

export async function getAIInsights(userId: string): Promise<string[]> {
  const analytics = await fetchAnalytics(userId);
  return generateMemoryInsights(analytics as unknown as Record<string, unknown>);
}
