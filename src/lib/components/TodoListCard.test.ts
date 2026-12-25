import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TodoListCard from './TodoListCard.svelte';

const baseList = {
	id: 'list-1',
	name: 'Shopping',
	description: 'Weekly grocery shopping',
	createdBy: 'user-1',
	createdAt: '2024-01-15T10:00:00Z',
	updatedAt: '2024-01-16T12:30:00Z',
	version: 2
};

const listWithoutDescription = {
	id: 'list-2',
	name: 'Shopping',
	createdBy: 'user-1',
	createdAt: '2024-01-15T10:00:00Z',
	updatedAt: '2024-01-16T12:30:00Z',
	version: 2
};

describe('TodoListCard', () => {
	afterEach(() => cleanup());

	it('renders the list name', () => {
		render(TodoListCard, { list: baseList, onedit: async () => true, ondelete: () => {} });
		expect(screen.getByText('Shopping')).toBeInTheDocument();
	});

	it('renders a link to the list detail page', () => {
		render(TodoListCard, { list: baseList, onedit: async () => true, ondelete: () => {} });
		const link = screen.getByRole('link', { name: 'Shopping' });
		expect(link).toHaveAttribute('href', '/lists/list-1');
	});

	it('renders the description when present', () => {
		render(TodoListCard, { list: baseList, onedit: async () => true, ondelete: () => {} });
		expect(screen.getByText('Weekly grocery shopping')).toBeInTheDocument();
	});

	it('omits the description when absent', () => {
		render(TodoListCard, {
			list: listWithoutDescription,
			onedit: async () => true,
			ondelete: () => {}
		});
		expect(screen.queryByText('Weekly grocery shopping')).not.toBeInTheDocument();
	});

	it('calls ondelete with the list when the delete button is clicked', async () => {
		const user = userEvent.setup();
		const ondelete = vi.fn();
		render(TodoListCard, { list: baseList, onedit: async () => true, ondelete });
		await user.click(screen.getByRole('button', { name: 'Delete Shopping' }));
		expect(ondelete).toHaveBeenCalledWith(baseList);
	});

	it('shows an edit form when the edit button is clicked', async () => {
		const user = userEvent.setup();
		render(TodoListCard, { list: baseList, onedit: async () => true, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
	});

	it('calls onedit with updated list on save', async () => {
		const user = userEvent.setup();
		const onedit = vi.fn(async () => true);
		render(TodoListCard, { list: baseList, onedit, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		const nameInput = screen.getByPlaceholderText('List name');
		await user.clear(nameInput);
		await user.type(nameInput, 'Errands');
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(onedit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Errands' }));
		expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
	});

	it('stays open with what was typed when the save fails', async () => {
		const user = userEvent.setup();
		render(TodoListCard, { list: baseList, onedit: async () => false, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		const nameInput = screen.getByPlaceholderText('List name');
		await user.clear(nameInput);
		await user.type(nameInput, 'Errands');
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(screen.getByPlaceholderText('List name')).toHaveValue('Errands');
	});

	it('saves against the version the edit started from, not one reloaded since', async () => {
		const user = userEvent.setup();
		const onedit = vi.fn(async () => true);
		const { rerender } = render(TodoListCard, { list: baseList, onedit, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		// Another write on the screen reloads the list while the form is open.
		await rerender({ list: { ...baseList, name: 'Groceries', version: 3 } });
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(onedit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Shopping', version: 2 }));
	});

	it('shows the latest when the save fails because the list changed elsewhere', async () => {
		const user = userEvent.setup();
		const onedit = async () => {
			// The 412's reload brings the other change.
			await view.rerender({ list: { ...baseList, name: 'Groceries', version: 3 } });
			return false;
		};
		const view = render(TodoListCard, { list: baseList, onedit, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		await user.type(screen.getByPlaceholderText('List name'), ' list');
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(screen.getByPlaceholderText('List name')).toHaveValue('Groceries');
	});

	it('takes a name as long as the contract allows, counting characters, and no longer', async () => {
		const user = userEvent.setup();
		render(TodoListCard, { list: baseList, onedit: async () => true, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		const nameInput = screen.getByPlaceholderText('List name');
		await user.clear(nameInput);
		await user.click(nameInput);
		await user.paste('😀'.repeat(255));
		expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
		await user.type(nameInput, '!');
		expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
		expect(nameInput).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByText('Name is too long (256/255).')).toBeInTheDocument();
	});

	it('takes a description of any length', async () => {
		const user = userEvent.setup();
		const onedit = vi.fn(async () => true);
		render(TodoListCard, { list: baseList, onedit, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		const description = screen.getByPlaceholderText('Description (optional)');
		await user.clear(description);
		await user.click(description);
		await user.paste('d'.repeat(2000));
		await user.click(screen.getByRole('button', { name: 'Save' }));
		expect(onedit).toHaveBeenCalledWith(expect.objectContaining({ description: 'd'.repeat(2000) }));
	});

	it('cancels editing without calling onedit', async () => {
		const user = userEvent.setup();
		const onedit = vi.fn();
		render(TodoListCard, { list: baseList, onedit, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		await user.click(screen.getByRole('button', { name: 'Cancel' }));
		expect(onedit).not.toHaveBeenCalled();
		expect(screen.getByText('Shopping')).toBeInTheDocument();
	});

	it('disables editing and deleting while a write is in flight', () => {
		render(TodoListCard, {
			list: baseList,
			onedit: async () => true,
			ondelete: () => {},
			disabled: true
		});
		expect(screen.getByRole('button', { name: 'Edit Shopping' })).toBeDisabled();
		expect(screen.getByRole('button', { name: 'Delete Shopping' })).toBeDisabled();
	});
});
