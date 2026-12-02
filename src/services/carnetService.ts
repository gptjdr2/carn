import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { normalizeHexColor } from '@/src/lib/colors';
import { getTodayDateKey } from '@/src/lib/date';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import {
  IMPROV_PRESETS_V2,
  LEGACY_V1_PEOPLE,
  LEGACY_V1_PRESETS,
  STARTER_PEOPLE_V2,
} from '@/src/lib/improvCatalog';
import {
  buildNoteFullText,
  normalizePolarity,
  sanitizeText,
} from '@/src/lib/noteFormat';
import {
  FREE_NOTE_LABEL,
  FREE_NOTE_PRESET_ID,
  LIMITS,
  TEMPLATE_VERSION,
  type NotePolarity,
  type Person,
  type PresetButton,
} from '@/src/types/carnet';

export async function ensureStarterData(uid: string): Promise<void> {
  const userPath = `users/${uid}`;
  let snap;
  try {
    snap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const currentVersion = snap.exists()
    ? Number(snap.data()?.templateVersion ?? 0)
    : 0;
  if (snap.exists() && currentVersion >= TEMPLATE_VERSION) {
    return;
  }

  let existingPeopleDocs;
  let existingPresetsDocs;
  try {
    const [peopleSnap, presetsSnap] = await Promise.all([
      getDocs(query(collection(db, 'people'), where('ownerId', '==', uid))),
      getDocs(query(collection(db, 'presets'), where('ownerId', '==', uid))),
    ]);
    existingPeopleDocs = peopleSnap.docs;
    existingPresetsDocs = presetsSnap.docs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'people');
  }

  const batch = writeBatch(db);

  if (!snap.exists()) {
    batch.set(doc(db, 'users', uid), {
      uid,
      seeded: true,
      templateVersion: TEMPLATE_VERSION,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(doc(db, 'users', uid), {
      seeded: true,
      templateVersion: TEMPLATE_VERSION,
      updatedAt: serverTimestamp(),
    });
  }

  const keptPeopleNames = new Set<string>();
  existingPeopleDocs.forEach((d) => {
    const name = String(d.data()?.name ?? '');
    if (LEGACY_V1_PEOPLE.has(name)) {
      batch.delete(d.ref);
    } else if (name) {
      keptPeopleNames.add(name.toLowerCase());
    }
  });

  STARTER_PEOPLE_V2.forEach((person, index) => {
    if (!keptPeopleNames.has(person.name.toLowerCase())) {
      const personRef = doc(collection(db, 'people'));
      batch.set(personRef, {
        ownerId: uid,
        name: person.name,
        color: person.color,
        order: index,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  });

  const keptPresetLabels = new Set<string>();
  existingPresetsDocs.forEach((d) => {
    const label = String(d.data()?.label ?? '');
    if (LEGACY_V1_PRESETS.has(label)) {
      batch.delete(d.ref);
    } else if (label) {
      keptPresetLabels.add(label.toLowerCase());
    }
  });

  IMPROV_PRESETS_V2.forEach((preset, index) => {
    if (!keptPresetLabels.has(preset.label.toLowerCase())) {
      const presetRef = doc(collection(db, 'presets'));
      batch.set(presetRef, {
        ownerId: uid,
        label: preset.label,
        noteText: preset.noteText,
        color: preset.color,
        order: index,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function restoreMissingImprovTemplate(
  uid: string,
  existingPeople: Person[],
  existingPresets: PresetButton[],
): Promise<void> {
  const existingNames = new Set(
    existingPeople.map((p) => p.name.trim().toLowerCase()),
  );
  const existingLabels = new Set(
    existingPresets.map((p) => p.label.trim().toLowerCase()),
  );

  const batch = writeBatch(db);
  let ops = 0;

  let nextPersonOrder =
    existingPeople.length > 0
      ? Math.max(...existingPeople.map((p) => p.order)) + 1
      : 0;
  STARTER_PEOPLE_V2.forEach((person) => {
    if (!existingNames.has(person.name.toLowerCase())) {
      const ref = doc(collection(db, 'people'));
      batch.set(ref, {
        ownerId: uid,
        name: person.name,
        color: person.color,
        order: nextPersonOrder++,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      ops += 1;
    }
  });

  let nextPresetOrder =
    existingPresets.length > 0
      ? Math.max(...existingPresets.map((p) => p.order)) + 1
      : 0;
  IMPROV_PRESETS_V2.forEach((preset) => {
    if (!existingLabels.has(preset.label.toLowerCase())) {
      const ref = doc(collection(db, 'presets'));
      batch.set(ref, {
        ownerId: uid,
        label: preset.label,
        noteText: preset.noteText,
        color: preset.color,
        order: nextPresetOrder++,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      ops += 1;
    }
  });

  if (ops === 0) return;

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'presets');
  }
}

export async function createPreset(
  uid: string,
  rawLabel: string,
  rawNoteText: string,
  rawColor: string,
  order: number,
): Promise<void> {
  const label = sanitizeText(rawLabel, LIMITS.PRESET_LABEL_MAX);
  const noteText = sanitizeText(rawNoteText, LIMITS.PRESET_TEXT_MAX);
  const color = normalizeHexColor(rawColor);
  if (!label || !noteText) {
    throw new Error('Libellé et texte requis.');
  }
  const safeOrder = Math.max(0, Math.min(LIMITS.ORDER_MAX, Math.round(order)));
  try {
    await addDoc(collection(db, 'presets'), {
      ownerId: uid,
      label,
      noteText,
      color,
      order: safeOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'presets');
  }
}

export async function updatePreset(
  presetId: string,
  rawLabel: string,
  rawNoteText: string,
  rawColor: string,
): Promise<void> {
  const label = sanitizeText(rawLabel, LIMITS.PRESET_LABEL_MAX);
  const noteText = sanitizeText(rawNoteText, LIMITS.PRESET_TEXT_MAX);
  const color = normalizeHexColor(rawColor);
  if (!label || !noteText) {
    throw new Error('Libellé et texte requis.');
  }
  try {
    await updateDoc(doc(db, 'presets', presetId), {
      label,
      noteText,
      color,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `presets/${presetId}`);
  }
}

export async function deletePreset(presetId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'presets', presetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `presets/${presetId}`);
  }
}

export async function createPerson(
  uid: string,
  rawName: string,
  rawColor: string,
  order: number,
): Promise<void> {
  const name = sanitizeText(rawName, LIMITS.PERSON_NAME_MAX);
  const color = normalizeHexColor(rawColor);
  if (!name) {
    throw new Error('Nom requis.');
  }
  const safeOrder = Math.max(0, Math.min(LIMITS.ORDER_MAX, Math.round(order)));
  try {
    await addDoc(collection(db, 'people'), {
      ownerId: uid,
      name,
      color,
      order: safeOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'people');
  }
}

export async function updatePerson(
  personId: string,
  rawName: string,
  rawColor: string,
): Promise<void> {
  const name = sanitizeText(rawName, LIMITS.PERSON_NAME_MAX);
  const color = normalizeHexColor(rawColor);
  if (!name) {
    throw new Error('Nom requis.');
  }
  try {
    await updateDoc(doc(db, 'people', personId), {
      name,
      color,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `people/${personId}`);
  }
}

export async function deletePerson(personId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'people', personId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `people/${personId}`);
  }
}

export async function createNote(
  uid: string,
  person: Person,
  preset: PresetButton | null,
  rawPolarity: NotePolarity,
  rawCustomNote: string,
  dateKeyInput?: string,
): Promise<void> {
  const personName = sanitizeText(person.name, LIMITS.PERSON_NAME_MAX);
  const presetId = preset ? preset.id : FREE_NOTE_PRESET_ID;
  const presetLabel = preset
    ? sanitizeText(preset.label, LIMITS.PRESET_LABEL_MAX)
    : FREE_NOTE_LABEL;
  const presetText = preset
    ? sanitizeText(preset.noteText, LIMITS.PRESET_TEXT_MAX)
    : '';
  const polarity = normalizePolarity(rawPolarity);
  const customNote = sanitizeText(rawCustomNote, LIMITS.CUSTOM_NOTE_MAX);

  if (!preset && !customNote) {
    throw new Error('Texte requis pour une note libre.');
  }

  const fullText = buildNoteFullText(personName, presetText, polarity, customNote);
  const dateKey =
    dateKeyInput && LIMITS.DATE_KEY_PATTERN.test(dateKeyInput)
      ? dateKeyInput
      : getTodayDateKey();

  try {
    await addDoc(collection(db, 'notes'), {
      ownerId: uid,
      personId: person.id,
      personName,
      presetId,
      presetLabel,
      presetText,
      polarity,
      customNote,
      fullText,
      dateKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notes');
  }
}

export async function updateNote(
  noteId: string,
  personName: string,
  presetText: string,
  rawPolarity: NotePolarity,
  rawCustomNote: string,
  dateKeyInput?: string,
): Promise<void> {
  const polarity = normalizePolarity(rawPolarity);
  const customNote = sanitizeText(rawCustomNote, LIMITS.CUSTOM_NOTE_MAX);
  if (!presetText && !customNote) {
    throw new Error('La note ne peut pas être vide.');
  }
  const fullText = buildNoteFullText(personName, presetText, polarity, customNote);
  const payload: Record<string, unknown> = {
    polarity,
    customNote,
    fullText,
    updatedAt: serverTimestamp(),
  };
  if (dateKeyInput && LIMITS.DATE_KEY_PATTERN.test(dateKeyInput)) {
    payload.dateKey = dateKeyInput;
  }

  try {
    await updateDoc(doc(db, 'notes', noteId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notes/${noteId}`);
  }
}

export async function deleteNote(noteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notes/${noteId}`);
  }
}
