import { formatButtonSegment } from '@/src/lib/noteFormat';
import type { NotePolarity } from '@/src/types/carnet';

interface NoteTextDisplayProps {
  personName: string;
  presetText: string;
  polarity: NotePolarity;
  customNote: string;
  fallbackFullText?: string;
}

export function NoteTextDisplay({
  personName,
  presetText,
  polarity,
  customNote,
  fallbackFullText,
}: NoteTextDisplayProps) {
  const buttonSegment = formatButtonSegment(presetText, polarity);
  const cleanCustom = customNote.trim();

  if (!buttonSegment && !cleanCustom && fallbackFullText) {
    return (
      <span className="text-sm text-[#F4F4F5] break-words">
        {fallbackFullText}
      </span>
    );
  }

  const polarityColorClass =
    polarity === '+'
      ? 'text-[#16A34A] font-semibold'
      : polarity === '-'
        ? 'text-[#EF4444] font-semibold'
        : 'text-[#F4F4F5]';

  return (
    <span className="text-sm leading-relaxed break-words">
      <span className="text-[#F4F4F5] font-medium">{personName}</span>
      {(buttonSegment || cleanCustom) && (
        <span className="text-[#8E8E98]"> — </span>
      )}
      {buttonSegment && (
        <span className={polarityColorClass}>{buttonSegment}</span>
      )}
      {buttonSegment && cleanCustom && (
        <span className="text-[#8E8E98]"> · </span>
      )}
      {cleanCustom && (
        <span
          className={!presetText && polarity ? polarityColorClass : 'text-[#E4E4E7]'}
        >
          {cleanCustom}
        </span>
      )}
    </span>
  );
}
