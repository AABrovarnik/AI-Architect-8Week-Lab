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
