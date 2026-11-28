/**
 * Supabase/PostgREST caps every response at 1000 rows by default, so a plain
 * `.limit(8000)` silently returns at most 1000. This helper pages with `.range()`
 * until a short page comes back.
 */

const DEFAULT_PAGE_SIZE = 1000;
/** Hard ceiling so a runaway table cannot exhaust memory / the function timeout. */
const MAX_ROWS = 50_000;

// Supabase's typed builders don't resolve to a concrete row type for dynamic select
// strings, so the page type is loose and callers state the row type via <T>.
type PageResult = PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;

/**
 * @param buildQuery  Called once per page; must return a fresh, ordered query
 *                    (e.g. `() => sb.from("t").select("id").order("id")`) that
 *                    supports `.range(from, to)`.
 */
export async function fetchAllRows<T>(
  buildQuery: () => { range: (from: number, to: number) => PageResult },
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<{ data: T[]; error: { message: string } | null; truncated: boolean }> {
  const rows: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += pageSize) {
    const { data, error } = await buildQuery().range(from, from + pageSize - 1);
    if (error) return { data: [], error, truncated: false };
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < pageSize) return { data: rows, error: null, truncated: false };
  }
  return { data: rows, error: null, truncated: true };
}
