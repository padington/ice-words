// Profile the local regression suite, not the separate release gate. See wiki/release.md.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {tmpdir, loadavg} = require('node:os');
const {execFileSync, spawn} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '..');
const tests = path.join(root, 'tests/browser');

// Expect the exact marker emitted by stage.cjs on both entry points.
function revision(site) {
  function marker(file) {
    const html = fs.readFileSync(path.join(site, file), 'utf8');
    const tags = html.match(/<meta\b[^>]*\bname=["']release["'][^>]*>/gi) || [];
    const sha = tags.length === 1 && /^<meta name="release" content="([0-9a-f]{40})">$/.exec(tags[0])?.[1];
    if (!sha) throw Error(`Invalid release marker in ${file}`);
    return sha;
  }
  const sha = marker('index.html');
  if (marker('animations.html') !== sha) throw Error('Mismatched site revisions');
  return sha;
}

function source(sha, names) {
  if (!fs.existsSync(path.join(root, '.git'))) return null; // diagnostic snapshot, not a release
  const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();
  if (git('rev-parse', 'HEAD') !== sha || git('status', '--porcelain')) {
    throw Error('Expected a clean worktree matching the current staged site');
  }
  const tracked = git('ls-tree', '--name-only', 'HEAD:tests/browser').split('\n')
    .filter(file => file.endsWith('.cjs')).sort().map(file => file.slice(0, -4));
  if (JSON.stringify(tracked) !== JSON.stringify(names)) throw Error('Unexpected browser test list');
  return sha;
}

function run(name, args, log, env) {
  return new Promise((resolve, reject) => {
    const fd = fs.openSync(log, 'wx');
    let child;
    try {
      child = spawn(process.execPath, [path.join(tests, name + '.cjs'), ...args],
        {cwd: root, env, stdio: ['ignore', fd, fd]});
    } finally { fs.closeSync(fd); }
    let timedOut = false;
    const deadline = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, 370000);
    child.once('error', reject);
    child.once('close', (code, signal) => {
      clearTimeout(deadline);
      resolve({code, signal, timedOut});
    });
  });
}

async function main([before, current, count, ...extra]) {
  if (!before || !current || !/^[1-4]$/.test(count) || extra.length) {
    throw Error('Usage: node tools/browser-suite.cjs <previous-site> <current-site> <workers:1..4>');
  }
  const workers = Number(count), previousSha = revision(before), sha = revision(current);
  if (previousSha === sha) throw Error('Two distinct staged versions required for upgrade and rollback');
  if (!fs.statSync(path.join(root, 'season.local.html')).size) throw Error('Run node tools/season.cjs first');
  const gate = 'visual-gate';
  const names = fs.readdirSync(tests).filter(f => f.endsWith('.cjs')).sort().map(f => f.slice(0, -4));
  const runnerSha = source(sha, names);
  if (!runnerSha) console.error('No Git revision: diagnostic snapshot only');
  const planned = names.filter(name => name !== gate);
  const dir = fs.mkdtempSync(path.join(tmpdir(), 'ice-browser-'));
  const file = path.join(dir, 'summary.json');
  const url = site => pathToFileURL(path.resolve(site, 'index.html')).href;
  const args = new Map([
    ['club-upgrade', [url(before), url(current)]],
    ['depth-acceptance', [path.resolve(current)]],
    ['practice-puck', ['--depth']],
    ['puck-lab', ['--all']],
    ['visor-preview', [path.join(dir, 'visor')]]
  ]);
  for (const name of [gate, ...args.keys()]) if (!names.includes(name)) throw Error(`Missing scenario: ${name}`);
  fs.mkdirSync(path.join(dir, 'visor'));
  const report = {workers, previousSha, sha, runnerSha, started: new Date().toISOString(), load: loadavg(),
    planned, results: [], ok: false};
  const save = () => fs.writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
  console.log(file);
  save();
  const epoch = performance.now(), elapsed = () => Math.round(performance.now() - epoch);
  let next = 0;
  async function lane(worker) {
    while (next < planned.length) {
      const name = planned[next++], start = elapsed();
      const env = {...process.env};
      if (name === 'depth-acceptance') {
        env.ICE_QA_SHA = sha;
        env.ICE_DEPTH_DIR = path.join(dir, 'depth');
      }
      const log = path.join(dir, name + '.log');
      const outcome = await run(name, args.get(name) || [], log, env)
        .catch(error => ({code: null, signal: null, error: error.message}));
      const end = elapsed();
      report.results.push({name, worker, start, end, ...outcome});
      save();
      console.error(outcome.code === 0 && !outcome.timedOut ? 'PASS' : 'FAIL', name, `${end - start} ms`);
    }
  }
  await Promise.all(Array.from({length: workers}, (_, i) => lane(i)));
  report.ms = elapsed();
  report.finalLoad = loadavg();
  try {
    if (revision(before) !== previousSha || revision(current) !== sha || source(sha, names) !== runnerSha) {
      throw Error('Version changed during profiling');
    }
    report.ok = report.results.length === planned.length && report.results.every(r => r.code === 0 && !r.signal && !r.timedOut);
  } catch (error) { report.error = error.message; }
  save();
  console.error(`Browser profiles: ${planned.length} in ${report.ms} ms; run tools/accept-site.cjs separately`);
  if (!report.ok) process.exitCode = 1;
}
main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
