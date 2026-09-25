# LEARNING PLAN — AI Architect, 8 недель

## Цель

Перейти от уровня «умею собирать AI-приложения» к уровню «умею проектировать AI-систему, обосновывать решения, измерять качество и готовить её к эксплуатации».

## Сквозной проект

### AI-секретарь

Система должна уметь:

- получать сообщения из Telegram;
- анализировать письма;
- извлекать задачи, исполнителей и сроки;
- предлагать создание задач и событий;
- записывать подтверждённые события в календарь;
- отвечать по базе знаний;
- использовать cloud и local LLM;
- переживать частичные сбои;
- вести логи, метрики и трассировку;
- контролировать стоимость;
- не выполнять опасные действия без проверки политик/подтверждения.

## Архитектурная эволюция

```text
Week 1: Requirements + NFR + Risks
Week 2: C4 + API + Data
Week 3: LLM Gateway + Structured Output
Week 4: RAG + Memory
Week 5: Agents + Tools + MCP + Multi-Agent
Week 6: Evaluation + Security
Week 7: Production + Observability + FinOps
Week 8: Reliability + Failover + CTO Challenge
```

## Ритм недели

| Блок | Время |
|---|---:|
| Теория | 3–4 ч |
| Официальные примеры | 2 ч |
| Практика | 5–7 ч |
| Контроль | 1 ч |
| Architecture review | 1 ч |

## Неделя 1 — Требования и архитектурное мышление

**Цель:** научиться переводить бизнес-запрос в измеримые требования.

Изучить: Business Requirement, Functional Requirement, NFR, Constraints, SLI/SLO/SLA, Risks, PoC/MVP/Production, trade-offs.

Артефакты: `PRD.md`, `REQUIREMENTS.md`, `NFR.md`, `RISKS.md`, `ROADMAP.md`, C1 Context Diagram.

## Неделя 2 — System Design, C4, API, Data

**Цель:** превращать требования в структуру системы.

Изучить: C4, sequence diagrams, REST, OpenAPI, webhooks, sync/async, PostgreSQL, Redis, queues, ADR.

Артефакты: C2, C3, sequence diagrams, `openapi.yaml`, схема БД, минимум 3 ADR.

## Неделя 3 — LLM Architecture

**Цель:** отделить LLM от бизнес-логики.

Изучить: context window, tokens, structured output, tool calling, retries, timeouts, rate limits, caching, model routing, fallback.

Артефакт: LLM Gateway с минимум двумя провайдерами.

## Неделя 4 — RAG и Memory

Изучить: embeddings, chunking, vector search, metadata filtering, hybrid retrieval, reranking, memory vs context vs knowledge base, pgvector.

Артефакты: ingestion pipeline, retrieval pipeline, тестовый корпус, 30 вопросов, метрики retrieval/faithfulness.

## Неделя 5 — Agents, Tools, MCP, Multi-Agent

Изучить: agent loop, ReAct, Plan-and-Execute, tool calling, permissions, MCP, Supervisor, Router, Planner/Executor, shared state.

Ключевая практика: сравнить один агент с 4 tools и multi-agent вариант.

## Неделя 6 — Evaluation и Security

Изучить: Golden Dataset, offline eval, RAG eval, agent eval, regression testing, LLM-as-a-Judge, human eval, prompt injection, indirect injection, excessive agency, PII, output validation.

Артефакты: минимум 100 Golden cases, eval pipeline, 10 security attacks, security policy.

## Неделя 7 — Production, Observability, FinOps

Изучить: Docker, Docker Compose, CI, OpenTelemetry, logs/metrics/traces, Prometheus/Grafana, tokens/cost tracing, cost per successful task.

Артефакты: `docker-compose.yml`, telemetry, dashboard, cost report, ADR по routing моделей.

## Неделя 8 — Reliability и CTO Challenge

Изучить: timeout, retry, exponential backoff, circuit breaker, bulkhead, queue, DLQ, graceful degradation, backup, RPO/RTO, fallback.

Практика: failure tests + итоговая архитектурная защита.

## Итоговая шкала

| Компонент | Вес |
|---|---:|
| Требования/NFR | 10% |
| System Design | 15% |
| LLM Architecture | 10% |
| RAG/Memory | 10% |
| Agents/MCP | 15% |
| Eval/Security | 15% |
| Production/Observability/Cost | 10% |
| Reliability/CTO Challenge | 15% |

Проходной результат: **80%**.
