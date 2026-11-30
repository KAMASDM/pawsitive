import { httpsCallable } from 'firebase/functions';
import { auth, functions } from '../firebase';

export async function recordEngagementOpen(notificationId) {
  if (!/^[a-f0-9]{40}$/.test(notificationId || '')) return;
  try {
    sessionStorage.setItem('pawppy_engagement_open_pending', notificationId);
    await auth.authStateReady();
    if (!auth.currentUser) return;
    const result = (await httpsCallable(functions, 'recordEngagementOpen')({ notificationId })).data;
    if (sessionStorage.getItem('pawppy_engagement_open_pending') === notificationId) sessionStorage.removeItem('pawppy_engagement_open_pending');
    return result;
  }
  catch { /* Opening a notification must never block its destination. */ }
}

export async function completePetActivity(petId, activityId) {
  return (await httpsCallable(functions, 'completePetActivity')({ petId, activityId })).data;
}
