'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = name => fs.readFileSync(require.resolve(`../${name}.js`), 'utf8');
const data = {};
data.window = data;
vm.runInNewContext(source('training/vocabulary/topics'), data);
const {topics} = data;
const deckSource = source('hockey/match/hok-deck');
// The planner has no rink, global topic list, clock, storage or unseeded randomness.
function planner() {
  const context = {Date: undefined};
  vm.runInNewContext('Math.random = () => { throw Error("unseeded draw") };\n' + deckSource, context);
  return context.hokExercises;
}
const draw = planner();
const vocabulary = [1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const seeds = [...Array(64).keys(), 0xffffffff];
const words = theme => Array.from(theme.items, c => c[1].toLowerCase()).filter(w => !w.includes(' '));
const key = card => card[1].toLowerCase();
function checkFormats(cards, word, label) {
  const formats = new Set(Array.from(cards.filter(c => key(c) === word), c => c[3]?.kind ?? 0));
  assert.deepEqual(formats, new Set([0, 1]), `${label}: ${word} needs both typing and choice`);
}

test('5x5: lion must not be choice-only in Animals, seed 3', () => {
  checkFormats(draw(topics[6], [], 3), 'lion', 'Animals seed 3');
});

for (const index of vocabulary) {
  const theme = topics[index], expected = words(theme);
  test(`5x5: type and choose every word within one match — ${theme.name}`, () => {
    assert.ok(expected.length);
    for (const history of [[], expected.slice().reverse()]) for (const seed of seeds) {
      const cards = draw(theme, history, seed);
      assert.equal(cards.length, 60);
      for (const word of expected) checkFormats(cards, word, `seed ${seed}, history ${history.length}`);
    }
  });
}

for (const index of [...vocabulary, 0, 4, 5]) {
  const theme = topics[index];
  test(`5x5: two intervening answers, including across periods — ${theme.name}`, () => {
    for (const history of [[], ['lion', 'puck', 'dog', 'one']]) for (const seed of seeds) {
      const cards = draw(theme, history, seed);
      assert.equal(cards.length, 60);
      const last = new Map();
      cards.forEach((card, i) => {
        const answer = key(card), previous = last.get(answer);
        if (previous !== undefined) assert.ok(i - previous >= 3,
          `seed ${seed}, history ${history.length}: ${answer} at ${previous + 1} and ${i + 1}`);
        last.set(answer, i);
      });
    }
  });
}

test('5x5: the full plan, including options, replays from topic, history and seed alone', () => {
  const replay = planner();
  const history = Object.freeze(['lion', 'puck', 'dog', 'lion', 'unknown']);
  for (const index of [...vocabulary, 0, 4, 5]) {
    const theme = structuredClone(topics[index]);
    const original = structuredClone(theme);
    const plan = structuredClone(draw(theme, history, 42));
    draw(topics[2], [], 123);
    assert.deepEqual(theme, original);
    assert.deepEqual(structuredClone(replay(original, [...history], 42)), plan);
  }
});
