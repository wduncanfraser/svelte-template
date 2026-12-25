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

	it("limits the inputs to the contract's lengths", async () => {
		const user = userEvent.setup();
		render(TodoListCard, { list: baseList, onedit: async () => true, ondelete: () => {} });
		await user.click(screen.getByRole('button', { name: 'Edit Shopping' }));
		expect(screen.getByPlaceholderText('List name')).toHaveAttribute('maxlength', '255');
		expect(screen.getByPlaceholderText('Description (optional)')).toHaveAttribute(
			'maxlength',
			'1024'
		);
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
