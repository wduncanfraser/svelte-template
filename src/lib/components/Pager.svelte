<script lang="ts">
	interface Props {
		page: number;
		totalPages: number;
		/** Called after the user moves to another page. */
		onchange?: (page: number) => void;
	}

	let { page = $bindable(), totalPages, onchange }: Props = $props();

	function go(to: number) {
		page = to;
		onchange?.(to);
	}
</script>

{#if totalPages > 1}
	<nav aria-label="Pagination" class="flex items-center justify-center gap-4">
		<button
			type="button"
			onclick={() => go(page - 1)}
			disabled={page <= 1}
			class="rounded-md px-3 py-1 text-sm font-medium text-gray-500 hover:text-gray-700 disabled:opacity-40"
		>
			← Prev
		</button>
		<span role="status" class="text-sm text-gray-500">Page {page} of {totalPages}</span>
		<button
			type="button"
			onclick={() => go(page + 1)}
			disabled={page >= totalPages}
			class="rounded-md px-3 py-1 text-sm font-medium text-gray-500 hover:text-gray-700 disabled:opacity-40"
		>
			Next →
		</button>
	</nav>
{/if}
