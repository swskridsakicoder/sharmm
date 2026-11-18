#!/bin/sh
# Runs as root only long enough to make the Fly volume writable, then drops to
# the unprivileged `node` user. A volume is always mounted as root:root, so the
# chown cannot happen at build time — and it must run unconditionally, because
# root passes any `-w` test regardless of the real ownership.
set -eu

if [ "$(id -u)" = "0" ]; then
  storage="${STORAGE_DIR:-/data}"
  mkdir -p "$storage"
  chown -R node:node "$storage" 2>/dev/null || true
  exec setpriv --reuid=node --regid=node --init-groups "$@"
fi

exec "$@"
