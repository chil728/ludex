#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")"

echo ""
echo "=================================================="
echo " Ludex - Local Wi-Fi Game Controller (macOS)"
echo "=================================================="
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js 22+ was not found in PATH."
  echo "Install Node.js from https://nodejs.org/ and run start.command again."
  echo ""
  read -r -p "Press Return to close..."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[1/2] Installing project dependencies..."
  npm ci
  echo ""
fi

echo "Starting Ludex server..."
echo "Opening Host Console at http://localhost:3000/console"
echo "Keep this window open while playing. Press Ctrl+C to stop."
echo ""

(sleep 3 && open "http://localhost:3000/console" >/dev/null 2>&1 || true) &

if [ -f ".next/BUILD_ID" ]; then
  npm start
else
  npm run dev
fi
