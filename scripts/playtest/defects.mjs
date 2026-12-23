// Bugs planted on purpose, in memory, to prove the tester notices them.
// Each one names the persona that should meet it and the check that should fire.
const projection = 'src/utils/audienceProjection.ts';
const session = 'src/utils/sessionRepository.ts';
const mapState = 'src/hooks/mapStateUtils.ts';

export const DEFECTS = [
  { id: 'hidden-token-shown', what: 'Hidden tokens are sent to players', file: projection, find: 'filter(t => !t.hidden &&\n    inBounds', replace: 'filter(t =>\n    inBounds', persona: 'runner', expect: 'secret-leak' },
  { id: 'fog-ignored', what: 'Fogged squares are sent to players', file: projection, find: "if (!known(x, y)) return { type: 'empty' };", replace: '', persona: 'runner', expect: 'secret-leak' },
  { id: 'secret-doors-shown', what: 'Secret doors and traps are sent to players', file: projection, find: 'const type = !discovered && SECRET_APPEARANCE[baseType] ? SECRET_APPEARANCE[baseType]! : tile.type;', replace: 'const type = tile.type; void discovered;', persona: 'runner', expect: 'secret-leak' },
  { id: 'private-name-shown', what: 'The private level name is sent to players', file: projection, find: "source.meta.publicName?.trim() || 'Player map'", replace: 'source.meta.name', persona: 'runner', expect: 'secret-leak' },
  { id: 'undo-forgets-tokens', what: 'Undo does not bring tokens back', file: mapState, find: 'tokens: snap.tokens,', replace: 'tokens: map.tokens,', persona: 'prepper', expect: 'undo' },
  { id: 'load-loses-paths', what: 'Rooms vanish when a map is opened', file: mapState, find: 'roomShapes: map.roomShapes ?? [],\n  };\n}\n\nexport function createHistorySnapshot', replace: 'roomShapes: [],\n  };\n}\n\nexport function createHistorySnapshot', persona: 'prepper', expect: ['lost-work', 'backup'] },
  { id: 'repeated-ids', what: 'Every new token gets the same ID', file: 'src/hooks/useMapState.ts', find: 'const newId = Math.max(nextTokenIdRef.current, nextIdAfter(map.tokens));', replace: 'const newId = 1;', persona: 'prepper', expect: 'duplicate-ids' },
  { id: 'paste-off-by-one', what: 'Paste lands one square off', file: 'src/hooks/useMapClipboard.ts', find: 'const tx = ox + dx;', replace: 'const tx = ox + dx + 1;', persona: 'prepper', expect: 'action-result' },
  { id: 'session-edits-map', what: 'A running session overwrites the prepared map', file: session, find: 'store.put(next, `session:${next.id}`);', replace: 'store.put(next, `session:${next.id}`); store.put({ storageRevision: "x" }, `project:${next.sourceProjectId}`);', persona: 'runner', expect: 'prepared-map' },
  { id: 'session-undo-too-far', what: 'Session undo goes back to the start', file: session, find: 'pop(level: number) { return this.levels.get(level)?.pop(); }', replace: 'pop(level: number) { const list = this.levels.get(level); list?.pop(); return list?.[0]; }', persona: 'runner', expect: 'undo' },
  { id: 'turns-skip', what: 'Next turn skips someone', file: session, find: 'Math.min(progress.turn, count - 1) + direction)', replace: 'Math.min(progress.turn, count - 1) + (direction > 0 ? 2 : -1))', persona: 'runner', expect: 'turns' },
  { id: 'blank-does-nothing', what: '"Pause / blank now" leaves the map on the player screen', file: 'src/hooks/useLocalDisplay.ts', find: 'c.epoch = crypto.randomUUID();\n      send();\n    }\n    setLive(false);', replace: '}\n    setLive(false);', persona: 'runner', expect: 'player-screen' },
  { id: 'command-crash', what: 'One command crashes the app', file: 'src/components/CommandPalette.tsx', find: 'requestAnimationFrame(() => item.action());', replace: "requestAnimationFrame(() => { if (item.label.startsWith('Zoom')) throw new Error('planted'); item.action(); });", persona: 'keyboard', expect: 'crash' },
  { id: 'phone-overflow', what: 'The session screen is too wide for a phone', file: 'src/session-workspace.css', find: '.session-workspace, .display-neutral {', replace: '.session-workspace, .display-neutral { min-width: 700px;', persona: 'phone-runner', expect: 'overflow' },
  { id: 'undo-takes-fog', what: 'Undo also puts the fog switch back', file: 'src/hooks/useMapState.ts', find: 'keepInHistory(() => ({ fogEnabled: enabled }), activeLevelIndex);', replace: '', persona: 'prepper', expect: 'undo-extra' },
];
