-- Full-text search over ticket descriptions.
--
-- Ticket.description is a TipTap JSON document (or, for legacy rows, a JSON
-- string containing HTML). ticket_description_text() flattens it to plain text.
-- "descriptionSearchVectors" holds the tsvector of that text and is kept in sync by a
-- trigger, so no application code has to maintain it.
--
-- A trigger is used instead of a GENERATED column because Prisma treats a
-- generated column as having a default and would emit an invalid
-- "ALTER COLUMN ... DROP DEFAULT" on every future `migrate dev`.

CREATE OR REPLACE FUNCTION ticket_description_text(doc jsonb)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT CASE jsonb_typeof(doc)
    -- strict: lax mode returns every match twice when using the .** accessor
    WHEN 'object' THEN (
      SELECT string_agg(node #>> '{}', ' ')
      FROM jsonb_path_query(doc, 'strict $.**.text') AS node
    )
    -- legacy rows: HTML stored as a JSON string
    WHEN 'string' THEN regexp_replace(doc #>> '{}', '<[^>]*>', ' ', 'g')
  END
$$;

ALTER TABLE "Ticket" ADD COLUMN "descriptionSearchVectors" tsvector;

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

CREATE TRIGGER ticket_description_search_sync
  BEFORE INSERT OR UPDATE OF "description" ON "Ticket"
  FOR EACH ROW
  EXECUTE FUNCTION ticket_description_search_sync();

-- Backfill existing rows
UPDATE "Ticket"
SET "descriptionSearchVectors" =
  to_tsvector('english', coalesce(ticket_description_text("description"), ''));

CREATE INDEX "Ticket_descriptionSearchVectors_idx"
  ON "Ticket" USING GIN ("descriptionSearchVectors");
