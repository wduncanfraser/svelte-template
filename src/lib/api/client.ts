import { client } from '#lib/generated/todo/client.gen.ts';

const baseUrl = (import.meta.env.PUBLIC_API_BASE_URL as string | undefined) ?? '/api/v1';

client.setConfig({ baseUrl });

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
