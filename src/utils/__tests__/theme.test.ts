import { afterEach, describe, expect, it } from 'vitest';
import {
  applyInterfaceTheme, DEFAULT_INTERFACE_THEME, INTERFACE_THEME_STORAGE_KEY, loadInterfaceTheme,
  resolveInterfaceTheme, saveInterfaceTheme, THEME_COLOR,
} from '../theme';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: key => data.get(key) ?? null,
    key: index => [...data.keys()][index] ?? null,
    removeItem: key => { data.delete(key); },
    setItem: (key, value) => { data.set(key, String(value)); },
  };
}

describe('interface colors', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.head.querySelector('meta[name="theme-color"]')?.remove();
  });

  it('starts on Dark when nothing is saved or the saved value is unknown', () => {
    expect(DEFAULT_INTERFACE_THEME).toBe('dark');
    expect(loadInterfaceTheme(memoryStorage())).toBe('dark');
    expect(loadInterfaceTheme(memoryStorage({ [INTERFACE_THEME_STORAGE_KEY]: 'sepia' }))).toBe('dark');
    expect(loadInterfaceTheme(undefined)).toBe('dark');
  });

  it('saves the choice on this device and reads it back', () => {
    const storage = memoryStorage();
    saveInterfaceTheme('light', storage);
    expect(storage.getItem('mapper-keeper:interface-theme')).toBe('light');
    expect(loadInterfaceTheme(storage)).toBe('light');
    saveInterfaceTheme('device', storage);
    expect(loadInterfaceTheme(storage)).toBe('device');
  });

  it('keeps working when storage refuses to save', () => {
    const storage = memoryStorage();
    storage.setItem = () => { throw new Error('full'); };
    expect(() => saveInterfaceTheme('light', storage)).not.toThrow();
  });

  it('follows the device only for Match device', () => {
    expect(resolveInterfaceTheme('device', true)).toBe('light');
    expect(resolveInterfaceTheme('device', false)).toBe('dark');
    expect(resolveInterfaceTheme('dark', true)).toBe('dark');
    expect(resolveInterfaceTheme('light', false)).toBe('light');
  });

  it('sets the page theme and the browser bar color', () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.append(meta);
    applyInterfaceTheme('light');
    expect(document.documentElement.dataset.theme).toBe('mk-light');
    expect(meta.content).toBe(THEME_COLOR.light);
    applyInterfaceTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('mk-dark');
    expect(meta.content).toBe('#100d19');
  });
});
