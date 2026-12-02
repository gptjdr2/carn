import { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  query,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { normalizeHexColor } from '@/src/lib/colors';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { normalizePolarity } from '@/src/lib/noteFormat';
import { ensureStarterData } from '@/src/services/carnetService';
import type { NoteEntry, Person, PresetButton } from '@/src/types/carnet';

function timestampMillis(ts: Timestamp | null): number {
  return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0;
}

export function useCarnetData(uid: string | null) {
  const [presets, setPresets] = useState<PresetButton[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [notes, setNotes] = useState<NoteEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      setPresets([]);
      setPeople([]);
      setNotes([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setSyncError(null);

    let presetsLoaded = false;
    let peopleLoaded = false;
    let notesLoaded = false;

    const markReady = () => {
      if (!cancelled && presetsLoaded && peopleLoaded && notesLoaded) {
        setLoading(false);
      }
    };

    ensureStarterData(uid).catch((error) => {
      if (!cancelled) {
        setSyncError(
          error instanceof Error ? error.message : 'Erreur de synchronisation.',
        );
      }
    });

    const presetsQuery = query(
      collection(db, 'presets'),
      where('ownerId', '==', uid),
    );
    const unsubPresets = onSnapshot(
      presetsQuery,
      (snapshot) => {
        const list: PresetButton[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? ''),
            label: String(data.label ?? ''),
            noteText: String(data.noteText ?? ''),
            color: normalizeHexColor(
              typeof data.color === 'string' ? data.color : undefined,
            ),
            order: Number(data.order ?? 0),
            createdAt: (data.createdAt as Timestamp | null) ?? null,
            updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          };
        });
        list.sort(
          (a, b) =>
            a.order - b.order ||
            timestampMillis(a.createdAt) - timestampMillis(b.createdAt),
        );
        setPresets(list);
        presetsLoaded = true;
        markReady();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'presets');
      },
    );

    const peopleQuery = query(
      collection(db, 'people'),
      where('ownerId', '==', uid),
    );
    const unsubPeople = onSnapshot(
      peopleQuery,
      (snapshot) => {
        const list: Person[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? ''),
            name: String(data.name ?? ''),
            color: normalizeHexColor(
              typeof data.color === 'string' ? data.color : undefined,
            ),
            order: Number(data.order ?? 0),
            createdAt: (data.createdAt as Timestamp | null) ?? null,
            updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          };
        });
        list.sort(
          (a, b) =>
            a.order - b.order ||
            timestampMillis(a.createdAt) - timestampMillis(b.createdAt),
        );
        setPeople(list);
        peopleLoaded = true;
        markReady();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'people');
      },
    );

    const notesQuery = query(
      collection(db, 'notes'),
      where('ownerId', '==', uid),
    );
    const unsubNotes = onSnapshot(
      notesQuery,
      (snapshot) => {
        const list: NoteEntry[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? ''),
            personId: String(data.personId ?? ''),
            personName: String(data.personName ?? ''),
            presetId: String(data.presetId ?? ''),
            presetLabel: String(data.presetLabel ?? ''),
            presetText: String(data.presetText ?? ''),
            polarity: normalizePolarity(
              typeof data.polarity === 'string' ? data.polarity : undefined,
            ),
            customNote: String(data.customNote ?? ''),
            fullText: String(data.fullText ?? ''),
            dateKey: String(data.dateKey ?? ''),
            createdAt: (data.createdAt as Timestamp | null) ?? null,
            updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          };
        });
        list.sort((a, b) => {
          const dateDiff = b.dateKey.localeCompare(a.dateKey);
          if (dateDiff !== 0) return dateDiff;
          return timestampMillis(b.createdAt) - timestampMillis(a.createdAt);
        });
        setNotes(list);
        notesLoaded = true;
        markReady();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notes');
      },
    );

    return () => {
      cancelled = true;
      unsubPresets();
      unsubPeople();
      unsubNotes();
    };
  }, [uid]);

  return { presets, people, notes, loading, syncError };
}
