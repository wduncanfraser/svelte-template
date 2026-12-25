<script lang="ts">
	import {
		createTodoList,
		deleteTodoList,
		ifMatch,
		listTodoLists,
		updateTodoList
	} from '#lib/api/client.ts';
	import { nameTooLong } from '#lib/api/limits.ts';
	import { idempotencyKeys } from '#lib/api/idempotency.ts';
	import { latest } from '#lib/api/latest.ts';
	import { lastPage } from '#lib/api/paging.ts';
	import { writes } from '#lib/api/writes.svelte.ts';
	import type { TodoListResponse } from '#lib/api/client.ts';
	import NameTooLong from './NameTooLong.svelte';
	import Pager from './Pager.svelte';
	import TodoListCard from './TodoListCard.svelte';

	let lists = $state<TodoListResponse[]>([]);
	let page = $state(1);
	let totalPages = $state(1);
	let newListName = $state('');
	let newListDescription = $state('');
	let loading = $state(true);
	let error = $state<string | null>(null);
	const requests = latest();
	const createKeys = idempotencyKeys();

	async function fetchLists(currentPage: number = page) {
		const current = requests.start();
		loading = true;
		error = null;
		const result = await listTodoLists({ query: { page: currentPage } });
		// A newer fetch has started (another page or filter): its answer is the one to show.
		if (!current()) return;
		if (result.data) {
			lists = result.data.data;
			totalPages = result.data.pagination.totalPages;
			page = lastPage(currentPage, totalPages, lists.length);
		} else {
			error = 'Failed to load lists.';
		}
		loading = false;
	}

	const write = writes(() => fetchLists());

	async function handleCreate(event: SubmitEvent) {
		event.preventDefault();
		const name = newListName.trim();
		if (!name || write.saving) return;
		const body = { name, description: newListDescription.trim() || null };
		const created = await write.run(() =>
			createTodoList({ body, headers: { 'Idempotency-Key': createKeys.keyFor(body) } })
		);
		if (created) {
			createKeys.done();
			newListName = '';
			newListDescription = '';
		}
	}

	async function handleEdit(updated: TodoListResponse): Promise<boolean> {
		return write.run(() =>
			updateTodoList({
				path: { 'list-id': updated.id },
				body: { name: updated.name, description: updated.description },
				headers: { 'If-Match': ifMatch(updated.version) }
			})
		);
	}

	async function handleDelete(list: TodoListResponse) {
		await write.run(() =>
			deleteTodoList({
				path: { 'list-id': list.id },
				headers: { 'If-Match': ifMatch(list.version) }
			})
		);
	}

	$effect(() => {
		fetchLists(page);
	});
</script>

<div class="space-y-6">
	<form onsubmit={handleCreate} class="space-y-2">
		<div class="flex gap-2">
			<input
				type="text"
				bind:value={newListName}
				readonly={write.saving}
				placeholder="New list name…"
				aria-label="New list name"
				aria-invalid={nameTooLong(newListName)}
				aria-describedby={nameTooLong(newListName) ? 'new-list-name-hint' : undefined}
				class="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
			/>
			<button
				type="submit"
				class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
				disabled={write.saving || !newListName.trim() || nameTooLong(newListName)}
			>
				Add
			</button>
		</div>
		<NameTooLong name={newListName} id="new-list-name-hint" />
		<input
			type="text"
			bind:value={newListDescription}
			readonly={write.saving}
			placeholder="Description (optional)"
			aria-label="New list description"
			class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
		/>
	</form>

	{#if write.error}
		<p role="alert" class="text-center text-sm text-red-500">{write.error}</p>
	{/if}

	{#if loading && !write.saving}
		<p role="status" class="text-center text-sm text-gray-400">Loading…</p>
	{:else if error}
		<p role="alert" class="text-center text-sm text-red-500">{error}</p>
	{:else if lists.length === 0}
		<p role="status" class="text-center text-sm text-gray-400">No lists yet.</p>
	{:else}
		<ul class="space-y-2">
			{#each lists as list (list.id)}
				<TodoListCard {list} onedit={handleEdit} ondelete={handleDelete} disabled={write.saving} />
			{/each}
		</ul>
	{/if}

	<Pager bind:page {totalPages} onchange={write.clearError} />
</div>
