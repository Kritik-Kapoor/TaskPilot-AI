-- Rename search tsvector column to descriptionSearchVectors.

ALTER TABLE "Ticket"
  RENAME COLUMN "descriptionSearch" TO "descriptionSearchVectors";

ALTER INDEX IF EXISTS "Ticket_descriptionSearch_idx"
  RENAME TO "Ticket_descriptionSearchVectors_idx";

CREATE OR REPLACE FUNCTION ticket_description_search_sync()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW."descriptionSearchVectors" :=
    to_tsvector('english', coalesce(ticket_description_text(NEW."description"), ''));
  RETURN NEW;
END
$$;
