import { scheduleFollowUpNudge, scheduleMotivationalNudge } from './notificationService';
import { rescheduleMissedBlock } from '../scheduling/engine';
import type { StudyBlock } from '../types';
import { useScheduleStore } from '../stores/scheduleStore';

const NUDGES = [
  "Your streak is on the line — 20 minutes beats regret.",
  "Future you will thank present you. Open the session.",
  "Buddy belief level: 100%. You've got this.",
  "Procrastination is loud. Discipline is quiet. Choose quiet.",
];

/** Auto-discipline: follow up on missed sessions */
export async function handleMissedSession(block: StudyBlock) {
  const message = NUDGES[Math.floor(Math.random() * NUDGES.length)]!;
  await scheduleFollowUpNudge(block.title, 15);
  await scheduleMotivationalNudge(message);

  const rescheduled = rescheduleMissedBlock(block);
  useScheduleStore.getState().addBlock(rescheduled);
  useScheduleStore.getState().updateBlock(block.id, { status: 'missed' });

  return rescheduled;
}

export function getDistractionTips(): string[] {
  return [
    'Enable Do Not Disturb during focus blocks',
    'Move phone out of arm\'s reach',
    'Use website blockers for social media',
    'Tell a friend you\'re starting a 40-min deep work block',
  ];
}
