import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import CustomThemeDialog from '../CustomThemeDialog';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const open = () => {
  const onClose = vi.fn();
  render(<CustomThemeDialog customThemes={[]} activeThemeId="dungeon" onSave={vi.fn()} onDelete={vi.fn()} onSetTheme={vi.fn()} onClose={onClose} />);
  return onClose;
};

it('closes the Custom Theme Builder with Escape', () => {
  const confirm = vi.spyOn(window, 'confirm');
  const onClose = open();
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledOnce();
  expect(confirm).not.toHaveBeenCalled();
});

it('asks before Escape throws away theme changes', () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const onClose = open();
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ember' } });
  fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape' });
  expect(onClose).not.toHaveBeenCalled();
  confirm.mockReturnValue(true);
  fireEvent.keyDown(screen.getByLabelText('Name'), { key: 'Escape' });
  expect(onClose).toHaveBeenCalledOnce();
});
