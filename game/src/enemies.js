// Enemy definitions and intent AI for The Drowned Lantern.
// An intent is what the enemy will do on its turn, chosen at the START of the player's turn
// and shown above the enemy so the player can plan: attack N, attack N x k, block, buff, debuff.
// Statuses: weak (deal 25% less), vulnerable (take 50% more), burn (lose X HP at turn start),
// strength (bonus damage on attacks). Enemy patterns cycle so each fight is readable.

export const INTENT_KINDS = {
  ATTACK: 'attack',      // deal damage once
  ATTACK_MULTI: 'multi', // deal damage k times
  BLOCK: 'block',        // gain block
  BUFF: 'buff',          // gain strength
  DEBUFF: 'debuff',      // apply weak/vulnerable to the player
  HEAL: 'heal',          // regain HP
};

export const ENEMIES = {
  sailor: {
    id: 'sailor', name: 'Drowned Sailor', hp: 26, gold: [14, 20],
    art: 'sailor', color: '#7fb8a8',
    blurb: 'Still rowing. Still drowning.',
    // pattern: attack 6, attack 8, buff (block 5 + strength 1), repeat
    pattern: [
      { kind: 'attack', damage: 6 },
      { kind: 'attack', damage: 8 },
      { kind: 'buff', block: 5, strength: 1 },
    ],
  },
  eel: {
    id: 'eel', name: 'Tide Eel', hp: 18, gold: [12, 18],
    art: 'eel', color: '#5ec8e8',
    blurb: 'It coils through the dark water.',
    pattern: [
      { kind: 'attack', damage: 5 },
      { kind: 'multi', damage: 3, hits: 2 },
      { kind: 'debuff', weak: 1 },
    ],
  },
  brute: {
    id: 'brute', name: 'Barnacle Brute', hp: 36, gold: [16, 22],
    art: 'brute', color: '#b8a88f',
    blurb: 'A door that grew teeth.',
    pattern: [
      { kind: 'attack', damage: 9 },
      { kind: 'block', block: 9 },
      { kind: 'attack', damage: 13 },
    ],
  },
  wisp: {
    id: 'wisp', name: 'Gloom Wisp', hp: 15, gold: [12, 18],
    art: 'wisp', color: '#b49fe8',
    blurb: 'A light that learned to bite.',
    pattern: [
      { kind: 'debuff', vulnerable: 2 },
      { kind: 'attack', damage: 5 },
      { kind: 'buff', strength: 2 },
      { kind: 'attack', damage: 7 },
    ],
  },
  hound: {
    id: 'hound', name: 'Salt Hound', hp: 24, gold: [14, 20],
    art: 'hound', color: '#d8c28f',
    blurb: 'It hunts by the smell of dry land.',
    pattern: [
      { kind: 'attack', damage: 7 },
      { kind: 'multi', damage: 4, hits: 2 },
      { kind: 'attack', damage: 8 },
    ],
  },
  witch: {
    id: 'witch', name: 'Kelp Witch', hp: 30, gold: [18, 24],
    art: 'witch', color: '#7fc98f',
    blurb: 'She trades in drowned wishes.',
    pattern: [
      { kind: 'debuff', weak: 1, damage: 5 },
      { kind: 'heal', heal: 8 },
      { kind: 'attack', damage: 10 },
    ],
  },
  captain: {
    id: 'captain', name: 'The Drowned Captain', hp: 66, gold: [40, 40],
    art: 'captain', color: '#e8b34a',
    blurb: 'He will not let the light go out. He will not let it stay lit, either.',
    pattern: [
      { kind: 'attack', damage: 12 },
      { kind: 'block', block: 10 },
      { kind: 'attack', damage: 8, weak: 1 },
      { kind: 'attack', damage: 18 },
      { kind: 'buff', strength: 2, block: 6 },
    ],
  },
};

/** Fresh enemy instance for combat. `elite` boosts HP by 40% and damage by 2. */
export function makeEnemy(enemyId, instanceId, elite = false) {
  const def = ENEMIES[enemyId];
  const hp = elite ? Math.round(def.hp * 1.4) : def.hp;
  return {
    defId: enemyId, id: instanceId, elite,
    name: def.name + (elite ? ' (Elite)' : ''),
    maxHp: hp, hp,
    block: 0, strength: 0, weak: 0, vulnerable: 0, burn: 0,
    patternIndex: 0, intent: null,
  };
}

/** Choose the enemy's next intent from its pattern (cycles). */
export function chooseIntent(enemy) {
  const def = ENEMIES[enemy.defId];
  const step = def.pattern[enemy.patternIndex % def.pattern.length];
  enemy.patternIndex += 1;
  const intent = { ...step };
  if (intent.kind === 'attack' || intent.kind === 'multi') {
    intent.damage = intent.damage + enemy.strength + (enemy.elite ? 2 : 0);
  }
  enemy.intent = intent;
  return intent;
}

/** Human-readable intent label, e.g. "Attack 12", "Block 9", "Weak". */
export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `Attack ${intent.damage}`;
    case 'multi': return `Attack ${intent.damage} x${intent.hits}`;
    case 'block': return `Block ${intent.block}`;
    case 'buff': return intent.strength ? `+${intent.strength} Strength` : 'Buff';
    case 'debuff': return intent.weak ? 'Apply Weak' : intent.vulnerable ? 'Apply Vulnerable' : 'Debuff';
    case 'heal': return `Heal ${intent.heal}`;
    default: return intent.kind;
  }
}

/** Encounter tables by map column (act depth 0-based). Returns enemy ids to spawn. */
export function encounterFor(column, rng, elite = false) {
  if (elite) {
    const pairs = [
      ['brute', 'wisp'],
      ['witch', 'eel'],
      ['hound', 'sailor'],
      ['brute', 'hound'],
    ];
    return pairs[Math.floor(rng() * pairs.length)];
  }
  const table = [
    [['sailor'], ['eel', 'wisp'], ['wisp'], ['sailor', 'eel']],
    [['sailor', 'eel'], ['hound'], ['brute'], ['wisp', 'eel']],
    [['witch'], ['brute', 'wisp'], ['hound', 'eel'], ['sailor', 'hound']],
    [['witch', 'wisp'], ['brute', 'hound'], ['eel', 'eel', 'sailor']],
  ];
  const col = table[Math.min(column, table.length - 1)];
  return col[Math.floor(rng() * col.length)];
}

/** Boss encounter: always the Captain alone. */
export function bossEncounter() {
  return ['captain'];
}

/** Gold dropped by a set of defeated enemies. */
export function goldFor(enemies, rng) {
  let total = 0;
  for (const e of enemies) {
    const def = ENEMIES[e.defId];
    const [lo, hi] = def.gold;
    total += lo + Math.floor(rng() * (hi - lo + 1));
  }
  return total;
}
