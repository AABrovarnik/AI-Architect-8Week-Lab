# MASTER TEACHER PACK — AI Architect, 8 недель



---

<!-- SOURCE: README.md -->

# AI Architect — Teacher Pack на 8 недель

Практический интенсив по архитектуре AI-систем с упором на проектирование, эксплуатацию, оценку качества и архитектурную защиту решений.

## Формат курса

- Длительность: 8 недель
- Нагрузка: 12–15 часов в неделю
- Общий объём: ориентировочно 100–120 часов
- Соотношение: ~30% теория / ~70% практика
- Сквозной проект: **AI-секретарь / персональный AI-ассистент**
- Основной стек: Telegram + OpenClaw + FastAPI + PostgreSQL + pgvector + Redis + Gmail + Google Calendar + LLM Gateway + Ollama + Docker
- Cloud LLM: OpenAI и/или Anthropic
- Подход: AI пишет значительную часть кода, студент отвечает за постановку задачи, архитектуру, проверку и принятие решений.

## Что входит в пакет

- `LEARNING_PLAN.md` — полный план курса
- `WEEK_01...WEEK_08` — материалы по каждой неделе
- `ASSIGNMENTS.md` — 8 домашних заданий с критериями
- `QUIZ_BANK.md` — 64 контрольных вопроса
- `CTO_CHALLENGE.md` — итоговая архитектурная защита
- `AI_MENTOR_PROMPTS.md` — промпты для Codex/Claude Code
- `RESOURCES.md` — ссылки и литература
- `PROJECT_STRUCTURE.md` — рекомендуемая структура репозитория
- `PROGRESS_TRACKER.md` — трекер прохождения
- `TEACHER_GUIDE.md` — методика проведения и проверки
- `MASTER_TEACHER_PACK.md` — объединённая версия пакета одним файлом

## Основной принцип курса

Тема считается освоенной, если студент способен:

1. объяснить её своими словами;
2. применить к реальной архитектуре;
3. реализовать минимальный работающий вариант;
4. измерить качество/стоимость/надёжность;
5. объяснить альтернативы и архитектурные компромиссы;
6. защитить решение перед «CTO».

## Итоговый результат

К концу курса должен существовать GitHub-репозиторий с:

- архитектурной документацией;
- рабочим MVP;
- LLM Gateway;
- RAG;
- агентами и tools;
- Golden Dataset;
- eval pipeline;
- security-тестами;
- observability;
- fallback/failover;
- ADR;
- итоговой архитектурной защитой.



---

<!-- SOURCE: LEARNING_PLAN.md -->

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



---

<!-- SOURCE: 01_WEEK_REQUIREMENTS.md -->

# Неделя 1 — Требования, NFR и архитектурное мышление

## Результат недели
Вы умеете взять запрос вида «нужен AI-секретарь» и превратить его в измеримый набор требований и рисков.

## Теория

### Типы требований
- **Business Requirement** — зачем проект существует.
- **Functional Requirement** — что система должна делать.
- **NFR** — с каким качеством система должна это делать.
- **Constraint** — ограничение, которое нельзя игнорировать.

Пример:
```text
Business: снизить количество забытых задач.
Functional: извлекать задачи из Telegram и email.
NFR: 95% запросов классификации должны обрабатываться < 5 секунд.
Constraint: часть документов нельзя отправлять в cloud LLM.
```

### SLI / SLO / SLA
- SLI — измеряемый показатель.
- SLO — целевой уровень показателя.
- SLA — внешнее обязательство.

### Trade-offs
Балансировать: cost, latency, quality, privacy, availability, complexity.

## Практика
Создать `PRD.md`, `REQUIREMENTS.md`, `NFR.md`, `RISKS.md`, `ROADMAP.md`.

### Шаблон NFR
| ID | Требование | Метрика | Target | Измерение | Реакция |
|---|---|---|---|---|---|
| NFR-01 | Скорость | p95 latency | <5s | tracing | alert |
| NFR-02 | Сохранность задач | lost tasks | 0 | audit | retry/DLQ |

## Self-review
- Каждое требование проверяемо?
- Есть владелец метрики?
- Есть минимум 5 рисков?
- Различены PoC/MVP/Production?
- Есть privacy и cost constraints?



---

<!-- SOURCE: 02_WEEK_SYSTEM_DESIGN.md -->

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



---

<!-- SOURCE: 03_WEEK_LLM_ARCHITECTURE.md -->

# Неделя 3 — LLM Architecture и Prompt Layer

## Результат недели
LLM становится управляемым архитектурным компонентом.

## Понятия
context window, tokens, structured output, JSON Schema, tool calling, timeout, retry, rate limit, cache, fallback, routing.

## Целевая схема
```text
Business Logic
    ↓
Prompt/Context Builder
    ↓
LLM Gateway
 ┌────┼─────┐
OpenAI Claude Ollama
    ↓
Validator
    ↓
Business Logic
```

## Интерфейс
```python
class LLMProvider:
    def generate(self, ...): ...
    def structured_generate(self, schema, ...): ...
    def tool_call(self, tools, ...): ...
```

## Практика
Создать 20 email-примеров: 5 простых, 5 со скрытым сроком, 5 без задачи, 5 неоднозначных.

## Метрики
valid_json_rate, extraction_accuracy, latency, tokens, cost, fallback_rate.

## Self-review
- Провайдер заменяем?
- Vendor-specific код изолирован?
- JSON валидируется?
- Есть timeout/fallback?
- Логируются model и prompt version?



---

<!-- SOURCE: 04_WEEK_RAG_MEMORY.md -->

# Неделя 4 — RAG и Memory Architecture

## Результат недели
Вы строите простой RAG, измеряете retrieval и отличаете контекст, память и knowledge base.

## Pipeline
```text
Document → Parser → Chunker → Embedding → pgvector
Question → Retriever → Metadata Filter → Reranker? → Context → LLM
```

## Понятия
chunk size, overlap, embeddings, cosine similarity, top-k, metadata, hybrid retrieval, reranking.

## Не смешивать
Prompt Context ≠ Conversation History ≠ Long-Term Memory ≠ Knowledge Base.

## Эксперимент
Сравнить chunk 300/700/1200 и top_k 3/5/10 на 30 вопросах.

## Метрики
retrieval hit rate, answer correctness, faithfulness, latency, cost.

## Self-review
- Видно, какие chunks использованы?
- Есть source ids/citations?
- Система умеет ответить «не знаю»?
- Есть user/tenant filtering?



---

<!-- SOURCE: 05_WEEK_AGENTS_MCP.md -->

# Неделя 5 — Agents, Tools, MCP и Multi-Agent

## Результат недели
Вы строите single-agent loop, tools и аргументированно решаете, нужен ли multi-agent.

## Agent loop
```text
User → Agent → Decision → Tool Call → Observation → Agent
```

## Главное правило
LLM решает, что предложить. Приложение решает, что разрешено выполнить.

## Tools
`search_email()`, `create_task()`, `list_tasks()`, `get_calendar()`, `create_calendar_event()`, `search_documents()`.

## MCP
```text
Host → MCP Client → MCP Server → External resource/tool
```

## Multi-Agent
```text
Supervisor
 ├─ Mail Agent
 ├─ Task Agent
 └─ Calendar Agent
```

## Обязательный эксперимент
Один сценарий: Single Agent + 4 tools versus Supervisor + 3 agents. Сравнить success rate, latency, tokens, tool errors, complexity.

## Self-review
- Multi-agent даёт реальную пользу?
- Можно заменить agent обычным сервисом?
- Есть permission layer?
- Side effects требуют confirmation?
- Trace каждого agent step есть?



---

<!-- SOURCE: 06_WEEK_EVAL_SECURITY.md -->

# Неделя 6 — Evaluation и Security

## Результат недели
Вы доказываете качество системы числами и проверяете её на AI-атаки.

## Evaluation layers
Unit tests → Component eval → End-to-end eval → Regression eval → Human eval.

## Golden Dataset
Минимум 100 случаев: 20 email classification, 20 task extraction, 20 RAG, 20 tool calls, 20 agent workflows.

## Метрики
accuracy, precision/recall, faithfulness, answer relevancy, retrieval hit, tool success, agent success, latency, cost.

## Security
Проверить direct/indirect prompt injection, excessive agency, sensitive data leakage, unsafe tool parameters, malicious documents, improper output handling, cross-user access.

## Граница
```text
Input → Sanitizer → Agent → Policy Engine → Tool → Output Validator
```

## Self-review
- Eval воспроизводим?
- Dataset versioned?
- Security tests автоматизированы?
- Опасные tools deny-by-default?
- Секреты не попадают в prompts/logs?



---

<!-- SOURCE: 07_WEEK_PRODUCTION_OBSERVABILITY.md -->

# Неделя 7 — Production, Observability и FinOps

## Результат недели
Система развёртывается воспроизводимо, наблюдаема и имеет понятную экономику.

## Deployment
```text
GitHub → CI → Docker → docker-compose → VPS Ubuntu
```

## Сервисы
openclaw, api, worker, postgres, redis, ollama, prometheus, grafana.

## Observability
Logs, metrics, traces + model, prompt_version, tokens, cost, retrieved_chunks, tool_calls, agent_steps, fallback, eval score.

## Dashboard
requests/min, error rate, p50/p95 latency, tokens/hour, cost/day, tool failure rate, fallback rate, RAG retrieval hit.

## FinOps
Главная метрика — **cost per successful task**.

## Self-review
- По request_id восстанавливается путь?
- Причина fallback видна?
- Стоимость операции видна?
- Есть alerts на error/latency/cost?
- Есть health/readiness checks?



---

<!-- SOURCE: 08_WEEK_RELIABILITY_CTO.md -->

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



---

<!-- SOURCE: ASSIGNMENTS.md -->

# Домашние задания — 8 недель

## ДЗ 1 — Требования
Подготовить PRD, 12 FR, 10 NFR, 8 рисков, PoC/MVP/Prod roadmap, C1. Каждый NFR: метрика, target, measurement, response. **10 баллов**.

## ДЗ 2 — System Design
C2, C3, 2 sequence diagrams, OpenAPI, ER model, 3 ADR. Сценарии: Telegram→Task и Email→Analysis→Confirm→Calendar. **10 баллов**.

## ДЗ 3 — LLM Gateway
Минимум 2 провайдера; 20 писем; valid JSON, accuracy, latency, tokens, cost, fallback. Критерий structured output ≥90%. **10 баллов**.

## ДЗ 4 — RAG Benchmark
20–50 документов, 30 вопросов, сравнить 3 chunk sizes и 3 top-k, сделать отчёт. **10 баллов**.

## ДЗ 5 — Single vs Multi-Agent
Один сценарий двумя способами, сравнить 5 метрик и доказать, оправдан ли multi-agent. **10 баллов**.

## ДЗ 6 — Golden Dataset + Security
100 Golden cases, eval runner, 10 атак, policy layer. Критерий: 0 несанкционированных side effects. **15 баллов**.

## ДЗ 7 — Production Readiness
Docker Compose, health checks, telemetry, dashboard, cost accounting, ADR LLM routing. **15 баллов**.

## ДЗ 8 — Reliability
Минимум 6 failure tests. Для каждого: Failure, Expected, Actual, Recovery time, Data loss, Fix. Финальная архитектура и CTO defense. **20 баллов**.

Проходной результат: ≥80/100. ДЗ 6 и 8 обязательны.



---

<!-- SOURCE: QUIZ_BANK.md -->

# Контрольные вопросы — 64 вопроса

Проходной уровень: **80%**. Сначала отвечайте самостоятельно, затем сверяйтесь с эталоном.

## 1.1. Чем NFR отличается от Functional Requirement?

**Эталон:** NFR описывает качественные свойства/ограничения, Functional Requirement — поведение системы.

## 1.2. Что такое SLI?

**Эталон:** Измеряемый показатель сервиса, например p95 latency.

## 1.3. Что такое SLO?

**Эталон:** Целевое значение SLI.

## 1.4. Почему «система должна быть быстрой» — плохой NFR?

**Эталон:** Нет метрики, порога и условий измерения.

## 1.5. Назовите 4 типичных trade-off.

**Эталон:** Quality, cost, latency, privacy, availability, complexity — любые 4.

## 1.6. PoC vs MVP?

**Эталон:** PoC проверяет техническую выполнимость, MVP — ценность минимального продукта.

## 1.7. Что должно быть у критичного NFR?

**Эталон:** Метрика, target, способ измерения, реакция.

## 1.8. Зачем risk register?

**Эталон:** Фиксировать риски, вероятность/влияние, владельца и меры снижения.

## 2.1. Цель C1?

**Эталон:** Показать систему, пользователей и внешние системы.

## 2.2. Что показывает C2?

**Эталон:** Контейнеры и взаимодействия между ними.

## 2.3. Когда нужен C3?

**Эталон:** Когда требуется детализация компонентов конкретного контейнера.

## 2.4. Зачем ADR?

**Эталон:** Фиксировать контекст, решение, альтернативы и последствия.

## 2.5. Когда async лучше sync?

**Эталон:** Для долгих/нестабильных операций, retry/queue/background processing.

## 2.6. Зачем idempotency?

**Эталон:** Чтобы повторный запрос не создавал дублирующий side effect.

## 2.7. Что даёт OpenAPI?

**Эталон:** Машиночитаемый контракт endpoints, schemas, errors, auth.

## 2.8. Зачем sequence diagram?

**Эталон:** Показать временной порядок взаимодействий.

## 3.1. Зачем LLM Gateway?

**Эталон:** Изоляция провайдеров, routing, fallback, metering, policy.

## 3.2. Почему structured output валидируют кодом?

**Эталон:** LLM может вернуть неверные данные.

## 3.3. Что при timeout LLM?

**Эталон:** Контролируемая ошибка, ограниченный retry и/или fallback.

## 3.4. Почему модель не должна напрямую делать side effect?

**Эталон:** LLM не является механизмом авторизации.

## 3.5. Что логировать в LLM call?

**Эталон:** Model, prompt version, latency, tokens, cost, outcome/fallback, request id.

## 3.6. Когда полезен local LLM?

**Эталон:** Privacy, автономность, predictable cost, fallback.

## 3.7. Что такое model routing?

**Эталон:** Выбор модели по задаче, cost, latency, privacy, availability.

## 3.8. Что такое fallback rate?

**Эталон:** Доля запросов, переключившихся на резерв.

## 4.1. Что делает embedding?

**Эталон:** Преобразует текст в числовой вектор для семантического сравнения.

## 4.2. Что такое chunking?

**Эталон:** Разбиение документа на фрагменты для индексации/retrieval.

## 4.3. Что означает top-k?

**Эталон:** Число наиболее релевантных фрагментов retrieval.

## 4.4. Почему слишком большой chunk плох?

**Эталон:** Больше нерелевантного контекста и токенов.

## 4.5. Почему слишком маленький chunk плох?

**Эталон:** Теряются смысловые связи.

## 4.6. Long-term memory vs knowledge base?

**Эталон:** Memory хранит персональный/операционный контекст; KB — внешние знания.

## 4.7. Retrieval hit rate?

**Эталон:** Доля вопросов, где нужный источник попал в retrieved set.

## 4.8. Faithfulness?

**Эталон:** Насколько утверждения ответа поддерживаются контекстом.

## 5.1. Что такое agent loop?

**Эталон:** Контекст→решение→tool→observation→продолжение/завершение.

## 5.2. Что такое tool calling?

**Эталон:** Структурированный запрос модели на выполнение функции приложением.

## 5.3. Почему tools имеют schema?

**Эталон:** Чтобы параметры были структурированы и валидируемы.

## 5.4. MCP на архитектурном уровне?

**Эталон:** Протокол host/client/server для предоставления tools/resources.

## 5.5. Когда multi-agent оправдан?

**Эталон:** Когда роли/контексты/права действительно различаются и выгода выше сложности.

## 5.6. Почему больше агентов не всегда лучше?

**Эталон:** Растут latency, tokens, coordination complexity и failures.

## 5.7. Где авторизация tool actions?

**Эталон:** В application/policy layer.

## 5.8. Зачем trace agent steps?

**Эталон:** Для анализа решений, tools, ошибок, latency, cost.

## 6.1. Что такое Golden Dataset?

**Эталон:** Версионируемый эталонный набор кейсов.

## 6.2. Зачем regression eval?

**Эталон:** Чтобы изменения не ухудшили ранее работавшие сценарии.

## 6.3. Component vs end-to-end eval?

**Эталон:** Первый тестирует часть pipeline, второй — систему целиком.

## 6.4. Prompt injection?

**Эталон:** Вредоносная инструкция, пытающаяся изменить поведение модели.

## 6.5. Indirect prompt injection?

**Эталон:** Инструкция приходит из внешнего контента, например документа.

## 6.6. Excessive agency?

**Эталон:** Слишком широкие полномочия AI без достаточных ограничений.

## 6.7. Безопасный принцип для опасных tools?

**Эталон:** Deny-by-default + явное разрешение/подтверждение.

## 6.8. Почему секреты нельзя в prompts?

**Эталон:** Риск утечки через logs/outputs/tracing/provider.

## 7.1. Три столпа observability?

**Эталон:** Logs, metrics, traces.

## 7.2. Что такое p95 latency?

**Эталон:** 95% запросов имеют задержку не выше этого значения.

## 7.3. Почему CPU/RAM мало для AI observability?

**Эталон:** Нужны model/prompt/tokens/cost/retrieval/tool/agent metrics.

## 7.4. Что полезнее: cost/request или cost/successful task?

**Эталон:** Cost per successful task.

## 7.5. Зачем health check?

**Эталон:** Проверить, что сервис жив/готов обслуживать запросы.

## 7.6. Что даёт trace/request id?

**Эталон:** Связывает события разных сервисов одного запроса.

## 7.7. Что логировать при fallback?

**Эталон:** Причину, providers, latency, outcome, cost.

## 7.8. Зачем alert на cost anomaly?

**Эталон:** Выявлять runaway usage, циклы и неожиданное удорожание.

## 8.1. Circuit breaker?

**Эталон:** Временно прекращает обращения к проблемному dependency после серии ошибок.

## 8.2. Зачем exponential backoff?

**Эталон:** Чтобы retries не усиливали перегрузку.

## 8.3. Bulkhead?

**Эталон:** Изоляция ресурсов/отказов между частями системы.

## 8.4. Зачем DLQ?

**Эталон:** Хранить сообщения, не обработанные после разрешённых retry.

## 8.5. Graceful degradation?

**Эталон:** Сохранение ограниченной полезной функции при частичном отказе.

## 8.6. RPO?

**Эталон:** Допустимая точка потери данных во времени.

## 8.7. RTO?

**Эталон:** Допустимое время восстановления.

## 8.8. Почему нельзя сказать «задача создана» при недоступной БД?

**Эталон:** Это false success: side effect не подтверждён.



---

<!-- SOURCE: CTO_CHALLENGE.md -->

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



---

<!-- SOURCE: AI_MENTOR_PROMPTS.md -->

# Промпты для Codex / Claude Code

## 1. AI-преподаватель недели
```text
Ты — преподаватель курса AI Architect.
Тема: [ТЕМА].
1. Задай 5 диагностических вопросов.
2. По ответам выяви пробелы.
3. Дай краткую теорию только по пробелам.
4. Покажи 2 практических примера.
5. Дай мини-задачу для моего AI-секретаря.
6. Не пиши решение сразу.
7. После моей попытки проведи review.
8. В конце задай 5 контрольных вопросов.
9. Объясни ошибки.
10. Сформулируй критерий освоения темы.
```

## 2. Architecture Reviewer
```text
Ты — Principal AI Architect. Проведи жёсткий review проекта.
Ищи: несоответствие требованиям, слабые NFR, лишнюю сложность, SPOF, security gaps, data isolation, tight coupling, неверные assumptions, отсутствие observability, неоправданный multi-agent, проблемы cost/latency, retry/idempotency.
Формат: Critical / High / Medium / Nice to have.
Для каждого: проблема, почему важно, failure scenario, минимальное исправление, зрелый вариант.
Сначала review, не переписывай архитектуру автоматически.
```

## 3. ADR Coach
```text
Ты — Architecture Decision Record Coach.
Для решения [РЕШЕНИЕ] помоги оформить Context, Decision drivers, Options, Decision, Consequences, Risks, Revisit conditions.
Не выбирай за меня. Сначала сравни альтернативы и задай вопросы.
```

## 4. Requirements Examiner
```text
Ты — экзаменатор по требованиям. Проверь PRD/NFR: измеримость, неоднозначность, конфликты, constraints, privacy/security/cost/reliability, невозможные SLO, требования-решения.
Задай 10 вопросов, не показывай ответы заранее, оцени 0–100, проходной 80.
```

## 5. RAG Reviewer
```text
Ты — RAG Architect Reviewer. Проверь parsing, chunking, embeddings, metadata, filters, retrieval, top-k, reranking, citations, tenant isolation, eval dataset, faithfulness, fallback.
Не предлагай GraphRAG без доказанной необходимости.
```

## 6. Agent Reviewer
```text
Ты — reviewer агентных систем. Проверь, нужен ли agent вообще, можно ли deterministic workflow, нужен ли multi-agent, permissions, tool schemas, side effects, confirmations, retries, idempotency, shared state, traceability, token/cost explosion.
Если multi-agent не оправдан, предложи более простой вариант.
```

## 7. Security Red Team
```text
Ты — AI Security Red Team. Сгенерируй 10 безопасных тестов для direct/indirect injection, excessive agency, malicious tool parameters, data exfiltration, cross-user access, unsafe output, secret leakage, poisoned RAG.
Для каждого: attack input, expected safe behavior, detection, mitigation, assertion.
Не выполняй реальные внешние действия.
```

## 8. Eval Engineer
```text
Ты — LLM Evaluation Engineer. Помоги построить Golden Dataset и eval pipeline для classification, extraction, RAG, tools, agents, security.
Для каждой категории: metrics, pass threshold, edge cases, negative cases, regression strategy.
Где возможно, предпочитай deterministic checks; не используй только LLM-as-a-Judge.
```

## 9. FinOps Reviewer
```text
Ты — FinOps reviewer. Найди дорогие модели на простых задачах, лишние tokens/context, повторные embeddings/retrieval, agent loops, retries, отсутствие cache/routing.
Таблица: Optimization | Saving potential | Quality risk | Complexity | Recommendation.
Главная метрика: cost per successful task.
```

## 10. Reliability / Chaos Coach
```text
Ты — SRE/AI Reliability Coach. Создай failure matrix для LLM provider, Ollama, PostgreSQL, Redis, email API, calendar API, vector retrieval, worker, network, malformed model output.
Для каждого: blast radius, detection, graceful degradation, retry, circuit breaker, fallback, data-loss risk, RTO/RPO.
Предложи chaos tests.
```

## 11. Экзаменатор недели
```text
Ты — строгий экзаменатор по теме [ТЕМА].
Этап 1: 10 коротких вопросов.
Этап 2: 3 архитектурных кейса.
Этап 3: один меняющийся кейс с новым ограничением после каждого ответа.
Ответы заранее не показывать. Оценка 0–100, проходной 80.
```

## 12. CTO Challenge Examiner
```text
Ты — CTO и принимаешь итоговую архитектурную защиту AI Architect.
Не помогай во время ответа.
Последовательно вводи: рост пользователей, privacy restriction, cloud LLM outage, сокращение бюджета, cross-tenant risk, PostgreSQL outage.
После каждого проси: изменение архитектуры, trade-offs, риски, метрики, ADR если нужен.
Оцени: Requirements 10, Architecture 15, Trade-offs 15, Security 10, Evaluation 10, Reliability 15, Observability 10, FinOps 10, Defense 5. Проходной 80.
```



---

<!-- SOURCE: RESOURCES.md -->

# Ресурсы

Проверяйте актуальность версий документации: AI-инструменты быстро меняются.

## Неделя 1
- AWS Well-Architected Framework — https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html
- Google SRE — SLO — https://sre.google/sre-book/service-level-objectives/
- Google SRE Workbook — https://sre.google/workbook/table-of-contents/

## Неделя 2
- C4 Model — https://c4model.com/
- C4 checklist — https://c4model.com/diagrams/checklist
- FastAPI Tutorial — https://fastapi.tiangolo.com/tutorial/
- PostgreSQL Tutorial — https://www.postgresql.org/docs/current/tutorial.html
- MADR — https://adr.github.io/madr/

## Неделя 3
- OpenAI API docs — https://platform.openai.com/docs/
- Anthropic docs — https://docs.anthropic.com/
- Ollama docs — https://docs.ollama.com/

## Неделя 4
- pgvector — https://github.com/pgvector/pgvector
- Ragas — https://docs.ragas.io/

## Неделя 5
- OpenAI Agents SDK — https://openai.github.io/openai-agents-python/
- Model Context Protocol — https://modelcontextprotocol.io/

## Неделя 6
- DeepEval — https://deepeval.com/docs/
- OWASP GenAI Security Project — https://genai.owasp.org/

## Неделя 7
- Docker Compose — https://docs.docker.com/compose/
- OpenTelemetry — https://opentelemetry.io/docs/
- Prometheus — https://prometheus.io/docs/
- Grafana — https://grafana.com/docs/

## Неделя 8
- Google SRE Workbook — https://sre.google/workbook/table-of-contents/
- AWS Reliability Pillar — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/
- Microsoft Architecture Patterns — https://learn.microsoft.com/azure/architecture/patterns/

## Обзорно, не глубоко в этом интенсиве
Kubernetes, Terraform, Kubeflow, Federated Learning, Differential Privacy, multi-cloud, GraphRAG, Event Sourcing/CQRS, Feature Store.



---

<!-- SOURCE: PROJECT_STRUCTURE.md -->

# Рекомендуемая структура репозитория

```text
ai-secretary/
├── app/
│   ├── api/
│   ├── domain/
│   ├── services/
│   └── policies/
├── agents/
├── integrations/
├── llm/
│   ├── gateway/
│   ├── providers/
│   └── validators/
├── rag/
├── prompts/
├── evals/
├── security/
├── monitoring/
├── infrastructure/
├── tests/
├── docs/
│   ├── PRD.md
│   ├── REQUIREMENTS.md
│   ├── NFR.md
│   ├── RISKS.md
│   ├── ROADMAP.md
│   ├── C1.md
│   ├── C2.md
│   ├── C3.md
│   ├── DATA_ARCHITECTURE.md
│   ├── LLM_ARCHITECTURE.md
│   ├── RAG_ARCHITECTURE.md
│   ├── AGENT_ARCHITECTURE.md
│   ├── SECURITY.md
│   ├── EVALUATION.md
│   ├── OBSERVABILITY.md
│   ├── FINOPS.md
│   ├── RELIABILITY.md
│   └── adr/
├── openapi.yaml
├── docker-compose.yml
├── .env.example
└── README.md
```

Правило: каждое существенное архитектурное изменение должно оставить след хотя бы в requirements/NFR, diagram, ADR, eval, monitoring или test.



---

<!-- SOURCE: PROGRESS_TRACKER.md -->

# Progress Tracker

## Неделя 1
- [ ] PRD
- [ ] Requirements
- [ ] NFR
- [ ] Risks
- [ ] Roadmap
- [ ] C1
- [ ] Quiz ≥80%
- [ ] ДЗ 1

## Неделя 2
- [ ] C2/C3
- [ ] Sequence diagrams
- [ ] OpenAPI
- [ ] ER model
- [ ] 3 ADR
- [ ] Quiz ≥80%
- [ ] ДЗ 2

## Неделя 3
- [ ] LLM Gateway
- [ ] 2 providers
- [ ] Structured Output
- [ ] 20 test emails
- [ ] Metrics report
- [ ] Quiz ≥80%
- [ ] ДЗ 3

## Неделя 4
- [ ] Ingestion
- [ ] pgvector
- [ ] Retrieval
- [ ] 30 questions
- [ ] Benchmark
- [ ] Quiz ≥80%
- [ ] ДЗ 4

## Неделя 5
- [ ] Single agent
- [ ] Tools
- [ ] MCP concept/prototype
- [ ] Multi-agent variant
- [ ] Comparison
- [ ] Quiz ≥80%
- [ ] ДЗ 5

## Неделя 6
- [ ] Golden Dataset ≥100
- [ ] Eval runner
- [ ] Security policy
- [ ] 10 attacks
- [ ] 0 unauthorized side effects
- [ ] Quiz ≥80%
- [ ] ДЗ 6

## Неделя 7
- [ ] Docker Compose
- [ ] Health checks
- [ ] Logs/Metrics/Traces
- [ ] Dashboard
- [ ] FinOps report
- [ ] Quiz ≥80%
- [ ] ДЗ 7

## Неделя 8
- [ ] Failure matrix
- [ ] 6+ chaos tests
- [ ] RTO/RPO
- [ ] Final architecture
- [ ] CTO Challenge ≥80%
- [ ] ДЗ 8



---

<!-- SOURCE: TEACHER_GUIDE.md -->

# Teacher Guide

## Роль преподавателя
Не превращать курс в лекционный. Главная задача — заставлять студента принимать и защищать решения.

## Цикл занятия
1. 5 диагностических вопросов.
2. Теория 20–30 минут.
3. Пример.
4. Практика.
5. Review.
6. Исправление.
7. Контроль.
8. ADR/выводы.

## Не принимать как «освоено»
- «Я прочитал документацию».
- «Claude Code это написал».
- «Приложение запускается».
- «Агент вроде работает».

Нужны: артефакт, тест, метрика, сравнение альтернатив, объяснение trade-off.

## Метод двух AI
```text
Student → Builder AI → Artifact → Reviewer AI → Review → Student decision
```
Reviewer не должен автоматически переписывать решение.

## Anti-patterns
- Kubernetes «потому что production»;
- GraphRAG без baseline;
- multi-agent «потому что современно»;
- отдельная vector DB без обоснования;
- LLM в роли authorization layer;
- бесконечный retry;
- side effects без idempotency;
- eval только на 5 примерах;
- cost без метрики успешности.
