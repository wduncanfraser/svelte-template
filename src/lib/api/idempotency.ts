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
				pending = { key: randomKey(), body: serialized };
			}
			return pending.key;
		},
		done() {
			pending = null;
		}
	};
}

/**
 * A random UUID (version 4). Not `crypto.randomUUID()`, which browsers offer only on HTTPS pages and localhost:
 * `getRandomValues` works on any page, including one served over plain HTTP.
 */
export function randomKey(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	bytes[6] = (bytes[6] & 0x0f) | 0x40;
	bytes[8] = (bytes[8] & 0x3f) | 0x80;
	const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
