import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { HelpView } from './HelpView';

describe('HelpView', () => {
  it('shows installation instructions for both platforms', () => {
    render(<HelpView />);
    expect(screen.getByText('iPhone (Safari)')).toBeInTheDocument();
    expect(screen.getByText('Android (Chrome)')).toBeInTheDocument();
  });

  it('explains planned expenses and replace-only backups', () => {
    render(<HelpView />);
    expect(screen.getByText(/counts toward planned spending/)).toBeInTheDocument();
    expect(screen.getByText(/Restore replaces all existing/)).toBeInTheDocument();
  });
  it('explains manual updates and user-controlled reload', () => {
    render(<HelpView />);
    expect(screen.getByText('How do I update the app?')).toBeInTheDocument();
    expect(screen.getByText(/Save unfinished expenses before choosing Reload/)).toBeInTheDocument();
  });
  it('distinguishes annual archived spending and receipt backups', () => {
    render(<HelpView />);
    expect(screen.getByText(/Annual spending includes archived trips/)).toBeInTheDocument();
    expect(screen.getByText(/Full ZIP backup includes every trip/)).toBeInTheDocument();
  });
});
