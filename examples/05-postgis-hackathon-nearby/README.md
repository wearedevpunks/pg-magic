# 05 - PostGIS geolocalizzazione

Questo esempio trova developer vicini a un hackathon e applica un filtro per stack richiesto.

## Run

```bash
npm run ex:05
```

Copre:
- `ST_DWithin` per ricerca entro un raggio
- `ST_Distance` per ordinamento per distanza
- filtro combinato: geospaziale + competenza stack
