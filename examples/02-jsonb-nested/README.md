# 02 - JSONB nested queries

Questo esempio mostra come interrogare colonne JSONB con path nested e filtri array.

## Run

```bash
npm run ex:02
```

Copre:
- filtro su `metadata->repo->name`
- filtro su array `tags`
- filtro nested su `ci.pipeline.status`
- verifica indice GIN
