import { addDays, format, parseISO, isWeekend } from 'date-fns';
import type { SchedulePreferences, StudyBlock, UserProfile } from '../types';
import { v4 as uuidv4 } from 'uuid';

const DEFAULT_SLOTS = ['16:00', '17:00', '18:30', '19:30'];

interface GenerateInput {
  userId: string;
  profile: Partial<UserProfile>;
  preferences: SchedulePreferences;
}

/** Rule-based scheduling engine with spaced repetition & weak-subject priority */
export function generateSchedule(input: GenerateInput): StudyBlock[] {
  const { userId, profile, preferences } = input;
  const start = parseISO(preferences.startDate);
  const end = parseISO(preferences.endDate);
  const weak = profile.weakSubjects?.length ? profile.weakSubjects : ['Math', 'Physics'];
  const strong = profile.strongSubjects?.length ? profile.strongSubjects : ['English'];
  const allSubjects = [...new Set([...weak, ...strong])];

  const blocks: StudyBlock[] = [];
  let day = start;
  let dayIndex = 0;
  const focus = preferences.focusTopic ?? 'Quadratics';

  while (day <= end) {
    const dateStr = format(day, 'yyyy-MM-dd');
    const sessionsToday = isWeekend(day) ? 1 : 2;
    const slots = DEFAULT_SLOTS.slice(0, sessionsToday);

    slots.forEach((startTime, slotIdx) => {
      const subject = slotIdx === 0 ? weak[dayIndex % weak.length]! : allSubjects[(dayIndex + 1) % allSubjects.length]!;
      const isWeakDay = dayIndex % 3 !== 2;
      const title =
        subject === 'Math'
          ? `${focus} Practice`
          : slotIdx === 1
            ? 'Review & Revision'
            : `${subject} Drill`;

      const duration = preferences.dailyDurationMinutes / sessionsToday;
      const [h, m] = startTime.split(':').map(Number);
      const endMinutes = h! * 60 + m! + duration;
      const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`;

      blocks.push({
        id: uuidv4(),
        userId,
        title,
        subject,
        topic: subject === 'Math' ? focus : undefined,
        date: dateStr,
        startTime,
        endTime,
        durationMinutes: Math.round(duration),
        questionCount: isWeakDay ? 12 : 6,
        mode: slotIdx === 0 ? 'focus' : 'revision',
        status: 'scheduled',
        aiPlan: `Focus on ${title.toLowerCase()}. ${isWeakDay ? 'Prioritize weak area.' : 'Light revision.'}`,
        progress: 0,
      });
    });

    if (dayIndex % 4 === 3) {
      blocks.push({
        id: uuidv4(),
        userId,
        title: 'Spaced Revision',
        subject: weak[0]!,
        date: dateStr,
        startTime: '20:00',
        endTime: '20:25',
        durationMinutes: 25,
        questionCount: 10,
        mode: 'revision',
        status: 'scheduled',
        aiPlan: 'Spaced repetition review of past week topics.',
        progress: 0,
      });
    }

    day = addDays(day, 1);
    dayIndex++;
  }

  return blocks;
}

export function computeWeekSummary(blocks: StudyBlock[]) {
  const totalMinutes = blocks.reduce((s, b) => s + b.durationMinutes, 0);
  const totalQuestions = blocks.reduce((s, b) => s + (b.questionCount ?? 0), 0);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return {
    totalTime: hours > 0 ? `${hours} hrs ${mins} min` : `${mins} min`,
    totalMinutes,
    coverage: `${totalQuestions}/${totalQuestions} Questions`,
    blockCount: blocks.length,
  };
}

export function rescheduleMissedBlock(block: StudyBlock): StudyBlock {
  const nextDate = format(addDays(parseISO(block.date), 1), 'yyyy-MM-dd');
  return {
    ...block,
    id: uuidv4(),
    date: nextDate,
    status: 'rescheduled',
    startTime: block.startTime,
    endTime: block.endTime,
  };
}
