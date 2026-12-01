import { StrictMode } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useMapState } from '../useMapState';

afterEach(() => { cleanup(); });

// Issue #208: React can defer the setProject updater, so a counter that only
// advanced from inside it let back-to-back placements reuse one ID.
describe('stamp, marker and light placement identity', () => {
  it('gives back-to-back stamps distinct IDs while React updates are queued', async () => {
    const { result } = renderHook(() => useMapState(), { wrapper: StrictMode });
    await act(async () => {});
    const ids: (number | null)[] = [];
    act(() => {
      result.current.setMapName('Queued before placement');
      ids.push(result.current.addStamp('bed', 1, 1));
      ids.push(result.current.addStamp('bed', 2, 1));
      ids.push(result.current.addStamp('bed', 3, 1));
    });
    expect(ids).toEqual([1, 2, 3]);
    expect(result.current.map.stamps?.map(stamp => stamp.id)).toEqual(ids);

    // Editing one stamp must not touch the others.
    act(() => result.current.removeStamp(2));
    expect(result.current.map.stamps?.map(stamp => stamp.id)).toEqual([1, 3]);
  });

  it('continues after the highest stamp ID already on the level', async () => {
    const { result } = renderHook(() => useMapState(), { wrapper: StrictMode });
    await act(async () => {});
    act(() => {
      result.current.addStamp('bed', 1, 1);
      result.current.addStamp('bed', 2, 1);
    });
    const ids: (number | null)[] = [];
    act(() => {
      result.current.setMapName('Queued again');
      ids.push(result.current.addStamp('bed', 3, 1));
      ids.push(result.current.addStamp('bed', 4, 1));
    });
    expect(ids).toEqual([3, 4]);
    expect(new Set(result.current.map.stamps?.map(stamp => stamp.id)).size).toBe(4);
  });

  it('gives back-to-back markers and lights distinct IDs while React updates are queued', async () => {
    const { result } = renderHook(() => useMapState(), { wrapper: StrictMode });
    await act(async () => {});
    const markerIds: (number | null)[] = [];
    const lightIds: (number | null)[] = [];
    act(() => {
      result.current.setMapName('Queued before placement');
      markerIds.push(result.current.addMarker('circle', 1, 1, '#ff0000', 1));
      markerIds.push(result.current.addMarker('circle', 2, 1, '#ff0000', 1));
      lightIds.push(result.current.addLightSource(1, 2, 3, '#ffcc00', 'Torch'));
      lightIds.push(result.current.addLightSource(2, 2, 3, '#ffcc00', 'Torch'));
    });
    expect(markerIds).toEqual([1, 2]);
    expect(lightIds).toEqual([1, 2]);
    expect(result.current.map.markers?.map(marker => marker.id)).toEqual(markerIds);
    expect(result.current.map.lightSources?.map(light => light.id)).toEqual(lightIds);
  });

  it('rejects out-of-level placement without creating history', async () => {
    const { result } = renderHook(() => useMapState());
    await act(async () => {});
    const before = result.current.project;
    act(() => {
      expect(result.current.addStamp('bed', -1, 1)).toBeNull();
      expect(result.current.addMarker('circle', result.current.map.meta.width, 1, '#ff0000', 1)).toBeNull();
      expect(result.current.addLightSource(1, -1, 3, '#ffcc00', 'Torch')).toBeNull();
    });
    expect(result.current.project).toBe(before);
    expect(result.current.canUndo).toBe(false);
  });
});
