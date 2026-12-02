export interface StarterPersonSeed {
  name: string;
  color: string;
}

export interface StarterPresetSeed {
  label: string;
  noteText: string;
  color: string;
}

export const STARTER_PEOPLE_V2: StarterPersonSeed[] = [
  { name: 'Quentin', color: '#047857' },
  { name: 'Boris', color: '#38BDF8' },
  { name: 'Olympe', color: '#A78BFA' },
  { name: 'Michele', color: '#7E22CE' },
  { name: 'Clément', color: '#DC2626' },
  { name: 'Fannie', color: '#65A30D' },
  { name: 'Pam', color: '#15803D' },
  { name: 'Thomas', color: '#FACC15' },
  { name: 'Florent', color: '#B91C1C' },
  { name: 'Alexis', color: '#1D4ED8' },
  { name: 'Sylvia', color: '#22C55E' },
  { name: 'Guillaume', color: '#EA580C' },
];

export const IMPROV_PRESETS_V2: StarterPresetSeed[] = [
  { label: 'Écoute', noteText: 'écoute et rebond', color: '#0EA5E9' },
  {
    label: 'Acceptation',
    noteText: 'acceptation (« oui, et… »)',
    color: '#10B981',
  },
  {
    label: 'Plateforme',
    noteText: 'pose de plateforme (Qui / Où / Quoi)',
    color: '#6366F1',
  },
  {
    label: 'Personnage',
    noteText: 'construction et tenue du personnage',
    color: '#8B5CF6',
  },
  { label: 'Objectif', noteText: 'objectif du personnage', color: '#F59E0B' },
  {
    label: 'Enjeu',
    noteText: 'enjeu et tension dramatique',
    color: '#EF4444',
  },
  { label: 'Relation', noteText: 'relation et statut', color: '#EC4899' },
  { label: 'Émotion', noteText: 'vérité émotionnelle', color: '#F43F5E' },
  {
    label: 'Engagement',
    noteText: 'engagement physique et vocal',
    color: '#F97316',
  },
  {
    label: 'Lieu / Espace',
    noteText: 'installation du lieu et espace',
    color: '#14B8A6',
  },
  {
    label: 'Mime',
    noteText: 'précision du mime et objets',
    color: '#06B6D4',
  },
  { label: 'Rythme', noteText: 'rythme et relance de scène', color: '#EAB308' },
  {
    label: 'Silence',
    noteText: 'usage des silences et regards',
    color: '#64748B',
  },
  {
    label: 'Rupture',
    noteText: 'rupture et prise de risque',
    color: '#D946EF',
  },
  {
    label: 'Soutien',
    noteText: 'soutien de plateau et collectif',
    color: '#22C55E',
  },
  {
    label: 'Chute',
    noteText: 'clôture et chute de scène',
    color: '#A855F7',
  },
  {
    label: 'Voix / Diction',
    noteText: 'projection vocale et diction',
    color: '#3B82F6',
  },
  {
    label: 'Public',
    noteText: 'adresse et ouverture au public',
    color: '#84CC16',
  },
];

export const LEGACY_V1_PEOPLE = new Set(['Frank', 'Léa']);
export const LEGACY_V1_PRESETS = new Set(['Écoute', 'Parole', 'Focus']);
