import { collection, query, where, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleMissedSession } from './disciplineService';
import { useScheduleStore } from '../stores/scheduleStore';
import { showAlert } from '../utils/alert';

export function startDisciplineSync(userId: string): () => void {
  const q = query(collection(db, 'notifications'), where('userId', '==', userId));

  const unsub = onSnapshot(q, async (snapshot) => {
    for (const change of snapshot.docChanges()) {
      if (change.type === 'added') {
        const notif = change.doc.data();
        if (notif.type === 'missed_session') {
          const notifId = change.doc.id;
          const blockId = notif.blockId;

          // Find the study block in local store
          const blocks = useScheduleStore.getState().blocks;
          const block = blocks.find((b) => b.id === blockId);

          if (block) {
            // Trigger local discipline follow-up & reschedule
            showAlert(
              'Study Block Missed!',
              `You missed "${block.title}". Buddy is auto-scheduling a catch-up block for tomorrow to protect your streak!`
            );
            await handleMissedSession(block);
          }

          // Delete notification so we only process it once
          try {
            await deleteDoc(doc(db, 'notifications', notifId));
          } catch (e) {
            console.error('Failed to clear notification:', e);
          }
        }
      }
    }
  });

  return unsub;
}
