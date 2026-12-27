const labels = {game:'Геймплей', art:'Графика', english:'Английский', ui:'Интерфейс', fix:'Исправления', infra:'Инфраструктура', docs:'Документация'};
function parse(title) {
  const m = /^([a-z]+)\(([a-z0-9][a-z0-9-]*)\): (\S.*)$/.exec(title);
  return m && Object.hasOwn(labels, m[1]) ? {category:labels[m[1]], agent:m[2], text:m[3]} : null;
}
function display(title) {
  const item = parse(title);
  return item ? `${item.category} · ${item.agent} — ${item.text}` : title;
}
module.exports = {parse, display};
