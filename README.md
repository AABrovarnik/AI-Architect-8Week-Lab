# AI Architect — 8 Week Lab

Учебный GitHub-репозиторий для 8-недельного интенсива по архитектуре AI-систем.

## Что внутри
- 8 недель обучения;
- Teacher Pack;
- шаблоны архитектурных документов;
- стартовый FastAPI-проект;
- LLM Gateway с mock-провайдером;
- заготовки RAG/agents/evals;
- pytest-автопроверки;
- GitHub Actions;
- CTO Challenge;
- ТЗ Web-приложения с AI-консультантом.

## Сквозной проект
**AI-секретарь / персональный AI-ассистент**.

## Быстрый старт

```bash
python -m venv .venv
pip install -r requirements.txt
pytest -q
uvicorn app.main:app --reload
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest -q
uvicorn app.main:app --reload
```

Открыть:
- `/docs` — Swagger
- `/health` — health check

## Правило курса
AI может генерировать код. Студент обязан уметь объяснить решение, назвать альтернативы, показать метрики, доказать безопасность и поведение при отказе.
# AI-Architect-8Week-Lab
