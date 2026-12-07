#!/bin/sh
# Stamp a new version everywhere so every phone picks up the update. Run before each commit.
set -e
cd "$(dirname "$0")"
V=$(date -u +%Y%m%d%H%M%S)
sed -i "s/const APP_VERSION='[^']*'/const APP_VERSION='$V'/" index.html
sed -i "s/const VERSION='[^']*'/const VERSION='$V'/" sw.js
printf '{"v":"%s"}\n' "$V" > version.json
echo "version $V"
