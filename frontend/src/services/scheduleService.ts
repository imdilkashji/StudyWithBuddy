import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseReady } from '../lib/firebase';
import { cacheSchedule, getCachedSchedule } from '../lib/offlineCache';
import type { StudyBlock, SchedulePreferences } from '../types';
import { generateSchedule, computeWeekSummary } from '../scheduling/engine';
import { callGemini, extractJsonArray } from '../ai/geminiClient';
import { SCHEDULE_PROMPT } from '../ai/prompts';
import type { UserProfile } from '../types';
import { sanitizeForFirestore } from '../utils/firestoreSanitize';

const COLLECTION = 'schedules';

export async function saveBlocks(userId: string, blocks: StudyBlock[]) {
  await cacheSchedule(blocks);
  if (!isFirebaseReady || userId.startsWith('local-') || userId === 'demo') return;
  const batch = writeBatch(db);
  blocks.forEach((block) => {
    const ref = doc(db, COLLECTION, block.id);
    batch.set(ref, sanitizeForFirestore({ ...block, userId }));
  });
  await batch.commit();
}

export async function fetchBlocks(userId: string, fromDate?: string): Promise<StudyBlock[]> {
  if (!isFirebaseReady || userId.startsWith('local-') || userId === 'demo') {
    let local = await getCachedSchedule();
    if (fromDate) local = local.filter((b) => b.date >= fromDate);
    return local.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
  }
  let q = query(collection(db, COLLECTION), where('userId', '==', userId));
  const snap = await getDocs(q);
  let blocks = snap.docs.map((d) => ({ ...d.data(), id: d.id }) as StudyBlock);
  if (fromDate) blocks = blocks.filter((b) => b.date >= fromDate);
  return blocks.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
}

export async function deleteBlock(blockId: string) {
  if (!isFirebaseReady) return;
  await deleteDoc(doc(db, COLLECTION, blockId));
}

export function generateLocalSchedule(
  userId: string,
  profile: Partial<UserProfile>,
  preferences: SchedulePreferences
): StudyBlock[] {
  return generateSchedule({ userId, profile, preferences });
}

export async function generateAISchedule(
  userId: string,
  profile: Partial<UserProfile>,
  preferences: SchedulePreferences
): Promise<StudyBlock[]> {
  try {
    const prompt = `${SCHEDULE_PROMPT}
STUDENT PROFILE:
- Grade: ${profile.classGrade ?? 'Unknown'}
- Target Exams: ${profile.targetExams?.join(', ') || 'General Finals'}
- Weak Subjects: ${profile.weakSubjects?.join(', ') || 'Math, Physics'}
- Strong Subjects: ${profile.strongSubjects?.join(', ') || 'English'}
- School Hours: ${profile.schoolTiming || '08:00 - 14:00'}
- Tuition Hours: ${profile.tuitionTiming || 'None'}
- Preferred Study Hours: ${profile.preferredStudyHours || '16:00 - 21:00'}

PREFERENCES:
- Start Date: ${preferences.startDate}
- End Date: ${preferences.endDate}
- Daily Goal: ${preferences.dailyDurationMinutes} minutes
- Focus Topic: ${preferences.focusTopic || 'Mixed'}
- Difficulty Mix: ${preferences.difficultyMix || 'Balanced'}

CRITICAL: Return ONLY a valid JSON array. No markdown, no "here is your schedule" text.`;

    const text = await callGemini(prompt, { temperature: 0.5 });
    const parsed = extractJsonArray<Omit<StudyBlock, 'userId' | 'status'>>(text);
    if (parsed.length > 0) {
      return parsed.map((b) => ({
        ...b,
        id: b.id || `ai-block-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        userId,
        status: 'scheduled' as const,
        progress: 0,
        aiPlan: b.aiPlan || `Focus on ${b.topic || b.subject}.`
      }));
    }
  } catch (err) {
    console.error('AI Schedule Generation failed:', err);
  }
  // Fallback to robust rule-based engine if AI fails
  return generateLocalSchedule(userId, profile, preferences);
}

export { computeWeekSummary };

export function exportScheduleToICS(blocks: StudyBlock[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//StudyWithBuddy//EN'];
  blocks.forEach((b) => {
    const dt = b.date.replace(/-/g, '');
    const [sh, sm] = b.startTime.split(':');
    const [eh, em] = b.endTime.split(':');
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${b.id}@studywithbuddy.app`);
    lines.push(`DTSTART:${dt}T${sh}${sm}00`);
    lines.push(`DTEND:${dt}T${eh}${em}00`);
    lines.push(`SUMMARY:${b.title}`);
    lines.push(`DESCRIPTION:${b.aiPlan ?? b.subject}`);
    lines.push('END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
