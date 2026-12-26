import { afterEach, describe, expect, it, vi } from 'vitest';
import { idempotencyKeys, randomKey } from './idempotency.ts';

describe('idempotencyKeys', () => {
	it('reuses the key when the same body is submitted again before succeeding', () => {
		const keys = idempotencyKeys();
		expect(keys.keyFor({ name: 'Milk' })).toBe(keys.keyFor({ name: 'Milk' }));
	});

	it('makes a new key when the body changes', () => {
		const keys = idempotencyKeys();
		expect(keys.keyFor({ name: 'Milk' })).not.toBe(keys.keyFor({ name: 'Eggs' }));
	});

	it('makes a new key after a create succeeds', () => {
		const keys = idempotencyKeys();
		const first = keys.keyFor({ name: 'Milk' });
		keys.done();
		expect(keys.keyFor({ name: 'Milk' })).not.toBe(first);
	});

	describe('without a secure context', () => {
		afterEach(() => vi.unstubAllGlobals());

		it('still makes keys, as UUIDs', () => {
			// Over plain HTTP on any host but localhost, browsers don't offer randomUUID.
			vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
			const key = idempotencyKeys().keyFor({ name: 'Milk' });
			expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
			expect(randomKey()).not.toBe(randomKey());
		});
	});
});
