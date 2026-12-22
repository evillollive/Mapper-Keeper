import { useState, useCallback, useRef } from 'react';
import type { DungeonMap, DungeonProject, MapMeta } from '../types/map';
import type { HistorySnapshot, LevelHistory } from './mapStateUtils';
import { createHistorySnapshot, MAX_HISTORY_SIZE, restoreHistorySnapshot, updateActiveLevel } from './mapStateUtils';

export function useMapHistory(
  setProject: React.Dispatch<React.SetStateAction<DungeonProject>>,
  debouncedSave: (proj: DungeonProject) => void,
  activeLevelIndex: number,
) {
  const historyRef = useRef<Map<number, LevelHistory>>(new Map());
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const getHistory = useCallback((levelIdx: number): LevelHistory => {
    let h = historyRef.current.get(levelIdx);
    if (!h) {
      h = { past: [], future: [] };
      historyRef.current.set(levelIdx, h);
    }
    return h;
  }, []);

  const pushHistory = useCallback((prev: DungeonMap, levelIdx: number) => {
    const snap = createHistorySnapshot(prev);
    const h = getHistory(levelIdx);
    h.past = [...h.past.slice(-(MAX_HISTORY_SIZE - 1)), snap];
    h.future = [];
    setCanUndo(true);
    setCanRedo(false);
  }, [getHistory]);

  /**
   * Level name and tile size are settings, not Undo steps. Writing them into the
   * saved steps too stops Undo or Redo of another edit from putting back old values.
   */
  const keepInHistory = useCallback((settings: Partial<Pick<MapMeta, 'name' | 'tileSize'>>, levelIdx: number) => {
    const h = getHistory(levelIdx);
    const amend = (snap: HistorySnapshot): HistorySnapshot => ({ ...snap, meta: { ...snap.meta, ...settings } });
    h.past = h.past.map(amend);
    h.future = h.future.map(amend);
  }, [getHistory]);

  const undo = useCallback(() => {
    const h = getHistory(activeLevelIndex);
    if (h.past.length === 0) return;
    setProject(prev => {
      const prevMap = prev.levels[activeLevelIndex];
      const previous = h.past[h.past.length - 1];
      h.past = h.past.slice(0, -1);
      h.future = [...h.future, createHistorySnapshot(prevMap)];
      const updated = updateActiveLevel(prev, activeLevelIndex, m => restoreHistorySnapshot(m, previous));
      debouncedSave(updated);
      setCanUndo(h.past.length > 0);
      setCanRedo(true);
      return updated;
    });
  }, [setProject, debouncedSave, activeLevelIndex, getHistory]);

  const redo = useCallback(() => {
    const h = getHistory(activeLevelIndex);
    if (h.future.length === 0) return;
    setProject(prev => {
      const prevMap = prev.levels[activeLevelIndex];
      const next = h.future[h.future.length - 1];
      h.future = h.future.slice(0, -1);
      h.past = [...h.past, createHistorySnapshot(prevMap)];
      const updated = updateActiveLevel(prev, activeLevelIndex, m => restoreHistorySnapshot(m, next));
      debouncedSave(updated);
      setCanUndo(true);
      setCanRedo(h.future.length > 0);
      return updated;
    });
  }, [setProject, debouncedSave, activeLevelIndex, getHistory]);

  return { historyRef, canUndo, canRedo, setCanUndo, setCanRedo, getHistory, pushHistory, keepInHistory, undo, redo };
}
