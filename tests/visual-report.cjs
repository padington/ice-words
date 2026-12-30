'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {tmpdir} = require('node:os');
const {deflateSync} = require('node:zlib');
const crc32 = require('./helpers/png-crc.cjs');
const verify = require('./helpers/visual-report.cjs');
const sha = 'a'.repeat(40), other = 'b'.repeat(40);

test('PNG chunk CRC includes type and data, not the length field', () => {
  assert.equal(crc32(Buffer.from('IEND')), 0xae426082);
  assert.equal(crc32(Buffer.from('123456789')), 0xcbf43926);
});

// Generate solid-colour PNGs without a browser or binary fixtures.
function chunk(type, bytes = Buffer.alloc(0)) {
  const result = Buffer.alloc(12 + bytes.length);
  result.writeUInt32BE(bytes.length);
  result.write(type, 4);
  bytes.copy(result, 8);
  result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4);
  return result;
}
function png(width, height, alpha, raw) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = alpha ? 6 : 2;
  const data = deflateSync(raw || Buffer.alloc((width * (alpha ? 4 : 3) + 1) * height), {level: 1});
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header), chunk('sRGB', Buffer.of(0)),
    chunk('IDAT', data.subarray(0, 10)), chunk('IDAT', data.subarray(10)), chunk('IEND')]);
}

function fixture(t, engine) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'ice-visual-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const file = path.join(dir, 'report.json');
  const engines = engine ? [engine] : ['webkit', 'chromium'];
  const viewports = [[390, 844], [768, 1024], [1024, 768]];
  const expectedStates = 'plaza coach training free match match-large pause final summary shop checkout locker workshop'.split(' ');
  const report = {sha, expectedSha: sha, shaSource: 'meta[name=release]', reducedMotion: 'reduce', engines, viewports,
    expectedStates, checkedScreens: engine ? 39 : 78, fullAcceptance: !engine, ok: true, errors: [], rows: []};
  for (const [width, height] of viewports) for (const name of engines) {
    const image = png(width, height, name === 'webkit');
    const states = expectedStates.toReversed().map(state => {
      const png = `${name}-${width}x${height}-${state}.png`;
      fs.writeFileSync(path.join(dir, png), image);
      const frame = {state, png, boxes: {main: [0, 0, width, height]}, scrolled: [], errors: []};
      if (state === 'free') {
        const labels = ['Атака', 'Буллит', 'Вратарь', 'Защита', 'Эпизоды', 'Товарищеский матч'];
        frame.labels = labels.filter(l => l !== 'Эпизоды');
        frame.drills = {labels, choices: 26, resumed: 'Буллит', boxes: {}};
        for (const target of [frame, frame.drills]) {
          target.labels.forEach((_, i) => { target.boxes[`#modes button[${i}]`] = [i * 50, 0, 48, 44]; });
        }
      }
      return frame;
    });
    report.rows.push({engine: name, width, height, version: '1.0', states, sha, workshopSha: sha, ok: true, errors: []});
  }
  const save = data => fs.writeFileSync(file, JSON.stringify(data));
  save(report);
  return {dir, file, report, save};
}

for (const engine of [undefined, 'chromium', 'webkit']) {
  test(`only accepts the exact ${engine || 'two-engine'} run, regardless of completion order`, t => {
    const {file, report} = fixture(t, engine);
    assert.deepEqual(verify(file, sha, engine), report);
    for (const wrong of [undefined, 'chromium', 'webkit', 'unknown', '']) {
      if (wrong !== engine) assert.throws(() => verify(file, sha, wrong));
    }
    assert.throws(() => verify(file, other, engine), /SHA/);
    assert.throws(() => verify(file, 'HEAD', engine), /SHA/);
  });
}

test('green totals cannot hide an incomplete, duplicate, mixed or failed matrix', t => {
  const {file, report, save} = fixture(t);
  const corruptions = [
    r => r.ok = false, r => r.fullAcceptance = false, r => r.checkedScreens--, r => r.errors.push('launch'),
    r => r.sha = other, r => r.expectedSha = other, r => r.shaSource = 'runner git HEAD', r => delete r.reducedMotion,
    r => r.engines[0] = 'chromium', r => r.viewports.pop(), r => r.expectedStates[0] = 'unknown',
    r => r.rows.pop(), r => r.rows.push(r.rows[0]), r => r.rows[5] = r.rows[0],
    (_, row) => row.width = '390', (_, row) => row.ok = false, (_, row) => row.errors.push('load'),
    (_, row) => row.sha = other, (_, row) => delete row.workshopSha, (_, row) => row.workshopSha = other,
    (_, row) => delete row.version, (_, row) => row.failurePng = 'failure.png',
    (_, row) => row.states.pop(), (_, row) => row.states.push(row.states[0]), (_, row) => row.states[1] = row.states[0],
    (_, row) => row.states[0].state = 'extra', (_, row) => row.states[0].errors.push('overlap'),
    (_, row) => delete row.states[0].errors, (_, row) => row.states[0].png = row.states[1].png,
    (_, row) => row.states[0].boxes = {}, (_, row) => delete row.states[0].scrolled,
    (_, row) => row.states[0].png = '../' + row.states[0].png,
  ];
  for (const corrupt of corruptions) {
    const copy = structuredClone(report);
    corrupt(copy, copy.rows[0]);
    save(copy);
    assert.throws(() => verify(file, sha), String(corrupt));
  }
});

test('free play needs five child modes, six debug modes and a complete round trip through the drill board', t => {
  const {file, report} = fixture(t, 'chromium');
  for (const change of [
    frame => delete frame.drills, frame => frame.drills.labels.pop(),
    frame => frame.drills.labels[3] = 'Эпизоды', frame => frame.drills.labels[0] = 'Другое',
    frame => frame.drills.labels.push('Седьмой'), frame => delete frame.drills.boxes['#modes button[5]'],
    frame => frame.labels.push('Эпизоды'), frame => delete frame.boxes['#modes button[4]'],
    frame => frame.drills.boxes['#modes button[4]'][3] = 34,
    frame => frame.boxes['#modes button[4]'][3] = 34,
    frame => frame.drills.choices--, frame => frame.drills.resumed = 'Атака'
  ]) {
    const copy = structuredClone(report);
    change(copy.rows[0].states.find(s => s.state === 'free'));
    assert.throws(() => verify.pending(copy, file, sha, 'chromium'), /free modes|mode boxes|small mode target|drill return/);
  }
});

test('CI rejects a false full acceptance, missing or extra files and corrupt PNGs', t => {
  const {file, report, save, dir} = fixture(t, 'chromium');
  const check = () => verify(file, sha, 'chromium');
  save({...report, fullAcceptance: true});
  assert.throws(check, /acceptance/);
  save(report);
  const [first, second] = report.rows[0].states;
  const target = path.join(dir, first.png), extra = path.join(dir, 'stale.png');
  const valid = fs.readFileSync(target);
  fs.writeFileSync(extra, valid);
  assert.throws(check, /files/);
  fs.unlinkSync(extra);
  fs.unlinkSync(target);
  assert.throws(check, /files/);
  fs.symlinkSync(second.png, target);
  assert.throws(check, /Invalid file/);
  fs.unlinkSync(target);
  const damaged = Buffer.from(valid);
  damaged[damaged.length - 18] ^= 1;
  for (const bytes of ['', 'not PNG', valid.subarray(0, -1), damaged, png(844, 390), png(390, 844, false, Buffer.of(0))]) {
    fs.writeFileSync(target, bytes);
    assert.throws(check, /Invalid (file|PNG)/);
  }
});
