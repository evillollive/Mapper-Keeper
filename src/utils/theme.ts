// Interface colors: dark, light, or whatever the device uses. This only
// changes the app's controls and panels. Map themes are separate, and the
// map surround and the Welcome page stay dark in both.
//
// index.html runs a copy of applyInterfaceTheme's logic before the first
// paint so the page never flashes the wrong colors. Keep the two in step:
// same storage key, same attribute values, same theme-color values.
import { preferenceKey, readPreference } from './preferenceKeys';

export type InterfaceThemeChoice = 'device' | 'dark' | 'light';
export type ResolvedInterfaceTheme = 'dark' | 'light';

export const INTERFACE_THEME_PREFERENCE = 'interface-theme';
export const INTERFACE_THEME_STORAGE_KEY = preferenceKey(INTERFACE_THEME_PREFERENCE);
export const DEFAULT_INTERFACE_THEME: InterfaceThemeChoice = 'dark';

export const INTERFACE_THEME_OPTIONS: readonly { value: InterfaceThemeChoice; label: string }[] = [
  { value: 'device', label: 'Match device' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
];

// Browser bar color for each theme: the theme's surface-base token.
export const THEME_COLOR: Record<ResolvedInterfaceTheme, string> = {
  dark: '#100d19',
  light: '#f7f5fb',
};

const LIGHT_QUERY = '(prefers-color-scheme: light)';

export function isInterfaceThemeChoice(value: unknown): value is InterfaceThemeChoice {
  return value === 'device' || value === 'dark' || value === 'light';
}

export function loadInterfaceTheme(storage: Storage | undefined = safeStorage()): InterfaceThemeChoice {
  if (!storage) return DEFAULT_INTERFACE_THEME;
  try {
    const raw = readPreference(storage, INTERFACE_THEME_PREFERENCE);
    return isInterfaceThemeChoice(raw) ? raw : DEFAULT_INTERFACE_THEME;
  } catch {
    return DEFAULT_INTERFACE_THEME;
  }
}

export function saveInterfaceTheme(choice: InterfaceThemeChoice, storage: Storage | undefined = safeStorage()): void {
  try {
    storage?.setItem(INTERFACE_THEME_STORAGE_KEY, choice);
  } catch {
    // Storage can be full or blocked; the choice still applies for this visit.
  }
}

export function deviceIsLight(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia(LIGHT_QUERY).matches;
}

export function resolveInterfaceTheme(choice: InterfaceThemeChoice, prefersLight: boolean = deviceIsLight()): ResolvedInterfaceTheme {
  if (choice === 'device') return prefersLight ? 'light' : 'dark';
  return choice;
}

export function applyInterfaceTheme(theme: ResolvedInterfaceTheme, doc: Document | undefined = typeof document === 'undefined' ? undefined : document): void {
  if (!doc) return;
  const root = doc.documentElement;
  const value = theme === 'light' ? 'mk-light' : 'mk-dark';
  if (root.getAttribute('data-theme') !== value) {
    // Switch every color at once. Without this, controls with a background
    // fade would show new text on the old background for a moment.
    root.classList.add('theme-switching');
    root.setAttribute('data-theme', value);
    void root.offsetHeight;
    const view = doc.defaultView;
    const done = () => root.classList.remove('theme-switching');
    if (view?.requestAnimationFrame) view.requestAnimationFrame(() => view.requestAnimationFrame(done));
    else done();
  }
  const meta = doc.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLOR[theme]);
}

// Calls onChange when the device switches between light and dark.
// Returns a function that stops listening.
export function watchDeviceTheme(onChange: (prefersLight: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const mql = window.matchMedia(LIGHT_QUERY);
  const listener = (event: MediaQueryListEvent) => onChange(event.matches);
  mql.addEventListener?.('change', listener);
  return () => mql.removeEventListener?.('change', listener);
}

function safeStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
