# Игровая оболочка

`navigation/plaza.js` открывает площадь. `scenes/coach.js` создаёт разметку тренера. `session/arena.js` связывает ввод, контроллеры и хранилище, `session/play-sequence.js` задаёт порядок показа хода. Это ещё не изолированный движок сессий.

Проверка из корня: `node --test tests/play-sequence.cjs`. Порядок загрузки задаёт [главная страница](../index.html), публичные файлы перечислены в [сборке](../.github/scripts/stage.cjs). См. [архитектуру](../wiki/architecture.md).
