import type { HighlightSegment } from "../types";
import { getHighlightSegments } from "../lib/searchText";

type HighlightedSegmentsProps = {
  segments: HighlightSegment[];
};

export const HighlightedSegments = ({ segments }: HighlightedSegmentsProps) => (
  <>
    {segments.map((segment, index) =>
      segment.match ? (
        <mark
          key={index}
          className="rounded-[3px] bg-yellow-300/40 px-px font-medium text-foreground dark:bg-yellow-400/25"
        >
          {segment.text}
        </mark>
      ) : (
        <span key={index}>{segment.text}</span>
      ),
    )}
  </>
);

type HighlightedTextProps = {
  text: string;
  query: string;
};

export const HighlightedText = ({ text, query }: HighlightedTextProps) => (
  <HighlightedSegments segments={getHighlightSegments(text, query)} />
);
