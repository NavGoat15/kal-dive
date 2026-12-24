import assert from 'node:assert/strict';
import test from 'node:test';
import { itemOf } from '../data/gear.ts';
import { makeDive, step } from '../game/dive.ts';
import { buy, finishDive, fromStored, NEW_SAVE, nextBuy, sellAll } from '../game/save.ts';
import { claim, storyNow } from '../game/quests.ts';
import { DIVE_LESSONS, lessonOn, maySkip, protect, teach } from '../game/tutor.ts';
import { seeded } from './seeded.ts';

test('the guided dive can always be finished: air waits, health stays, and it ends with loot', () => {
  for (let seed = 0; seed < 25; seed++) {
    const rng = seeded(seed), d = makeDive(NEW_SAVE.gear, 0, [], [], rng);
    let lesson = 0;
    for (let i = 0; i < 60 * 60 && lesson < DIVE_LESSONS.length - 1; i++) {
      const slow = i < 60 * 40; // reads for 40 seconds under water, longer than the air would last
      if (!slow && (lesson === 2 || lesson === 4)) { const { x, y } = d.loot.find((l) => !l.taken && l.y < 1500)!; Object.assign(d, { x, y }); } // that all loot can be reached has its own test
      if (lesson >= 5) d.x = d.startX; // up along the rope, where no rock is ever in the way
      step(d, lesson === 0 ? 1 : 0, lesson >= 5 ? -1 : lesson === 0 ? 1 : 0, 1 / 60, rng);
      d.fire = !slow && lesson === 3;
      protect(d, lesson);
      if (DIVE_LESSONS[lesson].ok ? !slow : DIVE_LESSONS[lesson].done?.(d)) lesson++;
    }
    assert.equal(lesson, DIVE_LESSONS.length - 1, `seed ${seed} stopped at lesson ${lesson}`);
    assert.equal(d.over, null);
    assert.ok(d.canGoHome && d.bag.length > 1);
  }
});

test('after the dive the tutorial leads through selling, buying and Home, and always leaves enough coins', () => {
  const d = makeDive(NEW_SAVE.gear, 0, [], [], seeded(1));
  d.over = 'home';
  assert.equal(teach(NEW_SAVE, finishDive(NEW_SAVE, d)).tutor, 'dive'); // nothing came home: again
  d.bag.push('seashell');
  const home = teach(NEW_SAVE, finishDive(NEW_SAVE, d));
  assert.equal(home.tutor, 'sell');
  const sold = teach(home, sellAll(home)), first = nextBuy(sold)!;
  assert.equal(sold.tutor, 'buy');
  assert.equal(sold.coins, itemOf(first).price);
  const bought = teach(sold, buy(sold, first));
  assert.equal(bought.tutor, 'quest'); // the first dive finished the first quest
  const paid = teach(bought, claim(bought, storyNow(bought)!));
  assert.equal(paid.tutor, 'end');
  assert.equal(lessonOn(paid, 'Home', 9)!.ok, 'Done');
  for (const s of [NEW_SAVE, home, sold, bought, paid]) assert.equal(maySkip(s), false);
  for (const s of [NEW_SAVE, home, sold, bought, paid]) for (const page of ['Diver', 'Quests', 'Home', 'Market', 'Map', 'Results']) assert.ok(lessonOn(s, page, 0)!.glow.length > 0, 'there is always something to press');
  assert.equal(lessonOn({ ...paid, tutor: 'done' }, 'Home', 0), null);
});

test('playing the tutorial again gives no big gift, and never blocks a player without coins', () => {
  const rich = { ...NEW_SAVE, tutor: 'sell' as const, gear: { ...NEW_SAVE.gear, suit: 3, breathing: 3, mask: 3, fins: 3, light: 3, weapon: 3, buoyancy: 3, bag: 3, gloves: 3, computer: 3 }, stash: { seashell: 1 } };
  const sold = teach(rich, sellAll(rich));
  assert.equal(sold.coins, 3);
  assert.equal(lessonOn(sold, 'Market', 0)!.ok, 'OK');
});

test('old players are not sent into the tutorial; new ones and unfinished ones are', () => {
  assert.equal(fromStored({ dives: 4 }).tutor, 'done');
  assert.equal(fromStored({ dives: 0 }).tutor, 'dive');
  assert.equal(fromStored({ dives: 1, tutor: 'sell' }).tutor, 'sell');
});
