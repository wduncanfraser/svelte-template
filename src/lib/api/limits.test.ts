import { describe, expect, it } from 'vitest';
import { NAME_MAX_LENGTH, nameLength, nameTooLong } from './limits.ts';

describe('nameLength', () => {
	it('counts characters, not UTF-16 units, as the contract does', () => {
		expect(nameLength('🛒 list')).toBe(6);
	});

	it('counts the trimmed name, as it is sent', () => {
		expect(nameLength('  milk  ')).toBe(4);
	});
});

describe('nameTooLong', () => {
	it('allows the maximum, even of characters outside the BMP', () => {
		expect(nameTooLong('😀'.repeat(NAME_MAX_LENGTH))).toBe(false);
	});

	it('refuses one more', () => {
		expect(nameTooLong('a'.repeat(NAME_MAX_LENGTH + 1))).toBe(true);
	});
});
