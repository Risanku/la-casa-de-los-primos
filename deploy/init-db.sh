#!/bin/sh
set -eu
# Solo para un volumen PostgreSQL nuevo. La aplicación no usará el superusuario.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
    -v app_password="$APP_DB_PASSWORD" <<'SQL'
CREATE ROLE primos_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'app_password';
ALTER DATABASE casa_primos OWNER TO primos_app;
REVOKE CONNECT ON DATABASE casa_primos FROM PUBLIC;
GRANT CONNECT ON DATABASE casa_primos TO primos_app;
GRANT USAGE, CREATE ON SCHEMA public TO primos_app;
SQL
