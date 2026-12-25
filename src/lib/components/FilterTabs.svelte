<script lang="ts" module>
	export type Filter = 'all' | 'active' | 'completed';

	/** The `completed` query parameter for a filter: none for all. */
	export function completedParam(filter: Filter): boolean | undefined {
		return filter === 'all' ? undefined : filter === 'completed';
	}
</script>

<script lang="ts">
	interface Props {
		filter: Filter;
		/** Called after the filter changes, e.g. to go back to page 1. */
		onchange?: (filter: Filter) => void;
	}

	let { filter = $bindable(), onchange }: Props = $props();

	const filters: { label: string; value: Filter }[] = [
		{ label: 'All', value: 'all' },
		{ label: 'Active', value: 'active' },
		{ label: 'Completed', value: 'completed' }
	];
</script>

<div role="group" aria-label="Filter" class="flex gap-2">
	{#each filters as f (f.value)}
		<button
			type="button"
			aria-pressed={filter === f.value}
			onclick={() => {
				filter = f.value;
				onchange?.(f.value);
			}}
			class="rounded-md px-3 py-1 text-sm font-medium {filter === f.value
				? 'bg-indigo-100 text-indigo-700'
				: 'text-gray-500 hover:text-gray-700'}"
		>
			{f.label}
		</button>
	{/each}
</div>
