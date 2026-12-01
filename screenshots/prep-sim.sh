#!/bin/bash
# Sets a clean, consistent status bar on the booted simulator before
# capturing App Store screenshots (no real time, full battery/signal).
set -e

xcrun simctl status_bar booted override \
  --time "9:41" \
  --batteryState charged \
  --batteryLevel 100 \
  --cellularBars 4 \
  --wifiBars 3 \
  --dataNetwork wifi

echo "Status bar set."
