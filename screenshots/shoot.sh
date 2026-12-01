#!/bin/bash
# Captures the booted simulator's screen to screenshots/output/<name>.png
set -e

if [ -z "$1" ]; then
  echo "Usage: $0 <name>"
  echo "  e.g. $0 scoreboard"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT_DIR="$SCRIPT_DIR/output"
mkdir -p "$OUT_DIR"

OUT_FILE="$OUT_DIR/$1.png"
xcrun simctl io booted screenshot "$OUT_FILE"
echo "Saved $OUT_FILE"
