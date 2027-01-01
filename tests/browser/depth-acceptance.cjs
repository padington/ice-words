// node tests/browser/depth-acceptance.cjs [site-directory-or-base-URL]
// Optional: ICE_QA_SHA=<full release> ICE_DEPTH_DIR=<directory for crops and measurements>.
// Disposable profiles only. No synthetic puck positions: words start the play, the
// workshop replays the same ticket, and the two-net workshop has its own scrubber.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium, webkit} = require('playwright');

const root = process.argv[2] || path.resolve(__dirname, '../..');
const base = /^(https?|file):/.test(root) ? new URL(root) : pathToFileURL(path.resolve(root));
if (base.username || base.password || base.search || base.hash) throw Error('Expected a site directory');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const ticket = {version: 2, seed: 19844, force: -1, last: -1, previous: 0, finisher: 0};
const key = 'test.lesson.depth';
const screen = 'url(#iw-screen)';

// Playwright drives timers and RAF, not the browser's independent Web Animations
// timeline. Pause the actual ice animations at creation and seek on observation.
function setupClock() {
  const animations = new Map(), animate = Element.prototype.animate;
  Element.prototype.animate = function (...args) {
    const a = animate.apply(this, args);
    if (this.closest('#ice')) {
      a.pause();
      animations.set(a, performance.now());
    }
    return a;
  };
  window.seekIce = () => {
    // The same applies to any transition begun by the final keystroke. Otherwise
    // a fast clock would reach the next pass before the previous stride ends.
    for (const a of document.getElementById('ice').getAnimations({subtree: true})) {
      if (a instanceof CSSTransition && !animations.has(a) && a.playState === 'running') {
        a.pause();
        animations.set(a, performance.now());
      }
    }
    for (const [a, start] of animations) {
      const elapsed = performance.now() - start;
      if (a.playState === 'idle') animations.delete(a);
      else if (elapsed >= a.effect.getComputedTiming().endTime) {
        a.finish(); // Let the real finish handlers remove the wake and temporary props.
        animations.delete(a);
      } else a.currentTime = elapsed;
    }
  };
}

function measure() {
  window.seekIce();
  const el = id => document.getElementById(id);
  const ice = el('ice'), figures = el('figures'), plane = el('disk').parentNode;
  const puck = el('dribble'), m = puck.getScreenCTM(), view = ice.getScreenCTM();
  const {x, y, z, phase, layer, full} = PuckEngine.snapshot();
  const projected = visuals.project(x, y, z), drawn = view.inverse().multiply(m);
  const behind = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const keepers = [...figures.children].filter(g => g.querySelector('.iw-mitt'));
  const opacity = g => {
    let alpha = 1;
    for (let n = g; n !== ice; n = n.parentElement) alpha *= Number(getComputedStyle(n).opacity);
    return alpha;
  };
  const lights = [...ice.querySelectorAll('.iw-light')].filter(g => opacity(g) > 0);
  const result = {x, y, z, phase, layer, behind: behind(plane, figures), mask: plane.getAttribute('mask'),
    px: drawn.e, py: drawn.f, drift: Math.hypot(drawn.e - projected[0], drawn.f - projected[1]),
    skin: el('puckSkin').getAttribute('href'), keepers: keepers.map(opacity), full: !!full,
    lights: lights.length, homeLights: lights.filter(g => g.closest('#homeGoal') && opacity(g) === 1).length,
    score: el('cupScore')?.textContent, banner: el('banner').textContent, time: performance.now()};
  if (typeof attack !== 'undefined' && attack?.ticket.seed === 19844) {
    const player = number => actors['blue-' + attack.numbers.indexOf(number)];
    const two = player(2), four = player(4);
    const near = two.getCTM().f > four.getCTM().f;
    result.sorted = Math.abs(two.getCTM().f - four.getCTM().f) < .01 || behind(four, two) === near;
    result.opponent = opacity(actors['red-0']);
    const to = attack.turns[step - 1]?.to;
    if (to != null) {
      const g = actors['blue-' + to];
      const gap = node => {
        const t = node.getScreenCTM().inverse().multiply(m);
        return Math.hypot(t.e - 44, t.f - 11);
      };
      result.contact = gap(g);
      result.blade = gap(g.querySelector('.iw-blade'));
      const stack = document.elementsFromPoint(m.e, m.f);
      const body = stack.findIndex(n => two.contains(n) && n.closest('.iw-core,.iw-shaft,.iw-legs,.iw-foot,.iw-lead'));
      const disk = stack.findIndex(n => puck.contains(n) && n.localName === 'use');
      if (body >= 0 && disk >= 0) result.crossing = disk > body ? 'behind' : 'above';
    }
  }
  return result;
}

async function run(browser, width, rate, skin) {
  const name = `${browser.browserType().name()}-${width}-${rate}-${skin < 0 ? 'plain' : 'target'}`;
  const out = process.env.ICE_DEPTH_DIR && path.resolve(process.env.ICE_DEPTH_DIR, name);
  if (out) fs.mkdirSync(out, {recursive: true});
  const page = await browser.newPage({hasTouch: true, viewport: {width, height: width === 768 ? 1024 : 768},
    deviceScaleFactor: 2, reducedMotion: 'no-preference'});
  const errors = [], report = {};
  page.on('pageerror', e => errors.push(e.message));
  const go = async file => {
    await page.goto(new URL(file, base).href);
    const sha = await page.evaluate(() => document.querySelector('meta[name=release]')?.content || null);
    if (process.env.ICE_QA_SHA) assert.equal(sha, process.env.ICE_QA_SHA);
    if ('release' in report) assert.equal(sha, report.release);
    report.release = sha;
    await page.addStyleTag({content: '#ice #figures *, #ice #dribble * {pointer-events:visiblePainted!important}'});
  };
  const frame = async (label, area) => {
    const r = report[label] = await page.evaluate(measure);
    if (out && area) {
      const clip = await page.evaluate(([x, y, w, h]) => {
        const m = document.getElementById('ice').getScreenCTM();
        return {x: m.e + x*m.a, y: m.f + y*m.d, width: w*m.a, height: h*m.d};
      }, area);
      await page.screenshot({path: path.join(out, label + '.png'), clip});
    }
    assert.equal(r.skin, skin < 0 ? '#plainPuck' : '#rinkPuck4', label);
    assert.deepEqual(r.keepers, r.full ? [1, 1] : [1], label + ': opaque keeper');
    assert.notEqual(r.sorted, false, label + ': skate depth');
    assert.ok(r.drift < .1, `${label}: projection drift ${r.drift}`);
    assert.equal(r.behind, r.layer !== 'front', label + ': visible layer');
    if (r.full) assert.equal(r.mask, screen, label + ': mirrored screen');
    return r;
  };
  const centre = [275, 46, 310, 188], right = [560, 30, 240, 190], left = [0, 30, 225, 190];
  const tick = ms => page.clock.runFor(ms);
  // Measure progress relative to the last answer (or workshop cue). RAF boundaries
  // are 16 ms apart on Playwright's clock. Do not hope a screenshot beats a timer.
  const timeline = async () => {
    const start = await page.evaluate(() => performance.now());
    let elapsed = 0;
    return async (ms, snap) => {
      const target = snap ? snap((start + ms) / 16) * 16 - start : ms;
      await tick(target - elapsed);
      elapsed = target;
    };
  };
  const answer = () => page.evaluate(() => {
    if (busy) throw Error('Input is locked');
    for (const c of queue[current][1]) type(c);
    window.seekIce();
  });
  const goal = r => assert.deepEqual([r.phase, r.layer, r.behind, r.mask], ['goal', 'net', true, screen]);
  const save = r => assert.deepEqual([r.phase, r.behind, r.mask, r.lights], ['save', false, r.full ? screen : null, 0]);

  async function sixPasses(workshop) {
    const prefix = workshop ? 'workshop' : 'practice';
    if (workshop) {
      await go('index.html#attack-demo=3');
      // Only fix the random draw; use the workshop's own playback and power.
      await page.evaluate(({ticket, rate}) => {
        const generate = Attack.generate;
        Attack.generate = () => generate(-1, ticket);
        try { $('sceneReplay').click(); } finally { Attack.generate = generate; }
        visuals.setRate(rate);
      }, {ticket, rate});
      await tick(550);
    }
    const route = await page.evaluate(() => attack.carriers.map(i => attack.numbers[i]));
    assert.deepEqual(route, [1, 3, 2, 4, 2, 1, 4]);
    for (let i = 1; i <= 7; i++) {
      // Align practice input with an actual frame. Otherwise the 1× shot can
      // straddle the target by half a frame (13 units on this longer pass).
      if (!workshop) {
        const now = await page.evaluate(() => performance.now());
        await tick((16 - now % 16) % 16);
      }
      const at = await timeline();
      if (!workshop) await answer();
      const [turn, duration, flightMs] = await page.evaluate(() => [step, visuals.motionMs(animationMs), flight]);
      assert.equal(turn, i);
      const label = `${prefix}-${i}`;
      if ([3, 4, 6].includes(i)) {
        const time = u => (95 + flightMs * u) / rate;
        await at(time(.22), Math.round);
        const early = await frame(label + '-before', centre);
        // The larger silhouettes and shifted lanes change the crossing time.
        // Find the painted overlap on the actual pass rather than assuming 65%.
        const crossings=[];
        if(i===6)for(const u of [.28,.34,.4,.46,.52,.58]){
          await at(time(u), Math.round);
          crossings.push((await frame(label+'-'+u)).crossing);
        }
        await at(time(.65), Math.round);
        const mid = await frame(label + '-cross', centre);
        if(i===6){
          crossings.push(mid.crossing);
          for(const u of [.71,.77,.83,.89]){
            await at(time(u), Math.round);
            crossings.push((await frame(label+'-'+u)).crossing);
          }
          assert(!crossings.includes('above')&&crossings.includes('behind'), 'painted #2 covers the puck on the pass to #4');
        }
        await at(time(1) - 16, Math.ceil);
        const last = await frame(label + '-incoming');
        await at(time(1), Math.ceil);
        const caught = await frame(label + '-receive', centre);
        for (const f of [early, mid, last]) assert.equal(f.phase, 'pass', label);
        for (const f of [early, mid, last, caught]) assert.deepEqual([f.mask, f.z, f.layer], [null, 0, 'field'], label);
        assert.ok((mid.x - early.x) * (i === 4 ? 1 : -1) > 0, label + ': direction');
        assert.equal(caught.phase, 'receive');
        assert.ok(Math.hypot(last.px - caught.px, last.py - caught.py) < 12, label + ': jump at catch');
        assert.ok(caught.contact < .1, label + ': contact');
        await at(time(1) + 180 / rate);
        const settled = await frame(label + '-after', centre);
        assert.ok(settled.blade < .1, `${label}: blade gap ${settled.blade}`);
      } else if (i === 7) {
        const [from, to] = await page.evaluate(() => [attack.turns.at(-1).p[0], attack.goal[0]]);
        for (const x of [680, 730]) {
          await at((155 + flightMs * (x - from) / (to - from)) / rate, Math.round);
          const f = await frame(`${prefix}-shot-${x}`, right);
          assert.ok(Math.abs(f.x - x) < 12, `${label}: x=${f.x}, expected near ${x}`);
          assert.deepEqual([f.phase, f.layer, f.mask, f.lights], ['shot', f.x < 730 ? 'field' : 'net', screen, 0]);
        }
        await at(duration + 80 / rate);
        goal(await frame(prefix + '-inside', right));
        if (!workshop) {
          await at(duration + 1050 / rate);
          const party = await frame('practice-party', right);
          goal(party);
          assert.ok(party.opponent < .2, 'huddle is actually visible');
          assert.deepEqual([party.lights, party.banner], [2, 'ГОЛ!']);
        }
        break;
      }
      await at(duration + (workshop ? 60 : 100) / rate);
    }
  }

  async function catalogue() {
    // Standard rehearsal: fixed shot under the near wall, not the generated
    // high shot. The catalogue previews equipment without buying it.
    await go(`animations.html?scene=huddle&speed=${rate}`);
    await page.selectOption('#pucks', String(skin));
    await tick(1850 / rate);
    const party = await frame('catalogue-party', right);
    goal(party);
    assert.deepEqual([party.lights, party.banner], [2, 'ГОЛ!']);
    await page.evaluate(() => document.querySelector('[data-scene=save]').click());
    const reset = await frame('catalogue-reset', right);
    assert.deepEqual([reset.mask, reset.lights], [null, 0]);
    await tick(940 / rate);
    save(await frame('catalogue-save', right));

    // DEF-03 is seekable and, unlike free play, has no rate selector.
    await go('index.html#block-shot');
    for (const outcome of ['goal', 'save']) {
      await page.evaluate(outcome => document.querySelector(`[data-outcome=${outcome}]`).click(), outcome);
      const seek = async (t, label) => {
        await page.locator('#sceneControls + input').fill(String(t));
        return frame('catalogue-left-' + label, left);
      };
      if (outcome === 'goal') {
        assert.ok((await seek(2.95, 'before')).x > 94);
        assert.ok(Math.abs((await seek(3.14, 'line')).x - 70) < 3);
        const hit = await seek(3.6, 'goal');
        goal(hit);
        assert.equal(hit.homeLights, 2);
      } else save(await seek(3.25, 'save'));
    }
  }

  async function lessonPeriod(blocked) {
    // Third answer: shoot right. Fourth: save or concede at the other end.
    await page.evaluate(({ticket, key, blocked}) => {
      localStorage.setItem(key, JSON.stringify({ticket, ids: Array.from({length: 15}, (_, i) => i),
        done: 2, faults: blocked ? [0, 1] : []}));
    }, {ticket: {...ticket, seed: 14}, key, blocked});
    await page.evaluate(require('../helpers/scenario-period.cjs'),key);
    const score = blocked ? '0:0' : '1:0';
    const data = () => page.evaluate(key => [JSON.parse(localStorage.getItem(key)).done, $('cupScore').textContent], key);
    const at = await timeline();
    await answer();
    assert.deepEqual(await data(), [3, '0:0']);
    const impact = (155 + 234) / rate;
    await at(impact - 1);
    assert.deepEqual(await data(), [3, '0:0']);
    await at(impact);
    assert.deepEqual(await data(), [3, score]);
    await at(impact + 350 / rate);
    const shot = await frame(blocked ? 'right-block' : 'right-goal', right);
    if (blocked) save(shot); else goal(shot);
    assert.deepEqual([shot.lights, shot.banner], blocked ? [0, 'ОТБИТО!'] : [2, 'ГОЛ!']);
    await at(impact + 1500 / rate);
    assert.deepEqual(await data(), [3, score]);
    const start = await frame('defence-start-' + blocked, left);
    assert.deepEqual([start.phase, start.lights], ['carry', 0]);
    if (blocked) await page.evaluate(() => $('help').click());
    const defend = await timeline();
    await answer();
    assert.deepEqual(await data(), [4, score]);
    // Defense.finish uses fixed 1050/1900 ms, independent of visuals.setRate.
    if (blocked) {
      await defend(810);
      const before = await frame('left-before', left);
      assert.ok(before.x > 94);
      assert.deepEqual([before.phase, before.layer, before.lights], ['shot', 'field', 0]);
      await defend(960, Math.round);
      const line = await frame('left-line', left);
      assert.ok(Math.abs(line.x - 70) < 4, String(line.x));
      assert.deepEqual([line.phase, line.layer, line.lights], ['shot', 'net', 0]);
      await defend(1100);
      const hit = await frame('left-goal', left);
      goal(hit);
      assert.deepEqual([hit.banner, hit.homeLights, hit.lights, hit.score], ['ГОЛ ВОЛКОВ!', 2, 2, '0:0']);
    } else {
      await defend(990);
      save(await frame('left-save', left));
    }
    await defend(blocked ? 1410 : 2260);
    assert.deepEqual(await data(), [4, blocked ? '0:1' : '1:0']);
    await page.evaluate(() => $('cupExit').click());
    const reset = await frame('exit-' + blocked, right);
    assert.deepEqual([reset.mask, reset.lights, reset.full], [null, 0, false]);
  }

  try {
    const epoch = Date.UTC(2026, 0, 1);
    await page.clock.install({time: epoch});
    await page.clock.pauseAt(epoch + 1000);
    await page.addInitScript(setupClock);
    await go('index.html?play');
    await page.evaluate(({ticket, skin}) => {
      const wallet = skin < 0 ? Equipment.empty() : Equipment.wear(
        Equipment.purchase(Equipment.empty(), 5000, 'pucks', skin), 'pucks', skin, '1');
      const match = {queue: topics[2].items.slice(0, 7), current: 0, step: 0, typed: '',
        misses: [], score: Scoring.create().snapshot(), attack: ticket};
      localStorage.setItem(saveKey, JSON.stringify({mode: 0, topic: 2, stars: 5000, records: {}, best: {},
        wallet, matches: {'0:2': match}}));
    }, {ticket, skin});
    await go('index.html?play');
    await page.evaluate(rate => visuals.setRate(rate), rate);
    await sixPasses(false);
    const club = () => page.evaluate(() => localStorage.getItem(saveKey));
    const saved = await club();
    assert.equal(JSON.parse(saved).records['0:2'], 1);
    await sixPasses(true);
    await catalogue();
    assert.equal(await club(), saved, 'workshop does not score');
    await go('index.html?play');
    await page.evaluate(rate => visuals.setRate(rate), rate);
    const before = await club();
    for (const blocked of [false, true]) await lessonPeriod(blocked);
    assert.equal(await club(), before, 'fixture does not change the club');
    assert.deepEqual(errors, []);
    console.log(name, 'six passes, both nets, goals, saves, reset OK');
  } catch (error) {
    console.error(name, Object.keys(report).at(-1), errors);
    throw error;
  } finally {
    if (out) fs.writeFileSync(path.join(out, 'frames.json'), JSON.stringify(report, null, 2));
    await page.close();
  }
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const width of [768, 1024]) for (const rate of [.5, 1]) for (const skin of [4, -1]) {
        await run(browser, width, rate, skin);
      }
    } finally { await browser.close(); }
  }
})();
