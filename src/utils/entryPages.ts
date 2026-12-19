import type { DiaryEntry, DiaryPage, PageStyle, SavedTextDefaults, TextBlock } from '../types/diary';

/**
 * Ensures any entry (including older 1-page entries) always has a populated `pages` array,
 * and keeps top-level `style` and `blocks` synced with `pages[0]` for backward compatibility.
 */
export function normalizeEntryPages(entry: DiaryEntry): DiaryEntry & { pages: DiaryPage[] } {
  const pages: DiaryPage[] =
    entry.pages && entry.pages.length > 0
      ? entry.pages
      : [
          {
            id: 'page-1',
            style: entry.style,
            blocks: entry.blocks || [],
          },
        ];

  return {
    ...entry,
    pages,
    style: pages[0].style,
    blocks: pages[0].blocks,
  };
}

export function createExtraPage(
  baseStyle: PageStyle,
  defaultFontId: string,
  rememberedText?: SavedTextDefaults
): DiaryPage {
  const chosenFont = rememberedText?.fontId || defaultFontId || 'dancing';
  const style: PageStyle = {
    ...baseStyle,
    defaultFontId: chosenFont,
  };
  const initialText: TextBlock = {
    id: `text-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'text',
    x: 5,
    y: 7,
    width: 42,
    height: 76,
    rotation: 0,
    zIndex: 2,
    content: '',
    fontId: chosenFont,
    fontSize: rememberedText?.fontSize || 22,
    color: style.defaultTextColor,
    align: rememberedText?.align || 'left',
    bold: rememberedText?.bold,
    italic: rememberedText?.italic,
    highlightColor: rememberedText?.highlightColor,
  };
  return {
    id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    style,
    blocks: [initialText],
  };
}

export function countEntryPhotos(entry: DiaryEntry): number {
  if (entry.pages && entry.pages.length > 0) {
    return entry.pages.reduce(
      (sum, p) => sum + p.blocks.filter((b) => b.type === 'photo').length,
      0
    );
  }
  return (entry.blocks || []).filter((b) => b.type === 'photo').length;
}
