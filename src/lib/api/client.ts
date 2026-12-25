import { client } from '#lib/generated/todo/client.gen.ts';
import { signedOut } from '#lib/auth.svelte.ts';
import { API_BASE_URL } from './base.ts';

client.setConfig({ baseUrl: API_BASE_URL });

// A 401 on any call means the session ended while the page was open (it expired, or the user signed out elsewhere):
// show the sign-in screen instead of failing call by call.
client.interceptors.response.use((response) => {
	if (response.status === 401) signedOut();
	return response;
});

/**
 * The `If-Match` value for a resource at `version`: the backends' `ETag` is the version in double quotes.
 * Send it on an update or delete, so the change applies only if nobody changed the resource since it was read.
 */
export function ifMatch(version: number): string {
	return `"${version}"`;
}

export { client };
export * from '#lib/generated/todo/sdk.gen.ts';
export * from '#lib/generated/todo/types.gen.ts';
