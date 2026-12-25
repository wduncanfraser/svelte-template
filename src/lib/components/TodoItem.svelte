<script lang="ts">
	import { resolve } from '$app/paths';
	import type { TodoResponse } from '#lib/api/client.ts';

	interface Props {
		todo: TodoResponse;
		ontoggle: (todo: TodoResponse) => void;
		ondelete: (todo: TodoResponse) => void;
		/**
		 * Disables the checkbox and delete button, while a write is in flight. The checkbox is only marked disabled
		 * (`aria-disabled`): disabling the focused element would send the keyboard's focus back to the top of the page.
		 */
		disabled?: boolean;
	}

	const { todo, ontoggle, ondelete, disabled = false }: Props = $props();
	const detailsId = $props.id();

	let expanded = $state(false);

	function formatDate(iso: string): string {
		return new Intl.DateTimeFormat(undefined, {
			dateStyle: 'medium',
			timeStyle: 'short'
		}).format(new Date(iso));
	}
</script>

<li class="rounded-lg border border-gray-200 bg-white shadow-sm">
	<div class="flex items-center gap-3 px-4 py-3">
		<input
			type="checkbox"
			checked={todo.completed}
			aria-disabled={disabled}
			onchange={(event) => {
				// Show the saved state until the reload brings the new one: if the update fails, the reloaded value
				// is unchanged, and the box would otherwise stay flipped.
				event.currentTarget.checked = todo.completed;
				if (!disabled) ontoggle(todo);
			}}
			aria-label={todo.completed ? `Mark ${todo.name} not complete` : `Mark ${todo.name} complete`}
			class="size-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
		/>
		<button
			type="button"
			onclick={() => (expanded = !expanded)}
			aria-expanded={expanded}
			aria-controls={expanded ? detailsId : undefined}
			class="flex flex-1 items-center justify-between gap-2 text-left text-sm"
		>
			<span class={todo.completed ? 'text-gray-400 line-through' : 'text-gray-900'}>
				{todo.name}
			</span>
			<span aria-hidden="true" class="text-gray-400">{expanded ? '▴' : '▾'}</span>
		</button>
		<button
			type="button"
			onclick={() => ondelete(todo)}
			{disabled}
			class="text-gray-400 hover:text-red-500 disabled:opacity-40"
			aria-label="Delete {todo.name}"
		>
			&times;
		</button>
	</div>
	{#if expanded}
		<div id={detailsId} class="border-t border-gray-100 px-4 py-3">
			<dl class="space-y-1 text-xs text-gray-500">
				<div class="flex gap-2">
					<dt class="font-medium">List</dt>
					<dd>
						<a
							href={resolve('/lists/[listId]', { listId: todo.todoListId })}
							class="text-indigo-600 hover:underline"
						>
							{todo.todoListId}
						</a>
					</dd>
				</div>
				<div class="flex gap-2">
					<dt class="font-medium">Created by</dt>
					<dd>{todo.createdBy}</dd>
				</div>
				<div class="flex gap-2">
					<dt class="font-medium">Created</dt>
					<dd>{formatDate(todo.createdAt)}</dd>
				</div>
				<div class="flex gap-2">
					<dt class="font-medium">Updated</dt>
					<dd>{formatDate(todo.updatedAt)}</dd>
				</div>
				{#if todo.completedAt}
					<div class="flex gap-2">
						<dt class="font-medium">Completed</dt>
						<dd>{formatDate(todo.completedAt)}</dd>
					</div>
				{/if}
			</dl>
		</div>
	{/if}
</li>
