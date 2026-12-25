/**
 * The page to show after a fetch of `page` came back with `rows` rows out of `totalPages`.
 *
 * Deleting the last item on the last page leaves that page past the end: the fetch returns no rows. Then the answer
 * is the new last page (at least 1), and the caller fetches it. Otherwise it's `page` itself.
 */
export function lastPage(page: number, totalPages: number, rows: number): number {
	return rows === 0 && page > totalPages ? Math.max(1, totalPages) : page;
}
