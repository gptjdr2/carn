import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Pencil } from 'lucide-react';
import { InlineConfirm } from '@/src/components/InlineConfirm';
import { NoteTextDisplay } from '@/src/components/NoteTextDisplay';
import { normalizeHexColor } from '@/src/lib/colors';
import { exportNotesToCsv } from '@/src/lib/csv';
import { formatDateKeyFr, formatTimeFr } from '@/src/lib/date';
import { deleteNote, updateNote } from '@/src/services/carnetService';
import {
  FREE_NOTE_LABEL,
  FREE_NOTE_PRESET_ID,
  LIMITS,
  type NoteEntry,
  type NotePolarity,
  type Person,
  type PresetButton,
  type ReadMode,
} from '@/src/types/carnet';

interface ReadViewProps {
  notes: NoteEntry[];
  people: Person[];
  presets: PresetButton[];
}

interface PolarityStats {
  plus: number;
  minus: number;
  total: number;
}

interface PersonBucket {
  id: string;
  name: string;
  color: string;
  notes: NoteEntry[];
  stats: PolarityStats;
}

interface PresetPersonCount {
  personId: string;
  personName: string;
  color: string;
  stats: PolarityStats;
}

interface PresetBucket {
  id: string;
  label: string;
  noteText: string;
  color: string;
  notes: NoteEntry[];
  stats: PolarityStats;
  byPerson: PresetPersonCount[];
}

function countStats(list: NoteEntry[]): PolarityStats {
  let plus = 0;
  let minus = 0;
  list.forEach((n) => {
    if (n.polarity === '+') plus += 1;
    else if (n.polarity === '-') minus += 1;
  });
  return { plus, minus, total: list.length };
}

export function ReadView({ notes, people, presets }: ReadViewProps) {
  const [mode, setMode] = useState<ReadMode>('byPerson');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [filterPersonInPreset, setFilterPersonInPreset] = useState<string | null>(
    null,
  );
  const [polarityFilter, setPolarityFilter] = useState<'all' | '+' | '-'>('all');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editCustomNote, setEditCustomNote] = useState('');
  const [editDateKey, setEditDateKey] = useState('');
  const [editPolarity, setEditPolarity] = useState<NotePolarity>('');
  const [busyNoteId, setBusyNoteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const personColorMap = useMemo(() => {
    const map = new Map<string, string>();
    people.forEach((p) => map.set(p.id, normalizeHexColor(p.color)));
    return map;
  }, [people]);

  const personBuckets = useMemo<PersonBucket[]>(() => {
    const map = new Map<
      string,
      { id: string; name: string; color: string; notes: NoteEntry[] }
    >();

    people.forEach((p) => {
      map.set(p.id, {
        id: p.id,
        name: p.name,
        color: normalizeHexColor(p.color),
        notes: [],
      });
    });

    notes.forEach((n) => {
      const existing = map.get(n.personId);
      if (existing) {
        existing.notes.push(n);
      } else {
        map.set(n.personId, {
          id: n.personId,
          name: n.personName,
          color: LIMITS.DEFAULT_COLOR,
          notes: [n],
        });
      }
    });

    return Array.from(map.values())
      .map((b) => ({ ...b, stats: countStats(b.notes) }))
      .sort(
        (a, b) =>
          b.stats.total - a.stats.total || a.name.localeCompare(b.name, 'fr'),
      );
  }, [notes, people]);

  const presetBuckets = useMemo<PresetBucket[]>(() => {
    const map = new Map<
      string,
      {
        id: string;
        label: string;
        noteText: string;
        color: string;
        notes: NoteEntry[];
        counts: Map<string, PresetPersonCount>;
      }
    >();

    map.set(FREE_NOTE_PRESET_ID, {
      id: FREE_NOTE_PRESET_ID,
      label: FREE_NOTE_LABEL,
      noteText: '',
      color: '#52525B',
      notes: [],
      counts: new Map(),
    });

    presets.forEach((p) => {
      map.set(p.id, {
        id: p.id,
        label: p.label,
        noteText: p.noteText,
        color: normalizeHexColor(p.color),
        notes: [],
        counts: new Map(),
      });
    });

    notes.forEach((n) => {
      let bucket = map.get(n.presetId);
      if (!bucket) {
        bucket = {
          id: n.presetId,
          label: n.presetLabel,
          noteText: n.presetText,
          color: LIMITS.DEFAULT_COLOR,
          notes: [],
          counts: new Map(),
        };
        map.set(n.presetId, bucket);
      }
      bucket.notes.push(n);
      let entry = bucket.counts.get(n.personId);
      if (!entry) {
        entry = {
          personId: n.personId,
          personName: n.personName,
          color: personColorMap.get(n.personId) ?? LIMITS.DEFAULT_COLOR,
          stats: { plus: 0, minus: 0, total: 0 },
        };
        bucket.counts.set(n.personId, entry);
      }
      entry.stats.total += 1;
      if (n.polarity === '+') entry.stats.plus += 1;
      else if (n.polarity === '-') entry.stats.minus += 1;
    });

    return Array.from(map.values())
      .map((b) => ({
        id: b.id,
        label: b.label,
        noteText: b.noteText,
        color: b.color,
        notes: b.notes,
        stats: countStats(b.notes),
        byPerson: Array.from(b.counts.values()).sort(
          (a, b2) =>
            b2.stats.total - a.stats.total ||
            a.personName.localeCompare(b2.personName, 'fr'),
        ),
      }))
      .sort(
        (a, b) =>
          b.stats.total - a.stats.total || a.label.localeCompare(b.label, 'fr'),
      );
  }, [notes, presets, personColorMap]);

  useEffect(() => {
    if (
      personBuckets.length > 0 &&
      (!selectedPersonId || !personBuckets.some((b) => b.id === selectedPersonId))
    ) {
      setSelectedPersonId(personBuckets[0].id);
    }
  }, [personBuckets, selectedPersonId]);

  useEffect(() => {
    if (
      presetBuckets.length > 0 &&
      (!selectedPresetId || !presetBuckets.some((b) => b.id === selectedPresetId))
    ) {
      setSelectedPresetId(presetBuckets[0].id);
    }
  }, [presetBuckets, selectedPresetId]);

  const activePersonBucket =
    personBuckets.find((b) => b.id === selectedPersonId) ?? null;
  const activePresetBucket =
    presetBuckets.find((b) => b.id === selectedPresetId) ?? null;

  const displayedPersonNotes = useMemo(() => {
    if (!activePersonBucket) return [];
    if (polarityFilter === 'all') return activePersonBucket.notes;
    return activePersonBucket.notes.filter((n) => n.polarity === polarityFilter);
  }, [activePersonBucket, polarityFilter]);

  const displayedPresetNotes = useMemo(() => {
    if (!activePresetBucket) return [];
    return activePresetBucket.notes.filter((n) => {
      if (filterPersonInPreset && n.personId !== filterPersonInPreset) {
        return false;
      }
      if (polarityFilter !== 'all' && n.polarity !== polarityFilter) {
        return false;
      }
      return true;
    });
  }, [activePresetBucket, filterPersonInPreset, polarityFilter]);

  function startEditNote(note: NoteEntry) {
    setActionError(null);
    setEditingNoteId(note.id);
    setEditCustomNote(note.customNote);
    setEditDateKey(note.dateKey);
    setEditPolarity(note.polarity);
  }

  async function saveEditNote(note: NoteEntry) {
    setBusyNoteId(note.id);
    setActionError(null);
    try {
      await updateNote(
        note.id,
        note.personName,
        note.presetText,
        editPolarity,
        editCustomNote,
        editDateKey,
      );
      setEditingNoteId(null);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Échec de modification.',
      );
    } finally {
      setBusyNoteId(null);
    }
  }

  async function handleDeleteNote(noteId: string) {
    setBusyNoteId(noteId);
    setActionError(null);
    try {
      await deleteNote(noteId);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Échec de suppression.',
      );
    } finally {
      setBusyNoteId(null);
    }
  }

  function renderPolarityCounters(stats: PolarityStats) {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-mono-nums shrink-0">
        {stats.plus > 0 && (
          <span className="text-[#16A34A] font-semibold">+{stats.plus}</span>
        )}
        {stats.minus > 0 && (
          <span className="text-[#EF4444] font-semibold">-{stats.minus}</span>
        )}
        <span className="text-[#8E8E98]">{stats.total}</span>
      </span>
    );
  }

  function renderNoteRow(note: NoteEntry, showPerson: boolean) {
    const isEditing = editingNoteId === note.id;
    const isBusy = busyNoteId === note.id;
    const timeLabel = formatTimeFr(note.createdAt);

    return (
      <li
        key={note.id}
        className="py-3.5 border-b border-[#232329] last:border-b-0 space-y-2"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#8E8E98] min-w-0">
            <span className="font-mono-nums whitespace-nowrap">
              {formatDateKeyFr(note.dateKey)}
            </span>
            {timeLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums whitespace-nowrap">{timeLabel}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="truncate text-zinc-400">
              {showPerson ? note.personName : note.presetLabel}
            </span>
          </div>

          {!isEditing && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Modifier la note"
                onClick={() => startEditNote(note)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <InlineConfirm
                label="Supprimer"
                busy={isBusy}
                onConfirm={() => handleDeleteNote(note.id)}
              />
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditPolarity('+')}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold cursor-pointer ${
                  editPolarity === '+'
                    ? 'bg-[#16A34A] text-white'
                    : 'bg-[#0B0B0D] border border-[#232329] text-zinc-400'
                }`}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setEditPolarity('-')}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold cursor-pointer ${
                  editPolarity === '-'
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#0B0B0D] border border-[#232329] text-zinc-400'
                }`}
              >
                -
              </button>
              <button
                type="button"
                onClick={() => setEditPolarity('')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                  editPolarity === ''
                    ? 'bg-zinc-200 text-zinc-950'
                    : 'bg-[#0B0B0D] border border-[#232329] text-zinc-400'
                }`}
              >
                Neutre
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="date"
                value={editDateKey}
                onChange={(e) => setEditDateKey(e.target.value)}
                aria-label="Date de la note"
                className="min-h-[42px] px-3 rounded-xl bg-[#0B0B0D] border border-[#232329] text-xs font-mono-nums text-[#F4F4F5] focus:outline-none focus:border-amber-500/70"
              />
              <input
                type="text"
                value={editCustomNote}
                maxLength={LIMITS.CUSTOM_NOTE_MAX}
                onChange={(e) => setEditCustomNote(e.target.value)}
                placeholder={
                  note.presetText ? 'Note perso (optionnel)' : 'Texte de la note'
                }
                aria-label="Contenu modifiable"
                className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-[#0B0B0D] border border-[#232329] text-sm text-[#F4F4F5] focus:outline-none focus:border-amber-500/70"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => saveEditNote(note)}
                className="min-h-[40px] px-3.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Enregistrer
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setEditingNoteId(null)}
                className="min-h-[40px] px-3.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 transition-colors cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <NoteTextDisplay
            personName={note.personName}
            presetText={note.presetText}
            polarity={note.polarity}
            customNote={note.customNote}
            fallbackFullText={note.fullText}
          />
        )}
      </li>
    );
  }

  function renderPolarityFilterBar() {
    return (
      <div className="inline-flex items-center gap-1 p-1 bg-[#0B0B0D] border border-[#232329] rounded-xl">
        <button
          type="button"
          onClick={() => setPolarityFilter('all')}
          className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            polarityFilter === 'all'
              ? 'bg-zinc-800 text-[#F4F4F5]'
              : 'text-[#8E8E98] hover:text-[#F4F4F5]'
          }`}
        >
          Tous
        </button>
        <button
          type="button"
          onClick={() => setPolarityFilter('+')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            polarityFilter === '+'
              ? 'bg-[#16A34A] text-white'
              : 'text-[#16A34A] hover:bg-[#16A34A]/15'
          }`}
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setPolarityFilter('-')}
          className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
            polarityFilter === '-'
              ? 'bg-[#DC2626] text-white'
              : 'text-[#EF4444] hover:bg-[#DC2626]/15'
          }`}
        >
          -
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Mode de lecture"
          className="inline-flex items-center p-1 bg-[#141418] border border-[#232329] rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'byPerson'}
            onClick={() => {
              setMode('byPerson');
              setMobileDetailOpen(false);
            }}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'byPerson'
                ? 'bg-amber-500 text-zinc-950 font-semibold'
                : 'text-[#8E8E98] hover:text-[#F4F4F5]'
            }`}
          >
            Par nom
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'byPreset'}
            onClick={() => {
              setMode('byPreset');
              setFilterPersonInPreset(null);
              setMobileDetailOpen(false);
            }}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'byPreset'
                ? 'bg-amber-500 text-zinc-950 font-semibold'
                : 'text-[#8E8E98] hover:text-[#F4F4F5]'
            }`}
          >
            Par bouton
          </button>
        </div>

        <div className="flex items-center gap-3">
          {renderPolarityFilterBar()}
          <button
            type="button"
            disabled={notes.length === 0}
            onClick={() => exportNotesToCsv(notes)}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#141418] border border-[#232329] hover:border-amber-500/60 text-xs font-medium text-[#F4F4F5] inline-flex items-center gap-2 transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            CSV
          </button>
        </div>
      </div>

      {actionError && (
        <p role="alert" className="text-xs text-red-400">
          {actionError}
        </p>
      )}

      {mode === 'byPerson' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside
            className={`lg:col-span-4 bg-[#141418] border border-[#232329] rounded-2xl overflow-hidden ${
              mobileDetailOpen ? 'hidden lg:block' : 'block'
            }`}
          >
            {personBuckets.length === 0 ? (
              <p className="p-4 text-sm text-[#8E8E98]">Aucun nom.</p>
            ) : (
              <ul>
                {personBuckets.map((bucket) => {
                  const active = bucket.id === selectedPersonId;
                  return (
                    <li
                      key={bucket.id}
                      className="border-b border-[#232329] last:border-b-0"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPersonId(bucket.id);
                          setMobileDetailOpen(true);
                        }}
                        className={`w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/12 text-amber-300'
                            : 'text-[#F4F4F5] hover:bg-zinc-800/40'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0"
                            style={{ backgroundColor: bucket.color }}
                          />
                          <span className="text-sm font-medium truncate">
                            {bucket.name}
                          </span>
                        </span>
                        {renderPolarityCounters(bucket.stats)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <section
            className={`lg:col-span-8 bg-[#141418] border border-[#232329] rounded-2xl p-4 sm:p-5 ${
              mobileDetailOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            {activePersonBucket ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#232329]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileDetailOpen(false)}
                      aria-label="Retour aux noms"
                      className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0"
                      style={{ backgroundColor: activePersonBucket.color }}
                    />
                    <h2 className="text-base font-semibold truncate">
                      {activePersonBucket.name}
                    </h2>
                  </div>
                  {renderPolarityCounters(activePersonBucket.stats)}
                </div>

                {displayedPersonNotes.length === 0 ? (
                  <p className="text-sm text-[#8E8E98] py-4">
                    Aucune note correspondante.
                  </p>
                ) : (
                  <ul>
                    {displayedPersonNotes.map((n) => renderNoteRow(n, false))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#8E8E98]">Sélectionnez un nom.</p>
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <aside
            className={`lg:col-span-4 bg-[#141418] border border-[#232329] rounded-2xl overflow-hidden ${
              mobileDetailOpen ? 'hidden lg:block' : 'block'
            }`}
          >
            <ul>
              {presetBuckets.map((bucket) => {
                const active = bucket.id === selectedPresetId;
                return (
                  <li
                    key={bucket.id}
                    className="border-b border-[#232329] last:border-b-0"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPresetId(bucket.id);
                        setFilterPersonInPreset(null);
                        setMobileDetailOpen(true);
                      }}
                      className={`w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500/12 text-amber-300'
                          : 'text-[#F4F4F5] hover:bg-zinc-800/40'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-sm shrink-0"
                          style={{ backgroundColor: bucket.color }}
                        />
                        <span className="text-sm font-medium truncate">
                          {bucket.label}
                        </span>
                      </span>
                      {renderPolarityCounters(bucket.stats)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <section
            className={`lg:col-span-8 bg-[#141418] border border-[#232329] rounded-2xl p-4 sm:p-5 ${
              mobileDetailOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            {activePresetBucket ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#232329]">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => setMobileDetailOpen(false)}
                      aria-label="Retour aux boutons"
                      className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-100 shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 mt-1"
                      style={{ backgroundColor: activePresetBucket.color }}
                    />
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold truncate">
                        {activePresetBucket.label}
                      </h2>
                      {activePresetBucket.noteText && (
                        <p className="text-xs text-[#8E8E98] mt-0.5 break-words">
                          {activePresetBucket.noteText}
                        </p>
                      )}
                    </div>
                  </div>
                  {renderPolarityCounters(activePresetBucket.stats)}
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-medium text-[#8E8E98]">
                    Noms concernés
                  </h3>
                  {activePresetBucket.byPerson.length === 0 ? (
                    <p className="text-sm text-[#8E8E98]">Aucune occurrence.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {activePresetBucket.byPerson.map((item) => {
                        const filtered = filterPersonInPreset === item.personId;
                        return (
                          <button
                            key={item.personId}
                            type="button"
                            onClick={() =>
                              setFilterPersonInPreset((prev) =>
                                prev === item.personId ? null : item.personId,
                              )
                            }
                            className={`min-h-[40px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                              filtered
                                ? 'bg-amber-500 text-zinc-950 border-amber-400 font-semibold'
                                : 'bg-[#0B0B0D] text-[#F4F4F5] border-[#232329] hover:border-zinc-600'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span>{item.personName}</span>
                            <span className="inline-flex items-center gap-1.5 font-mono-nums">
                              {item.stats.plus > 0 && (
                                <span
                                  className={
                                    filtered ? 'text-zinc-950' : 'text-[#16A34A]'
                                  }
                                >
                                  +{item.stats.plus}
                                </span>
                              )}
                              {item.stats.minus > 0 && (
                                <span
                                  className={
                                    filtered ? 'text-zinc-950' : 'text-[#EF4444]'
                                  }
                                >
                                  -{item.stats.minus}
                                </span>
                              )}
                              {item.stats.plus === 0 && item.stats.minus === 0 && (
                                <span
                                  className={
                                    filtered ? 'text-zinc-900' : 'text-[#8E8E98]'
                                  }
                                >
                                  {item.stats.total}×
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {displayedPresetNotes.length > 0 && (
                  <div className="pt-1">
                    <h3 className="text-xs font-medium text-[#8E8E98] mb-1">
                      Notes
                    </h3>
                    <ul>
                      {displayedPresetNotes.map((n) => renderNoteRow(n, true))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#8E8E98]">Sélectionnez un bouton.</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
