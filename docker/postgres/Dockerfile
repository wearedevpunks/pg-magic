FROM postgis/postgis:15-3.4

ARG AGE_VERSION=v1.5.0
ARG PGVECTOR_VERSION=v0.8.0

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    git \
    build-essential \
    ca-certificates \
    postgresql-server-dev-15 \
  && rm -rf /var/lib/apt/lists/*

RUN git clone --branch ${AGE_VERSION} --depth 1 https://github.com/apache/age.git /tmp/age \
  && make -C /tmp/age PG_CONFIG=/usr/lib/postgresql/15/bin/pg_config install \
  && rm -rf /tmp/age

RUN git clone --branch ${PGVECTOR_VERSION} --depth 1 https://github.com/pgvector/pgvector.git /tmp/pgvector \
  && make -C /tmp/pgvector PG_CONFIG=/usr/lib/postgresql/15/bin/pg_config \
  && make -C /tmp/pgvector PG_CONFIG=/usr/lib/postgresql/15/bin/pg_config install \
  && rm -rf /tmp/pgvector
