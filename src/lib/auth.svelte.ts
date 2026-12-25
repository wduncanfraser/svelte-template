const baseUrl = (import.meta.env.PUBLIC_API_BASE_URL as string | undefined) ?? '/api/v1';

let authenticated = $state<boolean | null>(null);

export function getAuthState() {
	return {
		get authenticated() {
			return authenticated;
		}
	};
}

/** Probes the API: the backend answers 401 without a session, so any successful response means signed in. */
export async function checkAuth(): Promise<boolean> {
	const response = await fetch(`${baseUrl}/todos?pageSize=1`);
	authenticated = response.ok;
	return authenticated;
}

/**
 * Signs out: the backend deletes the session and its cookie, and answers 204 with or without a session.
 * It's a POST so another site can't sign the user out with a link.
 */
export async function logout(): Promise<void> {
	await fetch('/logout', { method: 'POST' });
	authenticated = false;
}
