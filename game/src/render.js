// DOM rendering for The Drowned Lantern. One render() per state change rebuilds the screen
// from the run state; floating combat numbers live in a persistent layer above it.
// No game rules here — render.js only shows what state.js decided.

import { CARDS, cardStats } from './cards.js';
import { ENEMIES, intentLabel } from './enemies.js';
import { NODE_LABELS } from './map.js';
import { SCREENS, drainFx, deckSummary, intentDamage } from './state.js';

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---- card glyphs (small stroke icons, drawn in the card's colour) ----
const GLYPH = {
  jab: (c) => `<path d="M26 4 L12 28 L22 28 L18 44 L34 20 L24 20 Z" fill="${c}"/>`,
  anchor: (c) => `<circle cx="24" cy="8" r="4" fill="none" stroke="${c}" stroke-width="3"/><path d="M24 12 V40 M10 26 Q10 40 24 40 Q38 40 38 26 M10 26 L6 30 M38 26 L42 30" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  flare: (c) => `<path d="M24 4 L27 17 L40 10 L31 21 L44 24 L31 27 L40 38 L27 31 L24 44 L21 31 L8 38 L17 27 L4 24 L17 21 L8 10 L21 17 Z" fill="${c}"/>`,
  rip: (c) => `<path d="M6 16 Q12 10 18 16 Q24 22 30 16 Q36 10 42 16 M6 26 Q12 20 18 26 Q24 32 30 26 Q36 20 42 26 M6 36 Q12 30 18 36 Q24 42 30 36 Q36 30 42 36" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  ember: (c) => `<path d="M24 4 C28 12 36 16 36 28 A12 12 0 1 1 12 28 C12 20 18 16 20 10 C22 14 24 14 24 18 C26 14 26 8 24 4 Z" fill="${c}"/>`,
  twin: (c) => `<path d="M10 38 L26 8 M22 40 L38 10" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M26 8 L32 8 M38 10 L44 10" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  harpoon: (c) => `<path d="M8 40 L34 14 M34 14 L26 12 M34 14 L36 22 M14 34 L20 28" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M34 14 L42 6 L40 16 Z" fill="${c}"/>`,
  drown: (c) => `<path d="M24 6 C24 6 12 22 12 30 A12 12 0 1 0 36 30 C36 22 24 6 24 6 Z" fill="${c}"/>`,
  ward: (c) => `<path d="M24 5 L40 11 V24 C40 34 32 41 24 44 C16 41 8 34 8 24 V11 Z" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M24 14 V34" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  bulwark: (c) => `<g fill="none" stroke="${c}" stroke-width="3"><rect x="8" y="10" width="32" height="28"/><path d="M8 19 H40 M8 29 H40 M18 10 V19 M30 19 V29 M18 29 V38"/></g>`,
  kindle: (c) => `<path d="M24 6 C27 13 34 16 34 26 A10 10 0 1 1 14 26 C14 20 18 17 19 12 C21 15 23 15 23 18 C24 14 24 9 24 6 Z" fill="${c}"/><path d="M24 42 H14 M24 42 H34" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  focus: (c) => `<path d="M24 20 V40 M18 40 H30" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M24 4 C26 9 30 11 30 16 A6 6 0 1 1 18 16 C18 11 22 9 24 4 Z" fill="${c}"/>`,
  glow: (c) => `<circle cx="24" cy="24" r="9" fill="${c}"/><g stroke="${c}" stroke-width="3" stroke-linecap="round"><path d="M24 5 V11 M24 37 V43 M5 24 H11 M37 24 H43 M10 10 L14 14 M34 34 L38 38 M38 10 L34 14 M14 34 L10 38"/></g>`,
  soothe: (c) => `<path d="M24 40 C10 30 6 20 10 13 C13 8 20 8 24 14 C28 8 35 8 38 13 C42 20 38 30 24 40 Z" fill="${c}"/>`,
  salt: (c) => `<g fill="${c}"><circle cx="12" cy="14" r="3"/><circle cx="24" cy="9" r="3"/><circle cx="36" cy="14" r="3"/><circle cx="18" cy="24" r="3"/><circle cx="30" cy="24" r="3"/><circle cx="24" cy="34" r="3"/></g><path d="M24 34 V42" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  net: (c) => `<g stroke="${c}" stroke-width="2.5"><path d="M8 8 L40 40 M40 8 L8 40 M24 4 V44 M4 24 H44"/></g><circle cx="24" cy="24" r="5" fill="none" stroke="${c}" stroke-width="2.5"/>`,
  stoke: (c) => `<path d="M24 2 C30 12 40 15 40 29 A16 16 0 1 1 8 29 C8 20 16 17 18 9 C20 14 22 14 22 18 C24 13 24 7 24 2 Z" fill="${c}"/>`,
  secondwind: (c) => `<path d="M6 16 H30 A6 6 0 1 0 30 28 H18 M6 26 H38 A6 6 0 1 1 38 38 H24 M6 36 H20" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
  everburn: (c) => `<path d="M20 6 H28 M22 6 V10 M26 6 V10" stroke="${c}" stroke-width="3" stroke-linecap="round"/><rect x="14" y="10" width="20" height="26" rx="3" fill="none" stroke="${c}" stroke-width="3"/><path d="M24 16 C26 20 29 21 29 26 A5 5 0 1 1 19 26 C19 21 22 20 24 16 Z" fill="${c}"/><path d="M16 40 H32" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`,
};

function cardGlyph(def) {
  const fn = GLYPH[def.art] || GLYPH.jab;
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${fn(def.color)}</svg>`;
}

// ---- enemy art (stylised SVG silhouettes, one per enemy type) ----
function enemyArt(defId, color) {
  const s = (inner) => `<svg viewBox="0 0 120 120" aria-hidden="true">${inner}</svg>`;
  switch (defId) {
    case 'sailor':
      return s(`<ellipse cx="60" cy="112" rx="34" ry="6" fill="rgba(0,0,0,0.4)"/>
        <path d="M60 34 C42 34 36 52 38 74 L34 108 L46 108 L50 84 L70 84 L74 108 L86 108 L82 74 C84 52 78 34 60 34 Z" fill="${color}"/>
        <circle cx="60" cy="24" r="15" fill="#d8e8dd"/>
        <ellipse cx="55" cy="22" rx="3" ry="4" fill="#0a1a20"/><ellipse cx="66" cy="22" rx="3" ry="4" fill="#0a1a20"/>
        <path d="M44 12 Q60 2 76 12 L74 18 Q60 10 46 18 Z" fill="#2a4a55"/>
        <path d="M50 84 L40 96 M70 84 L80 96" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`);
    case 'eel':
      return s(`<ellipse cx="60" cy="112" rx="34" ry="6" fill="rgba(0,0,0,0.4)"/>
        <path d="M20 92 Q40 40 60 66 Q78 88 96 44" fill="none" stroke="${color}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="98" cy="38" r="13" fill="${color}"/>
        <circle cx="102" cy="34" r="3" fill="#0a1a20"/><path d="M108 44 Q112 48 106 50" stroke="#0a1a20" stroke-width="2" fill="none"/>
        <path d="M30 78 L36 66 M48 62 L52 50" stroke="#8fd4ff" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`);
    case 'brute':
      return s(`<ellipse cx="60" cy="112" rx="36" ry="6" fill="rgba(0,0,0,0.4)"/>
        <rect x="26" y="44" width="68" height="62" rx="22" fill="${color}"/>
        <circle cx="42" cy="58" r="7" fill="#8a7a5f"/><circle cx="78" cy="62" r="8" fill="#8a7a5f"/><circle cx="60" cy="50" r="6" fill="#8a7a5f"/>
        <circle cx="48" cy="34" r="12" fill="${color}"/><circle cx="72" cy="34" r="12" fill="${color}"/>
        <ellipse cx="48" cy="32" rx="3.5" ry="5" fill="#0a1a20"/><ellipse cx="72" cy="32" rx="3.5" ry="5" fill="#0a1a20"/>
        <path d="M46 74 H74 M52 84 H68" stroke="#0a1a20" stroke-width="3" stroke-linecap="round"/>
        <path d="M26 60 L12 52 M94 60 L108 52" stroke="${color}" stroke-width="8" stroke-linecap="round"/>`);
    case 'wisp':
      return s(`<ellipse cx="60" cy="112" rx="30" ry="5" fill="rgba(0,0,0,0.4)"/>
        <path d="M60 8 C70 26 88 34 88 62 A28 28 0 1 1 32 62 C32 44 44 36 48 22 C52 30 56 30 56 36 C58 26 58 16 60 8 Z" fill="${color}" opacity="0.92"/>
        <ellipse cx="50" cy="62" rx="4" ry="6" fill="#0a1a20"/><ellipse cx="70" cy="62" rx="4" ry="6" fill="#0a1a20"/>
        <path d="M52 78 Q60 84 68 78" stroke="#0a1a20" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    case 'hound':
      return s(`<ellipse cx="60" cy="112" rx="36" ry="6" fill="rgba(0,0,0,0.4)"/>
        <ellipse cx="58" cy="78" rx="34" ry="22" fill="${color}"/>
        <circle cx="92" cy="56" r="17" fill="${color}"/>
        <path d="M84 42 L78 26 L90 38 Z M96 40 L104 24 L108 40 Z" fill="${color}"/>
        <ellipse cx="96" cy="54" rx="3" ry="4" fill="#0a1a20"/>
        <path d="M104 62 Q112 64 108 70" stroke="#0a1a20" stroke-width="2.5" fill="none"/>
        <path d="M30 94 V110 M48 96 V110 M72 96 V110" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
        <path d="M26 70 Q12 66 14 52" stroke="${color}" stroke-width="7" fill="none" stroke-linecap="round"/>`);
    case 'witch':
      return s(`<ellipse cx="60" cy="112" rx="32" ry="6" fill="rgba(0,0,0,0.4)"/>
        <path d="M60 18 L34 108 L86 108 Z" fill="${color}"/>
        <circle cx="60" cy="46" r="14" fill="#d8e8c8"/>
        <path d="M44 44 Q60 8 76 44 Q60 30 44 44 Z" fill="${color}"/>
        <ellipse cx="55" cy="44" rx="2.5" ry="4" fill="#0a1a20"/><ellipse cx="65" cy="44" rx="2.5" ry="4" fill="#0a1a20"/>
        <path d="M40 108 Q36 84 44 74 M80 108 Q84 84 76 74 M60 108 V80" stroke="#4a7a4a" stroke-width="3" fill="none" stroke-linecap="round"/>`);
    case 'captain':
      return s(`<ellipse cx="60" cy="112" rx="36" ry="6" fill="rgba(0,0,0,0.4)"/>
        <path d="M60 40 C44 40 38 56 40 78 L36 108 L84 108 L80 78 C82 56 76 40 60 40 Z" fill="#2a3a4a"/>
        <circle cx="60" cy="28" r="14" fill="#d8c8a8"/>
        <path d="M46 66 Q60 60 74 66 L72 84 Q60 92 48 84 Z" fill="#e8e0cc"/>
        <ellipse cx="55" cy="26" rx="2.5" ry="3.5" fill="#0a1a20"/><ellipse cx="65" cy="26" rx="2.5" ry="3.5" fill="#0a1a20"/>
        <path d="M30 20 Q60 2 90 20 Q78 26 60 24 Q42 26 30 20 Z" fill="${color}"/>
        <path d="M52 84 L48 100 M68 84 L72 100" stroke="#e8b34a" stroke-width="3" stroke-linecap="round"/>`);
    default:
      return s(`<circle cx="60" cy="60" r="40" fill="${color}"/>`);
  }
}

// ---- card html ----
function cardHtml(card, opts = {}) {
  const st = cardStats(card);
  const cls = ['card'];
  if (st.type === 'power') cls.push('power');
  if (card.upgraded) cls.push('upgraded');
  if (opts.small) cls.push('small');
  if (opts.unplayable) cls.push('unplayable');
  if (opts.selected) cls.push('selected');
  if (opts.pickable) cls.push('pickable');
  const data = opts.dataAttrs || '';
  const price = opts.price !== undefined
    ? `<div class="price${opts.sold ? ' sold' : ''}">${opts.sold ? 'SOLD' : `${opts.price} gold`}</div>`
    : '';
  return `<div class="${cls.join(' ')}" ${data} data-card="${card.id}">
    <div class="cost">${st.cost}</div>
    <div class="cname">${escapeHtml(st.name)}</div>
    <div class="cart">${cardGlyph(st.def)}</div>
    <div class="ctype">${st.type}</div>
    <div class="ctext">${escapeHtml(st.text)}</div>
    ${price}
  </div>`;
}

function statusChips(enemy) {
  const chips = [];
  if (enemy.block > 0) chips.push(`<span class="status-chip">🛡 ${enemy.block} Block</span>`);
  if (enemy.strength > 0) chips.push(`<span class="status-chip good">+${enemy.strength} Str</span>`);
  if (enemy.weak > 0) chips.push(`<span class="status-chip good">Weak ${enemy.weak}</span>`);
  if (enemy.vulnerable > 0) chips.push(`<span class="status-chip good">Vuln ${enemy.vulnerable}</span>`);
  if (enemy.burn > 0) chips.push(`<span class="status-chip good">Burn ${enemy.burn}</span>`);
  return chips.join('');
}

function intentBadge(enemy) {
  const intent = enemy.intent;
  if (!intent || enemy.hp <= 0) return '<span class="intent">—</span>';
  const kindCls = intent.kind === 'block' ? 'block-intent'
    : intent.kind === 'buff' ? 'buff-intent'
    : intent.kind === 'debuff' ? 'debuff-intent'
    : intent.kind === 'heal' ? 'heal-intent' : '';
  const icon = intent.kind === 'attack' || intent.kind === 'multi' ? '⚔'
    : intent.kind === 'block' ? '🛡'
    : intent.kind === 'buff' ? '▲'
    : intent.kind === 'debuff' ? '☠'
    : intent.kind === 'heal' ? '✚' : '•';
  return `<span class="intent ${kindCls}">${icon} ${escapeHtml(intentLabel(intent))}</span>`;
}

// ---- renderer ----
export function createRenderer(root, fxLayer) {
  const ui = { deckOpen: false, restPicking: false, shopRemoving: false };
  let actions = {};

  function topbar(run) {
    const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
    const floor = run.stats.floors;
    return `<div class="topbar">
      <div class="game-title">THE DROWNED LANTERN<small>KEEPER OF THE DROWNED LIGHT</small></div>
      <div class="pill"><span class="label">HP</span><span class="hpbar${hpPct <= 25 ? ' low' : ''}"><i style="width:${hpPct}%"></i></span><span>${run.hp} / ${run.maxHp}</span></div>
      <div class="pill"><span class="label">Gold</span>🪙 ${run.gold}</div>
      <div class="pill"><span class="label">Floor</span>${floor === 0 ? '—' : floor} / 5</div>
      ${run.combat && run.screen === 'combat' ? `<div class="pill light-pill"><span class="flame">🔥</span><span class="label">Light</span>${run.combat.light}</div>` : ''}
      <div class="spacer"></div>
      <button class="pill" data-action="toggle-deck">🂠 Deck (${run.deck.length})</button>
      <button class="pill" data-action="toggle-sound">${actions.muted ? '🔇 Muted' : '🔊 Sound'}</button>
    </div>`;
  }

  function titleScreen(run) {
    return `<div class="screen"><div class="center-col">
      <h1 class="big-title">THE DROWNED LANTERN</h1>
      <p class="subtitle">The lighthouse drowned a hundred years ago — but its lamp still burns
      under the water, and something down there wants it out. You are the last Keeper.
      Climb the flooded stairwell, fight what lives in the dark, and light the great lamp again.</p>
      <button class="btn" data-action="start-run">BEGIN THE DESCENT</button>
      <div class="howto">
        <div class="tip"><b>⚔ Fight with cards</b><span>Click a card, then click an enemy. Each card costs Flame — you get 3 every turn.</span></div>
        <div class="tip"><b>🔥 Kindle the Light</b><span>Some cards raise your Light. Flare, Lantern Glow and Ember Slash grow stronger the more Light you hold.</span></div>
        <div class="tip"><b>👁 Read the intents</b><span>Every enemy shows what it will do next — attack, block, curse or heal. Plan around it.</span></div>
        <div class="tip"><b>🗺 Climb the map</b><span>Pick one room per floor: battles, elites, rest sites, shops and strange events — then face the Drowned Captain.</span></div>
      </div>
      <p class="kbd-hint"><b>Keys:</b> 1–9 play cards · <b>Space</b> end turn · <b>Esc</b> deselect · <b>D</b> deck</p>
    </div></div>`;
  }

  function mapScreen(run) {
    const map = run.map;
    const W = 100, H = 100;
    let lines = '';
    for (const a of map.nodes) {
      for (const b of map.nodes) {
        if (b.column === a.column + 1) {
          lines += `<line x1="${a.x * W}" y1="${a.y * H}" x2="${b.x * W}" y2="${b.y * H}" stroke="rgba(232,179,74,0.28)" stroke-width="0.35"/>`;
        }
      }
    }
    const icons = { battle: '⚔', elite: '💀', rest: '🔥', shop: '🪙', event: '?', boss: '👑' };
    const nodes = map.nodes.map((n) => {
      const cls = ['map-node'];
      if (n.completed) cls.push('completed');
      else if (n.available) cls.push('available');
      else cls.push('locked');
      if (n.type === 'boss') cls.push('boss-node');
      const label = n.completed ? '✓' : NODE_LABELS[n.type];
      return `<button class="${cls.join(' ')}" style="left:${n.x * 100}%;top:${n.y * 100}%" data-action="enter-node" data-node="${n.id}" ${n.available && !n.completed ? '' : 'disabled'}>
        <span class="icon">${icons[n.type]}</span><span>${label}</span></button>`;
    }).join('');
    return `<div class="screen">
      <p class="map-caption">The stairwell climbs through the drowned floors. <b>Choose your next room</b> — the gold-lit rooms are open to you.</p>
      <div class="map-wrap">
        <svg class="map-svg" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
        ${nodes}
      </div>
      <div class="map-legend"><span><b>⚔</b> Battle</span><span><b>💀</b> Elite — harder, richer</span><span><b>🔥</b> Rest — heal or upgrade</span><span><b>🪙</b> Shop</span><span><b>?</b> Event</span><span><b>👑</b> Boss — the Drowned Captain</span></div>
    </div>`;
  }

  function combatScreen(run) {
    const c = run.combat;
    const living = c.enemies.filter((e) => e.hp > 0);
    const selected = c.selectedCardId ? c.hand.find((x) => x.id === c.selectedCardId) : null;
    const selectedStats = selected ? cardStats(selected) : null;
    const enemiesHtml = c.enemies.map((e) => {
      const def = ENEMIES[e.defId];
      const hpPct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
      const targetable = selected && selectedStats && selectedStats.target === 'enemy' && e.hp > 0;
      return `<div class="enemy${e.hp <= 0 ? ' dead' : ''}${e.elite ? ' elite' : ''}${targetable ? ' targetable' : ''}" id="enemy-${e.id}" data-action="enemy" data-enemy="${e.id}">
        ${intentBadge(e)}
        <div class="art">${enemyArt(e.defId, def.color)}</div>
        <div class="ename">${escapeHtml(e.name)}${e.elite ? ' <span class="elite-tag">ELITE</span>' : ''}</div>
        <div class="eblurb">${escapeHtml(def.blurb)}</div>
        <div class="ehp"><span class="hpbar"><i style="width:${hpPct}%"></i></span><span class="hpnum">${e.hp} / ${e.maxHp}</span></div>
        <div class="estatuses">${statusChips(e)}</div>
      </div>`;
    }).join('');
    const playerChips = [
      c.block > 0 ? `<span class="block-chip">🛡 ${c.block} Block</span>` : '',
      c.weak > 0 ? `<span class="status-chip bad">Weak ${c.weak}</span>` : '',
      c.vulnerable > 0 ? `<span class="status-chip bad">Vulnerable ${c.vulnerable}</span>` : '',
      c.powers.lightPerTurn > 0 ? `<span class="status-chip good">Everburning +${c.powers.lightPerTurn}</span>` : '',
    ].join('');
    const handHtml = c.hand.map((card, i) => {
      const st = cardStats(card);
      const unplayable = st.cost > c.energy || c.phase !== 'player';
      return cardHtml(card, {
        unplayable,
        selected: c.selectedCardId === card.id,
        dataAttrs: `data-action="card" data-card="${card.id}" data-index="${i}"`,
      });
    }).join('');
    const hint = selected
      ? (selectedStats.target === 'enemy' ? `Playing ${selectedStats.name} — click an enemy to strike.` : `Playing ${selectedStats.name} — click the card again to play it.`)
      : (c.phase === 'player' ? 'Click a card, then click an enemy. Space ends your turn.' : 'The drowned things are moving…');
    const lastLog = run.log.length ? run.log[run.log.length - 1] : '';
    return `<div class="screen">
      <div class="combat-top">
        <div class="player-panel" id="player-panel">
          <div class="who">🕯 The Keeper</div>
          <div class="row"><span class="hpbar"><i style="width:${Math.max(0, Math.round((run.hp / run.maxHp) * 100))}%"></i></span><span class="hpnum">${run.hp} / ${run.maxHp}</span></div>
          <div class="row">🔥 Light <b>${c.light}</b> &nbsp;·&nbsp; Turn ${c.turn}</div>
          <div class="row">${playerChips}</div>
        </div>
        <div class="enemies">${enemiesHtml}</div>
      </div>
      <div class="combat-mid">${escapeHtml(lastLog)}${hint ? ` — ${escapeHtml(hint)}` : ''}</div>
      <div class="hand-zone">
        <div class="pile" data-action="show-draw"><div class="stack">${c.drawPile.length}</div><div class="lbl">Draw pile</div></div>
        <div class="hand">${handHtml}</div>
        <div class="energy">${c.energy}<small>FLAME</small></div>
        <button class="btn endturn" data-action="end-turn" ${c.phase === 'player' ? '' : 'disabled'}>END TURN ⏎</button>
        <div class="pile" data-action="show-discard"><div class="stack discard">${c.discardPile.length}</div><div class="lbl">Discard</div></div>
      </div>
    </div>`;
  }

  function rewardScreen(run) {
    const r = run.reward;
    const cards = r.cards.map((defId) => {
      const card = { defId, id: `reward-${defId}`, upgraded: false };
      return cardHtml(card, { dataAttrs: `data-action="reward-card" data-card="${defId}"` });
    }).join('');
    return `<div class="screen"><div class="overlay">
      <h2>THE WATER STILLS</h2>
      <p class="sub">The room is yours. <b style="color:var(--gold-bright)">+${r.gold} gold</b> — and something the drowned thing was carrying. Choose one card to keep:</p>
      <div class="row">${cards}</div>
      <button class="btn ghost" data-action="reward-skip">Skip — keep climbing</button>
    </div></div>`;
  }

  function restScreen(run) {
    const r = run.rest;
    const healAmt = Math.floor(run.maxHp * 0.3);
    const deckCards = run.deck.map((card) => cardHtml(card, {
      pickable: ui.restPicking && !card.upgraded,
      dataAttrs: `data-action="rest-upgrade" data-card="${card.id}"`,
    })).join('');
    return `<div class="screen"><div class="overlay">
      <h2>🔥 REST SITE</h2>
      <p class="sub">${escapeHtml(r.flavour)} The lamp burns steady here. Choose one:</p>
      <div class="rest-actions">
        <button class="btn" data-action="rest-heal" ${r.healed || r.upgraded ? 'disabled' : ''}>Rest — heal ${healAmt} HP</button>
        <button class="btn ghost" data-action="rest-pick" ${r.healed || r.upgraded ? 'disabled' : ''}>${ui.restPicking ? 'Pick a card to upgrade ↓' : 'Upgrade a card'}</button>
      </div>
      ${r.healed ? '<p class="result-text">You sleep by the lamp. +HP.</p>' : ''}
      ${r.upgraded ? '<p class="result-text">The card burns brighter now.</p>' : ''}
      ${ui.restPicking && !r.upgraded ? `<div class="deck-grid">${deckCards}</div>` : ''}
      ${(r.healed || r.upgraded) ? '<button class="btn" data-action="leave-node">Climb on</button>' : ''}
    </div></div>`;
  }

  function shopScreen(run) {
    const s = run.shop;
    const cards = s.cards.map((item) => {
      const card = { defId: item.defId, id: `shop-${item.defId}`, upgraded: false };
      const sold = s.bought.includes(item.defId);
      return cardHtml(card, {
        price: item.price, sold,
        dataAttrs: `data-action="shop-buy" data-card="${item.defId}"`,
      });
    }).join('');
    const deckCards = ui.shopRemoving ? run.deck.map((card) => cardHtml(card, {
      pickable: true,
      dataAttrs: `data-action="shop-remove-pick" data-card="${card.id}"`,
    })).join('') : '';
    return `<div class="screen"><div class="overlay">
      <h2>🪙 THE DROWNED PEDLAR</h2>
      <p class="sub">"Cards, keeper? Dry ones. Mostly dry." You hold <b style="color:var(--gold-bright)">${run.gold} gold</b>.</p>
      <div class="row">${cards}</div>
      <div class="rest-actions">
        <button class="btn ghost" data-action="shop-remove" ${s.removeUsed ? 'disabled' : ''}>${s.removeUsed ? 'Card removed ✓' : `Remove a card — ${s.removePrice} gold`}</button>
        <button class="btn ghost" data-action="shop-heal" ${s.healUsed ? 'disabled' : ''}>${s.healUsed ? 'Meal eaten ✓' : `Warm meal — heal ${s.healAmount} HP, ${s.healPrice} gold`}</button>
        <button class="btn" data-action="leave-node">Leave the shop</button>
      </div>
      ${ui.shopRemoving && !s.removeUsed ? `<p class="sub">Pick a card to throw overboard:</p><div class="deck-grid">${deckCards}</div>` : ''}
      <p class="shop-note">Cards you buy join your deck at once.</p>
    </div></div>`;
  }

  function eventScreen(run) {
    const e = run.event;
    const choices = e.resolved ? '' : e.def.choices.map((ch) => `<button class="choice" data-action="event-choice" data-effect="${ch.effect}"><b>${escapeHtml(ch.label)}</b><span>${escapeHtml(ch.detail)}</span></button>`).join('');
    return `<div class="screen"><div class="overlay">
      <h2>❓ ${escapeHtml(e.def.title.toUpperCase())}</h2>
      <p class="event-text">${escapeHtml(e.def.text)}</p>
      ${e.resolved ? `<p class="result-text">${escapeHtml(e.result)}</p><button class="btn" data-action="leave-node">Climb on</button>` : `<div class="row">${choices}</div>`}
    </div></div>`;
  }

  function endScreen(run, victory) {
    const s = run.stats;
    return `<div class="screen"><div class="center-col">
      <h1 class="${victory ? 'victory-title' : 'defeat-title'}">${victory ? 'THE LIGHT IS LIT' : 'THE DARK TAKES YOU'}</h1>
      <p class="subtitle">${victory
        ? 'The great lamp flares above the black water. The Drowned Captain sinks, and for the first time in a hundred years the lighthouse stands lit — a road home for every lost ship.'
        : 'Your lantern gutters and dies. The stairwell keeps its keeper, and the light below waits for the next one fool enough to climb.'}</p>
      <div class="stats-table">
        <div class="srow"><span>Floors climbed</span><b>${s.floors} / 5</b></div>
        <div class="srow"><span>Combats won</span><b>${s.combatsWon}</b></div>
        <div class="srow"><span>Turns fought</span><b>${s.turns}</b></div>
        <div class="srow"><span>Cards played</span><b>${s.cardsPlayed}</b></div>
        <div class="srow"><span>Damage dealt</span><b>${s.damageDealt}</b></div>
        <div class="srow"><span>Gold gathered</span><b>${s.goldEarned}</b></div>
        <div class="srow"><span>Deck size</span><b>${run.deck.length} cards</b></div>
      </div>
      <button class="btn" data-action="restart">CLIMB AGAIN</button>
    </div></div>`;
  }

  function deckOverlay(run) {
    const summary = deckSummary(run.deck);
    const cards = run.deck.map((card) => cardHtml(card, { small: true })).join('');
    return `<div class="overlay" data-action="toggle-deck">
      <h2>YOUR DECK — ${run.deck.length} CARDS</h2>
      <p class="sub">${summary.map((s) => `${s.count}× ${escapeHtml(s.name)}`).join(' · ')}</p>
      <div class="deck-grid">${cards}</div>
      <p class="kbd-hint">Click anywhere to close</p>
    </div>`;
  }

  function render(run) {
    let screenHtml = '';
    switch (run.screen) {
      case SCREENS.TITLE: screenHtml = titleScreen(run); break;
      case SCREENS.MAP: screenHtml = mapScreen(run); break;
      case SCREENS.COMBAT: screenHtml = combatScreen(run); break;
      case SCREENS.REWARD: screenHtml = rewardScreen(run); break;
      case SCREENS.REST: screenHtml = restScreen(run); break;
      case SCREENS.SHOP: screenHtml = shopScreen(run); break;
      case SCREENS.EVENT: screenHtml = eventScreen(run); break;
      case SCREENS.VICTORY: screenHtml = endScreen(run, true); break;
      case SCREENS.DEFEAT: screenHtml = endScreen(run, false); break;
      default: screenHtml = titleScreen(run);
    }
    root.innerHTML = (run.screen === SCREENS.TITLE ? '' : topbar(run)) + screenHtml
      + (ui.deckOpen ? deckOverlay(run) : '');
  }

  /** Spawn floating numbers for drained fx events, anchored to enemy/player elements. */
  function showFx(events) {
    for (const fx of events) {
      const anchor = fx.targetId === 'player'
        ? document.getElementById('player-panel')
        : document.getElementById(`enemy-${fx.targetId}`);
      const rect = anchor ? anchor.getBoundingClientRect() : { left: window.innerWidth / 2, top: 200, width: 0, height: 0 };
      const el = document.createElement('div');
      const text = fx.text || (fx.amount > 0 ? `-${fx.amount}` : '');
      const cls = fx.kind === 'damage' ? 'dmg' : fx.kind === 'block' ? 'block'
        : fx.kind === 'heal' ? 'heal' : fx.kind === 'light' ? 'light'
        : fx.kind === 'burn' ? 'burn' : 'status';
      el.className = `fx-num ${cls}`;
      el.textContent = fx.kind === 'damage' ? `-${fx.amount}`
        : fx.kind === 'block' ? `+${fx.amount} Block`
        : fx.kind === 'heal' ? `+${fx.amount}`
        : fx.kind === 'light' ? `+${fx.amount} Light`
        : fx.kind === 'burn' ? `${fx.amount} Burn`
        : (fx.text || '');
      el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 40 - 20)}px`;
      el.style.top = `${rect.top + 30}px`;
      fxLayer.appendChild(el);
      window.setTimeout(() => el.remove(), 1050);
    }
  }

  return {
    render,
    showFx,
    setActions(a) { actions = a; },
    get ui() { return ui; },
    resetUi() { ui.deckOpen = false; ui.restPicking = false; ui.shopRemoving = false; },
  };
}
