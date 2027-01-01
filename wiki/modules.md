# Память семи игровых модулей

[Индекс](index.md) · [Как обновлять](maintenance.md#память-модулей) · [Точная карта путей](../tools/module-memory.cjs)

После [#230](https://github.com/padington/ice-words/issues/230) клиентские скрипты и стили собраны в семи каталогах. Страницы входа остались в корне. Карта учитывает также прежние пути для сравнения версий.

| Модуль | Инструкции | Примеры путей от корня |
|---|---|---|
| [Вход и игровая сессия](../app/wiki/index.md) | [app](../app/AGENTS.md) | app/session/arena.js, app/navigation/plaza.js, app/scenes/coach.js, index.html |
| [Сезон и встречи](../championship/wiki/index.md) | [championship](../championship/AGENTS.md) | championship/cup/cup.js, championship/career/career.js, championship/league/league.js, season.html |
| [Клуб, инвентарь и сохранения](../club/wiki/index.md) | [club](../club/AGENTS.md) | reset.html |
| [Отрисовка и мастерские](../graphics/wiki/index.md) | [graphics](../graphics/AGENTS.md) | graphics/rink/visuals.js, graphics/players/equipment.js, graphics/rink/arena.css, мастерские |
| [Хоккей и движение](../hockey/wiki/index.md) | [hockey](../hockey/AGENTS.md) | hockey/match/hok-*, hockey/modes/attack.js, hockey/modes/defense.js, hockey/scoring/scoring.js |
| [Общие элементы интерфейса](../shared/wiki/index.md) | [shared](../shared/AGENTS.md) | shared/ui/layout.css, shared/ui/rewards.js, shared/ui/split-flap.js |
| [Английский и упражнения](../training/wiki/index.md) | [training](../training/AGENTS.md) | training/vocabulary/topics.js, training/vocabulary/pictures.js, courses/ |

В локальном индексе — границы, мотив решения, известная ошибка и способ проверки. Подробный общий контракт остаётся в профильной статье. Если разбор разрастается, вынеси его в отдельную статью рядом и свяжи с индексом. Не копируй справочник целиком. Для инструментов сборки и работы команды по-прежнему действуют общие страницы Wiki.
