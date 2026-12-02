import { useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { ColorPickerInline } from '@/src/components/ColorPickerInline';
import { InlineConfirm } from '@/src/components/InlineConfirm';
import { getContrastTextColor, normalizeHexColor } from '@/src/lib/colors';
import {
  createPerson,
  createPreset,
  deletePerson,
  deletePreset,
  restoreMissingImprovTemplate,
  updatePerson,
  updatePreset,
} from '@/src/services/carnetService';
import { LIMITS, type Person, type PresetButton } from '@/src/types/carnet';

interface SettingsViewProps {
  uid: string;
  userEmail: string | null;
  presets: PresetButton[];
  people: Person[];
  onSignOut: () => Promise<void>;
}

export function SettingsView({
  uid,
  userEmail,
  presets,
  people,
  onSignOut,
}: SettingsViewProps) {
  const [newLabel, setNewLabel] = useState('');
  const [newNoteText, setNewNoteText] = useState('');
  const [newPresetColor, setNewPresetColor] = useState('#0EA5E9');

  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonColor, setNewPersonColor] = useState('#15803D');

  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editPresetLabel, setEditPresetLabel] = useState('');
  const [editPresetText, setEditPresetText] = useState('');
  const [editPresetColor, setEditPresetColor] = useState('#0EA5E9');

  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);
  const [editPersonName, setEditPersonName] = useState('');
  const [editPersonColor, setEditPersonColor] = useState('#15803D');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleAddPreset(e: FormEvent) {
    e.preventDefault();
    if (!newLabel.trim() || !newNoteText.trim()) return;
    setBusyId('add-preset');
    setErrorMsg(null);
    try {
      const nextOrder =
        presets.length > 0 ? Math.max(...presets.map((p) => p.order)) + 1 : 0;
      await createPreset(
        uid,
        newLabel,
        newNoteText,
        newPresetColor,
        nextOrder,
      );
      setNewLabel('');
      setNewNoteText('');
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Impossible d’ajouter le bouton.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleSavePreset(presetId: string) {
    if (!editPresetLabel.trim() || !editPresetText.trim()) return;
    setBusyId(presetId);
    setErrorMsg(null);
    try {
      await updatePreset(
        presetId,
        editPresetLabel,
        editPresetText,
        editPresetColor,
      );
      setEditingPresetId(null);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Impossible de modifier le bouton.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeletePreset(presetId: string) {
    setBusyId(presetId);
    setErrorMsg(null);
    try {
      await deletePreset(presetId);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Impossible de supprimer le bouton.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddPerson(e: FormEvent) {
    e.preventDefault();
    if (!newPersonName.trim()) return;
    setBusyId('add-person');
    setErrorMsg(null);
    try {
      const nextOrder =
        people.length > 0 ? Math.max(...people.map((p) => p.order)) + 1 : 0;
      await createPerson(uid, newPersonName, newPersonColor, nextOrder);
      setNewPersonName('');
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Impossible d’ajouter le nom.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleSavePerson(personId: string) {
    if (!editPersonName.trim()) return;
    setBusyId(personId);
    setErrorMsg(null);
    try {
      await updatePerson(personId, editPersonName, editPersonColor);
      setEditingPersonId(null);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Impossible de modifier le nom.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeletePerson(personId: string) {
    setBusyId(personId);
    setErrorMsg(null);
    try {
      await deletePerson(personId);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Impossible de supprimer le nom.',
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleRestoreMissing() {
    setBusyId('restore-template');
    setErrorMsg(null);
    try {
      await restoreMissingImprovTemplate(uid, people, presets);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Échec du chargement.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {errorMsg && (
        <p role="alert" className="text-xs text-red-400">
          {errorMsg}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-[#141418] border border-[#232329] rounded-2xl p-4 sm:p-5 space-y-5">
          <h2 className="text-sm font-semibold">Boutons préconfigurés</h2>

          <form onSubmit={handleAddPreset} className="space-y-3">
            <input
              type="text"
              value={newLabel}
              maxLength={LIMITS.PRESET_LABEL_MAX}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Texte sur le bouton (ex. Écoute)"
              aria-label="Texte sur le bouton"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0B0D] border border-[#232329] text-sm text-[#F4F4F5] placeholder:text-[#6E6E78] focus:outline-none focus:border-amber-500/70"
            />
            <input
              type="text"
              value={newNoteText}
              maxLength={LIMITS.PRESET_TEXT_MAX}
              onChange={(e) => setNewNoteText(e.target.value)}
              placeholder="Texte sur la note (ex. écoute et rebond)"
              aria-label="Texte sur la note"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0B0D] border border-[#232329] text-sm text-[#F4F4F5] placeholder:text-[#6E6E78] focus:outline-none focus:border-amber-500/70"
            />

            <ColorPickerInline
              value={newPresetColor}
              onChange={setNewPresetColor}
            />

            <button
              type="submit"
              disabled={
                !newLabel.trim() || !newNoteText.trim() || busyId === 'add-preset'
              }
              className="w-full min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Ajouter le bouton
            </button>
          </form>

          {presets.length === 0 ? (
            <p className="text-sm text-[#8E8E98]">Aucun bouton configuré.</p>
          ) : (
            <ul>
              {presets.map((preset) => {
                const isEditing = editingPresetId === preset.id;
                const isBusy = busyId === preset.id;
                const safeColor = normalizeHexColor(preset.color);
                const fg = getContrastTextColor(safeColor);

                return (
                  <li
                    key={preset.id}
                    className="py-3 border-b border-[#232329] last:border-b-0"
                  >
                    {isEditing ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={editPresetLabel}
                          maxLength={LIMITS.PRESET_LABEL_MAX}
                          onChange={(e) => setEditPresetLabel(e.target.value)}
                          aria-label="Libellé du bouton"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0B0D] border border-[#232329] text-sm text-[#F4F4F5] focus:outline-none focus:border-amber-500/70"
                        />
                        <input
                          type="text"
                          value={editPresetText}
                          maxLength={LIMITS.PRESET_TEXT_MAX}
                          onChange={(e) => setEditPresetText(e.target.value)}
                          aria-label="Texte de la note"
                          className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0B0D] border border-[#232329] text-sm text-[#F4F4F5] focus:outline-none focus:border-amber-500/70"
                        />
                        <ColorPickerInline
                          value={editPresetColor}
                          onChange={setEditPresetColor}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSavePreset(preset.id)}
                            className="min-h-[40px] px-3.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer"
                          >
                            Enregistrer
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setEditingPresetId(null)}
                            className="min-h-[40px] px-3.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0"
                            style={{ backgroundColor: safeColor, color: fg }}
                          >
                            {preset.label}
                          </span>
                          <p className="text-xs text-[#8E8E98] truncate">
                            {preset.noteText}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Modifier ${preset.label}`}
                            onClick={() => {
                              setEditingPresetId(preset.id);
                              setEditPresetLabel(preset.label);
                              setEditPresetText(preset.noteText);
                              setEditPresetColor(safeColor);
                            }}
                            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <InlineConfirm
                            label="Supprimer"
                            busy={isBusy}
                            onConfirm={() => handleDeletePreset(preset.id)}
                          />
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="bg-[#141418] border border-[#232329] rounded-2xl p-4 sm:p-5 space-y-5">
            <h2 className="text-sm font-semibold">Noms</h2>

            <form onSubmit={handleAddPerson} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPersonName}
                  maxLength={LIMITS.PERSON_NAME_MAX}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  placeholder="Nom"
                  aria-label="Nouveau nom"
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-[#0B0B0D] border border-[#232329] text-sm text-[#F4F4F5] placeholder:text-[#6E6E78] focus:outline-none focus:border-amber-500/70"
                />
                <button
                  type="submit"
                  disabled={!newPersonName.trim() || busyId === 'add-person'}
                  className="min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  Ajouter
                </button>
              </div>
              <ColorPickerInline
                value={newPersonColor}
                onChange={setNewPersonColor}
              />
            </form>

            {people.length === 0 ? (
              <p className="text-sm text-[#8E8E98]">Aucun nom configuré.</p>
            ) : (
              <ul>
                {people.map((person) => {
                  const isEditing = editingPersonId === person.id;
                  const isBusy = busyId === person.id;
                  const safeColor = normalizeHexColor(person.color);
                  const fg = getContrastTextColor(safeColor);

                  return (
                    <li
                      key={person.id}
                      className="py-2.5 border-b border-[#232329] last:border-b-0"
                    >
                      {isEditing ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editPersonName}
                              maxLength={LIMITS.PERSON_NAME_MAX}
                              onChange={(e) => setEditPersonName(e.target.value)}
                              aria-label="Modifier le nom"
                              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[#0B0B0D] border border-[#232329] text-sm text-[#F4F4F5] focus:outline-none focus:border-amber-500/70"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSavePerson(person.id)}
                              className="min-h-[40px] px-3 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer"
                            >
                              Enregistrer
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setEditingPersonId(null)}
                              className="min-h-[40px] px-3 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>
                          <ColorPickerInline
                            value={editPersonColor}
                            onChange={setEditPersonColor}
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className="px-3 py-1 rounded-lg text-xs font-semibold truncate"
                            style={{ backgroundColor: safeColor, color: fg }}
                          >
                            {person.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Modifier ${person.name}`}
                              onClick={() => {
                                setEditingPersonId(person.id);
                                setEditPersonName(person.name);
                                setEditPersonColor(safeColor);
                              }}
                              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <InlineConfirm
                              label="Supprimer"
                              busy={isBusy}
                              onConfirm={() => handleDeletePerson(person.id)}
                            />
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="bg-[#141418] border border-[#232329] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Modèle impro</h2>
              <p className="text-xs text-[#8E8E98] mt-0.5">
                Restaurer les noms ou boutons manquants
              </p>
            </div>
            <InlineConfirm
              label="Restaurer"
              confirmLabel="Confirmer"
              danger={false}
              busy={busyId === 'restore-template'}
              onConfirm={handleRestoreMissing}
            />
          </section>

          <section className="bg-[#141418] border border-[#232329] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Compte</h2>
              <p className="text-xs text-[#8E8E98] truncate mt-0.5">
                {userEmail || 'Connecté'}
              </p>
            </div>
            <InlineConfirm
              label="Déconnexion"
              confirmLabel="Déconnecter"
              danger={false}
              onConfirm={onSignOut}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
