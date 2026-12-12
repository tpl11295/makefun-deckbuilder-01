// Bootstrap and input for The Drowned Lantern.
// Wires the renderer to the rules: clicks and keys become state.js calls, then a re-render.
// Also hosts the headless self-test (?selftest=1) and the screenshot scenes (?shot=…).

import { CARDS, cardStats } from './cards.js';
import { availableNodes } from './map.js';
import {
  SCREENS, createRun, startRun, enterNode, playCard, endPlayerTurn,
  chooseReward, restHeal, restUpgrade, shopBuyCard, shopRemoveCard, shopHeal,
  resolveEvent, leaveNode, drainFx, livingEnemies,
} from './state.js';
import { createRenderer } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { stageShot, autopilotCombat, autopilotTurn } from './shots.js';

const app = document.getElementById('app');
const fxLayer = document.getElementById('fx-layer');
const renderer = createRenderer(app, fxLayer);

let run = createRun(1);
let muted = false;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || '1');
const selftest = params.get('selftest') === '1';
const uitest = params.get('uitest') === '1';

if (shotName) {
  run = stageShot(shotName, Number.isFinite(seedParam) ? seedParam : 1);
} else if (selftest) {
  runSelfTest();
} else if (uitest) {
  runUiTest();
} else {
  run = createRun(Date.now() % 2147483647);
}

function refresh(fx = true) {
  renderer.render(run);
  if (fx) renderer.showFx(drainFx(run));
}

function afterAction(sound) {
  if (sound) sound();
  refresh();
  if (run.screen === SCREENS.VICTORY) sfx.win();
  if (run.screen === SCREENS.DEFEAT) sfx.lose();
}

function findNode(id) {
  return run.map.nodes.find((n) => n.id === id) || null;
}

function playSelectedOnEnemy(enemyId) {
  const c = run.combat;
  if (!c || c.phase !== 'player' || !c.selectedCardId) return;
  const res = playCard(run, c.selectedCardId, enemyId);
  if (res.ok) afterAction(sfx.card);
  else afterAction(null);
}

function clickCard(cardId) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return;
  const card = c.hand.find((x) => x.id === cardId);
  if (!card) return;
  const st = cardStats(card);
  if (st.cost > c.energy) { sfx.click(); return; }
  if (c.selectedCardId === card.id) {
    // Second click on the same card: play it (auto-targets the only enemy, or self/all).
    if (st.target === 'enemy') {
      const living = livingEnemies(run);
      if (living.length === 1) {
        const res = playCard(run, card.id, living[0].id);
        if (res.ok) afterAction(sfx.card);
        return;
      }
      // More than one enemy: keep it selected and wait for a target click.
      refresh(false);
      return;
    }
    const res = playCard(run, card.id, null);
    if (res.ok) afterAction(sfx.card);
    return;
  }
  c.selectedCardId = card.id;
  sfx.click();
  refresh(false);
}

function clickEnemy(enemyId) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return;
  const enemy = c.enemies.find((e) => e.id === enemyId);
  if (!enemy || enemy.hp <= 0) return;
  if (c.selectedCardId) {
    playSelectedOnEnemy(enemyId);
  }
}

const actions = {
  get muted() { return muted; },
};

renderer.setActions(actions);

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) {
    // Clicking empty space deselects the selected card.
    if (run.combat && run.combat.selectedCardId) {
      run.combat.selectedCardId = null;
      refresh(false);
    }
    return;
  }
  const action = el.dataset.action;
  switch (action) {
    case 'start-run':
      startRun(run);
      afterAction(sfx.card);
      break;
    case 'restart':
      run = createRun(Date.now() % 2147483647);
      renderer.resetUi();
      refresh(false);
      break;
    case 'enter-node': {
      const node = findNode(el.dataset.node);
      if (node) {
        renderer.resetUi();
        enterNode(run, node);
        afterAction(sfx.card);
      }
      break;
    }
    case 'card':
      clickCard(el.dataset.card);
      break;
    case 'enemy':
      clickEnemy(el.dataset.enemy);
      break;
    case 'end-turn':
      if (run.combat && run.combat.phase === 'player') {
        endPlayerTurn(run);
        afterAction(sfx.enemyTurn);
      }
      break;
    case 'reward-card':
      chooseReward(run, el.dataset.card);
      afterAction(sfx.coin);
      break;
    case 'reward-skip':
      chooseReward(run, null);
      afterAction(sfx.click);
      break;
    case 'rest-heal':
      if (restHeal(run)) afterAction(sfx.heal);
      break;
    case 'rest-pick':
      renderer.ui.restPicking = !renderer.ui.restPicking;
      refresh(false);
      break;
    case 'rest-upgrade':
      if (renderer.ui.restPicking && restUpgrade(run, el.dataset.card)) {
        renderer.ui.restPicking = false;
        afterAction(sfx.light);
      }
      break;
    case 'shop-buy':
      if (shopBuyCard(run, el.dataset.card)) afterAction(sfx.coin);
      break;
    case 'shop-remove':
      renderer.ui.shopRemoving = !renderer.ui.shopRemoving;
      refresh(false);
      break;
    case 'shop-remove-pick':
      if (renderer.ui.shopRemoving && shopRemoveCard(run, el.dataset.card)) {
        renderer.ui.shopRemoving = false;
        afterAction(sfx.coin);
      }
      break;
    case 'shop-heal':
      if (shopHeal(run)) afterAction(sfx.heal);
      break;
    case 'event-choice':
      if (resolveEvent(run, el.dataset.effect)) afterAction(sfx.card);
      break;
    case 'leave-node':
      leaveNode(run);
      afterAction(sfx.click);
      break;
    case 'toggle-deck':
      renderer.ui.deckOpen = !renderer.ui.deckOpen;
      refresh(false);
      break;
    case 'toggle-sound':
      muted = !muted;
      setMuted(muted);
      refresh(false);
      break;
    case 'show-draw':
    case 'show-discard':
      // Piles are shown by opening the deck viewer for now; the counts are the point.
      renderer.ui.deckOpen = true;
      refresh(false);
      break;
    default:
      break;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const c = run.combat;
  if (event.key === ' ') {
    event.preventDefault();
    if (c && c.phase === 'player' && run.screen === SCREENS.COMBAT) {
      endPlayerTurn(run);
      afterAction(sfx.enemyTurn);
    }
    return;
  }
  if (event.key === 'Escape') {
    if (renderer.ui.deckOpen) { renderer.ui.deckOpen = false; refresh(false); return; }
    if (c) { c.selectedCardId = null; refresh(false); }
    return;
  }
  if (event.key.toLowerCase() === 'd') {
    renderer.ui.deckOpen = !renderer.ui.deckOpen;
    refresh(false);
    return;
  }
  if (c && c.phase === 'player' && run.screen === SCREENS.COMBAT) {
    const idx = Number(event.key) - 1;
    if (Number.isInteger(idx) && idx >= 0 && idx < c.hand.length) {
      clickCard(c.hand[idx].id);
    }
  }
});

// ---- headless UI test: drives the real click handlers and reports the outcome ----
async function runUiTest() {
  const steps = [];
  const errors = [];
  const sleep = (ms) => new Promise((r) => window.setTimeout(r, ms));
  const click = (sel) => {
    const el = document.querySelector(sel);
    if (!el) { errors.push(`missing ${sel}`); return false; }
    el.click();
    return true;
  };
  try {
    await sleep(50);
    steps.push(`title screen=${run.screen}`);
    click('[data-action="start-run"]'); await sleep(50);
    steps.push(`after start=${run.screen}`);
    click('.map-node.available[data-action="enter-node"]'); await sleep(50);
    steps.push(`after enter=${run.screen} enemies=${run.combat ? run.combat.enemies.length : 0}`);
    // Play an attack card on the first living enemy via real clicks.
    const attack = run.combat.hand.find((c) => cardStats(c).type === 'attack');
    const enemy = run.combat.enemies[0];
    const hpBefore = enemy.hp;
    const energyBefore = run.combat.energy;
    click(`[data-card="${attack.id}"]`); await sleep(30);
    steps.push(`selected=${run.combat.selectedCardId === attack.id}`);
    click(`[data-enemy="${enemy.id}"]`); await sleep(50);
    steps.push(`enemy hp ${hpBefore}->${enemy.hp} energy ${energyBefore}->${run.combat.energy} hand=${run.combat.hand.length}`);
    if (enemy.hp >= hpBefore) errors.push('attack did no damage');
    // End the turn via the real button, then check the enemy acted and a new turn began.
    click('[data-action="end-turn"]'); await sleep(50);
    steps.push(`after end turn: phase=${run.combat ? run.combat.phase : 'none'} turn=${run.combat ? run.combat.turn : '-'} hand=${run.combat ? run.combat.hand.length : '-'}`);
    if (!run.combat || run.combat.turn !== 2) errors.push('turn did not advance to 2');
    // Open the deck viewer and close it.
    click('[data-action="toggle-deck"]'); await sleep(30);
    steps.push(`deck overlay open=${!!document.querySelector('.deck-grid')}`);
    click('[data-action="toggle-deck"]'); await sleep(30);
    // Keyboard: press 1 to select the first hand card.
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: '1', bubbles: true }));
    await sleep(30);
    steps.push(`key 1 selected=${run.combat.selectedCardId}`);
  } catch (err) {
    errors.push(err.message);
  }
  const summary = `UITEST ${errors.length === 0 ? 'PASS' : 'FAIL'} | ${steps.join(' || ')}${errors.length ? ` || ERRORS: ${errors.join('; ')}` : ''}`;
  window.__uitestResult = summary;
  document.title = summary;
  const div = document.createElement('div');
  div.id = 'uitest-result';
  div.textContent = summary;
  document.body.appendChild(div);
}

// ---- headless self-test: plays a whole run with the autopilot and reports the outcome ----
function runSelfTest() {
  const results = [];
  const errors = [];
  const seeds = [1, 7, 42];
  for (const seed of seeds) {
    try {
      const r = createRun(seed);
      startRun(r);
      let guard = 0;
      while (r.screen !== SCREENS.VICTORY && r.screen !== SCREENS.DEFEAT && guard < 400) {
        guard += 1;
        if (r.screen === SCREENS.MAP) {
          const nodes = availableNodes(r.map);
          if (nodes.length === 0) { errors.push(`seed ${seed}: no available nodes`); break; }
          // Prefer battle, then elite, then rest, then shop, then event, then boss.
          const order = ['battle', 'elite', 'rest', 'shop', 'event', 'boss'];
          nodes.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
          enterNode(r, nodes[0]);
        } else if (r.screen === SCREENS.COMBAT) {
          autopilotCombat(r);
        } else if (r.screen === SCREENS.REWARD) {
          chooseReward(r, r.reward.cards[0]);
        } else if (r.screen === SCREENS.REST) {
          restHeal(r);
          leaveNode(r);
        } else if (r.screen === SCREENS.SHOP) {
          const affordable = r.shop.cards.find((item) => item.price <= r.gold);
          if (affordable) shopBuyCard(r, affordable.defId);
          leaveNode(r);
        } else if (r.screen === SCREENS.EVENT) {
          resolveEvent(r, r.event.def.choices[0].effect);
          leaveNode(r);
        } else {
          errors.push(`seed ${seed}: stuck on screen ${r.screen}`);
          break;
        }
      }
      results.push(`seed ${seed}: ${r.screen} after ${guard} steps, hp ${r.hp}/${r.maxHp}, floors ${r.stats.floors}, combats ${r.stats.combatsWon}, deck ${r.deck.length}, gold ${r.gold}`);
    } catch (err) {
      errors.push(`seed ${seed}: ${err.message}`);
    }
  }
  const summary = `SELFTEST ${errors.length === 0 ? 'PASS' : 'FAIL'} | ${results.join(' || ')}${errors.length ? ` || ERRORS: ${errors.join('; ')}` : ''}`;
  window.__selftestResult = summary;
  document.title = summary;
  const div = document.createElement('div');
  div.id = 'selftest-result';
  div.textContent = summary;
  document.body.appendChild(div);
  // Also show the first seed's run on screen for a visual check.
  run = createRun(1);
  startRun(run);
  const node = availableNodes(run.map).find((n) => n.type === 'battle');
  enterNode(run, node);
  autopilotTurn(run);
}

// Expose the run for debugging and for the screenshot harness.
window.__game = {
  get run() { return run; },
  createRun, startRun, enterNode, playCard, endPlayerTurn, chooseReward,
  stageShot, autopilotCombat, autopilotTurn, CARDS, cardStats,
};

refresh(false);
