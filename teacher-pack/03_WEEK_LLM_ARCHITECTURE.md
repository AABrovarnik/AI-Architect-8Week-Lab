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
