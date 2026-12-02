import { AuthView } from '@/src/components/AuthView';
import { CarnetShell } from '@/src/components/CarnetShell';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { useAuth } from '@/src/hooks/useAuth';

export default function App() {
  const { user, authReady, authError, signingIn, signInWithGoogle, signOutUser } =
    useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-[#8E8E98] flex items-center justify-center text-sm">
        Chargement…
      </div>
    );
  }

  return (
    <ErrorBoundary>
      {user ? (
        <CarnetShell user={user} onSignOut={signOutUser} />
      ) : (
        <AuthView
          onSignIn={signInWithGoogle}
          signingIn={signingIn}
          authError={authError}
        />
      )}
    </ErrorBoundary>
  );
}
