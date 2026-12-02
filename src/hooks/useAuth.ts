import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '@/src/lib/firebase';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    void testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  async function signInWithGoogle() {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Connexion annulée.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Fenêtre bloquée par le navigateur.');
      } else {
        setAuthError('Échec de connexion.');
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function signOutUser() {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Échec de déconnexion.');
    }
  }

  return {
    user,
    authReady,
    authError,
    signingIn,
    signInWithGoogle,
    signOutUser,
  };
}
