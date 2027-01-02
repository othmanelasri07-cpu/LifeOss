import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

export type LifeOSActivityType =
  | 'transaction_added'
  | 'goal_created'
  | 'goal_progress'
  | 'task_created'
  | 'task_completed'
  | 'task_reopened'
  | 'habit_created'
  | 'habit_completed';

const TITLES: Record<LifeOSActivityType, string> = {
  transaction_added: 'Updated finance activity',
  goal_created: 'Created a savings goal',
  goal_progress: 'Added to a savings goal',
  task_created: 'Added a task',
  task_completed: 'Completed a task',
  task_reopened: 'Reopened a task',
  habit_created: 'Created a habit',
  habit_completed: 'Completed a habit',
};

/** Shares a privacy-safe summary with friends; never includes amounts, notes or private item names. */
export async function recordLifeOSActivity(uid: string | null | undefined, actorName: string, type: LifeOSActivityType) {
  if (!uid || !db) return;
  try {
    await addDoc(collection(db, 'users', uid, 'activityEvents'), {
      ownerUid: uid,
      actorName: actorName.trim().slice(0, 30) || 'LifeOS user',
      type,
      title: TITLES[type],
      createdAt: serverTimestamp(),
    });
  } catch {
    // Activity is a best-effort social feature and must never block the primary action.
  }
}
