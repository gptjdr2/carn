import { COLOR_SWATCHES, normalizeHexColor } from '@/src/lib/colors';

interface ColorPickerInlineProps {
  value: string;
  onChange: (nextColor: string) => void;
  label?: string;
}

export function ColorPickerInline({
  value,
  onChange,
  label = 'Couleur',
}: ColorPickerInlineProps) {
  const safeColor = normalizeHexColor(value);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[#8E8E98]">{label}</span>
        <label className="inline-flex items-center gap-2 text-xs font-mono-nums text-zinc-300 cursor-pointer">
          <span
            className="w-5 h-5 rounded-md border border-white/20 shrink-0"
            style={{ backgroundColor: safeColor }}
          />
          <span>{safeColor}</span>
          <input
            type="color"
            value={safeColor}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            aria-label={label}
            className="sr-only"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {COLOR_SWATCHES.map((swatch) => {
          const active = swatch.toUpperCase() === safeColor;
          return (
            <button
              key={swatch}
              type="button"
              onClick={() => onChange(swatch.toUpperCase())}
              aria-label={`Couleur ${swatch}`}
              aria-pressed={active}
              className={`w-7 h-7 rounded-lg transition-transform cursor-pointer ${
                active
                  ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141418] scale-105'
                  : 'hover:scale-105 opacity-90 hover:opacity-100'
              }`}
              style={{ backgroundColor: swatch }}
            />
          );
        })}
      </div>
    </div>
  );
}
