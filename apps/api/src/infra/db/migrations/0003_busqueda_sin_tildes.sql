-- Búsqueda de texto sin distinguir tildes (RF-008). unaccent() no es inmutable, así que se envuelve en una función
-- inmutable con el diccionario explícito para poder indexarla.
CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION licita_unaccent(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;
--> statement-breakpoint
DROP INDEX IF EXISTS "processes_search_idx";
--> statement-breakpoint
CREATE INDEX "processes_search_unaccent_idx" ON "processes" USING gin (
  to_tsvector('spanish', licita_unaccent(coalesce("title", '') || ' ' || coalesce("description", '')))
);
