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
- Logout: a button calling `logout()`, a `POST /logout` (the backend deletes the session and cookie, and answers 204)
- Auth state: detected by calling the API; a 401 means unauthenticated (the backend never redirects)

`src/lib/auth.svelte.ts` exports `checkAuth()`, `logout()` and `getAuthState()`. The root layout (`src/routes/+layout.svelte`) checks auth on mount and renders either the login screen or the app.

### Writes

- Updates and deletes send `If-Match: ifMatch(resource.version)`. Pass the whole resource to handlers (e.g. `ondelete(todo)`), not just its id, so the version travels with it. A 412 means it changed elsewhere: show the message and refetch.
- Creates send `'Idempotency-Key': keys.keyFor(body)` from an `idempotencyKeys()` per form, and call `keys.done()` on success.
- Set an `actionError` from `mutationError(result)` after every create, update and delete, and show it with `role="alert"`.

### Structure

```
src/lib/
  api/client.ts          # Configures generated client (baseUrl); ifMatch()
  api/idempotency.ts     # Idempotency keys for create forms
  api/problems.ts        # mutationError(): the message for a failed write
  auth.svelte.ts         # Auth state, checkAuth() and logout()
  contracts/todo.yaml    # OpenAPI contract (do not edit — update from backend)
  generated/todo/        # Generated API client (do not edit)
  components/
    TodoItem.svelte         # Single todo item (expand/toggle/delete)
    TodoItemList.svelte     # Todos within a specific list (CRUD)
    TodoListCard.svelte     # Single todo list row (inline edit/delete/link)
    TodoLists.svelte        # Todo lists index (CRUD)
    AllTodos.svelte         # Cross-list todos view (filter/toggle/delete)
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

Tests run in jsdom via Vitest (configured in the `test` block of `vite.config.ts`). The setup file at `src/test/setup.ts` imports `@testing-library/jest-dom` matchers. New test files go alongside their source file or under `src/test/`.

### Todo Feature (Removable)

The todo feature is self-contained in `src/lib/components/`, `src/routes/lists/`, `src/routes/todos/`, and `src/routes/+page.svelte`. Remove these and replace with your own feature when using this as a template.

### Deployment

Multi-stage Docker build: `node:24-alpine` builds the static assets, `nginx:alpine` serves them. nginx proxies `/api/`, `/login`, `/logout`, `/callback` to the backend.

Environment variables: `PUBLIC_API_BASE_URL` overrides the API base path (build-time). `BACKEND_HOST` and `BACKEND_PORT` set the nginx upstream (substituted at container startup via `envsubst`).
