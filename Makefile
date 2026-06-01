# Makefile for EDUPLUS platform orchestration

.PHONY: dev prod build migrate down logs test train-ml help

help:
	@echo "EDUPLUS Platform Commands:"
	@echo "  make dev      - Start Docker Compose stack in development/hot-reload mode"
	@echo "  make prod     - Start Docker Compose stack in secure production mode"
	@echo "  make build    - Rebuild Docker Compose images"
	@echo "  make migrate  - Run alembic database migrations within backend container"
	@echo "  make down     - Tear down all running Docker Compose stacks"
	@echo "  make logs     - Follow logs from running docker containers"
	@echo "  make test     - Execute Python backend unit tests"
	@echo "  make train-ml - Train the machine learning learner style Random Forest model"

dev:
	docker compose -f docker-compose.yml up --build

prod:
	docker compose -f docker-compose.prod.yml up -d --build

build:
	docker compose -f docker-compose.prod.yml build

migrate:
	docker compose -f docker-compose.yml exec backend python -m alembic upgrade head

down:
	docker compose -f docker-compose.yml down --remove-orphans
	docker compose -f docker-compose.prod.yml down --remove-orphans

logs:
	docker compose -f docker-compose.prod.yml logs -f

test:
	docker compose -f docker-compose.yml exec backend python -m pytest tests/ -v

train-ml:
	docker compose -f docker-compose.yml exec backend python ml/pipeline/train.py
