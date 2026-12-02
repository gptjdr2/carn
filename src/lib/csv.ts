import type { NoteEntry } from '@/src/types/carnet';
import { getTodayDateKey } from '@/src/lib/date';

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ');
  if (/[",;\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

export function exportNotesToCsv(
  notes: NoteEntry[],
  filenamePrefix = 'carnet-notes',
): void {
  const headers = [
    'Date',
    'Nom',
    'Bouton',
    'Polarité',
    'Texte configuré',
    'Note personnelle',
    'Note complète',
  ];

  const rows = notes.map((note) =>
    [
      note.dateKey,
      note.personName,
      note.presetLabel,
      note.polarity,
      note.presetText,
      note.customNote,
      note.fullText,
    ]
      .map(escapeCsvCell)
      .join(';'),
  );

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${getTodayDateKey()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
