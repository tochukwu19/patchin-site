#!/bin/sh
# Draws site/share.png and site/icon.png with the page's own code. Needs Google Chrome.
set -e
here=$(cd "$(dirname "$0")/.." && pwd); tmp=$(mktemp -d)
cp "$here"/site/index.html "$here"/site/style.css "$here"/site/site.js "$tmp"/
[ -d "$here/site/fonts" ] && cp -R "$here/site/fonts" "$tmp"/
cat >> "$tmp/style.css" <<'CSS'
header, .open, .line, .after, .part, .last, footer { display: none !important }
.join { padding: 0 !important }
#second { height: 630px !important }
CSS
cat >> "$tmp/site.js" <<'JS'
played = true; mine = true; title.textContent = 'patchin'; second.bands = .3;
document.fonts.load('800 100px "Albert Sans"').then(() => { layout(); document.title = 'ready'; });
JS
python3 -m http.server 4417 --bind 127.0.0.1 --directory "$tmp" >/dev/null 2>&1 & server=$!
trap 'kill $server; rm -rf "$tmp"' EXIT
sleep 1
shot() { "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$tmp/profile" --no-first-run --hide-scrollbars --force-device-scale-factor=1 --blink-settings=preferredColorScheme=1 --virtual-time-budget=5000 --window-size="$2" --screenshot="$3" "$1" 2>/dev/null; }
shot http://127.0.0.1:4417/ 1200,630 "$here/site/share.png"
cp "$here/extras/icon.html" "$tmp/icon.html"
shot http://127.0.0.1:4417/icon.html 180,180 "$here/site/icon.png"
