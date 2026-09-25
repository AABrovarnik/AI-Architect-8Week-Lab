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
