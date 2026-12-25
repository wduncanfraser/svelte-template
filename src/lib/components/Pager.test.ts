import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Pager from './Pager.svelte';

describe('Pager', () => {
	afterEach(() => cleanup());

	it('shows nothing for a single page', () => {
		render(Pager, { page: 1, totalPages: 1 });
		expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
	});

	it('disables Prev on the first page', () => {
		render(Pager, { page: 1, totalPages: 3 });
		expect(screen.getByRole('button', { name: '← Prev' })).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Next →' })).toBeEnabled();
		expect(screen.getByRole('status')).toHaveTextContent('Page 1 of 3');
	});

	it('disables Next on the last page', () => {
		render(Pager, { page: 3, totalPages: 3 });
		expect(screen.getByRole('button', { name: '← Prev' })).toBeEnabled();
		expect(screen.getByRole('button', { name: 'Next →' })).toBeDisabled();
	});

	it('reports a move to another page', async () => {
		const user = userEvent.setup();
		const onchange = vi.fn();
		render(Pager, { page: 2, totalPages: 3, onchange });
		await user.click(screen.getByRole('button', { name: 'Next →' }));
		expect(onchange).toHaveBeenLastCalledWith(3);
		await user.click(screen.getByRole('button', { name: '← Prev' }));
		expect(onchange).toHaveBeenLastCalledWith(2);
	});
});
