#!/bin/sh

set -eu

DEPLOY_PORT="${FRONTEND_PORT:-7789}"
DEPLOY_CONTAINER="${FRONTEND_CONTAINER:-}"
NGINX_ROOT="/usr/share/nginx/html"
STAGING_ROOT="/tmp/axstudio-office-frontend"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed or is not available in PATH." >&2
  exit 1
fi

if docker info >/dev/null 2>&1; then
  docker_cli() {
    docker "$@"
  }
elif command -v sudo >/dev/null 2>&1; then
  echo "Direct Docker access is unavailable; using sudo docker."
  docker_cli() {
    sudo docker "$@"
  }
else
  echo "Permission denied connecting to Docker and sudo is unavailable." >&2
  exit 1
fi

if [ ! -f "dist/index.html" ]; then
  echo "Build output dist/index.html was not found." >&2
  exit 1
fi

if [ -z "$DEPLOY_CONTAINER" ]; then
  CONTAINERS="$(docker_cli ps --filter "publish=$DEPLOY_PORT" --format '{{.Names}}')"
  CONTAINER_COUNT="$(printf '%s\n' "$CONTAINERS" | awk 'NF { count++ } END { print count + 0 }')"

  if [ "$CONTAINER_COUNT" -ne 1 ]; then
    echo "Expected one running Docker container published on port $DEPLOY_PORT, found $CONTAINER_COUNT." >&2
    echo "Run: FRONTEND_CONTAINER=<container-name> npm run deploy" >&2
    exit 1
  fi

  DEPLOY_CONTAINER="$CONTAINERS"
fi

if ! docker_cli inspect "$DEPLOY_CONTAINER" >/dev/null 2>&1; then
  echo "Docker container '$DEPLOY_CONTAINER' was not found." >&2
  exit 1
fi

echo "Deploying frontend to $DEPLOY_CONTAINER:$NGINX_ROOT"

docker_cli exec "$DEPLOY_CONTAINER" sh -c "rm -rf '$STAGING_ROOT' && mkdir -p '$STAGING_ROOT'"
docker_cli cp dist/. "$DEPLOY_CONTAINER:$STAGING_ROOT/"
docker_cli exec "$DEPLOY_CONTAINER" sh -c \
  "test -f '$STAGING_ROOT/index.html' && rm -rf '$NGINX_ROOT'/* && cp -a '$STAGING_ROOT/.' '$NGINX_ROOT/' && rm -rf '$STAGING_ROOT'"

echo "Restarting Nginx container $DEPLOY_CONTAINER"
docker_cli restart "$DEPLOY_CONTAINER" >/dev/null

echo "Frontend deployment complete: https://office.axstudio.xyz"
