import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { StudyBlock } from '../types';
import { addHours, parseISO, format } from 'date-fns';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('study', {
        name: 'Study Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    const token = (await Notifications.getExpoPushTokenAsync()).data;
    return token;
  } catch (err) {
    console.warn('Push notification registration skipped:', err);
    return null;
  }
}

export async function scheduleBlockReminders(
  blocks: StudyBlock[],
  minutesBefore = 10
): Promise<string[]> {
  if (Platform.OS === 'web') {
    return blocks.map((b) => `web-alarm-${b.id}`);
  }
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const ids: string[] = [];

    for (const block of blocks) {
      const [y, m, d] = block.date.split('-').map(Number);
      const [hh, mm] = block.startTime.split(':').map(Number);
      const triggerDate = new Date(y!, m! - 1, d!, hh!, mm! - minutesBefore, 0);

      if (triggerDate <= new Date()) continue;

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: '📚 Study block starting soon',
          body: `${block.title} • ${block.subject} in ${minutesBefore} min`,
          data: { blockId: block.id },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
        },
      });
      ids.push(id);

      const startId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔥 Time to focus!',
          body: `Start: ${block.title}. Your buddy is waiting.`,
          data: { blockId: block.id, type: 'start' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(y!, m! - 1, d!, hh!, mm!, 0),
        },
      });
      ids.push(startId);
    }

    return ids;
  } catch (err) {
    console.warn('Failed to schedule native reminders, using local fallback:', err);
    return blocks.map((b) => `fallback-alarm-${b.id}`);
  }
}

export async function scheduleFollowUpNudge(blockTitle: string, delayMinutes = 15) {
  if (Platform.OS === 'web') return;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: '👀 Still there?',
        body: `You missed "${blockTitle}". Reschedule or jump in now — streak at risk!`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: delayMinutes * 60,
      },
    });
  } catch {
    // ignore
  }
}

export async function scheduleMotivationalNudge(message: string) {
  if (Platform.OS === 'web') return;
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: '💪 Buddy says', body: message },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
      },
    });
  } catch {
    // ignore
  }
}
