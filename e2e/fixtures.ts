import type { Page } from '@playwright/test';

export const mockTodoLists = [
	{
		id: 'list-1',
		name: 'Groceries',
		description: 'Weekly shopping',
		createdBy: 'user-1',
		createdAt: '2024-01-14T08:00:00Z',
		updatedAt: '2024-01-14T08:00:00Z',
		version: 1
	},
	{
		id: 'list-2',
		name: 'Work tasks',
		createdBy: 'user-1',
		createdAt: '2024-01-15T09:00:00Z',
		updatedAt: '2024-01-15T09:00:00Z',
		version: 4
	}
];

export const mockTodos = [
	{
		id: '1',
		todoListId: 'list-1',
		name: 'Buy groceries',
		completed: false,
		createdBy: 'user-1',
		createdAt: '2024-01-15T10:00:00Z',
		updatedAt: '2024-01-15T10:00:00Z',
		version: 1
	},
	{
		id: '2',
		todoListId: 'list-1',
		name: 'Walk the dog',
		completed: true,
		createdBy: 'user-1',
		createdAt: '2024-01-14T09:00:00Z',
		updatedAt: '2024-01-14T10:00:00Z',
		completedAt: '2024-01-14T10:00:00Z',
		version: 3
	}
];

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
						id: 'list-3',
						name: 'New list',
						createdBy: 'user-1',
						createdAt: new Date().toISOString(),
						updatedAt: new Date().toISOString(),
						version: 1
					})
				});
			}
			return route.fulfill({
				status: 201,
				contentType: 'application/json',
				headers: { ETag: '"1"' },
				body: JSON.stringify({
					id: '3',
					todoListId: 'list-1',
					name: 'New todo',
					completed: false,
					createdBy: 'user-1',
					createdAt: new Date().toISOString(),
					updatedAt: new Date().toISOString(),
					version: 1
				})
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
				body: JSON.stringify({ data: mockTodoLists, pagination: { totalPages: 1 } })
			});
		}

		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({ data: mockTodos, pagination: { totalPages: 1 } })
		});
	});
}

export async function mockUnauthenticatedApi(page: Page) {
	await page.route('/api/v1/**', (route) => route.fulfill({ status: 401 }));
}
