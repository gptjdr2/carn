import { BrandMark } from '@/src/components/BrandMark';

interface AuthViewProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
}

export function AuthView({ onSignIn, signingIn, authError }: AuthViewProps) {
  return (
    <main className="min-h-screen bg-[#0B0B0D] text-[#F4F4F5] flex items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-8">
        <div className="space-y-3">
          <BrandMark size="lg" />
          <div className="space-y-1.5">
            <h1 className="text-3xl font-semibold tracking-tight text-[#F4F4F5]">
              Carnet
            </h1>
            <p className="text-sm text-[#8E8E98]">
              Notes rapides · Synchro cloud
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={signingIn}
            onClick={onSignIn}
            className="w-full min-h-[48px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-zinc-950 font-semibold text-sm transition-all disabled:opacity-60 cursor-pointer"
          >
            {signingIn ? 'Connexion...' : 'Connexion Google'}
          </button>

          {authError && (
            <p role="alert" className="text-xs text-red-400">
              {authError}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
