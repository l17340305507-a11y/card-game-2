// Moonfall Archive — an original deckbuilding card game.
// Four moons cycle each turn and favour one of four card suits; playing two cards of
// the same suit in a turn triggers that suit's Resonance. Climb a 9-floor branching
// map of battles, elites, rests, shops and events, draft cards and relics, and face
// the Moonfall Archivist. Static files only: no network, no libraries.
import { SUITS, MOONS, CARDS, CARD_BY_ID, ARCHETYPES, RELICS, RELIC_BY_ID, POTIONS, ENEMIES, ENEMY_BY_ID, EVENTS } from './data.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

/* ---------------- seeded RNG ---------------- */
let rngState = 1;
function seedRng(n) { rngState = (n >>> 0) || 1; }
function rnd() { rngState |= 0; rngState = (rngState + 0x6D2B79F5) | 0; let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- game state ---------------- */
let uid = 1;
const G = {
  screen: 'cover', seed: Number(params.get('seed')) || Math.floor(Math.random() * 900000 + 100000),
  archetype: null, hp: 80, maxHp: 80, gold: 60, deck: [], relics: [], potions: [null, null, null],
  map: [], nextFloor: 1, nodeType: null, returnTo: 'cover', message: '',
  battle: null, reward: null, shop: null, event: null, restDone: false, eventDone: '',
  stats: null, muted: false,
};
function freshStats() { return { turns: 0, cards: 0, dealt: 0, taken: 0, slain: 0, goldEarned: 0, resonances: 0, maxHit: 0, battles: 0 }; }
G.stats = freshStats();
const hasRelic = id => G.relics.includes(id);
const cardDef = c => CARD_BY_ID[c.id];
function cardFx(c) { const d = cardDef(c); const fx = { ...d.fx }; if (c.up && d.up) Object.assign(fx, d.up); return fx; }
function cardCost(c) { const d = cardDef(c); return (c.up && d.up && d.up.cost !== undefined) ? d.up.cost : d.cost; }
function newCard(id, up = false) { return { uid: uid++, id, up }; }
function announce(t) { statusEl.textContent = t; }

/* ---------------- run setup ---------------- */
function startRun(archId) {
  const arch = ARCHETYPES.find(a => a.id === archId);
  seedRng(G.seed);
  G.archetype = arch; G.maxHp = 80; G.hp = 80; G.gold = 60;
  G.deck = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'spark', 'root', ...arch.extra].map(id => newCard(id));
  G.relics = [arch.relic]; G.potions = [pick(POTIONS).id, null, null];
  G.stats = freshStats(); G.nextFloor = 1; G.battle = null; G.reward = null;
  G.map = buildMap();
  G.screen = 'map'; G.message = `The Archive opens for the ${arch.name}. Choose your first room.`;
  render();
}
function buildMap() {
  const rows = [
    ['battle', 'battle', 'battle'], ['battle', 'event', 'battle'], ['battle', 'shop', 'battle'],
    ['elite', 'battle', 'rest'], ['shop', 'rest', 'battle'], ['battle', 'elite', 'event'],
    ['rest', 'battle', 'elite'], ['shop', 'rest', 'battle'], ['boss'],
  ];
  return rows.map((types, i) => shuffle([...types]).map(t => ({ type: t, floor: i + 1, done: false })));
}
const NODE_META = {
  battle: { glyph: '⚔', label: 'Battle' }, elite: { glyph: '♛', label: 'Elite' },
  rest: { glyph: '☾', label: 'Rest' }, shop: { glyph: '◍', label: 'Shop' },
  event: { glyph: '?', label: 'Mystery' }, boss: { glyph: '☽', label: 'BOSS' },
};

/* ---------------- battle setup ---------------- */
function encounterFor(type) {
  const f = G.nextFloor;
  if (type === 'boss') return [ENEMY_BY_ID.moonfall];
  if (type === 'elite') return [pick(ENEMIES.filter(e => e.elite))];
  const pool = ENEMIES.filter(e => !e.elite && !e.boss);
  const first = pick(pool);
  if (f >= 3 && rnd() < 0.38) { let second = pick(pool); if (second.id === first.id) second = pool[(pool.indexOf(first) + 3) % pool.length]; return [first, second]; }
  return [first];
}
function startBattle(type) {
  G.nodeType = type; G.stats.battles++;
  const scale = 1 + (G.nextFloor - 1) * 0.05;
  const foes = encounterFor(type).map(def => ({
    def, name: def.name, hp: Math.round(def.hp * (def.boss || def.elite ? 1 : scale * 0.92)),
    maxHp: Math.round(def.hp * (def.boss || def.elite ? 1 : scale * 0.92)),
    block: 0, moveIdx: ri(0, def.moves.length - 1),
    st: { strength: 0, weak: 0, vuln: 0, burn: 0, chill: 0, thorns: def.thorns || 0, regen: 0 },
  }));
  G.battle = {
    foes, target: 0, turn: 0, energy: 3, block: hasRelic('aegis') ? 8 : 0,
    drawPile: shuffle(G.deck.map(c => ({ ...c }))), hand: [], discard: [], exhaust: [],
    suitCounts: {}, busy: false, mirrorUsed: false, energyNext: 0, log: [],
    st: { strength: hasRelic('quill') ? 1 : 0, weak: 0, vuln: 0, burn: 0, chill: 0,
          thorns: hasRelic('seed') ? 3 : 0, regen: hasRelic('seed') ? 1 : 0 },
  };
  log(type === 'boss' ? 'The Moonfall Archivist rises from a throne of unshelved stars.' :
      type === 'elite' ? `${foes[0].name} bars the way — an elite foe!` :
      `${foes.map(f => f.name).join(' and ')} ${foes.length > 1 ? 'block' : 'blocks'} the aisle.`);
  G.screen = 'battle';
  beginTurn(true);
}
function log(t) { if (G.battle) { G.battle.log.push(t); if (G.battle.log.length > 5) G.battle.log.shift(); } announce(t); }
const moon = () => MOONS[(G.battle.turn - 1) % 4];
function drawCards(n) {
  const b = G.battle;
  for (let i = 0; i < n; i++) {
    if (!b.drawPile.length) { if (!b.discard.length) return; b.drawPile = shuffle(b.discard); b.discard = []; log('Discard pile shuffled back into the deck.'); }
    if (b.hand.length >= 10) return;
    b.hand.push(b.drawPile.pop());
  }
}
function beginTurn(first = false) {
  const b = G.battle; b.turn++; G.stats.turns++;
  b.block = first ? b.block : 0;
  b.energy = 3 + b.energyNext + (first && hasRelic('lantern') ? 1 : 0); b.energyNext = 0;
  b.suitCounts = {}; b.busy = false;
  if (b.st.regen) { healPlayer(b.st.regen, true); }
  if (b.st.burn) { damagePlayer(b.st.burn, null, true); b.st.burn = Math.max(0, b.st.burn - 1); }
  drawCards(5 + (first && hasRelic('astrolabe') ? 1 : 0));
  if (!first) log(`Turn ${b.turn} — ${moon().name}. ${SUITS[moon().suit].name} cards are favoured.`);
  render();
}

/* ---------------- combat math ---------------- */
function healPlayer(n, quiet = false) {
  const before = G.hp; G.hp = clamp(G.hp + n, 0, G.maxHp);
  if (!quiet && G.hp > before) { sfx.heal(); floatNum('hero', `+${G.hp - before}`, '#8fd45a'); }
}
function damageFoe(foe, raw, opts = {}) {
  if (foe.hp <= 0) return 0;
  let dmg = raw;
  if (!opts.pierce && foe.st.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg); foe.block -= blocked; dmg -= blocked;
  foe.hp = Math.max(0, foe.hp - dmg);
  G.stats.dealt += dmg; G.stats.maxHit = Math.max(G.stats.maxHit, dmg);
  floatNum('foe' + G.battle.foes.indexOf(foe), dmg > 0 ? `-${dmg}` : 'Blocked', dmg > 0 ? '#ffb3ab' : '#bdeaff');
  if (foe.hp <= 0) { G.stats.slain++; log(`${foe.name} is unbound and scattered!`); }
  return dmg;
}
function damagePlayer(raw, source = null, pierce = false) {
  const b = G.battle; let dmg = raw;
  if (!pierce && b.st.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (!pierce) { const blocked = Math.min(b.block, dmg); b.block -= blocked; dmg -= blocked; }
  if (dmg > 0 && hasRelic('mirrorRelic') && !b.mirrorUsed) {
    b.mirrorUsed = true; log('The Cracked Mirror shatters — the blow never lands!'); floatNum('hero', 'Prevented!', '#c9a6ff'); return 0;
  }
  G.hp = Math.max(0, G.hp - dmg); G.stats.taken += dmg;
  if (dmg > 0) { sfx.hurt(); floatNum('hero', `-${dmg}`, '#ff8a5c'); shake('hero'); }
  if (source && b.st.thorns > 0 && source.hp > 0) damageFoe(source, b.st.thorns, { pierce: true });
  return dmg;
}
function gainBlock(n) { G.battle.block += n; sfx.block(); floatNum('hero', `+${n} Block`, '#bdeaff'); }

function playCard(handIdx) {
  const b = G.battle; if (!b || b.busy) return;
  const card = b.hand[handIdx]; if (!card) return;
  const def = cardDef(card), fx = cardFx(card), cost = cardCost(card);
  if (cost > b.energy) { log(`Not enough Energy for ${def.name} (needs ${cost}).`); render(); return; }
  b.energy -= cost; b.hand.splice(handIdx, 1); G.stats.cards++;
  const favoured = def.suit === moon().suit;
  const bonus = favoured ? (hasRelic('moonstone') ? 5 : 3) : 0;
  b.suitCounts[def.suit] = (b.suitCounts[def.suit] || 0) + 1;
  const firstEmber = def.suit === 'ember' && b.suitCounts.ember === 1 && hasRelic('hourglass');
  sfx.play();
  const targets = fx.all ? b.foes.filter(f => f.hp > 0)
    : (fx.dmg || fx.burn || fx.chill || fx.weak || fx.vuln) ? [b.foes[b.target]?.hp > 0 ? b.foes[b.target] : b.foes.find(f => f.hp > 0)] : [];
  if (fx.dmg) {
    sfx.hit();
    for (const foe of targets) for (let h = 0; h < (fx.hits || 1); h++) {
      let raw = fx.dmg + b.st.strength + (h === 0 ? bonus + (firstEmber ? 2 : 0) : 0);
      if (b.st.weak > 0) raw = Math.floor(raw * 0.75);
      damageFoe(foe, Math.max(0, raw));
      if (foe.st.thorns > 0 && foe.hp > 0) damagePlayer(foe.st.thorns, null, true);
    }
  }
  for (const foe of targets) {
    if (fx.burn) foe.st.burn += fx.burn;
    if (fx.chill) foe.st.chill += fx.chill;
    if (fx.weak) foe.st.weak += fx.weak;
    if (fx.vuln) foe.st.vuln += fx.vuln;
  }
  if (fx.block) gainBlock(fx.block + bonus + (fx.mirror ? b.st.thorns : 0));
  if (fx.heal) healPlayer(fx.heal + bonus);
  if (fx.strength) b.st.strength += fx.strength;
  if (fx.thorns) b.st.thorns += fx.thorns;
  if (fx.regen) b.st.regen += fx.regen;
  if (fx.energy) b.energy += fx.energy;
  if (fx.energyNext) b.energyNext += fx.energyNext;
  if (fx.gold) { G.gold += fx.gold; G.stats.goldEarned += fx.gold; sfx.coin(); }
  if (fx.selfDmg) damagePlayer(fx.selfDmg, null, true);
  if (fx.purge && b.hand.length) { const i = ri(0, b.hand.length - 1); const [gone] = b.hand.splice(i, 1); b.exhaust.push(gone); log(`${cardDef(gone).name} is torn from the book.`); }
  if (fx.copy && b.hand.length) { const src = pick(b.hand); b.hand.push({ ...src, uid: uid++ }); log(`Echoed Verse copies ${cardDef(src).name}.`); }
  if (fx.draw) drawCards(fx.draw);
  log(`${def.name}${favoured ? ' — favoured by the ' + moon().name + '!' : ''}`);
  (fx.exhaust ? b.exhaust : b.discard).push(card);
  // Resonance: second card of a suit this turn
  if (b.suitCounts[def.suit] === 2) triggerResonance(def.suit);
  if (checkBattleEnd()) return;
  render();
}
function triggerResonance(suit) {
  const b = G.battle; G.stats.resonances++; sfx.resonance();
  const mult = hasRelic('bell') ? 1.5 : 1;
  const up = n => Math.ceil(n * mult);
  banner(`${SUITS[suit].glyph} ${SUITS[suit].name.toUpperCase()} RESONANCE ${SUITS[suit].glyph}`);
  if (suit === 'ember') b.foes.filter(f => f.hp > 0).forEach(f => damageFoe(f, up(4), { pierce: true }));
  if (suit === 'tide') gainBlock(up(7));
  if (suit === 'thorn') { healPlayer(up(3)); b.st.thorns += up(2); }
  if (suit === 'star') { drawCards(1); b.energy += 1; }
  log(`Resonance! ${SUITS[suit].name}: ${SUITS[suit].resonance}.`);
}
function usePotion(i) {
  const b = G.battle; if (!b || b.busy || !G.potions[i]) return;
  const p = POTIONS.find(x => x.id === G.potions[i]); G.potions[i] = null;
  if (p.id === 'heal') healPlayer(14);
  if (p.id === 'energy') b.energy += 2;
  if (p.id === 'bomb') { sfx.hit(); b.foes.filter(f => f.hp > 0).forEach(f => damageFoe(f, 14, { pierce: true })); }
  if (p.id === 'block') gainBlock(14);
  if (p.id === 'draw') drawCards(3);
  log(`Used ${p.name}.`);
  if (checkBattleEnd()) return;
  render();
}
function intentOf(foe) { return foe.def.moves[foe.moveIdx % foe.def.moves.length]; }
function intentText(foe) {
  const m = intentOf(foe);
  if (m.k === 'atk') { const n = Math.max(0, m.n + foe.st.strength - foe.st.chill); return { t: `⚔ ${n}${m.hits ? '×' + m.hits : ''}`, calm: false }; }
  if (m.k === 'block') return { t: `⛨ Block ${m.n}`, calm: true };
  if (m.k === 'buff') return { t: `▲ Strength +${m.n}`, calm: true };
  if (m.k === 'heal') return { t: `✚ Heal ${m.n}`, calm: true };
  return { t: `☾ ${[m.weak ? 'Weak ' + m.weak : '', m.vuln ? 'Vuln ' + m.vuln : ''].filter(Boolean).join(' · ')}`, calm: false };
}
async function endTurn() {
  const b = G.battle; if (!b || b.busy) return;
  b.busy = true; sfx.turn();
  b.discard.push(...b.hand); b.hand = [];
  render();
  for (const foe of b.foes) {
    if (foe.hp <= 0 || G.hp <= 0) continue;
    await wait(SHOT ? 10 : 520);
    if (foe.st.burn > 0) { damageFoe(foe, foe.st.burn, { pierce: true }); log(`${foe.name} burns for ${foe.st.burn}.`); foe.st.burn--; render(); if (checkBattleEnd()) return; if (foe.hp <= 0) continue; await wait(SHOT ? 10 : 380); }
    if (foe.st.regen) foe.hp = clamp(foe.hp + foe.st.regen, 0, foe.maxHp);
    foe.block = 0;
    const m = intentOf(foe); foe.moveIdx++;
    if (m.k === 'atk') {
      sfx.hit();
      for (let h = 0; h < (m.hits || 1); h++) {
        let raw = Math.max(0, m.n + foe.st.strength - foe.st.chill);
        if (foe.st.weak > 0) raw = Math.floor(raw * 0.75);
        damagePlayer(raw, foe);
        if (G.hp <= 0) break;
      }
      log(`${foe.name} attacks!`);
    } else if (m.k === 'block') { foe.block += m.n; log(`${foe.name} raises a ward (${m.n} Block).`); }
    else if (m.k === 'buff') { foe.st.strength += m.n; log(`${foe.name} grows stronger (+${m.n} Strength).`); }
    else if (m.k === 'heal') { foe.hp = clamp(foe.hp + m.n, 0, foe.maxHp); log(`${foe.name} mends itself (+${m.n} HP).`); }
    else { if (m.weak) b.st.weak += m.weak; if (m.vuln) b.st.vuln += m.vuln; log(`${foe.name} curses you.`); }
    for (const k of ['weak', 'vuln', 'chill']) foe.st[k] = Math.max(0, foe.st[k] - 1);
    render();
    if (checkBattleEnd()) return;
  }
  for (const k of ['weak', 'vuln']) b.st[k] = Math.max(0, b.st[k] - 1);
  beginTurn();
}
const wait = ms => new Promise(r => setTimeout(r, ms));

function checkBattleEnd() {
  if (G.hp <= 0) { G.screen = 'end'; G.won = false; sfx.lose(); render(); return true; }
  if (G.battle && G.battle.foes.every(f => f.hp <= 0)) { winBattle(); return true; }
  return false;
}
function draftChoices(n) {
  const pool = CARDS.filter(c => c.rarity !== 'starter');
  const out = [], seen = new Set();
  while (out.length < n) {
    const roll = rnd();
    const rarity = roll < 0.14 ? 'rare' : roll < 0.45 ? 'uncommon' : 'common';
    const c = pick(pool.filter(x => x.rarity === rarity));
    if (seen.has(c.id)) continue; seen.add(c.id); out.push(c.id);
  }
  return out;
}
function gainRelic() {
  const left = RELICS.filter(r => !G.relics.includes(r.id));
  if (!left.length) return null;
  const r = pick(left); G.relics.push(r.id);
  if (r.id === 'heart') { G.maxHp += 6; G.hp += 6; }
  return r;
}
function gainPotion() {
  const slot = G.potions.indexOf(null); if (slot === -1) return null;
  const p = pick(POTIONS); G.potions[slot] = p.id; return p;
}
function winBattle() {
  const type = G.nodeType;
  let gold = type === 'boss' ? 120 : type === 'elite' ? ri(45, 65) : ri(18, 32);
  if (hasRelic('purse')) gold += 8;
  G.gold += gold; G.stats.goldEarned += gold; sfx.coin();
  healPlayer(3, true); // catch your breath
  if (hasRelic('heart')) healPlayer(4, true);
  const relic = (type === 'elite' || type === 'boss') ? gainRelic() : null;
  const potion = rnd() < 0.45 ? gainPotion() : null;
  G.reward = { gold, relic, potion, choices: draftChoices(hasRelic('crown') && type !== 'battle' ? 4 : 3), type };
  G.screen = 'reward';
  render();
}
function afterNode() {
  G.nextFloor++;
  if (G.nextFloor > 9) { G.screen = 'end'; G.won = true; sfx.win(); }
  else { G.screen = 'map'; G.message = `Floor ${G.nextFloor} of the Archive. The moon keeps turning…`; }
  G.battle = null; G.reward = null; G.shop = null; G.event = null;
  render();
}

/* ---------------- portraits (inline SVG, drawn in code) ---------------- */
function portrait(kind, hue, big = false) {
  const eye = `<circle cx="86" cy="78" r="5" fill="#ffe9a8"/><circle cx="114" cy="78" r="5" fill="#ffe9a8"/>`;
  const bodies = {
    hero: `<path d="M100 18 L138 70 L150 190 L50 190 L62 70 Z" fill="#2c3a6e"/><path d="M100 18 L124 62 L100 96 L76 62 Z" fill="#46579c"/>
      <circle cx="100" cy="58" r="24" fill="#e8c39a"/><circle cx="91" cy="56" r="3" fill="#2b2118"/><circle cx="109" cy="56" r="3" fill="#2b2118"/><path d="M91 68 Q100 74 109 68" stroke="#2b2118" fill="none" stroke-width="2.5"/><path d="M74 52 Q100 18 126 52 L118 34 Q100 24 82 34Z" fill="#3a2c1c"/>
      <path d="M62 120 L30 168 L46 176 L70 138Z" fill="#2c3a6e"/><rect x="118" y="112" width="44" height="56" rx="5" fill="#7a2410" transform="rotate(8 140 140)"/>
      <rect x="126" y="120" width="28" height="40" fill="#f6ecd4" transform="rotate(8 140 140)"/><text x="140" y="148" font-size="24" text-anchor="middle" fill="#7a2410">✦</text>
      <circle cx="100" cy="58" r="30" fill="none" stroke="#ffd479" stroke-width="2" opacity=".7"/>`,
    hood: `<path d="M100 14 Q150 40 146 110 L158 190 L42 190 L54 110 Q50 40 100 14Z" fill="#23264a"/>
      <ellipse cx="100" cy="76" rx="34" ry="40" fill="#0c0e22"/>${eye}<path d="M84 104 Q100 114 116 104" stroke="${hue}" fill="none" stroke-width="3"/>
      <path d="M58 150 Q100 128 142 150 L142 186 Q100 166 58 186Z" fill="#f6ecd4" opacity=".9"/><path d="M100 140 L100 176" stroke="#8a7a52" stroke-width="3"/>`,
    imp: `<path d="M64 44 Q40 10 22 22 Q44 34 52 62Z" fill="${hue}"/><path d="M136 44 Q160 10 178 22 Q156 34 148 62Z" fill="${hue}"/>
      <ellipse cx="100" cy="104" rx="52" ry="72" fill="#4a1c10"/><circle cx="100" cy="72" r="38" fill="#8a3a1c"/>${eye}
      <path d="M78 96 L88 108 L98 96 L108 108 L118 96" stroke="#fff" fill="none" stroke-width="4"/>
      <path d="M52 150 Q20 170 34 192 M148 150 Q180 170 166 192" stroke="${hue}" fill="none" stroke-width="7"/>`,
    moth: `<ellipse cx="48" cy="92" rx="46" ry="66" fill="${hue}" opacity=".55" transform="rotate(-24 48 92)"/>
      <ellipse cx="152" cy="92" rx="46" ry="66" fill="${hue}" opacity=".55" transform="rotate(24 152 92)"/>
      <ellipse cx="100" cy="116" rx="26" ry="66" fill="#2c2140"/><circle cx="100" cy="58" r="26" fill="#3d2d5c"/>${eye}
      <path d="M84 36 Q60 6 40 14 M116 36 Q140 6 160 14" stroke="${hue}" fill="none" stroke-width="4"/>`,
    eel: `<path d="M100 190 Q40 150 66 104 Q88 66 62 34 Q96 10 128 40 Q156 66 132 100 Q112 128 140 158 Q156 178 138 190Z" fill="#123c52"/>
      <path d="M100 190 Q40 150 66 104 Q88 66 62 34" fill="none" stroke="${hue}" stroke-width="6" opacity=".8"/>
      <circle cx="92" cy="52" r="6" fill="#ffe9a8"/><path d="M76 74 L88 86 L100 74 L112 86" stroke="#dff4ff" fill="none" stroke-width="4"/>
      <path d="M128 40 Q168 30 176 62 Q150 58 132 66Z" fill="${hue}" opacity=".7"/>`,
    golem: `<rect x="52" y="66" width="96" height="110" rx="14" fill="#5c4a2c"/><rect x="66" y="22" width="68" height="56" rx="10" fill="#6e5836"/>
      <circle cx="86" cy="48" r="6" fill="#ffd479"/><circle cx="114" cy="48" r="6" fill="#ffd479"/>
      <path d="M52 84 L18 140 L40 154 L58 116Z M148 84 L182 140 L160 154 L142 116Z" fill="#4c3c22"/>
      <path d="M70 96 h60 M70 120 h44 M70 144 h52" stroke="#d8b36a" stroke-width="5" opacity=".8"/>`,
    wraith: `<path d="M100 16 Q146 44 140 116 L152 190 L124 164 L100 190 L76 164 L48 190 L60 116 Q54 44 100 16Z" fill="#1c2447" opacity=".94"/>
      <ellipse cx="100" cy="74" rx="30" ry="38" fill="#0a0e24"/>${eye}
      <ellipse cx="100" cy="106" rx="10" ry="16" fill="#0a0e24" stroke="${hue}"/>`,
    knight: `<path d="M100 20 L132 52 L138 190 L62 190 L68 52Z" fill="#2e4a22"/>
      <path d="M100 20 L118 66 L100 92 L82 66Z" fill="#8a93a8"/><rect x="82" y="58" width="36" height="7" fill="#14182e"/>
      <path d="M138 70 L172 150 L158 158 L130 96Z" fill="#c8cfdd"/><path d="M62 90 Q30 130 44 176 L72 176 Q60 130 74 100Z" fill="#3d612c"/>
      <path d="M44 120 l-14 -8 M48 148 l-16 -4 M156 120 l14 -10" stroke="${hue}" stroke-width="5"/>`,
    boss: `<circle cx="100" cy="66" r="52" fill="none" stroke="#ffd479" stroke-width="3" opacity=".85"/>
      <circle cx="100" cy="66" r="62" fill="none" stroke="#c9a6ff" stroke-width="1.5" stroke-dasharray="4 7"/>
      <path d="M100 30 Q152 58 146 122 L160 196 L40 196 L54 122 Q48 58 100 30Z" fill="#1a1433"/>
      <ellipse cx="100" cy="88" rx="36" ry="44" fill="#07051a"/>
      <circle cx="86" cy="84" r="6" fill="#ffe9a8"/><circle cx="114" cy="84" r="6" fill="#ffe9a8"/>
      <path d="M100 8 a20 20 0 1 0 14 34 a16 16 0 1 1 -14 -34Z" fill="#ffe9a8"/>
      <path d="M30 150 Q100 118 170 150 L170 192 Q100 162 30 192Z" fill="#f6ecd4"/><path d="M100 136 L100 178" stroke="#8a7a52" stroke-width="3"/>
      <text x="66" y="164" font-size="20" fill="#7a2410">✦</text><text x="122" y="164" font-size="20" fill="#0d4a63">●</text>`,
  };
  return `<svg viewBox="0 0 200 200" role="img" aria-label="${kind}">${bodies[kind] || bodies.hood}</svg>`;
}

/* ---------------- rendering helpers ---------------- */
function cardHTML(card, opts = {}) {
  const def = cardDef(card), suit = SUITS[def.suit];
  const b = G.battle;
  const favoured = b && G.screen === 'battle' && def.suit === moon().suit;
  const unplayable = opts.hand && b && cardCost(card) > b.energy;
  const rot = opts.fan !== undefined ? `transform: rotate(${opts.fan}deg) translateY(${Math.abs(opts.fan) * 1.6}px);` : '';
  return `<div class="card rarity-${def.rarity} ${favoured ? 'favoured' : ''} ${unplayable ? 'unplayable' : ''}"
    style="${rot}" ${opts.hand ? `data-action="play" data-i="${opts.i}" title="Play ${def.name} (key ${opts.i + 1})"` : ''}
    ${opts.click ? `data-action="${opts.click}" data-i="${opts.i}"` : ''}>
    <div class="cost">${cardCost(card)}</div>${opts.hand ? `<div class="key">${opts.i + 1}</div>` : ''}
    <div class="cname">${def.name}${card.up ? ' +' : ''}</div>
    <div class="art" style="background: radial-gradient(circle at 50% 78%, ${suit.color}, ${suit.deep} 78%)">${def.glyph}</div>
    <div class="ctype">${def.type} · ${def.rarity}</div>
    <div class="ctext">${def.text}${card.up ? ' <b>(Upgraded)</b>' : ''}</div>
    <div class="suitline" style="color:${suit.deep}">${suit.glyph} ${suit.name}${favoured ? ' · FAVOURED +' + (hasRelic('moonstone') ? 5 : 3) : ''}</div>
  </div>`;
}
function chipsHTML(st) {
  const defs = [['strength', '▲ Str', 'good'], ['thorns', '❦ Thorns', 'good'], ['regen', '✚ Regen', 'good'],
    ['burn', '♨ Burn', 'bad'], ['chill', '❄ Chill', 'bad'], ['weak', '▼ Weak', 'bad'], ['vuln', '◎ Vuln', 'bad']];
  return `<div class="chips">${defs.filter(([k]) => st[k] > 0).map(([k, label, cls]) =>
    `<span class="chip ${cls}">${label} ${st[k]}</span>`).join('')}</div>`;
}
function topbarHTML() {
  return `<div id="topbar">
    <div class="title">☽ MOONFALL ARCHIVE</div>
    <div class="stat">♥ <b>${G.hp}/${G.maxHp}</b> <span class="hpbar"><i style="width:${G.maxHp ? G.hp / G.maxHp * 100 : 0}%"></i></span></div>
    <div class="stat gold">◍ <b>${G.gold}</b> gold</div>
    <div class="stat">Floor <b>${Math.min(G.nextFloor, 9)}/9</b></div>
    <div class="stat">Deck <b>${G.deck.length}</b></div>
    <div id="relics">${G.relics.map(id => `<div class="relic" title="${RELIC_BY_ID[id].name} — ${RELIC_BY_ID[id].text}">${RELIC_BY_ID[id].glyph}</div>`).join('')}</div>
    <button class="topbtn" data-action="deck">Deck (D)</button>
    <button class="topbtn" data-action="howto">How to play</button>
    <button class="topbtn" data-action="mute">${G.muted ? 'Sound: off' : 'Sound: on'}</button>
  </div>`;
}
function floatNum(id, text, color) {
  requestAnimationFrame(() => {
    const stage = document.getElementById('stage'); const el = document.getElementById(id);
    if (!stage || !el) return;
    const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'floatnum'; d.textContent = text; d.style.color = color;
    d.style.left = (r.left - s.left + r.width / 2 - 30) + 'px'; d.style.top = (r.top - s.top + 30) + 'px';
    stage.appendChild(d); setTimeout(() => d.remove(), 1050);
  });
}
function shake(id) { const el = document.getElementById(id); if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } }
function banner(text) {
  requestAnimationFrame(() => {
    const el = document.getElementById('banner'); if (!el) return;
    el.textContent = text; el.style.opacity = 1;
    setTimeout(() => { el.style.opacity = 0; }, 1300);
  });
}

/* ---------------- screens ---------------- */
function render() {
  const s = G.screen;
  if (s === 'cover') return renderCover();
  if (s === 'archetype') return renderArchetype();
  if (s === 'howto') return renderHowto();
  if (s === 'deck') return renderDeck();
  if (s === 'map') return renderMap();
  if (s === 'battle') return renderBattle();
  if (s === 'reward') return renderReward();
  if (s === 'rest') return renderRest();
  if (s === 'shop') return renderShop();
  if (s === 'event') return renderEvent();
  if (s === 'end') return renderEnd();
}
function renderCover() {
  const preview = ['immolate', 'glacier', 'worldtree', 'supernova'].map(id => newCard(id));
  app.innerHTML = `<div class="screen">
    <div style="font-size:44px;color:#ffe9a8">☽ ✦ ☾</div>
    <h1>MOONFALL<br>ARCHIVE</h1>
    <p class="sub">A deckbuilding card game beneath four turning moons. Each turn a different suit is
    <b class="gold">favoured</b>; play two cards of one suit to trigger its <b class="gold">Resonance</b>.
    Draft cards, gather relics, read enemy intents — and unbind the Moonfall Archivist on floor 9.</p>
    <div class="row draft">${preview.map((c, i) => cardHTML(c, { fan: (i - 1.5) * 5 })).join('')}</div>
    <div class="row">
      <button class="bigbtn" data-action="begin">▶ &nbsp;BEGIN THE CLIMB</button>
      <button class="ghostbtn" data-action="howto">How to play</button>
    </div>
    <p class="sub" style="font-size:13px">Seed ${G.seed} · Mouse or keys 1–9 to play cards · E ends turn · D views deck · 36 cards · 12 relics · 9 floors</p>
  </div>`;
}
function renderArchetype() {
  app.innerHTML = `<div class="screen">
    <h2>CHOOSE YOUR ARCHIVIST</h2>
    <p class="sub">Each path starts with the same 9-card core deck, two signature cards and a relic. You will draft the rest as you climb.</p>
    <div class="row">${ARCHETYPES.map(a => `
      <button class="choice" data-action="arch" data-i="${a.id}">
        <div class="glyph" style="color:${SUITS[a.suit].color}">${a.glyph}</div>
        <h3>${a.name}</h3><p>${a.desc}</p>
        <p class="price">${SUITS[a.suit].name} · favoured under the ${SUITS[a.suit].moon}</p>
      </button>`).join('')}
    </div>
    <button class="ghostbtn" data-action="cover">← Back</button>
  </div>`;
}
function renderHowto() {
  app.innerHTML = `<div class="screen">
    <h2>HOW TO PLAY</h2>
    <div class="howto">
      <p><b>Goal.</b> Climb 9 floors of the Archive and defeat the Moonfall Archivist. If your HP reaches 0, the run ends.</p>
      <p><b>Turns.</b> You have 3 Energy and draw 5 cards each turn. Click a card (or press 1–9) to play it; click a foe to target it. Press <b>E</b> or End Turn when done — unplayed cards are discarded and foes act on their shown <b>intent</b>.</p>
      <p><b>The four moons.</b> The moon advances every turn: New → Waxing → Full → Waning. Cards of the favoured suit (Star, Thorn, Ember, Tide) gain <b>+3</b> to their damage, Block or healing and glow gold. Time your big cards!</p>
      <p><b>Resonance.</b> The second card of the same suit in one turn triggers a bonus — Ember burns all foes, Tide grants Block, Thorn heals and grows Thorns, Star draws and refunds Energy.</p>
      <p><b>Status.</b> Burn ticks each turn, Chill weakens attacks, Weak cuts damage dealt, Vulnerable raises damage taken, Thorns reflects hits, Regen heals, Block absorbs damage and fades each turn.</p>
      <p><b>The climb.</b> After each battle draft 1 of 3 cards (or skip). Elites and the boss grant relics. Rest to heal, upgrade or remove a card; spend gold in shops; mysteries are risky. Potions sit bottom-right — click to drink.</p>
    </div>
    <button class="bigbtn" data-action="back">← BACK</button>
  </div>`;
}
function renderDeck() {
  const sorted = [...G.deck].sort((a, b) => cardDef(a).suit.localeCompare(cardDef(b).suit) || cardCost(a) - cardCost(b));
  app.innerHTML = `${topbarHTML()}<div class="screen" style="position:relative;flex:1">
    <h2>YOUR DECK — ${G.deck.length} CARDS</h2>
    <div id="deckgrid">${sorted.map(c => cardHTML(c)).join('') || '<p class="sub">No deck yet — begin a run first.</p>'}</div>
    <button class="bigbtn" data-action="back">← BACK</button>
  </div>`;
}
function renderMap() {
  const rows = G.map.map((row, i) => {
    const floor = i + 1;
    return `<div class="maprow"><div class="floorno">FLOOR ${floor}</div>${row.map((node, j) => {
      const avail = floor === G.nextFloor;
      return `<button class="node ${node.type} ${avail ? 'avail' : ''} ${node.done ? 'done' : ''}"
        ${avail ? `data-action="node" data-i="${j}"` : 'disabled'} title="${NODE_META[node.type].label}">
        ${node.done ? '✓' : NODE_META[node.type].glyph}<small>${NODE_META[node.type].label}</small></button>`;
    }).join('')}</div>`;
  }).join('');
  app.innerHTML = `${topbarHTML()}<div class="screen" style="position:relative;flex:1;justify-content:flex-start;padding-top:14px">
    <h2>THE ARCHIVE — FLOOR ${Math.min(G.nextFloor, 9)} OF 9</h2>
    <p class="sub">${G.message}</p>
    <div id="mapwrap">${rows}</div>
    <p class="sub" style="font-size:13px">⚔ battle &nbsp; ♛ elite (relic!) &nbsp; ☾ rest &nbsp; ◍ shop &nbsp; ? mystery &nbsp; ☽ boss</p>
  </div>`;
}
function renderBattle() {
  const b = G.battle, m = moon();
  const foes = b.foes.map((foe, i) => {
    const intent = intentText(foe);
    return `<div class="foe ${i === b.target && foe.hp > 0 ? 'target' : ''} ${foe.hp <= 0 ? 'dead' : ''}" id="foe${i}" data-action="target" data-i="${i}">
      ${foe.block > 0 ? `<div class="blockbadge"><span>${foe.block}</span></div>` : ''}
      <div class="portrait">${portrait(foe.def.kind, foe.def.hue)}</div>
      <div class="nameplate"><div class="nm">${foe.def.glyph} ${foe.name}</div>
        <span class="hpbar"><i style="width:${foe.hp / foe.maxHp * 100}%"></i></span>
        <div style="font-size:13px">♥ ${foe.hp}/${foe.maxHp} &nbsp;<span class="intent ${intent.calm ? 'calm' : ''}" title="Next move">${intent.t}</span></div>
        ${chipsHTML(foe.st)}
      </div></div>`;
  }).join('');
  const n = b.hand.length;
  const hand = b.hand.map((c, i) => cardHTML(c, { hand: true, i, fan: n > 1 ? (i - (n - 1) / 2) * 3.2 : 0 })).join('');
  app.innerHTML = `${topbarHTML()}
  <div id="stage">
    <div id="moonband">${MOONS.map((mm, i) => `<div class="moon ${mm === m ? 'on' : ''}" title="${mm.name}: ${mm.note}" style="${mm === m ? `color:${SUITS[mm.suit].color}` : ''}">${mm.icon}</div>`).join('')}
      <span id="moonlabel">${m.name} · ${SUITS[m.suit].glyph} ${SUITS[m.suit].name} favoured +${hasRelic('moonstone') ? 5 : 3} · Turn ${b.turn}</span></div>
    <div id="banner"></div>
    <div id="log">${b.log.map(l => `<div>${l}</div>`).join('')}</div>
    <div id="hero">
      ${b.block > 0 ? `<div class="blockbadge"><span>${b.block}</span></div>` : ''}
      <div class="portrait">${portrait('hero', '#ffd479')}</div>
      <div class="nameplate"><div class="nm">✦ ${G.archetype ? G.archetype.name : 'Archivist'}</div>
        <span class="hpbar"><i style="width:${G.hp / G.maxHp * 100}%"></i></span>
        <div style="font-size:13px">♥ ${G.hp}/${G.maxHp}${b.block ? ` · ⛨ ${b.block}` : ''}</div>
        ${chipsHTML(b.st)}
      </div>
    </div>
    <div id="foes">${foes}</div>
  </div>
  <div id="handwrap">
    <div id="energy"><div>${b.energy}<small>ENERGY</small></div></div>
    <div id="piles">
      <div><div class="pile" title="Draw pile">${b.drawPile.length}</div>Draw</div>
      <div><div class="pile" title="Discard pile">${b.discard.length}</div>Discard</div>
      <div><div class="pile" title="Exhausted">${b.exhaust.length}</div>Exhaust</div>
    </div>
    <div id="hand" class="${n >= 7 ? 'compact' : ''}">${hand || '<p class="sub" style="align-self:center">No cards in hand — end your turn.</p>'}</div>
    <button id="endturn" data-action="endturn" ${b.busy ? 'disabled' : ''}>END TURN ⏎</button>
    <div id="potions">${G.potions.map((p, i) => p
      ? `<button class="potion" data-action="potion" data-i="${i}" title="${POTIONS.find(x => x.id === p).name} — ${POTIONS.find(x => x.id === p).text}">${POTIONS.find(x => x.id === p).glyph}</button>`
      : `<button class="potion empty" disabled title="Empty potion slot">·</button>`).join('')}</div>
  </div>`;
}
function renderReward() {
  const r = G.reward;
  app.innerHTML = `${topbarHTML()}<div class="screen" style="position:relative;flex:1">
    <h2>${r.type === 'boss' ? '☽ THE ARCHIVIST FALLS ☽' : r.type === 'elite' ? '♛ ELITE VANQUISHED' : '⚔ VICTORY'}</h2>
    <p class="sub">You claim <b class="gold">◍ ${r.gold} gold</b>${r.potion ? ` and a <b>${r.potion.name}</b> potion` : ''}.
    ${r.relic ? `<br>Relic gained: <b class="gold">${r.relic.glyph} ${r.relic.name}</b> — ${r.relic.text}` : ''}
    <br>Draft one card into your deck, or skip to keep it lean:</p>
    <div class="row draft">${r.choices.map((id, i) => cardHTML(newCard(id), { click: 'draft', i })).join('')}</div>
    <button class="ghostbtn" data-action="skipdraft">Skip — take no card</button>
  </div>`;
}
function renderRest() {
  const healAmt = Math.round(G.maxHp * 0.3);
  app.innerHTML = `${topbarHTML()}<div class="screen" style="position:relative;flex:1">
    <h2>☾ A QUIET READING NOOK</h2>
    <p class="sub">${G.message || 'Dust motes drift in moonlight. Choose one:'}</p>
    ${G.restDone ? `<button class="bigbtn" data-action="continue">CONTINUE CLIMBING →</button>` : `
    <div class="row">
      <button class="choice" data-action="rest-heal"><div class="glyph">✚</div><h3>Rest</h3><p>Heal ${healAmt} HP (30% of max).</p></button>
      <button class="choice" data-action="rest-upgrade"><div class="glyph">▲</div><h3>Annotate</h3><p>Upgrade a random card in your deck permanently.</p></button>
      <button class="choice" data-action="rest-remove"><div class="glyph">✂</div><h3>Expunge</h3><p>Remove a random starter card from your deck.</p></button>
    </div>`}
  </div>`;
}
function openShop() {
  G.shop = {
    cards: draftChoices(3).map(id => ({ id, price: CARD_BY_ID[id].rarity === 'rare' ? 150 : CARD_BY_ID[id].rarity === 'uncommon' ? 95 : 60, sold: false })),
    relic: (() => { const left = RELICS.filter(r => !G.relics.includes(r.id)); return left.length ? { id: pick(left).id, price: 170, sold: false } : null; })(),
    potion: { id: pick(POTIONS).id, price: 45, sold: false },
    removePrice: 75, removed: false,
  };
  G.screen = 'shop'; G.message = '“Everything must go before the moon does.”';
  render();
}
function renderShop() {
  const s = G.shop;
  app.innerHTML = `${topbarHTML()}<div class="screen" style="position:relative;flex:1">
    <h2>◍ THE MARGINALIA MARKET</h2>
    <p class="sub">${G.message} &nbsp;·&nbsp; You have <b class="gold">◍ ${G.gold}</b></p>
    <div class="row draft">${s.cards.map((c, i) => `
      <div style="text-align:center">${cardHTML(newCard(c.id), c.sold ? {} : { click: 'buy-card', i })}
      <div class="gold" style="margin-top:6px;font-size:16px">${c.sold ? 'SOLD' : '◍ ' + c.price}</div></div>`).join('')}
    </div>
    <div class="row">
      ${s.relic ? `<button class="choice" data-action="buy-relic" ${s.relic.sold || G.gold < s.relic.price ? 'disabled' : ''}>
        <div class="glyph">${RELIC_BY_ID[s.relic.id].glyph}</div><h3>${RELIC_BY_ID[s.relic.id].name}</h3>
        <p>${RELIC_BY_ID[s.relic.id].text}</p><p class="price">${s.relic.sold ? 'SOLD' : '◍ ' + s.relic.price}</p></button>` : ''}
      <button class="choice" data-action="buy-potion" ${s.potion.sold || G.gold < s.potion.price ? 'disabled' : ''}>
        <div class="glyph">${POTIONS.find(p => p.id === s.potion.id).glyph}</div><h3>${POTIONS.find(p => p.id === s.potion.id).name}</h3>
        <p>${POTIONS.find(p => p.id === s.potion.id).text}</p><p class="price">${s.potion.sold ? 'SOLD' : '◍ ' + s.potion.price}</p></button>
      <button class="choice" data-action="buy-remove" ${s.removed || G.gold < s.removePrice ? 'disabled' : ''}>
        <div class="glyph">✂</div><h3>Expunge a Card</h3><p>Remove a random starter card from your deck.</p>
        <p class="price">${s.removed ? 'DONE' : '◍ ' + s.removePrice}</p></button>
    </div>
    <button class="bigbtn" data-action="continue">LEAVE THE MARKET →</button>
  </div>`;
}
function renderEvent() {
  const ev = G.event;
  app.innerHTML = `${topbarHTML()}<div class="screen" style="position:relative;flex:1">
    <div style="font-size:56px;color:#ffe9a8">${ev.glyph}</div>
    <h2>${ev.title.toUpperCase()}</h2>
    <p class="sub">${ev.text}</p>
    ${G.eventDone ? `<p class="sub"><b class="gold">${G.eventDone}</b></p>
      <button class="bigbtn" data-action="continue">CONTINUE →</button>`
    : `<div class="row">${ev.choices.map((c, i) => `
      <button class="choice" data-action="event-choice" data-i="${i}" ${c.fx.gold && G.gold + c.fx.gold < 0 ? 'disabled' : ''}>
        <p style="font-size:16px;color:#f2e9d8">${c.label}</p></button>`).join('')}</div>`}
  </div>`;
}
function applyEventFx(fx) {
  const notes = [];
  if (fx.gold) { G.gold += fx.gold; if (fx.gold > 0) G.stats.goldEarned += fx.gold; notes.push(`${fx.gold > 0 ? '+' : ''}${fx.gold} gold`); }
  if (fx.heal) { healPlayer(fx.heal, true); notes.push(`healed ${fx.heal} HP`); }
  if (fx.maxHp) { G.maxHp += fx.maxHp; G.hp += fx.maxHp; notes.push(`max HP +${fx.maxHp}`); }
  if (fx.potion) { const p = gainPotion(); notes.push(p ? `gained ${p.name}` : 'potion belt full — nothing gained'); }
  if (fx.relic) { const r = gainRelic(); notes.push(r ? `gained relic ${r.name}` : 'no relics remain'); }
  if (fx.rareCard) { const c = pick(CARDS.filter(x => x.rarity === 'rare')); G.deck.push(newCard(c.id)); notes.push(`added ${c.name} to your deck`); }
  if (fx.upgradeRandom) { const cands = G.deck.filter(c => !c.up); if (cands.length) { const c = pick(cands); c.up = true; notes.push(`upgraded ${cardDef(c).name}`); } }
  if (fx.removeRandom) { const idx = removeStarter(); notes.push(idx ? `removed ${idx}` : 'nothing to remove'); }
  if (fx.gamble) {
    if (G.gold < 25) notes.push('you cannot cover the stake');
    else if (rnd() < 0.6) { G.gold += 45; G.stats.goldEarned += 70; notes.push('you win the hand! +70 gold (net +45)'); sfx.coin(); }
    else { G.gold -= 25; notes.push('the Sharp takes your 25 gold'); }
  }
  return notes.length ? `Result: ${notes.join(' · ')}.` : 'You move on, unchanged.';
}
function removeStarter() {
  const idxs = G.deck.map((c, i) => cardDef(c).rarity === 'starter' ? i : -1).filter(i => i >= 0);
  const pool = idxs.length ? idxs : G.deck.map((c, i) => i);
  if (!pool.length) return null;
  const [gone] = G.deck.splice(pick(pool), 1);
  return cardDef(gone).name;
}
function renderEnd() {
  const st = G.stats, won = G.won;
  const score = st.slain * 100 + st.resonances * 25 + st.goldEarned + (won ? 1000 + G.hp * 10 : G.nextFloor * 60);
  const grade = !won ? (G.nextFloor >= 7 ? 'C' : G.nextFloor >= 4 ? 'D' : 'F') : score > 2200 ? 'S' : score > 1800 ? 'A' : 'B';
  app.innerHTML = `<div class="screen">
    <div style="font-size:44px">${won ? '☽ ✦ ☾' : '☾'}</div>
    <h2>${won ? 'THE MOON IS SHELVED. DAWN RETURNS.' : 'YOUR STORY IS UNBOUND…'}</h2>
    <p class="sub">${won ? `The Moonfall Archivist dissolves into marginalia. The Archive sleeps — until the next moonfall.`
      : `You fell on floor ${Math.min(G.nextFloor, 9)} of 9. The Archive keeps your deck as a bookmark.`}</p>
    <div class="grade">${grade}</div>
    <div class="statsgrid">
      <div class="statbox"><b>${score}</b><span>Score</span></div>
      <div class="statbox"><b>${st.slain}</b><span>Foes unbound</span></div>
      <div class="statbox"><b>${st.cards}</b><span>Cards played</span></div>
      <div class="statbox"><b>${st.resonances}</b><span>Resonances</span></div>
      <div class="statbox"><b>${st.dealt}</b><span>Damage dealt</span></div>
      <div class="statbox"><b>${st.maxHit}</b><span>Biggest hit</span></div>
      <div class="statbox"><b>${st.turns}</b><span>Turns</span></div>
      <div class="statbox"><b>${G.deck.length}</b><span>Final deck</span></div>
    </div>
    <p class="sub" style="font-size:13px">Seed ${G.seed} · ${G.archetype ? G.archetype.name : ''} · ${G.relics.length} relics · ◍ ${G.gold} gold left</p>
    <div class="row">
      <button class="bigbtn" data-action="again">▶ &nbsp;NEW RUN</button>
      <button class="ghostbtn" data-action="retry-seed">Retry seed ${G.seed}</button>
    </div>
  </div>`;
}

/* ---------------- input ---------------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]'); if (!el || el.disabled) return;
  const a = el.dataset.action, i = el.dataset.i;
  if (a === 'begin') { G.screen = 'archetype'; render(); }
  else if (a === 'cover') { G.screen = 'cover'; render(); }
  else if (a === 'arch') startRun(i);
  else if (a === 'howto') { G.returnTo = G.screen; G.screen = 'howto'; render(); }
  else if (a === 'deck') { G.returnTo = G.screen; G.screen = 'deck'; render(); }
  else if (a === 'back') { G.screen = G.returnTo === 'howto' || G.returnTo === 'deck' ? 'cover' : G.returnTo; render(); }
  else if (a === 'mute') { G.muted = !G.muted; setMuted(G.muted); render(); }
  else if (a === 'node') chooseNode(Number(i));
  else if (a === 'play') playCard(Number(i));
  else if (a === 'target') { if (G.battle && G.battle.foes[Number(i)].hp > 0) { G.battle.target = Number(i); render(); } }
  else if (a === 'endturn') endTurn();
  else if (a === 'potion') usePotion(Number(i));
  else if (a === 'draft') { const id = G.reward.choices[Number(i)]; G.deck.push(newCard(id)); G.message = `${CARD_BY_ID[id].name} joins your deck.`; sfx.coin(); afterNode(); }
  else if (a === 'skipdraft') { G.message = 'You keep your deck lean.'; afterNode(); }
  else if (a === 'continue') afterNode();
  else if (a === 'rest-heal') { healPlayer(Math.round(G.maxHp * 0.3), true); G.message = 'You wake refreshed.'; G.restDone = true; sfx.heal(); render(); }
  else if (a === 'rest-upgrade') { const cands = G.deck.filter(c => !c.up); if (cands.length) { const c = pick(cands); c.up = true; G.message = `Annotated: ${cardDef(c).name} is upgraded!`; } else G.message = 'Every card is already annotated.'; G.restDone = true; render(); }
  else if (a === 'rest-remove') { const n = removeStarter(); G.message = n ? `Expunged: ${n} leaves your deck.` : 'Nothing to expunge.'; G.restDone = true; render(); }
  else if (a === 'buy-card') { const c = G.shop.cards[Number(i)]; if (G.gold >= c.price && !c.sold) { G.gold -= c.price; c.sold = true; G.deck.push(newCard(c.id)); G.message = `${CARD_BY_ID[c.id].name} is yours.`; sfx.coin(); render(); } }
  else if (a === 'buy-relic') { const r = G.shop.relic; if (r && G.gold >= r.price && !r.sold) { G.gold -= r.price; r.sold = true; G.relics.push(r.id); if (r.id === 'heart') { G.maxHp += 6; G.hp += 6; } G.message = `${RELIC_BY_ID[r.id].name} hums with moonlight.`; sfx.coin(); render(); } }
  else if (a === 'buy-potion') { const p = G.shop.potion; if (G.gold >= p.price && !p.sold) { const slot = G.potions.indexOf(null); if (slot === -1) { G.message = 'Your potion belt is full.'; } else { G.gold -= p.price; p.sold = true; G.potions[slot] = p.id; G.message = 'Potion secured.'; sfx.coin(); } render(); } }
  else if (a === 'buy-remove') { if (G.gold >= G.shop.removePrice && !G.shop.removed) { G.gold -= G.shop.removePrice; G.shop.removed = true; const n = removeStarter(); G.message = n ? `Expunged ${n}.` : 'Nothing to expunge.'; render(); } }
  else if (a === 'event-choice') { G.eventDone = applyEventFx(G.event.choices[Number(i)].fx); render(); }
  else if (a === 'again') { G.seed = Math.floor(Math.random() * 900000 + 100000); G.screen = 'archetype'; render(); }
  else if (a === 'retry-seed') { G.screen = 'archetype'; render(); }
});
function chooseNode(j) {
  const node = G.map[G.nextFloor - 1][j]; if (!node) return;
  node.done = true;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startBattle(node.type);
  else if (node.type === 'rest') { G.screen = 'rest'; G.restDone = false; G.message = ''; render(); }
  else if (node.type === 'shop') openShop();
  else if (node.type === 'event') { G.event = pick(EVENTS); G.eventDone = ''; G.screen = 'event'; render(); }
}
document.addEventListener('keydown', e => {
  if (e.key >= '1' && e.key <= '9' && G.screen === 'battle') playCard(Number(e.key) - 1);
  else if ((e.key === 'e' || e.key === 'E' || e.key === 'Enter') && G.screen === 'battle') endTurn();
  else if ((e.key === 'd' || e.key === 'D') && G.screen !== 'cover') { G.returnTo = G.screen; G.screen = 'deck'; render(); }
  else if (e.key === 'Escape' && (G.screen === 'deck' || G.screen === 'howto')) { G.screen = G.returnTo === 'deck' || G.returnTo === 'howto' ? 'cover' : G.returnTo; render(); }
  else if (e.key === 'Enter' && G.screen === 'cover') { G.screen = 'archetype'; render(); }
  else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && G.screen === 'battle' && G.battle) {
    const alive = G.battle.foes.map((f, i) => f.hp > 0 ? i : -1).filter(i => i >= 0);
    const cur = alive.indexOf(G.battle.target);
    G.battle.target = alive[(cur + (e.key === 'ArrowRight' ? 1 : alive.length - 1)) % alive.length];
    render();
  }
});

/* ---------------- starfield backdrop ---------------- */
(function stars() {
  const cv = document.getElementById('stars'), ctx = cv.getContext('2d');
  let pts = [];
  function resize() {
    cv.width = innerWidth; cv.height = innerHeight;
    pts = Array.from({ length: 170 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.6 + 0.3, p: Math.random() * 6.28 }));
  }
  resize(); addEventListener('resize', resize);
  (function frame(t) {
    const g = ctx.createLinearGradient(0, 0, 0, cv.height);
    g.addColorStop(0, '#0d1230'); g.addColorStop(0.55, '#141a3d'); g.addColorStop(1, '#0a0e1d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    // great moon, upper right
    const mx = cv.width * 0.86, my = cv.height * 0.16;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 130);
    mg.addColorStop(0, 'rgba(255,233,168,.9)'); mg.addColorStop(0.35, 'rgba(255,212,121,.35)'); mg.addColorStop(1, 'rgba(255,212,121,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 130, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#f7e7bd'; ctx.beginPath(); ctx.arc(mx, my, 44, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(13,18,48,.88)'; ctx.beginPath(); ctx.arc(mx - 20, my - 8, 38, 0, 6.29); ctx.fill();
    // archive shelves silhouette
    ctx.fillStyle = 'rgba(6,8,20,.55)';
    for (let i = 0; i < 9; i++) { const x = i * (cv.width / 8); ctx.fillRect(x, cv.height * 0.62 + (i % 3) * 14, cv.width / 11, cv.height * 0.4); }
    for (const p of pts) { ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t / 1400 + p.p)); ctx.fillStyle = '#e8ecff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill(); }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  })(0);
})();

/* ---------------- screenshot poses (real states, seeded) ---------------- */
function poseShot() {
  if (!SHOT || SHOT === 'cover') { G.screen = 'cover'; render(); return; }
  G.seed = Number(params.get('seed')) || 7;
  startRun(SHOT === 'boss' ? 'star' : 'ember');
  if (SHOT === 'battle') {
    G.nextFloor = 3; G.hp = 54; G.gold = 132;
    G.relics.push('moonstone', 'purse');
    G.deck.push(newCard('pyre'), newCard('briar', true), newCard('stillwater'));
    G.map[0].forEach(n => n.done = true); G.map[1].forEach(n => n.done = true);
    startBattle('battle');
    const b = G.battle;
    b.foes = [ENEMY_BY_ID.golem, ENEMY_BY_ID.wraith].map(def => ({ def, name: def.name, hp: def.id === 'golem' ? 41 : 44, maxHp: def.hp, block: def.id === 'golem' ? 6 : 0, moveIdx: 1, st: { strength: 0, weak: 0, vuln: 1, burn: 3, chill: 0, thorns: 0, regen: 0 } }));
    b.turn = 3; b.energy = 3; b.block = 9; b.st.thorns = 2; b.st.strength = 1;
    b.hand = [newCard('cinder'), newCard('brand', true), newCard('guard'), newCard('pyre'), newCard('spark')];
    b.suitCounts = { ember: 1 };
    b.log = ['Turn 3 — Full Moon. Ember cards are favoured (+5 with Moonstone Lens).', 'Brand of Ash — favoured by the Full Moon!', 'Play another Ember card to trigger RESONANCE.'];
    render();
  } else if (SHOT === 'reward') {
    G.nextFloor = 4; G.hp = 47; G.gold = 186;
    G.relics.push('bell');
    G.nodeType = 'elite';
    G.reward = { gold: 58, relic: RELIC_BY_ID.bell, potion: POTIONS[0], choices: ['immolate', 'constellation', 'thornwall'], type: 'elite' };
    G.screen = 'reward'; render();
  } else if (SHOT === 'map') {
    G.nextFloor = 5; G.hp = 58; G.gold = 154;
    G.relics.push('moonstone', 'heart'); G.maxHp += 6;
    G.deck.push(newCard('pyre'), newCard('briar', true), newCard('divine'), newCard('bulwark'));
    for (let f = 0; f < 4; f++) G.map[f].forEach((n, j) => n.done = j === 1);
    G.message = 'Floor 5 of the Archive. Rest, spend your gold, or fight for another card.';
    G.screen = 'map'; render();
  } else if (SHOT === 'boss') {
    G.nextFloor = 9; G.hp = 39; G.maxHp = 84; G.gold = 96;
    G.relics.push('moonstone', 'bell', 'lantern', 'quill', 'crown');
    G.potions = ['bomb', 'heal', 'energy'];
    G.deck.push(newCard('supernova'), newCard('constellation', true), newCard('orbit'), newCard('glacier'));
    startBattle('boss');
    const b = G.battle;
    b.foes[0].hp = 104; b.foes[0].st.burn = 4; b.foes[0].st.vuln = 2; b.foes[0].moveIdx = 4;
    b.turn = 5; b.energy = 4; b.block = 12; b.st.strength = 2; b.st.thorns = 3;
    b.hand = [newCard('supernova'), newCard('comet', true), newCard('divine'), newCard('finesse'), newCard('echo'), newCard('strike', true)];
    b.log = ['Turn 5 — New Moon. Star cards are favoured.', 'The Archivist gathers a terrible sentence…', 'Two Star cards will resonate: draw 1, gain 1 Energy.'];
    render();
  } else { G.screen = 'cover'; render(); }
}
poseShot();
window.__moonfall = { G, startRun, startBattle, playCard, endTurn, chooseNode, afterNode, CARD_BY_ID };
