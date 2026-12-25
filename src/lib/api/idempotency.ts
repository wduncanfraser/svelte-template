/**
 * Idempotency keys for one create form. A submit gets a fresh key, unless it sends the same body as a submit
 * that hasn't succeeded yet: then it reuses that key, so a retry after a lost response creates nothing twice.
 * Call `done()` once the create succeeds.
 */
export function idempotencyKeys() {
	let pending: { key: string; body: string } | null = null;
	return {
		keyFor(body: unknown): string {
			const serialized = JSON.stringify(body);
			if (pending?.body !== serialized) {
				pending = { key: crypto.randomUUID(), body: serialized };
			}
			return pending.key;
		},
		done() {
			pending = null;
		}
	};
}
