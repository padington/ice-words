const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {openExercise} = require('../training/exercises/exercise.js');
const script = name => fs.readFileSync(require.resolve(`../${name}.js`), 'utf8');
const data = {};
data.window = data;
vm.runInNewContext(script('training/vocabulary/topics'), data);
const {topics} = data;
const context = {};
vm.runInNewContext(script('hockey/match/hok-deck'), context);
const {hokDeck, hokExercises, validHokDeck, validHokProgress} = context;
const kind = card => card[3]?.kind ?? 0;
const answers = cards => Array.from(cards, card => card[1]);
const vocabularyTopics = [1, 2, 3, 6, 7, 8, 9, 10, 11, 12, 13, 14];

function checkRhythm(cards, formats) {
  assert.equal(cards.length, 60);
  for (let i = 0; i < 60; i += 20) {
    assert.deepEqual(new Set(cards.slice(i, i + 20).map(kind)), new Set(formats));
  }
  for (let i = 2; i < 60; i++) {
    assert.ok(kind(cards[i]) !== kind(cards[i - 1]) || kind(cards[i]) !== kind(cards[i - 2]), `run at ${i}`);
  }
}

test('one vocabulary topic per match: all cards and choices come from the selected material', () => {
  for (const index of vocabularyTopics) {
    const theme = topics[index];
    const keys = new Set(answers(theme.items));
    const rhythms = new Set();
    for (const seed of [0, 1, 2, 17, 42, 0xffffffff]) {
      const cards = hokExercises(theme, ['elephant', 'puck', 'dog', 'unknown'], seed);
      assert.ok(validHokDeck(cards, 2), theme.name);
      checkRhythm(cards, [0, 1, 4]);
      assert.deepEqual(Array.from(cards.slice(0, 5), kind), [0, 0, 1, 4, 0]);
      assert.ok(cards[1][1].length >= 2);
      assert.deepEqual(new Set(answers(cards)), keys, theme.name);
      rhythms.add(cards.map(kind).join(''));
      for (const [i, card] of cards.entries()) {
        const [prompt, answer,,meta] = card;
        assert.notEqual(answer, cards[i - 1]?.[1]);
        assert.ok(theme.items.some(([p, a]) => p === prompt && a === answer), theme.name + ': ' + prompt);
        if (kind(card) === 1) {
          assert.equal(new Set(meta.options).size, 3);
          assert.ok(meta.options.every(w => keys.has(w) && !w.includes(' ')));
          assert.equal(meta.options.filter(w => w === answer).length, 1);
        } else if (kind(card) === 4) {
          assert.deepEqual([...meta.options].sort(), answer.split(' ').sort());
          assert.notEqual(meta.options.join(' '), answer);
        } else assert.equal(card.length, 2);
      }
    }
    assert.ok(rhythms.size > 1, theme.name);
  }
});

test('same seed and in-topic practice produce the same independent draw, never a mixed fallback', () => {
  const history = Object.freeze(['elephant', 'puck', 'notebook', 'puck', 'unknown', 'helmet']);
  const before = JSON.stringify(topics);
  assert.equal(hokExercises(topics, history, 1).length, 0);
  const first = hokExercises(topics[2], history, 0);
  const second = hokExercises(topics[2], ['puck', 'helmet'], 0);
  assert.deepEqual(first, second);
  assert.deepEqual(answers(first.slice(0, 2)).sort(), ['helmet', 'puck']);
  assert.notDeepEqual(first.map(kind), hokExercises(topics[2], history, 1).map(kind));
  first[0][0] = 'изменено';
  first[2][3].options.reverse();
  first[3][3].options.pop();
  assert.equal(JSON.stringify(topics), before);
  assert.deepEqual(second, hokExercises(topics[2], history, 0));
});

test('small topics exclude ambiguous clues and fall back without adding unrelated words or options', () => {
  const items = [['Дом', 'house'], ['дом', 'home'], ['Я ___', 'am'], ['Кот', 'cat'], ['Пёс', 'dog']];
  const deal = items => hokExercises({items}, ['house', 'i', 'a'], 0);
  assert.equal(deal([]).length, 0);
  assert.deepEqual(deal(items), hokDeck([{items}], [], 0));
  checkRhythm(deal([...items, ['Мой кот', 'my cat']]), [0, 4]);
  const three = deal([...items, ['Лев', 'lion']]);
  checkRhythm(three, [0, 1]);
  for (const card of three.filter(c => kind(c) === 1)) {
    assert.deepEqual([...card[3].options].sort(), ['cat', 'dog', 'lion']);
  }
  const short = deal([...items, ['Я', 'I'], ['Артикль', 'a']]);
  assert.ok(short.slice(0, 2).every(c => c.length === 2 && c[1].length >= 2));
});

test('to be and short phrases alternate typing and assembly of complete phrases, including both articles', () => {
  for (const theme of [topics[4], topics[5]]) {
    const byPrompt = new Map(theme.items);
    for (const seed of [0, 1, 2, 17, 0xffffffff]) {
      const cards = hokExercises(theme, ['puck', 'skate'], seed);
      assert.ok(validHokDeck(cards, 2), theme.name);
      checkRhythm(cards, [0, 4]);
      for (const format of [0, 4]) {
        const seen = new Set(cards.filter(c => kind(c) === format).map(c => c[0]));
        assert.deepEqual(seen, new Set(byPrompt.keys()));
      }
      for (const [i, card] of cards.entries()) {
        const [prompt, answer,,meta] = card;
        const source = byPrompt.get(prompt);
        assert.ok(source.includes(' '));
        assert.notEqual(prompt, cards[i - 1]?.[0]);
        if (i) assert.notEqual(kind(card), kind(cards[i - 1]));
        if (!meta) {
          assert.equal(answer, source.toLowerCase());
          assert.equal(card.length, 2);
        } else {
          assert.equal(answer, source);
          assert.deepEqual([...meta.options].sort(), source.split(' ').sort());
          assert.notEqual(meta.options.join(' '), source);
        }
        let exercise = openExercise(card);
        for (const step of meta ? source.split(' ') : source) {
          const change = exercise.input(meta ? 'pick' : 'key', step);
          if (change.result) assert.ok(change.result.clean);
          else {
            assert.equal(change.status, 'progress');
            assert.ok(validHokProgress(card, exercise.snapshot()));
            exercise = openExercise(card, exercise.snapshot());
          }
        }
        assert.equal(exercise.snapshot().typed, answer);
      }
    }
  }
});

test('pronouns keep all 18 context gaps and hints, use one grammatical group and never link a lesson', () => {
  const theme = topics[0];
  const prompts = new Map(theme.items.map(item => [item[0], item]));
  const subjects = ['I', 'you', 'he', 'she', 'it', 'we', 'they'];
  const owners = ['my', 'your', 'his', 'her', 'our', 'their'];
  for (const seed of [0, 1, 2, 17, 42, 0xffffffff]) {
    const cards = hokExercises(theme, ['our', 'cat'], seed);
    assert.ok(validHokDeck(cards, 2));
    checkRhythm(cards, [0, 1]);
    for (const format of [0, 1]) {
      const seen = new Set(cards.filter(c => kind(c) === format).map(c => c[0]));
      assert.deepEqual(seen, new Set(prompts.keys()));
    }
    for (const [i, card] of cards.entries()) {
      const [prompt, answer, hint, meta] = card;
      const [, key, help, lesson] = prompts.get(prompt);
      assert.notEqual(answer.toLowerCase(), cards[i - 1]?.[1].toLowerCase());
      assert.match(prompt, /\n.*___/);
      assert.equal(hint, help);
      assert.equal(meta.pronoun, true);
      assert.equal(meta.focus, lesson.focus);
      assert.equal(meta.kind, i % 2);
      if (meta.kind) {
        assert.equal(answer, key);
        const group = subjects.includes(key) ? subjects : owners;
        assert.ok(meta.options.every(word => group.includes(word)));
        assert.equal(new Set(meta.options).size, 3);
        assert.equal(meta.options.filter(word => word === key).length, 1);
        assert.deepEqual(Object.keys(meta).sort(), ['focus', 'kind', 'options', 'pronoun']);
      } else {
        assert.equal(answer, key.toLowerCase());
        assert.deepEqual(Object.keys(meta).sort(), ['focus', 'kind', 'pronoun']);
        if (answer.length > 1) {
          assert.ok(validHokProgress(card, {typed: answer[0], high: 1}));
          assert.ok(validHokProgress(card, {typed: '', high: 1}));
        }
      }
    }
  }
});

test('v2 journal accepts only self-contained gaps and typeable phrase keys', () => {
  const cards = JSON.parse(JSON.stringify(hokExercises(topics[0], [], 2)));
  assert.ok(validHokDeck(cards, 2));
  const accepts = card => validHokDeck([card, ...cards.slice(1)], 2);
  const [p, a, h, m] = cards.find(c => c[1] === 'I');
  assert.ok(accepts([p, a, h, m]));
  for (const extra of [{lessonId: 'self'}, {lesson: 1}, {review: true}, {focus: 'unknown'}]) {
    assert.ok(!accepts([p, a, h, {...m, ...extra}]));
  }
  assert.ok(!accepts([p, 'i', h, {...m, options: m.options.map(w => w.toLowerCase())}]));
  assert.ok(!accepts([p.replace('___', ''), a, h, m]));
  assert.ok(!accepts([p, a, '', m]));
  assert.ok(accepts(['Я готов', 'i am ready']));
  for (const key of ['I am ready', 'i  am ready', 'i am ready ', 'i am ready!', 'one two three four five six seven']) {
    assert.ok(!accepts(['Я готов', key]));
  }
  assert.ok(!validHokDeck(Array.from({length: 60}, () => ['Я готов', 'i am ready']), 1));
});

test('journal versions: never turn untrusted metadata into a lesson or an unfinishable choice', () => {
  const old = hokDeck(topics, [], 2), cards = hokExercises(topics[2], [], 2);
  assert.ok(validHokDeck(old, 1));
  assert.ok(validHokDeck(cards, 2));
  assert.ok(!validHokDeck(cards, 1));
  assert.ok(!validHokDeck(cards, 3));
  const choice = cards.find(c => kind(c) === 1), phrase = cards.find(c => kind(c) === 4);
  const [prompt, answer, hint, {options}] = choice;
  for (const meta of [
    {kind: 1, options, lesson: 1}, {kind: 1, options, pronoun: true}, {kind: 3, options},
    {kind: 1, options: [answer, answer, 'ice']}, {kind: 1, options: options.filter(w => w !== answer).concat('unknown')},
    {kind: 4, options: ['the', 'the']}, {kind: 4, options: [null, 'ice']}
  ]) assert.ok(!validHokDeck([[prompt, answer, hint, meta], ...cards.slice(1)], 2));
  const repeated = ['Пример', 'I see what I', '', {kind: 4, options: ['I', 'I', 'see', 'what']}];
  assert.ok(validHokDeck([repeated, ...cards.slice(1)], 2));
  repeated[3].options[1] = 'see';
  assert.ok(!validHokDeck([repeated, ...cards.slice(1)], 2));
  const accepts = (card, typed, high = typed.length) => validHokProgress(card, {typed, high});
  assert.ok(accepts(old[1], '', 1));
  assert.ok(!accepts(old[1], old[1][1]));
  assert.ok(!accepts(choice, answer.slice(0, 1)));
  assert.ok(!accepts(choice, '', 1));
  const first = phrase[1].split(' ')[0];
  assert.ok(accepts(phrase, first + ' '));
  assert.ok(!accepts(phrase, first));
  assert.ok(!accepts(phrase, '', first.length + 1));
});
