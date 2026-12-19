import type { CoverPresetId, FilmFrameStyle, PageStyle, ThemePresetId } from '../types/diary';

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  tagline: string;
  category: 'pastel' | 'scenic' | 'classic' | 'dark';
  swatch: string;
  deskBg: string; // Harmonized outer workspace backdrop!
  deskIsDark?: boolean;
  style: PageStyle;
}

export interface CoverPreset {
  id: CoverPresetId;
  name: string;
  tagline: string;
  background: string;
  spineColor: string;
  accentColor: string;
  textColor: string;
  motif: 'clouds' | 'botanical' | 'ribbon' | 'stars' | 'sunset' | 'minimal' | 'leather' | 'blackpink';
  deskBg: string;
}

export interface FontOption {
  id: string;
  name: string;
  vibe: string;
  group: 'calligraphy' | 'handwriting' | 'editorial';
  family: string;
}

export const FONT_OPTIONS: FontOption[] = [
  // Flowing Calligraphy & Cursive Scripts
  { id: 'dancing', name: 'Dancing Script', vibe: 'Flowing Cursive', group: 'calligraphy', family: "'Dancing Script', cursive" },
  { id: 'charm', name: 'Charm', vibe: 'Elegant Easy Script', group: 'calligraphy', family: "'Charm', cursive" },
  { id: 'allura', name: 'Allura', vibe: 'Airy Clean Calligraphy', group: 'calligraphy', family: "'Allura', cursive" },
  { id: 'alex-brush', name: 'Alex Brush', vibe: 'Classic Brush Script', group: 'calligraphy', family: "'Alex Brush', cursive" },
  { id: 'parisienne', name: 'Parisienne', vibe: 'Soft Parisian Cursive', group: 'calligraphy', family: "'Parisienne', cursive" },
  { id: 'sacramento', name: 'Sacramento', vibe: 'Slender Monoline Script', group: 'calligraphy', family: "'Sacramento', cursive" },
  { id: 'great-vibes', name: 'Great Vibes', vibe: 'Romantic Calligraphy', group: 'calligraphy', family: "'Great Vibes', cursive" },
  { id: 'marck', name: 'Marck Script', vibe: 'Natural Soft Cursive', group: 'calligraphy', family: "'Marck Script', cursive" },
  { id: 'satisfy', name: 'Satisfy', vibe: 'Warm Vintage Script', group: 'calligraphy', family: "'Satisfy', cursive" },
  { id: 'windsong', name: 'WindSong', vibe: 'Artistic Calligraphy', group: 'calligraphy', family: "'WindSong', cursive" },

  // Readable & Cozy Handwriting
  { id: 'caveat', name: 'Caveat', vibe: 'Natural Handwritten', group: 'handwriting', family: "'Caveat', cursive" },
  { id: 'mali', name: 'Mali', vibe: 'Sweet & Neat Hand', group: 'handwriting', family: "'Mali', cursive" },
  { id: 'itim', name: 'Itim', vibe: 'Soft Rounded Hand', group: 'handwriting', family: "'Itim', cursive" },
  { id: 'playpen', name: 'Playpen Sans', vibe: 'Cozy Neat Hand', group: 'handwriting', family: "'Playpen Sans', cursive" },
  { id: 'kalam', name: 'Kalam', vibe: 'Warm Notebook Pen', group: 'handwriting', family: "'Kalam', cursive" },
  { id: 'shadows', name: 'Shadows Light', vibe: 'Airy Diary Pen', group: 'handwriting', family: "'Shadows Into Light', cursive" },

  // Classic & Neutral (for friends)
  { id: 'playfair', name: 'Playfair', vibe: 'Café Editorial', group: 'editorial', family: "'Playfair Display', Georgia, serif" },
  { id: 'lora', name: 'Lora', vibe: 'Warm Book Serif', group: 'editorial', family: "'Lora', Georgia, serif" },
  { id: 'jakarta', name: 'Jakarta Sans', vibe: 'Clean Modern', group: 'editorial', family: "'Plus Jakarta Sans', sans-serif" },
  { id: 'space-mono', name: 'Space Mono', vibe: '35mm Film Mono', group: 'editorial', family: "'Space Mono', monospace" },
];

export function getFontFamily(fontId: string): string {
  return FONT_OPTIONS.find((f) => f.id === fontId)?.family || FONT_OPTIONS[0].family;
}

export const DEFAULT_FAVORITE_PRESETS: ThemePresetId[] = [
  'botanical',
  'sky-clouds',
  'sunset',
  'pastel-pink',
  'pastel-blue',
  'lavender',
  'blackpink',
  'buttercream',
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'botanical',
    name: 'Botanical Watercolor',
    tagline: 'Soft peach, sage & buttercup wash',
    category: 'scenic',
    swatch: 'linear-gradient(135deg, #FCE4EC 0%, #E8F5E9 52%, #FFF8E1 100%)',
    deskBg: 'linear-gradient(135deg, #F7EEF0 0%, #EFF5F0 55%, #F7F4EA 100%)',
    style: {
      presetId: 'botanical',
      backgroundType: 'gradient',
      solidColor: '#FFFDFA',
      gradientFrom: '#FDF1F4',
      gradientVia: '#F2F9F3',
      gradientTo: '#FEF7E4',
      gradientAngle: 130,
      pattern: 'watercolor',
      defaultTextColor: '#2F4236',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'sky-clouds',
    name: 'Sky Clouds',
    tagline: 'Pastel sky blue with dreamy soft clouds',
    category: 'scenic',
    swatch: 'linear-gradient(180deg, #CBE8FF 0%, #E6F4FF 55%, #F8FCFF 100%)',
    deskBg: 'linear-gradient(180deg, #DFEFFB 0%, #EEF6FC 100%)',
    style: {
      presetId: 'sky-clouds',
      backgroundType: 'gradient',
      solidColor: '#DFF1FF',
      gradientFrom: '#C6E4FF',
      gradientVia: '#E3F2FF',
      gradientTo: '#F6FAFF',
      gradientAngle: 175,
      pattern: 'clouds',
      defaultTextColor: '#24405C',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'sunset',
    name: 'Golden Sunset',
    tagline: 'Warm apricot, rose coral & soft twilight',
    category: 'scenic',
    swatch: 'linear-gradient(155deg, #FFE1C6 0%, #FBCFE8 52%, #DDD6FE 100%)',
    deskBg: 'linear-gradient(145deg, #F8ECE6 0%, #F5E7F0 55%, #ECEAF6 100%)',
    style: {
      presetId: 'sunset',
      backgroundType: 'gradient',
      solidColor: '#FFE8DC',
      gradientFrom: '#FFE2C8',
      gradientVia: '#FBD5E5',
      gradientTo: '#E3DAFA',
      gradientAngle: 155,
      pattern: 'clouds',
      defaultTextColor: '#4A2B3F',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'pastel-pink',
    name: 'Pastel Blush Pink',
    tagline: 'Dreamy soft rose-pink to pearl cream',
    category: 'pastel',
    swatch: 'linear-gradient(135deg, #FDE2EC 0%, #FCEBF2 50%, #FFF7FA 100%)',
    deskBg: 'linear-gradient(135deg, #F8ECF0 0%, #FAF3F6 100%)',
    style: {
      presetId: 'pastel-pink',
      backgroundType: 'gradient',
      solidColor: '#FDE8F0',
      gradientFrom: '#FCDCE8',
      gradientVia: '#FDECF2',
      gradientTo: '#FFF6F9',
      gradientAngle: 135,
      pattern: 'dot',
      defaultTextColor: '#5B3144',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'pastel-blue',
    name: 'Pastel Powder Blue',
    tagline: 'Serene baby blue to soft mist white',
    category: 'pastel',
    swatch: 'linear-gradient(135deg, #D9EEFF 0%, #EBF6FF 55%, #F5F9FF 100%)',
    deskBg: 'linear-gradient(135deg, #E8F1F8 0%, #F1F6FA 100%)',
    style: {
      presetId: 'pastel-blue',
      backgroundType: 'gradient',
      solidColor: '#E4F2FF',
      gradientFrom: '#D8ECFF',
      gradientVia: '#EAF5FF',
      gradientTo: '#F4F8FF',
      gradientAngle: 135,
      pattern: 'dot',
      defaultTextColor: '#253D56',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'pastel-green',
    name: 'Pastel Mint Green',
    tagline: 'Fresh soft mint-pistachio pastel gradient',
    category: 'pastel',
    swatch: 'linear-gradient(135deg, #D8F3E0 0%, #EAF9EE 54%, #F6FDF8 100%)',
    deskBg: 'linear-gradient(135deg, #E7F3EA 0%, #F2F8F4 100%)',
    style: {
      presetId: 'pastel-green',
      backgroundType: 'gradient',
      solidColor: '#E5F7EA',
      gradientFrom: '#D6F2DF',
      gradientVia: '#E9F8ED',
      gradientTo: '#F5FCF7',
      gradientAngle: 135,
      pattern: 'dot',
      defaultTextColor: '#254334',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'lavender',
    name: 'Lavender Pink Mist',
    tagline: 'Balanced soft lilac blending smoothly into pastel pink',
    category: 'pastel',
    swatch: 'linear-gradient(125deg, #EBD8FF 0%, #F6D8F1 50%, #FDE2EE 100%)',
    deskBg: 'linear-gradient(135deg, #F1EAF7 0%, #F8EDF4 100%)',
    style: {
      presetId: 'lavender',
      backgroundType: 'gradient',
      solidColor: '#F3E8FF',
      gradientFrom: '#E8D5FF',
      gradientVia: '#F6D9F1',
      gradientTo: '#FDE2EE',
      gradientAngle: 120,
      pattern: 'dot',
      defaultTextColor: '#432B59',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'blackpink',
    name: 'Blackpink',
    tagline: 'Matte obsidian black & luminous pastel pink',
    category: 'dark',
    swatch: 'linear-gradient(135deg, #151218 0%, #2C1625 58%, #F48FB1 100%)',
    deskBg: 'linear-gradient(135deg, #1E1820 0%, #2B1D27 100%)',
    deskIsDark: true,
    style: {
      presetId: 'blackpink',
      backgroundType: 'gradient',
      solidColor: '#151217',
      gradientFrom: '#121014',
      gradientVia: '#22131E',
      gradientTo: '#3D1A32',
      gradientAngle: 135,
      pattern: 'stars',
      defaultTextColor: '#FAD4E6',
      defaultFontId: 'dancing',
      isDark: true,
    },
  },
  {
    id: 'buttercream',
    name: 'Buttercream Whimsy',
    tagline: 'Warm cream dot-grid · Hobonichi cozy',
    category: 'classic',
    swatch: '#FCF8F0',
    deskBg: '#F2ECE2',
    style: {
      presetId: 'buttercream',
      backgroundType: 'solid',
      solidColor: '#FCF8F0',
      gradientFrom: '#FCF8F0',
      gradientTo: '#F6EAD7',
      gradientAngle: 135,
      pattern: 'dot',
      defaultTextColor: '#3D2F27',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'peach-sorbet',
    name: 'Peach Sorbet',
    tagline: 'Soft pastel peach melting into warm butter',
    category: 'pastel',
    swatch: 'linear-gradient(135deg, #FFE4D6 0%, #FFF0E0 55%, #FFF8E7 100%)',
    deskBg: 'linear-gradient(135deg, #F7ECE6 0%, #F7F2E9 100%)',
    style: {
      presetId: 'peach-sorbet',
      backgroundType: 'gradient',
      solidColor: '#FFEDE3',
      gradientFrom: '#FFE2D1',
      gradientVia: '#FFF0E1',
      gradientTo: '#FFF8E8',
      gradientAngle: 135,
      pattern: 'dot',
      defaultTextColor: '#523429',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'matcha-milk',
    name: 'Matcha Milk',
    tagline: 'Pastel sage green & creamy oat milk',
    category: 'pastel',
    swatch: 'linear-gradient(135deg, #E2F1DE 0%, #F1F7EA 55%, #FAF8EE 100%)',
    deskBg: 'linear-gradient(135deg, #EBF2E8 0%, #F3F3EC 100%)',
    style: {
      presetId: 'matcha-milk',
      backgroundType: 'gradient',
      solidColor: '#ECF4E8',
      gradientFrom: '#DFEFDA',
      gradientVia: '#EFF6E9',
      gradientTo: '#FAF8EE',
      gradientAngle: 135,
      pattern: 'grid',
      defaultTextColor: '#2E4332',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'berry-milkshake',
    name: 'Strawberry Milk',
    tagline: 'Sweet pastel pink, cream & baby blue hint',
    category: 'pastel',
    swatch: 'linear-gradient(135deg, #FFDCE8 0%, #FFF0F5 52%, #E3F2FF 100%)',
    deskBg: 'linear-gradient(135deg, #F6E9EE 0%, #ECF2F7 100%)',
    style: {
      presetId: 'berry-milkshake',
      backgroundType: 'gradient',
      solidColor: '#FFE8F0',
      gradientFrom: '#FFDCE9',
      gradientVia: '#FFF0F6',
      gradientTo: '#E4F1FF',
      gradientAngle: 130,
      pattern: 'watercolor',
      defaultTextColor: '#4E3045',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'film35mm',
    name: '35mm Analog Film',
    tagline: 'Tactile warm stone grid · SCRL editorial',
    category: 'classic',
    swatch: '#F2EFE9',
    deskBg: '#E8E4DC',
    style: {
      presetId: 'film35mm',
      backgroundType: 'solid',
      solidColor: '#F2EFE9',
      gradientFrom: '#F2EFE9',
      gradientTo: '#E7E1D6',
      gradientAngle: 145,
      pattern: 'grid',
      defaultTextColor: '#1F1E1C',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'parisian',
    name: 'Café Notebook',
    tagline: 'Classic ruled ivory · espresso-plum ink',
    category: 'classic',
    swatch: '#FAF2E6',
    deskBg: '#EFE7DC',
    style: {
      presetId: 'parisian',
      backgroundType: 'solid',
      solidColor: '#FAF2E6',
      gradientFrom: '#FAF2E6',
      gradientTo: '#F3E3D2',
      gradientAngle: 160,
      pattern: 'lined',
      defaultTextColor: '#4A252E',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'minimal',
    name: 'Minimal Editorial',
    tagline: 'Gallery white · clean & gender-neutral',
    category: 'classic',
    swatch: '#F8F9FA',
    deskBg: '#ECEFF2',
    style: {
      presetId: 'minimal',
      backgroundType: 'solid',
      solidColor: '#F8F9FA',
      gradientFrom: '#FFFFFF',
      gradientTo: '#F1F5F9',
      gradientAngle: 180,
      pattern: 'none',
      defaultTextColor: '#1E242B',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'studio-slate',
    name: 'Studio Drafting',
    tagline: 'Crisp steel-gray architectural grid · sleek & neutral',
    category: 'classic',
    swatch: 'linear-gradient(145deg, #F2F5F9 0%, #E2E9F2 100%)',
    deskBg: '#E6EBF1',
    style: {
      presetId: 'studio-slate',
      backgroundType: 'gradient',
      solidColor: '#EDF1F7',
      gradientFrom: '#F3F6FA',
      gradientVia: '#EAEFF6',
      gradientTo: '#E1E8F2',
      gradientAngle: 145,
      pattern: 'grid',
      defaultTextColor: '#1C2A3B',
      defaultFontId: 'dancing',
      isDark: false,
    },
  },
  {
    id: 'nordic-pine',
    name: 'Nordic Pine',
    tagline: 'Deep architectural forest charcoal · calm field journal',
    category: 'dark',
    swatch: 'linear-gradient(140deg, #192320 0%, #24332E 58%, #30423B 100%)',
    deskBg: 'linear-gradient(140deg, #161F1C 0%, #22302B 100%)',
    deskIsDark: true,
    style: {
      presetId: 'nordic-pine',
      backgroundType: 'gradient',
      solidColor: '#1D2824',
      gradientFrom: '#17211E',
      gradientVia: '#212F2A',
      gradientTo: '#2A3B35',
      gradientAngle: 140,
      pattern: 'grid',
      defaultTextColor: '#E7EFEA',
      defaultFontId: 'dancing',
      isDark: true,
    },
  },
  {
    id: 'midnight',
    name: 'Midnight Ink',
    tagline: 'Starlit navy-charcoal · cozy late-night',
    category: 'dark',
    swatch: 'linear-gradient(135deg, #161C2B 0%, #242B42 100%)',
    deskBg: 'linear-gradient(135deg, #141925 0%, #1F2538 100%)',
    deskIsDark: true,
    style: {
      presetId: 'midnight',
      backgroundType: 'gradient',
      solidColor: '#181E2B',
      gradientFrom: '#141926',
      gradientVia: '#1B2236',
      gradientTo: '#272940',
      gradientAngle: 140,
      pattern: 'stars',
      defaultTextColor: '#EFE9DC',
      defaultFontId: 'dancing',
      isDark: true,
    },
  },
];

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: 'pastel-pink',
    name: 'Blush Ribbon',
    tagline: 'Soft pastel pink cloth with pearl ribbon',
    background: 'linear-gradient(145deg, #FBDCE7 0%, #F8C9DB 52%, #F4B9D1 100%)',
    spineColor: '#E8A5C0',
    accentColor: '#9E5470',
    textColor: '#5B2D40',
    motif: 'ribbon',
    deskBg: 'linear-gradient(145deg, #FCE4ED 0%, #FAD6E4 52%, #F7C8DB 100%)',
  },
  {
    id: 'sky-clouds',
    name: 'Cloud Nine',
    tagline: 'Dreamy sky blue cover with soft drifting clouds',
    background: 'linear-gradient(165deg, #AED9FC 0%, #CEE9FF 55%, #EAF6FF 100%)',
    spineColor: '#8EC5F5',
    accentColor: '#3B6A94',
    textColor: '#1F3F5E',
    motif: 'clouds',
    deskBg: 'linear-gradient(165deg, #C3E3FE 0%, #DCF0FF 55%, #EFF8FF 100%)',
  },
  {
    id: 'botanical-linen',
    name: 'Botanical Linen',
    tagline: 'Cream watercolor cloth with pressed leaf motif',
    background: 'linear-gradient(135deg, #FDF2F4 0%, #EDF6EE 52%, #FCF4DF 100%)',
    spineColor: '#DCE5D7',
    accentColor: '#4F6E57',
    textColor: '#2D4033',
    motif: 'botanical',
    deskBg: 'linear-gradient(135deg, #F9EAEE 0%, #E7F3E9 52%, #FBF1D7 100%)',
  },
  {
    id: 'sunset-linen',
    name: 'Golden Sunset',
    tagline: 'Warm apricot-to-rose twilight hardcover',
    background: 'linear-gradient(155deg, #FFD3B5 0%, #F7B8D4 54%, #CDBDF5 100%)',
    spineColor: '#E59BB9',
    accentColor: '#6D3C5C',
    textColor: '#48243C',
    motif: 'sunset',
    deskBg: 'linear-gradient(155deg, #FFDFC7 0%, #FAD0E2 54%, #DFD4FA 100%)',
  },
  {
    id: 'lavender-velvet',
    name: 'Lavender Pink',
    tagline: 'Soft lilac-to-pink pastel velvet journal',
    background: 'linear-gradient(135deg, #E1C8FC 0%, #F1CBEB 52%, #FBD6E6 100%)',
    spineColor: '#CCAEE8',
    accentColor: '#6A4485',
    textColor: '#41255A',
    motif: 'stars',
    deskBg: 'linear-gradient(135deg, #EAD8FE 0%, #F5D9F1 52%, #FDE2EE 100%)',
  },
  {
    id: 'blackpink-edition',
    name: 'Blackpink Edition',
    tagline: 'Matte black textured cover with pastel pink foil',
    background: 'linear-gradient(145deg, #18141B 0%, #271722 60%, #3E1D33 100%)',
    spineColor: '#0E0B10',
    accentColor: '#F5A3C7',
    textColor: '#FAD4E6',
    motif: 'blackpink',
    deskBg: 'linear-gradient(145deg, #141017 0%, #261522 55%, #441E38 100%)',
  },
  {
    id: 'minimal-linen',
    name: 'Minimal Linen',
    tagline: 'Clean light oat-stone cloth — calm & neutral',
    background: 'linear-gradient(145deg, #F6F4EF 0%, #ECE8DF 55%, #E3DDD2 100%)',
    spineColor: '#D4CCC0',
    accentColor: '#57534E',
    textColor: '#262422',
    motif: 'minimal',
    deskBg: 'linear-gradient(145deg, #F4F2ED 0%, #EAE6DE 55%, #E1DCD2 100%)',
  },
  {
    id: 'minimal-slate',
    name: 'Minimal Slate',
    tagline: 'Clean dark gallery slate cloth — neutral for friends',
    background: 'linear-gradient(145deg, #404854 0%, #2F3640 55%, #232830 100%)',
    spineColor: '#1B2027',
    accentColor: '#CBD5E1',
    textColor: '#F1F5F9',
    motif: 'minimal',
    deskBg: 'linear-gradient(145deg, #4C5563 0%, #373F4B 55%, #282E37 100%)',
  },
];

export const GRADIENT_SWATCHES = [
  { name: 'Cotton Pink', from: '#FCDCE8', to: '#FFF5F8', angle: 135, isDark: false, ink: '#5B3144' },
  { name: 'Sky Dream', from: '#C8E6FF', to: '#F2F9FF', angle: 165, isDark: false, ink: '#24405C' },
  { name: 'Sunset Glow', from: '#FFE0C4', to: '#E6D8FA', angle: 150, isDark: false, ink: '#4A2B3F' },
  { name: 'Lilac Rose', from: '#E8D5FF', to: '#FDE0EC', angle: 125, isDark: false, ink: '#432B59' },
  { name: 'Matcha Oat', from: '#E2F2DD', to: '#FAF8EC', angle: 135, isDark: false, ink: '#2E4332' },
  { name: 'Peach Milk', from: '#FFE4D6', to: '#FFF7E8', angle: 135, isDark: false, ink: '#523429' },
  { name: 'Rose Noir', from: '#161118', to: '#4A1936', angle: 135, isDark: true, ink: '#FAD4E6' },
  { name: 'Starlight', from: '#161C2C', to: '#292F4B', angle: 145, isDark: true, ink: '#EFE9DC' },
];

export const TEXT_COLOR_SWATCHES = [
  '#2E2927', // Soft Espresso
  '#5B3144', // Dusty Rose Plum
  '#2F4236', // Forest Sage
  '#24405C', // Deep Sky Navy
  '#432B59', // Soft Plum Violet
  '#8B5CF6', // Pastel Violet
  '#D87A9E', // Soft Pastel Rose
  '#E88CAE', // Blush Pink
  '#C96B84', // Dusty Berry
  '#C87D55', // Warm Terracotta
  '#A67C52', // Caramel Ink
  '#3B7A75', // Muted Teal
  '#4A6FA5', // Slate Periwinkle
  '#64748B', // Soft Slate
  '#FAD4E6', // Pastel Pink (for dark pages)
  '#F5EFE6', // Warm Cream (for dark pages)
];

export const HIGHLIGHT_SWATCHES = [
  { name: 'None', value: '' },
  { name: 'Pastel Pink', value: 'rgba(250, 206, 224, 0.45)' },
  { name: 'Pastel Blue', value: 'rgba(196, 228, 255, 0.45)' },
  { name: 'Butter', value: 'rgba(253, 236, 172, 0.48)' },
  { name: 'Mint', value: 'rgba(193, 240, 214, 0.45)' },
  { name: 'Lilac', value: 'rgba(227, 204, 255, 0.45)' },
  { name: 'Sheer', value: 'rgba(255, 255, 255, 0.16)' },
];

export const FILM_FRAME_OPTIONS: Array<{
  id: FilmFrameStyle;
  name: string;
  category: 'light' | 'film';
}> = [
  // Light, White, Pastel & Harmonized Borders (Prioritized!)
  { id: 'white-gallery', name: 'Crisp White', category: 'light' },
  { id: 'page-match-frame', name: 'Match Page', category: 'light' },
  { id: 'theme-match-frame', name: 'Match Cover', category: 'light' },
  { id: 'polaroid', name: 'Cream Polaroid', category: 'light' },
  { id: 'film-white-35mm', name: 'White 35mm Film', category: 'light' },
  { id: 'pastel-pink-frame', name: 'Pastel Blush', category: 'light' },
  { id: 'pastel-blue-frame', name: 'Pastel Sky', category: 'light' },
  { id: 'pastel-green-frame', name: 'Pastel Mint', category: 'light' },
  { id: 'pastel-lilac-frame', name: 'Pastel Lilac', category: 'light' },
  { id: 'matte', name: 'Soft Rounded', category: 'light' },
  { id: 'clean', name: 'Borderless', category: 'light' },
  // Classic Dark Analog Film Borders
  { id: 'film-35mm-horizontal', name: 'Black 35mm', category: 'film' },
  { id: 'film-35mm-strip', name: 'Film Strip', category: 'film' },
  { id: 'film-vertical-gate', name: 'Vertical Gate', category: 'film' },
  { id: 'film-120-square', name: '120 Medium', category: 'film' },
  { id: 'film-darkroom-negative', name: 'Darkroom Scan', category: 'film' },
];

export function getPreset(presetId: ThemePresetId): ThemePreset {
  return THEME_PRESETS.find((t) => t.id === presetId) || THEME_PRESETS[0];
}

export function getPresetStyle(presetId: ThemePresetId): PageStyle {
  return { ...getPreset(presetId).style };
}

export function getCoverPreset(coverId: CoverPresetId): CoverPreset {
  return COVER_PRESETS.find((c) => c.id === coverId) || COVER_PRESETS[0];
}

export function buildPageBackgroundCss(style: PageStyle): string {
  if (style.backgroundType === 'gradient') {
    if (style.gradientVia) {
      return `linear-gradient(${style.gradientAngle}deg, ${style.gradientFrom} 0%, ${style.gradientVia} 52%, ${style.gradientTo} 100%)`;
    }
    return `linear-gradient(${style.gradientAngle}deg, ${style.gradientFrom} 0%, ${style.gradientTo} 100%)`;
  }
  return style.solidColor;
}

export function buildHarmonizedDeskBackground(style: PageStyle): { bg: string; isDark: boolean } {
  if (style.isDark) {
    return {
      bg: `linear-gradient(145deg, ${style.gradientFrom || '#17141C'} 0%, ${
        style.gradientTo || '#241B29'
      } 100%)`,
      isDark: true,
    };
  }
  const preset = THEME_PRESETS.find((t) => t.id === style.presetId);
  if (style.backgroundType === 'preset' || (preset && style.gradientFrom === preset.style.gradientFrom && style.gradientTo === preset.style.gradientTo && style.solidColor === preset.style.solidColor)) {
    return { bg: preset ? preset.deskBg : '#F2ECE4', isDark: Boolean(preset?.deskIsDark) };
  }
  if (style.backgroundType === 'gradient') {
    return {
      bg: `linear-gradient(${style.gradientAngle}deg, color-mix(in srgb, ${style.gradientFrom} 55%, #f7f5f3), color-mix(in srgb, ${style.gradientTo} 55%, #f7f5f3))`,
      isDark: false,
    };
  }
  return {
    bg: `color-mix(in srgb, ${style.solidColor} 60%, #edeae6)`,
    isDark: false,
  };
}
