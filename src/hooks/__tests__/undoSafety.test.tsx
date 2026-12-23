import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useMapState } from '../useMapState';
import { createDefaultProject } from '../mapStateUtils';
import { loadProject } from '../../utils/storage';

vi.mock('../../utils/storage', async importOriginal => ({
  ...await importOriginal<typeof import('../../utils/storage')>(),
  loadProject: vi.fn(),
  saveProject: vi.fn().mockResolvedValue('saved'),
}));

// Clearing and generating wait until earlier edits are saved.
const saved = (result: { current: ReturnType<typeof useMapState> }) => waitFor(() => expect(result.current.saveState.phase).toBe('saved'), { timeout: 3000 });

const setup = async () => {
  vi.mocked(loadProject).mockResolvedValue({ project: createDefaultProject(), revision: 'r1', projectId: 'p1', checkpointCount: 0 });
  const { result } = renderHook(() => useMapState());
  await saved(result);
  return result;
};

describe('IDs after clearing a level and undoing it', () => {
  it('gives every new object an ID nothing else uses', async () => {
    const result = await setup();
    const addAll = () => {
      act(() => { result.current.addNote(1, 1); });
      act(() => { result.current.addRoomShape({ x: 1, y: 1, width: 4, height: 4, fillTile: 'floor' }); });
      act(() => { result.current.addRiver({ controlPoints: [{ x: 1, y: 1 }, { x: 5, y: 5 }], width: 1 } as Parameters<typeof result.current.addRiver>[0]); });
      act(() => { result.current.addPathSegment({ points: [{ x: 1, y: 1 }, { x: 5, y: 5 }] } as unknown as Parameters<typeof result.current.addPathSegment>[0]); });
      act(() => { result.current.addWallSegment({ x1: 1, y1: 1, x2: 5, y2: 1 } as unknown as Parameters<typeof result.current.addWallSegment>[0]); });
      act(() => { result.current.addAnnotation({ points: [{ x: 1, y: 1 }], kind: 'gm', color: '#fff', width: 1 } as unknown as Parameters<typeof result.current.addAnnotation>[0]); });
    };
    addAll();
    await saved(result);
    act(() => result.current.clearMap());
    expect(result.current.map.notes).toHaveLength(0);
    act(() => result.current.undo());
    addAll();
    for (const key of ['notes', 'roomShapes', 'rivers', 'pathSegments', 'wallSegments', 'annotations'] as const) {
      const ids = (result.current.map[key] ?? []).map(item => item.id);
      expect(ids, key).toHaveLength(2);
      expect(new Set(ids).size, key).toBe(2);
    }
  });
});

describe('changing the theme of a generated level', () => {
  const generate = async () => {
    const result = await setup();
    const tiles = Array.from({ length: 12 }, () => Array.from({ length: 12 }, () => ({ type: 'floor' as const })));
    act(() => result.current.setTheme('castle'));
    await saved(result);
    act(() => { result.current.generateMap(tiles, 12, 12, [
      { id: 1, x: 2, y: 2, label: 'Great Hall', description: 'The duke hides here', kind: 'room' },
      { id: 2, x: 8, y: 8, label: 'Armory', description: '', kind: 'room' },
    ]); });
    return result;
  };

  it('keeps notes the GM wrote in when the new theme has no room names', async () => {
    const result = await generate();
    act(() => result.current.setTheme('desert'));
    expect(result.current.map.notes).toEqual([expect.objectContaining({ id: 1, label: 'Great Hall', description: 'The duke hides here' })]);
  });

  it('can be undone, bringing back the theme and every note', async () => {
    const result = await generate();
    const before = result.current.map;
    act(() => result.current.setTheme('desert'));
    act(() => result.current.undo());
    expect(result.current.map.notes).toEqual(before.notes);
    expect(result.current.map.meta.theme).toBe('castle');
  });
});

describe('Undo after changing a level setting', () => {
  it('keeps the new name and tile size, and only reverses the edit', async () => {
    const result = await setup();
    act(() => { result.current.addNote(1, 1); });
    act(() => { result.current.addNote(2, 2); });
    act(() => result.current.undo());
    act(() => result.current.setMapName('Sunken Hall'));
    act(() => result.current.setTileSize(48));
    act(() => result.current.undo());
    expect(result.current.map.notes).toHaveLength(0);
    expect(result.current.map.meta).toMatchObject({ name: 'Sunken Hall', tileSize: 48 });
    act(() => result.current.redo());
    act(() => result.current.redo());
    expect(result.current.map.notes).toHaveLength(2);
    expect(result.current.map.meta).toMatchObject({ name: 'Sunken Hall', tileSize: 48 });
  });

  it('keeps a name given from the level tabs', async () => {
    const result = await setup();
    act(() => { result.current.addNote(1, 1); });
    act(() => result.current.renameLevel(0, 'Crypt'));
    act(() => result.current.undo());
    expect(result.current.map.notes).toHaveLength(0);
    expect(result.current.map.meta.name).toBe('Crypt');
  });

  it('leaves fog switches and art style as they are', async () => {
    const result = await setup();
    const fog = result.current.map.fogEnabled ?? false;
    act(() => { result.current.addNote(1, 1); });
    act(() => { result.current.addNote(2, 2); });
    act(() => result.current.undo());
    act(() => result.current.setFogEnabled(!fog));
    act(() => result.current.setDynamicFogEnabled(true));
    act(() => result.current.applyArtStylePreset('painted'));
    act(() => result.current.updatePaperTexture({ opacity: 0.42 }));
    const { width, height } = result.current.map.meta;
    const expected = { fogEnabled: !fog, dynamicFogEnabled: true, artStylePreset: 'custom', paperTexture: result.current.map.paperTexture };
    act(() => result.current.undo());
    expect(result.current.map.notes).toHaveLength(0);
    expect(result.current.map).toMatchObject(expected);
    expect(result.current.map.explored).toHaveLength(height);
    expect(result.current.map.explored?.[0]).toHaveLength(width);
    act(() => result.current.redo());
    act(() => result.current.redo());
    expect(result.current.map.notes).toHaveLength(2);
    expect(result.current.map).toMatchObject(expected);
  });

  it('adds and removes a background image as Undo steps, but keeps its position', async () => {
    const result = await setup();
    const image = { dataUrl: 'data:image/png;base64,AA==', offsetX: 0, offsetY: 0, scale: 1, opacity: 1 };
    act(() => result.current.setBackgroundImage(image));
    act(() => { result.current.addNote(1, 1); });
    act(() => result.current.updateBackgroundImage({ offsetX: 5 }));
    act(() => result.current.undo());
    expect(result.current.map.notes).toHaveLength(0);
    expect(result.current.map.backgroundImage).toEqual({ ...image, offsetX: 5 });
    act(() => result.current.clearBackgroundImage());
    act(() => result.current.undo());
    expect(result.current.map.backgroundImage).toEqual({ ...image, offsetX: 5 });
    act(() => result.current.undo());
    expect(result.current.map.backgroundImage).toBeUndefined();
  });

  it('undoes clearing the turn order and resetting explored areas on their own', async () => {
    const result = await setup();
    act(() => { result.current.addToken('player', 1, 1); });
    act(() => { result.current.addToken('monster', 2, 2); });
    const order = result.current.map.initiative;
    expect(order).toHaveLength(2);
    act(() => result.current.reorderInitiative(0, 1));
    act(() => result.current.clearInitiative());
    act(() => result.current.undo());
    expect(result.current.map.initiative).toEqual([...order!].reverse());
    act(() => result.current.undo());
    expect(result.current.map.initiative).toEqual(order);
    act(() => result.current.setDynamicFogEnabled(true));
    const explored = result.current.map.explored!.map(row => row.map(() => true));
    act(() => result.current.setExplored(explored));
    act(() => result.current.resetExplored());
    act(() => result.current.undo());
    expect(result.current.map.explored).toEqual(explored);
    expect(result.current.map.tokens).toHaveLength(2);
  });

  it('undoes a theme change on its own', async () => {
    const result = await setup();
    const theme = result.current.map.meta.theme;
    act(() => { result.current.addNote(1, 1); });
    act(() => result.current.setTheme('castle'));
    act(() => result.current.undo());
    expect(result.current.map.meta.theme).toBe(theme);
    expect(result.current.map.notes).toHaveLength(1);
  });
});
