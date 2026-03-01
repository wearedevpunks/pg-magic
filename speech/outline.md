# Speech Outline (10-15 min)

## 1) Intro (1 min)

- PostgreSQL non e solo CRUD relazionale
- Obiettivo: 5 feature "magiche" in una sola demo

## 2) Pub/Sub con LISTEN/NOTIFY (2 min)

- Problema: eventi applicativi semplici
- Demo: subscriber + publisher su `dev_events`
- Takeaway: veloce, zero infrastruttura extra

## 3) JSONB nested (2 min)

- Problema: metadati semi-strutturati
- Demo: query nested/array su `project_docs.metadata`
- Takeaway: flessibilita documentale in DB relazionale

## 4) Vector search (3 min)

- Problema: similarity search su knowledge docs
- Demo: top-k e query ibrida stack+vector
- Takeaway: RAG-friendly senza uscire da Postgres

## 5) Graph con Apache AGE (3 min)

- Problema: dipendenze indirette e path query
- Demo: Cypher su `dev_graph`
- Takeaway: sintassi Neo4j-like dentro PostgreSQL

## 6) Geolocalizzazione con PostGIS (2 min)

- Problema: trovare developer vicini a un hackathon
- Demo: `ST_DWithin` + `ST_Distance` + filtro stack
- Takeaway: motore geospaziale production-grade

## 7) Chiusura (1 min)

- Un solo database, piu paradigmi
- Criterio pratico: usa feature avanzate quando riducono complessita architetturale
