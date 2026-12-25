<script lang="ts">
	import { deleteTodoInList, ifMatch, listTodos, updateTodoInList } from '#lib/api/client.ts';
	import { latest } from '#lib/api/latest.ts';
	import { lastPage } from '#lib/api/paging.ts';
	import { writes } from '#lib/api/writes.svelte.ts';
	import type { TodoResponse } from '#lib/api/client.ts';
	import FilterTabs, { completedParam, type Filter } from './FilterTabs.svelte';
	import Pager from './Pager.svelte';
	import TodoItem from './TodoItem.svelte';

	let todos = $state<TodoResponse[]>([]);
	let filter = $state<Filter>('all');
	let page = $state(1);
	let totalPages = $state(1);
	let loading = $state(true);
	let error = $state<string | null>(null);
	const requests = latest();

	async function fetchTodos(currentFilter: Filter = filter, currentPage: number = page) {
		const current = requests.start();
		loading = true;
		error = null;
		const result = await listTodos({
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

	async function handleToggle(todo: TodoResponse) {
		await write.run(() =>
			updateTodoInList({
				path: { 'list-id': todo.todoListId, 'todo-id': todo.id },
				body: { name: todo.name, completed: !todo.completed },
				headers: { 'If-Match': ifMatch(todo.version) }
			})
		);
	}

	async function handleDelete(todo: TodoResponse) {
		await write.run(() =>
			deleteTodoInList({
				path: { 'list-id': todo.todoListId, 'todo-id': todo.id },
				headers: { 'If-Match': ifMatch(todo.version) }
			})
		);
	}

	$effect(() => {
		fetchTodos(filter, page);
	});
</script>

<div class="space-y-6">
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
		<p role="status" class="text-center text-sm text-gray-400">No todos found.</p>
	{:else}
		<ul class="space-y-2">
			{#each todos as todo (todo.id)}
				<TodoItem {todo} ontoggle={handleToggle} ondelete={handleDelete} disabled={write.saving} />
			{/each}
		</ul>
	{/if}

	<Pager bind:page {totalPages} onchange={write.clearError} />
</div>
