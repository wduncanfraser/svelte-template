import { describe, expect, it } from 'vitest';
import { GENERIC_MESSAGE, STALE_MESSAGE, mutationError } from './problems.ts';

const response = (status: number) => new Response(null, { status });
const problem = (status: number, detail: string, errors?: { code: string; detail: string }[]) => ({
	type: 'about:blank',
	title: 'Problem',
	status,
	detail,
	instance: 'urn:request:1',
	errors
});

describe('mutationError', () => {
	it('is null for a success', () => {
		expect(mutationError({ response: response(204) })).toBeNull();
	});

	it('says the resource changed elsewhere for a 412', () => {
		expect(mutationError({ error: problem(412, 'Stale'), response: response(412) })).toBe(
			STALE_MESSAGE
		);
	});

	it.each([403, 404])("shows the Problem's detail for a %i", (status) => {
		expect(
			mutationError({ error: problem(status, 'Not allowed.'), response: response(status) })
		).toBe('Not allowed.');
	});

	it.each([400, 422])("adds the first error item's detail for a %i", (status) => {
		const error = problem(status, 'The request is invalid.', [
			{ code: 'INVALID_SIZE', detail: 'Name is too long.' }
		]);
		expect(mutationError({ error, response: response(status) })).toBe(
			'The request is invalid. Name is too long.'
		);
	});

	it('falls back to a generic message for other failures', () => {
		expect(mutationError({ error: problem(500, 'Boom'), response: response(500) })).toBe(
			GENERIC_MESSAGE
		);
		expect(mutationError({ error: new TypeError('Failed to fetch') })).toBe(GENERIC_MESSAGE);
	});
});
