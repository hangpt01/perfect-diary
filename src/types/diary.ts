export type MoodId = 'really-sad' | 'little-sad' | 'little-happy' | 'really-happy';

export type TransitionMode = 'page-turn' | 'scrl-slide';

export type PaperPattern = 'none' | 'dot' | 'grid' | 'lined' | 'watercolor' | 'stars' | 'clouds';

export type FilmFrameStyle =
  | 'white-gallery'
  | 'page-match-frame'
  | 'polaroid'
  | 'film-white-35mm'
  | 'pastel-pink-frame'
  | 'pastel-blue-frame'
  | 'pastel-green-frame'
  | 'pastel-lilac-frame'
  | 'theme-match-frame'
  | 'matte'
  | 'clean'
  | 'film-35mm-horizontal'
  | 'film-35mm-strip'
  | 'film-120-square'
  | 'film-vertical-gate'
  | 'film-darkroom-negative';

export type ThemePresetId =
  | 'buttercream'
  | 'botanical'
  | 'sky-clouds'
  | 'sunset'
  | 'pastel-pink'
  | 'pastel-blue'
  | 'pastel-green'
  | 'lavender'
  | 'blackpink'
  | 'peach-sorbet'
  | 'matcha-milk'
  | 'berry-milkshake'
  | 'film35mm'
  | 'parisian'
  | 'minimal'
  | 'studio-slate'
  | 'nordic-pine'
  | 'midnight';

export type CoverPresetId =
  | 'pastel-pink'
  | 'sky-clouds'
  | 'botanical-linen'
  | 'lavender-velvet'
  | 'sunset-linen'
  | 'blackpink-edition'
  | 'minimal-linen'
  | 'minimal-slate';

export interface SavedTextDefaults {
  fontId: string;
  fontSize: number;
  color?: string;
  align: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
  highlightColor?: string;
}

export interface PageStyle {
  presetId: ThemePresetId;
  backgroundType: 'preset' | 'solid' | 'gradient';
  solidColor: string;
  gradientFrom: string;
  gradientVia?: string;
  gradientTo: string;
  gradientAngle: number;
  pattern: PaperPattern;
  defaultTextColor: string;
  defaultFontId: string;
  isDark: boolean;
}

export interface BaseBlock {
  id: string;
  type: 'text' | 'photo' | 'icon';
  x: number; // percentage 0..100 of spread width
  y: number; // percentage 0..100 of spread height
  width: number; // percentage of spread width
  height: number; // percentage of spread height
  rotation: number; // degrees
  zIndex: number;
}

export interface TextBlock extends BaseBlock {
  type: 'text';
  content: string;
  fontId: string;
  fontSize: number; // px
  color: string;
  highlightColor?: string;
  align: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
}

export interface PhotoCropRect {
  x: number; // 0..100 (% from left of original image)
  y: number; // 0..100 (% from top of original image)
  width: number; // 5..100 (% of original image width)
  height: number; // 5..100 (% of original image height)
}

export interface PhotoBlock extends BaseBlock {
  type: 'photo';
  filename: string; // stored in entries/<date>/media/<filename>
  frame: FilmFrameStyle;
  caption: string;
  showCaption: boolean;
  filmNumber?: string; // e.g. "23A"
  naturalAspect?: number; // naturalWidth / naturalHeight to preserve original shape
  crop?: PhotoCropRect; // Non-destructive interactive crop box (any ratio!)
  borderThickness?: number; // 4..28 px border padding thickness (default 12)
  imageFit?: 'contain' | 'cover'; // default 'contain' = never crops!
  zoom?: number; // 1..2.5 when framing/cropping
  focusX?: number; // 0..100 horizontal crop focus (%)
  focusY?: number; // 0..100 vertical crop focus (%)
}

export interface IconBlock extends BaseBlock {
  type: 'icon';
  iconId: string;
  color: string;
  opacity: number;
}

export type CanvasBlock = TextBlock | PhotoBlock | IconBlock;

export interface VoiceRecording {
  id: string;
  filename: string;
  createdAt: string;
  durationSec: number;
  label: string;
}

export interface DiaryPage {
  id: string;
  style: PageStyle;
  blocks: CanvasBlock[];
}

export interface DiaryEntry {
  date: string; // YYYY-MM-DD
  title: string;
  mood: MoodId | null;
  style: PageStyle; // Mirrors pages[0].style for backward compatibility
  blocks: CanvasBlock[]; // Mirrors pages[0].blocks for backward compatibility
  pages?: DiaryPage[]; // Supports 1, 2, 3+ pages on the same date!
  recordings: VoiceRecording[];
  createdAt: string;
  updatedAt: string;
}

export interface DiaryEntrySummary {
  date: string;
  title: string;
  mood: MoodId | null;
  updatedAt: string;
  photoCount: number;
  pageCount?: number;
  recordingCount: number;
  presetId: ThemePresetId;
}

export interface AppSettings {
  primaryDir: string;
  mirrorDir: string; // e.g. Google Drive for Desktop synced folder
  transitionMode: TransitionMode;
  defaultPresetId: ThemePresetId;
  defaultFontId: string;
  favoritePresets: ThemePresetId[];
  coverPresetId: CoverPresetId;
  coverTitle: string;
  coverSubtitle: string;
  lastTextStyle?: SavedTextDefaults;
  saveVoiceAudioByDefault: boolean;
  lockEnabled: boolean;
  encryptFiles: boolean;
  autoLockMinutes: number;
  aiProvider: 'none' | 'gemini' | 'whisper-local';
  geminiApiKeyConfigured?: boolean;
  whisperUrl: string;
}

export interface LockStatus {
  lockEnabled: boolean;
  encryptFiles: boolean;
  unlocked: boolean;
}
