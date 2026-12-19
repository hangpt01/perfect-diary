import { domToJpeg } from 'modern-screenshot';
import { jsPDF } from 'jspdf';

/**
 * Captures the open notebook spread DOM node at crisp 3x Super-Retina resolution (~3480px wide)
 * so calligraphy text and full-resolution photos stay sharp even when zooming in on iPhone/iPad,
 * while high-quality JPEG encoding (0.94) keeps each PDF light (~1.5–2.5 MB).
 */
export async function renderSpreadToPdfBlob(element: HTMLElement): Promise<Blob> {
  // Wait for webfonts & full-resolution images to finish decoding before capture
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

  const rect = element.getBoundingClientRect();
  const widthPx = Math.max(1, Math.round(rect.width));
  const heightPx = Math.max(1, Math.round(rect.height));

  const dataUrl = await domToJpeg(element, {
    scale: 3,
    quality: 0.94,
    features: {
      removeControlCharacter: true,
    },
  });

  // Match exact spread dimensions in PDF points (1px ≈ 0.75pt) with zero awkward cropping
  const widthPt = Math.round(widthPx * 0.75);
  const heightPt = Math.round(heightPx * 0.75);

  const pdf = new jsPDF({
    orientation: widthPt >= heightPt ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [widthPt, heightPt],
    compress: true,
  });

  pdf.addImage(dataUrl, 'JPEG', 0, 0, widthPt, heightPt, undefined, 'MEDIUM');
  return pdf.output('blob');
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
