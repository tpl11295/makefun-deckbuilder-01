// The node map of The Drowned Lantern: one act, five columns of rooms, a boss at the end.
// The player picks one node per column and climbs the lighthouse floor by floor; the map
// always ends the run at the boss (victory) or when the keeper falls (defeat).

import { pickDistinct, randInt } from './rng.js';

export const NODE_TYPES = {
  BATTLE: 'battle',
  ELITE: 'elite',
  REST: 'rest',
  SHOP: 'shop',
  EVENT: 'event',
  BOSS: 'boss',
};

export const NODE_LABELS = {
  battle: 'Battle',
  elite: 'Elite',
  rest: 'Rest',
  shop: 'Shop',
  event: 'Event',
  boss: 'Boss',
};

/** Build the map for a run. Columns 0..3 hold 3 nodes each; column 4 is the boss alone. */
export function buildMap(rng) {
  const columns = [];
  // Column 0: always battles, to teach the fight.
  columns.push([NODE_TYPES.BATTLE, NODE_TYPES.BATTLE, NODE_TYPES.BATTLE]);
  // Middle columns: mix, guaranteed at least one rest and one shop across the run.
  const middle = [
    [NODE_TYPES.BATTLE, NODE_TYPES.ELITE, NODE_TYPES.REST],
    [NODE_TYPES.BATTLE, NODE_TYPES.SHOP, NODE_TYPES.EVENT],
    [NODE_TYPES.ELITE, NODE_TYPES.BATTLE, NODE_TYPES.REST],
  ];
  for (const col of middle) columns.push(col.slice());
  // Boss column.
  columns.push([NODE_TYPES.BOSS]);

  const nodes = [];
  for (let c = 0; c < columns.length; c += 1) {
    const rows = columns[c].length;
    for (let r = 0; r < rows; r += 1) {
      nodes.push({
        id: `n${c}-${r}`,
        column: c, row: r,
        type: columns[c][r],
        // x/y are layout fractions (0..1) used by the renderer.
        x: 0.12 + (c / (columns.length - 1)) * 0.76,
        y: rows === 1 ? 0.5 : 0.22 + (r / (rows - 1)) * 0.56,
        visited: false,
        available: c === 0,
        completed: false,
      });
    }
  }
  return { nodes, columns: columns.length, currentColumn: -1 };
}

/** Nodes the player may enter now (the next unvisited column's nodes). */
export function availableNodes(map) {
  return map.nodes.filter((n) => n.available && !n.completed);
}

/** After entering node `node`, open the next column and close this one. */
export function advanceMap(map, node) {
  node.completed = true;
  node.visited = true;
  map.currentColumn = node.column;
  for (const n of map.nodes) {
    if (n.column === node.column) n.available = false;
    if (n.column === node.column + 1) n.available = true;
  }
}

/** The run ends at the boss node: true once the boss column is completed. */
export function isBossNode(node) {
  return node.type === NODE_TYPES.BOSS;
}

/** Rest-site flavour: what the keeper finds on each rest floor. */
export const REST_FLAVOUR = [
  'A dry stairwell. The lamp burns steady here.',
  'A keeper\'s bunk, still warm somehow.',
  'A window above the waterline. Grey daylight.',
];

/** Event definitions: one choice each, resolved by state.js. */
export const EVENTS = [
  {
    id: 'flotsam',
    title: 'Flotsam',
    text: 'A crate bobs against the stairwell, nailed shut. Something inside taps back — twice, then still.',
    choices: [
      { label: 'Pry it open', detail: 'Gain 45 gold. Risk: lose 6 HP.', effect: 'flotsam_open' },
      { label: 'Leave it be', detail: 'Heal 5 HP. The tapping stops.', effect: 'flotsam_leave' },
    ],
  },
  {
    id: 'siren',
    title: 'A Voice in the Stairwell',
    text: 'A voice sings your name from below the waterline — your name, in your mother\'s voice. It offers a trade.',
    choices: [
      { label: 'Trade a memory', detail: 'Lose 8 max HP. Gain 80 gold.', effect: 'siren_trade' },
      { label: 'Keep climbing', detail: 'Gain 1 Light next combat. Nothing is free.', effect: 'siren_climb' },
    ],
  },
  {
    id: 'wreck',
    title: 'The Wrecked Rowboat',
    text: 'A rowboat wedged in the stairwell, its lantern still burning. The wick is yours if you can reach it.',
    choices: [
      { label: 'Take the wick', detail: 'Add a Kindle to your deck.', effect: 'wreck_wick' },
      { label: 'Take the coin purse', detail: 'Gain 35 gold.', effect: 'wreck_coins' },
    ],
  },
];

/** Pick an event for this run (seeded). */
export function pickEvent(rng) {
  return EVENTS[randInt(rng, EVENTS.length)];
}

/** Shop stock: 3 cards + a removal service + a heal, priced by seeded rng. */
export function shopStock(rng, pool) {
  const cards = pickDistinct(rng, pool, 3).map((defId) => ({
    defId, price: 45 + randInt(rng, 4) * 10,
  }));
  return {
    cards,
    removePrice: 75,
    healPrice: 30,
    healAmount: 12,
  };
}
