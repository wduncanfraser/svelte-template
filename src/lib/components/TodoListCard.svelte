<script lang="ts">
	import { resolve } from '$app/paths';
	import { nameTooLong } from '#lib/api/limits.ts';
	import NameTooLong from './NameTooLong.svelte';
	import type { TodoListResponse } from '#lib/api/client.ts';

	interface Props {
		list: TodoListResponse;
		/** Saves the edit; resolves whether it succeeded. */
		onedit: (list: TodoListResponse) => Promise<boolean>;
		ondelete: (list: TodoListResponse) => void;
		/** Disables editing and deleting, while a write is in flight. */
		disabled?: boolean;
	}

	const { list, onedit, ondelete, disabled = false }: Props = $props();

	let editing = $state(false);
	let editName = $state('');
	let editDescription = $state('');
	// The version the edit started from: the list can be reloaded while the form is open, and saving against the newer
	// version would overwrite a change this form never showed.
	let editVersion = $state(0);
	const hintId = $derived(`${list.id}-name-hint`);

	function startEdit() {
		editName = list.name;
		editDescription = list.description ?? '';
		editVersion = list.version;
		editing = true;
	}

	function cancelEdit() {
		editing = false;
	}

	async function submitEdit(event: SubmitEvent) {
		event.preventDefault();
		const name = editName.trim();
		if (!name) return;
		const saved = await onedit({
			...list,
			version: editVersion,
			name,
			description: editDescription.trim() || undefined
		});
		if (saved) {
			editing = false;
		} else if (list.version !== editVersion) {
			// Changed elsewhere (a 412): show the latest, to edit again. Otherwise keep what was typed.
			startEdit();
		}
	}
</script>

<li class="rounded-lg border border-gray-200 bg-white shadow-sm">
	{#if editing}
		<form onsubmit={submitEdit} class="flex items-center gap-2 px-4 py-3">
			<div class="flex flex-1 flex-col gap-1">
				<input
					type="text"
					bind:value={editName}
					placeholder="List name"
					aria-label="List name"
					aria-invalid={nameTooLong(editName)}
					aria-describedby={nameTooLong(editName) ? hintId : undefined}
					class="rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
				/>
				<NameTooLong name={editName} id={hintId} />
				<input
					type="text"
					bind:value={editDescription}
					placeholder="Description (optional)"
					aria-label="Description"
					class="rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
				/>
			</div>
			<button
				type="submit"
				disabled={disabled || !editName.trim() || nameTooLong(editName)}
				class="rounded-md bg-indigo-600 px-3 py-1 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
			>
				Save
			</button>
			<button
				type="button"
				onclick={cancelEdit}
				class="rounded-md px-3 py-1 text-sm font-medium text-gray-500 hover:text-gray-700"
			>
				Cancel
			</button>
		</form>
	{:else}
		<div class="flex items-center gap-3 px-4 py-3">
			<div class="flex-1 min-w-0">
				<a
					href={resolve('/lists/[listId]', { listId: list.id })}
					class="block text-sm font-medium text-indigo-600 hover:underline truncate"
				>
					{list.name}
				</a>
				{#if list.description}
					<p class="mt-0.5 truncate text-xs text-gray-500">{list.description}</p>
				{/if}
			</div>
			<button
				type="button"
				onclick={startEdit}
				{disabled}
				class="text-gray-400 hover:text-gray-600 text-sm disabled:opacity-40"
				aria-label="Edit {list.name}"
			>
				✎
			</button>
			<button
				type="button"
				onclick={() => ondelete(list)}
				{disabled}
				class="text-gray-400 hover:text-red-500 disabled:opacity-40"
				aria-label="Delete {list.name}"
			>
				&times;
			</button>
		</div>
	{/if}
</li>
