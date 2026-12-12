// Run and combat rules for The Drowned Lantern. Pure logic: no DOM here, so the rules can be
// driven headlessly (tests, screenshot scenes) exactly as the browser drives them.
// One run = one seeded rng stream; every shuffle, reward and encounter draws from it.

import { mulberry32, shuffle, pickDistinct, randInt } from './rng.js';
import { CARDS, cardStats, makeCard, rewardPool, starterDeck } from './cards.js';
import { ENEMIES, chooseIntent, makeEnemy, encounterFor, bossEncounter, goldFor } from './enemies.js';
import { buildMap, advanceMap, isBossNode, pickEvent, shopStock } from './map.js';

export const SCREENS = {
  TITLE: 'title', MAP: 'map', COMBAT: 'combat', REWARD: 'reward',
  REST: 'rest', SHOP: 'shop', EVENT: 'event', VICTORY: 'victory', DEFEAT: 'defeat',
};

export const MAX_HP = 75;
export const START_GOLD = 40;
export const HAND_SIZE = 5;
export const MAX_ENERGY = 3;
export const RELIC_LIGHT = 1; // Old Wick: start each combat with +1 Light.

let nextInstanceId = 1;
function newCardId() { return `c${nextInstanceId += 1}`; }

/** A fresh run. `seed` drives map, encounters, draws and rewards. */
export function createRun(seed = 1) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    screen: SCREENS.TITLE,
    hp: MAX_HP, maxHp: MAX_HP, gold: START_GOLD,
    deck: starterDeck(),
    map: buildMap(rng),
    currentNode: null,
    combat: null,
    reward: null,
    rest: null,
    shop: null,
    event: null,
    nextLightBonus: 0, // from the siren event: +1 Light next combat
    stats: { turns: 0, cardsPlayed: 0, damageDealt: 0, combatsWon: 0, goldEarned: 0, floors: 0 },
    log: [],
    fx: [], // transient animation events for the renderer to drain
  };
}

/** Begin a run: leave the title screen, show the map. */
export function startRun(run) {
  run.screen = SCREENS.MAP;
  log(run, 'The keeper steps into the drowned stairwell.');
}

/** Enter a map node. Combat nodes start a fight; rest/shop/event open their screens. */
export function enterNode(run, node) {
  if (!node.available || node.completed) return false;
  advanceMap(run.map, node);
  run.currentNode = node;
  run.stats.floors += 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node);
    return true;
  }
  if (node.type === 'rest') {
    run.rest = { healed: false, upgraded: false, flavour: 'A dry stairwell. The lamp burns steady here.' };
    run.screen = SCREENS.REST;
    return true;
  }
  if (node.type === 'shop') {
    run.shop = shopStock(run.rng, rewardPool());
    run.shop.bought = [];
    run.screen = SCREENS.SHOP;
    return true;
  }
  if (node.type === 'event') {
    run.event = { def: pickEvent(run.rng), resolved: false, result: '' };
    run.screen = SCREENS.EVENT;
    return true;
  }
  return false;
}

/** Leave a rest/shop/event node and return to the map. */
export function leaveNode(run) {
  run.rest = null; run.shop = null; run.event = null;
  run.screen = SCREENS.MAP;
}

// ---- combat ----

/** Set up a combat for the current node. */
export function startCombat(run, node) {
  const elite = node.type === 'elite';
  const ids = node.type === 'boss'
    ? bossEncounter()
    : encounterFor(node.column, run.rng, elite);
  const enemies = ids.map((id, i) => makeEnemy(id, `e${i}`, elite));
  const drawPile = shuffle(run.rng, run.deck.slice());
  run.combat = {
    enemies,
    drawPile,
    discardPile: [],
    exhaustPile: [],
    hand: [],
    energy: MAX_ENERGY,
    light: RELIC_LIGHT + run.nextLightBonus,
    block: 0,
    turn: 0,
    weak: 0,       // on the player: deals 25% less
    vulnerable: 0, // on the player: takes 50% more
    powers: { lightPerTurn: 0 },
    selectedCardId: null,
    phase: 'player',
    boss: node.type === 'boss',
    elite,
    log: [],
  };
  run.nextLightBonus = 0;
  run.screen = SCREENS.COMBAT;
  log(run, enemies.length > 1
    ? `${enemies.map((e) => e.name).join(' and ')} rise from the dark water.`
    : `${enemies[0].name} rises from the dark water.`);
  startPlayerTurn(run);
}

/** Begin the player's turn: clear block, refill energy, Light powers, draw, choose intents. */
export function startPlayerTurn(run) {
  const c = run.combat;
  c.turn += 1;
  run.stats.turns += 1;
  c.block = 0;
  c.energy = MAX_ENERGY;
  c.light += c.powers.lightPerTurn;
  if (c.weak > 0) c.weak -= 1;
  if (c.vulnerable > 0) c.vulnerable -= 1;
  for (const e of c.enemies) {
    if (e.hp > 0) chooseIntent(e);
  }
  drawCards(run, HAND_SIZE);
  c.phase = 'player';
}

/** Draw n cards, reshuffling the discard pile when the draw pile runs dry. */
export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i += 1) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = shuffle(run.rng, c.discardPile);
      c.discardPile = [];
      log(run, 'The deck is reshuffled.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function livingEnemies(run) {
  return run.combat.enemies.filter((e) => e.hp > 0);
}

function findCard(run, cardId) {
  return run.combat.hand.find((c) => c.id === cardId) || null;
}

function findEnemy(run, enemyId) {
  return run.combat.enemies.find((e) => e.id === enemyId) || null;
}

/** Damage the player deals to one enemy, after Weak / Vulnerable / block. Returns HP lost. */
export function damageEnemy(run, enemy, base) {
  let amount = base;
  if (run.combat.weak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const absorbed = Math.min(enemy.block, amount);
  enemy.block -= absorbed;
  const hpLost = amount - absorbed;
  enemy.hp = Math.max(0, enemy.hp - hpLost);
  run.stats.damageDealt += hpLost;
  pushFx(run, { kind: 'damage', targetId: enemy.id, amount: hpLost, blocked: absorbed });
  return hpLost;
}

/** Damage an enemy takes, ignoring block (Burn ticks). */
function burnEnemy(run, enemy, amount) {
  enemy.hp = Math.max(0, enemy.hp - amount);
  run.stats.damageDealt += amount;
  pushFx(run, { kind: 'burn', targetId: enemy.id, amount });
}

/** Damage the player takes, after Block / Vulnerable. Returns HP lost. */
export function damagePlayer(run, base) {
  const c = run.combat;
  let amount = base;
  if (c.vulnerable > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const absorbed = Math.min(c.block, amount);
  c.block -= absorbed;
  const hpLost = amount - absorbed;
  run.hp = Math.max(0, run.hp - hpLost);
  pushFx(run, { kind: 'damage', targetId: 'player', amount: hpLost, blocked: absorbed });
  return hpLost;
}

function gainBlock(run, amount) {
  run.combat.block += amount;
  pushFx(run, { kind: 'block', targetId: 'player', amount });
}

function gainLight(run, amount) {
  run.combat.light += amount;
  pushFx(run, { kind: 'light', targetId: 'player', amount });
}

function healPlayer(run, amount) {
  const healed = Math.min(amount, run.maxHp - run.hp);
  run.hp += healed;
  pushFx(run, { kind: 'heal', targetId: 'player', amount: healed });
}

/** Play a card from hand. Returns { ok, reason } — false when illegal. */
export function playCard(run, cardId, targetEnemyId = null) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return { ok: false, reason: 'not your turn' };
  const card = findCard(run, cardId);
  if (!card) return { ok: false, reason: 'card not in hand' };
  const st = cardStats(card);
  if (st.cost > c.energy) return { ok: false, reason: 'not enough Flame' };
  let target = null;
  if (st.target === 'enemy') {
    target = findEnemy(run, targetEnemyId);
    if (!target || target.hp <= 0) return { ok: false, reason: 'pick a living enemy' };
  }
  c.energy -= st.cost;
  run.stats.cardsPlayed += 1;
  // Remove from hand first; effects that draw cannot redraw this card.
  c.hand = c.hand.filter((x) => x.id !== card.id);
  const targets = st.target === 'all' ? livingEnemies(run) : target ? [target] : [];

  // Damage.
  for (const enemy of targets) {
    let perHit = st.damage;
    if (st.lightScale) perHit += st.lightScale * c.light;
    if (st.lightBonus && c.light >= st.lightBonusAt) perHit += st.lightBonus;
    for (let h = 0; h < st.hits; h += 1) {
      if (enemy.hp <= 0) break;
      damageEnemy(run, enemy, perHit);
    }
    if (st.vulnerable) { enemy.vulnerable += st.vulnerable; pushFx(run, { kind: 'status', targetId: enemy.id, amount: st.vulnerable, text: `Vulnerable ${st.vulnerable}` }); }
    if (st.burn) { enemy.burn += st.burn; pushFx(run, { kind: 'status', targetId: enemy.id, amount: st.burn, text: `Burn ${st.burn}` }); }
    if (st.weak) { /* weak is a player-side debuff on enemies: stored per-enemy below */ }
  }
  if (st.weak) {
    for (const enemy of targets) {
      enemy.weak = (enemy.weak || 0) + st.weak;
      pushFx(run, { kind: 'status', targetId: enemy.id, amount: st.weak, text: `Weak ${st.weak}` });
    }
  }
  // Self effects.
  if (st.block) {
    let block = st.block;
    if (st.blockLightScale) block += st.blockLightScale * c.light;
    gainBlock(run, block);
  }
  if (st.light) gainLight(run, st.light);
  if (st.heal) healPlayer(run, st.heal);
  if (st.draw) drawCards(run, st.draw);
  if (st.type === 'power' && st.lightPerTurn) {
    c.powers.lightPerTurn += st.lightPerTurn;
    pushFx(run, { kind: 'status', targetId: 'player', amount: st.lightPerTurn, text: 'Everburning' });
  }

  // Card leaves play: powers and exhaust cards leave the combat; the rest is discarded.
  if (st.type === 'power' || st.exhaust) {
    c.exhaustPile.push(card);
  } else {
    c.discardPile.push(card);
  }
  c.selectedCardId = null;
  log(run, `Played ${st.name}.`);
  checkCombatEnd(run);
  return { ok: true };
}

/** End the player's turn: every living enemy acts on its intent, then a new turn starts. */
export function endPlayerTurn(run) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return { ok: false, reason: 'not your turn' };
  c.phase = 'enemy';
  c.selectedCardId = null;
  // Unplayed cards are discarded at the end of the turn.
  c.discardPile.push(...c.hand);
  c.hand = [];
  // Enemies act in order: burn ticks, old block falls away, then the intent.
  for (const enemy of c.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.burn > 0) {
      burnEnemy(run, enemy, enemy.burn);
      enemy.burn = Math.floor(enemy.burn / 2);
      if (enemy.hp <= 0) continue;
    }
    enemy.block = 0;
    executeIntent(run, enemy);
    if (run.hp <= 0) break;
  }
  // Enemy statuses tick down.
  for (const enemy of c.enemies) {
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
  }
  if (run.hp <= 0) {
    loseRun(run);
    return { ok: true };
  }
  if (checkCombatEnd(run)) return { ok: true };
  startPlayerTurn(run);
  return { ok: true };
}

/** Run one enemy's visible intent against the player (or itself). */
function executeIntent(run, enemy) {
  const intent = enemy.intent;
  if (!intent) return;
  const weakFactor = enemy.weak > 0 ? 0.75 : 1;
  switch (intent.kind) {
    case 'attack': {
      const dmg = Math.max(0, Math.floor(intent.damage * weakFactor));
      damagePlayer(run, dmg);
      log(run, `${enemy.name} strikes for ${dmg}.`);
      break;
    }
    case 'multi': {
      const dmg = Math.max(0, Math.floor(intent.damage * weakFactor));
      for (let i = 0; i < intent.hits; i += 1) damagePlayer(run, dmg);
      log(run, `${enemy.name} lashes ${intent.hits} times.`);
      break;
    }
    case 'block': {
      enemy.block += intent.block;
      pushFx(run, { kind: 'block', targetId: enemy.id, amount: intent.block });
      log(run, `${enemy.name} hardens its shell.`);
      break;
    }
    case 'buff': {
      if (intent.strength) enemy.strength += intent.strength;
      if (intent.block) enemy.block += intent.block;
      pushFx(run, { kind: 'status', targetId: enemy.id, amount: intent.strength || 0, text: intent.strength ? `Strength +${intent.strength}` : 'Buff' });
      log(run, `${enemy.name} grows stronger.`);
      break;
    }
    case 'debuff': {
      if (intent.weak) { run.combat.weak += intent.weak; pushFx(run, { kind: 'status', targetId: 'player', amount: intent.weak, text: `Weak ${intent.weak}` }); }
      if (intent.vulnerable) { run.combat.vulnerable += intent.vulnerable; pushFx(run, { kind: 'status', targetId: 'player', amount: intent.vulnerable, text: `Vulnerable ${intent.vulnerable}` }); }
      if (intent.damage) damagePlayer(run, Math.max(0, Math.floor(intent.damage * weakFactor)));
      log(run, `${enemy.name} curses the light.`);
      break;
    }
    case 'heal': {
      const healed = Math.min(intent.heal, enemy.maxHp - enemy.hp);
      enemy.hp += healed;
      pushFx(run, { kind: 'heal', targetId: enemy.id, amount: healed });
      log(run, `${enemy.name} drinks the dark water.`);
      break;
    }
    default:
      break;
  }
}

/** True when the combat is over (win or loss handled by the caller). */
export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c) return false;
  if (livingEnemies(run).length === 0) {
    c.phase = 'won';
    run.stats.combatsWon += 1;
    const gold = goldFor(c.enemies, run.rng);
    run.gold += gold;
    run.stats.goldEarned += gold;
    log(run, `The dark water stills. +${gold} gold.`);
    if (c.boss) {
      winRun(run);
      return true;
    }
    run.reward = { gold, cards: pickDistinct(run.rng, rewardPool(), 3) };
    run.screen = SCREENS.REWARD;
    return true;
  }
  return false;
}

/** Player falls: the run ends in defeat. */
export function loseRun(run) {
  run.combat = null;
  run.screen = SCREENS.DEFEAT;
  log(run, 'The dark takes the keeper.');
}

/** Boss beaten: the run ends in victory. */
export function winRun(run) {
  run.combat = null;
  run.screen = SCREENS.VICTORY;
  log(run, 'The great lamp burns again. The lighthouse stands.');
}

// ---- rewards, rest, shop, events ----

/** Take a card reward (or null to skip) and return to the map. */
export function chooseReward(run, defId) {
  if (!run.reward) return false;
  if (defId && CARDS[defId]) {
    run.deck.push(makeCard(defId, newCardId()));
    log(run, `Added ${CARDS[defId].name} to the deck.`);
  }
  run.reward = null;
  run.screen = SCREENS.MAP;
  return true;
}

/** Rest site: heal 30% of max HP. */
export function restHeal(run) {
  if (!run.rest || run.rest.healed) return false;
  const amount = Math.floor(run.maxHp * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.rest.healed = true;
  log(run, `Rested. +${amount} HP.`);
  return true;
}

/** Rest site: upgrade one deck card (by instance id). */
export function restUpgrade(run, cardInstanceId) {
  if (!run.rest || run.rest.upgraded) return false;
  const card = run.deck.find((c) => c.id === cardInstanceId);
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  run.rest.upgraded = true;
  log(run, `Upgraded ${CARDS[card.defId].name}.`);
  return true;
}

/** Buy a shop card (by def id). */
export function shopBuyCard(run, defId) {
  const s = run.shop;
  if (!s) return false;
  const item = s.cards.find((c) => c.defId === defId);
  if (!item || s.bought.includes(defId)) return false;
  if (run.gold < item.price) return false;
  run.gold -= item.price;
  s.bought.push(defId);
  run.deck.push(makeCard(defId, newCardId()));
  log(run, `Bought ${CARDS[defId].name} for ${item.price} gold.`);
  return true;
}

/** Buy the shop's card-removal service (pick a deck card by instance id). */
export function shopRemoveCard(run, cardInstanceId) {
  const s = run.shop;
  if (!s || s.removeUsed) return false;
  if (run.gold < s.removePrice) return false;
  const idx = run.deck.findIndex((c) => c.id === cardInstanceId);
  if (idx === -1) return false;
  run.gold -= s.removePrice;
  s.removeUsed = true;
  const removed = run.deck.splice(idx, 1)[0];
  log(run, `Removed ${CARDS[removed.defId].name} for ${s.removePrice} gold.`);
  return true;
}

/** Buy the shop's heal. */
export function shopHeal(run) {
  const s = run.shop;
  if (!s || s.healUsed) return false;
  if (run.gold < s.healPrice) return false;
  run.gold -= s.healPrice;
  s.healUsed = true;
  run.hp = Math.min(run.maxHp, run.hp + s.healAmount);
  log(run, `Bought a warm meal. +${s.healAmount} HP.`);
  return true;
}

/** Resolve an event choice by its effect id. */
export function resolveEvent(run, effect) {
  const e = run.event;
  if (!e || e.resolved) return false;
  e.resolved = true;
  switch (effect) {
    case 'flotsam_open':
      run.gold += 45; run.hp = Math.max(1, run.hp - 6);
      e.result = 'Inside: 45 gold, and something\'s teeth. You keep the gold. -6 HP.';
      break;
    case 'flotsam_leave':
      run.hp = Math.min(run.maxHp, run.hp + 5);
      e.result = 'You climb on. The tapping stops. +5 HP.';
      break;
    case 'siren_trade':
      run.maxHp = Math.max(20, run.maxHp - 8); run.hp = Math.min(run.hp, run.maxHp); run.gold += 80;
      e.result = 'The voice takes a memory. You will not miss it until you do. +80 gold, -8 max HP.';
      break;
    case 'siren_climb':
      run.nextLightBonus += 1;
      e.result = 'You hum your own song, louder. +1 Light next combat.';
      break;
    case 'wreck_wick':
      run.deck.push(makeCard('kindle', newCardId()));
      e.result = 'The wick burns clean and bright. Added Kindle to your deck.';
      break;
    case 'wreck_coins':
      run.gold += 35;
      e.result = 'A drowned sailor\'s purse, still dry inside. +35 gold.';
      break;
    default:
      e.result = 'Nothing happens.';
      break;
  }
  log(run, e.result);
  return true;
}

// ---- helpers ----

function log(run, text) {
  run.log.push(text);
  if (run.log.length > 40) run.log.shift();
}

function pushFx(run, fx) {
  run.fx.push(fx);
  if (run.fx.length > 60) run.fx.shift();
}

/** Drain the transient animation events (renderer consumes them once). */
export function drainFx(run) {
  const out = run.fx;
  run.fx = [];
  return out;
}

/** Damage number shown on an enemy's intent badge (strength already folded in at choose time). */
export function intentDamage(enemy) {
  const intent = enemy.intent;
  if (!intent) return 0;
  if (intent.kind === 'attack') return intent.damage;
  if (intent.kind === 'multi') return intent.damage * intent.hits;
  return 0;
}

/** Count cards in the deck by name (for the deck viewer). */
export function deckSummary(deck) {
  const counts = {};
  for (const card of deck) {
    const name = CARDS[card.defId].name + (card.upgraded ? '+' : '');
    counts[name] = (counts[name] || 0) + 1;
  }
  return Object.entries(counts).map(([name, count]) => ({ name, count }));
}
