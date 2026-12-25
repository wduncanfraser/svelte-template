/**
 * Tracks which of a screen's fetches is the newest, so a slow response can't overwrite a newer one.
 *
 * Call `start()` when a fetch begins; it makes every earlier fetch stale. The function it returns says whether this
 * fetch is still the newest: check it once the response arrives, and drop the response if it isn't.
 */
export function latest(): { start(): () => boolean } {
	let newest = 0;
	return {
		start() {
			const id = ++newest;
			return () => id === newest;
		}
	};
}
