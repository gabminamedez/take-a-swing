# Build from app/api: docker build -t web-template-api .
FROM python:3.12.12-slim-bookworm

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONFAULTHANDLER=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

RUN pip install --no-cache-dir uv

# Dependency layer (cached unless the lockfile or manifest changes)
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --frozen --no-dev

# Application code last (changes most often)
COPY . .

RUN chmod +x ./docker-entrypoint.sh \
    && useradd --create-home appuser
USER appuser

EXPOSE 8000

CMD ["./docker-entrypoint.sh"]
