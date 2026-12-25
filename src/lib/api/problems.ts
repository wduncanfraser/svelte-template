import type { ProblemDetails } from '#lib/generated/todo/types.gen.ts';

/** What a generated SDK call resolves to, as far as error handling needs it. */
export interface MutationResult {
	error?: unknown;
	response?: Response;
}

export const STALE_MESSAGE = 'This was changed elsewhere. Showing the latest.';
export const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

function isProblem(value: unknown): value is ProblemDetails {
	return typeof value === 'object' && value !== null && 'detail' in value;
}

/**
 * The message to show after a create, update or delete, or null if it succeeded.
 *
 * A 412 means the resource changed since it was read, so the caller reloads it. A 400, 403, 404 or 422 shows the
 * Problem's own detail, and a 400 or 422 adds its first error item's. Anything else, including a network failure,
 * gets a generic message.
 */
export function mutationError(result: MutationResult): string | null {
	const status = result.response?.status;
	if (result.error === undefined && status !== undefined && status < 400) return null;
	if (status === 412) return STALE_MESSAGE;
	const problem = isProblem(result.error) ? result.error : undefined;
	if (problem && (status === 400 || status === 403 || status === 404 || status === 422)) {
		const item = problem.errors?.[0]?.detail;
		return (status === 400 || status === 422) && item
			? `${problem.detail} ${item}`
			: problem.detail;
	}
	return GENERIC_MESSAGE;
}
