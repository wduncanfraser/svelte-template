# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Test Commands

```bash
pnpm dev              # Dev server at http://localhost:5173 (proxies /api/, /login, /logout, /callback to localhost:8080)
pnpm build            # Production static build → build/
pnpm preview          # Preview production build locally
pnpm test             # Run Vitest
pnpm test:coverage    # Run Vitest with coverage report
pnpm test -- <file>   # Run a single test file
pnpm test:e2e         # Run Playwright e2e tests
pnpm lint             # ESLint + Prettier check
pnpm format           # Prettier auto-fix
pnpm svelte-check     # TypeScript + Svelte type check
pnpm generate-api     # Regenerate API client from src/lib/contracts/todo.yaml
```

Requires the backend running at `http://localhost:8080` for `pnpm dev`. See the README for Docker full-stack setup.

## Architecture

SvelteKit SPA (adapter-static) served by nginx, consuming the Todo API via a generated TypeScript client.

SvelteKit 3: all SvelteKit, Vite and Vitest config lives in `vite.config.ts` (kit options go to the `sveltekit({...})` plugin; there is no `svelte.config.js` or `vitest.config.ts`). Import from `src/lib` via the `#lib/*` subpath import declared in `package.json`, including the file extension (e.g. `#lib/api/client.ts`); `$lib` no longer exists. Use `$app/state`, not the removed `$app/stores`.

### Code Generation (do not edit `src/lib/generated/`)

The OpenAPI contract lives at `src/lib/contracts/todo.yaml` — a committed copy of the backend's bundled spec. Update it manually when the backend publishes a new contract version, then run `pnpm generate-api` to regenerate the client. Commit both changes together. The [templates](https://github.com/wduncanfraser/templates) repository's drift check compares this copy with the backends' bundle every day, and opens a `drift` issue there while they differ.

After changing `src/lib/contracts/todo.yaml`, run:

```bash
pnpm generate-api
```

### Authentication

Auth is session-cookie based (httpOnly, set by the backend after Discord OAuth). The frontend never handles tokens directly.

- Login: link to `GET /login` (initiates Discord OAuth on the backend)
- Logout: a button calling `logout()`, a `POST /logout` (the backend deletes the session and cookie, and answers 204). `logout()` returns false if the request fails or isn't a 2xx; the layout then shows an alert and stays signed in
- Auth state: detected by calling the API; a 401 means unauthenticated (the backend never redirects). Any other failure, or no answer, is `unavailable`: the layout says so and offers Try again
- A 401 on any call through the generated client sets `signed-out` (the response interceptor in `src/lib/api/client.ts`), so a session that ends mid-use shows the sign-in screen

`src/lib/auth.svelte.ts` exports `checkAuth()`, `signedOut()`, `logout()` and `getAuthState()`, whose `status` is `checking`, `signed-in`, `signed-out` or `unavailable`. The root layout (`src/routes/+layout.svelte`) checks auth on mount and renders a screen for each.

### Writes

- Updates and deletes send `If-Match: ifMatch(resource.version)`. Pass the whole resource to handlers (e.g. `ondelete(todo)`), not just its id, so the version travels with it. A 412 means it changed elsewhere: show the message and refetch.
- Creates send `'Idempotency-Key': keys.keyFor(body)` from an `idempotencyKeys()` per form, and call `keys.done()` on success.
- Run every create, update and delete through the screen's `writes(reload)` (`src/lib/api/writes.svelte.ts`): `write.run(() => sdkCall(...))`. It sets `write.saving` while the request is in flight, keeps `write.error` from `mutationError(result)`, and reloads. Disable the screen's write controls while `write.saving` (rows take a `disabled` prop), and show `write.error` with `role="alert"`.
- Start each list fetch with `const current = requests.start()` (`requests = latest()`, `src/lib/api/latest.ts`) and return without touching state if `!current()` once it answers, so a slow response can't replace a newer one.
- After a fetch, set `page = lastPage(page, totalPages, rows.length)` (`src/lib/api/paging.ts`), so deleting the last item on the last page moves back a page.
- Give each input an `aria-label`, and name row buttons after their row (`Delete <name>`).

### Structure

```
src/lib/
  api/base.ts            # API_BASE_URL: the API is on the app's own origin
  api/client.ts          # Configures generated client; signs out on a 401; ifMatch()
  api/idempotency.ts     # Idempotency keys for create forms
  api/problems.ts        # mutationError(): the message for a failed write
  api/latest.ts          # latest(): drop a response a newer fetch has replaced
  api/paging.ts          # lastPage(): stay on a page that exists after a delete
  api/writes.svelte.ts   # writes(): a screen's writes, with `saving` and the error
  auth.svelte.ts         # Auth status, checkAuth(), signedOut() and logout()
  contracts/todo.yaml    # OpenAPI contract (do not edit — update from backend)
  generated/todo/        # Generated API client (do not edit)
  components/
    TodoItem.svelte         # Single todo item (expand/toggle/delete)
    TodoItemList.svelte     # Todos within a specific list (CRUD)
    TodoListCard.svelte     # Single todo list row (inline edit/delete/link)
    TodoLists.svelte        # Todo lists index (CRUD)
    AllTodos.svelte         # Cross-list todos view (filter/toggle/delete)
    FilterTabs.svelte       # All/Active/Completed filter (aria-pressed)
    Pager.svelte            # Prev/Next pagination
src/routes/
  +layout.ts                # Disables SSR (SPA mode)
  +layout.svelte            # Auth gate + app shell with nav
  +page.svelte              # Todo lists index page
  +error.svelte
  lists/[listId]/
    +page.svelte            # Todos within a specific list
  todos/
    +page.svelte            # All todos across lists
```

### Testing

Unit tests run in jsdom via Vitest (configured in the `test` block of `vite.config.ts`). End-to-end tests (`e2e/`) run in Playwright against the dev server, with the API mocked by `page.route` (`e2e/fixtures.ts`). The setup file at `src/test/setup.ts` imports `@testing-library/jest-dom` matchers. New test files go alongside their source file or under `src/test/`.

### Todo Feature (Removable)

The todo feature is self-contained in `src/lib/components/`, `src/routes/lists/`, `src/routes/todos/`, and `src/routes/+page.svelte`. Remove these and replace with your own feature when using this as a template.

### Deployment

Multi-stage Docker build: `node` builds the static assets, and `nginxinc/nginx-unprivileged` serves them as a non-root user on port 8080 (compose maps it to 80). Image tags are pinned in full so Dependabot can bump them. nginx (`nginx/default.conf.template`) proxies `/api/` and exactly `/login`, `/logout` and `/callback` to the backend, with the shared settings in `nginx/proxy.conf` (copied outside `conf.d`, which nginx loads on its own; its `client_max_body_size` of 64 MiB leaves the body limit to the backend); it forwards the `X-Forwarded-Proto` an ingress set, or its own scheme. Only `/_app/immutable/` is cached long-term. Security headers are in `nginx/security-headers.conf`, included at server level and again in every location with its own `add_header` (which drops the server's); `server_tokens` is off. Its CSP sets only what a `<meta>` policy can't (`frame-ancestors`, `base-uri`, `form-action`, `object-src`); scripts, styles and connections are SvelteKit's `<meta>` policy (`csp` in `vite.config.ts`, hash mode, so the inline startup script is allowed by hash). A new external origin (a CDN, an analytics endpoint) must be added to those directives. HSTS belongs where TLS ends, not here.

The app calls the API on its own origin (`API_BASE_URL` in `src/lib/api/base.ts`); there's no build-time setting. `BACKEND_HOST` and `BACKEND_PORT` set the nginx upstream (substituted at container startup via `envsubst`). The upstream's `server ... resolve` re-resolves the host with the container's own DNS servers (`NGINX_ENTRYPOINT_LOCAL_RESOLVERS` in the Dockerfile), so a replaced backend is reached without a restart. Those lookups don't apply the search domains in `/etc/resolv.conf`, so `nginx/backend-host.envsh` (run by the image's entrypoint before the template is rendered) expands a `BACKEND_HOST` that only resolves with one, such as a cluster's `todo-backend` or `todo-backend.other-ns`, and warns when it doesn't resolve at all.
