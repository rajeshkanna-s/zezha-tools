import {
  PDFDocument,
  PDFFont,
  PDFPage,
  StandardFonts,
  degrees,
  rgb,
  PDFTextField,
  PDFCheckBox,
  PDFDropdown,
  PDFRadioGroup,
} from 'pdf-lib';
import type {
  DetectedFormField,
  DetectedTextBlock,
  EditAnnotation,
  EditorPage,
  FontFamilyKey,
} from './types';

function hexToRgb01(hex: string) {
  const clean = (hex || '#000000').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return rgb(0, 0, 0);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/**
 * Standard PDF Type-1 fonts use WinAnsi encoding. Sanitize non-WinAnsi characters
 * gracefully so exporting user text containing smart punctuation or symbols never throws.
 */
function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/\u2018|\u2019/g, "'")
    .replace(/\u201C|\u201D/g, '"')
    .replace(/\u2013/g, '-')
    .replace(/\u2014/g, '--')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u20B9/g, 'Rs.')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
}

/** Normalize any image data URL (PNG/JPG/WebP/SVG) into reliable PNG bytes for pdf-lib. */
async function dataUrlToPngBytes(dataUrl: string): Promise<{ bytes: Uint8Array; isJpg: boolean }> {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    const b64 = dataUrl.split(',')[1] || '';
    return { bytes: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), isJpg: true };
  }
  if (dataUrl.startsWith('data:image/png')) {
    const b64 = dataUrl.split(',')[1] || '';
    return { bytes: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), isJpg: false };
  }
  // Convert WebP / GIF / SVG / BMP via offscreen canvas to lossless PNG
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to decode embedded image'));
    el.src = dataUrl;
  });
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, img.naturalWidth);
  cv.height = Math.max(1, img.naturalHeight);
  cv.getContext('2d')!.drawImage(img, 0, 0);
  const pngUrl = cv.toDataURL('image/png');
  const b64 = pngUrl.split(',')[1] || '';
  return { bytes: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), isJpg: false };
}

/** Word-wrap multiline text cleanly within maxWidthPt. */
function wrapLines(text: string, font: PDFFont, fontSize: number, maxWidthPt: number): string[] {
  const safe = sanitizeWinAnsi(text);
  const rawLines = safe.split(/\r?\n/);
  const out: string[] = [];
  const limit = Math.max(20, maxWidthPt);

  for (const para of rawLines) {
    if (!para) {
      out.push('');
      continue;
    }
    const words = para.split(' ');
    let cur = '';
    for (const word of words) {
      const candidate = cur ? `${cur} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= limit) {
        cur = candidate;
      } else {
        if (cur) out.push(cur);
        cur = word;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

/** Detect native AcroForm fields in a PDF for live filling inside the editor. */
export async function detectPdfFormFields(pdfBytes: Uint8Array): Promise<DetectedFormField[]> {
  try {
    const doc = await PDFDocument.load(pdfBytes.slice(0), { ignoreEncryption: true });
    const form = doc.getForm();
    const fields = form.getFields();
    const out: DetectedFormField[] = [];
    for (const f of fields) {
      const name = f.getName();
      if (f instanceof PDFTextField) {
        out.push({ name, kind: 'text', value: f.getText() || '' });
      } else if (f instanceof PDFCheckBox) {
        out.push({ name, kind: 'checkbox', value: f.isChecked() });
      } else if (f instanceof PDFDropdown) {
        out.push({ name, kind: 'dropdown', value: f.getSelected()[0] || '', options: f.getOptions() });
      } else if (f instanceof PDFRadioGroup) {
        out.push({ name, kind: 'radio', value: f.getSelected() || '', options: f.getOptions() });
      }
    }
    return out;
  } catch {
    return [];
  }
}

export interface ExportPdfOptions {
  sourceBytes: Uint8Array | null;
  pages: EditorPage[];
  annotations: EditAnnotation[];
  formFields: DetectedFormField[];
  ocrBlocksByPage?: Record<string, DetectedTextBlock[]>;
  flattenForms: boolean;
  includeNotes: boolean;
  stripMetadata: boolean;
}

export async function exportEditedPdf(opts: ExportPdfOptions): Promise<Uint8Array> {
  const {
    sourceBytes,
    pages,
    annotations,
    formFields,
    ocrBlocksByPage,
    flattenForms,
    includeNotes,
    stripMetadata,
  } = opts;

  let srcDoc: PDFDocument | null = null;
  if (sourceBytes) {
    srcDoc = await PDFDocument.load(sourceBytes.slice(0), { ignoreEncryption: true });
    // Apply filled native AcroForm values before copying/flattening
    if (formFields.length > 0) {
      try {
        const form = srcDoc.getForm();
        for (const field of formFields) {
          try {
            if (field.kind === 'text') {
              form.getTextField(field.name).setText(sanitizeWinAnsi(String(field.value || '')));
            } else if (field.kind === 'checkbox') {
              const cb = form.getCheckBox(field.name);
              if (field.value) cb.check();
              else cb.uncheck();
            } else if (field.kind === 'dropdown' && typeof field.value === 'string' && field.value) {
              form.getDropdown(field.name).select(field.value);
            } else if (field.kind === 'radio' && typeof field.value === 'string' && field.value) {
              form.getRadioGroup(field.name).select(field.value);
            }
          } catch {
            // Skip individual field if read-only or incompatible
          }
        }
        if (flattenForms) {
          form.flatten();
        }
      } catch {
        // Ignore if document has no form
      }
    }
  }

  // If the page list matches the source PDF 1:1 with no reordering/additions/deletions and no rotations
  // and forms aren't flattened, edit srcDoc in-place so live AcroForm widgets are preserved.
  const anyRotated = pages.some((ep, idx) => {
    if (ep.extraRotation !== 0) return true;
    if (srcDoc && ep.sourceIndex !== null) {
      const origRot = ((srcDoc.getPages()[ep.sourceIndex]?.getRotation().angle ?? 0) % 360 + 360) % 360;
      const hasWork =
        annotations.some((a) => !a.hidden && a.pageUid === ep.uid) ||
        Boolean(ocrBlocksByPage?.[ep.uid]?.length);
      if (origRot !== 0 && hasWork) return true;
    }
    return idx < 0;
  });

  const canEditInPlace =
    srcDoc !== null &&
    !anyRotated &&
    pages.length === srcDoc.getPageCount() &&
    pages.every((p, idx) => p.sourceIndex === idx);

  let outDoc: PDFDocument;
  const pageMap = new Map<string, PDFPage>();

  if (canEditInPlace && srcDoc) {
    outDoc = srcDoc;
    const existing = outDoc.getPages();
    pages.forEach((ep, idx) => {
      pageMap.set(ep.uid, existing[idx]);
    });
  } else {
    outDoc = await PDFDocument.create();
    for (const ep of pages) {
      let page: PDFPage;
      if (ep.sourceIndex !== null && srcDoc) {
        const srcPage = srcDoc.getPages()[ep.sourceIndex];
        const origRot = ((srcPage.getRotation().angle % 360) + 360) % 360;
        const totalRot = (origRot + ep.extraRotation) % 360;
        const hasAnns =
          annotations.some((a) => !a.hidden && a.pageUid === ep.uid) ||
          Boolean(ocrBlocksByPage?.[ep.uid]?.length);

        if (totalRot !== 0 && hasAnns) {
          // Bake rotation into an upright page so all annotations align pixel-exactly
          const embedded = await outDoc.embedPage(srcPage);
          const { width: ew, height: eh } = embedded;
          if (totalRot === 90) {
            page = outDoc.addPage([eh, ew]);
            page.drawPage(embedded, { x: 0, y: ew, rotate: degrees(-90) });
          } else if (totalRot === 180) {
            page = outDoc.addPage([ew, eh]);
            page.drawPage(embedded, { x: ew, y: eh, rotate: degrees(180) });
          } else {
            page = outDoc.addPage([eh, ew]);
            page.drawPage(embedded, { x: eh, y: 0, rotate: degrees(90) });
          }
        } else {
          const [copied] = await outDoc.copyPages(srcDoc, [ep.sourceIndex]);
          if (ep.extraRotation) {
            copied.setRotation(degrees(totalRot));
          }
          page = outDoc.addPage(copied);
        }
      } else {
        page = outDoc.addPage([ep.widthPt || 595.28, ep.heightPt || 841.89]);
      }
      pageMap.set(ep.uid, page);
    }
  }

  // Embed full Standard Font matrix lazily
  const fontCache = new Map<string, PDFFont>();
  const getFont = async (family: FontFamilyKey = 'Helvetica', bold = false, italic = false): Promise<PDFFont> => {
    const key = `${family}-${bold ? 'B' : ''}${italic ? 'I' : ''}`;
    const hit = fontCache.get(key);
    if (hit) return hit;

    let std = StandardFonts.Helvetica;
    if (family === 'Helvetica') {
      std = bold && italic
        ? StandardFonts.HelveticaBoldOblique
        : bold
        ? StandardFonts.HelveticaBold
        : italic
        ? StandardFonts.HelveticaOblique
        : StandardFonts.Helvetica;
    } else if (family === 'TimesRoman') {
      std = bold && italic
        ? StandardFonts.TimesRomanBoldItalic
        : bold
        ? StandardFonts.TimesRomanBold
        : italic
        ? StandardFonts.TimesRomanItalic
        : StandardFonts.TimesRoman;
    } else {
      std = bold && italic
        ? StandardFonts.CourierBoldOblique
        : bold
        ? StandardFonts.CourierBold
        : italic
        ? StandardFonts.CourierOblique
        : StandardFonts.Courier;
    }
    const embedded = await outDoc.embedFont(std);
    fontCache.set(key, embedded);
    return embedded;
  };

  // Embed image cache to avoid duplicating the same signature/logo across pages
  const imgCache = new Map<string, Awaited<ReturnType<PDFDocument['embedPng']>>>();
  const embedImageCached = async (dataUrl: string) => {
    const hit = imgCache.get(dataUrl);
    if (hit) return hit;
    const { bytes, isJpg } = await dataUrlToPngBytes(dataUrl);
    const embedded = isJpg ? await outDoc.embedJpg(bytes) : await outDoc.embedPng(bytes);
    imgCache.set(dataUrl, embedded);
    return embedded;
  };

  // Embed invisible searchable text layer for any OCR-scanned pages
  if (ocrBlocksByPage) {
    const ocrEntries = Object.entries(ocrBlocksByPage).filter(([, list]) => list && list.length > 0);
    if (ocrEntries.length > 0) {
      const ocrFont = await getFont('Helvetica', false, false);
      for (const [pageUid, blocks] of ocrEntries) {
        const page = pageMap.get(pageUid);
        if (!page) continue;
        const { width: pW, height: pH } = page.getSize();
        const pageRot = ((page.getRotation().angle % 360) + 360) % 360;
        const dispH = pageRot === 90 || pageRot === 270 ? pW : pH;
        for (const blk of blocks) {
          const clean = sanitizeWinAnsi(blk.text || '').trim();
          if (!clean) continue;
          const fs = Math.max(6, Math.min(72, blk.fontSize || 11));
          const ly = dispH - blk.y - fs * 0.88;
          if (ly >= 1 && ly <= dispH) {
            page.drawText(clean, {
              x: Math.max(0, blk.x),
              y: ly,
              size: fs,
              font: ocrFont,
              color: rgb(0, 0, 0),
              opacity: 0,
            });
          }
        }
      }
    }
  }

  // Track used AcroForm field names so newly built form fields are always uniquely named
  const usedFieldNames = new Set<string>();
  let createdFormFields = 0;
  try {
    outDoc.getForm().getFields().forEach((f) => usedFieldNames.add(f.getName()));
  } catch {
    // Document may not have an AcroForm yet
  }
  const allocateFieldName = (raw?: string, kind = 'field'): string => {
    const base = (raw || `${kind}_field`)
      .trim()
      .replace(/[^a-zA-Z0-9_.-]+/g, '_')
      .replace(/^_+|_+$/g, '') || `${kind}_field`;
    if (!usedFieldNames.has(base)) {
      usedFieldNames.add(base);
      return base;
    }
    let idx = 2;
    while (usedFieldNames.has(`${base}_${idx}`)) idx++;
    const unique = `${base}_${idx}`;
    usedFieldNames.add(unique);
    return unique;
  };

  for (const ann of annotations) {
    if (ann.hidden) continue;
    if (ann.type === 'note' && !includeNotes) continue;
    const page = pageMap.get(ann.pageUid);
    if (!page) continue;

    const { width: pW, height: pH } = page.getSize();
    const pageRot = ((page.getRotation().angle % 360) + 360) % 360;
    const dispW = pageRot === 90 || pageRot === 270 ? pH : pW;
    const dispH = pageRot === 90 || pageRot === 270 ? pW : pH;

    // Map displayed top-left point (dx, dy) to unrotated PDF bottom-left (x, y)
    const toPdfPt = (dx: number, dy: number): { x: number; y: number } => {
      if (pageRot === 90) {
        return { x: dy, y: dx };
      }
      if (pageRot === 180) {
        return { x: pW - dx, y: dy };
      }
      if (pageRot === 270) {
        return { x: pW - dy, y: pH - dx };
      }
      return { x: dx, y: pH - dy };
    };

    const op = ann.opacity ?? 1;
    // Standard unrotated rectangle bounds (and rotated fallback)
    const pdfX = ann.x;
    const pdfY = dispH - ann.y - ann.h;

    if (ann.type === 'whiteout') {
      const p1 = toPdfPt(ann.x, ann.y + ann.h);
      page.drawRectangle({
        x: pageRot === 0 ? pdfX : p1.x,
        y: pageRot === 0 ? pdfY : p1.y,
        width: ann.w,
        height: ann.h,
        color: hexToRgb01(ann.fillColor || '#ffffff'),
        opacity: op,
      });
    } else if (ann.type === 'redact') {
      page.drawRectangle({
        x: pdfX,
        y: pdfY,
        width: ann.w,
        height: ann.h,
        color: hexToRgb01(ann.fillColor || '#000000'),
        opacity: 1,
      });
      if (ann.text) {
        const font = await getFont('Helvetica', true, false);
        const fs = Math.max(7, Math.min(12, ann.h * 0.55));
        const label = sanitizeWinAnsi(ann.text);
        const tw = font.widthOfTextAtSize(label, fs);
        page.drawText(label, {
          x: pdfX + Math.max(3, (ann.w - tw) / 2),
          y: pdfY + (ann.h - fs) / 2 + 1,
          size: fs,
          font,
          color: rgb(1, 1, 1),
        });
      }
    } else if (ann.type === 'highlight') {
      page.drawRectangle({
        x: pdfX,
        y: pdfY,
        width: ann.w,
        height: ann.h,
        color: hexToRgb01(ann.color || '#fde047'),
        opacity: ann.opacity ?? 0.38,
      });
    } else if (ann.type === 'underline' || ann.type === 'strikeout') {
      const yLine = ann.type === 'underline' ? dispH - (ann.y + ann.h) : dispH - (ann.y + ann.h / 2);
      page.drawLine({
        start: { x: ann.x, y: yLine },
        end: { x: ann.x + ann.w, y: yLine },
        thickness: Math.max(1.2, ann.strokeWidth || 1.8),
        color: hexToRgb01(ann.color || (ann.type === 'strikeout' ? '#dc2626' : '#2563eb')),
        opacity: op,
      });
    } else if (ann.type === 'text' || ann.type === 'text-replace') {
      // For direct existing-text replacement, paint cover patch first
      if (ann.type === 'text-replace') {
        page.drawRectangle({
          x: Math.max(0, pdfX - 2),
          y: Math.max(0, pdfY - 2),
          width: ann.w + 4,
          height: ann.h + 4,
          color: hexToRgb01(ann.coverColor || '#ffffff'),
          opacity: 1,
        });
      } else if (ann.fillColor && ann.fillColor !== 'transparent') {
        page.drawRectangle({
          x: pdfX,
          y: pdfY,
          width: ann.w,
          height: ann.h,
          color: hexToRgb01(ann.fillColor),
          borderColor: ann.borderColor ? hexToRgb01(ann.borderColor) : undefined,
          borderWidth: ann.borderColor ? 1 : 0,
          opacity: op,
        });
      } else if (ann.borderColor) {
        page.drawRectangle({
          x: pdfX,
          y: pdfY,
          width: ann.w,
          height: ann.h,
          borderColor: hexToRgb01(ann.borderColor),
          borderWidth: 1,
          opacity: op,
        });
      }

      if (ann.text) {
        const font = await getFont(ann.fontFamily || 'Helvetica', Boolean(ann.bold), Boolean(ann.italic));
        const fs = ann.fontSize || 14;
        const padX = ann.type === 'text-replace' ? 0 : 4;
        const padY = ann.type === 'text-replace' ? 1 : 4;
        const lineH = fs * 1.25;
        const lines = wrapLines(ann.text, font, fs, Math.max(24, ann.w - padX * 2));
        const col = hexToRgb01(ann.color || '#0f172a');

        lines.forEach((line, li) => {
          const tw = font.widthOfTextAtSize(line, fs);
          let lx = pdfX + padX;
          if (ann.align === 'center') lx = pdfX + Math.max(padX, (ann.w - tw) / 2);
          else if (ann.align === 'right') lx = pdfX + Math.max(padX, ann.w - padX - tw);
          const ly = dispH - ann.y - padY - fs * 0.88 - li * lineH;
          if (ly >= 2) {
            page.drawText(line, {
              x: lx,
              y: ly,
              size: fs,
              font,
              color: col,
              opacity: op,
              rotate: ann.rotation ? degrees(-ann.rotation) : undefined,
            });
          }
        });
      }
    } else if (ann.type === 'draw' && ann.points && ann.points.length >= 2) {
      const col = hexToRgb01(ann.color || '#2563eb');
      const thick = Math.max(1, ann.strokeWidth || 2.5);
      for (let i = 1; i < ann.points.length; i++) {
        const a = toPdfPt(ann.points[i - 1].x, ann.points[i - 1].y);
        const b = toPdfPt(ann.points[i].x, ann.points[i].y);
        page.drawLine({
          start: a,
          end: b,
          thickness: thick,
          color: col,
          opacity: op,
        });
      }
    } else if (ann.type === 'shape') {
      const strokeCol = hexToRgb01(ann.color || '#dc2626');
      const sw = Math.max(1, ann.strokeWidth || 2);
      const hasFill = Boolean(ann.fillColor && ann.fillColor !== 'transparent');
      const fillCol = hasFill ? hexToRgb01(ann.fillColor!) : undefined;

      if (ann.shapeKind === 'ellipse') {
        page.drawEllipse({
          x: pdfX + ann.w / 2,
          y: pdfY + ann.h / 2,
          xScale: Math.max(1, ann.w / 2),
          yScale: Math.max(1, ann.h / 2),
          borderColor: strokeCol,
          borderWidth: sw,
          color: fillCol,
          opacity: hasFill ? op : undefined,
          borderOpacity: op,
        });
      } else if (ann.shapeKind === 'line' || ann.shapeKind === 'arrow') {
        const start = { x: pdfX, y: pdfY };
        const end = { x: pdfX + ann.w, y: pdfY + ann.h };
        page.drawLine({ start, end, thickness: sw, color: strokeCol, opacity: op });
        if (ann.shapeKind === 'arrow') {
          const ang = Math.atan2(end.y - start.y, end.x - start.x);
          const headLen = Math.max(9, sw * 4.5);
          const wing1 = {
            x: end.x - headLen * Math.cos(ang - Math.PI / 6),
            y: end.y - headLen * Math.sin(ang - Math.PI / 6),
          };
          const wing2 = {
            x: end.x - headLen * Math.cos(ang + Math.PI / 6),
            y: end.y - headLen * Math.sin(ang + Math.PI / 6),
          };
          page.drawLine({ start: end, end: wing1, thickness: sw, color: strokeCol, opacity: op });
          page.drawLine({ start: end, end: wing2, thickness: sw, color: strokeCol, opacity: op });
        }
      } else {
        page.drawRectangle({
          x: pdfX,
          y: pdfY,
          width: ann.w,
          height: ann.h,
          borderColor: strokeCol,
          borderWidth: sw,
          color: fillCol,
          opacity: hasFill ? op : undefined,
          borderOpacity: op,
        });
      }
    } else if (ann.type === 'stamp') {
      const col = hexToRgb01(ann.color || '#dc2626');
      const bgCol = ann.fillColor ? hexToRgb01(ann.fillColor) : undefined;
      const font = await getFont('Helvetica', true, false);
      const label = sanitizeWinAnsi((ann.text || 'APPROVED').toUpperCase());
      const fs = Math.max(10, Math.min(ann.fontSize || 18, ann.h * 0.48));
      const tw = font.widthOfTextAtSize(label, fs);

      page.drawRectangle({
        x: pdfX,
        y: pdfY,
        width: ann.w,
        height: ann.h,
        borderColor: col,
        borderWidth: 2.2,
        color: bgCol,
        opacity: bgCol ? Math.min(0.85, op * 0.75) : undefined,
        borderOpacity: op,
      });
      page.drawText(label, {
        x: pdfX + Math.max(4, (ann.w - tw) / 2),
        y: pdfY + (ann.stampSubtext ? ann.h * 0.45 : (ann.h - fs) / 2 + 2),
        size: fs,
        font,
        color: col,
        opacity: op,
      });
      if (ann.stampSubtext) {
        const subFont = await getFont('Helvetica', false, false);
        const sub = sanitizeWinAnsi(ann.stampSubtext);
        const subFs = Math.max(7, fs * 0.45);
        const subW = subFont.widthOfTextAtSize(sub, subFs);
        page.drawText(sub, {
          x: pdfX + Math.max(4, (ann.w - subW) / 2),
          y: pdfY + ann.h * 0.16,
          size: subFs,
          font: subFont,
          color: col,
          opacity: op * 0.9,
        });
      }
    } else if (ann.type === 'form-mark') {
      const col = hexToRgb01(ann.color || '#0f172a');
      const sw = Math.max(1.8, ann.strokeWidth || 2.2);
      if (ann.formMarkKind === 'check') {
        // Crisp vector checkmark
        page.drawLine({
          start: { x: pdfX + ann.w * 0.15, y: pdfY + ann.h * 0.48 },
          end: { x: pdfX + ann.w * 0.42, y: pdfY + ann.h * 0.18 },
          thickness: sw,
          color: col,
        });
        page.drawLine({
          start: { x: pdfX + ann.w * 0.42, y: pdfY + ann.h * 0.18 },
          end: { x: pdfX + ann.w * 0.88, y: pdfY + ann.h * 0.85 },
          thickness: sw,
          color: col,
        });
      } else if (ann.formMarkKind === 'cross') {
        page.drawLine({
          start: { x: pdfX + ann.w * 0.18, y: pdfY + ann.h * 0.18 },
          end: { x: pdfX + ann.w * 0.82, y: pdfY + ann.h * 0.82 },
          thickness: sw,
          color: col,
        });
        page.drawLine({
          start: { x: pdfX + ann.w * 0.82, y: pdfY + ann.h * 0.18 },
          end: { x: pdfX + ann.w * 0.18, y: pdfY + ann.h * 0.82 },
          thickness: sw,
          color: col,
        });
      } else if (ann.formMarkKind === 'dot') {
        page.drawEllipse({
          x: pdfX + ann.w / 2,
          y: pdfY + ann.h / 2,
          xScale: Math.max(2, ann.w * 0.34),
          yScale: Math.max(2, ann.h * 0.34),
          color: col,
        });
      } else {
        const font = await getFont('Helvetica', false, false);
        const fs = ann.fontSize || 11;
        page.drawText(sanitizeWinAnsi(ann.text || new Date().toISOString().slice(0, 10)), {
          x: pdfX,
          y: pdfY + Math.max(2, (ann.h - fs) / 2),
          size: fs,
          font,
          color: col,
        });
      }
    } else if ((ann.type === 'image' || ann.type === 'signature') && ann.imgData) {
      try {
        const img = await embedImageCached(ann.imgData);
        page.drawImage(img, {
          x: pdfX,
          y: pdfY,
          width: ann.w,
          height: ann.h,
          opacity: op,
          rotate: ann.rotation ? degrees(-ann.rotation) : undefined,
        });
      } catch {
        // Ignore corrupted image gracefully
      }
    } else if (ann.type === 'note' && includeNotes) {
      const noteText = sanitizeWinAnsi(ann.text || 'Note');
      const font = await getFont('Helvetica', false, false);
      const fs = 9;
      const boxW = Math.max(120, ann.w);
      const lines = wrapLines(noteText, font, fs, boxW - 12);
      const boxH = Math.max(36, lines.length * 12 + 14);
      const ny = Math.max(6, dispH - ann.y - boxH);
      page.drawRectangle({
        x: pdfX,
        y: ny,
        width: boxW,
        height: boxH,
        color: rgb(1, 0.98, 0.78),
        borderColor: rgb(0.92, 0.7, 0.03),
        borderWidth: 1,
      });
      lines.forEach((l, li) => {
        page.drawText(l, { x: pdfX + 6, y: ny + boxH - 14 - li * 12, size: fs, font, color: rgb(0.25, 0.2, 0.05) });
      });
    } else if (ann.type === 'watermark' && ann.text) {
      const font = await getFont('Helvetica', true, false);
      const label = sanitizeWinAnsi(ann.text);
      const fs = ann.fontSize || 48;
      const col = hexToRgb01(ann.color || '#64748b');
      const ang = ann.rotation ?? 35;
      if (ann.tiled) {
        const tileFs = Math.max(14, Math.round(fs * 0.62));
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            page.drawText(label, {
              x: (c + 0.12) * (dispW / 3),
              y: (r + 0.34) * (dispH / 3),
              size: tileFs,
              font,
              color: col,
              opacity: ann.opacity ?? 0.18,
              rotate: degrees(ang),
            });
          }
        }
      } else {
        const tw = font.widthOfTextAtSize(label, fs);
        const rad = (ang * Math.PI) / 180;
        page.drawText(label, {
          x: dispW / 2 - (tw / 2) * Math.cos(rad),
          y: dispH / 2 - (tw / 2) * Math.sin(rad),
          size: fs,
          font,
          color: col,
          opacity: ann.opacity ?? 0.18,
          rotate: degrees(ang),
        });
      }
    } else if (ann.type === 'form-field') {
      const form = outDoc.getForm();
      const kind = ann.fieldKind || 'text';
      const fieldName = allocateFieldName(ann.fieldName, kind);
      const borderCol = hexToRgb01(ann.borderColor || '#475569');
      const bgCol = hexToRgb01(
        ann.fillColor && ann.fillColor !== 'transparent' ? ann.fillColor : '#f8fafc'
      );
      const textCol = hexToRgb01(ann.color || '#0f172a');

      if (kind === 'checkbox') {
        const cb = form.createCheckBox(fieldName);
        cb.addToPage(page, {
          x: pdfX,
          y: pdfY,
          width: Math.max(12, ann.w),
          height: Math.max(12, ann.h),
          borderColor: borderCol,
          backgroundColor: bgCol,
          textColor: textCol,
          borderWidth: 1,
        });
        if (ann.fieldChecked) cb.check();
        createdFormFields++;
      } else if (kind === 'dropdown') {
        const dd = form.createDropdown(fieldName);
        const rawOpts = (ann.fieldOptions || []).map((o) => sanitizeWinAnsi(o.trim())).filter(Boolean);
        const optsList = rawOpts.length > 0 ? rawOpts : ['Option 1', 'Option 2', 'Option 3'];
        dd.addOptions(optsList);
        const defVal = sanitizeWinAnsi((ann.fieldDefault || '').trim());
        if (defVal && optsList.includes(defVal)) {
          dd.select(defVal);
        }
        dd.addToPage(page, {
          x: pdfX,
          y: pdfY,
          width: Math.max(48, ann.w),
          height: Math.max(18, ann.h),
          borderColor: borderCol,
          backgroundColor: bgCol,
          textColor: textCol,
          borderWidth: 1,
        });
        createdFormFields++;
      } else {
        const tf = form.createTextField(fieldName);
        if (ann.fieldMultiline) tf.enableMultiline();
        if (ann.fieldDefault) {
          tf.setText(sanitizeWinAnsi(ann.fieldDefault));
        }
        tf.addToPage(page, {
          x: pdfX,
          y: pdfY,
          width: Math.max(44, ann.w),
          height: Math.max(18, ann.h),
          borderColor: borderCol,
          backgroundColor: bgCol,
          textColor: textCol,
          borderWidth: 1,
        });
        createdFormFields++;
      }
    }
  }

  if (createdFormFields > 0) {
    try {
      const helv = await getFont('Helvetica', false, false);
      const outForm = outDoc.getForm();
      outForm.updateFieldAppearances(helv);
      if (flattenForms) {
        outForm.flatten();
      }
    } catch {
      // Non-fatal appearance update fallback
    }
  }

  if (stripMetadata) {
    outDoc.setTitle('');
    outDoc.setAuthor('');
    outDoc.setSubject('');
    outDoc.setKeywords([]);
    outDoc.setProducer('');
    outDoc.setCreator('');
  } else {
    outDoc.setProducer('Zezha Tools PDF Editor (100% Client-Side)');
  }

  return outDoc.save();
}
