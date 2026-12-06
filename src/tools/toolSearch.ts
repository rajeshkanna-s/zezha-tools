import type { ToolMetadata } from '@/services/toolMetadata';

export interface SearchableTool {
  id: string;
  label: string;
  sectionId: string;
  sectionLabel: string;
  aliases?: string[];
  altSectionLabels?: string[];
  meta?: ToolMetadata;
}

const BOILERPLATE_DESC_RE = /\s*runs 100% locally in your browser[^.]*\.?/gi;
const BOILERPLATE_KEYWORDS = new Set([
  'free online tool',
  'offline browser tool',
  'online tool',
  'browser tool',
  'free tool',
]);

/**
 * Normalize text for token & phrase matching:
 * - Splits camelCase boundaries (e.g. "camelCase" -> "camel case", "JSONPath" -> "json path")
 * - Replaces separators/punctuation with spaces
 * - Lowercases and collapses whitespace
 */
export function normalizeSearchText(input: string): string {
  if (!input) return '';
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9%+#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(norm: string): string[] {
  return norm ? norm.split(' ').filter(Boolean) : [];
}

function compact(norm: string): string {
  return norm.replace(/\s+/g, '');
}

function cleanDescription(desc?: string): string {
  if (!desc) return '';
  return desc.replace(BOILERPLATE_DESC_RE, ' ').trim();
}

interface PreparedTool<T extends SearchableTool> {
  item: T;
  labelNorm: string;
  labelWords: string[];
  labelCompact: string;
  idNorm: string;
  idWords: string[];
  aliasNorms: string[];
  aliasWords: string[];
  shortTitleNorm: string;
  shortTitleWords: string[];
  titleLeadNorm: string;
  titleLeadWords: string[];
  titleWords: string[];
  sectionNorms: string[];
  sectionWords: string[];
  keywordNorms: string[];
  keywordWords: string[];
  descWords: string[];
}

function prepareTool<T extends SearchableTool>(item: T): PreparedTool<T> {
  const labelNorm = normalizeSearchText(item.label);
  const idNorm = normalizeSearchText(item.id);
  const aliasNorms = (item.aliases ?? [])
    .map(normalizeSearchText)
    .filter((a) => a && a !== labelNorm);
  const shortTitleNorm = normalizeSearchText(item.meta?.shortTitle ?? '');
  const fullTitle = item.meta?.title ?? '';
  const titleLead = fullTitle.split(/[—–|]/)[0] ?? fullTitle;
  const titleLeadNorm = normalizeSearchText(titleLead);
  const titleNorm = normalizeSearchText(fullTitle);

  const sectionNorms = [
    normalizeSearchText(item.sectionLabel),
    normalizeSearchText(item.meta?.sectionLabel ?? ''),
    ...(item.altSectionLabels ?? []).map(normalizeSearchText),
  ].filter(Boolean);

  const keywordNorms = (item.meta?.keywords ?? [])
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k && !BOILERPLATE_KEYWORDS.has(k))
    .map(normalizeSearchText)
    .filter(Boolean);

  const descNorm = normalizeSearchText(cleanDescription(item.meta?.description));

  return {
    item,
    labelNorm,
    labelWords: tokenize(labelNorm),
    labelCompact: compact(labelNorm),
    idNorm,
    idWords: tokenize(idNorm),
    aliasNorms,
    aliasWords: aliasNorms.flatMap(tokenize),
    shortTitleNorm,
    shortTitleWords: tokenize(shortTitleNorm),
    titleLeadNorm,
    titleLeadWords: tokenize(titleLeadNorm),
    titleWords: tokenize(titleNorm),
    sectionNorms,
    sectionWords: sectionNorms.flatMap(tokenize),
    keywordNorms,
    keywordWords: keywordNorms.flatMap(tokenize),
    descWords: tokenize(descNorm),
  };
}

function hasExactWord(words: string[], token: string): boolean {
  for (let i = 0; i < words.length; i++) {
    if (words[i] === token) return true;
  }
  return false;
}

function hasPrefixWord(words: string[], token: string): boolean {
  for (let i = 0; i < words.length; i++) {
    if (words[i].startsWith(token)) return true;
  }
  return false;
}

function hasPhraseAtWordBoundary(haystack: string, phrase: string): boolean {
  if (!haystack || !phrase) return false;
  const paddedHaystack = ` ${haystack} `;
  return paddedHaystack.includes(` ${phrase} `) || paddedHaystack.includes(` ${phrase}`);
}

/**
 * Score a single token against a prepared tool.
 * Returns 0 if the token does not meaningfully match.
 *
 * Rules that eliminate false positives (like "bmi" matching "submit",
 * "age" matching "image", "tax" matching "syntax", or "b" matching 500 descriptions):
 * - Single-character queries only match word starts in label / id / aliases / shortTitle / section.
 * - Descriptions and keywords only match at word boundaries (word start), never mid-word.
 * - Mid-word substring matching in label/id is only allowed for tokens of length >= 4
 *   (e.g., "case" -> "lowercase", "json" -> "geojson", "mark" -> "watermark").
 */
function scoreToken<T extends SearchableTool>(prep: PreparedTool<T>, token: string): number {
  const len = token.length;

  // 1. Primary label & ID exact word match
  if (hasExactWord(prep.labelWords, token) || hasExactWord(prep.idWords, token)) {
    const firstWordBonus = prep.labelWords[0] === token || prep.idWords[0] === token ? 45 : 0;
    return 140 + firstWordBonus;
  }

  // 2. Primary label & ID word-prefix match
  if (hasPrefixWord(prep.labelWords, token) || hasPrefixWord(prep.idWords, token)) {
    const firstWordBonus =
      prep.labelWords[0]?.startsWith(token) || prep.idWords[0]?.startsWith(token) ? 30 : 0;
    return 95 + firstWordBonus;
  }

  // 3. Alternate cross-listed label (e.g., "Image Compressor" / "Compress Image")
  if (hasExactWord(prep.aliasWords, token)) return 120;
  if (hasPrefixWord(prep.aliasWords, token)) return 82;

  // 4. Metadata shortTitle & lead title
  if (hasExactWord(prep.shortTitleWords, token) || hasExactWord(prep.titleLeadWords, token)) {
    return 85;
  }
  if (hasPrefixWord(prep.shortTitleWords, token) || hasPrefixWord(prep.titleLeadWords, token)) {
    return 60;
  }

  // 5. Compact match in label for joined words (e.g., "qrcode" -> "QR Code", "bmicalc" -> "BMI Calculator")
  if (len >= 4 && prep.labelCompact.includes(token)) {
    return prep.labelCompact.startsWith(token) ? 90 : 52;
  }

  // 6. Mid-word substring in label/id (only for 4+ char tokens like "case", "json", "mark")
  if (len >= 4 && (prep.labelNorm.includes(token) || prep.idNorm.includes(token))) {
    return 48;
  }

  // Single-character queries stop before noisy metadata/descriptions
  if (len === 1) {
    if (hasPrefixWord(prep.sectionWords, token)) return 25;
    return 0;
  }

  // 7. Full SEO title (word start only)
  if (hasExactWord(prep.titleWords, token)) return 55;
  if (hasPrefixWord(prep.titleWords, token)) return 38;

  // 8. Curated keywords (word start only)
  if (hasExactWord(prep.keywordWords, token)) return 52;
  if (hasPrefixWord(prep.keywordWords, token)) return 32;

  // 9. Section / category name (word start only)
  if (hasExactWord(prep.sectionWords, token)) return 36;
  if (hasPrefixWord(prep.sectionWords, token)) return 22;

  // 10. Cleaned description (word start only; require >= 2 chars for exact word, >= 3 for prefix)
  if (hasExactWord(prep.descWords, token)) return 20;
  if (len >= 3 && hasPrefixWord(prep.descWords, token)) return 10;

  return 0;
}

export interface RankToolSearchOptions {
  /** Optional small tie-breaker boost for recently used tool IDs */
  recentOrder?: Map<string, number>;
  /** Maximum results to return (defaults to unlimited) */
  limit?: number;
}

/**
 * Deduplicate a list of tools by `id`, preserving the first (canonical) entry
 * while merging alternate labels and section labels from cross-listed entries
 * so searching by any alias still finds the tool once without duplicate React keys.
 */
export function deduplicateSearchableTools<T extends SearchableTool>(items: T[]): T[] {
  const byId = new Map<string, T>();
  const result: T[] = [];

  for (const item of items) {
    const existing = byId.get(item.id);
    if (!existing) {
      const cloned: T = {
        ...item,
        aliases: item.aliases ? [...item.aliases] : [],
        altSectionLabels: item.altSectionLabels ? [...item.altSectionLabels] : [],
      };
      byId.set(item.id, cloned);
      result.push(cloned);
    } else {
      if (item.label && item.label !== existing.label && !existing.aliases?.includes(item.label)) {
        existing.aliases = [...(existing.aliases ?? []), item.label];
      }
      if (
        item.sectionLabel &&
        item.sectionLabel !== existing.sectionLabel &&
        !existing.altSectionLabels?.includes(item.sectionLabel)
      ) {
        existing.altSectionLabels = [...(existing.altSectionLabels ?? []), item.sectionLabel];
      }
    }
  }

  return result;
}

/**
 * Rank tools against a user search query.
 * Exact label/ID matches always rank at the very top, followed by starts-with,
 * word-boundary label matches, multi-word matches, curated keywords, and clean descriptions.
 */
export function rankToolSearch<T extends SearchableTool>(
  items: T[],
  rawQuery: string,
  options?: RankToolSearchOptions
): T[] {
  const queryNorm = normalizeSearchText(rawQuery);
  if (!queryNorm) return [];

  const tokens = tokenize(queryNorm);
  if (tokens.length === 0) return [];

  const queryCompact = compact(queryNorm);
  const recentOrder = options?.recentOrder;

  const scored: { item: T; score: number; labelLen: number; index: number }[] = [];

  for (let i = 0; i < items.length; i++) {
    const prep = prepareTool(items[i]);

    // Every token must match somewhere meaningfully
    let tokenScoreSum = 0;
    let allMatched = true;
    for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
      const s = scoreToken(prep, tokens[tIdx]);
      if (s === 0) {
        allMatched = false;
        break;
      }
      tokenScoreSum += s;
    }

    // Fallback: joined compound query without spaces (e.g. "bmicalculator", "pdfmerge", "qrcode")
    let compactBonus = 0;
    if (!allMatched && tokens.length === 1 && queryCompact.length >= 4) {
      if (prep.labelCompact === queryCompact) {
        allMatched = true;
        compactBonus = 950;
      } else if (prep.labelCompact.startsWith(queryCompact)) {
        allMatched = true;
        compactBonus = 500;
      } else if (prep.labelCompact.includes(queryCompact)) {
        allMatched = true;
        compactBonus = 240;
      }
    }

    if (!allMatched) continue;

    let phraseBonus = 0;

    // Exact full-name match
    if (
      prep.labelNorm === queryNorm ||
      prep.idNorm === queryNorm ||
      prep.shortTitleNorm === queryNorm ||
      prep.aliasNorms.includes(queryNorm)
    ) {
      phraseBonus = 1200;
    } else if (
      prep.labelNorm.startsWith(queryNorm) ||
      prep.idNorm.startsWith(queryNorm) ||
      prep.shortTitleNorm.startsWith(queryNorm)
    ) {
      const exactWordBoundary =
        prep.labelNorm.startsWith(`${queryNorm} `) || prep.idNorm.startsWith(`${queryNorm} `);
      phraseBonus = exactWordBoundary ? 750 : 620;
    } else if (prep.aliasNorms.some((a) => a.startsWith(queryNorm))) {
      phraseBonus = 580;
    } else if (
      hasPhraseAtWordBoundary(prep.labelNorm, queryNorm) ||
      hasPhraseAtWordBoundary(prep.idNorm, queryNorm)
    ) {
      phraseBonus = 420;
    } else if (prep.keywordNorms.some((k) => k === queryNorm)) {
      phraseBonus = 360;
    } else if (prep.keywordNorms.some((k) => k.startsWith(`${queryNorm} `) || k.startsWith(queryNorm))) {
      phraseBonus = 220;
    } else if (prep.titleLeadNorm.startsWith(queryNorm)) {
      phraseBonus = 240;
    } else if (hasPhraseAtWordBoundary(prep.titleLeadNorm, queryNorm)) {
      phraseBonus = 160;
    } else if (prep.sectionNorms.some((s) => s === queryNorm || s.startsWith(queryNorm))) {
      phraseBonus = 140;
    }

    // Small recent boost so recents win ties without displacing exact matches
    const recentBoost = recentOrder?.has(items[i].id) ? 8 : 0;

    const totalScore = phraseBonus + compactBonus + tokenScoreSum + recentBoost;
    scored.push({
      item: items[i],
      score: totalScore,
      labelLen: prep.labelNorm.length,
      index: i,
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.labelLen !== b.labelLen) return a.labelLen - b.labelLen;
    return a.index - b.index;
  });

  const limit = options?.limit;
  const sliced = typeof limit === 'number' && limit > 0 ? scored.slice(0, limit) : scored;
  return sliced.map((entry) => entry.item);
}
