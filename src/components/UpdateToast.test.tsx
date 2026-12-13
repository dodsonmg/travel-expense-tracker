import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UpdateToast } from './UpdateToast';

const updateServiceWorker = vi.fn();
let needRefresh = false;
let offlineReady = false;
const setNeedRefresh = vi.fn((v: boolean) => {
  needRefresh = v;
});
const setOfflineReady = vi.fn((v: boolean) => {
  offlineReady = v;
});

// Mock the ../lib/pwaRegister indirection (a real, resolvable file), not the
// literal 'virtual:pwa-register/react' specifier directly — vitest.config.ts
// doesn't run the VitePWA plugin, so Vite can't resolve that specifier at all
// during tests, even when vi.mock targets it by name.
vi.mock('../lib/pwaRegister', () => ({
  useRegisterSW: () => ({
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  }),
}));

describe('UpdateToast', () => {
  beforeEach(() => {
    needRefresh = false;
    offlineReady = false;
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('checks manually and displays the last successful check', async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, onLine: true, serviceWorker: {
      getRegistration: vi.fn().mockResolvedValue({ active: {}, update, waiting: null }),
    } });
    render(<UpdateToast showDetails />);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    await waitFor(() => expect(screen.getByText(/Check complete/)).toBeInTheDocument());
    expect(update).toHaveBeenCalledOnce();
    expect(screen.queryByText('Last checked: Not yet checked')).toBeNull();
    expect(updateServiceWorker).not.toHaveBeenCalled();
  });

  it('automatically checks on reconnection without reloading', async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, onLine: true, serviceWorker: {
      getRegistration: vi.fn().mockResolvedValue({ active: {}, update, waiting: {} }),
    } });
    render(<UpdateToast />);
    fireEvent(window, new Event('online'));
    await waitFor(() => expect(screen.getByText(/Update available/)).toBeInTheDocument());
    expect(updateServiceWorker).not.toHaveBeenCalled();
  });

  it('reports offline without checking', () => {
    vi.stubGlobal('navigator', { ...navigator, onLine: false });
    render(<UpdateToast showDetails />);
    fireEvent.click(screen.getByRole('button', { name: 'Check for updates' }));
    expect(screen.getByText(/Offline — connect/)).toBeInTheDocument();
    expect(screen.getByText('Last checked: Not yet checked')).toBeInTheDocument();
  });

  it('keeps a dismissed update accessible in Help', async () => {
    needRefresh = true;
    render(<UpdateToast showDetails />);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reload app' }));
    expect(updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('renders nothing by default', () => {
    render(<UpdateToast />);
    expect(screen.queryByText(/Update available/)).toBeNull();
    expect(screen.queryByText(/Ready to work offline/)).toBeNull();
  });

  it('shows the update toast and reloads on click', async () => {
    needRefresh = true;
    const user = userEvent.setup();
    render(<UpdateToast />);

    expect(screen.getByText(/Update available./)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reload' }));
    expect(updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('dismisses the update toast', async () => {
    needRefresh = true;
    const user = userEvent.setup();
    render(<UpdateToast />);

    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText(/Update available/)).toBeNull();
  });

  it('shows the offline-ready toast when not showing the update toast', () => {
    offlineReady = true;
    render(<UpdateToast />);
    expect(screen.getByText('Ready to work offline.')).toBeInTheDocument();
  });

  it('dismisses the offline-ready toast', async () => {
    offlineReady = true;
    const user = userEvent.setup();
    render(<UpdateToast />);

    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(setOfflineReady).toHaveBeenCalledWith(false);
  });
});
