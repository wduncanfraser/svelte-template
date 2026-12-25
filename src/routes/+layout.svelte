<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { checkAuth, getAuthState, logout } from '#lib/auth.svelte.ts';

	const { children } = $props();

	const auth = getAuthState();

	const listsHref = resolve('/');
	const todosHref = resolve('todos');

	let signingOut = $state(false);
	let retrying = $state(false);

	async function retry() {
		retrying = true;
		await checkAuth();
		retrying = false;
	}
	let logoutFailed = $state(false);

	async function handleLogout() {
		signingOut = true;
		logoutFailed = false;
		logoutFailed = !(await logout());
		signingOut = false;
	}

	onMount(async () => {
		await checkAuth();
	});
</script>

{#if auth.status === 'checking'}
	<div class="flex min-h-screen items-center justify-center bg-gray-50">
		<p class="text-gray-500">Loading…</p>
	</div>
{:else if auth.status === 'unavailable'}
	<div class="flex min-h-screen items-center justify-center bg-gray-50">
		<div class="text-center" role="alert">
			<h1 class="mb-4 text-2xl font-bold text-gray-900">Todo App</h1>
			<p class="mb-6 text-gray-600">Can't reach the server right now.</p>
			<button
				type="button"
				onclick={retry}
				disabled={retrying}
				class="rounded-md bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
			>
				{retrying ? 'Trying…' : 'Try again'}
			</button>
		</div>
	</div>
{:else if auth.status === 'signed-out'}
	<div class="flex min-h-screen items-center justify-center bg-gray-50">
		<div class="text-center">
			<h1 class="mb-4 text-2xl font-bold text-gray-900">Todo App</h1>
			<p class="mb-6 text-gray-600">Sign in to manage your todos.</p>
			<a
				href="/login"
				rel="external"
				class="rounded-md bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
			>
				Login with Discord
			</a>
		</div>
	</div>
{:else}
	<div class="min-h-screen bg-gray-50">
		<header class="border-b border-gray-200 bg-white shadow-sm">
			<div class="mx-auto flex max-w-2xl items-center justify-between px-4 py-4">
				<div class="flex items-center gap-6">
					<h1 class="text-xl font-bold text-gray-900">Todo App</h1>
					<nav class="flex gap-4 text-sm">
						<a
							href={listsHref}
							aria-current={page.url.pathname === listsHref ? 'page' : undefined}
							class={page.url.pathname === listsHref
								? 'font-medium text-indigo-600'
								: 'text-gray-500 hover:text-gray-700'}
						>
							My Lists
						</a>
						<a
							href={todosHref}
							aria-current={page.url.pathname === todosHref ? 'page' : undefined}
							class={page.url.pathname === todosHref
								? 'font-medium text-indigo-600'
								: 'text-gray-500 hover:text-gray-700'}
						>
							All Todos
						</a>
					</nav>
				</div>
				<div class="flex items-center gap-3">
					{#if logoutFailed}
						<p role="alert" class="text-sm text-red-600">Couldn't sign out. Try again.</p>
					{/if}
					<button
						type="button"
						onclick={handleLogout}
						disabled={signingOut}
						class="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-50"
					>
						Logout
					</button>
				</div>
			</div>
		</header>
		<main class="mx-auto max-w-2xl px-4 py-8">
			{@render children()}
		</main>
	</div>
{/if}
