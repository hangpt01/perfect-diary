import { domToJpeg } from 'modern-screenshot';
import { jsPDF } from 'jspdf';

export interface CapturedPageImage {
  dataUrl: string;
  widthPt: number;
  heightPt: number;
}

/**
 * Waits for webfonts and all <img> tags inside `element` to finish loading/decoding,
 * then captures a sharp high-DPI JPEG data URL.
 */
export async function captureElementToJpeg(
  element: HTMLElement,
  opts: { scale?: number; quality?: number } = {}
): Promise<CapturedPageImage> {
  const { scale = 2.5, quality = 0.93 } = opts;

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) =>
      img.complete
        ? img.decode?.().catch(() => {})
        : new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
          })
    )
  );

  // One extra frame so decoded bitmaps paint cleanly
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const rect = element.getBoundingClientRect();
  const widthPx = Math.max(1, Math.round(rect.width));
  const heightPx = Math.max(1, Math.round(rect.height));

  const dataUrl = await domToJpeg(element, {
    scale,
    quality,
    features: {
      removeControlCharacter: true,
    },
  });

  return {
    dataUrl,
    widthPt: Math.round(widthPx * 0.75),
    heightPt: Math.round(heightPx * 0.75),
  };
}

/**
 * Stitches one or more captured page images (Cover + Diary Spreads) into a single crisp PDF.
 */
export function buildMultiPagePdfBlob(pages: CapturedPageImage[]): Blob {
  if (pages.length === 0) {
    throw new Error('No pages to include in PDF');
  }
  const first = pages[0];
  const pdf = new jsPDF({
    orientation: first.widthPt >= first.heightPt ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [first.widthPt, first.heightPt],
    compress: true,
  });

  pages.forEach((p, idx) => {
    if (idx > 0) {
      pdf.addPage([p.widthPt, p.heightPt], p.widthPt >= p.heightPt ? 'landscape' : 'portrait');
    }
    pdf.addImage(p.dataUrl, 'JPEG', 0, 0, p.widthPt, p.heightPt, undefined, 'MEDIUM');
  });

  return pdf.output('blob');
}

export async function renderSpreadToPdfBlob(element: HTMLElement): Promise<Blob> {
  const captured = await captureElementToJpeg(element, { scale: 3, quality: 0.94 });
  return buildMultiPagePdfBlob([captured]);
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
