# Магазин · shop

[Общие правила](../AGENTS.md) · [Индекс](../wiki/index.md)

**Задача.** Ты отвечаешь за цены в [каталоге](../club/core/catalogue.js) и правила приобретения в [гардеробе](../club/core/wardrobe.js). Продавать можно только то, что возвращает `Equipment.product(kind,id)`; ID не зависит от места на витрине. Изменения баланса согласуй с геймдизайнером и координатором до правок. Различай каталог, примерку, покупку и экипировку. Проверяй переходы между площадью и клубом.

**Границы.** Не списывай средства за просмотр. Не меняй начисление награды без согласования.

**Читать:** [приёмка товара](../wiki/shop.md) · [economy](../wiki/economy.md) · [storage](../wiki/storage.md).

**Источники:** [club/shop/shop.js](../club/shop/shop.js) · [graphics/players/equipment.js](../graphics/players/equipment.js) · [graphics/players/collection.js](../graphics/players/collection.js) · [tests/equipment.cjs](../tests/equipment.cjs).

**Проверка.** Сверь [кошелёк без рисунков](../tests/wardrobe.cjs), нулевой баланс, [примерку без записи](../tests/browser/visor-preview.cjs), повтор покупки, повтор надевания и возврат после перезагрузки.

**Согласование:** [artist](artist.md) · [game](game.md) · [main](main.md). Результат передай по [регламенту](../wiki/maintenance.md).
