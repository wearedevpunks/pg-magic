# Live Demo Script

## Setup

```bash
cp .env.example .env
npm install
npm run db:up
```

## 01 - Pub/Sub

Terminale A:

```bash
npm run ex:01:sub
```

Terminale B:

```bash
npm run ex:01:pub
```

Cue: "Abbiamo broadcast eventi senza Redis, con payload JSON."

## 02 - JSONB

```bash
npm run ex:02
```

Cue: "Nested path e array filter su dati semi-strutturati, indicizzati con GIN."

## 03 - pgvector

```bash
npm run ex:03
```

Cue: "Similarity search e ranking ibrido (relazionale + vettoriale)."

## 04 - Apache AGE

```bash
npm run ex:04
```

Cue: "Cypher style Neo4j per dipendenze indirette dentro Postgres."

## 05 - PostGIS

```bash
npm run ex:05
```

Cue: "Developer vicini ad hackathon con filtro stack richiesto."

## Reset rapido demo

```bash
npm run db:soft-reset
```
