export type HighlightSegment = { text: string; match: boolean };

export type TicketSearchResult = {
  id: string;
  ticketKey: string;
  title: string;
  projectId: string;
  projectName: string;
  descriptionSnippet: HighlightSegment[] | null;
};

export type WorkspaceSearchResponse = {
  tickets: TicketSearchResult[];
};
