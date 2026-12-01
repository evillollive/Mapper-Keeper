// Device preference keys. The app was called Dungeon Mapper before Version 1.1,
// so preferences saved then live under the old prefix. Reads fall back to the
// old key so nobody loses their settings; writes always use the new key.
export const PREFERENCE_PREFIX = 'mapper-keeper:';
export const LEGACY_PREFERENCE_PREFIX = 'dungeon-mapper:';

export function preferenceKey(name: string): string {
  return PREFERENCE_PREFIX + name;
}

export function readPreference(storage: Storage, name: string): string | null {
  const value = storage.getItem(PREFERENCE_PREFIX + name);
  return value !== null ? value : storage.getItem(LEGACY_PREFERENCE_PREFIX + name);
}
