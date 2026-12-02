import { useEffect, useRef, useState, type RefObject } from 'react';
import { Check, Eraser, PenLine } from 'lucide-react';
import { NoteTextDisplay } from '@/src/components/NoteTextDisplay';
import { getContrastTextColor, normalizeHexColor } from '@/src/lib/colors';
import { formatDateKeyFr, getTodayDateKey } from '@/src/lib/date';
import { createNote } from '@/src/services/carnetService';
import {
  FREE_NOTE_LABEL,
  FREE_NOTE_PRESET_ID,
  LIMITS,
  type NotePolarity,
  type Person,
  type PresetButton,
} from '@/src/types/carnet';

interface CaptureViewProps {
  uid: string;
  presets: PresetButton[];
  people: Person[];
  onOpenSettings: () => void;
}

export function CaptureView({
  uid,
  presets,
  people,
  onOpenSettings,
}: CaptureViewProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [selectedPolarity, setSelectedPolarity] = useState<NotePolarity>('');
  const [pendingPresetId, setPendingPresetId] = useState<string | null>(null);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const presetsSectionRef = useRef<HTMLElement | null>(null);
  const polarityBarRef = useRef<HTMLDivElement | null>(null);
  const peopleSectionRef = useRef<HTMLElement | null>(null);
  const validationSectionRef = useRef<HTMLElement | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);

  const selectedPerson = people.find((p) => p.id === selectedPersonId) ?? null;
  const isFreeNote = selectedPresetId === FREE_NOTE_PRESET_ID;
  const selectedPreset =
    !isFreeNote && selectedPresetId
      ? presets.find((p) => p.id === selectedPresetId) ?? null
      : null;

  const pendingIsFree = pendingPresetId === FREE_NOTE_PRESET_ID;
  const pendingPreset =
    !pendingIsFree && pendingPresetId
      ? presets.find((p) => p.id === pendingPresetId) ?? null
      : null;

  const hasButtonChoice = isFreeNote || selectedPreset !== null;
  const canSubmit =
    Boolean(selectedPerson) &&
    hasButtonChoice &&
    !pendingPresetId &&
    (!isFreeNote || customNote.trim().length > 0) &&
    !saving;

  useEffect(() => {
    if (!savedFeedback) return;
    const timer = window.setTimeout(() => setSavedFeedback(false), 1800);
    return () => window.clearTimeout(timer);
  }, [savedFeedback]);

  function scrollToRef(
    ref: RefObject<HTMLElement | null>,
    block: ScrollLogicalPosition = 'center',
    afterScroll?: () => void,
  ) {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        ref.current?.scrollIntoView({ behavior: 'smooth', block });
        if (afterScroll) {
          window.setTimeout(afterScroll, 220);
        }
      }, 30);
    });
  }

  function handleClickPreset(id: string) {
    setErrorMessage(null);
    setPendingPresetId(id);
    scrollToRef(polarityBarRef, 'center');
  }

  function handleChoosePolarity(polarity: NotePolarity) {
    if (!pendingPresetId) return;
    const targetId = pendingPresetId;
    setSelectedPresetId(targetId);
    setSelectedPolarity(polarity);
    setPendingPresetId(null);

    if (!selectedPersonId) {
      scrollToRef(peopleSectionRef, 'start');
    } else {
      scrollToRef(validationSectionRef, 'center', () => {
        customInputRef.current?.focus();
      });
    }
  }

  function handleCancelPending() {
    if (pendingPresetId && pendingPresetId === selectedPresetId) {
      setSelectedPresetId(null);
      setSelectedPolarity('');
    }
    setPendingPresetId(null);
  }

  function handleSelectPerson(id: string) {
    setErrorMessage(null);
    const nextPersonId = selectedPersonId === id ? null : id;
    setSelectedPersonId(nextPersonId);

    if (!nextPersonId) return;

    if (pendingPresetId) {
      scrollToRef(polarityBarRef, 'center');
    } else if (!selectedPresetId) {
      scrollToRef(presetsSectionRef, 'start');
    } else {
      scrollToRef(validationSectionRef, 'center', () => {
        customInputRef.current?.focus();
      });
    }
  }

  function handleClear() {
    setSelectedPresetId(null);
    setSelectedPolarity('');
    setPendingPresetId(null);
    setSelectedPersonId(null);
    setCustomNote('');
    setErrorMessage(null);
  }

  async function handleValidate() {
    if (!selectedPerson || !hasButtonChoice || pendingPresetId || saving) return;
    if (isFreeNote && !customNote.trim()) {
      setErrorMessage('Saisissez un texte pour la note.');
      customInputRef.current?.focus();
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    try {
      await createNote(
        uid,
        selectedPerson,
        selectedPreset,
        selectedPolarity,
        customNote,
        getTodayDateKey(),
      );
      setSelectedPresetId(null);
      setSelectedPolarity('');
      setPendingPresetId(null);
      setSelectedPersonId(null);
      setCustomNote('');
      setSavedFeedback(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Échec d’enregistrement.',
      );
    } finally {
      setSaving(false);
    }
  }

  const todayKey = getTodayDateKey();
  const pendingLabel = pendingIsFree
    ? FREE_NOTE_LABEL
    : pendingPreset?.label ?? '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 space-y-4">
        <section
          ref={presetsSectionRef}
          className="space-y-2 scroll-mt-14"
          aria-label="Boutons"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 className="text-xs font-medium text-[#8E8E98]">Boutons</h2>
              {savedFeedback && (
                <span className="inline-flex items-center gap-1 text-xs text-amber-400 font-medium">
                  <Check className="w-3.5 h-3.5" />
                  Enregistré
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-xs text-[#8E8E98] hover:text-amber-400 transition-colors min-h-[32px] px-1 cursor-pointer"
            >
              Configurer
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => handleClickPreset(FREE_NOTE_PRESET_ID)}
              className={`min-h-[44px] px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-left flex items-center justify-between gap-1 transition-all cursor-pointer ${
                pendingPresetId === FREE_NOTE_PRESET_ID
                  ? 'bg-zinc-700 text-white ring-2 ring-amber-400 ring-offset-1 ring-offset-[#0B0B0D]'
                  : isFreeNote
                    ? 'bg-zinc-200 text-zinc-950 font-semibold ring-2 ring-white ring-offset-1 ring-offset-[#0B0B0D]'
                    : 'bg-[#27272F] text-[#F4F4F5] hover:bg-[#32323C]'
              }`}
            >
              <span className="inline-flex items-center gap-1 truncate">
                <PenLine className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{FREE_NOTE_LABEL}</span>
              </span>
              {isFreeNote && selectedPolarity && (
                <span
                  className={`text-[11px] font-bold shrink-0 ${
                    selectedPolarity === '+'
                      ? 'text-[#16A34A]'
                      : 'text-[#DC2626]'
                  }`}
                >
                  {selectedPolarity}
                </span>
              )}
            </button>

            {presets.map((preset) => {
              const bg = normalizeHexColor(preset.color);
              const fg = getContrastTextColor(bg);
              const isSelected = selectedPresetId === preset.id;
              const isPending = pendingPresetId === preset.id;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleClickPreset(preset.id)}
                  title={preset.noteText}
                  style={{ backgroundColor: bg, color: fg }}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-left flex items-center justify-between gap-1 transition-all cursor-pointer ${
                    isPending
                      ? 'ring-2 ring-amber-300 ring-offset-1 ring-offset-[#0B0B0D] scale-[0.98]'
                      : isSelected
                        ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0B0B0D]'
                        : 'hover:brightness-110 active:scale-[0.98]'
                  }`}
                >
                  <span className="truncate">{preset.label}</span>
                  {isSelected && selectedPolarity && (
                    <span className="text-[11px] font-bold px-1 py-0.5 rounded bg-black/30 text-white shrink-0">
                      {selectedPolarity}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {pendingPresetId && (
            <div
              ref={polarityBarRef}
              role="region"
              aria-label="Choix positif ou négatif"
              className="scroll-mt-14 bg-[#141418] border border-amber-500/60 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2"
            >
              <span className="text-sm font-medium text-[#F4F4F5] truncate pl-1">
                {pendingLabel}
              </span>
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => handleChoosePolarity('+')}
                  aria-label="Positif"
                  className="min-h-[44px] min-w-[54px] px-4 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-base font-bold transition-colors cursor-pointer"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => handleChoosePolarity('-')}
                  aria-label="Négatif"
                  className="min-h-[44px] min-w-[54px] px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-base font-bold transition-colors cursor-pointer"
                >
                  -
                </button>
                {pendingIsFree && (
                  <button
                    type="button"
                    onClick={() => handleChoosePolarity('')}
                    className="min-h-[44px] px-2.5 rounded-lg bg-[#232329] hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    Neutre
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCancelPending}
                  className="min-h-[44px] px-2.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            </div>
          )}
        </section>

        <section
          ref={peopleSectionRef}
          className="space-y-2 scroll-mt-14"
          aria-label="Noms"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-medium text-[#8E8E98]">Noms</h2>
            {people.length === 0 && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-xs text-amber-400 hover:underline min-h-[32px] cursor-pointer"
              >
                Ajouter un nom
              </button>
            )}
          </div>

          {people.length === 0 ? (
            <p className="text-sm text-[#8E8E98] py-2">Aucun nom configuré.</p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
              {people.map((person) => {
                const bg = normalizeHexColor(person.color);
                const fg = getContrastTextColor(bg);
                const active = selectedPersonId === person.id;

                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => handleSelectPerson(person.id)}
                    style={{ backgroundColor: bg, color: fg }}
                    className={`min-h-[44px] px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-left transition-all cursor-pointer ${
                      active
                        ? 'ring-2 ring-white ring-offset-1 ring-offset-[#0B0B0D]'
                        : 'hover:brightness-110 active:scale-[0.98]'
                    }`}
                  >
                    <span className="block truncate">{person.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section
        ref={validationSectionRef}
        className="lg:col-span-5 scroll-mt-14 scroll-mb-20 bg-[#141418] border border-[#232329] rounded-2xl p-4 space-y-3.5 lg:sticky lg:top-16"
        aria-label="Validation"
      >
        <div className="flex items-center justify-between gap-3 text-xs text-[#8E8E98]">
          <span className="font-mono-nums">{formatDateKeyFr(todayKey)}</span>
          {savedFeedback && (
            <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
              <Check className="w-3.5 h-3.5" />
              Enregistré
            </span>
          )}
        </div>

        <div className="min-h-[36px] flex items-center">
          {selectedPerson && hasButtonChoice ? (
            <NoteTextDisplay
              personName={selectedPerson.name}
              presetText={selectedPreset?.noteText ?? ''}
              polarity={selectedPolarity}
              customNote={customNote}
            />
          ) : pendingPresetId ? (
            <span className="text-sm text-amber-400">
              Choisissez +, - ou Annuler pour « {pendingLabel} »
            </span>
          ) : (
            <span className="text-sm text-[#8E8E98]">
              {selectedPerson
                ? `${selectedPerson.name} — Choisissez un bouton`
                : hasButtonChoice
                  ? 'Choisissez un nom'
                  : 'Sélectionnez un bouton et un nom'}
            </span>
          )}
        </div>

        <input
          ref={customInputRef}
          type="text"
          value={customNote}
          maxLength={LIMITS.CUSTOM_NOTE_MAX}
          onChange={(e) => setCustomNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && canSubmit) {
              e.preventDefault();
              void handleValidate();
            }
          }}
          placeholder={isFreeNote ? 'Note…' : 'Note perso (optionnel)'}
          aria-label="Note personnelle"
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0B0D] border border-[#232329] text-sm text-[#F4F4F5] placeholder:text-[#6E6E78] focus:outline-none focus:border-amber-500/70 transition-colors"
        />

        {errorMessage && (
          <p role="alert" className="text-xs text-red-400">
            {errorMessage}
          </p>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleValidate}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-zinc-950 font-semibold text-sm transition-all disabled:opacity-35 disabled:hover:bg-amber-500 cursor-pointer disabled:cursor-not-allowed"
          >
            {saving ? 'Enregistrement...' : 'Valider'}
          </button>

          {(selectedPersonId || selectedPresetId || pendingPresetId || customNote) && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Effacer la sélection"
              className="min-h-[46px] min-w-[46px] px-3 rounded-xl bg-[#0B0B0D] border border-[#232329] text-[#8E8E98] hover:text-[#F4F4F5] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Eraser className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
