.PHONY: db db-down migrate api migration test lock sync docker-img docker

IMAGE ?= web-template-api
COMPOSE := docker compose -f ../docker-compose.yaml

db:
	$(COMPOSE) up -d postgres

db-down:
	$(COMPOSE) down

db-migrate:
	cd alembic && uv run alembic upgrade head

db-migration:
	@test -n "$(m)" || (echo 'Usage: make migration m="message"' && exit 1)
	cd alembic && uv run alembic revision --autogenerate -m "$(m)"

api: db-migrate
	uv run uvicorn main:app --reload --port $${API_PORT:-8000}

lock:
	uv lock

sync:
	uv sync

docker-img:
	docker build -t $(IMAGE) .

docker:
	docker run --rm -p 8000:8000 --env-file .env $(IMAGE)
