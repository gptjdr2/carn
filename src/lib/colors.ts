import { LIMITS } from '@/src/types/carnet';

export const COLOR_SWATCHES = [
  '#047857', // Émeraude
  '#15803D', // Vert forêt
  '#22C55E', // Vert vif
  '#65A30D', // Vert sauge
  '#84CC16', // Vert pomme
  '#14B8A6', // Turquoise
  '#06B6D4', // Cyan
  '#0EA5E9', // Bleu ciel vif
  '#38BDF8', // Bleu ciel
  '#1D4ED8', // Bleu roi
  '#6366F1', // Indigo
  '#8B5CF6', // Lavande
  '#7E22CE', // Violet
  '#D946EF', // Magenta
  '#EC4899', // Rose
  '#F43F5E', // Framboise
  '#DC2626', // Rouge
  '#B91C1C', // Rouge brique
  '#EA580C', // Orange
  '#F59E0B', // Ambre
  '#FACC15', // Jaune doré
  '#64748B', // Ardoise
];

export function normalizeHexColor(
  value?: string | null,
  fallback: string = LIMITS.DEFAULT_COLOR,
): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (LIMITS.COLOR_PATTERN.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  return fallback;
}

export function getContrastTextColor(hexColor: string): '#09090B' | '#FFFFFF' {
  const safe = normalizeHexColor(hexColor);
  const r = parseInt(safe.slice(1, 3), 16) / 255;
  const g = parseInt(safe.slice(3, 5), 16) / 255;
  const b = parseInt(safe.slice(5, 7), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  return luminance > 0.38 ? '#09090B' : '#FFFFFF';
}
