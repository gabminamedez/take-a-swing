.PHONY: ui install build typecheck lint check clean-cache docker-img docker

IMAGE ?= web-template-ui

ui: install
	npm run dev

install:
	npm install

build:
	npm run build

typecheck:
	npm run typecheck

lint:
	npm run lint

check: typecheck lint build

clean-cache:
	rm -rf .next

docker-img:
	docker build -t $(IMAGE) .

docker:
	docker run --rm -p 3000:3000 --env-file .env $(IMAGE)
