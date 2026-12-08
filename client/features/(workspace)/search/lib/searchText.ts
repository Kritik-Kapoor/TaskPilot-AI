import type { HighlightSegment } from "../types";

// Mirrors server/src/utils/searchQuery.utils.ts so client-side filtering and highlighting agree with what the server matched.
const TOKEN_SPLIT = /[^\p{L}\p{N}]+/u;
const MAX_TOKENS = 8;

export const tokenizeSearchQuery = (query: string): string[] =>
  query.toLowerCase().split(TOKEN_SPLIT).filter(Boolean).slice(0, MAX_TOKENS);

// Only matching the start of words (prefixes).
export const matchesWordPrefixes = (text: string, query: string): boolean => {
  const tokens = tokenizeSearchQuery(query);
  if (tokens.length === 0) return true;

  const words = text.toLowerCase().split(TOKEN_SPLIT);
  return tokens.every((token) => words.some((word) => word.startsWith(token)));
};

// Highlights the typed prefix of each matching word. Tokens are letters/digits only, so they are safe to put in a RegExp unescaped.
export const getHighlightSegments = (
  text: string,
  query: string,
): HighlightSegment[] => {
  const tokens = [...new Set(tokenizeSearchQuery(query))].sort(
    (a, b) => b.length - a.length,
  );
  if (tokens.length === 0) return [{ text, match: false }];

  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${tokens.join("|")})`,
    "giu",
  );

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const found of text.matchAll(pattern)) {
    const start = found.index ?? 0;
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), match: false });
    }
    segments.push({ text: found[0], match: true });
    cursor = start + found[0].length;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }

  return segments.length > 0 ? segments : [{ text, match: false }];
};
