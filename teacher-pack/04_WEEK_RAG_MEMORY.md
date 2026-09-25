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
