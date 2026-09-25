# CTO Challenge — итоговая защита

## Формат
2–3 часа подготовка + 30–45 минут защита.

## Базовая система
10 пользователей, Telegram, Gmail, Google Calendar, PostgreSQL, RAG, OpenAI + Ollama fallback, VPS, Docker Compose.

## Раунд 1 — Масштаб
Пользователей стало 500. Определить bottlenecks, scaling, queue, Redis, rate limits, SLO changes.

## Раунд 2 — Privacy
20% документов нельзя отправлять во внешние LLM. Добавить classification, routing, local-only path, audit, policy enforcement.

## Раунд 3 — Availability
Cloud LLM недоступна 10–20 минут. Спроектировать fallback, circuit breaker, timeout/retry, observability и оценить качество деградации.

## Раунд 4 — Cost
AI-бюджет сократить на 50%. Предложить минимум 5 мер и последствия.

## Раунд 5 — Security
RAG содержит документы разных пользователей. Исключить cross-user retrieval: metadata, filtering, authorization, tests, audit.

## Раунд 6 — Reliability
PostgreSQL недоступен 15 минут. Что продолжает работать, что блокируется, что в queue, где false success недопустим, RTO/RPO, recovery.

## Защищаемые артефакты
Business requirements, NFR, C1/C2/C3, Data, LLM, RAG, Agent, Security, Evaluation, Observability, FinOps, Failure Matrix, 5–10 ADR.

## Оценка
| Раздел | Баллы |
|---|---:|
| Requirements | 10 |
| Architecture | 15 |
| Trade-offs | 15 |
| Security | 10 |
| Evaluation | 10 |
| Reliability | 15 |
| Observability | 10 |
| FinOps | 10 |
| Defense | 5 |

Проходной уровень: **80/100**.

## Критические ошибки
- side effects без authorization/policy;
- отсутствие data isolation;
- отсутствие structured output validation;
- бесконечные retries;
- отсутствие DB failure strategy;
- false success;
- multi-agent без обоснования.
