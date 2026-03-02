CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS postgis;

-- AGE extension is created by the base image's init script (00-create-extension-age.sql)
LOAD 'age';
SET search_path = ag_catalog, "$user", public;
