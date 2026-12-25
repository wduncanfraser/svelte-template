import { cleanup, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TodoItem from './TodoItem.svelte';

const baseTodo = {
	id: '1',
	todoListId: 'list-1',
	name: 'Cook dinner',
	completed: false,
	createdBy: 'user-1',
	createdAt: '2024-01-15T10:00:00Z',
	updatedAt: '2024-01-16T12:30:00Z',
	version: 2
};

const completedTodo = {
	...baseTodo,
	completed: true,
	completedAt: '2024-01-17T08:45:00Z'
};

describe('TodoItem', () => {
	afterEach(() => cleanup());

	it('renders the todo name', () => {
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		expect(screen.getByText('Cook dinner')).toBeInTheDocument();
	});

	it('renders a checked checkbox for completed todos', () => {
		render(TodoItem, { todo: completedTodo, ontoggle: () => {}, ondelete: () => {} });
		expect(screen.getByRole('checkbox')).toBeChecked();
	});

	it('renders an unchecked checkbox for incomplete todos', () => {
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		expect(screen.getByRole('checkbox')).not.toBeChecked();
	});

	it('calls ontoggle with the todo when the checkbox is clicked', async () => {
		const user = userEvent.setup();
		const ontoggle = vi.fn();
		render(TodoItem, { todo: baseTodo, ontoggle, ondelete: () => {} });
		await user.click(screen.getByRole('checkbox'));
		expect(ontoggle).toHaveBeenCalledExactlyOnceWith(baseTodo);
	});

	it('shows the saved state until the todo changes, so a failed toggle leaves it as it was', async () => {
		const user = userEvent.setup();
		const { rerender } = render(TodoItem, {
			todo: baseTodo,
			ontoggle: () => {},
			ondelete: () => {}
		});
		await user.click(screen.getByRole('checkbox'));
		expect(screen.getByRole('checkbox')).not.toBeChecked();
		await rerender({ todo: completedTodo, ontoggle: () => {}, ondelete: () => {} });
		expect(screen.getByRole('checkbox')).toBeChecked();
	});

	it('calls ondelete with the todo when the delete button is clicked', async () => {
		const user = userEvent.setup();
		const ondelete = vi.fn();
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete });
		await user.click(screen.getByRole('button', { name: 'Delete Cook dinner' }));
		expect(ondelete).toHaveBeenCalledExactlyOnceWith(baseTodo);
	});

	it('hides the detail panel by default', () => {
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		expect(screen.queryByText('Created')).not.toBeInTheDocument();
	});

	it('shows the detail panel when the name is clicked', async () => {
		const user = userEvent.setup();
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		await user.click(screen.getByText('Cook dinner'));
		expect(screen.getByText('Created')).toBeInTheDocument();
		expect(screen.getByText('Updated')).toBeInTheDocument();
	});

	it('reports whether the details are expanded', async () => {
		const user = userEvent.setup();
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		const toggle = screen.getByRole('button', { name: 'Cook dinner' });
		expect(toggle).toHaveAttribute('aria-expanded', 'false');
		// It controls the details only while they're shown: a reference to a missing element would be broken.
		expect(toggle).not.toHaveAttribute('aria-controls');
		await user.click(toggle);
		expect(toggle).toHaveAttribute('aria-expanded', 'true');
		expect(document.getElementById(toggle.getAttribute('aria-controls') ?? '')).toBeInTheDocument();
		expect(screen.getByText('Created')).toBeInTheDocument();
	});

	it('names its checkbox after the todo', () => {
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		expect(screen.getByRole('checkbox', { name: 'Mark Cook dinner complete' })).toBeInTheDocument();
	});

	it('disables its checkbox and delete button while a write is in flight', async () => {
		const user = userEvent.setup();
		const ontoggle = vi.fn();
		render(TodoItem, { todo: baseTodo, ontoggle, ondelete: () => {}, disabled: true });
		const checkbox = screen.getByRole('checkbox');
		await user.click(checkbox);
		expect(ontoggle).not.toHaveBeenCalled();
		expect(checkbox).not.toBeChecked();
		// Only marked disabled, so it keeps the keyboard's focus.
		expect(checkbox).toHaveAttribute('aria-disabled', 'true');
		expect(checkbox).toBeEnabled();
		expect(screen.getByRole('button', { name: 'Delete Cook dinner' })).toBeDisabled();
	});

	it('collapses the detail panel on second click', async () => {
		const user = userEvent.setup();
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		await user.click(screen.getByText('Cook dinner'));
		await user.click(screen.getByText('Cook dinner'));
		expect(screen.queryByText('Created')).not.toBeInTheDocument();
	});

	it('shows completedAt in the detail panel for completed todos', async () => {
		const user = userEvent.setup();
		render(TodoItem, { todo: completedTodo, ontoggle: () => {}, ondelete: () => {} });
		await user.click(screen.getByText('Cook dinner'));
		expect(screen.getByText('Completed')).toBeInTheDocument();
	});

	it('omits completedAt from the detail panel for incomplete todos', async () => {
		const user = userEvent.setup();
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		await user.click(screen.getByText('Cook dinner'));
		expect(screen.queryByText('Completed')).not.toBeInTheDocument();
	});

	it('shows a list link in the detail panel', async () => {
		const user = userEvent.setup();
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		await user.click(screen.getByText('Cook dinner'));
		const link = screen.getByRole('link', { name: 'list-1' });
		expect(link).toBeInTheDocument();
		expect(link).toHaveAttribute('href', '/lists/list-1');
	});

	it('shows createdBy in the detail panel', async () => {
		const user = userEvent.setup();
		render(TodoItem, { todo: baseTodo, ontoggle: () => {}, ondelete: () => {} });
		await user.click(screen.getByText('Cook dinner'));
		expect(screen.getByText('user-1')).toBeInTheDocument();
	});
});
