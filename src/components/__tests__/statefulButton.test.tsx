import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StatefulButton, { SUCCESS_HOLD_MS } from '../StatefulButton';
import ExportDialog from '../ExportDialog';
import { createDefaultMap } from '../../hooks/mapStateUtils';
import { exportHighResPNG } from '../../utils/export';

vi.mock('../ExportPreview', () => ({ default: () => null }));
vi.mock('../../utils/export', () => ({
  exportHighResPNG: vi.fn(), exportMapSVG: vi.fn(), exportProjectJSON: vi.fn(),
}));

afterEach(() => { vi.resetAllMocks(); vi.useRealTimers(); });

describe('button states', () => {
  it('names the button by the word on screen and keeps all three labels for its width', () => {
    const { rerender } = render(<StatefulButton idle="Export PNG" loading="Exporting" success="Downloaded" />);
    const button = screen.getByRole('button', { name: 'Export PNG' });
    expect(button).toHaveAttribute('data-state', 'idle');
    expect(button.querySelectorAll('.stateful-label')).toHaveLength(3);
    rerender(<StatefulButton state="loading" idle="Export PNG" loading="Exporting" success="Downloaded" />);
    expect(screen.getByRole('button', { name: 'Exporting' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Exporting' })).toHaveAttribute('aria-busy', 'true');
    rerender(<StatefulButton state="success" idle="Export PNG" loading="Exporting" success="Downloaded" />);
    expect(screen.getByRole('button', { name: 'Downloaded' })).toBeEnabled();
  });

  it('shows Exporting while the export runs, then Downloaded, then goes back', async () => {
    vi.useFakeTimers();
    let finish!: () => void;
    vi.mocked(exportHighResPNG).mockImplementationOnce(() => new Promise(resolve => { finish = () => resolve(undefined); }));
    render(<ExportDialog map={createDefaultMap()} themeId="dungeon" printMode={false} initialChoice="image" onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export PNG', exact: true }));
    expect(screen.getByRole('button', { name: 'Exporting' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel export' })).toBeEnabled();
    await act(async () => { finish(); });
    expect(screen.getByRole('button', { name: 'Downloaded' })).toBeEnabled();
    expect(screen.getByText('Download requested. Your project is unchanged. Check your browser downloads.')).toBeVisible();
    await act(async () => { vi.advanceTimersByTime(SUCCESS_HOLD_MS); });
    expect(screen.getByRole('button', { name: 'Export PNG', exact: true })).toBeEnabled();
  });

  it('never shows Downloaded after a failed or cancelled export', async () => {
    vi.mocked(exportHighResPNG).mockRejectedValueOnce(new Error('Canvas too large'));
    render(<ExportDialog map={createDefaultMap()} themeId="dungeon" printMode={false} initialChoice="image" onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export PNG', exact: true }));
    await screen.findByText('Canvas too large');
    expect(screen.queryByRole('button', { name: 'Downloaded' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export PNG', exact: true })).toBeEnabled();
  });
});
