const {display} = require('./subject.cjs');
// From the repository root: node .github/scripts/changelog.cjs
// Needs GitHub CLI with read access to deployments, and full main history.
const {execFileSync} = require('node:child_process');
const {writeFileSync, renameSync, appendFileSync} = require('node:fs');
const repo = 'padington/ice-words';
const base = `https://github.com/${repo}`;
function run(command, ...args) {
  return execFileSync(command, args, {encoding:'utf8', maxBuffer: 32*1024*1024, timeout:60000}).trim();
}
function api(path) {
  return JSON.parse(run('gh','api','--paginate','--slurp',`repos/${repo}/${path}`)).flat();
}
const releases = [];
for (const deployment of api('deployments?environment=github-pages&per_page=100')) {
  // Old deployments become inactive. Preserve the time they first went live.
  const status = api(`deployments/${deployment.id}/statuses?per_page=100`)
    .reverse().find(s => s.state === 'success');
  if (status) releases.push({sha:deployment.sha, time:status.created_at, log:status.log_url, id:deployment.id});
}
if (!releases.length) throw Error('No successful Pages deployments found');
releases.sort((a,b) => a.time.localeCompare(b.time) || a.id-b.id);
function describe(sha, prev) {
  if (prev === sha) return 'Повторная выкладка той же версии';
  if (prev && run('git','merge-base',prev,sha) !== prev) {
    return `Смена версии вне прямой истории: [сравнение](${base}/compare/${prev}...${sha})`;
  }
  const range = prev ? `${prev}..${sha}` : sha;
  return run('git','log','--reverse','--no-merges','--format=%s',range).split('\n')
    .map(display).map(title => title.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/[\\|`*_\[\]@]/g,'\\$&')).join('<br>') || 'Слияние веток';
}
const date = new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'medium'});
const rows = releases.map(({sha,time,log,id},i) => {
  const evidence = log?.startsWith(`${base}/actions/runs/`) ? log : `https://api.github.com/repos/${repo}/deployments/${id}/statuses`;
  return `| [${date.format(new Date(time))}](${evidence}) | [${sha.slice(0,7)}](${base}/commit/${sha}) | ${describe(sha,releases[i-1]?.sha)} |`;
}).reverse();
const markdown = `# Север — история выкладок\n\n[Играть](https://padington.github.io/ice-words/) · [Все выкладки](${base}/deployments/github-pages)\n\nВремя — первый статус success в GitHub Pages, по Москве (UTC+3). Дата ведёт к сборке, версия — к коммиту. Изменения взяты из заголовков коммитов между успешными выкладками.\n\n| Когда, МСК | Версия | Что изменилось |\n|---|---|---|\n${rows.join('\n')}\n`;
writeFileSync('CHANGELOG.md.tmp',markdown);
renameSync('CHANGELOG.md.tmp','CHANGELOG.md');
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
console.log(`${rows.length} successful deployments, latest ${releases.at(-1).sha.slice(0,7)}`);
