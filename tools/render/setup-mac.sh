#!/bin/bash
# Sets up this Mac to make the gallery's pictures, and starts the helper. Free, and everything goes in ~/KivaRenders (about 3 GB).
#   KIVA_OWNER=<Google address> bash setup-mac.sh ~/Downloads/<the key file from Firebase>.json      set up. Only this person's requests are made
#   bash setup-mac.sh                                                    update an earlier set-up: the key and the person stay as they are
#   bash setup-mac.sh                                                    with no key yet: install everything and make one test picture, without starting the helper
#   bash setup-mac.sh stop                                               stop it and don't start it again
# After that it runs whenever you are logged in, looks for work every 20 seconds and keeps the Mac awake only while making a picture.
set -euo pipefail
D="$HOME/KivaRenders"; NAME=kiva.renders; PLIST="$HOME/Library/LaunchAgents/$NAME.plist"
if [ "${1:-}" = stop ]; then launchctl bootout "gui/$(id -u)/$NAME" 2>/dev/null || true; rm -f "$PLIST"; echo "Stopped. Delete $D to remove everything."; exit; fi
[ "$(uname -sm)" = "Darwin arm64" ] || { echo "This is for a Mac with an Apple chip."; exit 1; }
xcode-select -p >/dev/null 2>&1 || { echo "First run: xcode-select --install   Then run this again."; exit 1; }
mkdir -p "$D/bin" "$HOME/Library/LaunchAgents"
if [ -n "${1:-}" ]; then grep -q '"private_key"' "$1" || { echo "$1 is not a Firebase key file."; exit 1; }; install -m 600 "$1" "$D/key.json"; fi
if [ -f "$D/key.json" ] && [ ! -s "$D/owner.txt" ] && [ -z "${KIVA_OWNER:-}" ]; then echo "Say whose requests to make: KIVA_OWNER=<the Google address they sign in to the site with> bash setup-mac.sh"; exit 1; fi

echo "1/4 The site"; [ -d "$D/site" ] || git clone -q --depth 1 https://github.com/harry-nichols/Sama-Sauna.git "$D/site"
git -C "$D/site" fetch -q --depth 1 origin "${KIVA_BRANCH:-main}" && git -C "$D/site" reset -q --hard FETCH_HEAD   # a copy of its own, always the same as the live site
echo "2/4 Blender (a big download)"
export UV_PYTHON_INSTALL_DIR="$D/python" UV_CACHE_DIR="$D/cache" PLAYWRIGHT_BROWSERS_PATH="$D/browsers" npm_config_cache="$D/cache/npm"
[ -x "$D/bin/uv" ] || curl -LsSf https://astral.sh/uv/install.sh | env UV_UNMANAGED_INSTALL="$D/bin" sh >/dev/null
[ -d "$D/v" ] || "$D/bin/uv" venv -q --python 3.13 "$D/v"
"$D/bin/uv" pip install -q --python "$D/v/bin/python" -r "$D/site/tools/render/requirements.txt"
NODE="$("$D/v/bin/python" -c 'import nodejs_wheel, os; print(os.path.join(os.path.dirname(nodejs_wheel.__file__), "bin", "node"))')"
echo "3/4 The site's 3D library and a browser to read it with"
mkdir -p "$D/node"; [ -f "$D/node/package.json" ] || echo '{"private":true}' > "$D/node/package.json"
NPM="$(dirname "$NODE")/../lib/node_modules/npm/bin/npm-cli.js"
(cd "$D/node" && PATH="$(dirname "$NODE"):$PATH" "$NODE" "$NPM" install --silent --no-audit --no-fund three@0.187.0 3d-tiles-renderer@0.5.5 playwright@1.61.0 && "$NODE" node_modules/playwright/cli.js install chromium >/dev/null)
echo "4/4 Sky and ground pictures"; "$D/v/bin/python" "$D/site/tools/render/fetch.py" "$D/work" >/dev/null

if [ ! -f "$D/key.json" ]; then
  echo "Test picture"; T="$D/test"; mkdir -p "$T/exp"; ln -sfn "$D/work/ph" "$T/ph"
  MODULES="$D/node/node_modules" NODE_PATH="$D/node/node_modules" "$NODE" "$D/site/tools/render/export.cjs" "$D/site" "$T/exp/phase1" phase1
  time caffeinate -i "$D/v/bin/python" "$D/site/tools/render/render.py" --work "$T" --phase phase1 --view veranda --width 2048 --samples 40 --device auto --out "$T/test.png" | grep '^>>'
  echo "Installed, and the test picture is $T/test.png. To start the helper: bash setup-mac.sh ~/Downloads/<key file>.json"; exit
fi

if [ -n "${KIVA_OWNER:-}" ]; then   # their user ID, from the project's own list of people who have signed in
  "$D/v/bin/python" - "$D/key.json" > "$D/owner.new" <<'P'
import os, sys
from google.auth.transport.requests import AuthorizedSession
from google.oauth2 import service_account
key = service_account.Credentials.from_service_account_file(sys.argv[1], scopes=['https://www.googleapis.com/auth/identitytoolkit'])
r = AuthorizedSession(key).post(f'https://identitytoolkit.googleapis.com/v1/projects/{key.project_id}/accounts:lookup', json={'email': [os.environ['KIVA_OWNER']]}); r.raise_for_status()
who = r.json().get('users', [])
if len(who) != 1: sys.exit('Nobody with that address has signed in to the site yet.')
print(who[0]['localId'])
P
  mv "$D/owner.new" "$D/owner.txt"
fi
OWNER="$(cat "$D/owner.txt")"; [[ "$OWNER" =~ ^[A-Za-z0-9]+$ ]] || { echo "$D/owner.txt does not hold a user ID."; exit 1; }

cat > "$PLIST" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
 <key>Label</key><string>$NAME</string>
 <key>ProgramArguments</key><array><string>$D/v/bin/python</string><string>$D/site/tools/render/worker.py</string><string>--work</string><string>$D/work</string><string>--key</string><string>$D/key.json</string><string>--owner</string><string>$OWNER</string><string>--node</string><string>$NODE</string><string>--modules</string><string>$D/node/node_modules</string><string>--follow</string></array>
 <key>EnvironmentVariables</key><dict><key>PLAYWRIGHT_BROWSERS_PATH</key><string>$D/browsers</string><key>PATH</key><string>/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
 <key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>60</integer><key>LowPriorityIO</key><true/><key>Nice</key><integer>5</integer>
 <key>StandardOutPath</key><string>$D/helper.log</string><key>StandardErrorPath</key><string>$D/helper.log</string>
</dict></plist>
P
launchctl bootout "gui/$(id -u)/$NAME" 2>/dev/null || true; sleep 1; launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Ready. Ask for a picture on the site and it will appear in your gallery. What it is doing: $D/helper.log"
