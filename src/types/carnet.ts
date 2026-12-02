import type { Timestamp } from 'firebase/firestore';

export type TabId = 'capture' | 'read' | 'settings';
export type ReadMode = 'byPerson' | 'byPreset';
export type NotePolarity = '+' | '-' | '';

export const TEMPLATE_VERSION = 2;

export const LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  PRESET_LABEL_MAX: 40,
  PRESET_TEXT_MAX: 200,
  PERSON_NAME_MAX: 60,
  CUSTOM_NOTE_MAX: 500,
  FULL_TEXT_MAX: 800,
  COLOR_PATTERN: /^#[0-9a-fA-F]{6}$/,
  DEFAULT_COLOR: '#3F3F46',
  DATE_KEY_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  ORDER_MAX: 100000,
} as const;

export const FREE_NOTE_PRESET_ID = 'free';
export const FREE_NOTE_LABEL = 'Note';

export interface PresetButton {
  id: string;
  ownerId: string;
  label: string;
  noteText: string;
  color: string;
  order: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Person {
  id: string;
  ownerId: string;
  name: string;
  color: string;
  order: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface NoteEntry {
  id: string;
  ownerId: string;
  personId: string;
  personName: string;
  presetId: string;
  presetLabel: string;
  presetText: string;
  polarity: NotePolarity;
  customNote: string;
  fullText: string;
  dateKey: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
