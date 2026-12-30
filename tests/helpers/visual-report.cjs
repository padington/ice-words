'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {inflateSync} = require('node:zlib');
const crc32 = require('./png-crc.cjs');

// Release contract, independent of the matrix the runner claims to have run.
const viewports = [[1024, 768], [768, 1024], [390, 844]];
const states = ['plaza', 'coach', 'training', 'free', 'match', 'match-large', 'pause', 'final',
  'summary', 'shop', 'checkout', 'locker', 'workshop'];

function exact(actual, expected, label) {
  assert(Array.isArray(actual), `Missing ${label}`);
  assert.deepEqual(actual.toSorted(), expected.toSorted(), `Unexpected or incomplete ${label}`);
}

function modes(labels, debug = true) {
  const expected = ['Атака', 'Буллит', 'Вратарь', 'Защита', 'Товарищеский матч'];
  if (debug) expected.push('Эпизоды');
  exact(labels, expected, 'free modes');
}

function read(file) {
  const stat = fs.lstatSync(file);
  assert(stat.isFile() && stat.size > 0 && stat.size <= 8 * 1024 * 1024, `Invalid file: ${path.basename(file)}`);
  return fs.readFileSync(file);
}

// Playwright screenshots: non-interlaced 8-bit RGB or RGBA. Check the entire
// stream, not just the signature; bound inflation by the expected viewport.
function verifyPng(file, width, height) {
  const data = read(file), error = `Invalid PNG: ${path.basename(file)}`;
  assert(data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')), error);
  const parts = [];
  let afterPixels = false;
  for (let offset = 8; ; ) {
    assert(offset + 12 <= data.length, error);
    const length = data.readUInt32BE(offset), end = offset + 8 + length;
    const type = data.toString('latin1', offset + 4, offset + 8);
    assert(end + 4 <= data.length && crc32(data.subarray(offset + 4, end)) === data.readUInt32BE(end), error);
    if (offset === 8) {
      assert(type === 'IHDR' && length === 13 && data.readUInt32BE(16) === width && data.readUInt32BE(20) === height &&
        data[24] === 8 && [2, 6].includes(data[25]) && data.readUIntBE(26, 3) === 0, error);
    } else if (type === 'IDAT') {
      assert(!afterPixels, error);
      parts.push(data.subarray(offset + 8, end));
    } else if (type === 'IEND') {
      assert(length === 0 && end + 4 === data.length && parts.length, error);
      break;
    } else {
      assert(/^[a-z][a-zA-Z][A-Z][a-zA-Z]$/.test(type), error); // ancillary chunks only
      afterPixels = parts.length > 0;
    }
    offset = end + 4;
  }
  const stride = 1 + width * (data[25] === 2 ? 3 : 4), size = stride * height;
  const compressed = Buffer.concat(parts);
  let image;
  try {
    image = inflateSync(compressed, {info: true, maxOutputLength: size, chunkSize: size + 1});
  } catch (cause) { throw Error(error, {cause}); }
  assert(image.engine.bytesWritten === compressed.length && image.buffer.length === size, error);
  for (let i = 0; i < size; i += stride) assert(image.buffer[i] <= 4, error); // scanline filter
}

function check(report, file, sha, engine) {
  const both = ['chromium', 'webkit'];
  assert(engine === undefined || both.includes(engine), 'Expected chromium, webkit or both');
  assert(typeof sha === 'string' && /^[a-f0-9]{40}$/i.test(sha), 'Expected full release SHA');
  const engines = engine ? [engine] : both;
  const rows = engines.flatMap(name => viewports.map(([w, h]) => [name, w, h]));
  assert(report.ok === true && report.fullAcceptance === !engine && report.checkedScreens === rows.length * states.length,
    'Incomplete visual acceptance');
  assert(report.sha === sha && report.expectedSha === sha && report.shaSource === 'meta[name=release]', 'Wrong release SHA');
  assert.equal(report.reducedMotion, 'reduce');
  assert.deepEqual(report.errors, [], 'Visual report errors');
  exact(report.engines, engines, 'engines');
  exact(report.viewports, viewports, 'viewports');
  exact(report.expectedStates, states, 'expected states');
  exact(report.rows.map(r => [r.engine, r.width, r.height]), rows, 'rows');

  const shots = new Map();
  for (const row of report.rows) {
    const prefix = `${row.engine}-${row.width}x${row.height}`;
    assert(row.ok === true && !('failurePng' in row) && typeof row.version === 'string' && row.version.trim(),
      `${prefix}: failed or incomplete row`);
    assert.deepEqual(row.errors, [], `${prefix}: row errors`);
    assert(row.sha === sha && row.workshopSha === sha, `${prefix}: wrong page SHA`);
    exact(row.states.map(s => s.state), states, `${prefix} states`);
    for (const frame of row.states) {
      const name = `${prefix}-${frame.state}.png`;
      assert.equal(frame.png, name, `Expected ${name}`);
      assert.deepEqual(frame.errors, [], `${name}: layout errors`);
      const boxes = Object.values(frame.boxes || {});
      assert(Array.isArray(frame.scrolled) && !Array.isArray(frame.boxes) && boxes.length &&
        boxes.every(b => Array.isArray(b) && b.length === 4 && b.every(Number.isFinite)), `${name}: incomplete layout`);
      if (frame.state === 'free') {
        modes(frame.labels, false);
        modes(frame.drills?.labels);
        assert(frame.drills.choices === 26 && frame.drills.resumed === 'Буллит', `${name}: incomplete drill return`);
        for (const [targets, length] of [[frame.boxes, 5], [frame.drills.boxes, 6]]) {
          const controls = Object.keys(targets || {}).filter(k => k.startsWith('#modes button'));
          exact(controls, Array.from({length}, (_, i) => `#modes button[${i}]`), 'mode boxes');
          assert(controls.every(k => targets[k][2] >= 44 && targets[k][3] >= 44), `${name}: small mode target`);
        }
      }
      shots.set(name, row);
    }
  }
  const dir = path.dirname(file);
  exact(fs.readdirSync(dir), [path.basename(file), ...shots.keys()], 'report files');
  for (const [name, {width, height}] of shots) verifyPng(path.join(dir, name), width, height);
  return report;
}
function verify(file, sha, engine) {
  return check(JSON.parse(read(file)), file, sha, engine);
}

// Validate in memory before the runner replaces the unfinished report.
verify.modes = modes;
verify.pending = check;
module.exports = verify;
