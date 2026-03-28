#!/bin/sh
set -e

echo "Waiting for database to be ready..."
MAX_RETRIES=30
RETRY_INTERVAL=2
retries=0

until npx prisma migrate deploy 2>&1; do
  retries=$((retries + 1))
  if [ "$retries" -ge "$MAX_RETRIES" ]; then
    echo "Database not ready after $MAX_RETRIES attempts. Exiting."
    exit 1
  fi
  echo "Database not ready (attempt $retries/$MAX_RETRIES), retrying in ${RETRY_INTERVAL}s..."
  sleep "$RETRY_INTERVAL"
done

echo "Database migrations applied. Running seed..."
npx prisma db seed || echo "Seed skipped (already applied or not configured)."

echo "Starting application..."
exec npm start
