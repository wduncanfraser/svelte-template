import { mutationError, type MutationResult } from './problems.ts';

/**
 * A screen's writes: runs each create, update or delete with `saving` set, so the screen can disable its write
 * controls until it finishes (a second click would send a second request, and an update's second request would get
 * a 412). Then it keeps the write's error message, if any, and calls `reload`.
 */
export function writes(reload: () => Promise<void>) {
	let saving = $state(false);
	let error = $state<string | null>(null);

	return {
		/** True while a write is in flight. */
		get saving() {
			return saving;
		},
		/** The last write's error message (`mutationError`), or null. */
		get error() {
			return error;
		},
		/**
		 * Sends a write, then reloads.
		 *
		 * Returns whether it succeeded.
		 */
		async run(send: () => Promise<MutationResult>): Promise<boolean> {
			saving = true;
			try {
				error = mutationError(await send());
				await reload();
				return error === null;
			} finally {
				saving = false;
			}
		}
	};
}
