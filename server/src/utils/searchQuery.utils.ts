// Same tokenisation on client and server: letters/digits only, so tokens are
// always safe to drop into a tsquery or regex.
const TOKEN_SPLIT = /[^\p{L}\p{N}]+/u;
const MAX_TOKENS = 8;
const MAX_TOKEN_LENGTH = 50;
const MIN_PREFIX_LENGTH = 3;

// Highlighted text wrapper characters so they can be used in a regex without escaping, they cannot appear in real descriptions, so no HTML (and no dangerouslySetInnerHTML) is involved.
export const HIGHLIGHT_START = "\uE000";
export const HIGHLIGHT_END = "\uE001";

export const HEADLINE_OPTIONS = [
  `StartSel=${HIGHLIGHT_START}`,
  `StopSel=${HIGHLIGHT_END}`,
  "MaxFragments=1",
  "MaxWords=24",
  "MinWords=12",
  "ShortWord=2",
].join(", ");

export type HighlightSegment = { text: string; match: boolean };

export const tokenizeSearchQuery = (query: string): string[] =>
  query
    .toLowerCase()
    .split(TOKEN_SPLIT)
    .filter(Boolean)
    .slice(0, MAX_TOKENS)
    .map((token) => token.slice(0, MAX_TOKEN_LENGTH));

// Description search is word-based: it is skipped when any token is a single
// character, so "t" or "ticket 1" never fan out into description matches.
// Stop words ("the", "was", ...) are dropped by the english tsquery config.
export const buildDescriptionTsQuery = (tokens: string[]): string | null => {
  if (tokens.length === 0 || tokens.some((token) => token.length < 2)) {
    return null;
  }

  return tokens
    .map((token, index) =>
      index === tokens.length - 1 && token.length >= MIN_PREFIX_LENGTH
        ? `${token}:*`
        : token,
    )
    .join(" & ");
};

export const escapeLikePattern = (value: string) =>
  value.replace(/[\\%_]/g, "\\$&");

export const parseHeadline = (headline: string): HighlightSegment[] =>
  headline
    .replace(/\s+/g, " ")
    .trim()
    .split(
      new RegExp(`(${HIGHLIGHT_START}[^${HIGHLIGHT_END}]*${HIGHLIGHT_END})`),
    )
    .filter(Boolean)
    .map((part) =>
      part.startsWith(HIGHLIGHT_START)
        ? {
            text: part.slice(HIGHLIGHT_START.length, -HIGHLIGHT_END.length),
            match: true,
          }
        : { text: part, match: false },
    );
