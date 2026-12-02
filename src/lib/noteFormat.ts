import { LIMITS, type NotePolarity } from '@/src/types/carnet';

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function normalizePolarity(value?: string | null): NotePolarity {
  if (value === '+' || value === '-') return value;
  return '';
}

export function formatButtonSegment(
  presetText: string,
  polarity: NotePolarity,
): string {
  const cleanPreset = sanitizeText(presetText, LIMITS.PRESET_TEXT_MAX);
  if (polarity === '+') {
    return cleanPreset ? `(+) ${cleanPreset}` : '(+)';
  }
  if (polarity === '-') {
    return cleanPreset ? `(-) ${cleanPreset}` : '(-)';
  }
  return cleanPreset;
}

export function buildNoteFullText(
  personName: string,
  presetText: string,
  polarity: NotePolarity,
  customNote: string,
): string {
  const cleanName = sanitizeText(personName, LIMITS.PERSON_NAME_MAX);
  const buttonSegment = formatButtonSegment(presetText, polarity);
  const cleanCustom = sanitizeText(customNote, LIMITS.CUSTOM_NOTE_MAX);

  let combined = '';
  if (buttonSegment && cleanCustom) {
    combined = `${cleanName} — ${buttonSegment} · ${cleanCustom}`;
  } else if (buttonSegment) {
    combined = `${cleanName} — ${buttonSegment}`;
  } else if (cleanCustom) {
    combined = `${cleanName} — ${cleanCustom}`;
  } else {
    combined = cleanName;
  }

  return combined.slice(0, LIMITS.FULL_TEXT_MAX);
}
