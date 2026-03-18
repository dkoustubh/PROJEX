#!/bin/bash

# Configuration
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

echo "==================================================="
echo "  PROJEX PROJECT MANAGEMENT - MAC/LINUX STARTUP"
echo "==================================================="
echo

# 1. Kill any existing processes on ports 3000 and 5000
echo "[1/4] Cleaning up existing ports..."
lsof -ti :3000 | xargs kill -9 2>/dev/null
lsof -ti :5000 | xargs kill -9 2>/dev/null

# 2. Start Signaling Server
echo "[2/4] Starting Signaling Server (Port 5000)..."
npm run signal > /tmp/projex-signal.log 2>&1 &

# 3. Start Frontend
echo "[3/4] Starting Projex Frontend (Port 3000)..."
npm run dev > /tmp/projex-dev.log 2>&1 &

# 4. Wait and Open Browser
echo "[4/4] Finalizing setup..."
sleep 5
open http://localhost:3000

echo
echo "🚀 Projex is now running!"
echo "Signaling: http://localhost:5000"
echo "Dashboard: http://localhost:3000"
echo "==================================================="
echo "Keep this terminal open while working."
wait
