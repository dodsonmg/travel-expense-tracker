import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { TripSwitcher } from './TripSwitcher';
describe('trip naming guidance', () => {
  it('shows optional naming guidance when creating or renaming, without changing entered names', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn(() => 'b');
    const onRename = vi.fn();
    render(<TripSwitcher trips={[{id:'a',name:'Old trip',createdAt:'2026-01-01'}]} activeTripId="a" onSelect={vi.fn()} onCreate={onCreate} onRename={onRename} onDelete={vi.fn()} onSetArchived={vi.fn()}/>);
    await user.click(screen.getByRole('button', {name: /Trip: Old trip/}));
    expect(screen.queryByText(/Suggested naming/)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', {name: 'Rename'}));
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(/Destination – Mon YYYY/);
    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), 'My custom name');
    await user.click(screen.getByRole('button', {name:'Save'}));
    expect(onRename).toHaveBeenCalledWith('a', 'My custom name');
    await user.click(screen.getByRole('button', {name:/New trip/}));
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(/UK – Nov 2026/);
    await user.type(screen.getByRole('textbox'), 'CA – Jan 2027');
    await user.click(screen.getByRole('button', {name:'Create'}));
    expect(onCreate).toHaveBeenCalledWith('CA – Jan 2027');
  });
});
