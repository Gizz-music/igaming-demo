# igaming-demo

Портфолио-демо iGaming-платформы на play money: React, NestJS, PostgreSQL.

Это учебный проект без реальных ставок и платежей. Возрастное ограничение 18+.

## Стек

- `web` — React + Vite
- `api` — NestJS, TypeORM, `@nestjs/outbox`
- PostgreSQL 16 — Docker Compose

## Запуск окружения

Нужны Node.js 24+, Docker Desktop и копия env-файла:

```bash
copy .env.example .env
copy .env.example api\.env
copy .env.example web\.env
```

Поднять базу, зависимости и сервисы:

```bash
npm run db:up
npm run install:all
npm run db:migrate
npm run dev:api
npm run dev:web
```

- API: http://localhost:3000
- Health: http://localhost:3000/health
- Демо-вход: `POST /auth/demo` создаёт аккаунт и возвращает `token` вместе с `userId`, `displayName`, `walletId` и `balance`
- Защищённые методы (`GET /auth/me`, кошелёк и игры) ждут заголовок `Authorization: Bearer <token>`
- Консультант: `POST /consultant/ask` работает без сессии
- Кошелёк: `GET /wallet/balance`, `POST /wallet/topup`, `GET /wallet/history`
- Блэкджек: `GET /blackjack/round`, `POST /blackjack/round`, `POST /blackjack/hit`, `POST /blackjack/stand`, `POST /blackjack/double`, `POST /blackjack/split`
- Слоты: `GET /slots/spin`, `POST /slots/spin`
- Рулетка: `GET /roulette/spin`, `POST /roulette/spin`
- Мутирующие игровые запросы (`POST` блэкджека, `POST /slots/spin` и `POST /roulette/spin`) требуют заголовок `Idempotency-Key`. Без него API отвечает `400` и `{ "code": "IDEMPOTENCY_KEY_REQUIRED", "message": "..." }`
- Web: http://localhost:5173 — лобби `/`, блэкджек `/blackjack`, слоты `/slots`, рулетка `/roulette`. Неизвестный путь ведёт на `/`

Остановить Postgres: `npm run db:down`.

## CI

На push в `main` и на pull request GitHub Actions прогоняет те же проверки, что и локально:

- `web`: `npm ci`, lint, production-сборка;
- `api`: `npm ci`, lint без автоправок, unit-тесты, сборка, миграции и e2e на PostgreSQL 16.

Локально lint API без `--fix`: `npm run lint:ci --prefix api`.
