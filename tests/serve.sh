#!/usr/bin/env bash
# Start a disposable database, the real API and the Vite proxy for browser tests.
set -euo pipefail
umask 077
echo '临时测试环境，退出后清理测试数据库。'
frontend="$(cd "$(dirname "$0")/.." && pwd)"
backend="$(cd "$frontend/../backend" && pwd)"
work="$(mktemp -d /tmp/lim-tools-e2e.XXXXXXXX)"
export XDG_DATA_HOME="$work/state"
db="$work/scripts/dev-db.sh"
socket="$XDG_DATA_HOME/react-demo"
cleanup() {
  trap - EXIT INT TERM
  if [[ -n "${vite_pid:-}" ]]; then kill "$vite_pid" 2>/dev/null || true; fi
  if [[ -n "${api_pid:-}" ]]; then kill "$api_pid" 2>/dev/null || true; fi
  wait || true
  if [[ -e "$socket/postgres/postmaster.pid" ]]; then "$db" stop; fi
  rm -r -- "$work"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
mkdir "$work/scripts"
cp "$backend/scripts/dev-db.sh" "$db"
(cd "$backend" && go build -o "$work/api" ./cmd/api && go build -o "$work/migrate" ./cmd/migrate)
cd "$work"
unset PGHOST PGHOSTADDR PGPORT PGSERVICE PGSERVICEFILE PGDATABASE PGUSER PGPASSWORD PGOPTIONS
"$db" start > "$work/postgres-init.log"
export REACT_DEMO_DATABASE_URL="postgresql://react_demo@/react_demo_test?host=$socket&port=54329&sslmode=disable"
export REACT_DEMO_LOG_LEVEL=info
export REACT_DEMO_ADDR=127.0.0.1:18188
export REACT_DEMO_API_TARGET="http://$REACT_DEMO_ADDR"
export LIM_E2E_DIR="$work"
export APP_ORIGIN=http://127.0.0.1:5187
export CLERK_ISSUER=https://clerk.test.invalid
export CLERK_OWNER_ID=user_test_owner
unset VITE_CLERK_PUBLISHABLE_KEY
export VITE_CLERK_PUBLISHABLE_KEY=pk_test_Y2xlcmsudGVzdC5pbnZhbGlkJA
node "$frontend/tests/test-keys.mjs"
CLERK_JWT_KEY="$(cat public.pem)"
export CLERK_JWT_KEY
"$work/migrate" up
"$work/api" > "$work/api.log" &
api_pid=$!
for i in {1..100}; do
  kill -0 "$api_pid"
  if grep -q 'API listening' "$work/api.log"; then break; fi
  if [[ "$i" == 100 ]]; then echo 'Test API failed to start.' >&2; exit 1; fi
  sleep 0.1
done
cd "$frontend"
mode=()
options=(--config tests/vite.e2e.ts)
if [[ "${PLAYWRIGHT_PRODUCTION:-0}" == 1 ]]; then
  node_modules/.bin/vite build "${options[@]}"
  mode=(preview)
fi
node_modules/.bin/vite "${mode[@]}" "${options[@]}" --host 127.0.0.1 --port 5187 --strictPort &
vite_pid=$!
wait -n "$vite_pid" "$api_pid"
