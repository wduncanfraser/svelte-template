import { describe, expect, it } from 'vitest';
import { idempotencyKeys } from './idempotency.ts';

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
});
