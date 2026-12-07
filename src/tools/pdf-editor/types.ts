export type EditorTool =
  | 'select'
  | 'edit-text'
  | 'text'
  | 'whiteout'
  | 'draw'
  | 'highlight'
  | 'underline'
  | 'strikeout'
  | 'redact'
  | 'shape'
  | 'stamp'
  | 'form-mark'
  | 'form-field'
  | 'signature'
  | 'image'
  | 'note';

export type FontFamilyKey = 'Helvetica' | 'TimesRoman' | 'Courier';
export type ShapeKind = 'rect' | 'ellipse' | 'line' | 'arrow';
export type FormMarkKind = 'check' | 'cross' | 'dot' | 'date';
export type FormFieldKind = 'text' | 'checkbox' | 'dropdown';

export interface PointPt {
  x: number;
  y: number;
}

export interface EditorPage {
  uid: string;
  /** 0-indexed page in original PDF, or null if newly inserted blank page */
  sourceIndex: number | null;
  widthPt: number;
  heightPt: number;
  /** Additional clockwise rotation applied inside editor */
  extraRotation: 0 | 90 | 180 | 270;
  thumbUrl?: string;
}

export interface DetectedTextBlock {
  id: string;
  text: string;
  /** Bounding box in unzoomed displayed PDF points (top-left origin) */
  x: number;
  y: number;
  w: number;
  h: number;
  fontSize: number;
  fontFamily: FontFamilyKey;
  bold: boolean;
  italic: boolean;
}

export interface EditAnnotation {
  id: string;
  type:
    | 'text'
    | 'text-replace'
    | 'whiteout'
    | 'draw'
    | 'highlight'
    | 'underline'
    | 'strikeout'
    | 'redact'
    | 'shape'
    | 'stamp'
    | 'form-mark'
    | 'form-field'
    | 'signature'
    | 'image'
    | 'note'
    | 'watermark';
  pageUid: string;
  /** Zoom-independent coordinates in PDF points (top-left origin of displayed page) */
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  opacity?: number;
  hidden?: boolean;

  // Text / Stamp / Note / Redact label
  text?: string;
  fontSize?: number;
  fontFamily?: FontFamilyKey;
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  color?: string;
  fillColor?: string;
  borderColor?: string;
  strokeWidth?: number;

  // For direct existing-text replacement
  originalText?: string;
  coverColor?: string;

  // Shapes & form marks
  shapeKind?: ShapeKind;
  formMarkKind?: FormMarkKind;

  // Fillable AcroForm field builder
  fieldKind?: FormFieldKind;
  fieldName?: string;
  fieldDefault?: string;
  fieldOptions?: string[];
  fieldChecked?: boolean;
  fieldMultiline?: boolean;

  // Stamp metadata
  stampSubtext?: string;

  // Freehand vector points (relative to page top-left in PDF points)
  points?: PointPt[];

  // Embedded image / signature (data URL)
  imgData?: string;

  // Watermark tiling
  tiled?: boolean;
}

export interface DetectedFormField {
  name: string;
  kind: 'text' | 'checkbox' | 'dropdown' | 'radio';
  value: string | boolean;
  options?: string[];
}

export interface SearchHit {
  pageIndex: number; // 0-indexed into current EditorPage[]
  pageUid: string;
  snippet: string;
  count: number;
}

export const STAMP_PRESETS = [
  { id: 'APPROVED', label: 'APPROVED', color: '#15803d', bg: '#f0fdf4' },
  { id: 'CONFIDENTIAL', label: 'CONFIDENTIAL', color: '#dc2626', bg: '#fef2f2' },
  { id: 'DRAFT', label: 'DRAFT', color: '#d97706', bg: '#fffbeb' },
  { id: 'FINAL', label: 'FINAL', color: '#1d4ed8', bg: '#eff6ff' },
  { id: 'PAID', label: 'PAID', color: '#047857', bg: '#ecfdf5' },
  { id: 'VOID', label: 'VOID', color: '#991b1b', bg: '#fef2f2' },
  { id: 'REVIEWED', label: 'REVIEWED', color: '#6d28d9', bg: '#f5f3ff' },
  { id: 'SIGN HERE', label: 'SIGN HERE', color: '#ea580c', bg: '#fff7ed' },
] as const;

export const HIGHLIGHT_SWATCHES = [
  { name: 'Yellow', hex: '#fde047' },
  { name: 'Mint', hex: '#86efac' },
  { name: 'Cyan', hex: '#67e8f9' },
  { name: 'Pink', hex: '#f9a8d4' },
  { name: 'Orange', hex: '#fdba74' },
];

export const COLOR_SWATCHES = [
  '#0f172a', '#dc2626', '#2563eb', '#16a34a', '#7c3aed', '#d97706', '#db2777', '#ffffff',
];

export function makeUid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
