<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getTodoList } from '#lib/api/client.ts';
	import type { TodoListResponse } from '#lib/api/client.ts';
	import TodoItemList from '#lib/components/TodoItemList.svelte';

	type ListState =
		| { status: 'loading' }
		| { status: 'found'; list: TodoListResponse }
		| { status: 'not-found' }
		| { status: 'failed' };

	let listState = $state<ListState>({ status: 'loading' });

	$effect(() => {
		const listId = page.params.listId;
		listState = { status: 'loading' };
		if (!listId) return;
		getTodoList({ path: { 'list-id': listId } }).then((result) => {
			// A later navigation may have started another load: keep only the current list's answer.
			if (page.params.listId !== listId) return;
			if (result.data) listState = { status: 'found', list: result.data };
			// The API answers 404 both for a list that doesn't exist and for one the user can't see.
			else if (result.response?.status === 404) listState = { status: 'not-found' };
			else listState = { status: 'failed' };
		});
	});
</script>

{#if listState.status === 'loading'}
	<p role="status" class="text-center text-sm text-gray-400">Loading…</p>
{:else if listState.status === 'not-found'}
	<div role="alert" class="text-center">
		<p class="mb-4 text-sm text-gray-600">
			This list doesn't exist, or you don't have access to it.
		</p>
		<a href={resolve('/')} class="text-sm font-medium text-indigo-600 hover:underline">
			Back to My Lists
		</a>
	</div>
{:else if listState.status === 'failed'}
	<p role="alert" class="text-center text-sm text-red-500">Couldn't load this list.</p>
{:else}
	<div class="mb-6">
		<h2 class="text-lg font-semibold text-gray-900">{listState.list.name}</h2>
		{#if listState.list.description}
			<p class="mt-1 text-sm text-gray-500">{listState.list.description}</p>
		{/if}
	</div>
	{#key listState.list.id}
		<TodoItemList listId={listState.list.id} />
	{/key}
{/if}
