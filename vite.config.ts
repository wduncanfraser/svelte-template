import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter({ fallback: 'index.html' }),
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:'],
					'connect-src': ['self']
				}
			}
		})
	],
	// Resolve Svelte's client build under jsdom; leave dev/build resolution untouched.
	resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
	server: {
		proxy: {
			'/api': { target: 'http://localhost:8080', changeOrigin: true },
			'/login': { target: 'http://localhost:8080', changeOrigin: true },
			'/logout': { target: 'http://localhost:8080', changeOrigin: true },
			'/callback': { target: 'http://localhost:8080', changeOrigin: true }
		}
	},
	test: {
		environment: 'jsdom',
		setupFiles: ['./src/test/setup.ts'],
		exclude: ['e2e/**', 'node_modules/**'],
		reporters: ['default', 'junit'],
		outputFile: { junit: 'test-results/junit.xml' },
		coverage: {
			provider: 'v8',
			reporter: ['lcov', 'text'],
			include: ['src/**/*.{ts,svelte}'],
			exclude: ['src/lib/generated/**', 'src/test/**']
		}
	}
});
