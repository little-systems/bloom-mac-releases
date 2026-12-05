#!/bin/sh
# Renders public/og-image.png (1200x630), public/brand/apple-touch-icon.png (180x180)
# and the web manifest icons public/brand/icon-192.png and icon-512.png
# with headless Google Chrome. Run after a release bumps src/data/release.json.
set -eu
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
VERSION=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' src/data/release.json | head -1)
MINOS=$(sed -n 's/.*"minimumSystemVersion": "\([0-9]*\).*/\1/p' src/data/release.json | head -1)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
sed -e "s/%VERSION%/$VERSION/" -e "s/%MINOS%/$MINOS/" scripts/social/card.html > scripts/social/.card.rendered.html
render() {
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
    --user-data-dir="$TMP/profile" --window-size="$1" --screenshot="$2" "file://$PWD/$3" 2>/dev/null
}
render 1200,630 public/og-image.png scripts/social/.card.rendered.html
render 180,180 public/brand/apple-touch-icon.png scripts/social/icon.html
render 192,192 public/brand/icon-192.png scripts/social/icon.html
render 512,512 public/brand/icon-512.png scripts/social/icon.html
rm -f scripts/social/.card.rendered.html
echo "Rendered og-image.png for v$VERSION, apple-touch-icon.png and the manifest icons"
