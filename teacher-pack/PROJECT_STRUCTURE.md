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
