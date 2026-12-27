import { expect, test } from '@playwright/test';
import {
	LIST_1,
	LIST_2,
	listing,
	mockAuthenticatedApi,
	mockTodoLists,
	mockTodos,
	mockUnauthenticatedApi
} from './fixtures';

test('shows login screen when unauthenticated', async ({ page }) => {
	await mockUnauthenticatedApi(page);
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Login with Discord' })).toBeVisible();
});

test('shows todo lists when authenticated', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/');
	await expect(page.getByText('Groceries')).toBeVisible();
	await expect(page.getByText('Work tasks')).toBeVisible();
});

test('can create a todo list', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/');
	await page.getByPlaceholder('New list name…').fill('My new list');
	await page.getByRole('button', { name: 'Add' }).click();
	await expect(page.getByText('Groceries')).toBeVisible();
});

test('keeps the focus on the name field after creating with Enter', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/');
	const name = page.getByPlaceholder('New list name…');
	await name.fill('My new list');
	const create = page.waitForResponse((r) => r.request().method() === 'POST');
	await name.press('Enter');
	await create;
	await expect(name).toHaveValue('');
	await expect(name).toBeFocused();
});

test('can navigate to a todo list', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/');
	await page.getByRole('link', { name: 'Groceries' }).click();
	await expect(page).toHaveURL(new RegExp(`/lists/${LIST_1}$`));
	await expect(page.getByText('Buy groceries')).toBeVisible();
});

test('shows all todos view', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/todos');
	await expect(page.getByText('Buy groceries')).toBeVisible();
	await expect(page.getByText('Walk the dog')).toBeVisible();
});

test('nav shows active link for lists page', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'My Lists' })).toHaveAttribute(
		'aria-current',
		'page'
	);
	await expect(page.getByRole('link', { name: 'All Todos' })).not.toHaveAttribute('aria-current');
});

test('nav shows active link for all todos page', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/todos');
	await expect(page.getByRole('link', { name: 'All Todos' })).toHaveAttribute(
		'aria-current',
		'page'
	);
});

test('an update sends If-Match with the version on screen', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/todos');
	const update = page.waitForRequest((r) => r.method() === 'PUT');
	await page.getByRole('checkbox').first().click();
	expect((await update).headers()['if-match']).toBe('"1"');
});

test('a delete sends If-Match with the version on screen', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/todos');
	const remove = page.waitForRequest((r) => r.method() === 'DELETE');
	await page.getByRole('button', { name: 'Delete Walk the dog' }).click();
	expect((await remove).headers()['if-match']).toBe('"3"');
});

test('a create sends an Idempotency-Key', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/');
	const create = page.waitForRequest((r) => r.method() === 'POST');
	await page.getByPlaceholder('New list name…').fill('My new list');
	await page.getByRole('button', { name: 'Add' }).click();
	expect((await create).headers()['idempotency-key']).toMatch(/^[0-9a-f-]{36}$/);
});

test('a stale update says so and reloads', async ({ page }) => {
	await mockAuthenticatedApi(page, { stale: true });
	await page.goto('/todos');
	await expect(page.getByText('Buy groceries')).toBeVisible();
	const reload = page.waitForRequest((r) => r.method() === 'GET' && r.url().includes('/todos'));
	await page.getByRole('checkbox').first().click();
	await expect(page.getByRole('alert')).toHaveText(
		'This was changed elsewhere. Showing the latest.'
	);
	await reload;
});

test('logout posts to /logout and shows the login screen', async ({ page }) => {
	await mockAuthenticatedApi(page);
	const logout = page.waitForRequest((r) => r.url().endsWith('/logout'));
	await page.route('/logout', (route) => route.fulfill({ status: 204 }));
	await page.goto('/');
	await page.getByRole('button', { name: 'Logout' }).click();
	expect((await logout).method()).toBe('POST');
	await expect(page.getByRole('link', { name: 'Login with Discord' })).toBeVisible();
});

test('a failed logout says so and stays signed in', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.route('/logout', (route) => route.fulfill({ status: 500 }));
	await page.goto('/');
	await page.getByRole('button', { name: 'Logout' }).click();
	await expect(page.getByRole('alert')).toHaveText("Couldn't sign out. Try again.");
	await expect(page.getByText('Groceries')).toBeVisible();

	// Unreachable is the same.
	await page.route('/logout', (route) => route.abort());
	await page.getByRole('button', { name: 'Logout' }).click();
	await expect(page.getByRole('alert')).toHaveText("Couldn't sign out. Try again.");
	await expect(page.getByRole('link', { name: 'Login with Discord' })).toBeHidden();
});

test('shows the sign-in screen when the session ends while the page is open', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/');
	await expect(page.getByText('Groceries')).toBeVisible();

	// Registered last, so it answers first: every call from now on is unauthenticated.
	await mockUnauthenticatedApi(page);
	await page.getByPlaceholder('New list name…').fill('My new list');
	await page.getByRole('button', { name: 'Add' }).click();
	await expect(page.getByRole('link', { name: 'Login with Discord' })).toBeVisible();
});

test('says the server is unavailable, and recovers on Try again', async ({ page }) => {
	await page.route('/api/v1/**', (route) => route.fulfill({ status: 503 }));
	await page.goto('/');
	await expect(page.getByText("Can't reach the server right now.")).toBeVisible();
	await expect(page.getByRole('link', { name: 'Login with Discord' })).toBeHidden();

	await page.unrouteAll();
	await mockAuthenticatedApi(page);
	await page.getByRole('button', { name: 'Try again' }).click();
	await expect(page.getByText('Groceries')).toBeVisible();
});

test('deleting the only item on the last page moves back a page', async ({ page }) => {
	await mockAuthenticatedApi(page);
	let deleted = false;
	// Two pages, one list each, until the list on page 2 is deleted.
	await page.route(/\/api\/v1\/todo-lists(\?.*)?$/, (route) => {
		const onPage2 = new URL(route.request().url()).searchParams.get('page') === '2';
		const data = onPage2 ? (deleted ? [] : [mockTodoLists[1]]) : [mockTodoLists[0]];
		return route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify(
				listing(data, {
					page: onPage2 ? 2 : 1,
					totalPages: deleted ? 1 : 2,
					totalRows: deleted ? 1 : 2
				})
			)
		});
	});
	await page.route(`/api/v1/todo-lists/${LIST_2}`, (route) => {
		deleted = true;
		return route.fulfill({ status: 204 });
	});
	await page.goto('/');
	await page.getByRole('button', { name: 'Next →' }).click();
	await page.getByRole('button', { name: 'Delete Work tasks' }).click();
	await expect(page.getByRole('link', { name: 'Groceries' })).toBeVisible();
	await expect(page.getByText('No lists yet.')).toBeHidden();
});

test('the rows are disabled while a write is in flight', async ({ page }) => {
	await mockAuthenticatedApi(page);
	let answer = () => {};
	const answered = new Promise<void>((resolve) => (answer = resolve));
	// Holds the update until the test lets it through.
	await page.route('/api/v1/**', async (route) => {
		if (route.request().method() === 'PUT') await answered;
		return route.fallback();
	});
	await page.goto('/todos');
	await page.getByRole('checkbox', { name: 'Mark Buy groceries complete' }).click();
	await expect(
		page.getByRole('checkbox', { name: 'Mark Walk the dog not complete' })
	).toBeDisabled();
	await expect(page.getByRole('button', { name: 'Delete Buy groceries' })).toBeDisabled();
	answer();
	await expect(page.getByRole('button', { name: 'Delete Buy groceries' })).toBeEnabled();
});

test('a toggle that fails leaves the checkbox as the server has it', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.route('/api/v1/**', (route) =>
		route.request().method() === 'PUT'
			? route.fulfill({
					status: 412,
					contentType: 'application/problem+json',
					body: JSON.stringify({
						type: 'https://example.com/problems/precondition-failed',
						title: 'Precondition Failed',
						status: 412,
						detail: 'The todo has changed.',
						instance: 'urn:request:1'
					})
				})
			: route.fallback()
	);
	await page.goto('/todos');
	const checkbox = page.getByRole('checkbox', { name: 'Mark Buy groceries complete' });
	await checkbox.click();
	await expect(page.getByText('This was changed elsewhere. Showing the latest.')).toBeVisible();
	await expect(checkbox).toBeEnabled();
	await expect(checkbox).not.toBeChecked();
});

test("a list that can't be found says so", async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.route('/api/v1/todo-lists/missing', (route) =>
		route.fulfill({
			status: 404,
			contentType: 'application/problem+json',
			body: JSON.stringify({
				type: 'https://example.com/problems/not-found',
				title: 'Not Found',
				status: 404,
				detail: 'Todo list not found.',
				instance: 'urn:request:1'
			})
		})
	);
	await page.goto('/lists/missing');
	await expect(
		page.getByText("This list doesn't exist, or you don't have access to it.")
	).toBeVisible();
	await expect(page.getByRole('link', { name: 'Back to My Lists' })).toBeVisible();
	await expect(page.getByText('Failed to load todos.')).toBeHidden();
});

test('the filter buttons say which is selected', async ({ page }) => {
	await mockAuthenticatedApi(page);
	await page.goto('/todos');
	const filters = page.getByRole('group', { name: 'Filter' });
	await expect(filters.getByRole('button', { name: 'All' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await filters.getByRole('button', { name: 'Active' }).click();
	await expect(filters.getByRole('button', { name: 'Active' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(filters.getByRole('button', { name: 'All' })).toHaveAttribute(
		'aria-pressed',
		'false'
	);
});

test('a slow response for an earlier filter is dropped', async ({ page }) => {
	await mockAuthenticatedApi(page);
	let answer = () => {};
	const answered = new Promise<void>((resolve) => (answer = resolve));
	// Completed answers only when the test lets it through; Active answers at once.
	await page.route(/\/api\/v1\/todos\?/, async (route) => {
		const completed = new URL(route.request().url()).searchParams.get('completed');
		if (completed === 'true') await answered;
		const data = mockTodos.filter((t) => completed === null || String(t.completed) === completed);
		return route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify(listing(data))
		});
	});
	await page.goto('/todos');
	await expect(page.getByText('Walk the dog')).toBeVisible();

	await page.getByRole('button', { name: 'Completed' }).click();
	await page.getByRole('button', { name: 'Active' }).click();
	await expect(page.getByText('Walk the dog')).toBeHidden();
	await expect(page.getByText('Buy groceries')).toBeVisible();

	const late = page.waitForResponse((r) => r.url().includes('completed=true'));
	answer();
	await late;
	// Give the page time to (wrongly) apply the late response.
	await page.waitForTimeout(200);
	await expect(page.getByText('Walk the dog')).toBeHidden();
	await expect(page.getByText('Buy groceries')).toBeVisible();
});
