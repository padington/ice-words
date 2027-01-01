# Сезон и встречи · championship

[Карта модулей](../../wiki/modules.md) · [Инструкции](../AGENTS.md) · [Профиль роли](../../agents/cup.md)

## Границы

championship/career/career.js и championship/career/coach-period.js ведут учебный маршрут. championship/cup/cup.js управляет товарищеской встречей; не смешивай их сохранения.

## Требование и решение

Проверяй выбор темы и состав каждого периода отдельно от общего счёта. Новая встреча получает готовые упражнения по периодам, а не голые индексы слов: иначе теряется выбранная тема.

## Грабли

Не пересобирай начатую встречу по новой колоде. Старому снимку нужен прежний способ завершения.

## Проверка

Сравни новую игру с продолжением старой. Дойди до конца периода, затем проверь реванш.

[Сценарий браузера](../../tests/browser/cup-friendly.cjs) — из корня: `node tests/browser/cup-friendly.cjs` (Playwright). Наблюдения выше дополнительно проверь вручную.

Источники и общие контракты: [gameplay](../../wiki/gameplay.md) · [education](../../wiki/education.md) · [storage](../../wiki/storage.md) · [championship-learning](../../wiki/championship-learning.md) · [architecture](../../wiki/architecture.md).

Пример в истории Git: `10b2d0b` — повторы заданий в матчах.

Закрытая задача [№ 118](https://github.com/padington/ice-words/issues/118) — результат матча отдельно от таймеров.
