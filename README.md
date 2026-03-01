# pg-magic

Demo kit per speech su feature meno note di PostgreSQL, con dominio progressivo:
- `developer`
- `stack`
- `project`
- entita aggiunte per eventi, documenti JSONB/vector, graph e geo

## Stack

- Node.js + TypeScript
- Drizzle ORM + `pg` (node-postgres)
- Docker Compose
- PostgreSQL 15 con estensioni: Apache AGE, pgvector, PostGIS

## Quickstart

1. Copia env:

```bash
cp .env.example .env
```

2. Avvia database:

```bash
npm install
npm run db:up
```

`db:up` esegue: container up -> wait DB -> migration Drizzle -> seed.

3. Esegui esempi:

```bash
npm run ex:01:sub
npm run ex:01:pub
npm run ex:02
npm run ex:03
npm run ex:04
npm run ex:05
```

## Esempi

- `examples/01-notify-pubsub`: `LISTEN/NOTIFY` per pub/sub leggero
- `examples/02-jsonb-nested`: query nested su JSONB + GIN
- `examples/03-pgvector-search`: vector similarity + query ibrida
- `examples/04-apache-age-cypher`: graph query con Cypher
- `examples/05-postgis-hackathon-nearby`: ricerca developer vicini a hackathon

## Script utili

- `npm run db:reset`: reset completo volume database
- `npm run db:migrate`: applica migration Drizzle
- `npm run db:seed`: popola dati demo
- `npm run db:soft-reset`: pulizia rapida dati demo volatili
- `npm run speech:check`: smoke run esempi 02-05
