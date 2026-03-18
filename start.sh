#!/bin/bash

# Configuration
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

echo "==================================================="
echo "  PROJEX PROJECT MANAGEMENT - MAC/LINUX STARTUP"
echo "==================================================="
echo

# 1. Kill any existing processes on ports 3000 and 5000
echo "[1/5] Cleaning up existing ports..."
lsof -ti :3000 | xargs kill -9 2>/dev/null
lsof -ti :5000 | xargs kill -9 2>/dev/null

# 2. Start Signaling Server
echo "[2/5] Starting Signaling Server (Port 5000)..."
npm run signal > /tmp/projex-signal.log 2>&1 &

# 3. Start Reminder Service
echo "[3/5] Starting Reminder Service..."
node scripts/reminder-service.js > /tmp/projex-reminders.log 2>&1 &

# 4. Start Frontend
echo "[4/5] Starting Projex Frontend (Port 3000)..."
npm run dev > /tmp/projex-dev.log 2>&1 &

# 5. Wait and Open Browser
echo "[5/5] Finalizing setup..."
sleep 5
open http://localhost:3000

echo
echo "🚀 Projex is now running!"
echo "Signaling: http://localhost:5000"
echo "Dashboard: http://localhost:3000"
echo "==================================================="
echo "Keep this terminal open while working."
wait
