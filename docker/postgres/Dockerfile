FROM apache/age:release_PG18_1.7.0

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    postgresql-18-postgis-3 \
    postgresql-18-postgis-3-scripts \
    postgresql-18-pgvector \
  && rm -rf /var/lib/apt/lists/*
