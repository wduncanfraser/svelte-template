import { describe, expect, it } from 'vitest';
import { latest } from './latest.ts';

describe('latest', () => {
	it('keeps a fetch nothing has replaced', () => {
		const requests = latest();
		const current = requests.start();
		expect(current()).toBe(true);
	});

	it('makes every earlier fetch stale', () => {
		const requests = latest();
		const first = requests.start();
		const second = requests.start();
		const third = requests.start();
		expect([first(), second(), third()]).toEqual([false, false, true]);
	});

	it('tracks each screen on its own', () => {
		const lists = latest();
		const todos = latest();
		const list = lists.start();
		todos.start();
		expect(list()).toBe(true);
	});
});
