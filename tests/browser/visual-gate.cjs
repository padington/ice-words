// node tests/browser/visual-gate.cjs [base-directory-URL] — see docs/visual-gate.md
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {tmpdir} = require('node:os');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const inspect = require('../helpers/visual-layout.cjs');
const verify = require('../helpers/visual-report.cjs');

const root = path.resolve(__dirname, '../..');
const fullSha = /^[a-f0-9]{40}$/i;
const engines = ['chromium', 'webkit'];
const viewports = [[1024, 768], [768, 1024], [390, 844]];
const maxParallelViewports = 3;
const states = ['plaza', 'coach', 'training', 'free', 'match', 'match-large', 'pause', 'final',
  'summary', 'shop', 'checkout', 'locker', 'workshop'];

function baseURL(arg) {
  const url = arg ? new URL(arg) : pathToFileURL(root);
  if (process.argv.length > 3 || !['http:', 'https:', 'file:'].includes(url.protocol) ||
      url.search || url.hash || url.username || url.password) {
    throw Error('Expected one file:, http: or https: directory URL without credentials, query or fragment');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

function message(e) {
  return String(e?.message || e).replace(/([\w-]+:\/\/[^\s?#]+)[?#]\S+/g, '$1').slice(0, 650);
}

function releaseTags(page) {
  return page.locator('meta[name=release]').evaluateAll(nodes => nodes.map(node => node.content));
}

// All contexts share one report. Compare and update its revision without yielding.
function revision(tags, report) {
  if (tags.length > 1) throw Error('Multiple meta[name=release] tags');
  const [meta] = tags;
  if (report.expectedSha && meta == null) throw Error('Missing meta[name=release]; ICE_QA_SHA requires a stamped site');
  const sha = meta ?? execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
  if (!fullSha.test(sha)) throw Error('Invalid release SHA');
  const source = meta != null ? 'meta[name=release]' : 'runner git HEAD';
  if (report.expectedSha && sha !== report.expectedSha) throw Error(`Release ${sha} does not match ICE_QA_SHA ${report.expectedSha}`);
  if (report.sha && (report.sha !== sha || report.shaSource !== source)) throw Error(`Revision changed to ${source} ${sha}`);
  report.sha = sha;
  report.shaSource = source;
  return sha;
}

// Synthetic local saves only. Let the game render its own UI and handle every
// tap. Do not play all 15 words or fast-forward the app's animation timers.
function preparePractice() {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  saved.mode = 4;
  saved.topic = 2;
  saved.stars = 100;
  saved.matches['4:2'] = {queue: topics[2].items.slice(0, 2), current: 0, typed: '', step: 0,
    misses: [], score: Scoring.create().snapshot()};
  localStorage.setItem(saveKey, JSON.stringify(saved));
}
function prepareFriendly(periodsDone) {
  const fixture = {ids: Array.from({length: 15}, (_, i) => i), faults: [], done: periodsDone ? 5 : 0,
    past: Array.from({length: Math.max(0, periodsDone - 1)}, () => []),
    ticket: {version: 2, force: -1, seed: 1, last: -1, previous: 0, finisher: 0}};
  localStorage.setItem('iceWords.cup.friendly.v1', JSON.stringify(fixture));
}

async function run(page, base, dir, report, row) {
  const {engine, width, height} = row;
  const prefix = `${engine}-${width}x${height}`;
  let step = 'index';
  const fail = msg => row.errors.push(`${step}: ${msg}`);
  page.setDefaultTimeout(6000);
  page.setDefaultNavigationTimeout(15000);
  page.on('pageerror', e => fail(`pageerror: ${message(e)}`));
  page.on('crash', () => fail('browser page crashed'));
  page.on('console', m => { if (m.type() === 'error') fail(`console: ${message(m.text())}`); });
  page.on('requestfailed', req => {
    if (['document', 'script', 'stylesheet'].includes(req.resourceType())) fail(`load failed: ${message(req.url())}`);
  });
  page.on('response', res => {
    if (res.status() >= 400 && ['document', 'script', 'stylesheet'].includes(res.request().resourceType())) {
      fail(`HTTP ${res.status()}: ${message(res.url())}`);
    }
  });
  const tap = selector => page.locator(selector).tap();
  const shot = async state => {
    const png = `${prefix}-${state}.png`;
    await page.screenshot({path: path.join(dir, png)});
    return png;
  };
  async function capture(state) {
    step = state;
    await page.evaluate(() => document.fonts.ready);
    const layout = await page.evaluate(inspect, {state, width, height});
    const png = await shot(state);
    row.states.push({state, png, ...layout});
    step = `after ${state}`;
  }
  const ready = i => page.waitForFunction(i => !busy && current === i && queue.length && !document.querySelector('#coach').open, i);
  try {
    await page.goto(new URL('index.html', base).href);
    row.sha = revision(await releaseTags(page), report);
    await page.waitForSelector('#plaza .place');
    await capture('plaza');
    await tap('#plaza [data-id="0"]');
    await page.waitForSelector('#coach[open]');
    await capture('coach');
    await tap('#coachGo');
    await ready(0);
    await capture('training');
    await tap('#coachBack');
    await tap('#coachFree');
    await ready(0);
    await page.evaluate(preparePractice);
    await page.reload();
    revision(await releaseTags(page), report);
    await ready(0);
    await capture('free');

    async function enter(periodsDone) {
      await page.evaluate(prepareFriendly, periodsDone);
      await tap('#cupEnter');
      await page.waitForSelector('#cupBar');
    }
    await enter(0);
    await capture('match');
    await tap('#size');
    await tap('#keyP');
    await page.waitForSelector('#answer .flap.filled');
    await capture('match-large');
    await tap('#size');
    await tap('#cupExit');
    await enter(1);
    await page.waitForSelector('#cupContinue');
    await capture('pause');
    await tap('#cupContinue');
    await page.waitForFunction(() => document.querySelector('#count').innerText.includes('2 из 3') && !busy);
    await tap('#cupExit');
    await enter(3);
    await page.waitForSelector('#cupReplay');
    await capture('final');
    await tap('#cupExit');

    // Two real answers open the full, non-demo score breakdown.
    for (const i of [0, 1]) {
      await ready(i);
      await page.keyboard.type(await page.evaluate(() => queue[current][1]));
    }
    await page.waitForSelector('#summary[open] .rw-score');
    await capture('summary');
    await tap('#summary form button');
    await tap('header [data-shop]');
    await tap('#plaza [data-id="1"]');
    await capture('shop');
    await tap('#equipment .slot[aria-label^="Красная молния ·"]');
    await capture('checkout');
    await tap('#buy');
    await page.waitForSelector('#locker .delivered');
    await capture('locker');
    await tap('#roomBack');
    await tap('#plazaBack');
    await page.waitForSelector('#plaza .place');

    step = 'animations';
    await page.goto(new URL('animations.html', base).href);
    row.workshopSha = revision(await releaseTags(page), report);
    await page.waitForSelector('#catalog [aria-pressed=true]');
    await capture('workshop');
    await tap('#replay');
  } catch (e) {
    fail(message(e));
    row.failurePng = await shot('failure').catch(() => null);
  }
}

async function main() {
  const base = baseURL(process.argv[2]);
  const requested = process.env.ICE_QA_ENGINE, expectedSha = process.env.ICE_QA_SHA;
  if (requested !== undefined && !engines.includes(requested)) throw Error('ICE_QA_ENGINE: expected chromium or webkit');
  if (expectedSha !== undefined && !fullSha.test(expectedSha)) throw Error('ICE_QA_SHA: expected full 40-character SHA');
  const parent = path.resolve(process.env.ICE_QA_DIR || tmpdir());
  fs.mkdirSync(parent, {recursive: true});
  const dir = fs.mkdtempSync(path.join(parent, 'visual-'));
  const file = path.join(dir, 'report.json');
  const report = {started: new Date().toISOString(), base: base.href, engines: requested ? [requested] : engines,
    viewports, expectedSha, reducedMotion: 'reduce', expectedStates: states, rows: [], errors: [], ok: false, fullAcceptance: false};
  const save = () => fs.writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
  console.log(file);
  save();

  async function checkViewport(browser, row) {
    const {width, height} = row;
    const context = await browser.newContext({viewport: {width, height}, hasTouch: true, isMobile: true, reducedMotion: report.reducedMotion});
    try {
      const page = await context.newPage();
      await run(page, base, dir, report, row);
    } catch (e) {
      row.errors.push(message(e));
    } finally { await context.close(); }
  }

  function record(row, result) {
    const {engine, width, height} = row;
    report.rows.push(row);
    if (result.status === 'rejected') row.errors.push(message(result.reason));
    for (const s of row.states) for (const error of s.errors) row.errors.push(`${s.state}: ${error}`);
    if (!states.every(name => row.states.some(s => s.state === name))) row.errors.push('Incomplete screen matrix');
    row.ok = !row.errors.length;
    const first = row.errors.slice(0, 8);
    if (first.length < row.errors.length) first.push(`… ${row.errors.length - first.length} more in report.json`);
    console.error(`${engine} ${width}×${height} ${row.ok ? 'OK' : first.join('\n')}`);
    save();
  }

  for (const engine of report.engines) {
    let browser;
    const fail = e => {
      report.errors.push(`${engine}: ${message(e)}`);
      console.error(report.errors.at(-1));
    };
    try {
      browser = await require('playwright')[engine].launch();
      const version = browser.version();
      for (let i = 0; i < viewports.length; i += maxParallelViewports) {
        const rows = viewports.slice(i, i + maxParallelViewports).map(([width, height]) =>
          ({engine, version, width, height, states: [], errors: []}));
        // Wait for every context to close, even on failure. Report in viewport order.
        const results = await Promise.allSettled(rows.map(row => checkViewport(browser, row)));
        rows.forEach((row, index) => record(row, results[index]));
      }
    } catch (e) { fail(e); }
    finally {
      try { await browser?.close(); }
      catch (e) { fail(e); }
    }
  }
  report.checkedScreens = report.rows.reduce((sum, row) => sum + row.states.length, 0);
  report.ok = !report.errors.length && report.rows.length === report.engines.length * viewports.length && report.rows.every(row => row.ok);
  report.fullAcceptance = report.ok && report.expectedSha === report.sha && report.shaSource === 'meta[name=release]' &&
    report.checkedScreens === engines.length * viewports.length * states.length;
  // Leave the last unfinished (red) report on disk until validation succeeds.
  if (report.ok && expectedSha) {
    try { verify.pending(report, file, expectedSha, requested); }
    catch (e) {
      report.errors.push('Invalid screen report: ' + message(e));
      console.error(report.errors.at(-1));
      report.ok = report.fullAcceptance = false;
    }
  }
  report.finished = new Date().toISOString();
  save();
  if (!report.ok) process.exitCode = 1;
}
main().catch(e => { console.error(message(e)); process.exitCode = 1; });
