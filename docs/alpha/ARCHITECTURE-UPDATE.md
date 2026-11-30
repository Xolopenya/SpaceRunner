# Обновление архитектуры

Каноническая схема остаётся в Mermaid в каталоге практики №2. README ведёт на ту же страницу архитектуры, а она показывает SVG и даёт доступ к исходнику. [ARCHITECTURE.mmd](../assignment-002/ARCHITECTURE.mmd) · [ARCHITECTURE.svg](../assignment-002/ARCHITECTURE.svg) · [Описание](../assignment-002/ARCHITECTURE.md)

| Связь на схеме | Сверка с кодом |
| --- | --- |
| Запуск создаёт модель и Game, а ввод покадрово подаётся на фиксированный шаг | main.ts создаёт IntegratedModel и Game. GameLoop сначала вызывает update с CONFIG.step, затем render с реальным интервалом. [main.ts](../../src/main.ts) · [Game](../../src/game.ts) · [GameLoop](../../src/game-loop.ts) |
| Длительность меняет макросектор, директор продолжает короткие циклы | IntegratedModel передаёт настройки сектора в источник поля. Mixed Flow запрашивает решение DifficultyDirector с настройками сектора. [Модель](../../src/integrated/model.ts) · [Секторы](../../src/integrated/progression.ts) · [Mixed Flow](../../src/experiments/mixed-flow/source.ts) |
| Планировщик и полёт используют одну геометрию | RuntimeObstacleField допускает публикацию по проверенному свидетельству. Прогноз, составной коллайдер и фактическое столкновение связаны через integrated/collision.ts. [Поле](../../src/debug/runtime-field.ts) · [Столкновения](../../src/integrated/collision.ts) |
| Первый полёт использует настоящий источник поля | withOpening оборачивает источник, а OnboardingProgress решает, применять ли обучающие встречи в текущем вылете. [Обучение](../../src/onboarding.ts) |
| Ангар использует сцену полёта | World создаёт ShipShowcase со своей сценой. Hangar меняет модель на подиуме, FleetStorage сохраняет выбор, покупки и резерв. [World](../../src/world.ts) · [Ангар](../../src/fleet/hangar.ts) · [Хранилище флота](../../src/fleet/storage.ts) |
| Эффекты и телеметрия читают подтверждённые события | FeedbackOrchestrator и dev-observer подписаны на GameEvents. Game и FleetStorage подключают наблюдение состоявшихся действий. [События](../../src/events/game-events.ts) · [Отклик](../../src/feedback/orchestrator.ts) · [Телеметрия](../../src/telemetry/observe.ts) |
| Производственная ветка собирает только игровой код | Динамический импорт телеметрии защищён import.meta.env.DEV. GitHub Actions запускает прежний аудит и добавляет release.json после Vite build. [Запуск](../../src/main.ts) · [Workflow](../../.github/workflows/deploy.yml) · [Метаданные](../../scripts/release-metadata.mjs) |

Схема показывает связи подсистем и владельцев состояния. Внутренний порядок fixed-step, рекурсивные проверки планировщика и аудиомаршрутизация описаны в исходниках. Служебные пути debug и experiments включают как используемые игрой классы, так и отдельные прототипы. Подпункт dev на схеме относится к диагностике с явным флагом.

SVG генерируется Mermaid CLI 11.12.0 из ARCHITECTURE.mmd с нейтральной темой, линейными рёбрами и текстовыми SVG-подписями. При обновлении исходника перегенерируйте SVG, чтобы справка оставалась синхронной.
