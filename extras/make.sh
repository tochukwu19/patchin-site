#!/bin/sh
# Draws site/share.png and site/icon.png from the page itself. Needs Python and Google Chrome.
set -e
here=$(cd "$(dirname "$0")/.." && pwd); tmp=$(mktemp -d)
cp "$here"/site/* "$here/extras/icon.html" "$tmp"/
cat >> "$tmp/style.css" <<'CSS'
nav, .get, .line { display: none !important }
header { font-size: 2rem }
h1 { font-size: 186px }
.foot p { font-size: 2rem; max-width: none }
CSS
python3 -m http.server 4417 --bind 127.0.0.1 --directory "$tmp" >/dev/null 2>&1 & server=$!
trap 'kill $server; wait $server 2>/dev/null; rm -rf "$tmp"' EXIT
sleep 1
shot() { "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$tmp/profile" --no-first-run --hide-scrollbars --force-prefers-reduced-motion --force-device-scale-factor=1 --virtual-time-budget=6000 --window-size="$2" --screenshot="$3" "$1" 2>/dev/null; }
shot http://127.0.0.1:4417/ 1200,630 "$here/site/share.png"
shot http://127.0.0.1:4417/icon.html 180,180 "$here/site/icon.png"
