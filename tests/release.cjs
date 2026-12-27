const test = require('node:test');
const assert = require('node:assert/strict');
const {parse, display} = require('../.github/scripts/subject.cjs');
test('release labels preserve agent and text', () => {
  assert.equal(display('art(city-2): Флаги: цвет'), 'Графика · city-2 — Флаги: цвет');
  for (const key of ['game','art','english','ui','fix','infra','docs']) assert.ok(parse(`${key}(agent): ok`));
});
test('old or malformed titles stay unchanged, without guessed authors', () => {
  for (const s of ['Арена','constructor(a): x','game(): x','other(a): x','fix(a):  ']) {
    assert.equal(parse(s), null);
    assert.equal(display(s), s);
  }
});
