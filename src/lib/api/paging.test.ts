import { describe, expect, it } from 'vitest';
import { lastPage } from './paging.ts';

describe('lastPage', () => {
	it('keeps a page that has rows', () => {
		expect(lastPage(2, 2, 5)).toBe(2);
	});

	it('moves back to the last page when the page is past the end', () => {
		expect(lastPage(3, 2, 0)).toBe(2);
	});

	it('moves back to page 1 when nothing is left', () => {
		expect(lastPage(2, 0, 0)).toBe(1);
	});

	it('keeps page 1 when it is empty', () => {
		expect(lastPage(1, 0, 0)).toBe(1);
	});
});
