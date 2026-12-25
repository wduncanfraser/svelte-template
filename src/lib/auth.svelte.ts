import { API_BASE_URL } from '#lib/api/base.ts';

/**
 * - `checking`: the first probe hasn't answered yet.
 * - `signed-in` / `signed-out`: the API answered with or without a session.
 * - `unavailable`: the API couldn't be reached, or failed; signing in again wouldn't help.
 */
export type AuthStatus = 'checking' | 'signed-in' | 'signed-out' | 'unavailable';

let status = $state<AuthStatus>('checking');

export function getAuthState() {
	return {
		get status() {
			return status;
		}
	};
}

/** Probes the API: the backend answers 401 without a session, so a 2xx means signed in. */
export async function checkAuth(): Promise<AuthStatus> {
	try {
		const response = await fetch(`${API_BASE_URL}/todos?pageSize=1`);
		if (response.ok) status = 'signed-in';
		else if (response.status === 401) status = 'signed-out';
		else status = 'unavailable';
	} catch {
		status = 'unavailable';
	}
	return status;
}

/** Shows the sign-in screen: the session is gone. */
export function signedOut(): void {
	status = 'signed-out';
}

/**
 * Signs out: the backend deletes the session and its cookie, and answers 204 with or without a session.
 * It's a POST so another site can't sign the user out with a link.
 *
 * Returns false if the request failed or the backend didn't answer with a 2xx. The session may still exist then, so
 * the user stays signed in and can try again.
 */
export async function logout(): Promise<boolean> {
	try {
		const response = await fetch('/logout', { method: 'POST' });
		if (!response.ok) return false;
	} catch {
		return false;
	}
	signedOut();
	return true;
}
