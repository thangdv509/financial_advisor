#!/bin/bash
set -e

echo "=== Starting PostgreSQL via Docker ==="
docker compose up postgres -d

echo "=== Waiting for DB... ==="
sleep 3

echo "=== Installing backend deps ==="
cd backend
[ ! -d node_modules ] && npm install
cp -n .env.example .env 2>/dev/null || true
cd ..

echo "=== Installing frontend deps ==="
cd frontend
[ ! -d node_modules ] && npm install
cd ..

echo "=== Starting backend and frontend in parallel ==="
cd backend && node src/index.js &
BACKEND_PID=$!

cd frontend && npm run dev &
FRONTEND_PID=$!

echo ""
echo "  Backend:  http://localhost:4000"
echo "  Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop"

trap "kill $BACKEND_PID $FRONTEND_PID; docker compose stop postgres" EXIT
wait
