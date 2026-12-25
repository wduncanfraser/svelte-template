<script lang="ts">
	import { nameTooLong } from '#lib/api/limits.ts';
	import {
		createTodoInList,
		deleteTodoInList,
		ifMatch,
		listTodosInList,
		updateTodoInList
	} from '#lib/api/client.ts';
	import { idempotencyKeys } from '#lib/api/idempotency.ts';
	import { latest } from '#lib/api/latest.ts';
	import { lastPage } from '#lib/api/paging.ts';
	import { writes } from '#lib/api/writes.svelte.ts';
	import type { TodoResponse } from '#lib/api/client.ts';
	import FilterTabs, { completedParam, type Filter } from './FilterTabs.svelte';
	import NameTooLong from './NameTooLong.svelte';
	import Pager from './Pager.svelte';
	import TodoItem from './TodoItem.svelte';

	interface Props {
		listId: string;
	}

	const { listId }: Props = $props();

	let todos = $state<TodoResponse[]>([]);
	let filter = $state<Filter>('all');
	let page = $state(1);
	let totalPages = $state(1);
	let newTodoName = $state('');
	let loading = $state(true);
	let error = $state<string | null>(null);
	const requests = latest();
	const createKeys = idempotencyKeys();

	async function fetchTodos(currentFilter: Filter = filter, currentPage: number = page) {
		const current = requests.start();
		loading = true;
		error = null;
		const result = await listTodosInList({
			path: { 'list-id': listId },
			query: { completed: completedParam(currentFilter), page: currentPage }
		});
		// A newer fetch has started (another page or filter): its answer is the one to show.
		if (!current()) return;
		if (result.data) {
			todos = result.data.data;
			totalPages = result.data.pagination.totalPages;
			page = lastPage(currentPage, totalPages, todos.length);
		} else {
			error = 'Failed to load todos.';
		}
		loading = false;
	}

	const write = writes(() => fetchTodos());

	async function handleCreate(event: SubmitEvent) {
		event.preventDefault();
		const name = newTodoName.trim();
		if (!name || write.saving) return;
		const body = { name };
		const created = await write.run(() =>
			createTodoInList({
				path: { 'list-id': listId },
				body,
				headers: { 'Idempotency-Key': createKeys.keyFor(body) }
			})
		);
		if (created) {
			createKeys.done();
			newTodoName = '';
		}
	}

	async function handleToggle(todo: TodoResponse) {
		await write.run(() =>
			updateTodoInList({
				path: { 'list-id': listId, 'todo-id': todo.id },
				body: { name: todo.name, completed: !todo.completed },
				headers: { 'If-Match': ifMatch(todo.version) }
			})
		);
	}

	async function handleDelete(todo: TodoResponse) {
		await write.run(() =>
			deleteTodoInList({
				path: { 'list-id': listId, 'todo-id': todo.id },
				headers: { 'If-Match': ifMatch(todo.version) }
			})
		);
	}

	$effect(() => {
		fetchTodos(filter, page);
	});
</script>

<div class="space-y-6">
	<form onsubmit={handleCreate} class="space-y-1">
		<div class="flex gap-2">
			<input
				type="text"
				bind:value={newTodoName}
				readonly={write.saving}
				placeholder="Add a new todo…"
				aria-label="New todo"
				aria-invalid={nameTooLong(newTodoName)}
				aria-describedby={nameTooLong(newTodoName) ? 'new-todo-name-hint' : undefined}
				class="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
			/>
			<button
				type="submit"
				class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
				disabled={write.saving || !newTodoName.trim() || nameTooLong(newTodoName)}
			>
				Add
			</button>
		</div>
		<NameTooLong name={newTodoName} id="new-todo-name-hint" />
	</form>

	<FilterTabs
		bind:filter
		onchange={() => {
			page = 1;
			write.clearError();
		}}
	/>

	{#if write.error}
		<p role="alert" class="text-center text-sm text-red-500">{write.error}</p>
	{/if}

	{#if loading && !write.saving}
		<p role="status" class="text-center text-sm text-gray-400">Loading…</p>
	{:else if error}
		<p role="alert" class="text-center text-sm text-red-500">{error}</p>
	{:else if todos.length === 0}
		<p role="status" class="text-center text-sm text-gray-400">No todos yet.</p>
	{:else}
		<ul class="space-y-2">
			{#each todos as todo (todo.id)}
				<TodoItem {todo} ontoggle={handleToggle} ondelete={handleDelete} disabled={write.saving} />
			{/each}
		</ul>
	{/if}

	<Pager bind:page {totalPages} onchange={write.clearError} />
</div>
