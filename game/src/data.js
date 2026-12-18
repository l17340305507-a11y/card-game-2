// Moonfall Archive — all content tables. Original cards, foes, relics and events.
// A card's `fx` is read by the engine in main.js; `up` is merged over `fx` when upgraded.
export const SUITS = {
  ember: { name: 'Ember', glyph: '◆', color: '#ff7a45', deep: '#7a2410', moon: 'Full Moon', resonance: '4 damage to ALL foes' },
  tide:  { name: 'Tide',  glyph: '●', color: '#4fc3e8', deep: '#0d4a63', moon: 'Waning Moon', resonance: 'gain 7 Block' },
  thorn: { name: 'Thorn', glyph: '▲', color: '#8fd45a', deep: '#2e5a14', moon: 'Waxing Moon', resonance: 'heal 3 and gain 2 Thorns' },
  star:  { name: 'Star',  glyph: '✦', color: '#c9a6ff', deep: '#452a7a', moon: 'New Moon', resonance: 'draw 1 and gain 1 Energy' },
};
export const MOONS = [
  { name: 'New Moon', suit: 'star', icon: '●', note: 'Star cards are favoured (+3)' },
  { name: 'Waxing Moon', suit: 'thorn', icon: '◐', note: 'Thorn cards are favoured (+3)' },
  { name: 'Full Moon', suit: 'ember', icon: '○', note: 'Ember cards are favoured (+3)' },
  { name: 'Waning Moon', suit: 'tide', icon: '◑', note: 'Tide cards are favoured (+3)' },
];

// fx keys: dmg, hits, all, block, draw, energy, heal, burn, chill, weak, vuln,
// strength, thorns, regen, exhaust, selfDmg, gold, copy (add a copy to hand), purge (exhaust a random hand card)
export const CARDS = [
  // starters
  { id:'strike', name:'Archive Strike', suit:'ember', cost:1, type:'Attack', rarity:'starter', glyph:'⚔', text:'Deal 6 damage.', fx:{dmg:6}, up:{dmg:9} },
  { id:'guard', name:'Paper Guard', suit:'tide', cost:1, type:'Skill', rarity:'starter', glyph:'⛨', text:'Gain 5 Block.', fx:{block:5}, up:{block:8} },
  { id:'spark', name:'Margin Spark', suit:'star', cost:0, type:'Attack', rarity:'starter', glyph:'✧', text:'Deal 3 damage. Draw 1.', fx:{dmg:3,draw:1}, up:{dmg:5} },
  { id:'root', name:'Rootbind', suit:'thorn', cost:1, type:'Skill', rarity:'starter', glyph:'❦', text:'Gain 4 Block. Apply 1 Weak.', fx:{block:4,weak:1}, up:{block:6,weak:2} },
  // ember
  { id:'cinder', name:'Cinder Volley', suit:'ember', cost:1, type:'Attack', rarity:'common', glyph:'♨', text:'Deal 3 damage 3 times.', fx:{dmg:3,hits:3}, up:{dmg:4} },
  { id:'brand', name:'Brand of Ash', suit:'ember', cost:1, type:'Attack', rarity:'common', glyph:'♜', text:'Deal 5 damage. Apply 3 Burn.', fx:{dmg:5,burn:3}, up:{dmg:7,burn:4} },
  { id:'pyre', name:'Pyre Chorus', suit:'ember', cost:2, type:'Attack', rarity:'uncommon', glyph:'☀', text:'Deal 8 damage to ALL foes. Apply 2 Burn to all.', fx:{dmg:8,all:1,burn:2}, up:{dmg:11} },
  { id:'furnace', name:'Living Furnace', suit:'ember', cost:2, type:'Power', rarity:'rare', glyph:'♛', text:'Gain 2 Strength. Exhaust.', fx:{strength:2,exhaust:1}, up:{strength:3,cost:1} },
  { id:'reckless', name:'Reckless Marginalia', suit:'ember', cost:0, type:'Attack', rarity:'uncommon', glyph:'✒', text:'Deal 9 damage. Lose 2 HP.', fx:{dmg:9,selfDmg:2}, up:{dmg:13} },
  { id:'immolate', name:'Immolate the Index', suit:'ember', cost:3, type:'Attack', rarity:'rare', glyph:'☄', text:'Deal 24 damage. Apply 5 Burn. Exhaust.', fx:{dmg:24,burn:5,exhaust:1}, up:{dmg:32} },
  { id:'kindle', name:'Kindle', suit:'ember', cost:0, type:'Skill', rarity:'common', glyph:'♨', text:'Gain 1 Energy. Exhaust.', fx:{energy:1,exhaust:1}, up:{energy:2} },
  // tide
  { id:'undertow', name:'Undertow', suit:'tide', cost:1, type:'Attack', rarity:'common', glyph:'≋', text:'Deal 5 damage. Apply 2 Chill.', fx:{dmg:5,chill:2}, up:{dmg:8,chill:3} },
  { id:'bulwark', name:'Tidal Bulwark', suit:'tide', cost:2, type:'Skill', rarity:'common', glyph:'⛨', text:'Gain 13 Block.', fx:{block:13}, up:{block:18} },
  { id:'riptide', name:'Riptide', suit:'tide', cost:1, type:'Attack', rarity:'uncommon', glyph:'∿', text:'Deal 4 damage to ALL foes. Gain 5 Block.', fx:{dmg:4,all:1,block:5}, up:{dmg:6,block:7} },
  { id:'stillwater', name:'Still Water', suit:'tide', cost:1, type:'Skill', rarity:'uncommon', glyph:'☾', text:'Gain 6 Block. Draw 2.', fx:{block:6,draw:2}, up:{block:9} },
  { id:'glacier', name:'Glacier Psalm', suit:'tide', cost:2, type:'Skill', rarity:'rare', glyph:'❄', text:'Apply 4 Chill to ALL foes. Gain 8 Block. Exhaust.', fx:{chill:4,all:1,block:8,exhaust:1}, up:{chill:6,block:12} },
  { id:'mirror', name:'Mirror of the Deep', suit:'tide', cost:1, type:'Skill', rarity:'rare', glyph:'◍', text:'Gain Block equal to your Thorns + 6. Draw 1.', fx:{block:6,draw:1,mirror:1}, up:{block:10} },
  { id:'secondwind', name:'Second Wind', suit:'tide', cost:1, type:'Skill', rarity:'common', glyph:'♒', text:'Heal 5. Exhaust.', fx:{heal:5,exhaust:1}, up:{heal:8} },
  // thorn
  { id:'briar', name:'Briar Lash', suit:'thorn', cost:1, type:'Attack', rarity:'common', glyph:'❧', text:'Deal 6 damage. Gain 2 Thorns.', fx:{dmg:6,thorns:2}, up:{dmg:9,thorns:3} },
  { id:'overgrowth', name:'Overgrowth', suit:'thorn', cost:2, type:'Power', rarity:'uncommon', glyph:'♣', text:'Gain 4 Thorns and 2 Regen. Exhaust.', fx:{thorns:4,regen:2,exhaust:1}, up:{thorns:6,regen:3} },
  { id:'sap', name:'Sapping Vines', suit:'thorn', cost:1, type:'Skill', rarity:'common', glyph:'❦', text:'Apply 2 Weak and 2 Vulnerable.', fx:{weak:2,vuln:2}, up:{weak:3,vuln:3} },
  { id:'harvest', name:'Harvest Moon', suit:'thorn', cost:2, type:'Attack', rarity:'uncommon', glyph:'☽', text:'Deal 10 damage. Heal 4.', fx:{dmg:10,heal:4}, up:{dmg:14,heal:6} },
  { id:'seedvault', name:'Seed Vault', suit:'thorn', cost:1, type:'Skill', rarity:'uncommon', glyph:'⚘', text:'Gain 5 Block. Gain 2 Regen.', fx:{block:5,regen:2}, up:{block:8,regen:3} },
  { id:'thornwall', name:'Thornwall', suit:'thorn', cost:2, type:'Skill', rarity:'rare', glyph:'♟', text:'Gain 10 Block and 5 Thorns.', fx:{block:10,thorns:5}, up:{block:14,thorns:7} },
  { id:'worldtree', name:'Worldtree Splinter', suit:'thorn', cost:3, type:'Attack', rarity:'rare', glyph:'♜', text:'Deal 16 damage to ALL foes. Heal 6. Exhaust.', fx:{dmg:16,all:1,heal:6,exhaust:1}, up:{dmg:22,heal:9} },
  // star
  { id:'comet', name:'Comet Footnote', suit:'star', cost:1, type:'Attack', rarity:'common', glyph:'☄', text:'Deal 7 damage. Apply 1 Vulnerable.', fx:{dmg:7,vuln:1}, up:{dmg:10,vuln:2} },
  { id:'divine', name:'Divination', suit:'star', cost:1, type:'Skill', rarity:'common', glyph:'✦', text:'Draw 3. Exhaust.', fx:{draw:3,exhaust:1}, up:{draw:4,cost:0} },
  { id:'orbit', name:'Orbital Choir', suit:'star', cost:2, type:'Attack', rarity:'uncommon', glyph:'◎', text:'Deal 5 damage 2 times to ALL foes.', fx:{dmg:5,hits:2,all:1}, up:{dmg:7} },
  { id:'echo', name:'Echoed Verse', suit:'star', cost:1, type:'Skill', rarity:'uncommon', glyph:'♩', text:'Add a copy of a random card in hand to your hand. Draw 1.', fx:{copy:1,draw:1}, up:{cost:0} },
  { id:'constellation', name:'Constellation', suit:'star', cost:2, type:'Power', rarity:'rare', glyph:'✧', text:'Gain 1 Strength. Draw 2. Gain 1 Energy next turn. Exhaust.', fx:{strength:1,draw:2,energyNext:1,exhaust:1}, up:{strength:2,draw:3} },
  { id:'void', name:'Void Between Pages', suit:'star', cost:1, type:'Skill', rarity:'uncommon', glyph:'◐', text:'Exhaust a random card in hand. Gain 2 Energy. Draw 1.', fx:{purge:1,energy:2,draw:1}, up:{draw:2} },
  { id:'supernova', name:'Supernova Appendix', suit:'star', cost:3, type:'Attack', rarity:'rare', glyph:'✹', text:'Deal 20 damage to ALL foes. Exhaust.', fx:{dmg:20,all:1,exhaust:1}, up:{dmg:28} },
  { id:'luckystar', name:'Lucky Star', suit:'star', cost:0, type:'Skill', rarity:'common', glyph:'★', text:'Gain 12 Gold. Draw 1. Exhaust.', fx:{gold:12,draw:1,exhaust:1}, up:{gold:20} },
  // colourless-ish (star suit so the moon still matters)
  { id:'bandage', name:'Field Bandage', suit:'thorn', cost:0, type:'Skill', rarity:'common', glyph:'✚', text:'Heal 3. Exhaust.', fx:{heal:3,exhaust:1}, up:{heal:5} },
  { id:'finesse', name:'Finesse', suit:'tide', cost:0, type:'Skill', rarity:'uncommon', glyph:'♞', text:'Gain 3 Block. Draw 1.', fx:{block:3,draw:1}, up:{block:5} },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

export const ARCHETYPES = [
  { id:'ember', name:'Ember Duelist', suit:'ember', glyph:'◆', desc:'Burn them down before the moon turns. Starts with Cinder Volley + Brand of Ash and the Ashen Hourglass.', relic:'hourglass', extra:['cinder','brand'] },
  { id:'tide', name:'Tide Warden', suit:'tide', glyph:'●', desc:'Outlast everything. Starts with Tidal Bulwark + Undertow and the Saltglass Aegis.', relic:'aegis', extra:['bulwark','undertow'] },
  { id:'star', name:'Star Oracle', suit:'star', glyph:'✦', desc:'Bend the draw pile to your will. Starts with Divination + Comet Footnote and the Brass Astrolabe.', relic:'astrolabe', extra:['divine','comet'] },
];

export const RELICS = [
  { id:'hourglass', name:'Ashen Hourglass', glyph:'⧗', text:'Your first Ember card each turn deals +2 damage.' },
  { id:'aegis', name:'Saltglass Aegis', glyph:'⛨', text:'Start each battle with 8 Block.' },
  { id:'astrolabe', name:'Brass Astrolabe', glyph:'◎', text:'Draw 1 extra card on turn 1 of each battle.' },
  { id:'moonstone', name:'Moonstone Lens', glyph:'◐', text:'Favoured-suit bonus is +5 instead of +3.' },
  { id:'bell', name:'Resonance Bell', glyph:'♩', text:'Resonance effects are 50% stronger (rounded up).' },
  { id:'purse', name:'Bottomless Purse', glyph:'◍', text:'Gain 8 extra Gold after every battle.' },
  { id:'heart', name:'Paper Heart', glyph:'♥', text:'Heal 4 HP after every battle. Max HP +6 now.' },
  { id:'quill', name:'Iron Quill', glyph:'✒', text:'Start each battle with 1 Strength.' },
  { id:'seed', name:'Sleeping Seed', glyph:'⚘', text:'Start each battle with 3 Thorns and 1 Regen.' },
  { id:'lantern', name:'Ninth Lantern', glyph:'☀', text:'Gain 1 extra Energy on turn 1 of each battle.' },
  { id:'mirrorRelic', name:'Cracked Mirror', glyph:'◑', text:'The first time you would take HP damage each battle, prevent it.' },
  { id:'crown', name:'Crown of Footnotes', glyph:'♛', text:'Boss and elite rewards offer a 4th card choice.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

export const POTIONS = [
  { id:'heal', name:'Crimson Tonic', glyph:'♥', text:'Heal 14 HP.' },
  { id:'energy', name:'Moonwater', glyph:'☾', text:'Gain 2 Energy.' },
  { id:'bomb', name:'Starfire Flask', glyph:'✹', text:'Deal 14 damage to ALL foes.' },
  { id:'block', name:'Stonebroth', glyph:'⛨', text:'Gain 14 Block.' },
  { id:'draw', name:'Ink of Recall', glyph:'✒', text:'Draw 3 cards.' },
];

// Enemy intents cycle through `moves`: {k:'atk',n,hits} {k:'block',n} {k:'buff',n} {k:'debuff',weak/vuln} {k:'heal',n}
export const ENEMIES = [
  { id:'moth', name:'Dust Moth', hp:34, glyph:'❧', hue:'#c9a6ff', kind:'moth', moves:[{k:'atk',n:6},{k:'debuff',weak:1},{k:'atk',n:8}] },
  { id:'scribe', name:'Hollow Scribe', hp:42, glyph:'✒', hue:'#8fd45a', kind:'hood', moves:[{k:'atk',n:7},{k:'block',n:8},{k:'atk',n:5,hits:2}] },
  { id:'imp', name:'Cinder Imp', hp:30, glyph:'♨', hue:'#ff7a45', kind:'imp', moves:[{k:'atk',n:5,hits:2},{k:'buff',n:2},{k:'atk',n:9}] },
  { id:'eel', name:'Archive Eel', hp:46, glyph:'≋', hue:'#4fc3e8', kind:'eel', moves:[{k:'atk',n:9},{k:'debuff',vuln:1},{k:'atk',n:6,hits:2}] },
  { id:'golem', name:'Marginalia Golem', hp:62, glyph:'♟', hue:'#d8b36a', kind:'golem', moves:[{k:'block',n:12},{k:'atk',n:12},{k:'atk',n:8},{k:'buff',n:2}] },
  { id:'wraith', name:'Footnote Wraith', hp:44, glyph:'☾', hue:'#9fb7ff', kind:'wraith', moves:[{k:'debuff',weak:2},{k:'atk',n:11},{k:'atk',n:4,hits:3}] },
  { id:'knight', name:'Thorn Knight', hp:70, glyph:'♞', hue:'#8fd45a', kind:'knight', thorns:3, moves:[{k:'atk',n:10},{k:'block',n:10},{k:'atk',n:14}] },
  { id:'oracle', name:'Blind Oracle', hp:56, glyph:'◎', hue:'#c9a6ff', kind:'hood', moves:[{k:'buff',n:3},{k:'atk',n:8,hits:2},{k:'heal',n:10},{k:'atk',n:13}] },
  // elites
  { id:'librarian', name:'The Head Librarian', hp:92, glyph:'♛', hue:'#ffd479', kind:'hood', elite:1, moves:[{k:'atk',n:12},{k:'debuff',weak:2,vuln:1},{k:'atk',n:7,hits:3},{k:'block',n:16}] },
  { id:'leviathan', name:'Ink Leviathan', hp:104, glyph:'∿', hue:'#4fc3e8', kind:'eel', elite:1, moves:[{k:'atk',n:15},{k:'atk',n:6,hits:3},{k:'buff',n:2},{k:'atk',n:18}] },
  { id:'gardener', name:'The Last Gardener', hp:88, glyph:'❦', hue:'#8fd45a', kind:'knight', elite:1, thorns:5, moves:[{k:'heal',n:12},{k:'atk',n:13},{k:'block',n:14},{k:'atk',n:9,hits:2}] },
  // boss
  { id:'moonfall', name:'THE MOONFALL ARCHIVIST', hp:168, glyph:'☽', hue:'#ffe9a8', kind:'boss', boss:1, moves:[{k:'atk',n:14},{k:'debuff',weak:2,vuln:2},{k:'atk',n:8,hits:3},{k:'buff',n:3},{k:'atk',n:22},{k:'block',n:20}] },
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map(e => [e.id, e]));

export const EVENTS = [
  { id:'fountain', title:'The Ink Fountain', glyph:'≋', text:'Black water bubbles up between cracked flagstones. It smells of iron and old poems.',
    choices:[{label:'Drink deeply — heal 18 HP', fx:{heal:18}}, {label:'Fill a flask — gain a random potion', fx:{potion:1}}, {label:'Toss in coins — pay 30g, gain a relic', fx:{gold:-30,relic:1}}] },
  { id:'statue', title:'Statue of the First Reader', glyph:'♟', text:'Her stone eyes follow your cards. An offering bowl sits empty at her feet.',
    choices:[{label:'Offer a card — remove a random card, gain 40g', fx:{removeRandom:1,gold:40}}, {label:'Pray — upgrade a random card', fx:{upgradeRandom:1}}, {label:'Walk away', fx:{}}] },
  { id:'gambler', title:'The Card Sharp', glyph:'♠', text:'“One hand, Archivist. My deck against your luck.” His smile has too many teeth.',
    choices:[{label:'Gamble 25g — 60% to win 70g', fx:{gamble:1}}, {label:'Buy his secret — pay 20g, gain a rare card', fx:{gold:-20,rareCard:1}}, {label:'Decline politely', fx:{}}] },
  { id:'shrine', title:'Shrine of Four Moons', glyph:'☽', text:'Four candles burn in four colours, though there is no wind in the Archive.',
    choices:[{label:'Light the Ember candle — max HP +8', fx:{maxHp:8}}, {label:'Light the Star candle — gain a relic', fx:{relic:1}}, {label:'Meditate — heal 10, upgrade a random card', fx:{heal:10,upgradeRandom:1}}] },
];
