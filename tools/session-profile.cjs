// #123. See docs/session-profile.md. Only the JSON report goes to stdout.
'use strict';
const {parseArgs} = require('node:util');
const {createRequire} = require('node:module');
const {pathToFileURL, fileURLToPath} = require('node:url');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const root = path.resolve(__dirname, '..');
const browserRequire = createRequire(path.join(root, 'tests/browser/package.json'));
const usage = 'node tools/session-profile.cjs [--short|--long] [--engine chromium|webkit|both] [--base DIR_OR_URL] [--after DIR_OR_URL]';
const settings = {seed: 123, viewport: {width: 1024, height: 768}, topic: 1, keyMs: 90, settleMs: 3000};

function target(input) {
  if (!input) throw Error('Missing target');
  const url = /^[a-z]+:/i.test(input) ? new URL(input) : pathToFileURL(path.resolve(input));
  if (!['file:', 'http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw Error('Invalid target');
  if (!url.pathname.endsWith('/index.html')) url.pathname = url.pathname.replace(/\/?$/, '/index.html');
  url.search = '?play';
  return url;
}

// Never substitute the runner's SHA for the site being measured.
function source(url, release) {
  const result = {protocol: url.protocol, release: /^[0-9a-f]{40}$/i.test(release) ? release : null};
  if (url.protocol === 'file:') {
    const cwd = path.dirname(fileURLToPath(url));
    if (fs.existsSync(path.join(cwd, '.git'))) {
      const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args],
        {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
      result.head = git('rev-parse', 'HEAD');
      result.dirty = !!git('status', '--porcelain');
    }
  }
  return result;
}

function frames(values) {
  const sorted = [...values].sort((a,b) => a-b);
  const n = sorted.length;
  if (!n) throw Error('No animation frames');
  const ms = x => Number(x.toFixed(2));
  const percentile = p => ms(sorted[Math.ceil(p*n)-1]);
  return {intervals: n, observedMs: Math.round(values.reduce((a,b) => a+b, 0)),
    medianMs: ms((sorted[Math.floor((n-1)/2)] + sorted[Math.floor(n/2)])/2),
    p95Ms: percentile(.95), p99Ms: percentile(.99), maxMs: ms(sorted[n-1]),
    over33ms: sorted.filter(x => x>33).length, over50ms: sorted.filter(x => x>50).length,
    over100ms: sorted.filter(x => x>100).length};
}

function summarize(blocks) {
  const series = blocks.flatMap(b => [b.attack, b.bullit, b.keeper]);
  const interruptions = blocks.flatMap(b => [b.switch, b.restart, b.exit]);
  const ids = series.flatMap(s => s.afterCards.map(j => j.staleArenaIds));
  const first = blocks[0].board.cdpAfterGC, last = blocks.at(-1).board.cdpAfterGC;
  const count = jobs => jobs.timeouts + jobs.intervals + jobs.raf;
  return {completedSeries: series.length, cardsInSeries: series.reduce((n,s) => n+s.cards, 0),
    interruptions: interruptions.length, peakStaleArenaIds: ids.includes(null) ? null : Math.max(...ids),
    callbacksCarried: interruptions.reduce((n,t) => n+count(t.carried), 0),
    callbacksFiredAfter: interruptions.reduce((n,t) => n+count(t.firedAfter), 0),
    maxPendingSettled: Math.max(...interruptions.map(t => count(t.settled))),
    maxOnIceSettled: Math.max(...interruptions.map(t => t.settled.onIce)),
    cdpDeltaSinceCycle1: first && blocks.length>1 ? Object.fromEntries(
      Object.keys(first).map(key => [key, last[key]-first[key]])) : null};
}

// Installed before game scripts. No fake clock, accelerated animation or references to game nodes.
function installProbe(seed) {
  Math.random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const request = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  const live = {timeouts: new Set(), intervals: new Set(), raf: new Set()};
  let old, transition;
  function track(name, kind) {
    const schedule = window[name].bind(window);
    window[name] = function(fn, ...args) {
      if (typeof fn !== 'function') return schedule(fn, ...args);
      const id = schedule(function(...params) {
        if (kind !== 'intervals') live[kind].delete(id);
        if (old?.[kind].has(id)) transition.firedAfter[kind]++;
        return fn.apply(this, params);
      }, ...args);
      live[kind].add(id);
      return id;
    };
  }
  track('setTimeout', 'timeouts');
  track('setInterval', 'intervals');
  track('requestAnimationFrame', 'raf');
  for (const name of ['clearTimeout', 'clearInterval']) {
    const clear = window[name].bind(window);
    window[name] = id => { live.timeouts.delete(id); live.intervals.delete(id); clear(id); };
  }
  window.cancelAnimationFrame = id => { live.raf.delete(id); cancel(id); };

  function jobs() {
    // Old versions keep completed numeric IDs until reset. These aren't live callbacks.
    const ids = typeof timers !== 'undefined' && Array.isArray(timers) && timers.every(Number.isInteger) ? timers : null;
    return {timeouts: live.timeouts.size, intervals: live.intervals.size, raf: live.raf.size,
      arenaIds: ids?.length ?? null, staleArenaIds: ids ? ids.filter(id => !live.timeouts.has(id)).length : null};
  }
  function state() {
    const ice = document.getElementById('ice');
    const active = document.getAnimations().filter(a => a.pending || ['running','paused'].includes(a.playState));
    const finite = active.filter(a => a.effect?.getTiming().iterations !== Infinity);
    return {mode, current, step, busy, coach: document.getElementById('coach').open,
      phase: PuckEngine.snapshot().phase, ...jobs(), finite: finite.length, infinite: active.length-finite.length,
      onIce: finite.filter(a => ice.contains(a.effect?.target)).length,
      effects: document.querySelectorAll('.iw-wake,.rw-gain').length};
  }
  // Sample the trusted Playwright click on both sides of the game's onclick, not two protocol trips apart.
  function arm() {
    window.addEventListener('click', () => {
      transition = {before: state(), carried: {}, firedAfter: {timeouts: 0, intervals: 0, raf: 0}};
      old = {};
      for (const key in live) old[key] = new Set(live[key]);
    }, {capture: true, once: true});
    window.addEventListener('click', () => {
      transition.after = state();
      for (const key in live) transition.carried[key] = [...old[key]].filter(id => live[key].has(id)).length;
    }, {once: true});
  }
  let handle, last, samples, hidden = Number(document.hidden);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hidden++; });
  // Deliberately use the native pair so the sampler isn't counted as an outstanding game frame.
  function tick(now) {
    if (last !== undefined) samples.push(now-last);
    last = now;
    handle = request(tick);
  }
  window.sessionProbe = {
    jobs, arm,
    readTransition() {
      old = null;
      const result = {...transition, settled: state()};
      transition = null;
      return result;
    },
    checkpoint() {
      return {state: state(), hidden, elements: document.getElementsByTagName('*').length,
        iceElements: document.querySelectorAll('#ice *').length, figures: document.getElementById('figures').childElementCount};
    },
    start() { samples = []; last = undefined; handle = request(tick); },
    stop() { cancel(handle); const data = samples; samples = null; return data; }
  };
}

async function checkpoint(page, cdp) {
  const point = await page.evaluate(() => sessionProbe.checkpoint());
  point.loadAvg1m = process.platform === 'win32' ? null : Number(os.loadavg()[0].toFixed(2));
  point.cdpAfterGC = null;
  if (cdp) {
    await cdp.send('HeapProfiler.collectGarbage');
    const {usedSize} = await cdp.send('Runtime.getHeapUsage');
    const {documents, nodes, jsEventListeners} = await cdp.send('Memory.getDOMCounters');
    point.cdpAfterGC = {heapUsedBytes: usedSize, documents, nodes, jsEventListeners};
  }
  return point;
}

async function exercise(page, cdp, run, cycles) {
  const all = [];
  const wait = async (fn, arg) => (await page.waitForFunction(fn, arg, {polling: 40})).dispose();
  const start = () => page.evaluate(() => sessionProbe.start());
  const stop = () => page.evaluate(() => sessionProbe.stop());
  // The accessible name gains a check mark after the first completed series.
  const select = name => page.locator('#modes').getByText(name, {exact: true}).click();
  const ready = i => wait(i => !busy && current === i && !$('coach').open && !$('summary').open, i);
  async function answer() {
    const [text, kind] = await page.evaluate(() => [queue[current][1], queue[current][3]?.kind || 0]);
    await page.waitForTimeout(150);
    if (!kind) await page.keyboard.type(text, {delay: settings.keyMs});
    else if (kind === 1 || kind === 4 || kind === 2) {
      if (kind === 2) await page.locator('#question .listen').click();
      for (const word of kind === 4 ? text.split(' ') : [text]) {
        const tile = page.locator('#activities').getByText(word, {exact: true});
        await tile.and(page.locator('button:enabled')).first().click();
      }
    } else throw Error('Unexpected exercise');
  }
  async function series(name, expectedMode) {
    run.stage = name;
    await ready(0);
    const info = await page.evaluate(() => ({mode, topic, cards: queue.length, route: mode===4 ? (solo.variant || 'A') : attack?.k ?? null}));
    if (info.mode !== expectedMode || info.topic !== settings.topic || !info.cards) throw Error('Unexpected series');
    const afterCards = [];
    await start();
    for (let i=0; i<info.cards; i++) {
      await answer();
      if (i+1 === info.cards) await page.locator('#summary[open]').waitFor();
      else await ready(i+1);
      afterCards.push(await page.evaluate(() => sessionProbe.jobs()));
    }
    await page.waitForTimeout(400); // include the start of the real results animation
    const samples = await stop();
    all.push(...samples);
    await page.click('#repeat');
    await ready(0);
    return {...info, frames: frames(samples), afterCards};
  }
  async function interrupt(name, click, expectedMode) {
    run.stage = name;
    await answer();
    await wait(() => busy && ['pass','shot'].includes(PuckEngine.snapshot().phase));
    await page.evaluate(() => sessionProbe.arm());
    await click();
    await page.waitForTimeout(settings.settleMs);
    const result = await page.evaluate(() => sessionProbe.readTransition());
    const {before, after, settled} = result;
    if (!before?.busy || before.step !== 1 || before.phase !== (name === 'switch' ? 'pass' : 'shot'))
      run.issues.push('missed-window:'+name);
    if (![after, settled].every(s => s?.mode === expectedMode && s.step === 0 && s.current === 0 &&
        s.coach === (name === 'exit') && (s.coach || !s.busy))) run.issues.push('unexpected-state:'+name);
    return result;
  }
  async function idle() {
    await start();
    await page.waitForTimeout(1500);
    return frames(await stop());
  }

  const started = performance.now();
  run.stage = 'setup';
  await page.selectOption('#topic', String(settings.topic));
  await page.click('#coachBack');
  await page.locator('#coach[open]').waitFor();
  run.motion = await page.evaluate(() => ({reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    msPer1000: visuals.motionMs(1000)}));
  if (run.motion.reduced) throw Error('Expected normal motion');
  run.idleBefore = await idle();
  run.before = await checkpoint(page, cdp);
  for (let i=0; i<cycles; i++) {
    const block = {cycle: i+1};
    run.blocks.push(block);
    run.stage = 'enter';
    // The old and current boards both resume free practice with Escape.
    await page.keyboard.press('Escape');
    await page.locator('#coach').waitFor({state:'hidden'});
    await select('Атака');
    await page.click('#restart'); // discard any resumed partial series, not the club
    block.attack = await series('attack', 0);
    block.switch = await interrupt('switch', () => select('Буллит'), 4);
    block.bullit = await series('bullit', 4);
    await select('Вратарь');
    await page.click('#restart');
    block.keeper = await series('keeper', 5);
    block.restart = await interrupt('restart', () => page.click('#restart'), 5);
    block.exit = await interrupt('exit', () => page.click('#coachBack'), 0);
    run.stage = 'board';
    await page.locator('#coach[open]').waitFor();
    block.board = await checkpoint(page, cdp);
    if (cycles > 1) console.error(JSON.stringify({engine: run.engine, variant: run.variant, cycle: block.cycle,
      loadAvg1m: block.board.loadAvg1m, elements: block.board.elements, ...block.board.cdpAfterGC}));
  }
  run.frames = frames(all);
  run.idleAfter = await idle();
  run.elapsedMs = Math.round(performance.now()-started);
  run.summary = summarize(run.blocks);
  if (await page.evaluate(() => !!storageProblem)) run.issues.push('storage');
  if (run.pageErrors) run.issues.push('page-error');
  run.stage = 'complete';
}

async function profile(pw, engine, variant, url, cycles) {
  const run = {variant, engine, stage: 'launch', pageErrors: 0, issues: [], frames: null, summary: null, blocks: []};
  let browser;
  try {
    browser = await pw[engine].launch({headless: true});
    run.browserVersion = browser.version();
    run.stage = 'load';
    const page = await browser.newPage({viewport: settings.viewport, deviceScaleFactor: 1, reducedMotion: 'no-preference'});
    page.setDefaultTimeout(12000);
    page.on('pageerror', () => run.pageErrors++);
    await page.addInitScript(installProbe, settings.seed);
    await page.goto(url.href);
    run.source = source(url, await page.evaluate(() => document.querySelector('meta[name=release]')?.content));
    const cdp = engine === 'chromium' ? await page.context().newCDPSession(page) : null;
    await exercise(page, cdp, run, cycles);
  } catch (error) {
    // No stack, raw URL, filesystem path, player data or console messages in the report.
    run.issues.push(error.name === 'TimeoutError' ? 'timeout' : 'incomplete');
  } finally {
    await browser?.close();
  }
  if (run.issues.length) process.exitCode = 1;
  return run;
}

async function main() {
  const {values} = parseArgs({options: {base: {type:'string'}, after: {type:'string'},
    engine: {type:'string', default:'chromium'}, short: {type:'boolean'}, long: {type:'boolean'}, help: {type:'boolean'}}});
  if (values.help) return console.log(usage);
  if ((values.short && values.long) || !['chromium','webkit','both'].includes(values.engine)) throw Error('Usage');
  const targets = {base: target(values.base ?? root)};
  if (values.after !== undefined) targets.after = target(values.after);
  const engines = values.engine === 'both' ? ['chromium','webkit'] : [values.engine];
  const pw = browserRequire('playwright');
  const report = {schema: 1, cycles: values.long ? 8 : 1, settings, logicalCpus: os.cpus().length, node: process.version,
    playwright: browserRequire('playwright/package.json').version, os: process.platform, arch: process.arch, runs: []};
  for (const engine of engines) {
    for (const [label,url] of Object.entries(targets)) report.runs.push(await profile(pw, engine, label, url, report.cycles));
  }
  console.log(JSON.stringify(report, null, 2));
}
main().catch(error => {
  console.log(JSON.stringify({error: error.code === 'MODULE_NOT_FOUND' ? 'Playwright unavailable' : 'Check arguments or environment', usage}));
  process.exitCode = 1;
});
