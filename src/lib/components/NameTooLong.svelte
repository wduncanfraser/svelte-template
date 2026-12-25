<script lang="ts">
	import { NAME_MAX_LENGTH, nameLength, nameTooLong } from '#lib/api/limits.ts';

	interface Props {
		/** The name being typed. */
		name: string;
		/** The hint's id, for the input's `aria-describedby`. */
		id: string;
	}

	const { name, id }: Props = $props();
</script>

{#if nameTooLong(name)}
	<p {id} class="text-xs text-red-500">
		Name is too long ({nameLength(name)}/{NAME_MAX_LENGTH}).
	</p>
{/if}
