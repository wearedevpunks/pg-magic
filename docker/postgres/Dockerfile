FROM apache/age:release_PG18_1.7.0

ARG PGVECTOR_VERSION=v0.8.2

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    git \
    build-essential \
    ca-certificates \
    postgresql-server-dev-18 \
    postgresql-18-postgis-3 \
    postgresql-18-postgis-3-scripts \
  && rm -rf /var/lib/apt/lists/*

RUN git clone --branch ${PGVECTOR_VERSION} --depth 1 https://github.com/pgvector/pgvector.git /tmp/pgvector \
  && make -C /tmp/pgvector PG_CONFIG=/usr/lib/postgresql/18/bin/pg_config \
  && make -C /tmp/pgvector PG_CONFIG=/usr/lib/postgresql/18/bin/pg_config install \
  && rm -rf /tmp/pgvector
