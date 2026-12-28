#!/bin/sh
# Draws site/orbits.png (the share image) and site/mesh.png from the page itself. Needs Python and Google Chrome.
set -e
here=$(cd "$(dirname "$0")/.." && pwd); tmp=$(mktemp -d)
cp "$here"/site/* "$here/extras/icon.html" "$tmp"/
python3 - "$tmp/index.html" <<'PY'
import sys
page = open(sys.argv[1]).read()
open(sys.argv[1], 'w').write(page.replace('</head>', """<style>
nav, .land, .desk > p, .get { display: none !important }
h1 { font-size: 64px; margin-bottom: 0 }
.desk { display: block; text-align: center }
.rule { display: inline-block; font-size: 2rem }
</style>
</head>""", 1))
PY
python3 -m http.server 4417 --bind 127.0.0.1 --directory "$tmp" >/dev/null 2>&1 & server=$!
trap 'kill $server; wait $server 2>/dev/null || :; rm -rf "$tmp"' EXIT
sleep 1
shot() { "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$tmp/profile" --no-first-run --hide-scrollbars --force-prefers-reduced-motion --blink-settings=preferredColorScheme=1 --force-device-scale-factor="$4" --virtual-time-budget=6000 --window-size="$2" --screenshot="$3" "$1" 2>/dev/null; }
shot http://127.0.0.1:4417/ 960,504 "$here/site/orbits.png" 1.25     # comes out 1200 by 630
shot http://127.0.0.1:4417/icon.html 180,180 "$here/site/mesh.png" 1
