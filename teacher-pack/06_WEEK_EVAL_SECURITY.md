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
