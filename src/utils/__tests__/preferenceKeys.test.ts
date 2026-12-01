import { beforeEach, describe, expect, it } from 'vitest';
import { preferenceKey, readPreference } from '../preferenceKeys';

describe('preference keys after the rename', () => {
  beforeEach(() => localStorage.clear());

  it('writes under the Mapper Keeper prefix', () => {
    expect(preferenceKey('ui-scale')).toBe('mapper-keeper:ui-scale');
  });

  it('keeps settings saved under the old Dungeon Mapper prefix', () => {
    localStorage.setItem('dungeon-mapper:ui-scale', '1.5');
    expect(readPreference(localStorage, 'ui-scale')).toBe('1.5');
  });

  it('prefers the new key once one is saved', () => {
    localStorage.setItem('dungeon-mapper:ui-scale', '1.5');
    localStorage.setItem('mapper-keeper:ui-scale', '2');
    expect(readPreference(localStorage, 'ui-scale')).toBe('2');
  });

  it('returns null when neither key exists', () => {
    expect(readPreference(localStorage, 'ui-scale')).toBeNull();
  });
});
