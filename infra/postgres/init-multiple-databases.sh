#!/bin/sh
set -eu

create_role_and_database() {
  db_name="$1"
  db_user="$2"
  db_password="$3"
  db_schema="${4:-}"

  if [ -z "$db_name" ] || [ -z "$db_user" ] || [ -z "$db_password" ]; then
    echo "Skipping database bootstrap because required values are missing." >&2
    return 0
  fi

  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
    --set db_name="$db_name" \
    --set db_user="$db_user" \
    --set db_password="$db_password" <<-'EOSQL'
    SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'db_user', :'db_password')
    WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = :'db_user')\gexec

    SELECT format('ALTER ROLE %I WITH LOGIN PASSWORD %L', :'db_user', :'db_password')\gexec

    SELECT format('CREATE DATABASE %I OWNER %I', :'db_name', :'db_user')
    WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'db_name')\gexec

    SELECT format('ALTER DATABASE %I OWNER TO %I', :'db_name', :'db_user')\gexec
    SELECT format('GRANT CONNECT, TEMP, CREATE ON DATABASE %I TO %I', :'db_name', :'db_user')\gexec
EOSQL

  if [ -n "$db_schema" ]; then
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$db_name" \
      --set db_schema="$db_schema" \
      --set db_user="$db_user" <<-'EOSQL'
      SELECT format('CREATE SCHEMA IF NOT EXISTS %I', :'db_schema')\gexec
      SELECT format('ALTER SCHEMA %I OWNER TO %I', :'db_schema', :'db_user')\gexec
      SELECT format('GRANT USAGE, CREATE ON SCHEMA %I TO %I', :'db_schema', :'db_user')\gexec
      SELECT format('GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA %I TO %I', :'db_schema', :'db_user')\gexec
      SELECT format('GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA %I TO %I', :'db_schema', :'db_user')\gexec
      SELECT format('GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA %I TO %I', :'db_schema', :'db_user')\gexec
      SELECT format('ALTER DEFAULT PRIVILEGES IN SCHEMA %I GRANT ALL PRIVILEGES ON TABLES TO %I', :'db_schema', :'db_user')\gexec
      SELECT format('ALTER DEFAULT PRIVILEGES IN SCHEMA %I GRANT ALL PRIVILEGES ON SEQUENCES TO %I', :'db_schema', :'db_user')\gexec
      SELECT format('ALTER DEFAULT PRIVILEGES IN SCHEMA %I GRANT ALL PRIVILEGES ON FUNCTIONS TO %I', :'db_schema', :'db_user')\gexec
EOSQL
  fi
}

create_role_and_database \
  "${KEYCLOAK_DB_NAME:-keycloak}" \
  "${KEYCLOAK_DB_USERNAME:-keycloak}" \
  "${KEYCLOAK_DB_PASSWORD:-keycloak}" \
  "public"

create_role_and_database \
  "${AUTH_PGDATABASE:-identity_auth}" \
  "${AUTH_PGUSER:-identity_auth_app}" \
  "${AUTH_PGPASSWORD:-identity_auth_app}" \
  "${AUTH_PGSCHEMA:-identity_auth}"

create_role_and_database \
  "${MERCHANT_OPS_PGDATABASE:-merchant_ops}" \
  "${MERCHANT_OPS_PGUSER:-merchant_ops_app}" \
  "${MERCHANT_OPS_PGPASSWORD:-merchant_ops_app}" \
  "${MERCHANT_OPS_PGSCHEMA:-merchant_ops}"

create_role_and_database \
  "${ORDER_MANAGEMENT_PGDATABASE:-order_management}" \
  "${ORDER_MANAGEMENT_PGUSER:-order_management_app}" \
  "${ORDER_MANAGEMENT_PGPASSWORD:-order_management_app}" \
  "${ORDER_MANAGEMENT_PGSCHEMA:-order_management}"

create_role_and_database \
  "${STOREFRONT_PGDATABASE:-storefront}" \
  "${STOREFRONT_PGUSER:-storefront_app}" \
  "${STOREFRONT_PGPASSWORD:-storefront_app}" \
  "${STOREFRONT_PGSCHEMA:-storefront}"
