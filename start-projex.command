#!/bin/bash

# Navigate to the directory where this script resides
cd "$(dirname "$0")"

echo "====================================================="
echo "🚀 INITIALIZING PROJEX ENTERPRISE SUITE"
echo "====================================================="

echo "🧹 Cleaning up any dangling background processes..."
lsof -ti:3000 | xargs kill -9 2>/dev/null
lsof -ti:3001 | xargs kill -9 2>/dev/null

echo "📦 Verifying dependencies..."
if [ ! -d "node_modules" ]; then
  npm install
fi

echo "🟢 [1/4] Starting Next.js Web Server (Port 3000)..."
npm run dev > .logs_web.txt 2>&1 &
WEB_PID=$!

echo "🟢 [2/4] Starting Real-time Signaling Server (Port 3001)..."
npm run signal > .logs_signal.txt 2>&1 &
SIGNAL_PID=$!

echo "🟢 [3/4] Starting Background Cron & Reminder Service..."
npm run reminder > .logs_cron.txt 2>&1 &
CRON_PID=$!

echo "🟢 [4/4] Starting NAS Data Archiver Worker..."
npm run nas-worker > .logs_nas.txt 2>&1 &
NAS_PID=$!

echo "====================================================="
echo "✅ ALL SERVICES STARTED SUCCESSFULLY"
echo "🌐 PROJEX is now LIVE at => http://localhost:3000"
echo "📝 Logs are being written to hidden .logs_*.txt files"
echo "⛔ KEEP THIS WINDOW OPEN. Press ^C (Ctrl+C) to quit."
echo "====================================================="

# Open the browser automatically on Mac
sleep 3
open http://localhost:3000

# Trap Ctrl+C to kill all child processes gracefully
trap 'echo -e "\n🛑 SHUTTING DOWN PROJEX..."; kill $WEB_PID $SIGNAL_PID $CRON_PID $NAS_PID 2>/dev/null; echo "Done."; exit 0' SIGINT SIGTERM

# Wait indefinitely so the script doesn't exit immediately
wait
