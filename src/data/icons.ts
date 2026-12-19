import type { MoodId } from '../types/diary';

export interface MoodMeta {
  id: MoodId;
  label: string;
  shortLabel: string;
  color: string;
  bgTint: string;
}

export const MOOD_LIST: MoodMeta[] = [
  {
    id: 'really-sad',
    label: 'Really Sad',
    shortLabel: 'Very Sad',
    color: '#6366F1',
    bgTint: 'rgba(99, 102, 241, 0.16)',
  },
  {
    id: 'little-sad',
    label: 'A Little Bit Sad',
    shortLabel: 'Low',
    color: '#64748B',
    bgTint: 'rgba(100, 116, 139, 0.16)',
  },
  {
    id: 'little-happy',
    label: 'A Little Bit Happy',
    shortLabel: 'Good',
    color: '#10B981',
    bgTint: 'rgba(16, 185, 129, 0.16)',
  },
  {
    id: 'really-happy',
    label: 'Really Happy',
    shortLabel: 'Joyful',
    color: '#EC4899',
    bgTint: 'rgba(236, 72, 153, 0.16)',
  },
];

export function getMoodMeta(id: MoodId | null): MoodMeta | null {
  if (!id) return null;
  return MOOD_LIST.find((m) => m.id === id) || null;
}

export interface DecorativeIconDef {
  id: string;
  label: string;
  paths: string; // Inner SVG markup (viewBox 0 0 24 24)
}

export const DECORATIVE_ICONS: DecorativeIconDef[] = [
  {
    id: 'sparkle',
    label: 'Sparkle',
    paths: `<path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z" fill="currentColor" opacity="0.2"/><path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  },
  {
    id: 'flower',
    label: 'Daisy',
    paths: `<circle cx="12" cy="12" r="2.6" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="1.5"/><path d="M12 4.2c1.6 0 2.5 2.1 1.4 4.2M19.8 12c0 1.6-2.1 2.5-4.2 1.4M12 19.8c-1.6 0-2.5-2.1-1.4-4.2M4.2 12c0-1.6 2.1-2.5 4.2-1.4M6.5 6.5c1.1-1.1 3.2-.2 3.8 2M17.5 6.5c1.1 1.1.2 3.2-2 3.8M17.5 17.5c-1.1 1.1-3.2.2-3.8-2M6.5 17.5c-1.1-1.1-.2-3.2 2-3.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: 'leaf',
    label: 'Botanical',
    paths: `<path d="M5 19C5 10 11 4 19 4c0 8-6 14-14 15z" fill="currentColor" opacity="0.16" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 19l9-9M10 14l4 0M12 12l0-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: 'moon',
    label: 'Crescent',
    paths: `<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  },
  {
    id: 'heart',
    label: 'Heart',
    paths: `<path d="M12 20s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 6.8a4.3 4.3 0 0 1 7.5 3C19.5 15.3 12 20 12 20z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  },
  {
    id: 'coffee',
    label: 'Café Cup',
    paths: `<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="1.6"/><path d="M16 10h2.5a2.5 2.5 0 0 1 0 5H16M7 5c0 1.2 1 1.5 1 2.5M11 4c0 1.2 1 1.5 1 2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: 'camera',
    label: '35mm Cam',
    paths: `<rect x="3" y="7" width="18" height="12" rx="2.5" fill="currentColor" opacity="0.14" stroke="currentColor" stroke-width="1.6"/><path d="M8 7l1.5-2.5h5L16 7" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
  },
  {
    id: 'ribbon',
    label: 'Bow',
    paths: `<path d="M12 12c-3-4-7.5-4.5-7.5-1.5S9 14 12 12zm0 0c3-4 7.5-4.5 7.5-1.5S15 14 12 12z" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 12l-3.5 7M12 12l3.5 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
  {
    id: 'music',
    label: 'Music',
    paths: `<path d="M9 18V6l11-2v12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.5"/><circle cx="17.5" cy="16" r="2.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.5"/>`,
  },
  {
    id: 'sun',
    label: 'Sun',
    paths: `<circle cx="12" cy="12" r="4" fill="currentColor" opacity="0.22" stroke="currentColor" stroke-width="1.6"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  },
  {
    id: 'cloud',
    label: 'Cloud',
    paths: `<path d="M6.5 18h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 8.5 3.8 3.8 0 0 0 6.5 18z" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`,
  },
  {
    id: 'butterfly',
    label: 'Butterfly',
    paths: `<path d="M12 12C9 6.5 4 6 4 10c0 2.5 2.5 3.5 5 3.2-2.2 1-3.5 3-2 4.8 1.5 1.7 4 .3 5-3.2 1 3.5 3.5 4.9 5 3.2 1.5-1.8.2-3.8-2-4.8 2.5.3 5-.7 5-3.2 0-4-5-3.5-8 2z" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 8v10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  },
];
