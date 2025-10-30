#!/bin/bash
set -e

# This script runs when the PostgreSQL container starts for the first time
# It ensures the database is properly initialized

echo "Initializing PostgreSQL database..."

# Create the database if it doesn't exist
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Enable UUID extension
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    
    -- Create a function to generate random UUIDs (for older PostgreSQL versions)
    CREATE OR REPLACE FUNCTION gen_random_uuid()
    RETURNS uuid
    LANGUAGE sql
    AS \$\$
        SELECT uuid_generate_v4();
    \$\$;
    
    -- Grant necessary permissions
    GRANT ALL PRIVILEGES ON DATABASE $POSTGRES_DB TO $POSTGRES_USER;
EOSQL

echo "PostgreSQL initialization completed!"
