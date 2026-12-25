import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkAuth, getAuthState, logout } from '#lib/auth.svelte.ts';

function answer(status: number) {
	vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })));
}

describe('checkAuth', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('is signed in when the probe succeeds', async () => {
		answer(200);
		expect(await checkAuth()).toBe('signed-in');
		expect(getAuthState().status).toBe('signed-in');
	});

	it('is signed out on a 401', async () => {
		answer(401);
		expect(await checkAuth()).toBe('signed-out');
	});

	it('is unavailable when the API fails', async () => {
		answer(503);
		expect(await checkAuth()).toBe('unavailable');
	});

	it('is unavailable when the API can not be reached', async () => {
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
		expect(await checkAuth()).toBe('unavailable');
	});
});

describe('logout', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('posts to /logout and shows the sign-in screen', async () => {
		answer(204);
		await logout();
		expect(fetch).toHaveBeenCalledWith('/logout', { method: 'POST' });
		expect(getAuthState().status).toBe('signed-out');
	});
});
