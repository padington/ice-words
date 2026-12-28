const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const markdown = dir => fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.md')).sort();

// Intentionally narrow YAML subset: reject rather than silently skip unknown entries.
function roles(input) {
  const lines = input.split(/\r?\n/).filter(line => line.trim() && !line.startsWith('#'));
  assert.equal(lines.shift(), 'roles:');
  assert.ok(lines.length > 0 && lines.length % 3 === 0, 'expected complete role records');
  const ids = new Set();
  for (let i = 0; i < lines.length; i += 3) {
    const id = /^  - id: ([a-z][a-z0-9-]*)$/.exec(lines[i])?.[1];
    assert.ok(id, `bad role: ${lines[i]}`);
    assert.ok(!ids.has(id), `duplicate role: ${id}`);
    ids.add(id);
    assert.match(lines[i+1], /^    evidence: (git|history|defined)$/);
    assert.equal(lines[i+2], `    card: ${id}.md`);
  }
  return [...ids];
}

function checkLinks(file, text) {
  for (const [,href] of text.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^https?:\/\//.test(href)) continue;
    const target = path.resolve(root, path.dirname(file), href.split('#')[0]);
    assert.ok(target.startsWith(root + path.sep) && fs.existsSync(target), `${file}: broken link ${href}`);
  }
}

test('role registry, cards and wiki index agree', () => {
  const ids = roles(read('agents/registry.yaml'));
  for (const required of ['main','knowledge','release']) assert.ok(ids.includes(required), required);
  assert.deepEqual(ids.map(id => id + '.md').sort(), markdown('agents'));
  const index = read('wiki/index.md');
  for (const dir of ['agents','wiki']) for (const name of markdown(dir)) {
    const file = `${dir}/${name}`;
    if (file === 'wiki/index.md') continue;
    assert.ok(index.includes(`(${dir === 'agents' ? '../agents/' : ''}${name})`), `not indexed: ${file}`);
    if (dir === 'agents') {
      const card = read(file);
      assert.ok(card.split('\n')[0].endsWith(` · ${name.slice(0,-3)}`), file);
      for (const label of ['Задача','Границы','Источники','Проверка','Согласование']) assert.ok(card.includes(`**${label}`), `${file}: ${label}`);
    } else assert.ok(read(file).includes('(index.md)'), `no way back: ${file}`);
  }
});

test('local inline links point to project files', () => {
  const files = ['AGENTS.md', ...['agents','wiki'].flatMap(dir => markdown(dir).map(name => `${dir}/${name}`))];
  for (const file of files) checkLinks(file, read(file));
});

test('broken links, path escapes, duplicate roles and truncated records fail', () => {
  for (const link of ['missing-article.md', '../../outside']) assert.throws(() => checkLinks('wiki/index.md', `[test](${link})`), /broken link/);
  const entry = '\n  - id: main\n    evidence: git\n    card: main.md';
  assert.throws(() => roles('roles:' + entry + entry), /duplicate role/);
  assert.throws(() => roles('roles:\n  - id: main'), /complete role/);
});
