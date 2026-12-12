// Card definitions for The Drowned Lantern.
// Each card: id, name, cost (Flame), type (attack/skill/power), target (enemy/all/none),
// text shown on the card, and an `apply` hook (combat, source card instance, target enemy).
// Effects live here; state.js owns the rules (damage, block, statuses) they call into.
// Upgrades raise the numbers in `up` (damage/block/light/draw) — applied by upgradeCard().

export const CARD_TYPES = { ATTACK: 'attack', SKILL: 'skill', POWER: 'power' };

export const CARDS = {
  jab: {
    id: 'jab', name: 'Lantern Jab', cost: 1, type: 'attack', target: 'enemy',
    text: 'Deal 6 damage.',
    damage: 6, up: { damage: 3 },
    art: 'jab', color: '#e8b34a',
  },
  anchor: {
    id: 'anchor', name: 'Anchor Slam', cost: 2, type: 'attack', target: 'enemy',
    text: 'Deal 11 damage.',
    damage: 11, up: { damage: 4 },
    art: 'anchor', color: '#e8b34a',
  },
  flare: {
    id: 'flare', name: 'Flare', cost: 1, type: 'attack', target: 'enemy',
    text: 'Deal 3 damage + 2 for each Light you hold.',
    damage: 3, lightScale: 2, up: { damage: 2, lightScale: 1 },
    art: 'flare', color: '#ffcf5e',
  },
  rip: {
    id: 'rip', name: 'Rip Current', cost: 2, type: 'attack', target: 'all',
    text: 'Deal 7 damage to ALL enemies.',
    damage: 7, up: { damage: 3 },
    art: 'rip', color: '#5ec8e8',
  },
  ember: {
    id: 'ember', name: 'Ember Slash', cost: 1, type: 'attack', target: 'enemy',
    text: 'Deal 5 damage. +4 damage if you hold 3+ Light.',
    damage: 5, lightBonus: 4, lightBonusAt: 3, up: { damage: 2, lightBonus: 2 },
    art: 'ember', color: '#ff8a4a',
  },
  twin: {
    id: 'twin', name: 'Twin Wick', cost: 1, type: 'attack', target: 'enemy',
    text: 'Deal 4 damage twice.',
    damage: 4, hits: 2, up: { damage: 2 },
    art: 'twin', color: '#e8b34a',
  },
  harpoon: {
    id: 'harpoon', name: 'Harpoon', cost: 2, type: 'attack', target: 'enemy',
    text: 'Deal 9 damage. Apply 2 Vulnerable.',
    damage: 9, vulnerable: 2, up: { damage: 3, vulnerable: 1 },
    art: 'harpoon', color: '#9fd8a8',
  },
  drown: {
    id: 'drown', name: 'Drown Shot', cost: 1, type: 'attack', target: 'enemy',
    text: 'Deal 4 damage. Apply 3 Burn.',
    damage: 4, burn: 3, up: { damage: 2, burn: 2 },
    art: 'drown', color: '#5ec8e8',
  },
  ward: {
    id: 'ward', name: 'Ward', cost: 1, type: 'skill', target: 'none',
    text: 'Gain 5 Block.',
    block: 5, up: { block: 3 },
    art: 'ward', color: '#8fb8d8',
  },
  bulwark: {
    id: 'bulwark', name: 'Iron Shutters', cost: 2, type: 'skill', target: 'none',
    text: 'Gain 10 Block.',
    block: 10, up: { block: 4 },
    art: 'bulwark', color: '#8fb8d8',
  },
  kindle: {
    id: 'kindle', name: 'Kindle', cost: 1, type: 'skill', target: 'none',
    text: 'Gain 2 Light. Draw 1 card.',
    light: 2, draw: 1, up: { light: 1, draw: 1 },
    art: 'kindle', color: '#ffcf5e',
  },
  focus: {
    id: 'focus', name: 'Trim the Wick', cost: 0, type: 'skill', target: 'none',
    text: 'Gain 1 Light.',
    light: 1, up: { light: 1 },
    art: 'focus', color: '#ffcf5e',
  },
  glow: {
    id: 'glow', name: 'Lantern Glow', cost: 1, type: 'skill', target: 'none',
    text: 'Gain Block equal to 4 + your Light.',
    block: 4, blockLightScale: 1, up: { block: 2 },
    art: 'glow', color: '#ffe9a8',
  },
  soothe: {
    id: 'soothe', name: 'Warmth', cost: 1, type: 'skill', target: 'none',
    text: 'Heal 4 HP. Draw 1 card.',
    heal: 4, draw: 1, up: { heal: 3, draw: 1 },
    art: 'soothe', color: '#f2a0b5',
  },
  salt: {
    id: 'salt', name: 'Salt Spray', cost: 1, type: 'skill', target: 'all',
    text: 'Apply 2 Weak to ALL enemies.',
    weak: 2, up: { weak: 1 },
    art: 'salt', color: '#cfe8ff',
  },
  net: {
    id: 'net', name: 'Tangle Net', cost: 1, type: 'skill', target: 'enemy',
    text: 'Apply 2 Vulnerable. Draw 1 card.',
    vulnerable: 2, draw: 1, up: { vulnerable: 1, draw: 1 },
    art: 'net', color: '#9fd8a8',
  },
  stoke: {
    id: 'stoke', name: 'Stoke the Flame', cost: 1, type: 'skill', target: 'none',
    text: 'Gain 3 Light. Exhaust.',
    light: 3, exhaust: true, up: { light: 2 },
    art: 'stoke', color: '#ff8a4a',
  },
  secondwind: {
    id: 'secondwind', name: 'Second Wind', cost: 2, type: 'skill', target: 'none',
    text: 'Heal 8 HP. Gain 6 Block.',
    heal: 8, block: 6, up: { heal: 4, block: 3 },
    art: 'secondwind', color: '#f2a0b5',
  },
  everburn: {
    id: 'everburn', name: 'Everburning', cost: 2, type: 'power', target: 'none',
    text: 'Gain 1 Light at the start of each of your turns.',
    lightPerTurn: 1, up: { lightPerTurn: 1 },
    art: 'everburn', color: '#ffcf5e',
  },
};

export const CARD_IDS = Object.keys(CARDS);

/** A fresh card instance (upgraded flag + unique instance id). */
export function makeCard(cardId, instanceId) {
  return { defId: cardId, id: instanceId, upgraded: false };
}

/** Effective numbers for a card instance (upgrade applied). */
export function cardStats(card) {
  const def = CARDS[card.defId];
  const up = card.upgraded ? def.up || {} : {};
  const get = (key, fallback = 0) => (def[key] ?? fallback) + (up[key] ?? 0);
  return {
    def,
    name: def.name + (card.upgraded ? '+' : ''),
    cost: def.cost,
    type: def.type,
    target: def.target,
    text: upgradedText(def, up),
    damage: get('damage'),
    lightScale: get('lightScale'),
    lightBonus: get('lightBonus'),
    lightBonusAt: def.lightBonusAt ?? 3,
    hits: def.hits ?? 1,
    vulnerable: get('vulnerable'),
    burn: get('burn'),
    block: get('block'),
    blockLightScale: def.blockLightScale ?? 0,
    light: get('light'),
    draw: get('draw'),
    heal: get('heal'),
    weak: get('weak'),
    exhaust: !!def.exhaust,
    lightPerTurn: get('lightPerTurn'),
  };
}

/** Card text with upgraded numbers substituted. */
function upgradedText(def, up) {
  if (!cardUpgradedFlag(up)) return def.text;
  // Rebuild the few texts whose numbers change, from the upgraded numbers.
  const n = (key) => (def[key] ?? 0) + (up[key] ?? 0);
  switch (def.id) {
    case 'jab': return `Deal ${n('damage')} damage.`;
    case 'anchor': return `Deal ${n('damage')} damage.`;
    case 'flare': return `Deal ${n('damage')} damage + ${n('lightScale')} for each Light you hold.`;
    case 'rip': return `Deal ${n('damage')} damage to ALL enemies.`;
    case 'ember': return `Deal ${n('damage')} damage. +${n('lightBonus')} damage if you hold 3+ Light.`;
    case 'twin': return `Deal ${n('damage')} damage twice.`;
    case 'harpoon': return `Deal ${n('damage')} damage. Apply ${n('vulnerable')} Vulnerable.`;
    case 'drown': return `Deal ${n('damage')} damage. Apply ${n('burn')} Burn.`;
    case 'ward': return `Gain ${n('block')} Block.`;
    case 'bulwark': return `Gain ${n('block')} Block.`;
    case 'kindle': return `Gain ${n('light')} Light. Draw ${n('draw')} card${n('draw') > 1 ? 's' : ''}.`;
    case 'focus': return `Gain ${n('light')} Light.`;
    case 'glow': return `Gain Block equal to ${n('block')} + your Light.`;
    case 'soothe': return `Heal ${n('heal')} HP. Draw ${n('draw')} card${n('draw') > 1 ? 's' : ''}.`;
    case 'salt': return `Apply ${n('weak')} Weak to ALL enemies.`;
    case 'net': return `Apply ${n('vulnerable')} Vulnerable. Draw ${n('draw')} card${n('draw') > 1 ? 's' : ''}.`;
    case 'stoke': return `Gain ${n('light')} Light. Exhaust.`;
    case 'secondwind': return `Heal ${n('heal')} HP. Gain ${n('block')} Block.`;
    case 'everburn': return `Gain ${n('lightPerTurn')} Light at the start of each of your turns.`;
    default: return def.text;
  }
}

function cardUpgradedFlag(up) {
  return Object.keys(up).length > 0;
}

/** Starter deck: 4 jabs, 4 wards, 2 kindles, 1 flare. */
export function starterDeck() {
  const ids = ['jab', 'jab', 'jab', 'jab', 'ward', 'ward', 'ward', 'ward', 'kindle', 'kindle', 'flare'];
  return ids.map((defId, i) => makeCard(defId, `s${i}`));
}

/** Pool of cards offered as combat rewards (everything except the starter-only basics is fair game). */
export function rewardPool() {
  return CARD_IDS.slice();
}
