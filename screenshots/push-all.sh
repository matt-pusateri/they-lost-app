#!/bin/bash
# Fires every fake rivalry-loss push in screenshots/push/ at the booted
# simulator, 2 seconds apart, for capturing lock-screen/banner screenshots.
# Ctrl+C between pushes once the one you want is on screen, then run
# screenshots/shoot.sh <name>.
set -e

BUNDLE_ID="com.mattpusateri.theylost"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

for f in "$SCRIPT_DIR"/push/*.apns; do
  name="$(basename "$f" .apns)"
  echo "Pushing $name..."
  xcrun simctl push booted "$BUNDLE_ID" "$f"
  sleep 2
done

echo "Done."
