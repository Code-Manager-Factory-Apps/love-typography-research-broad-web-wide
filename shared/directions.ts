export type DirectionId =
  | 'horizontal'
  | 'angled'
  | 'radial'
  | 'vertical'
  | 'mirrored'
  | 'cut-up'
  | 'negative';

export type ScriptSide = 'en' | 'ar';

export type DirectionMeta = {
  id: DirectionId;
  label: string;
  shortLabel: string;
  description: string;
};

export const DIRECTION_IDS: readonly DirectionId[] = [
  'horizontal',
  'angled',
  'radial',
  'vertical',
  'mirrored',
  'cut-up',
  'negative',
] as const;

export const DIRECTIONS: readonly DirectionMeta[] = [
  {
    id: 'horizontal',
    label: 'Horizontal',
    shortLabel: 'Horiz',
    description: 'Classic baseline flow with controlled tracking, leading, and alignment.',
  },
  {
    id: 'angled',
    label: 'Angled',
    shortLabel: 'Angled',
    description: 'Diagonal axis composition that introduces kinetic tension across the frame.',
  },
  {
    id: 'radial',
    label: 'Radial',
    shortLabel: 'Radial',
    description: 'Circular and orbital letter placement radiating around a focal center.',
  },
  {
    id: 'vertical',
    label: 'Vertical',
    shortLabel: 'Vert',
    description: 'Stacked or rotated 90° vertical columns for spine and poster rhythms.',
  },
  {
    id: 'mirrored',
    label: 'Mirrored',
    shortLabel: 'Mirror',
    description: 'Reflected symmetry and axial inversion for emblems and experimental wordmarks.',
  },
  {
    id: 'cut-up',
    label: 'Cut-Up',
    shortLabel: 'Cut-Up',
    description: 'Fragmented, staggered slices and shifted baselines inspired by collage typography.',
  },
  {
    id: 'negative',
    label: 'Negative',
    shortLabel: 'Neg',
    description: 'Knockout figure-ground reversal where letterforms carve out of a solid ink field.',
  },
] as const;

export type StudioPreset = {
  entryId: string;
  title: string;
  text: string;
  font: string;
  weight: number;
  direction: DirectionId;
  script: ScriptSide;
  size?: number;
  tracking?: number;
  leading?: number;
  align?: 'left' | 'center' | 'right';
  casing?: 'none' | 'uppercase' | 'lowercase';
};

const PRESET_STORAGE_KEY = 'typolab.studioPreset';
const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

let memoryPreset: StudioPreset | null = null;

function getSessionStorage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

function isValidPreset(value: unknown): value is StudioPreset {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.entryId === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.text === 'string' &&
    typeof candidate.font === 'string' &&
    typeof candidate.weight === 'number' &&
    Number.isFinite(candidate.weight) &&
    typeof candidate.direction === 'string' &&
    (DIRECTION_IDS as readonly string[]).includes(candidate.direction) &&
    (candidate.script === 'en' || candidate.script === 'ar')
  );
}

export function isArabicText(text: string): boolean {
  return typeof text === 'string' && ARABIC_CHAR_RE.test(text);
}

export function setStudioPreset(p: StudioPreset): void {
  memoryPreset = { ...p };
  const store = getSessionStorage();
  if (!store) return;
  try {
    store.setItem(PRESET_STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Ignore storage quota or private-mode failures; in-memory preset still works.
  }
}

export function peekStudioPreset(): StudioPreset | null {
  if (memoryPreset) return memoryPreset;
  const store = getSessionStorage();
  if (!store) return null;
  try {
    const raw = store.getItem(PRESET_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidPreset(parsed)) return null;
    memoryPreset = parsed;
    return parsed;
  } catch {
    return null;
  }
}

export function consumeStudioPreset(): StudioPreset | null {
  const preset = peekStudioPreset();
  memoryPreset = null;
  const store = getSessionStorage();
  if (store) {
    try {
      store.removeItem(PRESET_STORAGE_KEY);
    } catch {
      // Ignore storage removal failures.
    }
  }
  return preset;
}
