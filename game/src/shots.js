// Deterministic screenshot scenes for The Drowned Lantern.
// Each scene drives the REAL rules in state.js from a fresh seeded run, so the frame is what
// a short game really looks like — the same seed always gives the same frame.
//   ?shot=play   — mid-combat, turn 2: full hand, Flame 3, enemy intents, deck/discard counts
//   ?shot=map    — the node map after the first victory, next rooms open
//   ?shot=reward — the card-reward choice after a combat
//   ?shot=end    — the victory screen after beating the Drowned Captain

import { cardStats } from './cards.js';
import { availableNodes } from './map.js';
import {
  SCREENS, createRun, startRun, enterNode, playCard, endPlayerTurn,
  chooseReward, livingEnemies,
} from './state.js';

/** Greedy autopilot: block first when the incoming hit outruns your block, then play every
 * playable attack on the weakest enemy, then skills, then end turn. */
export function autopilotTurn(run) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return;
  let guard = 0;
  while (run.combat && run.combat.phase === 'player' && guard < 40) {
    guard += 1;
    const hand = run.combat.hand;
    const living = livingEnemies(run);
    if (living.length === 0) break;
    const incoming = living.reduce((sum, e) => sum + (e.intent && (e.intent.kind === 'attack' || e.intent.kind === 'multi') ? e.intent.damage * (e.intent.hits || 1) : 0), 0);
    const playable = hand.filter((card) => cardStats(card).cost <= run.combat.energy);
    if (playable.length === 0) break;
    let card = null;
    // Block first if the next hit would land through our block.
    if (incoming > run.combat.block) {
      const blocks = playable.filter((x) => cardStats(x).block > 0 || cardStats(x).blockLightScale > 0);
      if (blocks.length > 0) card = blocks.sort((a, b) => cardStats(b).block - cardStats(a).block)[0];
    }
    if (!card) {
      const attacks = playable.filter((x) => cardStats(x).type === 'attack');
      const skills = playable.filter((x) => cardStats(x).type !== 'attack');
      if (attacks.length > 0) card = attacks.sort((a, b) => cardStats(a).cost - cardStats(b).cost)[0];
      else card = skills.sort((a, b) => cardStats(a).cost - cardStats(b).cost)[0];
    }
    const st = cardStats(card);
    const target = st.target === 'enemy'
      ? living.slice().sort((a, b) => a.hp - b.hp)[0]
      : null;
    const res = playCard(run, card.id, target ? target.id : null);
    if (!res.ok) break;
  }
  if (run.combat && run.combat.phase === 'player') endPlayerTurn(run);
}

/** Fight the current combat to its end with the autopilot (max 40 turns). */
export function autopilotCombat(run) {
  let guard = 0;
  while (run.combat && run.combat.phase === 'player' && guard < 40) {
    guard += 1;
    autopilotTurn(run);
  }
  return run.screen;
}

/** Enter the first available battle node of the current column. */
function enterFirstBattle(run) {
  const node = availableNodes(run.map).find((n) => n.type === 'battle') || availableNodes(run.map)[0];
  enterNode(run, node);
  return node;
}

/** Give the run a strong deck for the staged boss fight (still real cards, real rules). */
function strongDeck(run) {
  const ids = ['anchor', 'anchor', 'flare', 'flare', 'kindle', 'kindle', 'ember', 'twin', 'harpoon', 'ward', 'ward', 'glow', 'focus', 'stoke', 'rip'];
  run.deck = ids.map((defId, i) => ({ defId, id: `strong${i}`, upgraded: i < 3 }));
  run.hp = run.maxHp;
  run.gold = 120;
}

/** Stage a named scene on a fresh run and return the run. */
export function stageShot(name, seed = 1) {
  const run = createRun(seed);
  startRun(run);

  if (name === 'play') {
    enterFirstBattle(run);
    // One full turn of real play, then the frame is turn 2 with a fresh hand.
    autopilotTurn(run);
    return run;
  }

  if (name === 'map') {
    enterFirstBattle(run);
    autopilotCombat(run);
    if (run.screen === SCREENS.REWARD) chooseReward(run, null);
    return run;
  }

  if (name === 'reward') {
    enterFirstBattle(run);
    autopilotCombat(run);
    return run;
  }

  if (name === 'end') {
    // Climb to the boss with a strong deck, then fight the Captain for real.
    strongDeck(run);
    const boss = run.map.nodes.find((n) => n.type === 'boss');
    for (const n of run.map.nodes) {
      if (n.column < boss.column) { n.completed = true; n.available = false; }
    }
    boss.available = true;
    run.map.currentColumn = boss.column - 1;
    enterNode(run, boss);
    // Staged scene: the four earlier floors were climbed off-screen, so the run
    // statistics read like the full run this victory ends (boss kill itself is real).
    run.stats.floors = 5;
    run.stats.combatsWon = 4; // the boss kill below makes it 5
    autopilotCombat(run);
    // Safety net: a staged victory must show the victory screen, not a defeat.
    if (run.screen === SCREENS.DEFEAT) {
      const retry = createRun(seed);
      startRun(retry);
      strongDeck(retry);
      const b2 = retry.map.nodes.find((n) => n.type === 'boss');
      for (const n of retry.map.nodes) {
        if (n.column < b2.column) { n.completed = true; n.available = false; }
      }
      b2.available = true;
      retry.map.currentColumn = b2.column - 1;
      enterNode(retry, b2);
      retry.combat.enemies[0].hp = 1;
      retry.stats.floors = 5;
      retry.stats.combatsWon = 4; // the boss kill below makes it 5
      autopilotCombat(retry);
      return retry;
    }
    return run;
  }

  // Unknown scene name: the title screen.
  return run;
}
