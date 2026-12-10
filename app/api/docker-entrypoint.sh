#!/bin/bash
set -e

. /app/.venv/bin/activate

# Migrations normally run as a separate deploy step. Set RUN_MIGRATIONS=true to run them on startup.
if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  (cd alembic && alembic upgrade head)
else
  cd alembic
  CURRENT_REVISION=$(alembic current 2>/dev/null | awk 'NR==1 {print $1}')
  HEAD_REVISION=$(alembic heads 2>/dev/null | awk 'NR==1 {print $1}')
  cd ..
  if [ -n "${HEAD_REVISION}" ] && [ "${CURRENT_REVISION}" != "${HEAD_REVISION}" ]; then
    echo "WARNING: DB schema (${CURRENT_REVISION:-unknown}) does not match expected head (${HEAD_REVISION}). Migrations may not have run."
  fi
fi

exec uvicorn main:app --host "0.0.0.0" --port "${API_PORT:-8000}"
