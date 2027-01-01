const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = {};
context.window = context;
for (const script of ['training/vocabulary/topics', 'hockey/match/hok-deck']) {
  vm.runInNewContext(fs.readFileSync(require.resolve(`../${script}.js`), 'utf8'), context);
}
const {topics, hokDeck} = context;
const answers = cards => Array.from(cards, card => card[1]);

test('first match: 60 different short keyboard answers, reproducible but shuffled', () => {
  const deck = hokDeck(topics, undefined, 0);
  assert.equal(deck.length, 60);
  assert.equal(new Set(answers(deck)).size, 60);
  for (const card of deck) {
    assert.equal(card.length, 2);
    assert.match(card[0], /[а-яё]/i);
    assert.doesNotMatch(card[0], /[a-z_]/i);
    assert.match(card[1], /^[a-z]{1,4}$/);
  }
  assert.deepEqual(deck, hokDeck(topics, [], 0));
  assert.notDeepEqual(deck, hokDeck(topics, [], 1));
});

test('practice before fillers; no stale words, duplicates, grammar, phrases or metadata', () => {
  const history = Object.freeze(['elephant', 'unknown', 'my book', 'elephant', 'our', 'notebook', 'eraser']);
  const before = JSON.stringify(topics);
  const deck = hokDeck(topics, history, 'match');
  assert.deepEqual(answers(deck.slice(0, 3)).sort(), ['elephant', 'eraser', 'notebook']);
  assert.ok(deck.every(([clue]) => !/[a-z]/i.test(clue)));
  assert.equal(new Set(answers(deck)).size, 60);
  deck[0][0] = 'изменено';
  assert.equal(JSON.stringify(topics), before);
});

test('a full history selects the latest 60 distinct answers', () => {
  const history = [...new Set(topics.slice(6, -1).flatMap(t => answers(t.items)).filter(w => /^[a-z]+$/.test(w)))];
  assert.ok(history.length > 60);
  assert.deepEqual(answers(hokDeck(topics, history, 123)).sort(), history.slice(0, 60).sort());
});

test('small dictionary: reject ambiguous prompts and exhaust each round before repeating', () => {
  const items = [['Дом', 'house'], ['дом', 'home'], ['Кот', 'Cat', 'cat', {}], ['Утка', 'duck'], ['Лев', 'lion']];
  const deck = hokDeck([{items}], ['house'], 9);
  assert.equal(deck.length, 60);
  assert.ok(deck.every((card, i) => card.length === 2 && card[1] !== deck[i - 1]?.[1]));
  for (let i = 0; i < 60; i += 3) {
    assert.deepEqual(answers(deck.slice(i, i + 3)).sort(), ['cat', 'duck', 'lion']);
  }
  assert.equal(hokDeck([], [], 1).length, 0);
});
