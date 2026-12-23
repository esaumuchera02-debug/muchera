/** Postgres and PostgREST codes for a table that does not exist in this database. */
const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

/** Treats a table that was never created as having no rows. Every other error is kept. */
export function optionalTable<T extends { data: unknown; error: { code?: string } | null }>(
  result: T,
) {
  return result.error && MISSING_TABLE.has(result.error.code ?? "")
    ? { data: [], error: null }
    : result;
}
