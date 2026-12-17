// Supabase (PostgREST) returns at most 1,000 rows per request, silently. Any
// admin list that loads "all bookings" would quietly lose the oldest ones
// once there are more than 1,000 (905 on 2026-12-17). fetchAll() asks for the
// rows in 1,000-row pages until a short page comes back, and returns them all
// in the query's own order.
//
//   const { data, error } = await fetchAll((from, to) =>
//       supabase.from('bookings').select('*').order('created_at', { ascending: false }).range(from, to));
type Page<T> = { data: T[] | null; error: { message?: string; code?: string } | null };

export async function fetchAll<T = any>(
    page: (from: number, to: number) => PromiseLike<Page<T>>,
    pageSize = 1000,
    maxRows = 50_000,
): Promise<Page<T>> {
    const all: T[] = [];
    for (let from = 0; from < maxRows; from += pageSize) {
        const { data, error } = await page(from, from + pageSize - 1);
        if (error) return { data: all.length ? all : null, error };
        const rows = data || [];
        all.push(...rows);
        if (rows.length < pageSize) break;
    }
    return { data: all, error: null };
}
