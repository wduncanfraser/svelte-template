import type { Page } from '@playwright/test';
import type {
	PaginationMetadata,
	TodoListResponse,
	TodoResponse
} from '#lib/generated/todo/types.gen.ts';

// Ids are UUIDs, as the API's are.
export const LIST_1 = '6f1c0b2e-3d4a-4f5b-8c6d-7e8f9a0b1c2d';
export const LIST_2 = '8a2d1c3f-4e5b-4a6c-9d7e-0f1a2b3c4d5e';
const LIST_3 = '9b3e2d4a-5f6c-4b7d-8e8f-1a2b3c4d5e6f';
const TODO_1 = '1c4f3e5b-6a7d-4c8e-9f0a-2b3c4d5e6f7a';
const TODO_2 = '2d5a4f6c-7b8e-4d9f-8a1b-3c4d5e6f7a8b';
const TODO_3 = '3e6b5a7d-8c9f-4e0a-9b2c-4d5e6f7a8b9c';

/** A listing's body, as the API sends it. */
export function listing<T>(
	data: T[],
	{ page = 1, totalPages = 1, totalRows = data.length }: Partial<PaginationMetadata> = {}
): { data: T[]; pagination: PaginationMetadata } {
	return { data, pagination: { page, pageSize: 20, totalPages, totalRows } };
}

export const mockTodoLists = [
	{
		id: LIST_1,
		name: 'Groceries',
		description: 'Weekly shopping',
		createdBy: 'user-1',
		createdAt: '2024-01-14T08:00:00Z',
		updatedAt: '2024-01-14T08:00:00Z',
		version: 1
	},
	{
		id: LIST_2,
		name: 'Work tasks',
		createdBy: 'user-1',
		createdAt: '2024-01-15T09:00:00Z',
		updatedAt: '2024-01-15T09:00:00Z',
		version: 4
	}
] satisfies TodoListResponse[];

export const mockTodos = [
	{
		id: TODO_1,
		todoListId: LIST_1,
		name: 'Buy groceries',
		completed: false,
		createdBy: 'user-1',
		createdAt: '2024-01-15T10:00:00Z',
		updatedAt: '2024-01-15T10:00:00Z',
		version: 1
	},
	{
		id: TODO_2,
		todoListId: LIST_1,
		name: 'Walk the dog',
		completed: true,
		createdBy: 'user-1',
		createdAt: '2024-01-14T09:00:00Z',
		updatedAt: '2024-01-14T10:00:00Z',
		completedAt: '2024-01-14T10:00:00Z',
		version: 3
	}
] satisfies TodoResponse[];

interface MockOptions {
	/** Answer every update and delete with a 412, as if someone else changed the resource first. */
	stale?: boolean;
}

const preconditionFailed = {
	status: 412,
	contentType: 'application/problem+json',
	body: JSON.stringify({
		type: 'https://example.com/problems/precondition-failed',
		title: 'Precondition Failed',
		status: 412,
		detail: 'The resource has changed since it was read.',
		instance: 'urn:request:1'
	})
};

export async function mockAuthenticatedApi(page: Page, options: MockOptions = {}) {
	await page.route('/api/v1/**', (route) => {
		const url = route.request().url();
		const method = route.request().method();

		if ((method === 'PUT' || method === 'DELETE') && options.stale) {
			return route.fulfill(preconditionFailed);
		}

		if (method === 'DELETE') {
			return route.fulfill({ status: 204 });
		}

		if (method === 'PUT') {
			const body = route.request().postDataJSON() as object;
			const current = [...mockTodoLists, ...mockTodos].find((r) => url.endsWith(`/${r.id}`));
			const version = (current?.version ?? 1) + 1;
			return route.fulfill({
				status: 200,
				contentType: 'application/json',
				headers: { ETag: `"${version}"` },
				body: JSON.stringify({ ...current, ...body, version })
			});
		}

		if (method === 'POST') {
			if (url.includes('/todo-lists') && !url.includes('/todos')) {
				return route.fulfill({
					status: 201,
					contentType: 'application/json',
					headers: { ETag: '"1"' },
					body: JSON.stringify({
						id: LIST_3,
						name: 'New list',
						createdBy: 'user-1',
						createdAt: new Date().toISOString(),
						updatedAt: new Date().toISOString(),
						version: 1
					} satisfies TodoListResponse)
				});
			}
			return route.fulfill({
				status: 201,
				contentType: 'application/json',
				headers: { ETag: '"1"' },
				body: JSON.stringify({
					id: TODO_3,
					todoListId: LIST_1,
					name: 'New todo',
					completed: false,
					createdBy: 'user-1',
					createdAt: new Date().toISOString(),
					updatedAt: new Date().toISOString(),
					version: 1
				} satisfies TodoResponse)
			});
		}

		if (url.includes('/todo-lists') && !url.match(/\/todo-lists\/[^/]+\/todos/)) {
			if (url.match(/\/todo-lists\/[^/]+$/)) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify(mockTodoLists[0])
				});
			}
			return route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify(listing(mockTodoLists))
			});
		}

		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify(listing(mockTodos))
		});
	});
}

export async function mockUnauthenticatedApi(page: Page) {
	await page.route('/api/v1/**', (route) => route.fulfill({ status: 401 }));
}
