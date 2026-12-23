// Plays whole games with a simulated player and checks how many dives each zone takes.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SLOTS } from '../data/gear.ts';
import { CHEST_COINS, COIN_VALUE, LOOT_BY_ID } from '../data/loot.ts';
import { QUEST_COINS, SIDE, STORY } from '../data/quests.ts';
import { ZONE_INCOME } from '../data/tuning.ts';
import { ZONES } from '../data/zones.ts';
import { makeCave } from '../game/cave.ts';
import { bagValue, makeDive } from '../game/dive.ts';
import { buy, earn, equip, finishDive, isLocked, NEW_SAVE, ownedGear, sellAll } from '../game/save.ts';
import { seeded } from './seeded.ts';

const TARGET = [5, 8, 11, 15, 23, 24];

test('balance: dives and income in all six zones', () => {
  const games = 24, dives = [0, 0, 0, 0, 0, 0], income = [0, 0, 0, 0, 0, 0], quests = [0, 0, 0, 0, 0, 0];
  let worstFirst = 1e9;
  for (let g = 0; g < games; g++) {
    const rng = seeded(g * 77 + 5);
    let s = { ...NEW_SAVE, trophies: [2, 3, 4] };
    const wants = SLOTS.filter((x) => x !== 'suit').sort((a) => (a === 'bag' ? -1 : 0));
    for (let zone = 0; zone < ZONES.length; zone++) {
      let n = 0, done = 0;
      const all = [...STORY, ...SIDE].filter((q) => q.zone === zone).length;
      for (;;) {
        const d = makeDive(s.gear, 0, [], [], rng, ownedGear(s));
        const here = d.loot.filter((l) => LOOT_BY_ID[l.id].zone === zone).map((l) => l.id);
        // A normal player fills most of the bag, opens one of the two chests and finds half of the coins
        d.bag = here.slice(0, Math.max(3, Math.round(d.bagMax * 0.85) - 1)).concat(d.chests.filter((c) => !c.blue && !c.rich && c.zone === zone).slice(0, 1).map((c) => c.id));
        d.coins = Math.round(COIN_VALUE[zone] * 3 + CHEST_COINS[zone]);
        if (n % 3 === 2) { // every third dive goes through a cave to its treasure
          const c = makeCave(zone, rng), chest = c.chests.find((o) => o.x === c.treasure.x && o.y === c.treasure.y + 40)!;
          d.bag = [chest.id, ...c.loot.map((l) => l.id).slice(0, 5), ...d.bag].slice(0, d.bagMax);
          d.coins += chest.rich!;
        }
        for (const c of d.chests) if (c.blue && rng() < 0.67) { if (c.gear) d.gearFound.push(c.gear); else d.coins += ZONE_INCOME[zone]; }
        const worth = bagValue(d.bag) + d.coins;
        if (zone === 0 && n === 0) worstFirst = Math.min(worstFirst, worth);
        s = sellAll(finishDive(s, d, rng));
        if (done < all && rng() < all / TARGET[zone]) { const k = Math.min(all - done, Math.ceil(all / TARGET[zone])); s = earn(s, QUEST_COINS[zone] * k); quests[zone] += QUEST_COINS[zone] * k; done += k; }
        income[zone] += worth; dives[zone]++; n++;
        for (const w of wants) { const i = s.spares.findIndex((x) => x.slot === w && x.level > s.gear[w]); if (i >= 0) s = equip(s, i); }
        for (const w of wants) if (s.gear[w] <= zone && !isLocked(s, { slot: w, level: zone + 1 })) s = buy(s, { slot: w, level: zone + 1, alt: rng() < 0.4 });
        const ready = wants.every((w) => s.gear[w] > zone);
        if (ready && zone < 5) s = buy(s, { slot: 'suit', level: zone + 2 });
        if (ready && (zone === 5 || s.gear.suit === zone + 2)) break;
        assert.ok(n < 200, `stuck in zone ${zone + 1}`);
      }
    }
  }
  const rows = TARGET.map((want, z) => ({ zone: z + 1, dives: dives[z] / games, want, coins: income[z] / dives[z], goal: ZONE_INCOME[z], quests: quests[z] / income[z] }));
  for (const r of rows) console.log(`zone ${r.zone}: ${r.dives.toFixed(1)} dives (target ${r.want}), ${r.coins.toFixed(0)} coins per dive (target ${r.goal}), quests +${(r.quests * 100).toFixed(0)}%`);
  console.log(`worst first dive ${worstFirst}`);
  for (const r of rows) {
    assert.ok(Math.abs(r.dives / r.want - 1) < 0.25, `dives in zone ${r.zone}`);
    assert.ok(Math.abs(r.coins / r.goal - 1) < 0.25, `coins in zone ${r.zone}`);
  }
  assert.ok(worstFirst >= 10, 'the first dive must pay for the bag');
});
