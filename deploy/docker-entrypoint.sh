#!/bin/sh
# Runs as root only long enough to make the Fly volume writable, then drops to
# the unprivileged `node` user. A volume is always mounted root-owned, so the
# chown cannot happen at build time.
set -eu

if [ "$(id -u)" = "0" ]; then
  storage="${STORAGE_DIR:-/data}"
  mkdir -p "$storage"
  if [ ! -w "$storage" ]; then
    chown -R node:node "$storage"
  fi
  exec setpriv --reuid=node --regid=node --init-groups "$@"
fi

exec "$@"
