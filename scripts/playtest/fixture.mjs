// A small synthetic project full of things players must never see. Every private
// string starts with GMONLY_, so a leak is a plain text match with no guesswork.
export const CANARY = 'GMONLY_';

export function makeProject(rng) {
  const size = 12;
  const level = (name, publicName, index) => {
    const tiles = Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) =>
      ({ type: x === 0 || y === 0 || x === size - 1 || y === size - 1 || (x === 6 && y !== 3) ? 'wall' : 'floor' })));
    tiles[3][6] = { type: 'secret-door' };
    tiles[2][2] = { type: 'trap' };
    tiles[4][4] = { type: 'floor', noteId: 1 };
    tiles[8][9] = { type: 'treasure', noteId: 2 };
    tiles[9][3] = { type: 'floor', noteId: 3 };
    tiles[10][2] = { type: index ? 'stairs-up' : 'stairs-down' };
    return {
      meta: { name: `${CANARY}${name}`, publicName, width: size, height: size, tileSize: 20, theme: 'dungeon' },
      tiles,
      // The second floor has fog switched off, as many real maps do.
      fogEnabled: index === 0,
      fog: Array.from({ length: size }, () => Array.from({ length: size }, (_, x) => x > 6)),
      notes: [
        { id: 1, x: 4, y: 4, label: `${CANARY}note_label`, description: `${CANARY}note_text`, published: true, publicLabel: 'Entrance', publicDescription: 'Cold air.' },
        { id: 2, x: 9, y: 8, label: `${CANARY}vault`, description: `${CANARY}vault_text` },
        // Named by a generator, then given a description by the GM.
        { id: 3, x: 3, y: 9, label: `${CANARY}Barracks`, description: `${CANARY}my own words`, kind: 'room' },
      ],
      tokens: [
        { id: 1, x: 3, y: 3, kind: 'player', label: 'Scout' },
        { id: 2, x: 4, y: 6, kind: 'npc', label: 'Guide' },
        { id: 3, x: 5, y: 5, kind: 'monster', label: `${CANARY}ambusher`, hidden: true },
        { id: 4, x: 8 + rng.int(3), y: 2 + rng.int(8), kind: 'monster', label: 'Ogre' },
      ],
      initiative: [1, 2, 3, 4],
      annotations: [{ id: 1, kind: 'gm', points: [{ x: 1, y: 1 }, { x: 3, y: 3 }], color: '#ff0000', width: 0.2 }],
      markers: [], lightSources: [], stamps: [], wallSegments: [], pathSegments: [], rivers: [], roomShapes: [],
    };
  };
  return {
    name: `${CANARY}campaign`,
    levels: [level('cellar', 'The Gate', 0), level('attic', 'The Tower', 1)],
    activeLevelIndex: 0,
    stairLinks: [{ fromLevel: 0, fromCell: { x: 2, y: 10 }, toLevel: 1, toCell: { x: 2, y: 10 } }],
  };
}
