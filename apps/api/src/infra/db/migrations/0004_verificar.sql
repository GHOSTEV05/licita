-- Sincroniza el registro de drizzle-kit: el índice viejo ya se borró en la migración 0003.
DROP INDEX IF EXISTS "processes_search_idx";
