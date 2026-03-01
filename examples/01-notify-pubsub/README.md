# 01 - LISTEN/NOTIFY pub/sub

Questo esempio mostra un pub/sub leggero con PostgreSQL senza Redis.

## Run

```bash
npm run ex:01:sub
```

In un altro terminale:

```bash
npm run ex:01:pub
```

Il subscriber riceve i payload JSON pubblicati sul canale `dev_events`.
