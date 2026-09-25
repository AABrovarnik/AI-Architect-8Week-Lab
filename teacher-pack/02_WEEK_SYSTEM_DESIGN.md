# Неделя 2 — System Design, C4, API и данные

## Результат недели
Вы умеете показать систему на уровнях C1/C2/C3 и связать диаграммы с API и моделью данных.

## C4
- C1 — контекст.
- C2 — контейнеры.
- C3 — компоненты.
- C4 Code — только если действительно нужен.

## Базовая схема
```text
Telegram → OpenClaw → FastAPI
                    ├─ Task Service
                    ├─ AI Service
                    ├─ Integration Service
                    └─ Auth/Policy
                         ↓
              PostgreSQL / Redis / pgvector
```

## Sync vs Async
Sync — короткие операции с немедленным ответом. Async — долгие/нестабильные операции, retry, queue, background work.

## Практика
Создать C1, C2, C3 одного сервиса, 2 sequence diagrams, `openapi.yaml`, ER-модель, 3 ADR.

### API минимум
```text
POST /tasks
GET  /tasks
POST /messages
POST /webhooks/telegram
POST /integrations/email/process
GET  /health
```

## Self-review
- Стрелки подписаны?
- У контейнеров есть responsibility?
- Есть trust boundaries?
- Side effects идемпотентны?
