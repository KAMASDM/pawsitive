import { useEffect, useState } from 'react';
import { onValue, ref } from 'firebase/database';
import { auth, database } from '../firebase';

export default function useOwnPets() {
  const [pets, setPets] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const uid = auth.currentUser?.uid;
  useEffect(() => {
    if (!uid) return;
    setError('');
    return onValue(ref(database, `userPets/${uid}`), snapshot => setPets(snapshot.val() || {}), () => setError('Your pets could not be loaded. Check your connection and try again.'));
  }, [uid, attempt]);
  return { pets: pets || {}, list: Object.entries(pets || {}).map(([id, pet]) => ({ ...pet, id })), loading: pets === null && !error, error, retry: () => setAttempt(value => value + 1) };
}
