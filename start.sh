#!/bin/bash
# Script to launch both Backend and Frontend concurrently

cleanup() {
  echo ""
  echo "Shutting down backend and frontend servers..."
  kill $(jobs -p) 2>/dev/null
  exit
}
trap cleanup SIGINT SIGTERM

echo "=========================================="
echo " Starting SLT Customer Portal"
echo "=========================================="
echo "1. Starting Backend API on http://localhost:8080 ..."
(cd backend && npm start) &

echo "2. Starting Frontend App on http://localhost:5173 ..."
(cd frontend && npm run dev) &

echo "Both services are running! Press Ctrl+C at any time to stop."
wait

