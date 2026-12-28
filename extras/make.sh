#!/bin/sh
# Draws site/share.png and site/mesh.png from the page itself. Needs Python and Google Chrome.
set -e
here=$(cd "$(dirname "$0")/.." && pwd); tmp=$(mktemp -d)
cp "$here"/site/* "$here/extras/icon.html" "$tmp"/
python3 - "$tmp/index.html" <<'PY'
import sys
page = open(sys.argv[1]).read()
open(sys.argv[1], 'w').write(page.replace('</head>', """<style>
nav, .get, .line { display: none !important }
header { font-size: 2rem }
h1 { font-size: 186px }
.foot p { font-size: 2rem; max-width: none }
</style>
</head>""", 1))
PY
python3 -m http.server 4417 --bind 127.0.0.1 --directory "$tmp" >/dev/null 2>&1 & server=$!
trap 'kill $server; wait $server 2>/dev/null || :; rm -rf "$tmp"' EXIT
sleep 1
shot() { "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$tmp/profile" --no-first-run --hide-scrollbars --force-prefers-reduced-motion --blink-settings=preferredColorScheme=1 --force-device-scale-factor=1 --virtual-time-budget=6000 --window-size="$2" --screenshot="$3" "$1" 2>/dev/null; }
shot http://127.0.0.1:4417/ 1200,630 "$here/site/share.png"
shot http://127.0.0.1:4417/icon.html 180,180 "$here/site/mesh.png"
