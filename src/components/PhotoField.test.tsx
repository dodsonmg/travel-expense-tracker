import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { PhotoField } from './PhotoField';
vi.mock('../lib/photo', () => ({ prepareAttachment: async (b: Blob) => b, isImageAttachment: () => true, ATTACHMENT_ACCEPT: 'image/*,application/pdf', AttachmentTooLargeError: Error }));
afterEach(() => vi.unstubAllGlobals());
describe('clipboard receipt', () => {
  it('pastes the image from a supported clipboard', async () => {
    const blob = new Blob(['image'], { type: 'image/png' });
    const select = vi.fn();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { read: async () => [{ types: ['image/png'], getType: async () => blob }] } });
    render(<PhotoField idPrefix="test" preview={null} onSelect={select} onRemove={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Paste screenshot' }));
    await waitFor(() => expect(select).toHaveBeenCalledWith(blob));
    Reflect.deleteProperty(navigator, 'clipboard');
  });
});
