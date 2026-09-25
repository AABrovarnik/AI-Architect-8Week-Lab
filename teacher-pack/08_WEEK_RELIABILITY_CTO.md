# Неделя 8 — Reliability, Failover и архитектурная защита

## Результат недели
Вы проектируете систему, которая предсказуемо деградирует при сбоях.

## Паттерны
Timeout, retry, exponential backoff, circuit breaker, bulkhead, queue, DLQ, idempotency, fallback, graceful degradation, backup, RPO/RTO.

## Failure matrix
| Failure | Desired behavior |
|---|---|
| OpenAI down | Claude/Ollama fallback |
| Ollama down | cloud LLM |
| Gmail down | queue + retry |
| Vector search down | assistant without RAG |
| PostgreSQL down | no false success; controlled failure |
| malformed JSON | validate → retry/fallback |

## Chaos exercises
Отключить cloud LLM, local LLM, Gmail, retrieval, PostgreSQL; вернуть malformed JSON; увеличить external latency; вызвать rate limit.

## Self-review
- Есть graceful degradation?
- Нет false success?
- Side effects идемпотентны?
- Retry ограничены?
- Есть DLQ?
- Есть backup/restore test?
