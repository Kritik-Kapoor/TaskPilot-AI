import { prisma } from "../config/db.js";
import { Prisma } from "../generated/prisma/client.js";
import {
  buildDescriptionTsQuery,
  escapeLikePattern,
  HEADLINE_OPTIONS,
  parseHeadline,
  tokenizeSearchQuery,
  type HighlightSegment,
} from "../utils/searchQuery.utils.js";

const TICKET_RESULT_LIMIT = 8;

export type TicketSearchResult = {
  id: string;
  ticketKey: string;
  title: string;
  projectId: string;
  projectName: string;
  descriptionSnippet: HighlightSegment[] | null;
};

type TicketSearchRow = Omit<TicketSearchResult, "descriptionSnippet"> & {
  descriptionSnippet: string | null;
};

// Ticket search scoped to a single project the user can access.
//
//  - Title / key: word-prefix match on every typed word, so "t" finds
//    "Ticket 1" and "Ticket 2" immediately and "tb-10" finds "TB-103".
//  - Description: full-text (tsvector) whole-word match. Single characters and
//    stop words never match; see buildDescriptionTsQuery.
//
// Ranking: exact key > title starts with query > title word match > description
// match (by ts_rank).
export const searchTickets = async (
  orgId: string,
  userId: string,
  input: { q: string; projectId: string },
): Promise<TicketSearchResult[]> => {
  const tokens = tokenizeSearchQuery(input.q);
  const tsQuery = buildDescriptionTsQuery(tokens);
  const likeQuery = escapeLikePattern(input.q);

  // Keys are PREFIX-NUMBER, so only treat the query as a key once it has a
  // hyphen; otherwise "t" would match every ticket in a project starting "T".
  const keyPattern = input.q.includes("-") ? `${likeQuery}%` : null;

  const titleMatch =
    tokens.length === 0
      ? Prisma.sql`FALSE`
      : Prisma.join(
          tokens.map((token) => Prisma.sql`t.title ~* ${`\\y${token}`}`),
          " AND ",
        );

  const rows = await prisma.$queryRaw<TicketSearchRow[]>(Prisma.sql`
    WITH params AS (
      SELECT to_tsquery('english', ${tsQuery}) AS tsq
    )
    SELECT
      t.id,
      t."ticketKey",
      t.title,
      t."projectId",
      p."projectName",
      CASE
        WHEN t."descriptionSearchVectors" @@ params.tsq THEN ts_headline(
          'english',
          ticket_description_text(t.description),
          params.tsq,
          ${HEADLINE_OPTIONS}
        )
      END AS "descriptionSnippet"
    FROM "Ticket" t
    CROSS JOIN params
    JOIN "Project" p
      ON p.id = t."projectId"
     AND p."organizationId" = ${orgId}
    JOIN "ProjectMember" pm
      ON pm."projectId" = p.id
     AND pm."userId" = ${userId}
    WHERE t."projectId" = ${input.projectId}
      AND (
        (${titleMatch})
        OR t."ticketKey" ILIKE ${keyPattern}
        OR t."descriptionSearchVectors" @@ params.tsq
      )
    ORDER BY
      CASE
        WHEN upper(t."ticketKey") = upper(${input.q}) THEN 0
        WHEN t.title ILIKE ${`${likeQuery}%`} THEN 1
        WHEN (${titleMatch}) THEN 2
        ELSE 3
      END,
      ts_rank(t."descriptionSearchVectors", params.tsq) DESC NULLS LAST,
      t."createdAt" DESC
    LIMIT ${TICKET_RESULT_LIMIT}
  `);

  return rows.map(({ descriptionSnippet, ...row }) => ({
    ...row,
    descriptionSnippet: descriptionSnippet
      ? parseHeadline(descriptionSnippet)
      : null,
  }));
};
