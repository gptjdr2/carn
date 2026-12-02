import { useState } from 'react';

interface InlineConfirmProps {
  label: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  busy?: boolean;
  danger?: boolean;
  className?: string;
}

export function InlineConfirm({
  label,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  onConfirm,
  busy = false,
  danger = true,
  className = '',
}: InlineConfirmProps) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={() => setConfirming(true)}
        className={`min-h-[40px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
          danger
            ? 'text-zinc-400 hover:text-red-400 hover:bg-red-500/10'
            : 'text-zinc-300 hover:text-amber-300 hover:bg-amber-500/10'
        } ${className}`}
      >
        {label}
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          await onConfirm();
          setConfirming(false);
        }}
        className={`min-h-[40px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
          danger
            ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30'
            : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
        }`}
      >
        {confirmLabel}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => setConfirming(false)}
        className="min-h-[40px] px-3 text-xs font-medium text-zinc-400 hover:text-zinc-200 rounded-lg hover:bg-zinc-800/80 transition-colors whitespace-nowrap shrink-0"
      >
        {cancelLabel}
      </button>
    </div>
  );
}
